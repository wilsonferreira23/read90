// Alunos que começam sem inglês fazem os 90 dias no app real, com a memória de cerebro.ts.
// Uso: node scripts/cerebro/simular.ts <nome em pessoas.ts> <pasta de trabalho> [dias] [semente]
// A semente 0 grava em docs/evidencias/cerebro; as outras, só na pasta de trabalho, para medir a sorte.
// Grava em docs/evidencias/cerebro/<aluno>.json o que cada um lembra nos dias 0, 1, 30, 60 e 90 e 30 dias depois do fim.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { CatalogItem } from '../../src/domain/types.ts'
import type { PublicItem, SessionView } from '../../src/shared/api.ts'
import { World } from '../../tests/adaptive/journeys.ts'
import { seeded, spend } from '../../tests/fixtures/clock.ts'
import { type Answer, begin, cmd, must, step, tomorrow } from '../../tests/fixtures/student.ts'
import { verdictFor, WRONG } from '../../tests/fixtures/provider.ts'
import { Brain, comprehension, transparent, type Unit, units } from './cerebro.ts'
import { Hand, PASS, type Try } from './escrita.ts'
import { looksPortuguese } from '../../src/domain/grading.ts'
import { ngslWeight } from './ngsl.ts'
import { PEOPLE } from './pessoas.ts'

const [who, dir, last = '90', seed = '0'] = process.argv.slice(2) as [string, string, string?, string?]
const name = `${who}${last === '90' ? '' : `-${last}`}${seed === '0' ? '' : `-s${seed}`}`
const one = PEOPLE[who]!
if (!(who in PEOPLE) || !dir) throw new Error('uso: node scripts/cerebro/simular.ts <nome em pessoas.ts> <pasta> [dias] [semente]')

rmSync(join(dir, name), { recursive: true, force: true })
mkdirSync(join(dir, name), { recursive: true })
const own = Object.keys(PEOPLE).indexOf(who) + 1
const w = new World(join(dir, name), own * 101 + Number(seed) * 1000, '2026-01-05T09:00:00-03:00', true)
const rnd = seeded(own * 11 + Number(seed) * 1000), brain = new Brain(one.person, rnd), hand = new Hand(brain, rnd, seeded(own * 17 + Number(seed) * 1000 + 5))
/** O que a pessoa escreveu e onde errou, para a correção apontar o erro de verdade. */
const wrote = new Map<string, Try & { key: string }>(), tries = new Map<string, Try>()
w.provider.judge = req => {
  const t = wrote.get(req.text)
  if (!t) return verdictFor(req)
  const v = verdictFor(req, t.wrong.length <= PASS * t.words)
  return t.wrong.length ? { ...v, issues: t.wrong.slice(0, 2).map(x => ({ code: 'WORD_FORM', quote: x.said && req.text.includes(x.said) ? x.said : null, advicePt: 'Confira esta parte.' })), suggestionEn: t.key } : v
}
const now = () => w.clock.now()

const stored = (id: string) => JSON.parse((w.app.ctx.db.prepare('SELECT content FROM presentations WHERE id=?').get(id) as { content: string }).content) as CatalogItem
const share = (kind: Unit, text: string) => { const all = units(text); return all.length ? all.filter(u => brain.knows(kind, u, now())).length / all.length : 1 }
const english = (i: PublicItem) => i.responseLocale === 'en-US' || i.stimulusLocale === 'en-US'
const log: { day: number; tries: Record<string, [right: number, all: number]> }[] = []
let today: (typeof log)[number]
const tally = (key: string, ok: boolean) => { const t = today.tries[key] ??= [0, 0]; t[1]++; if (ok) t[0]++ }

/** Palavras em inglês à vista na hora de escrever: a frase dada, o glossário e as pistas. Copiar não exige lembrar. */
const visible = (x: CatalogItem['item'], i?: PublicItem) => new Set(units([x.public.stimulus && looksPortuguese(x.public.stimulus) !== 'pt' && x.kind !== 'translate' ? x.public.stimulus : '', ...(i?.ladder?.gloss.map(g => g.en) ?? []), ...(i?.hints ?? [])].join(' ')))
/** Resposta digitada em inglês. */
const typed = (x: CatalogItem['item']) => x.modality === 'WRITE' && !x.public.options.length && x.public.responseLocale === 'en-US'
/** Suposições de ritmo para quem começa: ler 50 palavras por minuto, escrever 10. Texto e mensagem longos custam mais tempo que frase. */
const READ_S = 1.2, WRITE_S = 6
const count = (t: string) => t.split(/\s+/).filter(Boolean).length
/** Texto já lido no treino: na pergunta seguinte a pessoa só volta a um terço dele. */
let seen = new Set<string>()
const seconds = (i: PublicItem) => {
  const { item } = stored(i.presentationId), text = i.passageEn
  const reading = text ? 35 + READ_S * count(text) / (seen.has(text) ? 3 : 1) : 0
  if (text) seen.add(text)
  return Math.round(Math.max(55, reading, typed(item) ? WRITE_S * count(item.private.examples[0]!) : 0) * (i.attemptNo > 1 ? 0.5 : 1) * one.pace)
}
/** Responde com o que a memória entrega naquele instante. */
function answer(i: PublicItem): Answer {
  const { item } = stored(i.presentationId), key = item.private.examples[0]!, skill = `${item.skillId}/${item.modality}`
  if (typed(item)) {
    if (i.passageEn) brain.read(i.passageEn, now())
    const fix = (i.fix ?? (i.ladder as { fix?: unknown } | null)?.fix) ? tries.get(i.presentationId)?.wrong : undefined
    const t = hand.write(key, now(), { rule: brain.recall('skill', skill, now()), help: i.hints.length > 0 || (i.attemptNo > 1 && !i.assessment), given: item.kind === 'reconstruct', ...(fix ? { only: fix } : {}), learn: !i.assessment && !i.check, seen: visible(item, i) })
    const ok = t.wrong.length <= PASS * t.words
    if (i.attemptNo === 1) tally(i.assessment ? 'prova' : i.check ? 'medição' : 'escrita', ok)
    if (!i.assessment && !i.check) { if (ok) brain.strengthen('skill', skill, now()); else brain.forget('skill', skill, now()) }
    tries.set(i.presentationId, t); wrote.set(t.text, { ...t, key })
    // Sem lembrar a maior parte das palavras, metade das vezes a pessoa assume que não sabe.
    return !one.guesses && t.wrong.filter(x => x.said === 'zzz').length > t.words * 0.6 && rnd() < 0.5 ? { text: '', unknown: true } : { text: t.text }
  }
  let chance: number
  if (item.modality === 'READ') {
    chance = comprehension(brain.read([i.passageEn, english(i) ? i.stimulus : ''].join(' '), now()))
  } else {
    if (i.passageEn) brain.read(i.passageEn, now())
    const rule = brain.recall('skill', skill, now())
    // Escolher ou montar com as palavras dadas exige reconhecer; escrever exige lembrar a forma.
    const given = i.options.length > 0 || item.kind === 'reconstruct'
    const words = given ? share('rec', `${i.stimulus ?? ''} ${key}`) : share('prod', key)
    chance = (0.2 + 0.7 * rule) * (given ? 0.5 + 0.5 * words : words ** 2)
  }
  chance = Math.min(0.97, chance + i.hints.length * 0.2 + (i.attemptNo > 1 && !i.assessment ? 0.2 : 0))
  if (i.options.length) chance += (1 - chance) / i.options.length
  const ok = rnd() < chance
  if (i.attemptNo === 1) tally(i.assessment ? 'prova' : item.modality === 'READ' ? 'leitura' : 'escrita', ok)
  if (item.modality === 'WRITE' && !i.assessment) {
    if (ok) { brain.strengthen('skill', skill, now()); if (!i.options.length) for (const u of new Set(units(key))) { brain.strengthen('prod', u, now(), 0.6); brain.strengthen('rec', u, now(), 0.6) } }
    else brain.forget('skill', skill, now())
  }
  return ok ? { text: key } : !one.guesses && rnd() < 0.5 ? { text: '', unknown: true } : { text: item.public.responseLocale === 'en-US' ? `She ${WRONG} the wrong thing` : `${WRONG} outra coisa` }
}

function word(v: SessionView): SessionView {
  if (v.screen.type !== 'words') return v
  // Com os 4 s do retorno, os mesmos tempos que o app prevê por passo: 10, 12 e 20 s.
  spend(w.app, w.clock, Math.round((v.screen.word.feedback ? 4000 : { present: 10_000, meaning: 8000, recall: 16_000 }[v.screen.word.step]) * one.pace), v.sessionId)
  v = must(w.app.engine.getSession({ sessionId: v.sessionId }))
  if (v.screen.type !== 'words') return v
  const { word: x } = v.screen, key = w.vocab.word(x.wordId)!, at = now()
  if (x.feedback) return must(w.app.engine.nextItem(cmd(v)))
  // Bloco pronto é uma lembrança só, separada das palavras que o formam e fora da contagem de palavras.
  const block = x.wordId.startsWith('c-') ? `#${x.wordId}` : null
  const [lemma] = block ? [block] : units(key.lemma), [form] = block ? [block] : units(key.form), [typed] = block ? [block] : units(key.recallForm)
  let text = ''
  if (x.step === 'present') {
    for (const u of new Set([lemma!, form!])) if (!brain.knows('rec', u, at)) brain.study('rec', u, at)
    brain.study('prod', lemma!, at, one.person.encode * 0.6)
  } else if (x.step === 'meaning') {
    const knew = brain.knows('rec', lemma!, at), ok = knew || rnd() < 0.25
    tally('sentido da palavra', ok)
    text = ok ? key.meaningPt : key.distractorsPt[0]!
    if (knew) brain.strengthen('rec', lemma!, at)
    else { brain.forget('rec', lemma!, at); brain.study('rec', lemma!, at) }
  } else {
    const knew = brain.knows('prod', typed!, at)
    tally('escrita da palavra', knew)
    text = knew ? key.recallForm : WRONG
    if (knew) {
      brain.strengthen('prod', typed!, at); brain.strengthen('rec', typed!, at)
      if (block) for (const u of new Set(units(key.recallForm))) brain.strengthen('prod', u, at, 0.6)
    }
    else { brain.forget('prod', typed!, at); brain.study('prod', typed!, at); brain.study('rec', typed!, at) }
  }
  return must(w.app.engine.answerWord({ ...cmd(v), wordId: x.wordId, text, unknown: false }))
}

async function train(): Promise<void> {
  let v = begin(w.app, rnd() < (one.short ?? 0)), shown = ''
  for (let n = 0; n < 1500; n++) {
    if (v.screen.type === 'summary' || v.screen.type === 'paused') return
    brain.minutes = v.activeMs / 60_000
    if (v.screen.type === 'words') { v = word(v); continue }
    if (v.screen.type === 'fatigue-check') { v = must(w.app.engine.answerFatigue({ ...cmd(v), cause: 'skip' })); continue }
    if (v.screen.type === 'item') {
      const i = v.screen.item
      const m = i.model ?? (i.mode === 'exposure' ? stored(i.presentationId).model : null)
      if (m && shown !== i.presentationId) {
        shown = i.presentationId
        // O que a explicação em português cita da frase é o assunto da aula: atenção de estudo, não de leitura.
        // Até a 2.13 a explicação era uma nota só; desde a 2.14 são cenas, com uma linha e palavras destacadas em cada uma. Vale o mesmo nas duas: o inglês citado na explicação.
        const scenes = ('scenes' in m ? m.scenes : null) ?? []
        const cited = new Set(units('note' in m ? [m.note.map((p) => p.text).join(''), ...scenes.flatMap((e) => [e.note.map((p) => p.text).join(''), ...e.frames.flat().filter((t) => t.parts.some((p) => p.mark)).map((t) => t.parts.map((p) => p.text).join(''))])].join(' ') : m.notePt))
        for (const u of new Set(units(m.en))) if (cited.has(u) && !brain.knows('rec', u, now())) brain.study('rec', u, now())
        brain.explain(m.en, now())
        hand.show(m.en, now())
        const { skillId } = stored(i.presentationId).item
        for (const mode of ['READ', 'WRITE']) brain.study('skill', `${skillId}/${mode}`, now(), one.person.encode * 1.2)
      }
      // Texto que volta: a pessoa relê inteiro e segue.
      if (i.reread && i.mode === 'exposure' && i.passageEn) {
        brain.read(i.passageEn, now())
        spend(w.app, w.clock, Math.round(1000 * READ_S * count(i.passageEn) * one.pace), v.sessionId)
        v = must(w.app.engine.nextItem(cmd(must(w.app.engine.getSession({ sessionId: v.sessionId })))))
        continue
      }
      if (i.mode === 'answer' && !i.assessment && i.hintsLeft && rnd() < 0.3) {
        const r = w.app.engine.requestHint({ ...cmd(v), presentationId: i.presentationId, grade: (i.hints.length + 1) as 1 | 2 | 3 })
        if (r.ok) { v = r.data; continue }
      }
      // Leitura cronometrada: o tempo é o do texto; a pergunta vem depois, com o texto escondido.
      if (i.timedReading && !i.passageHidden && i.passageEn) {
        spend(w.app, w.clock, Math.round(1000 * READ_S * count(i.passageEn) * one.pace), v.sessionId)
        v = must(w.app.engine.getSession({ sessionId: v.sessionId }))
        if (v.screen.type === 'item' && !v.screen.item.passageHidden) v = must(w.app.engine.finishReading({ ...cmd(v), presentationId: i.presentationId }))
        continue
      }
    }
    // Só aprende com a resposta certa quando o app a mostra.
    if (v.screen.type === 'feedback' && v.screen.feedback.suggestionEn && shown !== `f${v.screen.item.presentationId}`) {
      shown = `f${v.screen.item.presentationId}`
      const { item } = stored(v.screen.item.presentationId)
      if (item.modality === 'WRITE') {
        brain.explain(item.private.examples[0]!, now())
        hand.show(item.private.examples[0]!, now())
        const skill = `${item.skillId}/WRITE`
        if (!brain.knows('skill', skill, now())) brain.study('skill', skill, now())
      }
    }
    v = await step(w.app, w.clock, v, { answer, seconds })
  }
  throw new Error('o treino não terminou')
}

let texts = 0
function extra(): void {
  // Se a versão oferece mais de um texto por dia, cada um é uma nova decisão de ler.
  for (let n = 0; n < 8; n++) {
    const offer = must(w.app.engine.getToday()).extraReading
    if (offer?.status !== 'available' || (offer.kind === 'daily' && rnd() >= one.reads)) return
    readOne()
  }
}
function readOne(): void {
  const { engine } = w.app
  let r = must(engine.startReading())
  texts++
  // Lê até onde o tempo da leitura alcança.
  const each = READ_S * one.pace, fits = Math.floor(r.budgetMs / 1000 / each)
  const text = r.paragraphs.join(' ').split(/\s+/).slice(0, fits).join(' ')
  let left = count(text) * each
  const cover = brain.read(text, now())
  if (r.kind === 'daily') {
    const doubts = [...new Set(units(text))].filter(u => brain.recall('rec', u, now()) < 0.5 && w.vocab.gloss(u)).slice(0, one.lookups)
    for (const u of doubts) { engine.readingLookup({ readingId: r.readingId, word: u }); brain.study('rec', u, now(), one.person.encode * 0.3) }
    left += doubts.length * 5
  }
  for (; left > 0; left -= 5) { w.clock.advance(5000); engine.tick(); must(engine.readingBeat({ readingId: r.readingId })) }
  r = must(engine.endReading({ readingId: r.readingId }))
  if (r.kind !== 'check') return
  const key = w.vocab.readingById(r.readingId)?.questions ?? w.vocab.reading(w.day)!.questions
  const hits = key.map(q => { const c = comprehension(cover); return rnd() < c + (1 - c) / q.options.length })
  must(engine.answerReading({ readingId: r.readingId, answers: key.map((q, n) => ({ id: q.id, option: hits[n] ? q.answer : (q.answer + 1) % q.options.length })) }))
  checks.push({ day: w.day, words: Math.round(cover * 100), hits: hits.filter(Boolean).length, of: key.length })
}
const checks: { day: number; words: number; hits: number; of: number }[] = []

/** O que a pessoa lembra numa manhã qualquer, um dia depois do treino. */
type Snap = { day: string; weak: [string, number][]; coverage: number; writing: number; typed: number; rec: string[]; prod: string[]; skills: string[]; blocks: string[] }
const snaps: Snap[] = []
const total = [...ngslWeight.values()].reduce((a, b) => a + b, 0)
/** Pela chance de lembrar, sem sorteio: uma palavra como "not" vale sozinha 1% do texto. Só o que a lista cobre, cerca de 92% de um texto comum. */
function coverage(): number {
  let sum = 0
  for (const [l, f] of ngslWeight) sum += f * brain.recall('rec', l, now())
  return Math.round(sum / total * 1000) / 10
}
/** Chance média de acertar, sem ajuda e sem sorteio, as frases e textos de escrita do currículo até o dia pedido. São os mesmos itens em qualquer versão do motor. */
function writing(until: number): { pass: number; words: number } {
  const items = Array.from({ length: until }, (_, i) => w.app.ctx.content.practice(i + 1, 'medida')).flat().filter(c => typed(c.item) && c.item.kind !== 'reconstruct')
  const all = items.map(c => hand.expect(c.item.private.examples[0]!, now(), brain.recall('skill', `${c.item.skillId}/WRITE`, now()), visible(c.item)))
  const mean = (k: 'pass' | 'words') => Math.round(1000 * all.reduce((n, x) => n + x[k], 0) / all.length) / 10
  return { pass: mean('pass'), words: mean('words') }
}
function snapshot(day: string): void {
  const all = [...new Set([...brain.traces.rec.keys(), ...ngslWeight.keys()])].filter(u => !u.startsWith('#'))
  // Cada palavra é sorteada pela chance de lembrar: é assim que ela aparece ou some na prova.
  const rec = all.filter(u => brain.knows('rec', u, now())), hands = writing(Math.min(89, Number(day) || 1))
  snaps.push({
    day, weak: [...ngslWeight].map(([l, f]) => [l, Math.round(f * (1 - brain.recall('rec', l, now())) / total * 10_000) / 100] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 40), rec: rec.sort(), prod: [...brain.traces.prod.keys()].filter(u => !u.startsWith('#') && brain.knows('prod', u, now())).sort(),
    skills: [...brain.traces.skill.keys()].filter(u => brain.knows('skill', u, now())).sort(),
    coverage: coverage(), writing: hands.pass, typed: hands.words,
    blocks: [...brain.traces.prod.keys()].filter(u => u.startsWith('#') && brain.knows('prod', u, now())).map(u => u.slice(1)).sort(),
  })
}

/** Dias do calendário desde o primeiro treino. */
const START = now(), elapsed = () => Math.round((now() - START) / 86_400_000)
/** Faltas: cada dia é sorteado de novo, e quem some não volta antes da data. */
function skip(): void {
  for (;;) {
    const away = one.away && elapsed() >= one.away[0] && elapsed() < one.away[1]
    if (!away && rnd() >= one.misses) return
    tomorrow(w.clock)
    calendar()
  }
}
/** Para comparar presença: quanto se sabe 90 dias depois do começo, com quantos treinos feitos. */
let at90: { treinos: number; cobertura: number } | null = null
function calendar(): void { if (!at90 && elapsed() >= 90) at90 = { treinos: w.day, cobertura: coverage() } }
snapshot('0')
for (let done = 0, stuck = 0; done < Number(last);) {
  if (++stuck > 40) throw new Error(`treino ${done + 1} não termina`)
  if (must(w.app.engine.getToday()).state === 'closed') { tomorrow(w.clock); continue }
  today = { day: done + 1, tries: {} }
  brain.newDay()
  seen = new Set()
  await train()
  if (w.day === done) continue
  done = w.day; stuck = 0
  log.push(today)
  await w.settle()
  extra()
  tomorrow(w.clock)
  if ([1, 30, 60, 90].includes(done)) snapshot(String(done))
  calendar()
  skip()
}
if (last === '90') { tomorrow(w.clock, 30); snapshot('120') }

const cards = w.app.ctx.db.prepare('SELECT count(*) n FROM vocab_cards').get()!.n
const span = w.app.ctx.db.prepare("SELECT min(startLocalDate) a, max(localCompletionDate) b, sum(activeMs)/3600000.0 h FROM sessions WHERE kind='day'").get()!
const sum = (from: number, to: number) => {
  const out: Record<string, string> = {}
  for (const k of ['sentido da palavra', 'escrita da palavra', 'leitura', 'escrita', 'medição', 'prova']) {
    const t = log.filter(l => l.day >= from && l.day <= to).map(l => l.tries[k] ?? [0, 0]), all = t.reduce((a, x) => a + x[1]!, 0)
    if (all) out[k] = `${Math.round(t.reduce((a, x) => a + x[0]!, 0) / all * 100)}% de ${all}`
  }
  return out
}
const out = { aviso: 'Aluno sintético. Memória calibrada em estudos com pessoas; os perfis e a curva de compreensão são suposições.', aluno: who, perfil: one, datas: span, calendario90: at90, textosLidos: texts, palavrasApresentadas: cards, acertos: { '1-30': sum(1, 30), '31-60': sum(31, 60), '61-90': sum(61, 90) }, medicoesDoApp: checks, cognatasPercebidas: [...ngslWeight.keys()].filter(u => transparent(u) && brain.cognate(u)).length, lembra: snaps }
const to = seed === '0' ? join(import.meta.dirname, '../../docs/evidencias/cerebro') : dir
mkdirSync(to, { recursive: true })
writeFileSync(join(to, `${name}.json`), JSON.stringify(out, null, 1))
console.log(JSON.stringify({ ...out, lembra: snaps.map(s => ({ dia: s.day, cobertura: s.coverage, escritaSemAjuda: s.writing, palavrasCertas: s.typed, reconhece: s.rec.length, escreve: s.prod.length, blocos: s.blocks.length, regras: s.skills.length })) }, null, 1))
w.app.close()
