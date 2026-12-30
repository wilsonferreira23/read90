// Construtor único dos argumentos de toda inferência (PRD §14.1). Flags conferidas no --help da CLI 2.1.78 e em
// code.claude.com/docs/en/cli-reference.
export const MODEL = 'claude-sonnet-5-6'
export const EFFORT = 'medium'

/** Flags que a versão instalada precisa anunciar no --help; sem elas o isolamento não é garantido. */
export const REQUIRED_FLAGS = [
  '--print', '--model', '--effort', '--output-format', '--json-schema', '--system-prompt', '--tools', '--strict-mcp-config',
  '--disable-slash-commands', '--no-session-persistence', '--setting-sources', '--settings', '--no-chrome',
]

// O que os arquivos globais do usuário poderiam trocar. --settings vence ~/.claude.json e precede os demais escopos.
export const PINNED_ENV: Record<string, string> = {
  ANTHROPIC_BASE_URL: 'https://api.anthropic.com',
  // CLAUDE_CODE_EFFORT_LEVEL tem precedência sobre --effort.
  CLAUDE_CODE_EFFORT_LEVEL: EFFORT,
  // Chamadas auxiliares da própria CLI também ficam no modelo único.
  ANTHROPIC_DEFAULT_HAIKU_MODEL: MODEL,
  ANTHROPIC_SMALL_FAST_MODEL: MODEL,
  CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1',
  CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1',
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
  // As repetições são contadas e limitadas pelo Read90, não escondidas dentro da CLI.
  CLAUDE_CODE_MAX_RETRIES: '0',
  MAX_STRUCTURED_OUTPUT_RETRIES: '2',
}

/** Sem --bare: a documentação diz que ele não usa o login da assinatura. O texto do aluno vai por stdin, nunca aqui. */
/** `tools`: nomes liberados, só para a busca de notícias (WebSearch). Vazio: nenhuma ferramenta. */
export function inferenceArgs(systemPrompt: string, schema: object, tools = ''): string[] {
  return [
    '-p', '--model', MODEL, '--effort', EFFORT, '--output-format', 'json',
    '--system-prompt', systemPrompt,
    '--json-schema', JSON.stringify(schema),
    '--tools', tools, ...(tools ? ['--allowedTools', tools] : []),
    '--strict-mcp-config',
    '--disable-slash-commands',
    '--no-session-persistence',
    '--no-chrome',
    '--setting-sources', '',
    '--settings', JSON.stringify({ disableAllHooks: true, env: PINNED_ENV }),
  ]
}
