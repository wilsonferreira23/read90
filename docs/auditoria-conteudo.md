# Auditoria do conteúdo

Gerado por `node scripts/validate-content.ts --audit`. **Nenhuma pessoa revisou este conteúdo.** A autoria e a leitura crítica foram feitas por IA (Claude Opus 5.6). Naturalidade, dificuldade e ganho de aprendizagem ainda dependem de uma pessoa fluente e do uso real.

## Conferido automaticamente em todo o acervo

- 36511 itens distintos conferidos no esquema: 1498 escritos dia a dia, 171545 variações por molde, 324 de prova.
- 89 dias de prática, de 18 a 51 minutos previstos por dia, antes de revisões, pares e extras.
- 90 habilidades sem ciclo, 24 sentidos com cartão, 124 pares experimentais por semente, 9 fontes atribuídas.
- 89 textos extras, sendo 4 medições de 260 a 263 palavras. 4841 formas em inglês com sentido no glossário.
- 232 textos corridos, com 973 perguntas; com opções, 30%, 26%, 21% por mês.
- Leitura fácil: 7.749, 9.605, 14.916 palavras por mês.
- 30 textos informais, de 95 a 331 palavras, do dia 25 ao 83.
- 174 tarefas da mensagem do dia, com exemplos de 9 a 86 palavras, 87 dias respondendo a alguém, e 140 blocos prontos.
- Esquema de cada item, IDs únicos, vínculos e ciclos entre habilidades.
- Cobertura por dia: demonstração, prática guiada, dois textos em contextos diferentes, três ou mais exercícios fechados, produção própria, duas transferências em famílias diferentes e variações.
- Isolamento das provas: família e texto (7 palavras seguidas, frase curta igual ou pares de palavras com semelhança de 0,7 ou mais) em prática, modelos, exemplos, sentidos, pares e leitura extra.
- Frases repetidas e textos quase duplicados. Nas oito variações da prática, nenhuma pergunta ou frase inteira se repete em cinco sementes.
- Forma pedida presente em todas as respostas aceitas.
- Resposta revelada no enunciado ou na primeira pista.
- Textos corridos: extensão por mês, proporção de perguntas com opções, trecho literal, três opções, e nenhuma resposta-modelo ou trecho que entregue a pergunta seguinte.
- Leitura fácil: volume do dia, todas as palavras com sentido no glossário e distância do material reservado.
- Mensagem do dia: extensão do exemplo dentro da faixa pedida, duas a quatro informações, um bloco de apoio já apresentado e situação irmã com resposta diferente.
- Trecho de apoio presente no texto, em todas as perguntas escritas à mão.
- Chaves fechadas corrigidas pelo próprio corretor do aplicativo, inclusive as opções erradas.
- Minutos previstos por dia e volume para quem responde na metade do tempo.
- Fontes autênticas com atribuição, medições de leitura com a mesma extensão e glossário das passagens.

## Lido pela IA

As 8 variações da prática e as 6 primeiras extras de cada um dos 89 dias (1.246 exercícios), uma a uma, em uma semente fixa. As frases traduzidas, os consertos e as reescritas escritos à mão, com a instrução e a primeira resposta, e todas as lacunas escritas à mão. O programa real sorteia outra semente: usa os mesmos moldes e palavras, mas em outras combinações, que só passaram pela conferência automática.

O que essa leitura mudou na versão 2.2.1:

- Instrução: cada frase pede só a forma que a resposta usa. Antes, todas repetiam a instrução geral do dia. O validador recusa um item em que alguma resposta aceita não use a forma pedida.
- Variações: 356 moldes novos no lugar dos 178 antigos, dois de leitura e dois de escrita por dia. As oito da prática alternam molde, pessoa, assunto e pergunta.
- Nome repetido: pronome a partir da segunda frase.
- Combinações sem lógica: palavras que dependem uma da outra variam juntas ("roses" só com "sold any").
- Português artificial e traduções trocadas ("banco" para table).
- Opções: 33 lacunas escritas à mão tinham opção absurda ou mais de uma resposta possível.

O que mudou na versão 2.3:

- Textos corridos, mensagens do dia, blocos, falsos cognatos e cognatos: redigidos por Claude Sonnet 5.6 a partir de um padrão aprovado e lidos inteiros por Claude Opus 5.6, que corrigiu fatos, fusos, opções e pedidos que dependiam de um texto fora da tela.
- Leitura fácil: redigida por Sonnet, com revisão cruzada entre dois redatores. O Opus leu só uma amostra, cerca de um terço dos 223 textos. Depois, cinco revisores de IA que não escreveram o conteúdo leram inteiros os textos fáceis, as mensagens e os textos corridos: 381 apontamentos, quase todos aceitos, em geral palavra da lista forçada ou calque do português.

Ainda há combinações corretas, mas pouco prováveis na vida real. O aluno pode relatar uma questão na própria tela.

## Limites conhecidos

- O isolamento compara palavras e não ideias. Um texto com o mesmo tema e outras palavras passa.
- As perguntas das quatro medições de leitura não têm trecho de apoio registrado. A equivalência entre elas é de extensão, estrutura e tipo de pergunta, sem calibração com leitores.
- Leitura fácil: nas duas primeiras semanas, 95% de palavras conhecidas é impossível com um acervo que ainda está no começo. O critério usado na escrita foi de 75% nos dias 6 a 14, 85% nos dias 15 a 30, 92% no segundo mês e 95% no terceiro, contando como conhecida a palavra já apresentada, a cognata e a que apareceu em três dias anteriores. Nos dias 1 a 5 não houve mínimo.
- O glossário traz um sentido por palavra, o mais usado nos textos. Não leva em conta a frase.

## Amostra

| Dia | Escrito à mão | Variação de leitura | Variação de escrita |
|---|---|---|---|
| 1 | `d1-c2` I'm ___ engineer. | `g1-r1-0-1` My name is Rosa and I'm hungry. I'm at home with my dog. | `g1-w0-3-1` name / my / dentist / I'm / and / a / is / Caio |
| 2 | `d2-c3` My father is a cook. She is at work. | `g2-r0-88-1` Joana is my aunt. She is very tall. We are on a train. | `g2-w1-15-1` Ravi e Leo são primos. Eles estão na praia. |
| 3 | `d3-c4` I have a book. | `g3-r0-140-1` Lívia has an alarm clock and an old camera. She needs nine eggs for the cake. | `g3-w0-9-0` I have ___ orange chair and five coins. |
| 4 | `d4-w1` Esta é a sua cadeira? | `g4-r0-5-1` Hi, Sam. Sorry! Your jacket is with me. It is on the chair. Is my phone in your bag? | `g4-w0-5-0` Is this ___ pen? It is in my car. |
| 5 | `d5-w2` As ruas estão molhadas. | `g5-r1-1-2` Zélia is happy today. The hotel is clean, and her bags are light. | `g5-w0-15-1` empty / is / the / today / beach |
| 6 | `d6-c1` The milk is ___ the bottle. | `g6-r1-21-0` Júnior is at the door. His lunch is in the bag. The keys are in the box. | `g6-w0-14-0` The hat is ___ the box. |
| 7 | `d7-c2` ___ your teacher in this room? | `g7-r1-68-1` Lorena is new here. She is a nurse. Her desk is in room five, and her boss is at the airpo | `g7-w0-2-0` Hello! I'm ___ photographer, and I'm in room ten. |
| 8 | `d8-c3` I am work every day. | `g8-r1-7-2` We swim in the river every Wednesday. My parents arrive at noon, and I open the door. | `g8-w1-7-0` We swim ___ weekdays. |
| 9 | `d9-c4` I study at night. | `g9-r0-51-0` Gabi is a driver. She works six days a week and goes to the gym after work. I live with he | `g9-w1-1-1` Irene vai à praia todo domingo. |
| 10 | `d10-w1` Eu não uso açúcar. | `g10-r0-33-1` Lara likes bread, but she doesn't eat onions. At home, we don't eat late. | `g10-w1-13-1` Nós não usamos o carro às quintas. |
| 11 | `d11-w2` A loja aceita cartão? | `g11-r1-15-2` Do you know Edson? He lives above the bank. Does Edson work? Yes, he teaches dance. Do Eds | `g11-w0-1-0` ___ you take the train on Wednesdays? |
| 12 | `d12-c1` ___ do they live? In Olinda. | `g12-r0-24-1` Who runs the art club? Mrs. Reis does. When does the club open? After lunch. Where is the  | `g12-w0-6-0` ___ do you take the bus? |
| 13 | `d13-c2` My birthday is ___ June 12. | `g13-r1-222-0` Alba has a dance class on March 3. It starts at 4:30 and ends at 6:00. Her birthday is in  | `g13-w1-3-1` Minha viagem é na segunda às nove. |
| 14 | `d14-c3` I can go and I home at ten. | `g14-r0-92-0` The garden party is on Thursday, and it is near the lake. I can bring games, but I need a  | `g14-w0-27-1` A mesa é bonita, mas é difícil de limpar. |
| 15 | `d15-c4` Use this elevator. | `g15-r1-60-3` Dimas, please lock the back door before you leave. Leave the keys on the table. Don't use  | `g15-w1-9-0` ___ turn on the oven before Friday. |
| 16 | `d16-w1` Ontem trabalhei em casa. | `g16-r1-330-2` Artur moved to Montevideo in 2012. He worked at a hotel and lived near the port. Last mont | `g16-w1-0-0` She ___ at a hotel and learned Spanish last year. |
| 17 | `d17-w2` No sábado, fomos ao mercado. | `g17-r1-13-0` I had a job interview last week. I went on foot and saw my old boss. We had coffee togethe | `g17-w1-26-0` On Thursday, we ___ dinner at the airport. |
| 18 | `d18-c1` I didn't ___ the email yesterday. | `g18-r0-36-1` Joel went to the bank yesterday but didn't talk to the manager. He also forgot the umbrell | `g18-w0-23-1` door / on / Sara / lock / the / Friday / didn't |
| 19 | `d19-c2` ___ you sleep well last night? | `g19-r0-7-0` Did Lorena pick up the kids yesterday? No. She left work at three and then lost the phone. | `g19-w0-5-0` ___ you go to the bank last week? |
| 20 | `d20-c3` We was very tired yesterday. | `g20-r0-427-0` The beach bar was dirty last month. The other guests were very young, and the owner was ve | `g20-w0-6-0` The library was quiet, and the chairs ___ comfortable. |
| 21 | `d21-c4` I took a shower. I had breakfast. | `g21-r1-43-2` We arrived at nine. First, we walked around the lake. Then the lights went out. Finally, w | `g21-w1-11-0` ___, she got on the train and sat down. |
| 22 | `d22-w1` Geralmente cozinho, mas hoje estou pedindo pizza. | `g22-r0-4-2` Teresa usually works upstairs, but today she is staying at home. The others are having lun | `g22-w0-7-1` Geralmente eu uso preto, mas hoje estou usando vermelho. |
| 23 | `d23-w2` Ele vai trocar de emprego em agosto. | `g23-r0-55-0` In October, Jonas is going to move to Bahia. He isn't going to sell the house. His family  | `g23-w1-12-1` Regina vai começar um curso no ano que vem. |
| 24 | `d24-c1` The phone is ringing. I ___ answer it. | `g24-r1-27-2` You look tired, Vera. I'll wash the dishes, and you can sleep a little. We'll order some f | `g24-w0-14-1` Vou mandar o endereço para você até o fim do dia. |
| 25 | `d25-c2` ___ you wait five minutes? | `g25-r0-18-0` Hello, Mr. Alves. Could you turn down the music? My baby is sleeping. Can you also bring m | `g25-w1-0-0` ___ you call me tonight? |
| 26 | `d26-c3` I didn't go because was raining. | `g26-r1-68-0` Moema studies cooking because she wants to open a café. She studies at night because the c | `g26-w1-7-1` likes / it / is / the / this / because / she / near / restaurant / beach |
| 27 | `d27-c4` We took the stairs because the elevator was full. | `g27-r1-70-0` It's snowing today, so Raul is wearing two coats. The oven is broken, so we can't make a c | `g27-w0-4-1` very / the / the / hot, / opened / so / I / was / window / room |
| 28 | `d28-w1` O restaurante é caro, mas a comida é ótima. | `g28-r1-75-0` I wanted to swim, but the water was too cold. A client called me at seven to help, but I d | `g28-w0-8-1` is / but / beautiful, / very / phone / the / is / it / slow |
| 29 | `d29-w2` A viagem de carro é mais longa que a de trem. | `g29-r0-190-1` The ferry costs $15 and takes two hours. The train costs $35, but it is quieter. | `g29-w0-0-0` The white phone is cheaper ___ the black one. |
| 30 | `d30-c1` We ___ the walls yesterday, and tomorrow we will paint the door. | `g30-r0-79-0` Yesterday Marisa bought the wood. Tomorrow, she is going to build the shelves, and I will  | `g30-w0-0-0` I met the client yesterday, and I ___ send the price tomorrow. |
| 31 | `d31-c2` There ___ twelve chairs in the room. | `g31-r1-196-0` There are two old bridges in Ciro's town, but there is only one doctor. There aren't any t | `g31-w1-2-1` Há três escolas perto do lago. |
| 32 | `d32-c3` There are too much cars here. | `g32-r0-131-0` We have enough lights for the dinner, but there aren't many chairs. Please buy ten more. T | `g32-w0-0-0` How ___ eggs do you need? |
| 33 | `d33-c4` We lock the door at night. | `g33-r0-59-2` Visitors have to turn off their phones. They also have to stay in line. The nurse has to c | `g33-w0-7-0` You ___ to call the clinic before noon. |
| 34 | `d34-w1` Você não precisa esperar por mim. | `g34-r1-87-1` Alma, you don't have to wait for the mail. Dad will do it. But you must not open that box: | `g34-w1-5-0` You ___ have to wear a hat. |
| 35 | `d35-w2` Não deveríamos gastar tanto. | `g35-r1-67-0` Cecília should stay in bed. She can't sleep. She shouldn't work late this week. Should we  | `g35-w1-2-1` lunch / swim / after / shouldn't / they |
| 36 | `d36-c1` If you ___ now, you will catch the train. | `g36-r0-308-0` If the road is open, we will visit the island. If not, we will go on Sunday. My aunt will  | `g36-w0-5-1` you / if / will / the / car, / the / I / clean / garage / wash |
| 37 | `d37-c2` Unless you ___, you will miss the bus. | `g37-r0-114-1` The match is on Tuesday unless it rains. We will invite the parents unless the owner says  | `g37-w0-3-1` now / start / unless / Edu / without / comes / we'll / he |
| 38 | `d38-c3` Before to leave, close the windows. | `g38-r1-45-1` Sueli goes for a run before breakfast. After work, she visits her parents. Before going to | `g38-w1-5-0` ___ seeing the price, we changed the plan. |
| 39 | `d39-c4` I prefer the big room. | `g39-r1-15-1` Edgar says the morning class is better than the evening class because it has fewer student | `g39-w1-9-0` I chose the bus ___ it is more comfortable than the train. |
| 40 | `d40-w1` Moro nesta rua há cinco anos. | `g40-r1-701-2` I've known Ciro since our first job. We've gone for a walk every Sunday for three years. H | `g40-w0-9-1` Eu estudo francês há muito tempo. |
| 41 | `d41-w2` Ele nunca comeu sushi. | `g41-r1-11-0` Have you ever broken a bone? I have. I broke my arm in 2010, and my mother was there. Nuno | `g41-w0-1-0` I've worked at night, but I've ___ slept at work. |
| 42 | `d42-c1` The bus hasn't come ___. | `g42-r1-226-1` Is Miguel still sleeping? Yes, and he hasn't packed his bag yet. I've already locked the w | `g42-w0-6-1` but / written / report / the / sent / yet / photos, / the / haven't / I've / already / I |
| 43 | `d43-c2` The hotel was full. ___, they found us a room. | `g43-r1-102-1` Artur bought a house in the country. Although it had no water, he didn't tell the family.  | `g43-w1-1-1` O livro é longo. No entanto, é fácil de ler. |
| 44 | `d44-c3` I know a girl who speak Japanese. | `g44-r0-286-0` The person who speaks Italian is Mr. Dias. The box that has the badges is on the first flo | `g44-w0-6-1` know / woman / makes / I / furniture / who / a |
| 45 | `d45-c4` You want a view. Ask for the tenth floor. | `g45-r1-101-0` Laura, if price is important, buy the used one. If you can wait, read some reviews. I chos | `g45-w1-1-0` Choose the window seat ___ you like sunlight. |
| 46 | `d46-w1` Mudança de endereço. Por favor, atualize o cadastro. | `g46-r1-9-2` Subject: Water problem. Good morning. There is no water on the third floor. Please use the | `g46-w1-0-1` O contrato está pronto. Por favor, leia hoje. |
| 47 | `d47-w2` Precisamos do pedido antes de 10 de maio. | `g47-r1-77-1` Dear Wagner, thank you for the first quote. Could you include the installation? We also ne | `g47-w1-7-1` could / before / the / 2 / final / you / price / send / July |
| 48 | `d48-c1` Just to ___, is the meeting on Tuesday? | `g48-r1-148-1` Hi, Milton. Just to confirm our call: we'll take the small van. You'll bring the ladder, a | `g48-w1-2-1` Só para confirmar, nós só vamos trabalhar de manhã? |
| 49 | `d49-c2` Check the oil before ___ the engine. | `g49-r1-657-2` Alba, make sure you have your passport before you go to the mountains. Check that the car  | `g49-w1-5-1` Antes de cozinhar, certifique-se de que o sal está certo. |
| 50 | `d50-c3` The phone number is require. | `g50-r1-112-1` Dalva's form came back because the zip code was missing. She thought it was optional, but  | `g50-w0-2-1` but / the / the / required, / is / last / optional / number / name / is / phone |
| 51 | `d51-c4` I received a green shirt. | `g51-r1-145-1` We expected sunny days at the beach hotel, but it rained all week. Hugo was happy anyway.  | `g51-w0-0-1` a / refund, / but / a / I / discount / got / expected / I |
| 52 | `d52-w1` As chaves foram encontradas no jardim. | `g52-r0-1001-0` The lighthouse was built in 1890. Many years later, it was repaired by the city. The origi | `g52-w0-3-0` The piano ___ moved yesterday. |
| 53 | `d53-w2` Vocês podem tirar fotos, mas não podem usar flash. | `g53-r1-12-0` Can Leandro sleep here? Yes, but only this month. He can't bring the dog, because my son i | `g53-w0-6-0` ___ students can borrow these books. |
| 54 | `d54-c1` Fix the chair without ___ the color. | `g54-r1-76-0` Write a short text about a family dinner without using people's names. Keep the sentences  | `g54-w1-4-1` keep / warm / the / baby |
| 55 | `d55-c2` The first part is ___. We finished it yesterday. | `g55-r1-41-3` Hi, Otto. I've finished the menu, but I'm still waiting for the doctor's letter. My comput | `g55-w1-3-1` Terminei a prova. Agora estou esperando os resultados. |
| 56 | `d56-c3` She might to be sick. | `g56-r1-242-0` Ivan isn't answering his phone. He might be on a plane, or he could be at the gym. His bro | `g56-w0-7-1` Pode ser o último ônibus. |
| 57 | `d57-c4` Is the page broken? | `g57-r1-444-0` Fábio, I need some facts about the coffee machine. What do you see when you press the butt | `g57-w0-7-1` O que acontece quando você dirige na subida? |
| 58 | `d58-w1` Reinicie o roteador. Se isso falhar, ligue para nós. | `g58-r0-13-2` To remove the lid, use warm water. If that fails, add a drop of oil. Never kick it. | `g58-w0-1-1` Pergunte ao motorista. Se isso falhar, olhe o mapa. |
| 59 | `d59-w2` O próximo passo é escolher a data. | `g59-r0-684-3` Next steps: Dalva will order the flowers by Tuesday. After that, the band will check the b | `g59-w0-29-1` Nosso advogado vai consertar o portão até a semana que vem. |
| 60 | `d60-c1` Close the app and open it again. If it's ___ slow, restart the phone. | `g60-r0-183-2` First, clean the filter. If the heater is still cold, read page 6. If nothing helps, talk  | `g60-w1-2-1` Gire a chave. Se ainda estiver trancado, ligue para mim. |
| 61 | `d61-c2` “Would you mind waiting?” “___” (A pessoa aceita esperar.) | `g61-r1-43-2` Dear Laura, thank you for inviting us to dinner. Unfortunately, our daughter is sick. Woul | `g61-w0-4-0` Would you ___ turning down the TV? |
| 62 | `d62-c3` Could you tell me when does the class end? | `g62-r1-87-0` Edson asked me how people get to the roof. I didn't know, so I asked the doorman if the do | `g62-w1-1-0` Could you let me ___ when you finish? |
| 63 | `d63-c4` Bia called Ana because she was late. | `g63-r1-251-0` The bike shop opened a month ago. It has only three workers, and it closes at four. The ow | `g63-w0-7-1` Gosto destes pratos. Eles são de madeira. |
| 64 | `d64-w1` A casa parece vazia. | `g64-r0-15-1` The pile of plates suggests that the party ended late. Alba seems surprised, but we aren't | `g64-w1-10-1` boss / the / sick / today / seems |
| 65 | `d65-c3` You can borrow books for free at the ___. | `g65-r0-102-1` Everyone thinks Domingos is a pilot. Actually, he is still a student. He currently shares  | `g65-w2-1-1` the / sleep / phone / she / rang / when / pretended / to |
| 66 | `d66-c1` I want to find ___ who sent this letter. | `g66-r1-80-0` We looked for the car keys for two days. Everyone gave up except the cook. In the end, we  | `g66-w1-3-1` the / last / team / gave / plan / month / up / the |
| 67 | `d67-c2` We ___ the chairs before the guests arrived. | `g67-r0-210-2` Set up the tent near the river. Then turn on the camera. Don't forget to turn off your pho | `g67-w0-0-0` Turn ___ the oven and wait ten minutes. |
| 68 | `d68-c3` If I would be rich, I would buy an island. | `g68-r0-313-2` If Baltasar had less work, he would live on a farm. In real life, he works at a bank. His  | `g68-w0-2-0` If I had a boat, I ___ travel every month. |
| 69 | `d69-c4` I prefer tea to coffee. | `g69-r0-32-0` Wanda would rather cook at home than eat out every day, even if there are more dishes to w | `g69-w0-6-1` Prefiro ouvir a falar. |
| 70 | `d70-w1` O anúncio diz que o creme funciona, mas não mostra provas. | `g70-r1-49-0` Selma read that short naps are dangerous. The article claims that doctors agree, but it gi | `g70-w1-2-1` O vídeo mostra que ela disse a verdade. |
| 71 | `d71-w2` De acordo com o estudo, poucos alunos leem à noite. | `g71-r0-21-1` According to the study, small shops are closing. The main reason is high rent. It also say | `g71-w0-7-1` my / walk / to / should / according / I / more / doctor, |
| 72 | `d72-c1` ___ hotels have a pool. | `g72-r1-104-0` The first quote is $300 and includes the cleaning. The second is $240 but takes ten more d | `g72-w1-10-0` My son likes tea, ___ my wife likes strong coffee. |
| 73 | `d73-c2` I support the plan ___ it helps small shops. | `g73-r0-23-1` Zélia thinks the town should open the library at night because many people work all day. F | `g73-w0-0-0` I think we should accept ___ the offer is fair. |
| 74 | `d74-c3` I'm agree that it's risky, but we need to try. | `g74-r1-4-3` You're right that the van is old. It's true that the seats are hard, too. But we can chang | `g74-w0-0-1` Concordo que é difícil, mas precisamos tentar. |
| 75 | `d75-c4` Hey, tell me your address. | `g75-r0-31-1` Dear Mr. Haddad, thank you for the documents. Unfortunately, we can't open the last file.  | `g75-w0-11-0` Dear customer, could you ___ choose a time by the 15th? |
| 76 | `d76-w1` Todos os ônibus param aqui, exceto o 40. | `g76-r0-47-0` The science center is open every day except public holidays. Entry is free unless there is | `g76-w0-12-0` Everyone passed the test ___ your brother. |
| 77 | `d77-c1` Did she ___ the letter? | `g77-r1-160-1` Where did you park the car? I looked for you for half an hour, but my phone was dead. Káti | `g77-w1-0-1` Você viu o castelo quando estava em Portugal? |
| 78 | `d78-c1` The room costs $80 ___ night. | `g78-r1-1075-3` Félix wants to send some books to Montreal. The normal price is $9 per kilo, but there is  | `g78-w0-0-0` The room costs ninety dollars ___ night. |
| 79 | `d79-c2` ___ members can vote; visitors can only watch. | `g79-r0-252-2` Not all musicians can join the contest. Only those who live in the city are accepted. Frie | `g79-w0-4-0` ___ all Brazilians like coffee. |
| 80 | `d80-c3` After I have finished dinner yesterday, I called you. | `g80-r1-836-0` Celeste moved to Denver in 2014. Two years before that, she had finished school. A year af | `g80-w0-3-1` Eu fiz café antes que eles acordassem. |
| 81 | `d81-c4` Select the delete icon. | `g81-r1-19-2` Domingos, to call your grandson, touch the picture of a phone first. Then choose his photo | `g81-w1-0-1` Primeiro corte o pão e depois ponha o queijo. |
| 82 | `d82-w1` Mostre uma mensagem quando a senha estiver errada. | `g82-r1-335-0` Write a sign for new members. It must have at least two pictures and must not use difficul | `g82-w0-1-1` Mostre uma linha vermelha quando a data estiver errada. |
| 83 | `d83-w2` Ela mandou uma foto em vez de um vídeo. | `g83-r1-55-2` I can't show you the house on Monday, Clara. Would Sunday after lunch work for you instead | `g83-w1-8-0` Would Monday morning ___ for the client? |
| 84 | `d84-c1` You can return the shoes ___ ten days. After that, it is too late. | `g84-r0-60-1` You can return clothes and shoes within ten days, except for swimwear. Bring your order nu | `g84-w0-2-0` You have to return the car ___ an hour. |
| 85 | `d85-c2` Which question does not assume the cause? ___ | `g85-r0-79-2` We received your message about the late package, but we need one more detail. Which addres | `g85-w1-0-0` ___ you tell me the exact date? |
| 86 | `d86-c3` I recommend you to take the morning class. | `g86-r0-102-2` We compared two places for the reunion. The first one is cheap, but there's no kitchen. Th | `g86-w0-1-1` Recomendo o segundo curso porque é mais curto e mais prático. |
| 87 | `d87-c4` Someone should buy them soon. | `g87-r0-2693-3` Caio, please take two paintings to the repair shop before lunch. Mr. Nakamura will be ther | `g87-w0-20-1` the / Paz / Joel, / send / Mrs. / bill / noon / by / to / please |
| 88 | `d88-w1` A data está confirmada. Vou mandar o mapa amanhã. | `g88-r1-584-1` Hello, Artur. To answer your questions: yes, you can pay in two parts. No, pets can't stay | `g88-w0-34-1` Reserva confirmada. Vou mandar o recibo até sexta. |
| 89 | `d89-w2` Só descobri o erro depois de mandar a carta. | `g89-r0-280-3` Before opening the shop, please read this note. The press has been here since last winter, | `g89-w0-4-0` Read the whole page ___ answering. |
