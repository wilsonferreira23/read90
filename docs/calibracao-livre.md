# Calibração do corretor

Modelo solicitado claude-sonnet-5-6, esforço medium, instruções read90-prompts.5. Referência provisória: etiquetas sem revisão registrada de dois leitores.

## Mensagens livres

Decisões corretas: 22/24. Inconclusivos e falhas ficam no denominador.

| Rótulo | Aceita | Rejeitada | Inconclusiva | Falha técnica |
|---|---:|---:|---:|---:|
| Alvo cumprido | 10 | 2 | 0 | 0 |
| Alvo não cumprido | 0 | 12 | 0 | 0 |

Falsos positivos: 0. Falsos negativos: 2.

## Estabilidade

Decisões iguais na repetição: 4/4. Alvo: 9 de 10.

## Latência

Mediana 7.09 s, p95 10.25 s, pelo posto mais próximo, em 28 chamadas de correção. Sem resposta no prazo: 0.

## Critério provisório

Sem limiar definido: nenhuma omissão crítica nem contradição deveria ser aceita. Conferir uma a uma.
