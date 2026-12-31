// Provedor pela CLI oficial do Claude Code, com o login da assinatura (PRD §14.1). Nada aqui registra texto do aluno.
import { spawn } from 'node:child_process'
import { accessSync, constants, mkdirSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import type { AiErrorCode, AiMeta, AiProvider, AiResult, Item, ReaderProvider, TutorProvider } from '../domain/types.ts'
import { EFFORT, inferenceArgs, MODEL, PINNED_ENV, REQUIRED_FLAGS } from './args.ts'
import { CONNECTION, EVALUATOR, GENERATOR, gradeInput, practiceInput, SECOND, solveInput, SOLVER, TUTOR, tutorInput } from './prompts.ts'
import { DOUBT, DOUBT_SCHEMA, doubtInput, EASY, EASY_SCHEMA, easyInput, EXPLAIN, explainInput, isEasy, isSearch, NOTE_SCHEMA, readDoubt, readNote, SEARCH, SEARCH_SCHEMA } from './reader.ts'
import { checkVerdict, isItem, isPlan, isSolution, ITEMS_SCHEMA, OK_SCHEMA, PLAN_SCHEMA, SOLUTION_SCHEMA, VERDICT_SCHEMA } from './validate.ts'

type Route = Awaited<ReturnType<AiProvider['checkRoute']>>
type Env = Record<string, string | undefined>
export type ClaudeOptions = {
  /** Escolha do usuário; null procura nos lugares usuais. Lida a cada envio. */
  execPath(): string | null
  /** Pasta vazia do app, usada como diretório de trabalho. */
  workDir: string
  env?: Env
  timeoutMs?: number
  /** Prazo do professor e da versão fácil, que ninguém espera. */
  tutorTimeoutMs?: number
  maxBytes?: number
}

/** Detalhe de um parecer que se contradiz: a fila pede segunda análise em vez de repetir o mesmo pedido. */
export const CONTRADICTORY = 'parecer contraditório'

/** Credencial, provedor ou endereço alternativo no ambiente: a cobrança deixaria de ser a da assinatura. */
const ALTERNATE = /^(ANTHROPIC_(API_KEY|AUTH_TOKEN|BASE_URL|UNIX_SOCKET|PROFILE|CUSTOM_HEADERS|FEDERATION_\w+|IDENTITY_\w+|(AWS|BEDROCK|FOUNDRY|GOOGLE_CLOUD|VERTEX)_\w+)|CLAUDE_CODE_(USE_\w+|OAUTH_\w+|API_\w+)|AWS_BEARER_TOKEN_BEDROCK|(BEDROCK|VERTEX)_BASE_URL)$/
export const alternateRoute = (env: Env): string[] => Object.keys(env).filter((k) => ALTERNATE.test(k) && env[k])

const KEEP = ['HOME', 'USER', 'LOGNAME', 'SHELL', 'TMPDIR', 'LANG', 'LC_ALL', 'LC_CTYPE', 'CLAUDE_CONFIG_DIR',
  'HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY', 'https_proxy', 'http_proxy', 'no_proxy', 'NODE_EXTRA_CA_CERTS']
const SYSTEM_PATH = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin']

function childEnv(env: Env, bin: string): Env {
  const out: Env = { ...PINNED_ENV }
  for (const k of KEEP) if (env[k]) out[k] = env[k]
  // Pelo Finder o PATH é mínimo e a CLI instalada por npm começa com "env node".
  out.PATH = [...new Set([dirname(bin), ...(env.PATH ?? '').split(delimiter).filter(Boolean), ...SYSTEM_PATH])].join(delimiter)
  return out
}

function executable(path: string): boolean {
  try { accessSync(path, constants.X_OK); return statSync(path).isFile() } catch { return false }
}

/** Nota curta em português, ou a recusa. */
const toNote = (raw: unknown): { ok: true; value: { notePt: string } } | { ok: false; detail: string } => {
  const notePt = readNote(raw)
  return notePt ? { ok: true, value: { notePt } } : { ok: false, detail: 'Explicação fora do formato.' }
}

export function locateClaude(chosen: string | null, env: Env = process.env): string | null {
  // Escolha explícita que sumiu não é trocada por outra em silêncio.
  if (chosen) return executable(chosen) ? chosen : null
  const home = env.HOME ?? homedir()
  const nvm = join(home, '.nvm/versions/node')
  let versions: string[] = []
  try { versions = readdirSync(nvm).sort().reverse().map((v) => join(nvm, v, 'bin')) } catch { /* sem nvm */ }
  const dirs = [...(env.PATH ?? '').split(delimiter).filter(Boolean), join(home, '.local/bin'), join(home, '.claude/local'), ...SYSTEM_PATH,
    join(home, '.npm-global/bin'), join(home, '.volta/bin'), join(home, '.bun/bin'), ...versions]
  return dirs.map((d) => join(d, 'claude')).find(executable) ?? null
}

type Run = { stdout: string; stderr: string; code: number | null; end: 'exit' | 'timeout' | 'cancelled' | 'overflow' | 'spawn' }

function run(bin: string, args: string[], o: { env: Env; cwd: string; stdin: string; timeoutMs: number; maxBytes: number; signal?: AbortSignal }): Promise<Run> {
  return new Promise((resolve) => {
    // Grupo próprio: o cancelamento alcança também o que a CLI tiver iniciado.
    const child = spawn(bin, args, { cwd: o.cwd, env: o.env as NodeJS.ProcessEnv, stdio: ['pipe', 'pipe', 'pipe'], shell: false, detached: true })
    const out: Buffer[] = []; const err: Buffer[] = []
    let size = 0
    let end: Run['end'] = 'exit'
    let force: NodeJS.Timeout | undefined
    const kill = (signal: NodeJS.Signals) => { try { process.kill(-child.pid!, signal) } catch { /* já saiu */ } }
    const stop = (why: Run['end']) => {
      if (end !== 'exit' || !child.pid) return
      end = why
      kill('SIGTERM')
      force = setTimeout(kill, 1000, 'SIGKILL')
    }
    const timer = setTimeout(stop, o.timeoutMs, 'timeout')
    const abort = () => stop('cancelled')
    o.signal?.addEventListener('abort', abort, { once: true })
    const collect = (list: Buffer[]) => (chunk: Buffer) => {
      size += chunk.length
      if (size > o.maxBytes) stop('overflow')
      else list.push(chunk)
    }
    child.stdout.on('data', collect(out))
    child.stderr.on('data', collect(err))
    child.stdin.on('error', () => { /* o processo pode sair antes de ler */ })
    child.on('error', () => { if (!child.pid) finish(null, 'spawn') })
    child.on('close', (code) => finish(code, child.pid ? end : 'spawn'))
    function finish(code: number | null, why: Run['end']) {
      clearTimeout(timer); clearTimeout(force)
      o.signal?.removeEventListener('abort', abort)
      resolve({ stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), code, end: why })
    }
    child.stdin.end(o.stdin)
  })
}

type Failure = { code: AiErrorCode; uncertain: boolean; detail: string }
const fail = (code: AiErrorCode, detail: string, uncertain = false): Failure => ({ code, detail, uncertain })

/** Classifica a mensagem de erro da CLI. O texto original nunca sai daqui; de um limite sai só o horário informado. */
export function classify(text: string): Failure | null {
  if (/you['’]ve hit your|usage limit reached|(weekly|session|5-hour|sonnet) limit|credit balance|(out of|requires?) (extra usage|usage credits)|usage credits ran out/i.test(text)) {
    return fail('limit', /\bresets (?:at |in )?([\w:,. ]{1,40}(?:\([\w/+ -]{1,40}\))?)/i.exec(text)?.[1]?.trim() ?? '')
  }
  if (/not logged in|\/login|login expired|authentication|unauthorized|oauth token|invalid api key|\b401\b|\b403\b/i.test(text)) return fail('auth', 'O login do Claude Code não foi aceito.')
  if (/selected model|model\b.{0,80}\bnot (found|available|a recognized)|unknown option|invalid.{0,20}effort|json-schema is not/i.test(text)) return fail('unsupported', 'A versão ou a conta não aceitou Sonnet 5.6 com esforço médio.')
  if (/usage policy|unable to respond to this request|content filtering|can['’]t help with this|safeguards|safety measures/i.test(text)) return fail('refused', 'O Claude recusou o pedido.')
  if (/mid-response|before a response|before any complete data|stream idle|timed out|timeout|aborted|socket|ECONNRESET/i.test(text)) return fail('timeout', 'A conexão caiu durante a resposta.', true)
  if (/unable to connect|connection refused|no internet|can['’]t reach|connection error|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ENETUNREACH|fetch failed|overloaded|high load|temporarily limiting|\b(429|5\d\d)\b/i.test(text)) return fail('offline', 'Serviço ou conexão indisponível.')
  return null
}

const isRequested = (model: string) => new RegExp(`^${MODEL}(-\\d{8})?(\\[\\w+\\])?$`).test(model)

type Envelope = {
  type?: unknown; subtype?: unknown; is_error?: unknown; result?: unknown; errors?: unknown; stop_reason?: unknown
  structured_output?: unknown; modelUsage?: unknown; session_id?: unknown
}
function envelope(stdout: string): Envelope | null {
  try {
    const v = JSON.parse(stdout) as Envelope | null
    return v && typeof v === 'object' && v.type === 'result' ? v : null
  } catch { return null }
}

const ROUTE_TTL = 5 * 60_000

export function createClaudeProvider(o: ClaudeOptions): AiProvider & TutorProvider & ReaderProvider {
  const env = o.env ?? process.env
  const { workDir } = o
  const timeoutMs = o.timeoutMs ?? 25_000
  const maxBytes = o.maxBytes ?? 2_000_000
  let supported: { bin: string; mtime: number; version: string | null } | null = null
  let ready: { bin: string; at: number } | null = null

  const admin = (bin: string, args: string[]) => run(bin, args, { env: childEnv(env, bin), cwd: workDir, stdin: '', timeoutMs: 15_000, maxBytes })

  async function checkRoute(): Promise<Route> {
    ready = null
    const bin = locateClaude(o.execPath(), env)
    const no = (status: Route['status'], detail: string): Route => ({ status, detail, execPath: bin, version: supported?.bin === bin ? supported.version : null })
    if (!bin) return no('missing-cli', 'Claude Code não encontrado neste Mac.')
    const other = alternateRoute(env)
    if (other.length) return no('ambiguous-route', `Há outra forma de acesso configurada (${other.join(', ')}). Remova-a para usar só a assinatura.`)
    mkdirSync(workDir, { recursive: true })
    if (readdirSync(workDir).some((f) => f !== '.DS_Store')) return no('unsupported', 'A pasta de trabalho do Claude deveria estar vazia.')

    const mtime = statSync(bin).mtimeMs
    if (supported?.bin !== bin || supported.mtime !== mtime) {
      supported = null
      const [version, help] = await Promise.all([admin(bin, ['--version']), admin(bin, ['--help'])])
      if (help.end !== 'exit' || help.code !== 0 || REQUIRED_FLAGS.some((f) => !new RegExp(`${f}(?![\\w-])`).test(help.stdout))) {
        return no('unsupported', 'Esta versão do Claude Code não tem os recursos necessários. Atualize-a e verifique de novo.')
      }
      supported = { bin, mtime, version: /\d+\.\d+\.\d+/.exec(version.stdout)?.[0] ?? null }
    }

    const auth = await admin(bin, ['auth', 'status'])
    let s: { loggedIn?: unknown; authMethod?: unknown; apiProvider?: unknown; apiKeySource?: unknown } | null
    try { s = JSON.parse(auth.stdout) as typeof s } catch { return no('ambiguous-route', 'Não foi possível identificar a conta em uso.') }
    if (s?.loggedIn === false) return no('logged-out', 'Entre no Claude Code com a conta da sua assinatura e verifique de novo.')
    if (s?.loggedIn !== true || s.authMethod !== 'claude.ai' || (s.apiProvider ?? 'firstParty') !== 'firstParty' || s.apiKeySource) {
      return no('ambiguous-route', 'O Claude Code não está usando o login claude.ai da assinatura.')
    }
    ready = { bin, at: performance.now() }
    return { status: 'ready', detail: 'Conta claude.ai conectada.', execPath: bin, version: supported.version }
  }

  async function infer<T>(system: string, schema: object, input: string, signal: AbortSignal, check: (output: unknown) => { ok: true; value: T } | { ok: false; detail: string }, limitMs = timeoutMs, tools = ''): Promise<AiResult<T>> {
    // meta null = nada foi enviado, não conta como invocação.
    const unsent = (code: AiErrorCode, detail: string): AiResult<T> => ({ ok: false, code, retryAfterMs: null, uncertain: false, detail, meta: null })
    const chosen = o.execPath()
    if (!ready || performance.now() - ready.at > ROUTE_TTL || (chosen && chosen !== ready.bin) || alternateRoute(env).length) {
      const route = await checkRoute()
      if (route.status !== 'ready') return unsent(route.status === 'missing-cli' || route.status === 'unsupported' ? 'unsupported' : 'auth', route.detail)
    }
    if (signal.aborted) return unsent('cancelled', '')
    const bin = ready!.bin
    const started = performance.now()
    const r = await run(bin, inferenceArgs(system, schema, tools), { env: childEnv(env, bin), cwd: workDir, stdin: input, timeoutMs: limitMs, maxBytes, signal })
    if (r.end === 'spawn') { ready = null; return unsent('unsupported', 'O Claude Code não pôde ser iniciado.') }
    const e = envelope(r.stdout)
    const models = e?.modelUsage && typeof e.modelUsage === 'object' ? Object.keys(e.modelUsage) : []
    const other = models.find((m) => !isRequested(m))
    const meta: AiMeta = {
      durationMs: Math.round(performance.now() - started), requestedModel: MODEL, requestedEffort: EFFORT,
      effectiveModel: other ?? models[0] ?? null, requestId: typeof e?.session_id === 'string' ? e.session_id : null,
    }
    const no = (f: Failure): AiResult<T> => {
      if (f.code === 'auth' || f.code === 'unsupported' || f.code === 'substituted') ready = null
      return { ok: false, code: f.code, retryAfterMs: null, uncertain: f.uncertain, detail: f.detail, meta }
    }
    if (r.end === 'timeout') return no(fail('timeout', 'O Claude não respondeu no prazo.', true))
    if (r.end === 'cancelled') return no(fail('cancelled', '', true))
    if (r.end === 'overflow') return no(fail('malformed', 'Resposta maior que o limite.'))
    if (other) return no(fail('substituted', 'O Claude Code informou outro modelo no lugar do Sonnet 5.6.'))
    if (!e) return no(classify(r.stderr) ?? (r.code === 0 ? fail('malformed', 'Resposta ilegível.') : fail('crashed', 'O Claude Code encerrou sem resposta.', true)))
    if (e.stop_reason === 'refusal') return no(fail('refused', 'O Claude recusou o pedido.'))
    if (e.subtype === 'error_max_structured_output_retries') return no(fail('malformed', 'Resposta fora do formato.'))
    if (e.is_error !== false || e.subtype !== 'success' || r.code !== 0) {
      const text = [e.result, ...(Array.isArray(e.errors) ? e.errors : []), r.stderr].filter((x) => typeof x === 'string').join('\n')
      return no(classify(text) ?? fail('crashed', 'O Claude Code informou uma falha.', true))
    }
    if (e.structured_output === undefined) return no(fail('malformed', 'Resposta fora do formato.'))
    const checked = check(e.structured_output)
    return checked.ok ? { ok: true, value: checked.value, meta } : no(fail('malformed', checked.detail))
  }

  const grade = (system: string): AiProvider['gradeOpenAnswer'] => (req, signal) =>
    infer(system, VERDICT_SCHEMA, gradeInput(req), signal, (raw) => {
      const c = checkVerdict(raw, req)
      return c.ok ? c : { ok: false, detail: c.contradictory ? CONTRADICTORY : c.reason }
    })

  return {
    checkRoute,
    gradeOpenAnswer: grade(EVALUATOR),
    reviewDispute: grade(SECOND),
    generatePractice: (req, signal) =>
      infer(GENERATOR, ITEMS_SCHEMA, practiceInput(req), signal, (raw) => {
        // Cada item é avaliado em separado: um inválido não derruba o lote.
        const items = (raw as { items?: unknown } | null)?.items
        const valid = Array.isArray(items) ? items.filter((i): i is Item => isItem(i)) : []
        return valid.length ? { ok: true, value: valid } : { ok: false, detail: 'Nenhum item válido no lote.' }
      }),
    solveItem: (item, signal) =>
      infer(SOLVER, SOLUTION_SCHEMA, solveInput(item), signal, (raw) => (isSolution(raw) ? { ok: true, value: raw } : { ok: false, detail: 'Resolução fora do formato.' })),
    reviewStudent: (dossier, signal) =>
      infer(TUTOR, PLAN_SCHEMA, tutorInput(dossier), signal, (raw) => (isPlan(raw) ? { ok: true, value: raw } : { ok: false, detail: 'Plano fora do formato.' }), o.tutorTimeoutMs ?? 90_000),
    rewriteEasy: (req, signal) =>
      infer(EASY, EASY_SCHEMA, easyInput(req), signal, (raw) => (isEasy(raw) ? { ok: true, value: raw } : { ok: false, detail: 'Versão fora do formato.' }), o.tutorTimeoutMs ?? 90_000),
    // Só aqui há ferramenta, e só a de busca: nada de arquivos ou comandos.
    searchNews: (req, signal) =>
      infer(SEARCH, SEARCH_SCHEMA, JSON.stringify(req), signal, (raw) => (isSearch(raw) ? { ok: true, value: raw } : { ok: false, detail: 'Notícias fora do formato.' }), 300_000, 'WebSearch'),
    explainExcerpt: (req, signal) => infer(EXPLAIN, NOTE_SCHEMA, explainInput(req), signal, toNote),
    answerDoubt: (req, signal) => infer(DOUBT, DOUBT_SCHEMA, doubtInput(req), signal, raw => { const value = readDoubt(raw); return value ? { ok: true, value } : { ok: false, detail: 'Explicação fora do formato.' } }),
    testConnection: (signal) =>
      infer(CONNECTION, OK_SCHEMA, 'Teste de conexão.', signal, (raw) =>
        (raw as { ok?: unknown } | null)?.ok === true ? { ok: true, value: { ok: true as const } } : { ok: false, detail: 'Resposta inesperada ao teste.' }),
  }
}
