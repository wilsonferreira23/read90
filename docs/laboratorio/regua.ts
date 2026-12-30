// regua.ts <pasta j da referência> <pasta j da ideia> [sementes]: nota ESPERADA, sem sorteio, nas mesmas frases e textos de prova para todos.
// Escrita: respostas-modelo das provas, que nunca aparecem no treino. Leitura: textos das provas, curva cobertura→acerto de Schmitt e outros (2011).
// Só imprime números, com o erro entre alunos: nenhum enunciado ou resposta sai daqui.
import { DatabaseSync } from 'node:sqlite'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
const { units } = await import('/Volumes/ADATA SC735/DEV/read90/scripts/cerebro/cerebro.ts')
const [ref, idea, seeds = '1,2'] = process.argv.slice(2) as [string, string, string?]
const FORMS = '/Volumes/ADATA SC735/Codex-temp/2026-12-29/28/w20/j/' // formulário fixo: as provas que estes 16 alunos fizeram, do dia 14 em diante
type Item = { id: string; m: string; s: string; k: string; t: string | null; st: string | null; en: number; ex: string; op: number }
const items = new Map<string, Item>()
for (const f of readdirSync(FORMS).filter(f => /-s\d+\.json$/.test(f))) {
  const db = new DatabaseSync(`${FORMS}${f.slice(0, -5)}/read90.sqlite`, { readOnly: true })
  for (const r of db.prepare(`SELECT p.itemId id,p.modality m,p.skillId s,json_extract(p.content,'$.item.kind') k,json_extract(p.content,'$.item.public.passageEn') t,json_extract(p.content,'$.item.public.stimulus') st,
    (json_extract(p.content,'$.item.public.stimulusLocale')='en-US' OR json_extract(p.content,'$.item.public.responseLocale')='en-US') en,json_extract(p.content,'$.item.private.examples[0]') ex,json_array_length(p.content,'$.item.public.options') op
    FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE p.usage='assessment' AND s.ordinal>=14`).all() as unknown as Item[]) items.set(r.id, r)
  db.close()
}
const read = [...items.values()].filter(i => i.m === 'READ').map(i => units([i.t ?? '', i.en ? i.st ?? '' : ''].join(' ')) as string[]).filter(u => u.length)
const write = [...items.values()].filter(i => i.m === 'WRITE' && !i.op && i.k !== 'reconstruct').map(i => ({ u: units(i.ex) as string[], s: `${i.s}/WRITE` })).filter(i => i.u.length)
const PTS = [[0, 0], [80, 30], [90, 50.5], [91, 50.9], [92, 54.2], [93, 51.5], [94, 59.1], [95, 60.5], [96, 62.4], [97, 64], [98, 68.3], [99, 71], [100, 75.3]] as const
const curve = (c: number) => { const x = c * 100, i = Math.max(1, PTS.findIndex(([a]) => x <= a)), [a, b] = PTS[i - 1]!, [d, e] = PTS[i]!; return b + (e - b) * (x - a) / (d - a) }
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
const score = (dir: string, n: string, day: string) => {
  const s = JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')).lembra.find((x: { day: string }) => x.day === day), rec = new Set(s.rec), prod = new Set(s.prod), rule = new Set(s.skills)
  return {
    escrita: 100 * avg(write.map(i => (0.2 + 0.7 * +rule.has(i.s)) * (i.u.filter(x => prod.has(x)).length / i.u.length) ** 2)),
    // Sem o sorteio das regras (só 7 no formulário): todas valem igual, e a regra entra como lembrada.
    'escrita por regra': 100 * avg([...Map.groupBy(write, i => i.s).values()].map(g => avg(g.map(i => (0.2 + 0.7 * +rule.has(i.s)) * (i.u.filter(x => prod.has(x)).length / i.u.length) ** 2)))),
    'escrita, regra sabida': 90 * avg([...Map.groupBy(write, i => i.s).values()].map(g => avg(g.map(i => (i.u.filter(x => prod.has(x)).length / i.u.length) ** 2)))),
    'só palavras escritas': 100 * avg(write.map(i => i.u.filter(x => prod.has(x)).length / i.u.length)),
    leitura: avg(read.map(u => curve(u.filter(x => rec.has(x)).length / u.length))),
  }
}
const want = seeds.split(','), names = readdirSync(ref).filter(f => /-s\d+\.json$/.test(f)).map(f => f.slice(0, -5)).filter(n => want.includes(n.split('-s').at(-1)!))
const ok = names.filter(n => existsSync(`${idea}/${n}.json`)), gone = names.filter(n => !ok.includes(n))
console.log(`${ok.length} pares de ${names.length}${gone.length ? ' | FALTAM: ' + gone.join(', ') : ''} | ${write.length} frases e ${read.length} textos fixos`)
if (!ok.length) process.exit(1)
for (const day of ['30', '90', '120']) for (const k of ['escrita', 'escrita por regra', 'escrita, regra sabida', 'só palavras escritas', 'leitura'] as const) {
  const rows = ok.map(n => ({ p: n.replace(/-s\d+$/, ''), a: score(ref, n, day)[k], b: score(idea, n, day)[k] }))
  // Sementes do mesmo aluno não são independentes: o erro é calculado entre alunos.
  const by = [...Map.groupBy(rows, r => r.p)].map(([p, r]) => ({ p, d: avg(r.map(x => x.b - x.a)) })), m = avg(by.map(x => x.d))
  const se = Math.sqrt(by.reduce((n, x) => n + (x.d - m) ** 2, 0) / Math.max(1, by.length - 1) / by.length)
  console.log(`d${day} ${k.padEnd(21)} ${avg(rows.map(r => r.a)).toFixed(1)} -> ${avg(rows.map(r => r.b)).toFixed(1)}  dif ${m.toFixed(1)} (erro ${se.toFixed(1)})  ${by.map(x => `${x.p.slice(0, 9)} ${x.d >= 0 ? '+' : ''}${x.d.toFixed(1)}`).join(' | ')}`)
}
