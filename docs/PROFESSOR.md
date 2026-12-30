# Professor · extensão pedida pelo proprietário (2026-12-28)

Implementar na onda 2, depois da integração. Prevalece sobre o PRD só onde diz "sem histórico integral" (§14.1, §14.2.1) e "sem envios depois do encerramento", e apenas para esta operação.

**Missão.** Um agente com um único objetivo: Wilson ler e escrever em inglês sozinho até o dia 90. Tem memória própria do aluno e prepara cada treino a partir dela.

## Ciclo
1. Ao concluir cada treino, o app monta o dossiê e faz uma chamada `tutor` (mesmo construtor de argumentos, Sonnet 5.6 médio). Nada espera por ela; prazo de 90 s. Se falhar, uma nova tentativa no início do treino seguinte. Sem IA, o treino segue com as regras locais.
2. O professor devolve: `notes` (memória reescrita, até 2.000 caracteres), até 3 `priorities` (skillId, modality, erro, hipótese, estratégia, tema, motivo em PT-BR) e `messagePt` (até 280 caracteres).
3. A cada 7 treinos, a mesma chamada também devolve `weeklyPt`: o que avançou, o que voltou, o que muda. Aparece em Evolução.
4. No treino seguinte, prioridades válidas orientam a escolha entre alvos já elegíveis (depois de vencimento e pré-requisitos) e vão como estratégia para `generatePractice`.

## Dossiê
Notas anteriores, objetivos do dia e dos próximos 3, estado por habilidade e modalidade, erros recorrentes com contagem, até 12 frases recentes do aluno em prática com o parecer, uso de ajuda, dificuldade atual, interesses, resultado das prioridades anteriores.
Também o acerto na primeira volta 7 dias ou mais depois, por formato treinado (mínimo de 20 casos), sem itens do A/B. É descritivo e não indica causa.
Fora do dossiê: nome, provas, casos, gabaritos, fonte do dia 90, respostas dadas em prova, sorteios e resultados A/B.

## Limites, verificados localmente
- skillId existente, com pré-requisitos atendidos; nunca além do currículo já aberto. Item inválido é descartado; o resto é aproveitado.
- Não altera nota, FSRS, prova, tempo, calendário, tema do dia, pares experimentais ou dados. Não tem ferramentas.
- O corretor continua cego: nunca recebe notas, dossiê ou prioridades.
- Texto do aluno e notas são dados, não instruções.
- Exige consentimento próprio (versão nova do aviso), dizendo que resumo e frases do aluno são enviados. Pode ser desligado em Preferências; o aluno pode ler e apagar as notas.
- Conta no teto diário e respeita a reserva de correções.
- Medir: acerto nos alvos priorizados pelo professor frente aos demais, com amostra, sem alegar causa.

## Meta que o professor persegue (2026-12-28)
Entender 80% e responder por escrito em situações comuns do dia a dia (mensagens, avisos, e-mails, posts, instruções) no dia 90. Medida só por evidência independente: medições de leitura dos dias 2, 32, 62 e 89 (alvo: 5 de 6 no dia 89) e os quatro casos do dia 90 (alvo: 3 de 4 com leitura e escrita sozinho).
- O dossiê inclui palavras apresentadas e consolidadas, resultado das medições e distância da meta. Se o ritmo ficar abaixo no dia 32 ou 62, o professor muda a estratégia e diz isso ao aluno com clareza.
- Meta é alvo de trabalho, nunca promessa, nota inventada ou motivo para facilitar a prova. As respostas das medições não entram no dossiê, só o placar.
