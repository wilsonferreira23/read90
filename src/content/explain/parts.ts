// Formato de autoria dos conceitos. Como escrever um: docs/EXPLICACOES.md.
import type { Drawing } from '../../domain/explain.ts'

export type Concept = {
  id: string
  /** Dias que apresentam o conceito. Vazio: só aparece quando o erro pede. */
  days: number[]
  /** Reconhece o conceito na frase certa. Grupo t: a forma ensinada; c: a palavra que decide a forma. */
  when: RegExp
  /** Só quando uma forma errada (outra opção, ou o que a pessoa escreveu; '' = faltava) bate aqui. */
  over?: RegExp
  /** Só quando a palavra ensinada estava em outro lugar da frase. */
  moved?: true
  /** Pista: aponta o que decide, sem dizer a resposta. */
  ask: string
  /** Até 15 palavras. Inglês entre crases; $t, $c e $b são a forma, a pista e a forma básica na frase do aluno. */
  note: string
  /** A frase se transformando, um quadro por item. {azul} é o que muda, <pista> é o porquê, _ é a lacuna. Sem ele, a explicação é estática. */
  show?: string[]
  /** Outra abordagem: exemplos lado a lado, `inglês = português`. */
  lines: string[]
  again: string
  /** Linha do tempo. O desenho de lugar sai da própria frase (`placeOf`). */
  draw?: Drawing
}

export const re = (s: TemplateStringsArray, ...v: string[]) => new RegExp(String.raw(s, ...v))
const KIN = 'mother|father|brother|sister|son|daughter|wife|husband|friend|boss|teacher|neighbor|uncle|aunt|cousin|dog|cat|doctor|client|manager|team|family|baby|roommate|coworker|grandmother|grandfather'
const ONE = `${KIN}|man|woman|boy|girl|child|person|customer|student|driver|bus|train|store|shop|class|book|house|door|window|car|phone|room|street|meeting|movie|computer|file|report|page|app|price|company|museum|library|office|gym|market|bank|hotel|lesson|elevator|key|table|chair|city|problem|link|button|system|form|plan|test|update|menu|screen|code`
/** Uma pessoa ou coisa só, sem ser eu nem você. */
export const HE = `(?:[Hh]e|[Ss]he|[Ii]t|[A-ZÀ-Ú][a-zà-ú]+(?<!Please|Both|All|Some|Many|Two|Not|Only|No|There|Here|Each|You|We|They|The|My|This|That|These|Those|And|But|If|When|What|Do|Does|Did|Then|First|Yesterday|Today|Tomorrow)|(?:[Mm]y|[Yy]our|[Hh]is|[Hh]er|[Oo]ur|[Tt]heir|[Tt]he|[Tt]his|[Tt]hat|[Aa]) (?:${ONE}))`
export const WE = '(?:I|[Yy]ou|[Ww]e|[Tt]hey)'
export const HOUR = String.raw`(?:\d{1,2}(?::\d\d)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight|night)`
export const DAY = '(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|weekdays|weekends|my birthday'
export const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December'
export const PAST = 'went|saw|had|got|came|gave|found|told|left|made|took|wrote|bought|ate|drank|met|sent|knew|thought|brought|said|slept|ran|read|spoke|lost|paid|felt|heard|broke|drove|chose|forgot|won|sold|sat|woke|taught|caught|flew|built|kept|began|fell|grew|held|sang|swam|understood|wore|spent|stood|became|put|cut'
export const DONE = 'been|gone|seen|done|had|eaten|written|taken|given|known|lost|made|met|found|read|bought|left|sent|told|spoken|forgotten|broken|chosen|driven|flown|slept|paid|heard|felt|built|won|sold|kept|become|come|stolen|worn|begun|fallen|grown|thought|said|taught|brought|put|cut|spent|ridden|shown|drunk|sung|swum|drawn|hidden|run|let|hurt|understood'
export const ADJ = 'red|blue|green|black|white|yellow|brown|gray|big|small|new|old|long|short|good|bad|nice|great|beautiful|expensive|cheap|easy|difficult|hard|hot|cold|warm|happy|tired|important|interesting|clean|dirty|fast|slow|heavy|light|quiet|loud|young|tall|strong|simple|free|full|empty|busy|ready|safe|clear|wrong|right|different|favorite|modern|delicious|comfortable|electric|round|dark|local|public|final|digital|blank'
/** Verbos que as frases usam na forma simples. */
export const MODAL = "can|can't|could|couldn't|should|shouldn't|must|mustn't|might|may|will|won't|would|wouldn't|must not|should not|will not|can not|cannot|'ll"
/** Verbo no passado; a pista é o tempo dito na frase, antes ou depois dele. */
export const dated = (verb: string) => {
  const t = `\\b(?<t>${verb})\\b`, c = '\\b(?<c>[Yy]esterday|[Ll]ast [a-z]+|[a-z]+ [a-z]+ ago)\\b'
  return new RegExp(`(?<=${c}[^.?!]*)${t}|${t}(?=[^.?!]*${c})|${t}`)
}
