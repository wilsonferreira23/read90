// Textos corridos em texto simples. `@dia.parte gênero` abre um texto: a, b e c são os do dia (c é de programação e tecnologia), ea é a versão fácil.
// `? pergunta | certa | erradas ^ trecho` tem opções; `! pergunta | fato; fato | exemplo ^ trecho` é aberta. Com `i` (`?i`, `!i`), a pergunta é de inferência.
import type { Q } from '../authoring.ts'

export type Long = { day: number; part: 'a' | 'b' | 'c' | 'ea'; genre: string; passage: string; q: Q[] }

export function parseLong(text: string): Long[] {
  return text.trim().split(/\n(?=@)/).map((block) => {
    const [head, ...lines] = block.split('\n') as [string, ...string[]], m = /^@(\d+)\.(a|b|c|ea) (.+)$/.exec(head)
    if (!m) throw new Error(`textos corridos · cabeçalho inválido: “${head}”`)
    const at = lines.findIndex((l) => /^[?!]i? /.test(l))
    const q = lines.slice(at).filter(Boolean).map((l): Q => {
      const [, kind, inferred, body, e] = /^([?!])(i?) (.+) \^ (.+)$/.exec(l) ?? []
      if (!body) throw new Error(`textos corridos · ${head} · pergunta inválida: “${l}”`)
      const [ask, ...rest] = body.split(' | ') as [string, ...string[]], base = { q: ask, e: e!, ...(inferred ? { i: 1 as const } : {}) }
      return kind === '?' ? { ...base, o: rest } : { ...base, f: rest[0]!.split('; '), x: rest[1]! }
    })
    return { day: Number(m[1]), part: m[2] as Long['part'], genre: m[3]!, passage: lines.slice(0, at).join('\n').trim(), q }
  })
}
