// Quais trechos das explicações são em inglês, na ordem em que aparecem, para a voz certa ler cada um.
import { looksPortuguese } from '../domain/grading.ts'
import type { SpokenPart } from '../shared/api.ts'
import { days } from './days/index.ts'

const rows = `1|I am|I’m|a|an
2|She|he|they|she|he|is|they|are
3|a|an|-s
4|My|Your
5|is|are|the stores are open
6|In|on|at|at the station
7|I’m|in
8|I, you, we|they|every day|on weekdays
9|he, she|it|-s|-es|I work, he works, she goes|Have|has
10|don’t|I, you, we|they|doesn’t|he, she|it|-s|she doesn’t like
11|do|does|Do you…? Does she…?|does|-s
12|Who|where|when|do|does|where|when
13|at|at nine|on|on Monday, on May 3|in|in May
14|And|but
15|you|don’t
16|-ed|I called, she called|-e|-d
17|Went, saw|had|Had|had lunch|had coffee
18|Did|go|went|didn’t
19|Did|see|saw|Did you see…?
20|Was|I, he, she, it|Were|you, we, they
21|First|then|after that|finally
22|Usually|I walk|Right now, today|this week|be|-ing|I’m walking
23|Going to|be|I’m, she’s, they’re going to travel
24|I’ll|By|by Friday
25|Can you…|could you…|Could|to|Please
26|because|because the train stopped|because of
27|So|It was late, so we left|Because
28|But|but|Too
29|-er|cheaper, faster|more|more|less|than
30|I’ll|I’m going to
31|There is|there are|have
32|Many|many chairs|Much|much water|Enough
33|Have to|he, she|it|has to|she has to bring
34|Must not|Do not have to
35|Should|to|you should save|because
36|if|if it rains|will|we’ll cancel|if
37|Unless|unless you cancel|unless you don’t cancel
38|Before|after
39|-er|more|than|because
40|For|for two years|Since|since 2020|have|has
41|I’ve been to Peru|I went to Peru in May|Have|yesterday|in 2020
42|Already|Yet|not yet|Still
43|Although|but|However
44|Who|that|a woman who speaks, people who speak
45|If you need speed, take the train
46|please
47|Quote
48|Just to confirm|Only|you only need two copies
49|Make sure|Before
50|Required|optional
51|I expected|Instead
52|The road was closed|was|were
53|Can|May|Only|Only members can vote
54|Without|-ing|without changing|Keep|keep the title short
55|waiting for|waiting for approval
56|Might|could|it might be the battery
57|What happens when…?
58|If that fails|Otherwise
59|Ana will call the hotel by Friday|By
60|If it’s still
61|Would you mind…?|No, not at all|mind|-ing
62|do|did|Could you tell me when the store opens?
63|It|they
64|Suggests|Seems
65|Actually|eventually|Pretend|library|currently|intend
66|Find out|give up|found out|gave up
67|Turn on|set up|turn it on|Setup
68|If I had|would|if
69|I’d rather|I would rather|to|I’d rather walk|Even if
70|Claims|Shows
71|According to
72|Both|While|Only
73|I think|because|for example
74|I agree that|However|but
75|thanks|could you please
76|Except|every day except Sunday|Unless
77|did|to|to
78|Per|ten dollars per month|Up to|up to five people
79|Not all|Only|only
80|before, after|later
81|the round button at the top
82|make it nice|Show an error when the field is empty
83|Instead of|Friday instead of Monday|Would that work?
84|Within ten days|Except for
85|Which|could you specify|Why did you cancel?
86|I recommend|because
87|Someone should send it soon|Rita, please send the contract by Friday
89|before|after|-ing|before signing`

/** Instruções curtas dos pares de método (pairs.ts). */
const short = ['every week', 'do not|don’t', 'did not|didn’t', 'be going to', 'could you|can you', 'have to', 'should', 'have|already', 'might', 'would you mind', 'if|had|would'].map(r => r.split('|'))

const byText = new Map(rows.split('\n').map(r => { const [d, ...en] = r.split('|'); return [days.find(x => x.d === Number(d))!.ex, en] as const }))

/** Divide o texto na ordem dos trechos; null se algum faltar. */
function split(text: string, english: string[]): SpokenPart[] | null {
  const out: SpokenPart[] = []
  let at = 0
  for (const en of english) {
    const m = new RegExp(`(?<![\\p{L}-])${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}-])`, 'u').exec(text.slice(at))
    if (!m) return null
    if (m.index) out.push({ text: text.slice(at, at + m.index), en: false })
    out.push({ text: en, en: true })
    at += m.index + en.length
  }
  if (at < text.length) out.push({ text: text.slice(at), en: false })
  return out
}

export function spokenParts(text: string): SpokenPart[] {
  const own = byText.get(text)
  if (own) return split(text, own)!
  // Do mais longo ao mais curto: "have to" antes de "have".
  return (text.startsWith('Use ') && short.map(en => split(text, en)).find(Boolean)) || [{ text, en: false }]
}

// O pedido do exercício é português com poucas formas em inglês ("Use I am ou I’m"). Uma palavra só inglesa abre o trecho, e as vizinhas do glossário entram nele.
const ENGLISH = new Set(`i am is are was were be been please could would should will might may must can can't cannot what who where when why how which whose if and or but so because before after then first with within without by since to the an instead except
  just have has had did does not don't doesn't didn't won't isn't aren't i'm i'll i've i'd you you're he she it it's we they there there's that than more much many enough already yet still although however unless though while until going get per up of
  this these those your my his her their our never always often usually too also only make let let's`.split(/\s+/))
/** Existem nas duas línguas: só contam como inglês encostadas em outra palavra inglesa. */
const BOTH = new Set(['a', 'as', 'do', 'no', 'me', 'for', 'use', 'some', 'come', 'data', 'time', 'set', 'sale', 'era', 'formal', 'final', 'total', 'hotel'])

function plain(text: string, known: (word: string) => unknown): SpokenPart[] {
  const words = [...text.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)].map((m) => ({ at: m.index, end: m.index + m[0].length, low: m[0].toLowerCase().replace('’', "'") }))
  const en = words.map((w) => ENGLISH.has(w.low))
  const touching = (i: number) => /^\s+$/.test(text.slice(words[i]!.end, words[i + 1]?.at ?? words[i]!.end))
  for (const step of [1, -1]) {
    for (let i = step > 0 ? 1 : words.length - 2; i >= 0 && i < words.length; i += step) {
      if (en[i] || !en[i - step] || !touching(step > 0 ? i - 1 : i)) continue
      en[i] = BOTH.has(words[i]!.low) ? step > 0 && (!touching(i) || !!en[i + 1]) : !!known(words[i]!.low)
    }
  }
  // "Use find out e give up": o par antes do "e" também é inglês.
  for (let i = 2; i < words.length; i++) {
    if (en[i] && !en[i - 2] && /^(e|ou)$/.test(words[i - 1]!.low)) for (let k = i - 2; k >= 0 && !en[k] && known(words[k]!.low) && words[k]!.low !== 'use'; k--) en[k] = true
  }
  const out: SpokenPart[] = []
  let at = 0
  for (let i = 0; i < words.length; i++) {
    if (!en[i]) continue
    let last = i
    while (en[last + 1] && touching(last)) last++
    if (words[i]!.at > at) out.push({ text: text.slice(at, words[i]!.at), en: false })
    out.push({ text: text.slice(words[i]!.at, words[last]!.end), en: true })
    at = words[last]!.end
    i = last
  }
  if (at < text.length) out.push({ text: text.slice(at), en: false })
  return out
}

/** Fala citada em inglês: quase todas as palavras estão no glossário. */
function quoted(q: string, known: (word: string) => unknown): boolean {
  const all = q.toLowerCase().replaceAll('’', "'").match(/[\p{L}']+/gu) ?? []
  return looksPortuguese(q) !== 'pt' && all.filter((w) => ENGLISH.has(w) || known(w)).length >= all.length * 0.7
}

/** A situação contada em voz alta, um bloco por parágrafo. Falas citadas em inglês vão inteiras para a voz inglesa. A extensão já aparece no contador. */
export function situation(text: string, known: (word: string) => unknown): SpokenPart[][] {
  return text.replace(/\s*Referência de extensão:[^.]*\./, '').split(/\n+/).filter((p) => p.trim()).map((p) =>
    p.split(/(“[^”]*”)/).filter(Boolean).flatMap((q) => (q[0] === '“' && quoted(q, known) ? [{ text: q, en: true }] : plain(q, known))))
}
