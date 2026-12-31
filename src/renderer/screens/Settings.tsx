import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Commands, NewsTopic, SettingsView } from '../../shared/api.ts'
import { useAction, useLoad } from '../client.ts'
import { PrefRow, Switch, ZonePicker } from '../controls.tsx'
import { Button, Dialog, ErrorNote, Title, date } from '../ui.tsx'
import { RestoreButton } from './Restore.tsx'
import { TutorRow } from './Tutor.tsx'

type ViewCommand = { [K in keyof Commands]: Commands[K]['out'] extends SettingsView ? K : never }[keyof Commands]
type Row = 'ai' | 'news' | 'profile' | 'backup' | 'advanced'
const topics: [NewsTopic, string][] = [['brazil', 'Brasil'], ['politics', 'Política'], ['tech', 'Tecnologia'], ['ai', 'IA'], ['travel', 'Viagem'], ['curiosities', 'Curiosidades']]
const guide = 'https://code.claude.com/docs/en/setup'
const size = (b: number) => (b < 1e6 ? `${Math.ceil(b / 1e3)} KB` : `${(b / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`)

/** O Claude informa a renovação em inglês ("Dec 30, 3pm (America/Sao_Paulo)"). Sem hora reconhecida, fica só o aviso do limite. */
const renewal = (raw: string) => {
  const t = /\b(\d{1,2})(?::(\d\d))?\s*([ap])m\b/i.exec(raw)
  if (!t) return null
  const month = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})\b/i.exec(raw)
  const months: Record<string, string> = { feb: 'fev', apr: 'abr', may: 'mai', aug: 'ago', sep: 'set', oct: 'out', dec: 'dez' }
  const hour = (Number(t[1]) % 12) + (t[3]!.toLowerCase() === 'p' ? 12 : 0)
  const day = month ? `em ${month[2]} ${months[month[1]!.toLowerCase()] ?? month[1]!.toLowerCase()} ` : ''
  return `renova ${day}às ${hour}h${t[2] && t[2] !== '00' ? t[2] : ''}`
}
const account = ({ mode, status, renewsAt, usedToday, dailyLimit }: SettingsView['ai']) => {
  if (mode === 'local') return 'Modo local'
  if (status === 'limit') return ['Limite atingido', renewsAt && renewal(renewsAt)].filter(Boolean).join(', ')
  if (status !== 'ready' && status !== 'unchecked') return 'Desconectada'
  if (usedToday >= dailyLimit) return 'Limite do dia atingido'
  // Autorizada e ainda não verificada nesta abertura do app.
  return status === 'ready' ? 'Conectada' : 'Autorizada'
}

export function Settings({ section, onReset }: { section: 'ai' | null; onReset(): void }) {
  const { data: s, set, error, load } = useLoad('getSettings')
  const { data: pending, load: loadPending } = useLoad('getPending')
  const action = useAction()
  const [dialog, setDialog] = useState<'consent' | 'test' | 'reset' | null>(null)
  // O retorno de cada ação aparece na linha de onde ela partiu.
  const [at, setAt] = useState<Row | null>(null)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => window.read90.on((e) => {
    if (e.type !== 'settings') return
    set(e.view)
    void loadPending()
  }), [set, loadPending])

  if (!s) return <section className="column page"><Title>Preferências</Title><ErrorNote error={error} onRetry={() => void load()} /></section>

  const act = async <K extends ViewCommand>(row: Row, name: K, input: Commands[K]['in'], done?: (s: SettingsView) => string) => {
    setAt(row)
    setNote(null)
    const r = (await action.run(name, input)) as SettingsView | null
    if (!r) return false
    set(r)
    if (done) setNote(done(r))
    void loadPending()
    return true
  }
  const save = async (row: Row, name: 'exportBackup' | 'exportReport') => {
    setAt(row)
    setNote(null)
    const r = name === 'exportBackup' ? await action.run(name, undefined) : await action.run(name, { format: 'learning' })
    if (!r) return false
    setNote(`Arquivo salvo em ${r.path}`)
    if (name === 'exportBackup') void load()
    return true
  }
  const { ai, storage, adaptive, news } = s
  const busy = action.busy
  // Perfil antigo, com histórico: a comparação só começa depois da escolha. Perfil novo já começa ligado.
  const choosing = !adaptive.asked && !adaptive.enabled
  const local = ai.mode === 'local'
  const limited = ai.status === 'limit'
  const broken = !local && ai.status !== 'ready' && ai.status !== 'unchecked'
  const recheck = ai.status === 'missing-cli' || ai.status === 'logged-out' || ai.status === 'ambiguous-route' || ai.status === 'unsupported'
  const line = (v: SettingsView) => (v.ai.renewsAt ? v.ai.statusLine.replace(`Renova: ${v.ai.renewsAt}`, (renewal(v.ai.renewsAt) ?? v.ai.renewsAt).replace(/^r/, 'R')) : v.ai.statusLine)
  const outcome = (row: Row) => at === row && !dialog && <><ErrorNote error={action.error} />{note && <p className="note result" role="status">{note}</p>}</>
  const exportBackup = <Button kind={storage.backupFailedAt ? 'text' : 'secondary'} disabled={busy} onClick={() => void save('backup', 'exportBackup')}>Exportar backup</Button>
  const link = (url: string, text: string) => <Button onClick={() => void action.run('openExternal', { url })}>{text}</Button>

  return (
    <section className="column page settings">
      <Title focus={section !== 'ai'}>Preferências</Title>

      <div className="prefs">
        <PrefRow title="Conta Claude" value={account(ai)} open={section === 'ai'} foot={outcome('ai')}
          action={broken && <Button disabled={busy} onClick={() => void (recheck ? act('ai', 'testAI', { inference: false }) : act('ai', 'retryPending', {}))}>Tentar de novo</Button>}>
          {broken && !limited && <p>{line(s)}</p>}
          <div className="actions">
            {local ? <Button kind="primary" disabled={busy} onClick={() => setDialog('consent')}>Usar minha conta Claude</Button>
              : <Button kind="secondary" disabled={busy} onClick={() => void act('ai', 'configureAI', { mode: 'local' })}>Usar modo local</Button>}
            {broken && (ai.status === 'missing-cli' || ai.status === 'logged-out') && link(guide, 'Abrir o guia do Claude Code')}
          </div>
          {pending && pending.length > 0 && (
            <div>
              <h3>Correções pendentes</h3>
              <ul className="rows">
                {pending.map((j) => (
                  <li key={j.jobId}><div><span>{j.label}</span><small>{j.status}, desde {date(j.since)}</small></div>
                    {!local && <Button className="side" disabled={busy} aria-label={`Tentar de novo: ${j.label}`} onClick={() => void act('ai', 'retryPending', { jobId: j.jobId })}>Tentar de novo</Button>}</li>
                ))}
              </ul>
            </div>
          )}
        </PrefRow>

        <TutorRow s={s} onChange={set} />

        <PrefRow title="Notícias reais" value={news.enabled ? topics.filter(([t]) => news.topics.includes(t)).map(([, name]) => name).join(', ') : 'Desligadas'} foot={outcome('news')}>
          <Switch label="Buscar notícias novas" note="O app lê notícias públicas nos sites listados e não envia seus dados." checked={news.enabled} disabled={busy}
            onChange={(enabled) => void act('news', 'setNews', { enabled, topics: news.topics.length ? news.topics : topics.map(([t]) => t) })} />
          {news.enabled && <>
            <label className="field-label" htmlFor="news-query">O que você quer ler?</label>
            <Field key={news.query} id="news-query" value={news.query} maxLength={200} onSave={(query) => act('news', 'setNews', { enabled: true, topics: news.topics, query })} />
            <p className="note">Ex.: inteligência artificial, programação, política do Brasil. O Claude procura na internet e escreve em inglês no seu nível. Os textos entram na leitura extra em uns 2 minutos.</p>
          </>}
          {news.enabled && (
            <fieldset className="topics">
              <legend className="sr">Temas</legend>
              {topics.map(([t, name]) => {
                const on = news.topics.includes(t)
                // Sem nenhum tema não há o que buscar: o último fica marcado.
                return <label key={t}><input type="checkbox" checked={on} disabled={busy || (on && news.topics.length === 1)} onChange={() => void act('news', 'setNews', { enabled: true, topics: topics.map(([o]) => o).filter((o) => (o === t ? !on : news.topics.includes(o))) })} />{name}</label>
              })}
            </fieldset>
          )}
          <p className="note">Sites: {news.sources.join(', ')}.</p>
          {news.enabled && news.statusLine && <p className="note" role="status">{news.statusLine}</p>}
        </PrefRow>

        <PrefRow title="Perfil" value={s.name}><Profile s={s} onChange={set} /></PrefRow>


        <PrefRow title="Backup" value={storage.backupFailedAt ? 'Último backup automático falhou' : storage.lastBackupAt ? date(storage.lastBackupAt) : 'Nenhum'} foot={outcome('backup')}
          action={storage.backupFailedAt && exportBackup}>
          <div className="actions">
            {!storage.backupFailedAt && exportBackup}
            <RestoreButton onRestored={onReset} />
          </div>
          <p className="note">O arquivo contém suas respostas sem criptografia.</p>
        </PrefRow>

        <PrefRow title="Avançado" value={choosing ? 'Falta uma escolha' : ''} foot={outcome('advanced')}>
          {!choosing ? (
            <Switch label="Comparar formatos de treino" note="Usa uma parte pequena do treino. As provas não mudam." checked={adaptive.enabled} onChange={(value) => void act('advanced', 'setAdaptiveEnabled', { value, revision: adaptive.revision })} />
          ) : (
            <div className="choice">
              <h3>Comparar formatos de treino</h3>
              <p>O Read90 compara duas formas de praticar em uma parte pequena do treino e usa mais a que funcionar melhor para você. As provas e o tempo total não mudam. Os dados ficam neste Mac.</p>
              <div className="actions">
                <Button kind="secondary" disabled={busy} onClick={() => void act('advanced', 'setAdaptiveEnabled', { value: true, revision: adaptive.revision })}>Ativar comparação</Button>
                <Button kind="secondary" disabled={busy} onClick={() => void act('advanced', 'setAdaptiveEnabled', { value: false, revision: adaptive.revision })}>Manter o treino padrão</Button>
              </div>
            </div>
          )}
          <dl className="facts">
            <div><dt><label htmlFor="limit">Limite diário de envios</label></dt><dd>
              <Field id="limit" type="number" min={0} max={500} required value={String(ai.dailyLimit)} onSave={(v) => act('advanced', 'updateSettings', { dailyLimit: Number(v) })} />
            </dd></div>
            <div><dt>Envios hoje</dt><dd>{ai.usedToday}</dd></div>
            {ai.failuresToday > 0 && <div><dt>Falhas hoje</dt><dd>{ai.failuresToday}</dd></div>}
            <div><dt>Correções na fila</dt><dd>{ai.queue}</dd></div>
            <div><dt>Conexão</dt><dd className="pair-actions">
              {!local && <Button disabled={busy} onClick={() => setDialog('test')}>Testar com um envio</Button>}
              <Button disabled={busy} onClick={() => void act('advanced', 'testAI', { inference: false }, line)}>Verificar conexão</Button>
            </dd></div>
            <div><dt>Executável</dt><dd>{ai.execPath && <span className="path">{ai.execPath}</span>}<Button disabled={busy} onClick={() => void act('advanced', 'pickExecutable', undefined)}>Selecionar executável</Button></dd></div>
            <div><dt>Modelo</dt><dd>{ai.requested}</dd></div>
            <div><dt>Pasta</dt><dd className="path">{storage.path}</dd></div>
            <div><dt>Espaço usado</dt><dd>{size(storage.bytes)}</dd></div>
            <div><dt>Registro do piloto</dt><dd><Button aria-label="Exportar registro do piloto" disabled={busy} onClick={() => void save('advanced', 'exportReport')}>Exportar</Button></dd></div>
            <div><dt>Diagnóstico técnico</dt><dd><Button aria-label="Copiar diagnóstico técnico" onClick={() => void navigator.clipboard.writeText(`Read90 ${s.version} | ia ${ai.mode}/${ai.status} | fila ${ai.queue} | falhas ${ai.failuresToday} | banco ${storage.bytes}`).then(() => { setAt('advanced'); setNote('Diagnóstico técnico copiado.') })}>Copiar</Button></dd></div>
            <div><dt>Versão</dt><dd>{s.version}</dd></div>
          </dl>
          <p className="note">Lista de palavras: {link('https://www.newgeneralservicelist.com', 'New General Service List 1.2')}, de Browne, C., Culligan, B. e Phillips, J., licença {link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}. O Read90 selecionou as palavras e acrescentou sentidos e frases, sob a mesma licença. Os autores não participam do Read90 nem o endossam.</p>
          <p className="note">Meditações: Lia Rocco e Patrícia Lima, {link('https://educapes.capes.gov.br/handle/capes/564131', 'IFCE')}, licença {link('https://creativecommons.org/licenses/by-nc/3.0/br/', 'CC BY-NC 3.0 BR')}, reduzidas.</p>
          <p className="last"><Button className="danger" disabled={busy} onClick={() => setDialog('reset')}>Começar nova jornada</Button></p>
        </PrefRow>
      </div>

      {dialog === 'consent' && (
        <Dialog title="Usar sua conta Claude nas correções" onClose={() => setDialog(null)}>
          <p>Para corrigir textos, o Read90 envia ao Claude o enunciado, o trecho necessário, os critérios de correção e a sua resposta. Seu nome, seu histórico completo e outros arquivos não são enviados.</p>
          <p>Os envios usam o limite da sua assinatura, o mesmo do resto do seu uso do Claude. Se o uso adicional pago estiver ativo na sua conta, pode haver cobrança. Confira isso nas configurações da conta antes de autorizar.</p>
          {s.ai.queue > 0 && <p>{s.ai.queue === 1 ? 'A resposta que já espera correção também será enviada.' : `As ${s.ai.queue} respostas que já esperam correção também serão enviadas.`}</p>}
          <p>Sem autorizar, você treina em modo local e as correções de texto ficam aguardando.</p>
          <ErrorNote error={action.error} />
          <Footer>
            <Button kind="primary" disabled={busy} onClick={() => void act('ai', 'configureAI', { mode: 'subscription', consent: true }).then((ok) => { if (ok) setDialog(null) })}>Autorizar envios</Button>
            <Button disabled={busy} onClick={() => setDialog(null)}>Continuar em modo local</Button>
          </Footer>
        </Dialog>
      )}
      {dialog === 'test' && (
        <Dialog title="Testar com um envio real?" onClose={() => setDialog(null)}>
          <p>O teste faz uma chamada ao Claude, usa o limite da sua assinatura e conta nos envios de hoje.</p>
          <Footer>
            <Button kind="primary" disabled={busy} onClick={() => { setDialog(null); void act('advanced', 'testAI', { inference: true }, line) }}>Fazer o teste</Button>
            <Button onClick={() => setDialog(null)}>Cancelar</Button>
          </Footer>
        </Dialog>
      )}
      {dialog === 'reset' && <Reset onClose={() => setDialog(null)} onBackup={() => save('backup', 'exportBackup')} onDone={onReset} />}
    </section>
  )
}

const Footer = ({ children }: { children: ReactNode }) => <div className="actions">{children}</div>

/** Salva ao sair do campo ou com Enter. Valor inválido volta ao que estava salvo. */
function Field({ value, onSave, ...rest }: { id: string; value: string; onSave(value: string): Promise<boolean>; type?: string; min?: number; max?: number; maxLength?: number; required?: boolean }) {
  const [text, setText] = useState(value)
  const saved = useRef(value)
  const commit = async (el: HTMLInputElement) => {
    const next = el.value.trim()
    if (next === saved.current) return setText(next)
    if (!el.checkValidity() || (rest.required && !next)) return setText(saved.current)
    const before = saved.current
    saved.current = next
    // Se a gravação falhar, o texto fica e a próxima saída tenta de novo.
    if (!await onSave(next)) saved.current = before
  }
  return <input {...rest} value={text} onChange={(e) => setText(e.target.value)} onBlur={(e) => void commit(e.currentTarget)} onKeyDown={(e) => { if (e.key === 'Enter') void commit(e.currentTarget) }} />
}

function Profile({ s, onChange }: { s: SettingsView; onChange(s: SettingsView): void }) {
  const { error, run } = useAction()
  const [saved, setSaved] = useState<string | null>(null)
  const save = async (field: string, patch: Commands['updateSettings']['in']) => {
    setSaved(null)
    const r = await run('updateSettings', patch)
    if (r) {
      onChange(r)
      setSaved(field)
    }
    return r !== null
  }
  const label = (id: string, text: string) => <div className="field-name"><label htmlFor={id}>{text}</label><span role="status">{saved === id && 'Salvo'}</span></div>
  return (
    <div className="form">
      {label('name', 'Nome')}
      <Field id="name" required maxLength={60} value={s.name} onSave={(name) => save('name', { name })} />
      {label('interests', 'Interesses, separados por vírgula')}
      <Field id="interests" value={s.interests.join(', ')} onSave={(v) => save('interests', { interests: v.split(',').map((i) => i.trim()).filter(Boolean) })} />
      {label('timezone', 'Fuso horário')}
      <ZonePicker id="timezone" value={s.timezone} onChange={(timezone) => { if (timezone !== s.timezone) void save('timezone', { timezone }) }} />
      <ErrorNote error={error} />
    </div>
  )
}

function Reset({ onClose, onBackup, onDone }: { onClose(): void; onBackup(): Promise<boolean>; onDone(): void }) {
  const [text, setText] = useState('')
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  const phrase = 'NOVA JORNADA'
  return (
    <Dialog title="Começar uma nova jornada?" onClose={onClose}>
      <p>O próximo treino volta ao dia 1. A jornada atual fica arquivada neste Mac, junto com os backups automáticos.</p>
      <p><Button disabled={busy} onClick={() => void onBackup().then(setSaved)}>{saved ? 'Backup exportado' : 'Exportar um backup antes'}</Button></p>
      <label className="field-label" htmlFor="confirm">Digite {phrase} para confirmar</label>
      <input id="confirm" value={text} autoComplete="off" onChange={(e) => setText(e.target.value)} />
      <ErrorNote error={error} />
      <Footer>
        <Button className="danger" kind="secondary" disabled={busy || text.trim() !== phrase} onClick={() => void run('newProgram', { confirm: phrase }).then((r) => { if (r) onDone() })}>Começar nova jornada</Button>
        <Button onClick={onClose}>Cancelar</Button>
      </Footer>
    </Dialog>
  )
}
