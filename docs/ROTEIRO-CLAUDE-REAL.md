# Roteiro do teste real com o Claude (AC36, AC47, AC51)

**Feito em 2026-12-28: um lote pequeno de 15 envios pelo provedor do app, sem abrir o app (`scripts/claude-real.ts`, resultado em `docs/evidencias/testes/claude-real.json`). As partes abaixo continuam por fazer. Cada parte consome a cota da assinatura e depende de autorização do proprietário.**

Conferido sem consumo em 2026-12-28: `claude --version` responde 2.1.78, o `--help` anuncia as 13 opções que o Read90 exige (`REQUIRED_FLAGS` em `src/ai/args.ts`) e `claude auth status` mostra login em claude.ai com assinatura. A conta aceitou o pedido de `claude-sonnet-5-6` com esforço médio nos 15 envios.

Antes: Read90 fechado, `.dmg` definitivo instalado e uma cópia da pasta de dados. Use um perfil de teste, não o do aluno.

## 1. AC36, no aplicativo aberto pelo Finder

| Passo | Envios | Comprova |
|---|---|---|
| Preferências → ligar as correções, com consentimento, e testar a conexão com envio | 1 | Login, modelo e esforço pedidos, sem chave de API |
| Iniciar o treino e esperar a prática gerada | 1 lote, mais 1 a 2 por item conferido (até 7) | Item gerado, conferido e servido |
| Responder a uma escrita com outras palavras corretas | 1 a 2 | Variante válida aceita |
| Responder a outra com o sentido trocado | 1 a 2 | Erro de sentido recusado com explicação |
| Fechar e abrir o app | 0 | Notas e pendências continuam |

Mínimo 7 envios, máximo perto de 15 com novas tentativas. O treino continua gerando se seguir aberto: encerre a visita ao terminar. Para um teto rígido, baixe antes o limite diário em Preferências.

Fica em disco: o banco do perfil de teste, com `usage` (modelo, duração, estado). A resposta do aluno fica no banco local; o login não é lido nem copiado.

## 2. Calibração pequena, recomendada para começar (AC47 parcial e AC51)

```sh
node scripts/calibrate.ts --consinto-consumo --so heldout --limite 40
```

- 20 respostas da validação reservada. Mínimo 20 envios, máximo 40: a segunda análise só ocorre sem decisão ou em contradição.
- Comprova acerto (alvo 18 de 20), variantes válidas aceitas (alvo 9 de 10) e a latência, com ao menos 20 chamadas.
- Não comprova a estabilidade, que exige a repetição de dez itens.
- As etiquetas só entram no relatório. Se reprovar, não ajuste as instruções por estes 20: use os 60 de desenvolvimento.

## 3. Calibração completa (AC47)

```sh
node scripts/calibrate.ts --consinto-consumo --limite 60
```

Repita o comando até ele informar que não falta nada: ele retoma de onde parou. São 90 correções no total (80 e 10 repetições), de 90 a 180 envios. Depois da calibração pequena, restam 70, de 70 a 140 envios.

## Onde fica o resultado

- `docs/calibracao-progresso.json`: decisão, código de erro e duração por item. Sem o texto das respostas.
- `docs/calibracao.md`: matriz de erros, estabilidade, mediana e p95.
- As chamadas da calibração não entram no limite diário do app.

## Quando parar

O script para sozinho em limite do plano, falta de login, modelo recusado ou modelo trocado. Os prazos de 25 s (correção) e 90 s (professor) nunca foram medidos: se o p95 passar de 25 s, revise o prazo antes de usar.
