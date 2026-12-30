# Correções da auditoria na 2.11.0 (2026-12-30)

Referência: `35ac53d` (2.9.0). A 2.10, que não foi publicada, ficou na branch `2.10-guardada`. A calibração com o Claude real foi feita em 2026-12-30. O uso por uma pessoa **não**: a implementação está concluída e a eficácia segue em avaliação. Nada aqui autoriza dizer 9/10.

## Uma linha por frente

| Frente | O que mudou | Onde | Prova | O que falta |
|---|---|---|---|---|
| P3 Mensagem incompleta | Parte obrigatória ausente reprova, mesmo com nota alta, e a tela diz o que faltou. Respostas antigas seguem a regra antiga | `src/domain/grading.ts`, `src/content/letters/` | `tests/domain/grading.test.ts`, `tests/main/session-omission.test.ts`: texto com nota 91 e pedido incompleto passava, agora é parcial | Na calibração, nenhuma das 12 mensagens incompletas ou contraditórias passou |
| P4 Erros por 100 palavras | A taxa usa todos os erros, só em textos anotados por inteiro. O número antigo aparece à parte, como "ajustes exibidos" | `src/domain/`, `src/main/data/progress.ts`, `Progress.tsx` | `tests/main/data-export.test.ts`, visual P1 P4 | A anotação depende do Claude real |
| P6 O que a pergunta prova | Cada pergunta é específica, geral, opcional ou ambígua. Só a específica conta para a habilidade | `src/content/evidence.ts`, `src/domain/evidence.ts`, migração 8 | `tests/main/session-evidence.test.ts` e as quatro jornadas | 5 perguntas ambíguas, que não contam |
| P1 Ler e responder | Texto maior, três perguntas e resposta em inglês nos dias 30, 60 e 90 e no reteste, com resultado separado | `src/content/tasks.ts` | `tests/main/session-task.test.ts` | Leitura por alguém fluente |
| P2 Vocabulário | 60 palavras do dia a dia com cartão antecipado; frase que pede palavra não ensinada traz a pista | `src/content/vocab/early.ts`, `src/content/needs.ts` | `tests/main/session-words.test.ts`, `scripts/cobertura-vocabulario.ts` | *hungry* e *sorry* chegam ao cartão perto do treino 30; até lá, só a pista |
| P5 Escada | 66 escadas novas, do treino 19 ao 89, com menos apoio a cada fase | `src/content/ladders/l19.ts`, `l46.ts` | `tests/main/session-ladder.test.ts`, `tests/content/ladders.test.ts` | Do 61 ao 89 a escada inteira coube em 6 de 28 treinos medidos; na maioria dos outros fica de fora por falta de tempo |

Além da auditoria: ao errar, a pessoa conserta só o pedaço errado, até duas vezes.

## Fora desta versão

- Aula sobre o próprio erro (2.10): derrubou a escrita simulada.
- Mais de uma palavra antecipada por treino: subia a escrita e derrubava a leitura além do aceito.

## Comparação com a 2.9

| Média de 16 jornadas | 2.9 | 2.11 | Diferença (margem de 95%) |
|---|---|---|---|
| Frases que passam, dia 30 | 15,7 | 17,8 | **+2,1 ± 1,0** |
| Frases que passam, dia 90 | 25,8 | 26,9 | +1,1 ± 1,4 |
| Frases que passam, 30 dias depois | 19,7 | 20,7 | +1,0 ± 1,2 |
| Palavras entendidas ao ler, dia 30 | 80,2 | 79,8 | −0,4 ± 0,3 |
| Palavras entendidas ao ler, dia 90 | 89,5 | 89,2 | −0,3 ± 0,2 |
| Palavras entendidas ao ler, 30 dias depois | 86,0 | 85,8 | −0,2 ± 0,2 |
| Maior treino, em minutos | 108,4 | 105,9 | |
| Treino médio, em minutos | 92,1 | 92,4 | |

Pela regra do benchmark, a escrita subiu no dia 30 e empatou depois, e a leitura empatou. A perda na leitura é pequena, mas aparece nos três pontos.

Oito alunos simulados, duas vezes cada, 90 treinos. Isto mede o método contra um modelo de memória. Não mede pessoas. As tentativas anteriores e o que cada uma deu estão em [METODO.md](METODO.md).

## Testes

Tudo rodado no código final (`e5a69c8`), com o Claude falso:

- 441 de 441 testes sem tela, incluindo as jornadas simuladas de 90 treinos.
- 132 de 132 testes de tela: 83 visuais, 41 de jornada e música, 6 do botão Atualizar e 2 do pacote.
- Tipos, lint, validação do conteúdo e conferência do pacote sem erro.
- Uma cópia do progresso real migrou, retomou o treino 3 no ponto certo depois de fechar no meio e foi até o fim.

O botão Atualizar é testado no disco interno. Com o app no SSD externo, ele não reabriu em 3 de 6 casos.

**Não feito:** piloto com uma pessoa.

## Calibração com o Claude real

119 chamadas, pela assinatura, com as instruções congeladas (`read90-prompts.5`).

| Lote | Certas | Erradas aceitas | Certas reprovadas |
|---|---|---|---|
| Pares, desenvolvimento | 60 de 60 | 0 | 0 |
| Pares, reservados | 20 de 20 | 0 | 0 |
| Mensagens livres | 22 de 24 | 0 de 12 | 2 de 12 |

Na repetição, 13 de 14 decisões foram iguais (9 de 10 nos pares, no limite do alvo). Uma ficou sem decisão: “acima de 50 dólares” contra “$50 or more”.

As duas reprovadas (L17 e L22) deixaram de fora uma parte que o pedido cita, mas que o gabarito marca como opcional: o prato do jantar e o pedido de desculpas. O Claude dá nota baixa em cumprir o pedido, e o app reprova. O gabarito não foi alterado depois do resultado. A mesma divergência pode acontecer nas mensagens do app com parte opcional (35 de 174).

**Limites:** exemplos inventados, 24 mensagens livres escritas por quem fez a correção, rótulos sem revisão de outra pessoa. Zero erro em 12 ainda é compatível com uma taxa real de até cerca de 22%. A taxa de erros por 100 palavras (P4) não foi medida aqui.

## Progresso e volta

- A migração 8 só acrescenta uma coluna. Notas, respostas e textos não mudam. Numa cópia do progresso real, com 87 respostas avaliadas, 11 seguem contando para a gramática e três assuntos saem da fila de revisão até haver uma resposta que os prove.
- O botão Atualizar copia o banco e o app anterior para `backups/antes-da-atualizacao`. Voltar à 2.9 exige restaurar os dois juntos, porque a 2.9 não abre banco da versão 8.
- Cada frente é um commit próprio na branch `astra/junto`.

## Para chegar ao 9

1. ~~Calibrar o corretor com o Claude real.~~ Feito.
2. Alguém fluente revisar os textos novos e os rótulos dos dois lotes.
3. Uso real: preencher `qa/piloto.csv` nos dias 30, 60 e 90.
