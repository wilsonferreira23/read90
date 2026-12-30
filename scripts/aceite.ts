// Preenche docs/aceite-resultados.csv a partir dos registros em docs/evidencias/testes. Uso: node scripts/aceite.ts
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..'), logs = join(root, 'docs/evidencias/testes')
/** Critério não coberto por inteiro: fica "não executado", com o que falta, mesmo com os testes verdes. */
const missing: Record<string, string> = {
  AC35: 'Falta abrir pelo Finder. O teste abre o executável do pacote direto, com perfil temporário. Assinatura ad hoc, sem notarização',
  AC36: 'Na 2.2, o provedor do app gerou e corrigiu com a conta real pela linha de comando (docs/evidencias/testes/claude-real.json). Na 2.3, dez envios pela mesma rota: quatro notícias em versão fácil e seis mensagens do dia, todos como esperado (docs/evidencias/testes/claude-real-2.3.json). Falta o mesmo no app aberto pelo Finder, com gravação no banco',
  AC47: 'Na 2.2, dez respostas do lote foram conferidas com o Claude real, todas como esperado, uma só na segunda tentativa (docs/evidencias/testes/claude-real.json). Falta o lote privado completo, com matriz de erros e limiar',
  AC51: 'Há 25 envios reais com tempo, 15 da 2.2 e 10 da 2.3 (docs/evidencias/testes/claude-real.json e claude-real-2.3.json), mas um só de leitura, geração e professor, e nenhum de contestação ou conferência. Falta amostra por tipo',
  AC54: 'Falta o piloto com uso real',
}
/** Critérios verificados por comando, não por teste com o ID no nome. */
const commands: Record<string, string[]> = {
  AC32: ['validate-content.log'], AC41: ['medir.log'], AC46: ['referencia.log'], AC48: ['validate-content.log', 'fontes.log'], AC53: ['referencia.log'], AC76: ['referencia.log'],
}
/** Decisão ou captura que completa a evidência. */
const extra: Record<string, string> = {
  AC41: 'Pacote 2.3.0 em Apple M2, 16 GB, com 85 treinos no histórico (docs/evidencias/desempenho.json): 20 de 20 aberturas em menos de 3 s, p95 688 ms; troca de atividade p95 49 ms, limite 300. Gargalo: uma vez por treino, perto do dia 85, o app leva cerca de 1 s para achar um texto livre nos dias anteriores (docs/evidencias/desempenho-dia-85.txt). Não aferido no pacote: essa pausa, porque quase todas as trocas do perfil com histórico foram de palavras',
  AC03: 'Referência aprovada pelo proprietário em 2026-12-28 (docs/DECISOES.md): docs/evidencias/referencia/hoje-dia1-1280x800-papel.png e hoje-dia17-1280x800-papel.png',
}
const alias: Record<string, string> = { AC53: 'AC76' }

const runs = readdirSync(logs).filter(f => f.endsWith('.log') && !/-2\.2\.\d\.log$/.test(f)).sort().map(file => {
  const text = readFileSync(join(logs, file), 'utf8')
  const lines = text.split('\n')
  return {
    file, command: /^\$ (.+?)(?: · |$)/m.exec(text)![1]!,
    done: lines.some(l => l.startsWith('ℹ duration_ms')),
    exits: lines.filter(l => l.startsWith('saída: ')).map(l => l.slice(7)),
    tests: lines.filter(l => /^[✔✖] /.test(l)).map(l => ({ ok: l[0] === '✔', name: l.slice(2) })),
  }
})
const cell = (s: string) => /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
const path = join(root, 'docs/aceite-resultados.csv')
const original = readFileSync(join(root, 'qa/aceite.csv'), 'utf8').replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/)
const out = ['id,cenario,criterio,estado,evidencia'], count: Record<string, number> = {}
for (const line of original.slice(1)) {
  const id = line.slice(0, 4), base = /^((?:"(?:[^"]|"")*"|[^,]*),(?:"(?:[^"]|"")*"|[^,]*),(?:"(?:[^"]|"")*"|[^,]*))/.exec(line)![1]!
  const tag = alias[id] ?? id
  const hits = runs.map(r => ({ ...r, tests: r.tests.filter(t => t.name.includes(tag)) })).filter(r => r.tests.length)
  const cmds = runs.filter(r => commands[id]?.includes(r.file))
  const failed = hits.some(r => r.tests.some(t => !t.ok)) || cmds.some(r => r.exits.some(e => e !== '0'))
  const complete = (hits.length > 0 || cmds.length > 0) && hits.every(r => r.done) && cmds.length === (commands[id]?.length ?? 0) && cmds.every(r => r.exits.length)
  const state = failed ? 'falhou' : complete && !missing[id] ? 'passou' : 'não executado'
  const proof = [
    ...hits.map(r => `${r.command} (docs/evidencias/testes/${r.file}): ${[...new Set(r.tests.map(t => t.name.replace(/ \([\d.]+ms\)$/, '')))].map(n => `“${n}”`).join('; ')}`),
    ...cmds.map(r => `${r.command} (docs/evidencias/testes/${r.file})`),
  ]
  count[state] = (count[state] ?? 0) + 1
  const note = missing[id] ?? (complete || failed ? '' : 'Execução ainda não concluída')
  out.push(`${base},${state},${cell([note, ...proof, extra[id]].filter(Boolean).join('. '))}`)
}
writeFileSync(path, `\uFEFF${out.join('\n')}\n`)
console.log(count)
