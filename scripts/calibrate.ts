// Calibração do corretor (material/GUIA.md, AC47/AC51).
//   node scripts/calibrate.ts                     ensaio com o processo falso, sem consumo
//   node scripts/calibrate.ts --consinto-consumo  usa a assinatura; retoma de onde parou
//   --livre                                       mensagens livres (qa/calibracao-livre.json) no lugar dos pares curtos, com o mesmo consentimento
// Opções: --limite N (chamadas nesta execução, padrão 60) · --so development|heldout · --cli /caminho/do/claude
import { randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { EFFORT, MODEL } from '../src/ai/args.ts'
import { CONTRADICTORY, createClaudeProvider } from '../src/ai/claude-cli.ts'
import { PROMPT_VERSION } from '../src/ai/prompts.ts'
import { undecided } from '../src/ai/validate.ts'
import { gradeVerdict } from '../src/domain/grading.ts'
import type { AiProvider, AiResult, GradeRequest, Verdict } from '../src/domain/types.ts'
import { installFake } from './fake-claude.mjs'

export type Sample = { id: string; task: string; answer: string; expectedTarget: boolean; dimension: string; split: 'development' | 'heldout'; /** só nas mensagens livres */ facts?: { meaningPt: string; critical: boolean }[] }
type Decision = 'accept' | 'reject' | 'inconclusive' | 'failure'
type Entry = { key: string; split: Sample['split']; expected: boolean; decision: Decision; code: string | null; durations: number[]; timeouts: number }
type Progress = { promptVersion: string; model: string; effort: string; entries: Entry[] }

const root = fileURLToPath(new URL('..', import.meta.url))

/** Só o pedido, a resposta e o critério. Rótulo, dimensão, partição e id original ficam aqui. */
export function blind(s: Sample): GradeRequest {
  const opaque = randomUUID(), facts = (s.facts ?? [{ meaningPt: s.task, critical: true }]).map((f, i) => ({ id: `f${i + 1}`, ...f }))
  return {
    attemptId: randomUUID(), text: s.answer, passageEn: null,
    item: {
      version: '1', id: opaque, day: 1, usage: 'practice', familyId: opaque, skillId: opaque, modality: 'WRITE', difficulty: 2, kind: s.facts ? 'compose' : 'translate',
      public: { instructionPt: `${s.task} Escreva em inglês.`, passageEn: null, stimulus: null, responseLocale: 'en-US', options: [] },
      private: { rubric: s.facts ? 'writing' : 'directed', target: s.facts ? 'Cumprir o pedido com clareza.' : s.task, examples: [], facts, exhaustive: false, hints: [], criticalErrors: [] },
    },
  }
}

export function checkSplit(samples: Sample[]): void {
  const n = (split: string) => samples.filter((s) => s.split === split).length
  if (n('development') !== 60 || n('heldout') !== 20) throw new Error('O lote deveria ter 60 exemplos de desenvolvimento e 20 de validação.')
  for (const [id, pair] of Map.groupBy(samples, (s) => s.id.slice(0, -1))) {
    if (pair.length !== 2 || pair[0]!.split !== pair[1]!.split) throw new Error(`Par ${id} incompleto ou dividido entre partições.`)
  }
}

function shuffle<T>(list: T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/** Posto mais próximo: menor valor com ao menos p% da amostra até ele. */
export function percentile(values: number[], p: number): number | null {
  const v = [...values].sort((a, b) => a - b)
  return v.length ? v[Math.max(1, Math.ceil((p / 100) * v.length)) - 1]! : null
}

/** Mesmo fluxo da fila: primeira análise e, se não decidir ou se contradisser, uma segunda. */
async function judge(provider: AiProvider, s: Sample, key: string): Promise<{ entry: Entry; stop: string | null }> {
  const req = blind(s)
  const entry: Entry = { key, split: s.split, expected: s.expectedTarget, decision: 'failure', code: null, durations: [], timeouts: 0 }
  const signal = new AbortController().signal
  const take = (r: AiResult<Verdict>) => {
    if (r.meta) entry.durations.push(r.meta.durationMs)
    if (!r.ok && r.code === 'timeout') entry.timeouts++
    return r
  }
  let r = take(await provider.gradeOpenAnswer(req, signal))
  if (r.ok ? undecided(req.item, r.value) : r.detail === CONTRADICTORY) r = take(await provider.reviewDispute(req, signal))
  if (!r.ok) {
    entry.code = r.code
    return { entry, stop: ['limit', 'auth', 'unsupported', 'substituted'].includes(r.code) ? r.code : null }
  }
  const score = gradeVerdict(req.item, r.value)
  entry.decision = score.score === null ? 'inconclusive' : score.pass ? 'accept' : 'reject'
  return { entry, stop: null }
}

const ratio = (a: number, b: number) => (b ? `${a}/${b}` : 'não medido')
export function report(p: Progress, simulated: boolean, free = false): string {
  const first = p.entries.filter((e) => !e.key.startsWith('R:'))
  const block = (title: string, list: Entry[]) => {
    const n = (expected: boolean, d: Decision) => list.filter((e) => e.expected === expected && e.decision === d).length
    const row = (label: string, expected: boolean) => `| ${label} | ${(['accept', 'reject', 'inconclusive', 'failure'] as const).map((d) => n(expected, d)).join(' | ')} |`
    return [`## ${title}`, '', `Decisões corretas: ${ratio(n(true, 'accept') + n(false, 'reject'), list.length)}. Inconclusivos e falhas ficam no denominador.`, '',
      '| Rótulo | Aceita | Rejeitada | Inconclusiva | Falha técnica |', '|---|---:|---:|---:|---:|', row('Alvo cumprido', true), row('Alvo não cumprido', false), '',
      `Falsos positivos: ${n(false, 'accept')}. Falsos negativos: ${n(true, 'reject')}.`, ''].join('\n')
  }
  const held = first.filter((e) => e.split === 'heldout')
  const repeats = p.entries.filter((e) => e.key.startsWith('R:')).map((e) => ({ e, o: first.find((x) => x.key === e.key.slice(2)) })).filter((x) => x.o)
  const stable = repeats.filter(({ e, o }) => e.decision === o!.decision && e.decision !== 'failure').length
  const times = p.entries.flatMap((e) => e.durations)
  const right = held.filter((e) => (e.expected ? e.decision === 'accept' : e.decision === 'reject')).length
  const valid = held.filter((e) => e.expected && e.decision === 'accept').length
  const wrongAccepts = held.filter((e) => !e.expected && e.decision === 'accept').map((e) => e.key)
  const s = (ms: number | null) => (ms === null ? 'não medido' : `${(ms / 1000).toFixed(2)} s`)
  return [
    simulated ? '# Ensaio da calibração (processo falso)\n\nNenhuma chamada ao Claude foi feita. O processo falso aprova tudo, então os números abaixo só provam que o roteiro funciona. AC47 e AC51 seguem não executados.' : '# Calibração do corretor',
    '', `Modelo solicitado ${p.model}, esforço ${p.effort}, instruções ${p.promptVersion}. Referência provisória: etiquetas sem revisão registrada de dois leitores.`, '',
    block(free ? 'Mensagens livres' : 'Desenvolvimento', first.filter((e) => e.split === 'development')), ...(free ? [] : [block('Validação reservada', held)]),
    '## Estabilidade', '', `Decisões iguais na repetição: ${ratio(stable, repeats.length)}. Alvo: 9 de 10.`, '',
    '## Latência', '', `Mediana ${s(percentile(times, 50))}, p95 ${s(percentile(times, 95))}, pelo posto mais próximo, em ${times.length} chamadas de correção. Sem resposta no prazo: ${p.entries.reduce((n, e) => n + e.timeouts, 0)}.`,
    ...(times.length < 20 ? ['Amostra menor que 20 chamadas: insuficiente para AC51.'] : []), '',
    '## Critério provisório', '',
    free ? 'Sem limiar definido: nenhuma omissão crítica nem contradição deveria ser aceita. Conferir uma a uma.' : simulated ? 'Não se aplica a um ensaio.' : held.length < 20 || repeats.length < 10 ? 'Lote incompleto. Continue a execução para avaliar.'
      : `Limiares numéricos ${right >= 18 && valid >= 9 && stable >= 9 ? 'atingidos' : 'não atingidos'}: ${right}/20 corretas (alvo 18), ${valid}/10 variantes válidas aceitas (alvo 9), ${stable}/10 estáveis (alvo 9).`,
    ...(!simulated && wrongAccepts.length ? [`Conferir à mão se há inversão crítica entre as aceitas por engano: ${wrongAccepts.join(', ')}. Qualquer uma reprova o corretor.`] : []), '',
  ].join('\n')
}

async function main() {
  const { values: o } = parseArgs({ options: { 'consinto-consumo': { type: 'boolean' }, limite: { type: 'string', default: '60' }, so: { type: 'string' }, livre: { type: 'boolean' }, cli: { type: 'string' } } })
  const real = o['consinto-consumo'] === true
  const limit = Number(o.limite)
  if (!Number.isInteger(limit) || limit < 2) throw new Error('--limite precisa ser um inteiro a partir de 2.')
  if (o.so && o.so !== 'development' && o.so !== 'heldout') throw new Error('--so aceita development ou heldout.')
  const free = o.livre === true, name = free ? 'calibracao-livre' : 'calibracao'
  const samples = JSON.parse(readFileSync(join(root, `qa/${name}.json`), 'utf8')) as Sample[]
  if (!free) checkSplit(samples)
  const work = mkdtempSync(join(tmpdir(), 'read90-calibracao-'))
  const progressFile = join(root, `docs/${name}-progresso.json`)

  let progress: Progress = { promptVersion: PROMPT_VERSION, model: MODEL, effort: EFFORT, entries: [] }
  if (real && existsSync(progressFile)) {
    progress = JSON.parse(readFileSync(progressFile, 'utf8')) as Progress
    if (progress.promptVersion !== PROMPT_VERSION || progress.model !== MODEL) throw new Error(`${progressFile} é de outra versão das instruções. Guarde-o com outro nome antes de recomeçar.`)
  }
  // Repetição: dez itens de desenvolvimento, sempre os mesmos (metade de cada rótulo), em outra ordem.
  const repeated = samples.filter((s) => s.split === 'development').filter((_, i) => i % 12 === 0 || i % 12 === 7)
  const all = [...shuffle(samples).map((s) => ({ s, key: s.id })), ...shuffle(repeated).map((s) => ({ s, key: `R:${s.id}` }))]
  const done = new Set(progress.entries.filter((e) => e.decision !== 'failure').map((e) => e.key))
  const todo = all.filter(({ s, key }) => !done.has(key) && (!o.so || s.split === o.so))

  if (!real) {
    console.log(`Ensaio sem consumo. Com --consinto-consumo seriam ${todo.length} correções, uma chamada cada, mais uma segunda análise por parecer sem decisão (no máximo ${todo.length * 2}).`)
    console.log(`Por execução, no máximo ${limit} chamadas (--limite). Elas não entram na contagem diária do aplicativo.`)
  }
  const bin = real ? (o.cli ? resolve(o.cli) : null) : installFake(join(work, 'falso'))
  const provider = createClaudeProvider({ execPath: () => bin, workDir: join(work, 'vazia'), env: real ? process.env : { HOME: homedir(), PATH: '/usr/bin:/bin' } })
  const route = await provider.checkRoute()
  if (route.status !== 'ready') throw new Error(route.detail)

  let calls = 0
  for (const { s, key } of todo) {
    // Uma correção pode precisar de duas chamadas.
    if (real && calls + 2 > limit) { console.log('Limite desta execução atingido. Rode de novo para continuar.'); break }
    const { entry, stop } = await judge(provider, s, key)
    calls += entry.durations.length
    progress.entries = [...progress.entries.filter((e) => e.key !== key), entry]
    if (real) writeFileSync(progressFile, JSON.stringify(progress, null, 1))
    if (stop) { console.log(`Interrompido: ${stop}. O que já foi feito está salvo.`); break }
  }
  const out = join(root, `docs/${name}${real ? '' : '-ensaio'}.md`)
  writeFileSync(out, report(progress, !real, free))
  console.log(`${calls} chamadas ${real ? 'ao Claude' : 'ao processo falso'}. Relatório: ${out}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
