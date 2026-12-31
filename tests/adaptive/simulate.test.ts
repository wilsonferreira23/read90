// As quatro jornadas do §17.3, em processos próprios, com createApp real.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { before, test } from 'node:test'
import { available, type Outcome, run } from '../../scripts/simulate-90.ts'
import { begin, play } from '../fixtures/student.ts'
import { audit } from './audit.ts'
import { NAMES, World } from './journeys.ts'

let results: Outcome[] = []
before(async () => { results = await Promise.all(NAMES.map(n => run(n, available()))) })
const report = (name: string) => {
  const r = results.find(x => x.journey === name)!
  assert.ok(r.report, `${name}: ${r.error}`)
  return r.report
}
/** Cada invariante precisa existir no exame e estar limpo em todas as jornadas pedidas. */
function clean(names: string[], ...checks: string[]) {
  const bad = names.flatMap(n => checks.flatMap(c => {
    const found = report(n).checks.find(x => x.name === c)
    return !found ? [`${n}: faltou verificar ${c}`] : found.ok ? [] : [`${n}: ${c}: ${found.problems.join(' | ')}`]
  }))
  assert.deepEqual(bad, [])
}

test('AC33 conteúdo dos 90 dias disponível para a simulação completa', () => assert.equal(available(), 90, `falta conteúdo a partir do dia ${available() + 1}`))
test('AC33 AC76 quatro jornadas: ordinais únicos, nove provas, casos, teto', () => clean(NAMES, 'ordinais', 'provas', 'casos', 'teto por treino', 'uma conclusão por data', 'invariantes de estado', 'erros internos', 'camada adaptativa'))
test('AC10 AC33 fila nunca vazia antes da cobertura e revisões vencidas atendidas', () => clean(NAMES, 'fila até a cobertura', 'revisões vencidas'))
test('todo alvo é pedido em dois treinos ou mais, em leitura e em escrita', () => clean(NAMES, 'alvos pedidos'))
test('AC34 sem dia 91 em datas seguintes e relatório acessível', () => clean(NAMES, 'fim do programa'))
test('AC21 nenhum texto ou família reservada na prática, nem gabarito na tela', () => clean(NAMES, 'reserva das provas', 'vazamento em tela'))
test('AC61 partida a frio: sem sorteio nos sete primeiros treinos nem sinal com menos de quatro evidências', () => clean(NAMES, 'partida a frio'))
test('AC33 progresso refeito do zero igual ao gravado', () => clean(NAMES, 'progresso recalculável'))
test('AC33 nenhum domínio artificial, e só a resposta que depende da habilidade conta para ela', () => clean(NAMES, 'sem domínio artificial', 'evidência da habilidade'))
test('AC10 AC43 faltas, quedas e manutenção mantêm ordinal, questão, rascunho e data', () => {
  clean(['interrupcoes'], 'retomada', 'manutenção')
  const { counts } = report('interrupcoes')
  assert.ok(counts['quedas e reaberturas']! >= 5 && counts['manutenções']! >= 3, JSON.stringify(counts))
})
test('AC33 o banco local basta: jornada inteira sem nenhuma chamada', () => clean(['offline'], 'sem conexão'))
test('AC33 AC71 pareceres tardios em ordem inversa chegam à mesma situação', () => {
  clean(['tardio'], 'ordem invertida')
  assert.ok(report('tardio').counts['pareceres tardios']! >= 50)
})

test('palavras, leitura extra e professor respeitam teto, provas e privacidade', () => {
  clean(NAMES, 'palavras', 'leitura extra')
  clean(['iniciante', 'interrupcoes'], 'professor')
})

test('AC33 mesma semente, mesma jornada; outra semente, outra', async () => {
  const [a, b, c] = (await Promise.all([run('interrupcoes', 9), run('interrupcoes', 9), run('interrupcoes', 9, 91)])).map(x => { assert.ok(x.report, x.error ?? ''); return x.report.fingerprint })
  assert.equal(a, b)
  assert.notEqual(a, c)
})

test('AC33 o exame acusa um banco adulterado', async t => {
  const dir = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'exame-'))
  let n = 0
  const failing = async (w: World) => {
    const own = join(dir, String(++n))
    return (await audit(Object.assign(w, { dir: own }), 1)).filter(c => !c.ok).map(c => c.name)
  }
  const w = new World(dir, 1, '2026-01-05T09:00:00-03:00', false)
  t.after(() => { w.app.close(); rmSync(dir, { recursive: true, force: true }) })
  await play(w.app, w.clock, begin(w.app))
  assert.deepEqual(await failing(w), [])
  // Os danos se acumulam; cada um precisa acender a sua verificação.
  for (const [name, sql] of [
    ['teto por treino', 'UPDATE activity_segments SET activeMs=activeMs+6600000 WHERE rowid=(SELECT min(rowid) FROM activity_segments)'],
    ['progresso recalculável', "UPDATE cards SET dueAt='2030-01-01T00:00:00.000Z' WHERE rowid=(SELECT min(rowid) FROM cards)"],
    ['evidência da habilidade', "UPDATE evidence SET aboutSkill=1-aboutSkill WHERE rowid=(SELECT max(rowid) FROM evidence WHERE outcome='pass' AND current=1 AND firstTry=1)"],
    ['sem domínio artificial', "UPDATE evidence SET outcome='pass' WHERE rowid=(SELECT min(rowid) FROM evidence WHERE outcome<>'pass' AND current=1 AND firstTry=1)"],
    ['reserva das provas', "UPDATE presentations SET content=json_set(content,'$.item.public.passageEn','The school desk opens at nine.') WHERE rowid=(SELECT max(rowid) FROM presentations WHERE usage='practice')"],
    ['provas', "UPDATE presentations SET slot='focus', usage='practice' WHERE rowid=(SELECT min(rowid) FROM presentations WHERE slot='core')"],
    ['palavras', "UPDATE vocab_cards SET dueAt='2030-01-01T00:00:00.000Z' WHERE rowid=(SELECT min(rowid) FROM vocab_cards)"],
    ['camada adaptativa', "INSERT INTO change_log(id,type,reason,createdAt) VALUES('x','adaptive-error','x','x')"],
    ['fila até a cobertura', "INSERT INTO change_log(id,type,reason,createdAt) VALUES('y','content-missing','x','x')"],
  ] as const) {
    assert.ok(!(await failing(w)).includes(name), `${name} já acusava antes do dano`)
    w.app.ctx.db.exec(sql)
    assert.ok((await failing(w)).includes(name), `${name} não acusou o dano`)
  }
})
