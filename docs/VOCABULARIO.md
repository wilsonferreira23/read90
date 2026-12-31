# Palavras frequentes e leitura extra · extensão pedida pelo proprietário (2026-12-28)

Objetivo: aumentar a compreensão de textos comuns. Limite de sempre: 110 min ativos por treino; a leitura extra só usa o que sobra de 110 min na data.

## Palavras (dentro do treino, até 18 min, além do bloco de revisão)
- Fonte: NGSL 1.2 (Browne, Culligan, Phillips), CC BY-SA 4.0, `src/content/data/ngsl-1.2-stats.csv`. Crédito em docs/LICENCAS.md e em Preferências → sobre os dados. Os dados derivados levam a mesma licença.
- 12 palavras novas por dia de prática, em ordem de frequência (acervo de 1.068; quantas serão vistas depende do ritmo e do acerto). Um sentido por palavra, o mais útil. Cognatos transparentes entram só como verificação de sentido.
- Palavras gramaticais (the, not, as, which, was, their…): 92 cartões próprios em `src/content/vocab/grammar.ts`, com id `g-`. São mais da metade das palavras de um texto comum e só apareciam nas lições, sem revisão garantida. Ficam disponíveis quatro por dia nos 23 primeiros treinos, têm apresentação e escolha do sentido e nunca pedem escrita.
- O limite de 12 novas por dia vale para o total: gramaticais e demais disputam as mesmas vagas, por frequência, então nos primeiros treinos entram cerca de 4 gramaticais e as outras vagas são da trilha. Quem não coube continua na fila dos dias seguintes. Nenhuma palavra perde a vez, mas as menos frequentes podem não aparecer nos 90 dias, como já acontecia.
- Passos: apresentar em frase → escolher o sentido (sem ver) → em outro dia, escrever a palavra em frase nova. Revisão por FSRS próprio (`vocab_cards`), separado das habilidades.
- Vencidas primeiro. Novas por dia: 12 com até 40 vencidas, 6 de 41 a 80, zero acima de 80. Cognato vencido não entra nessa conta; o lote de cognatos tem limite próprio, que conta todas as vencidas. O teto de 18 min vale para tudo junto.
- No plano intensivo, as palavras cabem dentro dos 95 min (pelo menos 77 de prática e até 18 de palavras), para sobrarem 15 min de leitura extra no teto de 110. Nos outros dias, valem as linhas abaixo.
- Os 18 min somam ao treino, sem tirar tempo da revisão de habilidades, e contam no teto de 110 min da data. Em carga reduzida ou visita curta, valem os limites de antes (6 min).
- Palavra errada em 4 dias distintos sai da fila por 14 dias e volta como apresentação, para não travar as outras. Dia de prova: só depois da prova.
- Consolidada = duas respostas corretas em dias distintos, a última pelo menos 7 dias após a primeira: escrita da palavra, ou escolha do sentido nas cognatas e nas gramaticais, que não têm escrita. Nunca dizer "vocabulário total".
- Não gera evidência, domínio, nota, par experimental nem métrica de autonomia.

## Leitura extra (depois do treino, opcional)
- Até 30 min por data, só no que sobra de 110 min com o treino (nos treinos 1 a 14, a sugestão é de 15; medição, 15). Um texto principal por dia de prática, do muito fácil (dia 1, ~80 palavras) ao artigo (~450), e depois os textos curtos da leitura fácil (`easyReads`). Priorizar palavras já apresentadas; poucas novas. Clique na palavra mostra o sentido. Sem nota, sem ordinal, sem cobrança por não fazer.
- A tela "Por hoje é só" oferece uma linha discreta. Hoje aprovada não muda.
- Medição (`check`) nos dias 2, 32, 62 e 89: artigo novo, ~250 palavras, mesma dificuldade nos quatro, texto oculto, seis perguntas fechadas em português, uma crítica, sem glossário. Evolução mostra acertos lado a lado, com a amostra e sem inventar percentual de fluência.
- Textos originais escritos por IA, identificados assim. Nada parecido com o material reservado.

## Além das 12 do dia (versão 2.3)
- **Leitura fácil:** 223 textos curtos em `src/content/vocab/easy/`, metade em séries com personagens que voltam. Com os textos que já existiam, cerca de 400, 700 e 1.000 palavras por dia nos meses 1, 2 e 3. É ela que faz a palavra do acervo voltar em contexto: sem ela, 205 das 1.160 palavras nunca apareciam em texto nenhum e 663 apareciam seis vezes ou mais; com ela, são 4 e 876. As outras 280 aparecem de uma a cinco vezes, porque a naturalidade do texto venceu a lista.
- **Blocos prontos** (`c-`, 140): expressões inteiras ("I'm on my way", "make an appointment"), na mesma fila das palavras. Os que têm reticências são só de leitura.
- **Falsos cognatos** (`f-`, 42): só de leitura, com o sentido enganoso sempre entre as opções. Um a cada dois dias, dos mais usados para os menos usados.
- **Cognatos** (`k-`, 581, 7 por dia do 5 ao 89): palavras fora do acervo que o português entrega. Só reconhecimento, em frase, dentro dos mesmos 18 min, e contadas à parte como "reconhecidas pelo português". Nunca consolidadas sem duas respostas certas em datas diferentes. Lote pela metade com mais de 40 revisões vencidas e nenhum com mais de 80. A lista saiu de duas classificações independentes dos 1.668 lemas da NGSL fora do acervo, uma delas sem ver a outra; as divergências foram decididas uma a uma. **Os dados estão prontos, mas o motor ainda não os usa.**
- **Famílias** (147 derivadas): aparecem no cartão da palavra de origem (improve, improvement). Também dependem do motor.

### O que isso alcança
| | Lemas | Cobertura das ocorrências da NGSL em textos |
|---|---|---|
| Acervo de 12 por dia e gramaticais | 1.160 | 78,6% |
| Mais cognatos, falsos cognatos e famílias | 1.870 | 81,7% |
| NGSL inteira | 2.809 | 85,4% |

É o que o app oferece, não o que uma pessoa vai saber. Pela referência usada (Milton e Alexiou, teste XLex), B1 pede cerca de 2.750 a 3.250 palavras e B2, de 3.250 a 3.750. Ver tudo o que está aqui deixa a pessoa **abaixo do vocabulário de B1**. O restante depende de leitura extra depois dos 90 dias.

## Palavras que o treino pede cedo
A ordem por frequência deixava palavra do dia a dia para depois da primeira frase que a exigia (`yesterday` era pedida no treino 16 e tinha cartão no 53), e sete lemas básicos nem tinham cartão.

- `src/content/vocab/early.ts` tem o dia explícito de 60 palavras: 21 novas (bread, breakfast, bathroom, hungry, tired, angry, coffee e outras 14 que as frases dirigidas pedem) e 39 antecipadas (sorry, bus, sister, yesterday, tomorrow…). O dia das outras continua saindo da posição no arquivo, e nenhum ID mudou.
- Uma por treino, depois das 12 ou 6 novas do dia e nunca no lugar delas; com mais de 80 vencidas, nenhuma. A revisão delas não corta as vagas das outras. Os 18 minutos são os mesmos: se o tempo acaba, a antecipada fica para outro treino, e até lá a frase que a pede traz a pista. As guardadas na leitura continuam em primeiro. Quem já usava o app recebe as que faltam aos poucos, sem perder cartão, data nem palavra guardada.
- As novas e sorry, bus e sister têm uma terceira frase: depois do primeiro acerto na escrita, a palavra volta em outra situação.
- **Palavra pedida antes do cartão:** a primeira pista da frase traz o sentido (“Palavras: receipt = recibo.”). Só entra o que a pessoa ainda não estudou. Pedir a pista marca H1, e a resposta deixa de contar como independente. Prova e medição não têm pista.
- **Relatório:** `node scripts/cobertura-vocabulario.ts docs/evidencias` grava a cobertura por palavra (primeiro contato, primeira exigência, uso opcional em modelo, dia do cartão, contextos) e a lista de exigências anteriores ao cartão. `validate:content` falha se alguma ficar sem pista nem glossário. O sentido é o do cartão ou do glossário: o relatório não separa dois sentidos da mesma palavra.
- Cada treino grava em `change_log`, tipo `words`, as vagas que a fila consumiu e quantas palavras estão elegíveis, apresentadas, reconhecidas, escritas e retidas (duas escritas certas com 7 dias ou mais entre elas), além das essenciais atrasadas.
- A escolha das 60 é editorial: utilidade, exigência próxima e repetição no acervo. Não é uma lista A1 nem A2, e a estimativa de 400 lacunas de A1 do plano 3.0 não foi reproduzida.

| | Antes | Depois |
|---|---|---|
| Exigências em frases dirigidas e escadas antes do cartão | 804, de 315 palavras | 701, de 300 palavras, todas com pista ou glossário (as escadas do 19 ao 89 somaram 101) |
| As mesmas, nos treinos 1 a 30 | 536 | 389 |
| 40 treinos com aluno que acerta tudo: as dez palavras da auditoria | nenhuma apresentada | todas até o treino 33: sister 3, bus 4, tired 6, breakfast 18, bread 26, hungry 27, egg 28, tea 29, milk 31, sorry 33 |

O aluno que acerta tudo mede a fila, não a memória. O efeito na escrita e na leitura depende do teste com alunos simulados.
