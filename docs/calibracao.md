# Calibração do corretor

Modelo solicitado claude-sonnet-5-6, esforço medium, instruções read90-prompts.5. Referência provisória: etiquetas sem revisão registrada de dois leitores.

## Desenvolvimento

Decisões corretas: 60/60. Inconclusivos e falhas ficam no denominador.

| Rótulo | Aceita | Rejeitada | Inconclusiva | Falha técnica |
|---|---:|---:|---:|---:|
| Alvo cumprido | 30 | 0 | 0 | 0 |
| Alvo não cumprido | 0 | 30 | 0 | 0 |

Falsos positivos: 0. Falsos negativos: 0.

## Validação reservada

Decisões corretas: 20/20. Inconclusivos e falhas ficam no denominador.

| Rótulo | Aceita | Rejeitada | Inconclusiva | Falha técnica |
|---|---:|---:|---:|---:|
| Alvo cumprido | 10 | 0 | 0 | 0 |
| Alvo não cumprido | 0 | 10 | 0 | 0 |

Falsos positivos: 0. Falsos negativos: 0.

## Estabilidade

Decisões iguais na repetição: 9/10. Alvo: 9 de 10.

## Latência

Mediana 5.08 s, p95 8.79 s, pelo posto mais próximo, em 91 chamadas de correção. Sem resposta no prazo: 0.

## Critério provisório

Limiares numéricos atingidos: 20/20 corretas (alvo 18), 10/10 variantes válidas aceitas (alvo 9), 9/10 estáveis (alvo 9).
