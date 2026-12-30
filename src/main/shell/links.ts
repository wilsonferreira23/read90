import sources from '../../content/data/fontes-externas.json' with { type: 'json' }
import { newsLink } from '../news/sources.ts'

const SOURCES = new Set([...sources.map(s => s.url), 'https://www.newgeneralservicelist.com', 'https://creativecommons.org/licenses/by-sa/4.0/', 'https://creativecommons.org/licenses/by-nc/3.0/br/', 'https://educapes.capes.gov.br/handle/capes/564131'].map(url => new URL(url).href))
/** Páginas oficiais: hosts inteiros de documentação e ajuda; em claude.ai, só as configurações (o resto hospeda conteúdo de usuários). */
const DOC_HOSTS = ['code.claude.com', 'support.claude.com', 'docs.claude.com']

export function allowedLink(raw: string): string | null {
  if (!URL.canParse(raw)) return null
  const url = new URL(raw)
  if (SOURCES.has(url.href) || newsLink(url.href)) return url.href
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
  const official = DOC_HOSTS.includes(url.host) || (url.host === 'claude.ai' && /^\/settings(\/|$)/.test(url.pathname))
  return official ? url.href : null
}
