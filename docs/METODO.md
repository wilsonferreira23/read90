# Correção do método (2026-12-28)

Mandato do proprietário: usar os alunos simulados ao máximo, achar as lacunas e corrigir antes de ele gastar 90 dias.

## O que foi medido (versão 2.2, três jornadas completas de 90 treinos: medio, dedicado, memoria-fraca-dedicado)
| Medida | Mês 1 | Mês 2 | Mês 3 |
|---|---|---|---|
| Tamanho mediano do que o aluno lê | 17 a 18 palavras | 19 | 21 a 23 |
| Tempo de leitura em textos de 80 palavras ou mais | 0% | 3 a 6% | 14 a 16% |
| Tamanho mediano da resposta escrita esperada | 5 palavras | 5 | 5 |
| Respostas esperadas com 15 palavras ou mais | 18 a 21 | 17 a 22 | 20 a 27 (de cerca de 560) |
| Itens com opções para escolher | 63% | 66 a 68% | 67 a 69% |
| Itens de dificuldade 1 ou 2 | 97 a 100% | 61 a 64% | 38 a 40% |

Refazer a conta: `python3 -I scripts/cerebro/conta90.py <pessoa>`. Três críticos independentes leram 19 treinos e chegaram às mesmas lacunas: frases soltas demais, pouca mensagem inteira, reconhecimento demais, distrator que sai sem ler, moldes repetidos.

## Metas da prática (sem provas, sem a leitura extra)
| Medida | Mês 1 | Mês 2 | Mês 3 |
|---|---|---|---|
| Tempo de leitura em texto corrido, medido em 2026-12-28 (não é meta) | 34% no aluno lento, 28% no rápido | 42%, 37% | 57%, 51% |
| Tempo de escrita em escrita livre | 20% | 35% | 50% |
| Extensão da mensagem do dia | 2 a 3 frases | 40 a 60 palavras | 60 a 100 palavras |
| Itens com opções | até 60% | até 45% | até 30% |
| Itens já dominados e fáceis | livre | até 25% | até 15% |
O texto corrido conta passagens de 40 palavras ou mais no mês 1 e de 80 ou mais nos meses 2 e 3. A meta antiga era 25%, 50% e 70%; o coordenador aceitou ficar abaixo dela nos meses 2 e 3.
As outras linhas são metas de projeto, não números de estudo. Aluno sem base fica na faixa anterior: o texto longo entra com glossário e perguntas mais simples, não some.

## Regras novas
1. Texto corrido em todo treino: um texto com 3 a 5 perguntas (ideia principal, detalhe, referência de it/they, inferência, palavra pelo contexto). As opções erradas vêm do próprio texto, em outro papel.
2. Mensagem em todo treino, com frequência a partir de uma mensagem recebida: ler, decidir e responder tudo. O enunciado não dita a frase em português.
3. Depois do segundo acerto com opções, o mesmo alvo passa a ser digitado sem opções.
4. O mesmo molde não aparece mais de 2 vezes por treino, e uma resposta não entrega a seguinte.
5. Nenhum distrator com forma que não existe (haved, might to, not must, every the), salvo quando a forma é erro típico de brasileiro e o item ensina isso.
6. Revisão de alvo já independente usa frase inteira ou texto novo. Reparo em cadeia: no máximo 2 por alvo por treino.

## Itens a corrigir (conferir cada um; os críticos podem errar)
- "o arquivo está salvo" → "the file is safe" (certo: saved).
- "I'll send you the map ___": yesterday não é erro óbvio se o aluno ler "I sent"; revisar a transformação.
- Enunciado exige fato que não foi dado: loja aberta e fechada no bairro (5), convite para "soccer game" (13), comparar bicicleta e ônibus (29), fatura já paga (88).
- Duas certas: "A encomenda não…" veio/chegou (32); mudaram os planos/saíram da praia (29); mais leve/mais fácil de levar (83).
- Tradução que precisa aceitar variantes: jantamos (presente e passado, 52), Let's/We're going to take a taxi (47), Which/What color do you prefer (88), The/A uniform is optional (71).
- "Everyone, including electric cars" (52) → All vehicles. "Do we only bring" (52) → are we only bringing.
- "no longer allows 50 people. It allows 60" (36). "You carry the baby, and I'll…" (36, 41, 47). "Instead of $10…" (24). "a green point" (88) → shoot. "send us your email address" para quem já escreve por e-mail (88).
- Sem sentido juntos: "The passport is on the shelf. I'm at the hospital."; "The hotel is beautiful, and his shoes are wet." Molde que junta duas frases precisa de ligação real entre elas.
- "Que objeto a pessoa encontrou?" sem ninguém ter achado (5); "Antes era biblioteca" para informação errada (9); regra "nor their guests" omitida no gabarito (71).
- Habilidade errada: censo como condition.if (36); noun.article testando have (66).
- Português artificial: "que lugar vale hoje?", "que pessoa é a certa segundo o aviso?", "Que outra regra vale para quem lê?", "Talvez hoje eu decida medir a mesa, sem certeza".
- Montar frase: a maiúscula entrega o começo.
- Conferir na tela: "Leia o exemplo. Ele será ocultado" (18, 71) mostra mesmo o exemplo?

## Como aceitar uma mudança
Mesmas pessoas e sementes, antes e depois. Metas acima, mais as medidas do laboratório. Provas C e D só na conferência final. Quem escreve conteúdo não lê docs/evidencias/cerebro/provas.json. Tempo do dia, provas do app, medições e cota de 15% não mudam.

## Revisão das metas depois da crítica com pesquisa (2026-12-28)
Um crítico independente comparou o plano com estudos (muitos deles com universitários; leu sobretudo resumos). O que muda:
1. **Reescrever sempre**, mesmo quando a mensagem passa: rascunho sem ajuda, até 2 correções, reescrita. A situação irmã vem cerca de 7 dias depois, não 2. Medida: erros por 100 palavras no rascunho novo.
2. **Encher de verdade a leitura extra.** Os textos do mês 1 têm mediana de 147 palavras, que acabam em 2 a 4 min; os 15 min não estavam cheios. Meta de palavras fáceis por dia: 400 no mês 1, 700 no mês 2, 1.000 no mês 3, em 2 a 5 textos curtos, de preferência em série com os mesmos personagens, mais releitura.
3. **Original de notícia com 95% de palavras conhecidas.** Abaixo disso, versão fácil, com o original à disposição de quem quiser. Os textos do treino miram 95% com glossário em português.
4. **Escrever a partir do texto lido:** a mensagem do dia usa o texto do dia sempre que der, reaproveitando até 3 expressões.
5. **Blocos prontos na revisão espaçada**, no lugar das palavras mais raras, sem aumentar o limite de 12 novas.
6. **and, but, because, so, can e there is entram cedo como blocos** nas mensagens, sem mudar o mapa dos 90 dias.
Metas ajustadas: texto do treino no mês 3 de 150 a 250 palavras quando difícil; leitura fácil pode ir a 400 ou mais. Mensagem de 20 a 50 palavras já depois do dia 8. A cota de itens fáceis vale só para exercício solto, nunca para leitura.
Recusado: cortar provas intermediárias e desligar o A/B. As provas são o único jeito de perceber cedo se o aluno real não avança, e o A/B também é prática. Mudar a ordem do currículo fica para depois do uso real.
Aviso: "Medição de compreensão" de 5 em 6 é fraca, porque opções dão pistas. Estudar incluir uma resposta aberta em português, sem mexer nas medições já definidas.

## Alvo declarado pelo proprietário (2026-12-28)
Chegar entre B1 e B2 em leitura e escrita em 90 dias. É o alvo de projeto, não uma promessa. Duas consequências:
- **Palavras:** o acervo tem 1.068 palavras mais 92 gramaticais, e os simulados viram só parte dele. Isso é pouco para B1. Falta um plano para passar disso: cognatos do português reconhecidos sem gastar vaga, famílias de palavras (use, user, useful), e volume de leitura fácil.
- **Medida:** as provas do laboratório precisam dizer o nível do que foi lido e escrito, e não só a porcentagem: texto e tarefa de A2, de B1 e de B2 separados.
O treino diário, o teto de 110 min e as provas do app só mudam se o proprietário decidir.

## Fechamento da seleção da 2.3 (2026-12-28)
Medido com alunos sintéticos, uma execução cada, 90 treinos em 90 datas. Lento: 2,1 vezes o tempo previsto na escrita e um erro a cada três. Rápido: tempo previsto e um erro a cada seis.
| Medida | Lento, base | Lento, 2.3 | Rápido, base | Rápido, 2.3 |
|---|---|---|---|---|
| Leitura no mês 1, min por dia | 34,8 | 34,9 | 36,5 | 36,4 |
| Escrita livre nos meses 1, 2 e 3, min por dia | 18, 9, 10 | 35, 35, 35 | 10, 18, 18 | 18, 29, 35 |
| Itens com opções nos meses 1, 2 e 3 | 73%, 70%, 73% | 47%, 42%, 43% | 73%, 73%, 73% | 23%, 31%, 30% |
| Habilidades nunca pedidas, leitura e escrita, de 112 | 15 e 42 | 0 e 0 | 4 e 5 | 0 e 0 |
| Dia mais longo, min ativos | 101 | 102 | 87 | 95 |
| Dias partidos | 0 | 0 | 0 | 0 |

Critérios que mudaram depois de ver resultado:
- **Leitura do mês 1:** diferença de até 1 min por dia passou a contar como igual. A tolerância entrou depois de ver 34,3 contra 34,8 numa versão anterior. A média das dez pessoas é que confirma.
- **Revisões vencidas:** o acúmulo deixou de bloquear. O critério mudou depois de ver, no lento, 98 contra 52 em média no mês 3 e 126 contra 59 no dia 90. Motivo: revisão vencida é sinal; o dano é esquecer, e isso o laboratório mede no dia 90 e um mês depois.

Alvo atrasado: com mais de 20 revisões vencidas o limite de alvos novos cai a zero. Mesmo assim entra um alvo nunca pedido por treino, no máximo. Sem ele, o lento termina com 6 habilidades sem pedir em leitura e 8 em escrita, e as vencidas caem só de 98 para 96 no mês 3 e de 126 para 116 no dia 90. Por isso ficou.

Passados 75% do treino, a escrita também atende os alvos pedidos em menos de dois treinos. **Custo conhecido**, contra a versão sem isso, em dez pessoas e duas sementes: 1 a 3% menos palavras escritas, em troca de nenhuma habilidade ficar sem pedido. Restam em média 2 alvos de escrita, de 224, pedidos em um treino só.

**Primeira mudança a testar depois da 2.3, sozinha:** ordenar as revisões pelo risco de esquecimento. Hoje vem primeiro a que venceu há mais tempo, alternando leitura e escrita, com desempate por foco do dia e erros recentes. Uma de intervalo curto vencida há 3 dias pode estar mais perdida que uma de intervalo longo vencida há 10, e fica atrás. O app já calcula essa chance (`preRecall`).

## Ler o dobro e escrever mais no mesmo tempo (2.8, 2026-12-29)
Vale o plano de `PLANO-APRENDIZADO.md`. O teto continua 110 min por treino e as provas não mudam.
1. **O texto volta.** Dia 1 com ajuda; no dia seguinte, ou no outro, relido com áudio e sem pergunta (`reread`); a partir do terceiro dia, sozinho, sem áudio nem consulta de palavra, com a pergunta guardada quando houver (`long-again`). Reler com áudio não gera evidência nem move cartão. No máximo quatro releituras por treino.
2. **Duas perguntas por texto**, três nos textos com mais de três perguntas depois do dia 30, sempre com uma aberta. As que sobram ficam para a volta do texto.
3. **Limite por habilidade no treino:** 1 pergunta solta de leitura e 6 de escrita, revisão incluída, e no máximo 2 revisões soltas de leitura e 20 de escrita por treino. O que passa disso vira texto, mensagem ou revisão adiantada de outra habilidade; só sem nenhuma delas o tema repete.
4. **Revisão pelo risco:** entre as vencidas, vem primeiro a que está mais perto de ser esquecida.
5. **Mensagem do dia sai do texto do dia**, com até três expressões dele oferecidas para reuso, sem obrigação.
6. **O seu erro volta** (`own-error`): no dia seguinte a pessoa conserta a própria frase; uma semana depois usa a mesma ideia em outra frase. Só vale para ajuste com trecho e versão corrigida.
7. **Inglês que não existe não passa** (`read90-prompts.4`).
8. **Programação e IA** em ao menos um quarto dos textos, conferido por `scripts/validate-content.ts`. O passado aparece como palavra pronta (was, went, did, had) desde a primeira semana; a aula continua no dia 16.
9. **Trocar de texto** antes de responder, até duas vezes por treino. O texto trocado não conta como erro.
10. **Sua semana**, em Evolução: palavras por minuto, acerto nos textos e erros identificados a cada 100 palavras, tirados do que já foi feito, sem tempo extra.
11. **Contar em inglês** (`retell`): a partir do dia 8, logo depois de reler um texto sozinho, a pessoa conta em inglês o que leu, sem ele na tela. O corretor recebe o texto. Quem está abaixo do nível na escrita não recebe este pedido.

**A escrita decide a dosagem.** A primeira versão lia quase o dobro, mas a nota de escrita nas provas simuladas caiu de 39,6% para 35,8% e foi descartada. A escolhida lê menos que a meta do plano e escreve mais. `scripts/cerebro/simular.ts` agora mede `writing`: chance de acertar, sem ajuda e sem sorteio, todas as frases de escrita do currículo. Comparação com a 2.7.4 em 16 pares, com os 10 tipos de aluno simulado: 63,1 contra 59,9 no dia 90, maior nos 16 pares. Provas a partir do dia 14: escrita 38,8% nas duas versões, leitura 49,1% contra 45,7%. Palavras lembradas 30 dias depois: 1.397 contra 1.365 reconhecidas e 647 contra 629 escritas.

## Correção de 2026-12-30: o ganho de escrita da 2.8 é inconclusivo

A comparação acima foi refeita com 16 pares de alunos simulados e a régua de `docs/laboratorio/regua.ts`. No dia 90 a escrita foi de 57,1 para 58,2, com diferença de 0,3 e erro de 2,5: não dá para afirmar ganho nem perda. O número anterior não separava o acaso.

## Medição da semana e Escada de Frases (2.9, 2026-12-30)

Regras em [ESCADA.md](ESCADA.md).

## Tarefa integrada e piloto (2026-12-30)

**Ler e responder.** Fecha as provas dos dias 30, 60 e 90 e o reteste: um texto inédito, três perguntas em português e uma resposta em inglês com o texto à vista, sem ajuda. Textos em `src/content/tasks.ts`, uma forma principal e uma paralela por marco.

| Marco | Texto | Resposta | Tempo previsto |
|---|---|---|---|
| 30 | 90 a 130 palavras | 30 a 50 | 13,5 min |
| 60 | 150 a 200 | 45 a 70 | 16,5 min |
| 90 e reteste | 200 a 260 | 70 a 100 | 21 min |

O tempo sai do saldo que a prova já deixava dentro dos 110 minutos da data. Leitura e escrita têm resultados separados e ficam fora da média do núcleo e dos quatro casos. "Fez sozinho" exige as três leituras certas e o pedido cumprido, sem ajuda nem colagem. O tamanho não reprova: texto próprio abaixo da faixa aparece como "Extensão ainda não demonstrada".

**Piloto.** `qa/piloto.csv` é o modelo, sem dados. Copie para fora do repositório antes de preencher. Uma linha por momento, só com a primeira tentativa de cada tarefa inédita.

- Indicador principal: `exitos / validas`, sempre ao lado de `validas / oferecidas`. Êxito é entender e responder sem ajuda e sem erro crítico.
- "Ainda não sei" é decisão válida sem êxito. Assistida, pendente, sem resposta e falha técnica têm coluna própria e nunca viram êxito nem erro.
- Secundários: palavra essencial em frase nova, escrita sem modelo depois de sete dias, fatos cumpridos, palavras dos textos com êxito e minutos por tarefa. Em `observacao`, separe tema cotidiano de técnico.
- `medicao-N` segue a data real de cada medição da semana. Nos dias 30, 60 e 90, use a tarefa integrada. Nos dias 15, 45 e 75, use um texto inédito no lugar de uma prática equivalente.
- `retencao` começa 30 dias depois do fim. `intervalo_dias` guarda o intervalo real.
- Quem já começou deixa em branco o que não foi medido no início e anota "sem base".
- Se a nota subir e a tarefa não melhorar em dois marcos, reveja o método antes de aumentar a dificuldade.

## Correções da auditoria medidas contra a 2.9 (2026-12-30)

Oito alunos simulados, duas vezes cada, mesma régua. Cada número é a diferença para a 2.9, com margem de 95%. A versão reprova se cair 0,5 ou mais além da margem no dia 30, 90 ou 120.

**Palavras antecipadas, dia 30**

| Regra | Frases que passam | Palavras entendidas ao ler |
|---|---|---|
| Três por treino, dentro das 12 novas (só o vocabulário) | +3,6 ± 1,2 | −1,6 ± 0,5 |
| Três, além das 12 só com a fila folgada | +4,4 ± 1,6 | −1,1 ± 0,5 |
| Três, sempre depois das comuns | +2,9 ± 1,1 | −0,9 ± 0,4 |
| Duas, idem | +2,6 ± 1,0 | −0,7 ± 0,3 |
| Uma, idem | +1,5 ± 0,5 | −0,5 ± 0,3 |
| Duas, sem a revisão delas cortar vagas | +2,9 ± 1,4 | −0,6 ± 0,3 |
| **Uma, sem a revisão delas cortar vagas (escolhida)** | +2,1 ± 1,0 | −0,4 ± 0,3 |

As antecipadas são menos frequentes que as que elas atrasam, e a régua da leitura pesa pela frequência. A perda da regra escolhida é pequena, mas a margem não inclui o zero: é empate pela regra, não prova de que a leitura ficou igual. A escolha entre as variantes usou os mesmos alunos, então o ganho pode estar um pouco inflado.

**Escada até o treino 89.** Vocabulário com e sem ela, dia 90: +2,7 e +2,8 na escrita. Não somou nem tirou.

**Versão final (2.11).** Escrita: +2,1 ± 1,0 no dia 30, +1,1 ± 1,4 no 90 e +1,0 ± 1,2 trinta dias depois. Leitura: −0,4 ± 0,3, −0,3 ± 0,2 e −0,2 ± 0,2. Sobe no começo e empata no fim.

**Refazer até acertar.** Refazer o texto inteiro ficou 0,7 abaixo na escrita do dia 30, com margem de 1,1: não prova queda, mas também não ajudou. Consertar só o pedaço errado, no máximo duas vezes, empatou em 90 dias (0,0 ± 0,9) e ficou.

**Aula sobre o próprio erro (2.10).** Derrubou a escrita e ficou de fora.
