// Quatro alunos sintéticos (§17.3) sobre createApp real. Só comandos públicos; o SQL daqui prepara o perfil e lê o gabarito.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { setImmediate as turn } from 'node:timers/promises'
import type { AiProvider, AiResult, Item, PracticeRequest, TutorDossier, TutorPlan, TutorProvider } from '../../src/domain/types.ts'
import { localDate } from '../../src/domain/calendar.ts'
import { createApp } from '../../src/main/app.ts'
import type { PublicItem, SessionView } from '../../src/shared/api.ts'
import { type FakeClock, fakeClock, seeded, spend } from '../fixtures/clock.ts'
import { fakeProvider, type FakeProvider, WRONG } from '../fixtures/provider.ts'
import { createVocab } from '../../src/content/vocab/index.ts'
import { type Answer, begin, cmd, must, right, step, tomorrow, wrong } from '../fixtures/student.ts'
import { audit, type Check, checkView, fingerprint, reservedStrings, rows, sameState, saysReserved } from './audit.ts'

export const LABELS = {
  iniciante: 'Iniciante com muita ajuda, Claude disponível',
  offline: 'Acerta cedo, sem conexão do primeiro ao último dia',
  interrupcoes: 'Faltas, pausas, manutenção, suspensões e quedas',
  tardio: 'Respostas abertas com parecer tardio e fora de ordem',
}
export type JourneyName = keyof typeof LABELS
export const NAMES = Object.keys(LABELS) as JourneyName[]
export type Report = { journey: JourneyName; label: string; seed: number; days: number; from: string; to: string; seconds: number; fingerprint: string; counts: Record<string, number>; checks: Check[]; steps: Steps[]; offers: Offer[] }
/** Minutos do treino e da leitura extra oferecida depois dele; 0 = nada coube na data. */
export type Offer = { day: number; track: string; session: number; minutes: number }
/** Tempo do app por passo do aluno, em ms. `cpu` exclui a espera pelos outros processos do Mac. */
export type Steps = { day: number; step: string; n: number; median: number; p95: number; max: number; cpu: number }
const TIMED_DAYS = [1, 45, 85]
const TIMED = ['getToday', 'startOrResume', 'submitAnswer', 'nextItem', 'answerWord', 'requestHint'] as const

const DAY_MS = 86_400_000
type App = ReturnType<typeof createApp>
type Mode = 'online' | 'offline' | 'limit'

export class World {
  app!: App
  readonly clock: FakeClock
  readonly provider: FakeProvider
  /** Sorteios do aluno, separados dos sorteios do app. */
  readonly rnd: () => number
  readonly problems: Record<string, string[]> = {}
  readonly counts: Record<string, number> = {}
  route: Mode = 'online'
  readonly vocab = createVocab()
  readonly dbPath: string
  private readonly draws: () => number
  private ids = 0
  dir: string

  constructor(dir: string, seed: number, start: string, ai: boolean) {
    this.dir = dir
    this.dbPath = join(dir, 'read90.sqlite')
    this.clock = fakeClock(start)
    this.rnd = seeded(seed + 7919)
    this.draws = seeded(seed)
    this.provider = fakeProvider()
    this.wire(this.provider)
    this.app = this.open(this.dbPath)
    // O programa nasce com semente aleatória; a simulação precisa repetir a mesma jornada.
    this.app.ctx.db.prepare('UPDATE programs SET seed=?').run(`simulacao-${seed}`)
    if (ai) this.app.ctx.db.prepare("UPDATE profiles SET aiMode='subscription', aiConsentAt='2026-01-01T00:00:00.000Z', aiDailyLimit=500").run()
  }
  open(dbPath: string): App {
    const app = createApp({ dbPath, dataDir: this.dir, clock: this.clock, random: this.draws, provider: this.provider, emit() {} }, this.vocab)
    // Sem esperar o disco a cada gravação: a queda simulada é do processo, não do Mac.
    app.ctx.db.exec('PRAGMA synchronous=OFF')
    this.time(app)
    app.ctx.newId = () => `sim-${String(++this.ids).padStart(8, '0')}`
    return app
  }
  readonly offers: Offer[] = []
  /** Treino em andamento, para separar as medidas de tempo. */
  current = 1
  private readonly laps = new Map<string, { ms: number; cpu: number }[]>()
  private time(app: App): void {
    const engine = app.engine as unknown as Record<string, (x: unknown) => unknown>
    for (const step of TIMED) {
      const call = engine[step]!
      engine[step] = x => {
        if (!TIMED_DAYS.includes(this.current)) return call(x)
        const cpu = process.cpuUsage(), from = performance.now()
        const out = call(x)
        const ms = performance.now() - from, { user, system } = process.cpuUsage(cpu)
        const key = `${this.current} ${step}`
        this.laps.set(key, [...this.laps.get(key) ?? [], { ms, cpu: (user + system) / 1000 }])
        return out
      }
    }
  }
  steps(): Steps[] {
    const at = (l: number[], q: number) => Math.round(l.toSorted((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))]! * 10) / 10
    return [...this.laps].map(([key, l]) => {
      const [day, step] = key.split(' ') as [string, string], ms = l.map(x => x.ms)
      return { day: Number(day), step, n: l.length, median: at(ms, 0.5), p95: at(ms, 0.95), max: at(ms, 1), cpu: at(l.map(x => x.cpu), 0.5) }
    })
  }
  count(name: string, n = 1): void { this.counts[name] = (this.counts[name] ?? 0) + n }
  fail(check: string, why: string): void { (this.problems[check] ??= []).push(why) }
  expect(check: string, ok: boolean, why: string): void { if (!ok) this.fail(check, why) }
  chance(p: number): boolean { return this.rnd() < p }
  get day(): number { return this.app.ctx.db.prepare("SELECT count(*) n FROM sessions WHERE kind='day' AND status='COMPLETED'").get()!.n as number }
  get date(): string { return localDate(this.clock.now(), 'America/Sao_Paulo') }

  /** Prática gerada determinística. A cada dez pedidos, um item traz texto de prova e precisa ser barrado. */
  private wire(p: FakeProvider): void {
    const down = <T>(): AiResult<T> => this.route === 'limit'
      ? { ok: false, code: 'limit', retryAfterMs: null, uncertain: false, detail: 'amanhã', meta: null }
      : { ok: false, code: 'offline', retryAfterMs: null, uncertain: false, detail: '', meta: null }
    const gate = <A extends unknown[], T>(fn: (...a: A) => Promise<AiResult<T>>) => async (...a: A): Promise<AiResult<T>> => this.route === 'online' ? fn(...a) : down<T>()
    let n = 0
    p.practice = (req: PracticeRequest) => req.slots.map((slot, i): Item => {
      n++
      const { item } = this.app.ctx.content.extra(req.day, req.skillId, req.modality, 'gerado', n).at(-1)!
      const leak = n % 30 === 3 ? reservedStrings.find(s => s.split(' ').length > 8)! : null
      const made: Item = { ...item, id: slot.id, familyId: slot.familyId, kind: slot.kind, day: req.day, skillId: req.skillId, difficulty: req.difficulty }
      if (leak) { this.count('itens gerados com texto de prova'); return { ...made, public: { ...made.public, passageEn: leak } } }
      return i < 3 ? made : item
    })
    const api: Pick<AiProvider, 'gradeOpenAnswer' | 'reviewDispute' | 'generatePractice'> = p
    api.gradeOpenAnswer = gate(p.gradeOpenAnswer)
    api.reviewDispute = gate(p.reviewDispute)
    api.generatePractice = gate(p.generatePractice)
    const tutor: Pick<TutorProvider, 'reviewStudent'> = { reviewStudent: gate(async (d: TutorDossier): Promise<AiResult<TutorPlan>> => {
      this.count('análises do professor')
      const sent = JSON.stringify(d)
      if (/Wilson/i.test(sent)) this.fail('professor', `nome enviado no treino ${d.ordinal}`)
      const leak = saysReserved(d.samples.flatMap(x => [x.prompt, x.answer]))
      if (leak) this.fail('professor', `texto de prova no dossiê do treino ${d.ordinal}: ${leak}`)
      const note = { errorCode: null, hypothesisPt: 'Confunde a forma pedida.', strategyPt: 'Variar o contexto.', themePt: 'rotina', reasonPt: 'Erro repetido.' }
      return { ok: true, meta: { durationMs: 1, requestedModel: 'claude-sonnet-5-6', requestedEffort: 'medium', effectiveModel: null, requestId: null }, value: {
        // A segunda prioridade não existe no currículo e precisa ser recusada.
        priorities: [...d.skills.filter(x => x.state === 'review').slice(0, 2).map(x => ({ ...note, skillId: x.skillId, modality: x.modality })), { ...note, skillId: 'habilidade.inventada', modality: 'READ' as const }],
        notes: `Depois do treino ${d.ordinal}.`, messagePt: `Recado do treino ${d.ordinal}.`, weeklyPt: d.weekly ? `Semana até o treino ${d.ordinal}.` : null,
      } }
    }) }
    Object.assign(p, tutor)
  }

  /** Fecha e abre no mesmo arquivo. `clean` = sair pelo app; senão, queda do processo. */
  reopen(clean: boolean): void {
    this.count(clean ? 'saídas e reaberturas' : 'quedas e reaberturas')
    const before = rows(this.app, "SELECT id, activeMs, status FROM sessions WHERE status<>'COMPLETED'")[0]
    const drafts = rows(this.app, "SELECT id, draft FROM presentations WHERE state='OPEN'")
    if (clean) this.app.close()
    else this.app.ctx.db.close()
    this.app = this.open(this.dbPath)
    const after = rows(this.app, "SELECT id, activeMs, status FROM sessions WHERE status<>'COMPLETED'")[0]
    this.expect('retomada', before?.id === after?.id && before?.activeMs === after?.activeMs, `sessão ou saldo mudou ao reabrir no treino ${this.day + 1}`)
    this.expect('retomada', JSON.stringify(drafts) === JSON.stringify(rows(this.app, "SELECT id, draft FROM presentations WHERE state='OPEN'")), 'questão ou rascunho mudou ao reabrir')
  }

  /** Espera a fila terminar o que pode ser feito agora. */
  async settle(): Promise<void> {
    this.app.ai.kick()
    for (let i = 0; i < 4000; i++) {
      await turn()
      const busy = this.app.ctx.db.prepare("SELECT count(*) n FROM jobs WHERE status='running' OR (status='queued' AND type<>'generate' AND (retryAt IS NULL OR retryAt<=?))").get(new Date(this.clock.now()).toISOString())!.n
      if (!busy) { await turn(); return }
    }
    throw new Error('a fila de correção não terminou')
  }
}

type Student = {
  start: string
  ai: boolean
  tutor?: boolean
  /** Chance de fazer a leitura extra. As quatro medições são sempre feitas. */
  reads: number
  /** Chance de acertar uma palavra. */
  words: number
  answer(w: World, i: PublicItem): Answer
  seconds(w: World, i: PublicItem): number
  /** Antes de cada passo; devolve outra tela quando agiu. */
  act?(w: World, v: SessionView, n: number): Promise<SessionView | null> | SessionView | null
  /** Antes de abrir o treino da data. `true` = a data foi usada de outro jeito. */
  before?(w: World): Promise<boolean> | boolean
  after?(w: World): Promise<void> | void
  /** Datas até o próximo treino. */
  gap?(w: World): number
  end?(w: World): Promise<void> | void
}

const good = (w: World, i: PublicItem): Answer => ({ text: right(w.app, i) })
const bad = (w: World, i: PublicItem): Answer => ({ text: wrong(w.app, i) })
const unknown: Answer = { text: '', unknown: true }

function hint(w: World, v: SessionView): SessionView | null {
  if (v.screen.type !== 'item' || v.screen.item.assessment || v.screen.item.mode === 'exposure' || !v.screen.item.hintsLeft) return null
  const { item } = v.screen
  const grade = item.hints.length + 1
  if (grade > 3) return null
  const r = w.app.engine.requestHint({ ...cmd(v), presentationId: item.presentationId, grade: grade as 1 | 2 | 3 })
  if (!r.ok) return null
  w.count('pistas pedidas')
  return r.data
}

/** Descarrega as correções acumuladas, em ordem sorteada, e confere numa cópia que a ordem inversa dá no mesmo. */
async function deliver(w: World): Promise<void> {
  // Esgota as novas tentativas ainda agendadas para que cada parecer saia só quando pedido.
  for (let i = 0; i < 4; i++) { w.clock.advance(60_000); await w.settle() }
  const jobs = w.app.ai.pending().map(j => j.jobId)
  if (!jobs.length) return
  const order = jobs.map(id => ({ id, k: w.rnd() })).sort((a, b) => a.k - b.k).map(x => x.id)
  const copy = join(w.dir, `copia-${w.day}.sqlite`)
  w.app.ctx.db.exec(`VACUUM INTO '${copy.replaceAll("'", "''")}'`)
  const twin = w.open(copy)
  const real = w.app
  w.route = 'online'
  const send = async (app: App, ids: string[]) => {
    w.app = app
    for (const id of ids) { app.ai.retry(id); await w.settle() }
  }
  try {
    await send(twin, order.toReversed())
    await send(real, order)
    const last = rows(real, "SELECT g.attemptId, g.result FROM grades g WHERE g.current=1 AND g.source='ai' ORDER BY g.rowid DESC LIMIT 1")[0]
    if (last) real.engine.applyVerdict(String(last.attemptId), JSON.parse(String(last.result)), 'ai', { model: null, promptVersion: null })
    for (const why of sameState(real, twin)) w.fail('ordem invertida', `treino ${w.day}: ${why}`)
  } finally {
    w.app = real
    w.route = 'offline'
    twin.close()
  }
  w.count('entregas de pareceres')
  w.count('pareceres tardios', order.length)
}

const events = ['queda', 'saída', 'pausa', 'sono', 'janela', 'ociosidade', 'amanhã', 'queda na correção', 'queda após envio'] as const
let event: { kind: typeof events[number]; at: number } | null = null

const STUDENTS: Record<JourneyName, Student> = {
  iniciante: {
    start: '2026-01-05T09:00:00-03:00', ai: true, tutor: true, reads: 0.5, words: 0.55,
    answer(w, i) {
      const skill = 0.3 + w.day / 250
      if (i.assessment) return w.chance(skill) ? good(w, i) : w.chance(0.6) ? unknown : bad(w, i)
      return w.chance(skill + (i.hints.length ? 0.25 : 0) + (i.attemptNo > 1 ? 0.3 : 0)) ? good(w, i) : w.chance(0.35) ? unknown : bad(w, i)
    },
    seconds: w => 110 + Math.floor(w.rnd() * 60),
    act(w, v) {
      if (v.screen.type === 'fatigue-check') return must(w.app.engine.answerFatigue({ ...cmd(v), cause: (['hard', 'tired', 'interrupted', 'skip'] as const)[w.day % 4]! }))
      return w.chance(0.5) ? hint(w, v) : null
    },
    async end(w) {
      // Reteste externo, 30 dias depois do último treino.
      tomorrow(w.clock, 30)
      const t = must(w.app.engine.getToday())
      let v = must(w.app.engine.startOrResume({ programId: t.programId, ordinal: 90, kind: 'followup' }))
      v = await drive(w, STUDENTS.iniciante, v)
      w.expect('fim do programa', v.screen.type === 'summary', 'o reteste de 30 dias não terminou')
      w.count('retestes')
    },
  },
  offline: {
    start: '2026-02-02T07:30:00-03:00', ai: false, reads: 1, words: 0.95,
    answer: (w, i) => w.chance(0.97) ? { ...good(w, i), hesitated: w.chance(0.1) } : bad(w, i),
    seconds: w => 95 + Math.floor(w.rnd() * 40),
    end(w) { w.expect('sem conexão', w.provider.calls.length === 0, `${w.provider.calls.length} chamadas ao provedor em modo local`) },
  },
  interrupcoes: {
    start: '2026-01-07T19:00:00-03:00', ai: true, tutor: true, reads: 0.4, words: 0.75,
    answer: (w, i) => w.chance(0.72) ? { ...good(w, i), pasted: !i.assessment && w.chance(0.04) } : w.chance(0.3) ? unknown : bad(w, i),
    seconds: w => 100 + Math.floor(w.rnd() * 50),
    async before(w) {
      const next = w.day + 1
      // Limite da conta atingido entre os treinos 20 e 26, e de novo no 58; a retomada é decisão do aluno.
      if (next === 20 || next === 58) w.route = 'limit'
      if ((next === 26 || next === 61) && w.route === 'limit') { w.route = 'online'; w.app.ai.retry(); await w.settle(); w.count('retomadas da conta') }
      if (next % 9 === 0 && (w.counts['manutenções'] ?? 0) < next / 9 * 2) return visit(w)
      if (next % 13 === 0) { w.clock.set(`${w.date}T23:10:00-03:00`); w.count('treinos iniciados perto da meia-noite') }
      event = { kind: events[next % events.length]!, at: 3 + Math.floor(w.rnd() * 25) }
      return false
    },
    act: interrupt,
    gap: w => w.day % 17 === 0 ? 12 : w.day % 5 === 0 ? 1 + Math.floor(w.rnd() * 5) : 1,
  },
  tardio: {
    start: '2026-03-02T08:00:00-03:00', ai: true, reads: 0.3, words: 0.8,
    answer: (w, i) => w.chance(0.75) ? good(w, i) : w.chance(0.2) ? unknown : bad(w, i),
    seconds: w => 95 + Math.floor(w.rnd() * 50),
    before(w) { w.route = 'offline'; return false },
    async act(w, v, n) {
      // Em alguns dias a conexão volta por pouco tempo no meio do treino: pareceres antigos chegam com uma questão aberta.
      if (n !== 20 || w.day % 6 !== 2) return null
      w.route = 'online'
      w.app.ai.retry()
      await w.settle()
      w.route = 'offline'
      w.count('pareceres com treino aberto')
      const now = must(w.app.engine.getSession({ sessionId: v.sessionId }))
      if (v.screen.type === 'item' && now.screen.type === 'item') w.expect('retomada', v.screen.item.presentationId === now.screen.item.presentationId, 'parecer tardio trocou a questão aberta')
      return now
    },
    async after(w) {
      if (w.day % 11 !== 0) return
      await deliver(w)
      const a = rows(w.app, "SELECT a.id FROM attempts a JOIN grades g ON g.attemptId=a.id AND g.current=1 WHERE g.source='ai' AND g.status='judged' AND a.kind='answer' ORDER BY a.submittedAt DESC LIMIT 1")[0]
      if (!a) return
      w.route = 'online'
      must(w.app.engine.reviewGrade({ attemptId: String(a.id) }))
      await w.settle()
      w.route = 'offline'
      w.count('contestações')
    },
    end: deliver,
  },
}

/** Manutenção: 20 minutos, sem ordinal, e a data fica encerrada. */
async function visit(w: World): Promise<boolean> {
  const t = must(w.app.engine.getToday())
  if (!t.canMaintain) return false
  const v = await drive(w, STUDENTS.interrupcoes, must(w.app.engine.startOrResume({ programId: t.programId, ordinal: t.ordinal, kind: 'maintenance' })))
  const after = must(w.app.engine.getToday())
  w.expect('manutenção', v.screen.type === 'summary', `a revisão curta parou em ${v.screen.type}`)
  w.expect('manutenção', after.completed === t.completed && after.ordinal === t.ordinal, 'a revisão curta avançou o treino')
  w.expect('manutenção', after.state === 'planned', 'a revisão curta fechou o próximo treino')
  // §4.3: a questão em curso termina, com as novas tentativas dela; nenhuma outra abre depois do saldo. A visita é contínua, então relógio e tempo ativo coincidem.
  const late = rows(w.app, "SELECT (unixepoch(p.presentedAt)-unixepoch((SELECT min(startedAt) FROM activity_segments WHERE sessionId=p.sessionId)))/60.0 min FROM presentations p WHERE p.sessionId=?", v.sessionId).filter(r => Number(r.min) >= 20)
  w.expect('manutenção', !late.length, `atividade aberta aos ${late[0]?.min} min da revisão curta`)
  w.count('manutenções')
  return true
}

async function interrupt(w: World, v: SessionView, n: number): Promise<SessionView | null> {
  if (!event || n < event.at || v.track === 'maintenance') return null
  const { engine } = w.app
  const { kind } = event
  const item = v.screen.type === 'item' && v.screen.item.mode === 'answer' ? v.screen.item : null
  if (kind === 'queda na correção') {
    if (v.screen.type !== 'waiting') return null
  } else if (!item) return null
  event = null
  w.count(`interrupção: ${kind}`)
  if (item) must(engine.saveDraft({ presentationId: item.presentationId, text: 'rascunho', draftRevision: item.draftRevision }))
  if (kind === 'queda' || kind === 'queda na correção') w.reopen(false)
  else if (kind === 'saída') w.reopen(true)
  else if (kind === 'queda após envio') { must(engine.submitAnswer({ ...cmd(v), submissionId: `envio-${w.day}`, presentationId: item!.presentationId, unknown: false, pasted: false, hesitated: false, text: right(w.app, item!) })); w.reopen(false) }
  else if (kind === 'pausa' || kind === 'amanhã') { must(engine.pause({ ...cmd(v), reason: 'user' })); if (kind === 'amanhã') tomorrow(w.clock) }
  else if (kind === 'sono') { engine.lifecycle('suspend'); w.clock.sleep(5 * 3_600_000 % (DAY_MS / 8)); engine.lifecycle('resume') }
  else if (kind === 'janela') { engine.lifecycle('blur'); w.clock.advance(10 * 60_000); engine.lifecycle('focus') }
  else for (let i = 0; i < 60; i++) { w.clock.advance(5000); engine.tick() }
  const now = must(w.app.engine.getSession({ sessionId: v.sessionId }))
  w.expect('retomada', now.status === 'PAUSED', `depois de ${kind} a sessão ficou ${now.status}`)
  w.expect('retomada', now.activeMs - v.activeMs <= 3.6 * 60_000, `${kind} contou ${Math.round((now.activeMs - v.activeMs) / 1000)} s como treino`)
  const back = begin(w.app)
  w.expect('retomada', back.sessionId === v.sessionId, `${kind} abriu outra sessão`)
  if (item && kind !== 'queda após envio') {
    w.expect('retomada', back.screen.type === 'item' && back.screen.item.presentationId === item.presentationId && back.screen.item.draft === 'rascunho', `${kind} perdeu a questão ou o rascunho`)
  }
  return back
}

/** Joga até o resumo ou uma pausa. Cada tela passa pelo exame de vazamento. */
async function drive(w: World, s: Student, v: SessionView): Promise<SessionView> {
  for (let n = 0; n < 1500; n++) {
    w.count('telas')
    for (const why of checkView(v, w.vocab)) w.fail('vazamento em tela', why)
    if (v.screen.type === 'summary' || v.screen.type === 'paused') return v
    const moved = await s.act?.(w, v, n)
    if (moved) { v = moved; if (v.screen.type === 'paused') return v }
    if (v.screen.type === 'words') { v = word(w, s, v); continue }
    v = await step(w.app, w.clock, v, { answer: i => s.answer(w, i), seconds: i => s.seconds(w, i) })
  }
  throw new Error(`laço sem saída no treino ${w.day + 1}`)
}

/** Uma tela de palavra: lê, responde ou segue. */
function word(w: World, s: Student, v: SessionView): SessionView {
  if (v.screen.type !== 'words') return v
  spend(w.app, w.clock, v.screen.word.feedback ? 3000 : 7000, v.sessionId)
  v = must(w.app.engine.getSession({ sessionId: v.sessionId }))
  if (v.screen.type !== 'words') return v
  const { word: x } = v.screen
  if (x.feedback) return must(w.app.engine.nextItem(cmd(v)))
  const key = w.vocab.word(x.wordId)!, hit = w.chance(s.words)
  const text = x.step === 'present' ? '' : x.step === 'meaning' ? (hit ? key.meaningPt : key.distractorsPt[0]!) : hit ? key.recallForm : WRONG
  return must(w.app.engine.answerWord({ ...cmd(v), wordId: x.wordId, text, unknown: false }))
}

/** Leitura extra depois do treino, dentro do que sobra da data. */
function read(w: World, s: Student): void {
  const { engine } = w.app
  const offer = must(engine.getToday()).extraReading
  const { track, activeMs } = rows(w.app, "SELECT track, activeMs FROM sessions WHERE kind='day' AND ordinal=?", w.day)[0]!
  // A leitura do dia 90 não existe: ele é só prova.
  if (w.day < 90) w.offers.push({ day: w.day, track: String(track), session: Math.round(Number(activeMs) / 6000) / 10, minutes: offer?.minutes ?? 0 })
  if (!offer || offer.status === 'full') return
  if (offer.kind === 'daily' && !w.chance(s.reads)) return
  let r = must(engine.startReading())
  const beat = (n: number) => { for (let i = 0; i < n; i++) { w.clock.advance(5000); engine.tick(); must(engine.readingBeat({ readingId: r.readingId })) } }
  beat(24 + Math.floor(w.rnd() * 200))
  const known = r.paragraphs.join(' ').match(/[A-Za-z]+/g)!.find(x => w.vocab.gloss(x))!
  const asked = engine.readingLookup({ readingId: r.readingId, word: known })
  w.expect('leitura extra', asked.ok === (r.kind === 'daily'), r.kind === 'check' ? 'a medição aceitou consulta de palavra' : 'o glossário não respondeu')
  r = must(engine.endReading({ readingId: r.readingId }))
  if (r.kind === 'check') {
    w.expect('leitura extra', !r.paragraphs.length && !r.result && !JSON.stringify(r.questions).includes('"answer"'), 'a medição mostrou o texto, o placar ou o gabarito')
    beat(12)
    const key = w.vocab.reading(w.day)!.questions
    r = must(engine.answerReading({ readingId: r.readingId, answers: key.map(q => ({ id: q.id, option: w.chance(s.words) ? q.answer : null })) }))
  }
  w.expect('leitura extra', r.status === 'done', `a leitura terminou em ${r.status}`)
}

/** Percorre a jornada até `days` treinos concluídos. */
export async function journey(name: JourneyName, o: { dir: string; days: number; seed: number }): Promise<Report> {
  const clockStart = performance.now()
  const s = STUDENTS[name]
  mkdirSync(o.dir, { recursive: true })
  const w = new World(o.dir, o.seed, s.start, s.ai)
  const from = w.date
  if (s.tutor && !w.app.tutor.configure({ enabled: true, consent: true })) throw new Error('o professor não ligou')
  const missing = Array.from({ length: Math.min(o.days, 89) }, (_, i) => i + 1).filter(d => !w.app.ctx.content.practice(d, 'x').length)
  if (missing.length) throw new Error(`Falta conteúdo nos dias ${missing.join(', ')}. A simulação não pula nem inventa dias.`)

  const noise = console.error
  console.error = (...a: unknown[]) => { w.fail('erros internos', a.map(x => x instanceof Error ? x.stack : String(x)).join(' ').slice(0, 600)) }
  try {
    let stuck = 0
    for (let done = w.day; done < o.days;) {
      if (++stuck > 40) throw new Error(`o treino ${done + 1} não termina: 40 retomadas sem concluir`)
      if (must(w.app.engine.getToday()).state === 'closed') { tomorrow(w.clock); continue }
      const fresh = must(w.app.engine.getToday()).state !== 'resume'
      if (fresh && await s.before?.(w)) { tomorrow(w.clock); continue }
      const overdue = fresh ? dueCards(w) : 0
      const v = await drive(w, s, begin(w.app))
      const served = rows(w.app, "SELECT count(*) n FROM presentations WHERE sessionId=? AND slot='review'", v.sessionId)[0]!.n
      if (fresh && (v.track === 'normal' || v.track === 'intensive')) w.expect('revisões vencidas', !overdue || !!served, `treino ${v.ordinal}: ${overdue} cartões vencidos e nenhuma revisão`)
      if (w.day === done) continue
      w.expect('ordinais', w.day === done + 1, `de ${done} para ${w.day} treinos numa data`)
      done = w.day
      w.current = done + 1
      stuck = 0
      await s.after?.(w)
      if (s.tutor && w.route === 'online') await w.settle()
      read(w, s)
      tomorrow(w.clock, s.gap?.(w) ?? 1)
    }
    if (o.days === 90) {
      finished(w)
      await s.end?.(w)
      finished(w)
    } else if (name === 'tardio') await deliver(w)
    if (s.ai && name !== 'tardio') { w.route = 'online'; w.app.ai.retry(); await w.settle() }
    const checks = await audit(w, o.days)
    return {
      journey: name, label: LABELS[name], seed: o.seed, days: o.days, from, to: w.date, seconds: Math.round((performance.now() - clockStart) / 1000), fingerprint: fingerprint(w.app), counts: w.counts, checks, steps: w.steps(), offers: w.offers,
    }
  } finally {
    console.error = noise
    w.app.close()
  }
}

const dueCards = (w: World) => Number(rows(w.app, 'SELECT count(*) n FROM cards WHERE dueAt<=?', new Date(w.clock.now()).toISOString())[0]!.n)

/** Depois do 90 não existe outro treino, em nenhuma data, e o relatório continua acessível. */
function finished(w: World): void {
  for (const days of [0, 1, 1, 7]) {
    if (days) tomorrow(w.clock, days)
    const t = must(w.app.engine.getToday())
    w.expect('fim do programa', t.state === 'finished' && t.completed === 90 && t.ordinal === 90, `Hoje mostra ${t.state} ${t.ordinal}`)
    for (const ordinal of [90, 91]) w.expect('fim do programa', !w.app.engine.startOrResume({ programId: t.programId, ordinal }).ok, `o treino ${ordinal} abriu depois do fim`)
    w.expect('fim do programa', !w.app.engine.startOrResume({ programId: t.programId, ordinal: 90, kind: 'maintenance' }).ok, 'manutenção abriu depois do fim')
    w.expect('fim do programa', w.app.progress.getProgress().report !== null, 'relatório inacessível')
  }
}
