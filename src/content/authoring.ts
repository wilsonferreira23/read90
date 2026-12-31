// Formato compacto de autoria. Cada dia é escrito à mão em days/*.ts e vira itens completos em build.ts.

/** Pergunta de leitura. `o`: opções fechadas, a primeira é a correta. `f`: fatos de uma resposta aberta. `e`: trecho literal que sustenta a resposta. */
export type Q = { q: string; e: string; i?: 1 } & ({ o: string[]; f?: undefined; x?: undefined } | { f: string[]; x: string; o?: undefined })
export type Text = { c: string; p: string; q: Q[] }
/** Escrita aberta: instrução, fatos exigidos pela própria instrução, exemplos válidos. */
export type W = { c: string; i: string; f: string[]; x: string[]; s?: string }
/** Exercício fechado. gap: [frase com ___, certa, ...erradas]; fix: [frase errada, ...corretas]; turn: [instrução, frase, ...corretas]. */
export type C = ['gap', string, string, ...string[]] | ['fix', string, ...string[]] | ['turn', string, string, ...string[]]
/** Lacunas que variam juntas: cada linha preenche todas as chaves do grupo, para a combinação fazer sentido. */
export type Slots = { keys: string[]; rows: [en: string, pt: string][][] }[]
/** Passagem com lacunas {slot}; cada pergunta aponta para o slot que a responde. Nas perguntas, {slot} usa o português. */
export type GenRead = { p: string; s: Slots; q: [slot: string, question: string][] }
/** Frase com lacunas; gap = [palavra-alvo na frase, ...erradas]. O primeiro grupo de `s` define a cena (família). */
export type GenWrite = { en: string; pt: string; s: Slots; gap: string[] }
/** Forma pedida ao aluno e como reconhecê-la em uma resposta. */
export type Form = [ask: string, seen: RegExp]
export type DayText = {
  d: number
  /** H1 (sentido ou tempo, sem o alvo) e H2 (estrutura). */
  h: [string, string]
  /** Pistas de uma questão em que as do dia não servem, pela identidade dela. */
  own?: Record<string, [string, string, string]>
  /** Substitui o modelo de habilidades.json quando o original esbarra na reserva. */
  model?: string
  /** Idem, para a primeira aplicação guiada: [intenção, forma em inglês]. */
  guided?: [pt: string, en: string]
  a: Text
  b: Text
  cl: C[]
  /** Intenção em português e formas aceitas em inglês. */
  tl: [pt: string, ...en: string[]][]
  w: W
  t: [W, W]
}
export type Day = DayText & {
  /** Formas do dia. Cada item pede só a primeira que aparece em todas as suas respostas aceitas. */
  u: Form[]
  r: GenRead[]
  g: GenWrite[]
}
export type Timed = { d: number; c: string; p: string; q: [Q, Q, Q, Q]; w: W }
