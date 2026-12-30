// O que cada resposta prova sobre a habilidade do dia. O tema do texto e a forma do dia não bastam: só conta a pergunta que ninguém responde certo sem entender a estrutura.
import type { Evidence } from '../domain/types.ts'
import type { GenRead } from './authoring.ts'

const KIND: Record<string, Evidence> = { e: 'specific', g: 'general', x: 'ambiguous' }

/** Textos curtos do dia: `dia a|b|com tempo`. Uma letra por pergunta, na ordem: e = específica, g = geral, x = ambígua. */
const DAY = `
1 gg|gg
2 ex|ge
3 gg|gg
4 ge|eg
5 ee|gg|gegg
6 ge|gx
7 ge|ge
8 ge|gg
9 gg|gg
10 xe|eg
11 gg|ge
12 gg|eg|gggg
13 eg|gg
14 gg|gg
15 ee|ge
16 gge|gg
17 ggg|ggg
18 ggg|ge
19 ggg|gg|gggg
20 ggg|gg
21 exg|eg
22 eeg|eg
23 geg|gg
24 eeg|ge
25 egg|gg
26 eg|eeg|gegg
27 geg|ee
28 geg|gg
29 gee|ee
30 geg|ge
31 ggg|gg
32 eee|eg
33 ggg|eg|ggeg
34 eee|ee
35 egg|gg
36 eee|ge
37 gee|ge
38 eeg|ee
39 egg|eg
40 ege|eg|gggg
41 geg|ge
42 eeg|ee
43 geg|eg
44 gge|eg
45 eeg|ge
46 egg|ee
47 geg|ge|gggg
48 geg|eg
49 gee|gg
50 eee|ge
51 egg|ee
52 gee|gg
53 ege|ee
54 gge|ge|gggg
55 geg|gg
56 eeg|ge
57 ggg|gg
58 gge|gg
59 geg|eg
60 ggg|ee
61 geg|ge|gggg
62 eeg|ge
63 eee|ee
64 eee|ee
65 eeeg|ee
66 gegg|ge
67 ege|gg
68 geg|ee|gggg
69 gee|eg
70 geee|ge
71 ggee|ge
72 eeee|ee
73 eeg|eg
74 gegg|ge|ggge
75 gee|gg
76 eeee|gg
77 eggg|gg
78 eegg|eg
79 eggg|ee
80 ggee|ge
81 gggg|gg
82 eege|ge|gggg
83 egeg|ge
84 egee|ge
85 eggg|gg
86 gegg|ge
87 gggg|gg
88 ggee|gg
89 gegg|gg|gggg`

/** Textos corridos: `dia parte letras`, com as mesmas letras. */
const LONG = `
1 a gggg b ggg c ggg
2 a gegg b ggg c ggg
3 a gggg b ggg c ggg
4 a ggeg b egg c eeg
5 a egeg b gge c ggg
6 a eggg b eeg c ggg
7 a ggeg b ggg c eeg
8 a ggeg b ggg c ggg
9 a gggg b ggg c ggg
10 a gegg b ggg c ggg
11 a ggge b ggg c ggg
12 a gggg b ggg c ggg
13 a eggg b ggg c eeg
14 a gggg b ggg c ggg
15 a eegg b eeg c eeg
16 a gggg b ggg c ggg
17 a gggg b ggg c ggg
18 a gegg b gge c egg
19 a gggg b ggg c egg
20 a gggg b ggg c egg
21 a eggg b eeg c egg
22 a eeeg b gge c ege
23 a gggg b ggg c egg
24 a eggg b egg c geg
25 a gggg b gge c ggg
26 a eggg b gee c eeg
27 a gegg b geg c eee
28 a eggg b ggg c ggg
29 a eegg b eeg c gee
31 a gggg b gggg c ggg ea ggg
32 a ggeg b eggg ea ggg
33 a gggg b gggg c ggg ea ggg
34 a eegg b eggg ea eeg
35 a gggg b gggg c gge ea ggg
36 a gege b egeg ea geg
37 a egeg b eggg c geg ea ggg
38 a gggeg b gggeg ea ggeg
39 a eegg b gegg c egg ea ggg
40 a egeg b gggg ea geg
41 a xggg b gggg c gge ea ggg
42 a eegg b gggg ea ggg
43 a gggg b gggg c ggg ea ggg
44 a gggg b gggg ea ggg
45 a gegg b gegg c egg ea geg
46 a egggg b egggg ea eegg
47 a eeggg b gggeg c gee ea egeg
48 a gegeg b egegg ea gggg
49 a egggg b gggeg c ggg ea eggg
50 a egggg b ggggg ea eggg
51 a egggg b ggggg c egg ea eggg
52 a geege b geggg ea gggg
53 a eeegg b ggeeg c egg ea gggg
54 a ggegg b ggggg ea ggeg
55 a gegeg b egegg c geg ea gegg
56 a ggggg b gggge ea gggg
57 a eggge b egggg c gge ea gggg
58 a geegg b eegeg ea gggg
59 a ggegg b ggegg c geg ea ggeg
61 a egegg b eeegg c ggg ea gegg
62 a egeeg b ggggg ea egeg
63 a ggegg b geggg c ggg ea gggg
64 a eegee b eeggg ea ggge
65 a eeegg b egegg c eee ea geeg
66 a ggegg b ggggg ea gegg
67 a ggegg b ggggg c eeg ea gggg
68 a ggggg b geggg ea eggg
69 a gggeg b ggegg c eeg ea gggg
70 a eegee b egegg ea egeg
71 a egggg b ggggg c ggg ea gggg
72 a egege b ggggg ea ggeg
73 a egggg b eeeeg c eeg ea gege
74 a geege b gegge ea gegg
75 a ggggg b ggggg c egg ea gggg
76 a ggggg b ggggg ea gggg
77 a ggggg b ggggg c geg ea gggg
78 a geggg b ggggg ea gegg
79 a ggege b eeggg c gge ea gggg
80 a egeeg b ggegg ea ggeg
81 a geggg b gggeg c ggg ea gggg
82 a geegg b ggggg ea gegg
83 a geggg b ggggg c egg ea gggg
84 a ggggg b ggggg ea gggg
85 a egggg b ggege c gge ea gggg
86 a eeggg b geggg ea gegg
87 a geggg b ggegg c ggg ea gggg
88 a ggegg b ggggg ea gggg
89 a ggggg b ggggg c ggg ea gggg`

/** Moldes de leitura: em cada dia, `molde:lacunas específicas`, na ordem dos moldes. As outras lacunas perguntam um fato qualquer. */
const MOLD = `
1 2:ab 3:ab
2 2:ab 3:ab
3 2:ab 3:ab
4 0:pq 1:cd
5 1:cga 2:bc
6 2:ab 3:ab
7 0:pq 2:ab
8 2:ab 3:bc
9 0:ab 2:ab
10 0:abc 1:ab
11 2:ab 3:ab
12 2:a 3:a
13 0:dtu 1:um
14 2:c 3:ca
15 0:abcd 1:abc
16 2:ab 3:ab
17 2:ab 3:ab
18 0:a 1:ab
19 0:a 1:b
20 2:ab 3:ab
21 *
22 0:ab 1:ab
23 0:ab 2:ab
24 0:a 1:ad
25 0:ac 1:a
26 0:bc 1:abc
27 0:bc 1:bc
28 0:ab 1:b
29 0:c 2:wm
30 0:ab 1:ac
31 0:c 1:bc
32 0:abc 1:a
33 0:abc 1:abd
34 0:ab 1:ab
35 0:ab 1:ab
36 0:abc 1:ab
37 0:a 1:bcd
38 0:bc 1:abc
39 0:xy 2:a
40 0:ty 1:y
41 0:abc 2:ab
42 0:abc 1:bcd
43 2:ab 3:a
44 0:npc 1:ab
45 0:xy 1:ab
46 0:at 1:a
47 0:ab 1:ab
48 0:ac 1:a
49 0:b 1:ab
50 0:abc 2:ab
51 0:ab 1:b
52 0:bc 1:pb
53 0:ad 1:bc
54 0:bc 1:ab
55 0:ab 1:abd
56 0:ab 1:ad
57 0:b 1:ab
58 0:bc 1:be
59 0:atb 1:c
60 0:ac 1:d
61 0:a 1:b
62 0:c 1:abc
63 0:bc 1:acd
64 0:bc 1:d
65 0:bcd 1:ac
66 0:bt 1:bm
67 0:abc 2:ab
68 0:bcd 1:bc
69 0:ac 1:bc
70 0:ac 1:bd
71 0:a 1:ab
72 0:bcde 1:cd
73 0:bc 1:b
74 0:abd 1:abc
75 2:xz 3:zx
76 0:abc 1:be
77 0:d 1:a
78 0:ab 1:bx
79 0:b 1:a
80 *
81 0:cd 1:bcde
82 0:bc 1:bce
83 0:b 1:tb
84 0:bt 1:tpb
85 0:c 1:bc
86 0:d 1:xy
87 1:bt 2:y
88 0:ab 1:ce
89 0:ac 1:e`

const rows = (text: string) => text.trim().split('\n').map((l) => l.split(' '))
export const dayMarks = new Map(rows(DAY).map(([d, x]) => { const [a, b, timed] = x!.split('|'); return [Number(d), { a: a!, b: b!, timed: timed ?? '' }] }))
export const longMarks = new Map(rows(LONG).flatMap(([d, ...x]) => Array.from({ length: x.length / 2 }, (_, i): [string, string] => [`${d}-${x[2 * i]}`, x[2 * i + 1]!])))
const molds = new Map(rows(MOLD).map(([d, ...x]) => [Number(d), x[0] === '*' ? null : new Map(x.map((m) => m.split(':') as [string, string]))]))

/** O dia tem uma forma, mas estes exercícios fechados não dependem dela. */
const OTHER_FORM = new Set(['d24-c2', 'd47-c2', 'd60-c2', 'd71-c2', 'd89-c2', 'd89-c3', 'd89-c4'])
/** Trechos autênticos em que a resposta é a própria estrutura: every + número, obrigação e ordem do pré-requisito. */
const SOURCES = new Set(['SRC36-read', 'SRC55-read', 'SRC67-read'])

export const moldEvidence = (day: number, gi: number, slot: string): Evidence => {
  const m = molds.get(day)
  return m === null || m?.get(String(gi))?.includes(slot) ? 'specific' : 'general'
}
export const measures = (day: number) => (g: GenRead, gi: number, way: number) => moldEvidence(day, gi, g.q[way]![0]) === 'specific'

/** Classificação pelo ID, que nunca muda. Pergunta de leitura fora da tabela é ambígua, e ambígua não conta. */
export function evidenceOf(id: string, rubric: 'facts' | 'directed' | 'writing', slot: string): Evidence {
  if (rubric === 'writing') return 'optional'
  if (rubric === 'directed') return OTHER_FORM.has(id) ? 'general' : 'specific'
  const mold = /^g(\d+)-r(\d+)-/.exec(id)
  if (mold) return moldEvidence(Number(mold[1]), Number(mold[2]), slot)
  if (/^SRC\d+-read$/.test(id)) return SOURCES.has(id) ? 'specific' : 'general'
  const at = /^([dl])(\d+)-(timed|ea|[abc])(\d+)$/.exec(id)
  const marks = at && (at[1] === 'l' ? longMarks.get(`${at[2]}-${at[3]}`) : dayMarks.get(Number(at[2]))?.[at[3] as 'a' | 'b' | 'timed'])
  return KIND[marks?.[Number(at![4]) - 1] ?? 'x']!
}
