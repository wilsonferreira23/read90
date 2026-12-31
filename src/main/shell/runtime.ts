// Dono do ciclo banco + createApp e do mapa comando → peça. Sem electron: diálogos entram como funções.
import { rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { AppEvent, CommandName, Commands, ErrorCode, Result, SettingsView, TodayView } from '../../shared/api.ts'
import { assertCounts, BackupError, clearPrepared, exportBackup, listSnapshots, prepareRestore, snapshot, swapDb, writeAtomic } from '../data/backup.ts'
import type { Prepared } from '../data/backup.ts'
import { learningCsv, reportHtml, resultsCsv } from '../data/export.ts'
import type { DecisionNumbers } from '../data/export.ts'
import { APP_VERSION, createSettings, NEWS_OFF, storageView, TUTOR_OFF } from '../data/settings.ts'
import type { SessionEngine } from '../session/engine.ts'
import { isDiskFull, isStorageError, openWithRecovery, preserve } from '../db/recovery.ts'
import type { App, AppOptions, Engine } from '../ports.ts'
import { allowedLink } from './links.ts'
import type { Speech } from './speech.ts'
import { inputs } from './validate.ts'

export type Host = {
  /** null = a pessoa cancelou. */
  saveFile(o: { title: string; message: string; defaultName: string; extension: string }): Promise<string | null>
  openFile(o: { title: string; message: string; defaultPath: string; extensions: string[] }): Promise<string | null>
  openExternal(url: string): Promise<void>
  speak(s: Speech): Promise<Uint8Array>
  dictate(): void
  /** Versão nova deixada neste Mac. Ausente nos testes sem app. */
  update?: {
    available(): Promise<string | null>
    notice(): string | null
    /** false: o pacote não passou na conferência e nada mudou. */
    apply(): Promise<boolean>
  }
}
type FullApp = App & { engine: SessionEngine }
export type RuntimeOptions = AppOptions & { createApp(options: AppOptions): FullApp; host: Host }

const fail = (errorCode: ErrorCode, message: string, retryable = false): Result<never> => ({ ok: false, errorCode, retryable, message })
const ok = <T>(data: T): Result<T> => ({ ok: true, data })
const CANCELLED = fail('CANCELLED', 'Nada foi alterado.')

function fromError(e: unknown): Result<never> {
  if (e instanceof BackupError) return fail('BACKUP_INVALID', e.message)
  if (isDiskFull(e)) return fail('STORAGE_FAILED', 'O Mac está sem espaço livre. Nada foi salvo agora. Copie seu texto, libere espaço e tente de novo.', true)
  if (isStorageError(e)) return fail('STORAGE_FAILED', 'Não foi possível gravar no disco. Nada foi salvo agora. Copie seu texto e tente de novo.', true)
  // Sem a mensagem original no log: ela pode citar conteúdo do aluno.
  console.error('Falha interna:', (e as Error)?.name, (e as Error)?.stack?.split('\n').slice(1, 4).join('\n'))
  return fail('INTERNAL', 'Algo deu errado. Seu progresso salvo foi mantido. Tente de novo.', true)
}

export async function startRuntime(options: RuntimeOptions) {
  const { dbPath, dataDir, clock, host } = options
  let app: FullApp | null = null
  let settings: ReturnType<typeof createSettings> | null = null
  let recoveryMessage: string | null = null
  let swapping = false
  let reopening: Promise<void> | null = null
  let prepared: Prepared | null = null
  /** Cópias em andamento leem o banco aberto; fechar antes de terminarem as interromperia. */
  let copying: Promise<unknown> = Promise.resolve()
  const copied = new Set<string>()

  async function open(allowNew = false): Promise<void> {
    const opening = await openWithRecovery({ dbPath, dataDir, now: clock.now(), allowNew })
    recoveryMessage = opening.state === 'recovery' ? opening.message : null
    if (recoveryMessage) return
    try {
      app = options.createApp({ dbPath, dataDir, clock, random: options.random, provider: options.provider, emit, fetch: options.fetch })
      settings = createSettings(app.ctx, app.ai, app.tutor, app.news)
      // A busca apaga notícias vencidas: numa restauração, só depois da conferência das contagens.
      if (!swapping) app.news.refresh()
    } catch (e) {
      const error = fromError(e) as { message: string }
      try { app?.close() } catch { /* já falhou */ }
      app = settings = null
      recoveryMessage = `Não foi possível abrir sua jornada. O arquivo original foi mantido. ${error.message}`
    }
  }

  function emit(event: AppEvent): void {
    if (event.type === 'session') onView(event.view)
    options.emit(event)
  }

  /** Cópia após a conclusão, uma vez por sessão, sem segurar a resposta. */
  function onView(view: unknown): void {
    const { sessionId, status } = (view ?? {}) as { sessionId?: string; status?: string }
    if (status !== 'COMPLETED' || !sessionId || copied.has(sessionId)) return
    copied.add(sessionId)
    const reason = `conclusao-${sessionId.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}`
    if (listSnapshots(dataDir).some(s => s.reason === reason)) return
    // A conclusão pode ser emitida dentro da transação; a cópia espera o commit.
    setImmediate(() => {
      copying = copying.then(async () => {
        if (!app) return
        await snapshot(app.ctx.db, dataDir, clock.now(), reason)
      }).catch(e => { copied.delete(sessionId); fromError(e) }).then(() => {
        if (settings) options.emit({ type: 'settings', view: settings.get() })
      })
    })
  }

  async function close(): Promise<void> {
    await copying
    const closing = app
    app = settings = null
    closing?.close()
  }

  async function restore(token: string): Promise<Result<{ restored: true }>> {
    if (!prepared || prepared.preview.token !== token) return fail('NOT_FOUND', 'Esta prévia expirou. Escolha o arquivo de novo.')
    const chosen = prepared
    swapping = true
    try {
      if (app) {
        app.engine.lifecycle('quit')
        await copying
        await snapshot(app.ctx.db, dataDir, clock.now(), 'antes-de-restaurar')
        await close()
      } else {
        preserve(dbPath, dataDir)
        for (const suffix of ['-wal', '-shm']) rmSync(dbPath + suffix, { force: true })
      }
      const swap = swapDb(dbPath, chosen)
      try {
        await open()
        const reopened = app as App | null
        if (!reopened) throw new BackupError(recoveryMessage ?? 'O banco restaurado não abriu.')
        assertCounts(reopened.ctx.db, chosen.counts)
      } catch (e) {
        await close()
        swap.undo()
        throw e
      }
      swap.done()
      copied.clear()
      return ok({ restored: true })
    } finally {
      prepared = null
      clearPrepared(dataDir)
      // Qualquer falha acima volta ao banco anterior.
      if (!app) await open()
      swapping = false
      ;(app as App | null)?.news.refresh()
      options.emit({ type: 'today-changed' })
    }
  }

  function decisionNumbers(decisionId: string): DecisionNumbers {
    const row = app!.ctx.db.prepare('SELECT summary FROM method_decisions WHERE id=?').get(decisionId) as { summary: string } | undefined
    return row ? JSON.parse(row.summary) as DecisionNumbers : {}
  }

  async function exportReport(format: 'html' | 'csv' | 'learning'): Promise<Result<{ path: string }>> {
    const { progress } = app!, now = clock.now(), view = progress.getProgress()
    const day = new Date(now).toISOString().slice(0, 10)
    const file = {
      html: { title: 'Exportar relatório', name: `Read90-relatorio-${day}`, extension: 'html' },
      csv: { title: 'Exportar respostas em planilha', name: `Read90-respostas-${day}`, extension: 'csv' },
      learning: { title: 'Exportar relatório de aprendizagem', name: `Read90-aprendizagem-${day}`, extension: 'csv' },
    }[format]
    const evidence = format === 'learning' ? [] : view.days.map(d => progress.getEvidence(d.sessionId)).filter(e => e !== null)
    const { name, timezone } = settings!.get(), readings = format === 'learning' ? [] : app!.engine.readingHistory()
    const content = format === 'html' ? reportHtml(view, evidence, readings, name, now, timezone)
      : format === 'csv' ? resultsCsv(evidence, view, readings, progress.getExplained()) : learningCsv(view, now, decisionNumbers)
    const path = await host.saveFile({
      title: file.title, defaultName: `${file.name}.${file.extension}`, extension: file.extension,
      message: format === 'learning' ? 'Contém apenas contagens e tempos.' : 'O arquivo contém suas respostas em texto claro.',
    })
    if (!path) return CANCELLED
    writeAtomic(path, content)
    return ok({ path })
  }

  const engine = <K extends CommandName & keyof SessionEngine>(name: K) => (input: Commands[K]['in']) =>
    (app!.engine as { [C in K]: (i: Commands[C]['in']) => Result<Commands[C]['out']> })[name](input)
  const settingsAfter = async (work: Promise<void> | void) => { await work; return ok(settings!.get()) }

  const handlers: { [K in CommandName]: (input: Commands[K]['in']) => Result<Commands[K]['out']> | Promise<Result<Commands[K]['out']>> } = {
    getToday: engine('getToday'), startOrResume: engine('startOrResume'), getSession: engine('getSession'), saveDraft: engine('saveDraft'),
    requestHint: engine('requestHint'), lookupWord: engine('lookupWord'), finishReading: engine('finishReading'), reopenPassage: engine('reopenPassage'),
    submitAnswer: engine('submitAnswer'), deferGrade: engine('deferGrade'), answerGroupUnknown: engine('answerGroupUnknown'), nextItem: engine('nextItem'),
    reportItem: engine('reportItem'), pause: engine('pause'), resume: engine('resume'), confirmActivity: engine('confirmActivity'),
    answerFatigue: engine('answerFatigue'), finish: engine('finish'), answerWord: engine('answerWord'), endGame: engine('endGame'),
    startReading: engine('startReading'), readingBeat: engine('readingBeat'), readingLookup: engine('readingLookup'), endReading: engine('endReading'), answerReading: engine('answerReading'),
    readingChoices: engine('readingChoices'), addOwnText: engine('addOwnText'), deleteOwnText: engine('deleteOwnText'), saveReadingWord: engine('saveReadingWord'), rateReading: engine('rateReading'),
    async explainExcerpt(input) {
      const excerpt = app!.engine.readingExcerpt(input)
      return excerpt.ok ? ok(await app!.ai.explain(excerpt.data)) : excerpt
    },
    async askDoubt(input) {
      const asked = app!.engine.doubt(input)
      if (!asked.ok) return asked
      const r = await app!.ai.doubt(asked.data)
      // Enquanto cabe outra tentativa, uma frase transformada na tela poderia ser a resposta.
      return ok({ status: r.status, answerPt: r.notePt, frames: r.status === 'ready' && !asked.data.canRetry ? r.frames : null })
    },
    setNews(input) {
      app!.news.configure(input)
      if (input.enabled) app!.news.refresh()
      return ok(settings!.get())
    },
    heartbeat: engine('heartbeat'), newProgram: engine('newProgram'), reviewGrade: engine('reviewGrade'),
    getProgress: () => ok(app!.progress.getProgress()),
    getEvidence({ sessionId }) {
      const detail = app!.progress.getEvidence(sessionId)
      return detail ? ok(detail) : fail('NOT_FOUND', 'Não encontramos as respostas deste treino.')
    },
    getDecisionEvidence({ decisionId }) {
      const detail = app!.adaptive.decisionEvidence(decisionId)
      return detail ? ok(detail) : fail('NOT_FOUND', 'Não encontramos os dados desta decisão.')
    },
    setAdaptiveEnabled({ value, revision }) {
      const result = app!.adaptive.setEnabled(value, revision)
      return result.ok ? ok(settings!.get()) : result
    },
    setTutor: input => app!.tutor.configure(input) ? ok(settings!.get()) : fail('NOT_ALLOWED', app!.tutor.settings().statusLine),
    eraseTutorNotes: () => settingsAfter(app!.tutor.erase()),
    getSettings: () => ok(settings!.get()),
    updateSettings(patch) {
      const view = settings!.update(patch)
      options.emit({ type: 'today-changed' })
      return ok(view)
    },
    configureAI(config) {
      // O caminho vira processo no Mac: só entra pelo diálogo nativo, nunca por texto vindo da interface.
      if (config.execPath && config.execPath !== settings!.get().ai.execPath) return fail('NOT_ALLOWED', 'Escolha o executável pelo botão de seleção.')
      return settingsAfter(app!.ai.configure(config))
    },
    async pickExecutable() {
      const path = await host.openFile({ title: 'Selecionar o Claude Code', message: 'Escolha o executável “claude” instalado neste Mac.', defaultPath: join(homedir(), '.local', 'bin'), extensions: [] })
      return path ? settingsAfter(app!.ai.configure({ mode: settings!.get().ai.mode, execPath: path })) : CANCELLED
    },
    testAI: ({ inference }) => settingsAfter(app!.ai.test(inference)),
    getPending: () => ok(app!.ai.pending()),
    retryPending: ({ jobId }) => settingsAfter(app!.ai.retry(jobId)),
    exportReport: ({ format }) => exportReport(format),
    async exportBackup() {
      const now = clock.now()
      const path = await host.saveFile({
        title: 'Exportar backup', defaultName: `Read90-backup-${new Date(now).toISOString().slice(0, 10)}.zip`, extension: 'zip',
        message: 'O backup contém suas respostas em texto claro, sem criptografia. Guarde em local seguro.',
      })
      if (!path) return CANCELLED
      const work = copying.then(() => exportBackup(app!.ctx.db, dataDir, now, APP_VERSION, path))
      copying = work.catch(() => {})
      await work
      return ok({ path })
    },
    async previewRestore() {
      const path = await host.openFile({
        title: 'Restaurar backup', message: 'Escolha um backup do Read90. Você verá um resumo antes de trocar qualquer coisa.',
        defaultPath: recoveryMessage ? join(dataDir, 'backups') : homedir(), extensions: ['zip', 'sqlite'],
      })
      if (!path) return CANCELLED
      prepared = null
      prepared = prepareRestore(path, dataDir)
      return ok(prepared.preview)
    },
    restoreBackup: ({ token }) => restore(token),
    async openExternal({ url }) {
      // O original de uma notícia guardada (pesquisa, ou fonte que saiu): só o endereço que o app gravou.
      const allowed = allowedLink(url) ?? (app!.ctx.db.prepare("SELECT url FROM library_texts WHERE origin='news' AND url=?").get(url) as { url: string } | undefined)?.url
      if (!allowed) return fail('NOT_ALLOWED', 'Este endereço não está na lista de fontes do Read90.')
      await host.openExternal(allowed)
      return ok({ opened: true })
    },
    speak: async s => ok(new Uint8Array(await host.speak(s))),
    dictate() { host.dictate(); return ok({ started: true }) },
    async getUpdate() {
      return ok({ version: await host.update?.available() ?? null, notice: host.update?.notice() ?? null })
    },
    async applyUpdate() {
      if (!await host.update?.apply()) return fail('NOT_ALLOWED', 'Não atualizou. Seu progresso está intacto.')
      return ok({ started: true })
    },
  }

  /** Com o banco em recuperação só funciona o que ajuda a sair dela. */
  function recoveryCall(name: CommandName, input: unknown): Result<unknown> | Promise<Result<unknown>> {
    switch (name) {
      // Cada consulta tenta abrir de novo: pode ter sido só falta de espaço. Duas consultas juntas usam a mesma tentativa.
      case 'getToday': return (reopening ??= open().finally(() => { reopening = null })).then(() => app ? app.engine.getToday() : ok(recoveryToday(recoveryMessage!)))
      case 'getSettings': return ok(recoverySettings(dbPath, dataDir))
      case 'previewRestore': case 'restoreBackup': case 'openExternal': return (handlers[name] as (i: unknown) => Promise<Result<unknown>>)(input)
      case 'newProgram': return startOver()
      default: return fail('STORAGE_FAILED', recoveryMessage!)
    }
  }
  /** Jornada nova só por pedido explícito, com o banco antigo guardado em preservados/. */
  async function startOver(): Promise<Result<TodayView>> {
    preserve(dbPath, dataDir)
    for (const suffix of ['', '-wal', '-shm']) rmSync(dbPath + suffix, { force: true })
    await open(true)
    return app ? app.engine.getToday() : ok(recoveryToday(recoveryMessage!))
  }

  async function call(name: unknown, input: unknown): Promise<Result<unknown>> {
    if (typeof name !== 'string' || !Object.hasOwn(inputs, name)) return fail('INVALID_INPUT', 'Comando desconhecido.')
    const command = name as CommandName
    if (!inputs[command](input)) return fail('INVALID_INPUT', 'Os dados enviados não são válidos.')
    if (swapping) return fail('STORAGE_FAILED', 'Um backup está sendo restaurado. Aguarde alguns segundos.', true)
    try {
      if (!app) return await recoveryCall(command, input)
      const result = await (handlers[command] as (i: unknown) => Result<unknown> | Promise<Result<unknown>>)(input)
      if (result.ok) onView(command === 'lookupWord' ? (result.data as { view: unknown }).view : result.data)
      return result
    } catch (e) { return fromError(e) }
  }

  const guarded = (fn: (engine: Engine) => void) => {
    if (!app || swapping) return
    try { fn(app.engine) } catch (e) { fromError(e) }
  }

  await open()
  return {
    call, close,
    /** Executável escolhido em Preferências, lido pelo provedor a cada envio. */
    execPath: () => app ? (app.ctx.db.prepare('SELECT aiExecPath path FROM profiles').get() as { path: string | null }).path : null,
    tick: () => guarded(e => e.tick()),
    lifecycle: (event: Parameters<Engine['lifecycle']>[0]) => guarded(e => e.lifecycle(event)),
  }
}
export type Runtime = Awaited<ReturnType<typeof startRuntime>>

function recoveryToday(message: string): TodayView {
  return {
    state: 'recovery', programId: '', profileName: '', ordinal: 0, completed: 0, calendarDays: 0, track: 'normal', title: 'Sua jornada precisa de atenção',
    focusLine: '', reason: '', blocks: [], activeMinutes: 0, breakMinutes: 0, durationLabel: '', ctaLabel: 'Restaurar backup', remainingMinutes: null,
    pendingCount: 0, notice: null, canMaintain: false, tutorMessage: null, extraReading: null, lastSummary: null, recoveryMessage: message,
  }
}

function recoverySettings(dbPath: string, dataDir: string): SettingsView {
  return {
    version: APP_VERSION, name: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, interests: [],
    ai: {
      mode: 'local', status: 'unchecked', statusLine: 'Indisponível até a jornada ser recuperada', execPath: null, consentAt: null,
      requested: 'Sonnet 5.6 · Médio', usedToday: 0, dailyLimit: 0, failuresToday: 0, queue: 0, renewsAt: null,
    },
    adaptive: { enabled: false, asked: false, revision: 0 }, news: NEWS_OFF, tutor: TUTOR_OFF,
    storage: storageView(dbPath, dataDir),
  }
}
