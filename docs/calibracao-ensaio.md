# Ensaio da calibração (processo falso)

Nenhuma chamada ao Claude foi feita. O processo falso aprova tudo, então os números abaixo só provam que o roteiro funciona. AC47 e AC51 seguem não executados.

Modelo solicitado claude-sonnet-5-6, esforço medium, instruções read90-prompts.5. Referência provisória: etiquetas sem revisão registrada de dois leitores.

## Desenvolvimento

Decisões corretas: 30/60. Inconclusivos e falhas ficam no denominador.

| Rótulo | Aceita | Rejeitada | Inconclusiva | Falha técnica |
|---|---:|---:|---:|---:|
| Alvo cumprido | 30 | 0 | 0 | 0 |
| Alvo não cumprido | 30 | 0 | 0 | 0 |

Falsos positivos: 30. Falsos negativos: 0.

## Validação reservada

Decisões corretas: 10/20. Inconclusivos e falhas ficam no denominador.

| Rótulo | Aceita | Rejeitada | Inconclusiva | Falha técnica |
|---|---:|---:|---:|---:|
| Alvo cumprido | 10 | 0 | 0 | 0 |
| Alvo não cumprido | 10 | 0 | 0 | 0 |

Falsos positivos: 10. Falsos negativos: 0.

## Estabilidade

Decisões iguais na repetição: 10/10. Alvo: 9 de 10.

## Latência

Mediana 0.10 s, p95 0.27 s, pelo posto mais próximo, em 90 chamadas de correção. Sem resposta no prazo: 0.

## Critério provisório

Não se aplica a um ensaio.
