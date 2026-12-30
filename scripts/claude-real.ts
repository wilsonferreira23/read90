// Lote pequeno com o Claude de verdade, pela mesma rota do app (AC36 em parte, AC51). Consome a cota da assinatura.
//   node scripts/claude-real.ts                       só mostra o plano e confere a rota, sem envio
//   node scripts/claude-real.ts --consinto-consumo    no máximo 15 envios somando as execuções; para em limite, login, modelo recusado ou trocado
// Só textos sintéticos. Grava tempo, código e acerto em docs/evidencias/testes/claude-real.json, sem texto de resposta da calibração.
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
import { createClaudeProvider } from '../src/ai/claude-cli.ts'
import { TUTOR_VERSION } from '../src/ai/prompts.ts'
import { checkItem } from '../src/ai/validate.ts'
import { createContent } from '../src/content/index.ts'
import { gradeVerdict } from '../src/domain/grading.ts'
import type { AiResult, PracticeRequest, TutorDossier } from '../src/domain/types.ts'
import { blind, percentile, type Sample } from './calibrate.ts'

const MAX = 15
type Row = { tipo: string; ms: number | null; ok: boolean; codigo: string | null; detalhe: string | null; modelo: string | null; resultado: string }
const root = join(import.meta.dirname, '..'), file = join(root, 'docs/evidencias/testes/claude-real.json')
const rows: Row[] = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { envios: Row[] }).envios : []
// O mesmo ambiente mínimo que o app recebe do Finder.
const env = { HOME: homedir(), USER: userInfo().username, PATH: '/usr/bin:/bin', TMPDIR: tmpdir() }
const claude = createClaudeProvider({ execPath: () => null, workDir: mkdtempSync(join(tmpdir(), 'read90-real-')), env })
const signal = new AbortController().signal

function save(): void {
  const times = rows.flatMap(r => r.ms ?? [])
  writeFileSync(file, JSON.stringify({ aviso: 'Chamadas reais, textos sintéticos. AC47 exige o lote completo.', total: rows.length, medianaMs: percentile(times, 50), p95Ms: percentile(times, 95), envios: rows }, null, 1))
}
async function send<T>(tipo: string, call: () => Promise<AiResult<T>>, judge: (value: T) => string): Promise<T | null> {
  if (rows.length >= MAX) { console.log(`Teto de ${MAX} envios atingido.`); process.exit(0) }
  const r = await call()
  if (r.meta) { rows.push({ tipo, ms: r.meta.durationMs, ok: r.ok, codigo: r.ok ? null : r.code, detalhe: r.ok ? null : r.detail, modelo: r.meta.effectiveModel, resultado: r.ok ? judge(r.value) : 'sem resultado' }); save(); console.log(rows.length, JSON.stringify(rows.at(-1))) }
  if (!r.ok && (!r.meta || ['limit', 'auth', 'unsupported', 'substituted'].includes(r.code))) { console.log(`Parado: ${r.code}. ${r.detail}`); process.exit(1) }
  return r.ok ? r.value : null
}

const route = await claude.checkRoute()
console.log('rota:', route.status, route.detail, route.version, '| envios já feitos:', rows.length)
if (route.status !== 'ready' || !process.argv.includes('--consinto-consumo')) process.exit(route.status === 'ready' ? 0 : 1)

const done = (tipo: string) => rows.some(r => r.tipo === tipo && r.ok)
const content = createContent()
const items = Array.from({ length: 30 }, (_, i) => content.practice(i + 1, 'real')).flat().map(c => c.item)
const read = items.find(i => i.modality === 'READ' && i.private.rubric === 'facts' && !i.public.options.length)!
const verdictOf = (item: typeof read, want: boolean) => (v: Parameters<typeof gradeVerdict>[1]) => { const s = gradeVerdict(item, v); return `${s.score === null ? 'inconclusiva' : s.pass ? 'aceita' : 'recusada'}, esperado ${want ? 'aceita' : 'recusada'}` }

if (!done('conexão')) await send('conexão', () => claude.testConnection(signal), () => 'ok')
if (!done('correção de leitura')) await send('correção de leitura', () => claude.gradeOpenAnswer({ item: read, attemptId: 'real-leitura', text: read.private.examples[0]!, passageEn: null }, signal), verdictOf(read, true))

const samples = (JSON.parse(readFileSync(join(root, 'qa/calibracao.json'), 'utf8')) as Sample[]).filter(s => s.split === 'development')
// Um de cada rótulo, de pares diferentes, em posições espalhadas do lote de desenvolvimento.
const picks = [samples[0]!, ...Array.from({ length: 9 }, (_, i) => samples.filter(s => s.expectedTarget === (i % 2 === 1))[3 + i * 3]!)]
const correct = async (s: Sample) => { const q = blind(s); await send(`calibração ${s.id}`, () => claude.gradeOpenAnswer(q, signal), verdictOf(q.item, s.expectedTarget)) }
if (!done(`calibração ${picks[0]!.id}`)) await correct(picks[0]!)

const skill = content.skills.find(s => s.id === 'past.go.went')!
const ask: PracticeRequest = {
  version: 'practice-request.1', usage: 'practice', day: 17, skillId: skill.id, modality: 'WRITE', difficulty: 2, intentPt: `${skill.goal}. Forma em foco: went.`, priorSignal: null, firstHintPt: 'Leve o aluno a notar o tempo da ação, sem citar a forma.',
  slots: ['Trabalho', 'Feira do bairro', 'Viagem curta'].map((contextPt, i) => ({ id: `real-${i + 1}`, familyId: `real-fam-${i + 1}`, kind: 'translate', contextPt, targetSeconds: 60 })),
}
if (!done('geração de exercícios')) await send('geração de exercícios', () => claude.generatePractice(ask, signal), list => `${list.length} de 3 no contrato; ${list.map(i => { const c = checkItem(i, ask, [], content.nearReserved); return c.status + (c.status === 'ready' ? '' : ` (${c.reason})`) }).join(', ')}`)

const dossier: TutorDossier = {
  version: 'tutor.1', ordinal: 17, weekly: false, notes: '', goals: [{ day: 18, skillId: 'past.go.went', goal: skill.goal }],
  skills: [{ skillId: 'past.go.went', label: 'Passado de go', modality: 'WRITE', state: 'LEARNING', difficulty: 2, autonomy: { hit: 1, n: 4 } }], errors: [{ skillId: 'past.go.went', code: 'tense', occurrences: 2 }],
  samples: [{ skillId: 'past.go.went', modality: 'WRITE', prompt: 'Ontem eu fui ao mercado.', answer: 'Yesterday I go to the market.', outcome: 'miss', feedbackPt: 'A ação já terminou: use o passado.' }],
  interests: ['viagem'], previous: [], words: { presented: 180, consolidated: 40 }, formats: [], target: { day: 89, hits: 5, total: 6, checks: [{ day: 2, hits: 1, total: 6 }], gap: 4 },
}
if (!done(`professor ${TUTOR_VERSION}`)) await send(`professor ${TUTOR_VERSION}`, () => claude.reviewStudent(dossier, signal), p => `${p.priorities.length} prioridade(s), recado ${p.messagePt ? 'presente' : 'ausente'}, alvo ${p.priorities[0]?.skillId ?? 'nenhum'}`)

for (const s of picks.slice(1)) if (!done(`calibração ${s.id}`)) await correct(s)
