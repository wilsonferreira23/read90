# Ensaio da calibração (processo falso)

Nenhuma chamada ao Claude foi feita. O processo falso aprova tudo, então os números abaixo só provam que o roteiro funciona. AC47 e AC51 seguem não executados.

Modelo solicitado claude-sonnet-5-6, esforço medium, instruções read90-prompts.5. Referência provisória: etiquetas sem revisão registrada de dois leitores.

## Mensagens livres

Decisões corretas: 12/24. Inconclusivos e falhas ficam no denominador.

| Rótulo | Aceita | Rejeitada | Inconclusiva | Falha técnica |
|---|---:|---:|---:|---:|
| Alvo cumprido | 12 | 0 | 0 | 0 |
| Alvo não cumprido | 12 | 0 | 0 | 0 |

Falsos positivos: 12. Falsos negativos: 0.

## Estabilidade

Decisões iguais na repetição: 4/4. Alvo: 9 de 10.

## Latência

Mediana 0.11 s, p95 0.14 s, pelo posto mais próximo, em 28 chamadas de correção. Sem resposta no prazo: 0.

## Critério provisório

Sem limiar definido: nenhuma omissão crítica nem contradição deveria ser aceita. Conferir uma a uma.
