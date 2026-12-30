#!/usr/bin/env node
// Claude Code falso, para testes e ensaios. Nunca acessa a rede.
//   node scripts/fake-claude.mjs --install <pasta>   cria <pasta>/claude, executável que lê <pasta>/script.json e grava <pasta>/calls.jsonl
// script.json: { "auth": {...}, "help": "texto", "steps": [passo, ...], "default": passo, "answers": { "<resposta do aluno>": parecer parcial } }
// passo: { "mode": "ok|hang|auth|limit|offline|overloaded|dropped|refusal|malformed|contract|unsupported|crash|flood|substituted",
//          "delayMs": 0, "ignoreTerm": false, "verdict": {parecer parcial}, "items": [item parcial, ...], "solve": {resolução parcial}, "plan": {plano parcial}, "easy": {versão fácil parcial}, "note": {explicação parcial}, "model": "...", "text": "..." }
// Cada inferência consome um passo; depois vale "default" (ok). "delayMs" simula resposta lenta ou tardia.
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const self = fileURLToPath(import.meta.url)

/** Devolve o caminho do executável criado. */
export function installFake(dir, script = {}) {
  mkdirSync(dir, { recursive: true })
  const q = (s) => `'${s.replaceAll("'", "'\\''")}'`
  const bin = join(dir, 'claude')
  writeFileSync(join(dir, 'script.json'), JSON.stringify(script))
  writeFileSync(bin, `#!/bin/sh\nFAKE_CLAUDE_DIR=${q(dir)} exec ${q(process.versions.electron ? 'node' : process.execPath)} ${q(self)} "$@"\n`)
  chmodSync(bin, 0o755)
  return bin
}

const FLAGS = ['-p, --print', '--model <model>', '--effort <level>', '--output-format <format>', '--json-schema <schema>', '--system-prompt <prompt>', '--tools <tools...>',
  '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--setting-sources <sources>', '--settings <file-or-json>', '--no-chrome']

function merge(base, patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch) || base === null || typeof base !== 'object') return patch
  const out = { ...base }
  for (const [k, v] of Object.entries(patch)) out[k] = k in out ? merge(out[k], v) : v
  return out
}

function verdict(input) {
  return {
    version: '1', itemId: input.itemId, attemptId: input.attemptId, status: 'judged', targetObserved: true, meaningPreserved: true,
    factResults: input.rubric.facts.map((f) => ({ id: f.id, result: 'met' })), criticalError: null,
    levels: input.rubric.type === 'writing' ? { task: 4, clarity: 4, grammar: 3, vocabulary: 3, register: 3 } : null,
    issues: [], languageErrors: { coverage: 'complete', items: [] }, feedbackPt: 'A mensagem cumpre o pedido.', suggestionEn: null,
  }
}

const SAMPLES = [
  { pt: 'Pedi um café e esperei na fila.', en: 'I ordered a coffee and waited in line.', passage: 'Mia ordered soup at the counter. She paid in cash because the card machine was broken.', fact: 'Mia pagou em dinheiro porque a máquina de cartão estava quebrada.' },
  { pt: 'O trem atrasou e perdi a conexão.', en: 'The train was late, so I missed my connection.', passage: 'The early train left on time. Omar missed it and took the bus to the airport instead.', fact: 'Omar perdeu o trem e foi de ônibus para o aeroporto.' },
  { pt: 'Terminei a apresentação antes do almoço.', en: 'I finished the presentation before lunch.', passage: 'Our printer stopped this morning. Lena called the technician, and it works again now.', fact: 'Lena chamou o técnico e a impressora voltou a funcionar.' },
]
function item(req, slot, i) {
  const s = SAMPLES[i % SAMPLES.length]
  const read = req.modality === 'READ'
  return {
    version: '1', id: slot.id, day: req.day, usage: 'practice', familyId: slot.familyId, skillId: req.skillId, modality: req.modality, difficulty: req.difficulty, kind: slot.kind,
    public: {
      instructionPt: read ? 'Leia o texto e explique em português o que aconteceu.' : 'Escreva em inglês a mensagem abaixo.',
      passageEn: read ? s.passage : null, stimulus: read ? null : s.pt, responseLocale: read ? 'pt-BR' : 'en-US', options: [],
    },
    private: {
      rubric: read ? 'facts' : slot.kind === 'compose' ? 'writing' : 'directed', target: 'Relatar o que aconteceu.', examples: [read ? s.fact : s.en],
      facts: [{ id: 'f1', meaningPt: read ? s.fact : s.pt, critical: true }], exhaustive: false,
      hints: ['Pense em quem fez a ação e quando.', 'Releia a parte que indica o resultado.'], criticalErrors: ['Inverter o que aconteceu'],
    },
  }
}

// Só conhece a resposta dos próprios exemplos; para qualquer outro item, erra.
function solution({ passageEn, stimulus, options }) {
  const s = SAMPLES.find((x) => (passageEn ? x.passage === passageEn : x.pt === stimulus))
  return { answer: options[0] ?? (s ? (passageEn ? s.fact : s.en) : 'I do not know.'), ambiguous: false, reasonPt: 'A tarefa sustenta esta resposta.' }
}
const plan = (d) => ({
  notes: `Notas do treino ${d.ordinal}.`, messagePt: 'Hoje você escreveu frases no passado sem ajuda.', weeklyPt: d.weekly ? 'O passado avançou nesta semana.' : null,
  priorities: d.goals[0] ? [{ skillId: d.goals[0].skillId, modality: 'WRITE', errorCode: null, hypothesisPt: 'Traduz palavra por palavra.', strategyPt: 'Recontar um fato curto sem modelo.', themePt: 'Feira do bairro', reasonPt: 'A forma ainda depende de ajuda.' }] : [],
})

const ERRORS = {
  auth: 'Not logged in · Please run /login',
  limit: "You've hit your limit · resets 3pm (America/Sao_Paulo)",
  offline: 'API Error: Unable to connect to API (ENOTFOUND)',
  overloaded: 'API Error: 529 {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}',
  dropped: 'API Error: Connection lost mid-response',
  refusal: 'API Error: Claude Code is unable to respond to this request, which appears to violate our Usage Policy',
  unsupported: "There's an issue with the selected model (claude-sonnet-5-6). It may not exist or you may not have access to it.",
}

async function main() {
  const argv = process.argv.slice(2)
  if (argv[0] === '--install') return console.log(installFake(argv[1]))
  const dir = process.env.FAKE_CLAUDE_DIR
  const script = existsSync(join(dir, 'script.json')) ? JSON.parse(readFileSync(join(dir, 'script.json'), 'utf8')) : {}
  const log = join(dir, 'calls.jsonl')
  const record = (kind, extra = {}) => appendFileSync(log, JSON.stringify({ kind, argv, env: Object.keys(process.env).sort(), cwd: process.cwd(), pid: process.pid, ...extra }) + '\n')

  if (argv[0] === '--version') { record('version'); return console.log('2.1.78 (Claude Code)') }
  if (argv[0] === '--help') { record('help'); return console.log(script.help ?? FLAGS.map((f) => `  ${f}`).join('\n')) }
  if (argv[0] === 'auth') {
    record('auth')
    const auth = script.auth ?? { loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty', email: 'pessoa@example.test' }
    console.log(JSON.stringify(auth))
    process.exitCode = auth.loggedIn ? 0 : 1
    return
  }

  let stdin = ''
  for await (const chunk of process.stdin) stdin += chunk
  const n = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter((l) => l.startsWith('{"kind":"inference"')).length : 0
  const step = script.steps?.[n] ?? script.default ?? {}
  const mode = step.mode ?? 'ok'
  record('inference', { stdin })
  if (step.ignoreTerm) process.on('SIGTERM', () => {})
  if (mode === 'hang') { setInterval(() => {}, 1000); return }
  if (step.delayMs) await new Promise((r) => setTimeout(r, step.delayMs))

  const reply = (o) => console.log(JSON.stringify({
    type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, result: '', stop_reason: 'end_turn', session_id: `fake-${n + 1}`, total_cost_usd: 0,
    modelUsage: { [step.model ?? 'claude-sonnet-5-6']: { inputTokens: 1, outputTokens: 1 } }, permission_denials: [], ...o,
  }))
  if (mode === 'crash') { process.exitCode = 1; return }
  if (mode === 'malformed') return console.log('{"type":"result","subtype":"succ')
  if (mode === 'flood') return void process.stdout.write('x'.repeat(5_000_000))
  if (ERRORS[mode]) { process.exitCode = 1; return reply({ is_error: true, result: step.text ?? ERRORS[mode], modelUsage: {} }) }

  let data
  try { data = JSON.parse(stdin) } catch { data = null }
  let output = { ok: true }
  if (data?.slots) output = { items: data.slots.map((s, i) => merge(item(data, s, n * 3 + i), step.items?.[i] ?? {})) }
  else if (data?.attemptId) output = merge(merge(verdict(data), script.answers?.[data.answer] ?? {}), step.verdict ?? {})
  else if (data?.task) output = merge(solution(data.task), step.solve ?? {})
  else if (data?.version === 'tutor.1') output = merge(plan(data), step.plan ?? {})
  else if (data?.request) output = merge({ articles: [] }, step.search ?? {})
  else if (data?.article) output = merge({ title: data.article.title, paragraphs: data.article.paragraphs }, step.easy ?? {})
  else if (data?.question) output = merge({ notePt: 'Artigo é a palavrinha antes do nome, como "um" em português. Exemplo: I am a teacher (sou professor).' }, step.note ?? {})
  else if (data?.excerpt) output = merge({ notePt: 'Quer dizer que a pessoa vai fazer isso em breve.' }, step.note ?? {})
  if (mode === 'contract') output = { resposta: 'fora do contrato' }
  reply({ structured_output: output, ...(mode === 'substituted' ? { modelUsage: { 'claude-haiku-4-5': {} } } : {}) })
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(self)) await main()
