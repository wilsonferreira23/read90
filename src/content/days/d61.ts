import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 61,
    h: ['Quem lê vai se sentir mandado ou convidado a ajudar?', 'Comece com a fórmula que pergunta se a pessoa se incomoda. O verbo depois dela termina em -ing.'],
    ex: 'Would you mind…? pergunta se a pessoa se incomoda, por isso “No, not at all” quer dizer que ela aceita. Depois de mind, use -ing.',
    a: {
      c: 'duas respostas ao cliente', p: "A customer wrote: “My sofa arrived with a scratch.” Two employees answered.\n\nAnswer A: “You have to send photos. We can't do anything without them. The scratch probably happened in your house.”\n\nAnswer B: “I'm sorry to hear that. Would you mind sending us two photos of the scratch? They help us find out where it happened. If it was our fault, we'll repair it at no cost to you.”\n\nBoth ask for the same thing. However, the customer who got answer A wrote a one-star review, and the one who got answer B sent the photos in five minutes.",
      q: [
        { q: 'O que as duas respostas pedem?', o: ['Fotos do arranhão', 'Uma avaliação', 'O sofá de volta'], e: '“You have to send photos.' },
        { q: 'Que trecho da resposta A soa como acusação? Explique.', i: 1, f: ['O trecho que diz que o arranhão provavelmente aconteceu na casa do cliente'], x: 'O que diz que o arranhão deve ter acontecido na casa dele. Culpa o cliente sem verificar.', e: 'The scratch probably happened in your house.”' },
        { q: 'Que motivo e que promessa aparecem na resposta B?', f: ['As fotos ajudam a descobrir onde aconteceu', 'Se a culpa for da loja, o conserto será gratuito'], x: 'As fotos ajudam a saber onde foi, e o conserto sai de graça se a culpa for da loja.', e: "If it was our fault, we'll repair it at no cost to you.”" },
      ],
    },
    b: {
      c: 'responder a um convite', p: "Dear Isadora,\n\nThank you so much for inviting us to your book launch. We'd love to come, but our daughter has a school play that same evening, and we promised to sit in the first row. Would you mind keeping a signed copy for us? I'd be happy to pick it up the week after.\n\nMy brother Caetano is a big fan of your work and lives near the bookstore. Would it be all right if he went in our place? If the list is already full, please don't worry. He'll understand.\n\nCongratulations again. We're very proud of you.\n\nWarmly,\nPalmira",
      q: [
        { q: 'Palmira vai ao lançamento?', o: ['Não', 'Sim', 'Ela ainda não sabe'], e: "We'd love to come, but our daughter has a school play that same evening, and we promised to sit in the first row." },
        { q: 'Que dois pedidos ela faz a Isadora?', f: ['Guardar um exemplar autografado', 'Deixar o irmão ir no lugar deles'], x: 'Que guarde um livro autografado e que o irmão possa ir no lugar da família.', e: 'Would it be all right if he went in our place?' },
      ],
    },
    cl: [
      ['gap', 'Would you mind ___ the window?', 'closing', 'close', 'to close'],
      ['gap', '“Would you mind waiting?” “___” (A pessoa aceita esperar.)', 'No, not at all.', 'Yes, I would.', 'Yes, I mind.'],
      ['fix', 'Would you mind to speak more slowly?', 'Would you mind speaking more slowly?'],
      ['turn', 'Deixe o pedido mais gentil, com would you mind.', 'Move your car.', 'Would you mind moving your car?', 'Would you mind moving your car, please?'],
    ],
    tl: [['Você se importaria de trocar de lugar comigo?', 'Would you mind changing seats with me?', 'Would you mind switching seats with me?', 'Would you mind trading seats with me?', 'Would you mind changing places with me?'], ['Você se importaria de falar mais baixo?', 'Would you mind speaking more quietly?', 'Would you mind lowering your voice?', 'Would you mind talking more quietly?']],
    w: { c: 'reescrever com cortesia', i: 'Um colega escreveu a uma cliente: “You sent the wrong form. Fill out the blue one and send it today or you lose your place.” Reescreva a mensagem com cortesia, sem mudar os fatos nem o prazo, e acrescente uma oferta de ajuda.', f: ['Dizer que o formulário enviado não era o certo', 'Pedir o formulário azul', 'Manter o prazo de hoje e a consequência', 'Oferecer ajuda'], x: ["Dear Ms. Ferraz,\n\nThank you for sending your documents so quickly. We've received them, and almost everything is in order. There is just one small problem: the form in your email is the green one, which is for students who already have a place. For new students, we need the blue form. I know that the two look very similar, and many people make the same mistake.\n\nWould you mind filling out the blue form and sending it to us today? I've added it to this email. I'm sorry for the short notice, but the system closes at midnight, and after that we have to offer your place to the next person on the list. We'd really like to have you in the class!\n\nThe form takes about five minutes. If you have any questions, please call me. I'll be at my desk until seven, and I'd be happy to complete it with you over the phone.\n\nKind regards,\nMoacir"] },
    t: [
      { c: 'convite', i: 'Recuse com gentileza o convite para um almoço no domingo, dê um motivo e proponha outro dia.', f: ['Recusar com gentileza', 'Dar um motivo', 'Propor outro dia'], x: ["Thank you for the invitation! Unfortunately, I can't come on Sunday because I'm working. Would you like to have lunch next Saturday instead?"] },
      { c: 'técnico · tom', i: 'Reescreva com gentileza para um colega: “Fix the numbers on page 3 now.” Mantenha a página e a urgência.', f: ['Pedir a correção dos números da página 3', 'Manter a urgência', 'Tom gentil'], x: ["Would you mind correcting the numbers on page 3 as soon as you can? It's urgent."] },
    ],
  },
  {
    d: 62,
    h: ['A pergunta está dentro de outra pergunta. Qual é a parte educada e qual é a informação?', 'Depois da abertura educada, a parte de dentro volta à ordem da afirmação: primeiro a pessoa ou coisa, depois o verbo.'],
    ex: 'Na pergunta indireta, a parte de dentro usa a ordem afirmativa, sem do ou did: Could you tell me when the store opens?',
    a: {
      c: 'mensagem de um gestor', p: "Hi, Norma,\n\nI was looking at the shared kitchen this morning, and I noticed that there are eleven dirty cups in the sink. The cleaning team comes only on Mondays and Thursdays, and today is Tuesday. We have visitors from the bank at three.\n\nCould you let me know who was in charge of the kitchen this week? I couldn't find the list on the door. I also wonder whether we need a new list at all, since people don't seem to read it.\n\nBy the way, your report was excellent. I'd love to know how you made those maps. Maybe you could show the team one day.\n\nThanks,\nFrancisco",
      q: [
        { q: 'Que ação Francisco espera que aconteça antes das três, sem dizer isso diretamente?', i: 1, f: ['Que alguém lave as xícaras ou limpe a cozinha antes da chegada dos visitantes'], x: 'Que a cozinha seja limpa antes de os visitantes do banco chegarem.', e: 'We have visitors from the bank at three.' },
        { q: 'Que pergunta indireta ele faz a Norma?', o: ['Quem era responsável pela cozinha', 'Quando a limpeza vem', 'Onde fica o banco'], e: 'Could you let me know who was in charge of the kitchen this week?' },
        { q: 'O que ele achou do relatório e o que sugere a partir disso?', f: ['Achou excelente', 'Sugere que ela mostre à equipe como fez os mapas'], x: 'Achou excelente e sugere que ela ensine à equipe como fez os mapas.', e: 'Maybe you could show the team one day.' },
      ],
    },
    b: {
      c: 'pedido de um vizinho', p: "Hello! I'm Osmar, from apartment 71, right under yours. I hope you're enjoying the building.\n\nI don't know if you've noticed, but the walls here are very thin. I work nights at the hospital, so I sleep from eight in the morning until two. I was wondering if you could tell me when you usually practice the drums. You play very well! It's just that yesterday it was nine o'clock, and I had only slept for forty minutes.\n\nCould you also tell me where you bought your blue door mat? My wife loves it.\n\nThanks for understanding, and welcome!",
      q: [
        { q: 'Em que horário Osmar dorme?', o: ['Das oito da manhã às duas', 'Das nove às duas', 'Das duas às oito da manhã'], e: 'I work nights at the hospital, so I sleep from eight in the morning until two.' },
        { q: 'O que ele realmente quer quando pergunta sobre a bateria?', i: 1, f: ['Que o vizinho não toque enquanto ele dorme, de manhã'], x: 'Quer que o vizinho evite tocar bateria de manhã, quando ele está dormindo.', e: "It's just that yesterday it was nine o'clock, and I had only slept for forty minutes." },
      ],
    },
    cl: [
      ['gap', 'Could you tell me where ___?', 'the station is', 'is the station', 'does the station'],
      ['gap', 'Do you know what time ___?', 'it starts', 'does it start', 'starts it'],
      ['fix', 'Could you tell me when does the class end?', 'Could you tell me when the class ends?'],
      ['turn', 'Transforme em pergunta indireta, com could you tell me.', 'Where is the exit?', 'Could you tell me where the exit is?', 'Could you please tell me where the exit is?'],
    ],
    tl: [['Você poderia me dizer onde ela mora?', 'Could you tell me where she lives?'], ['Você poderia me avisar se o preço mudou?', 'Could you let me know if the price changed?', 'Could you let me know if the price has changed?', 'Could you let me know whether the price changed?']],
    w: { c: 'responder à ação implícita', i: 'Sua chefe escreveu: “I have to present your numbers at four, and I still can’t find them in the folder.” Responda à ação que está por trás da mensagem, dê um prazo e faça uma pergunta indireta.', f: ['Perceber que ela precisa dos números antes das quatro e agir', 'Dizer quando ou onde os números estarão', 'Fazer uma pergunta indireta'], x: ["Hi, Graça,\n\nI'm sorry about that. The numbers are finished, but I saved them in my own folder by mistake, so you couldn't see them. I'm copying them to the shared folder right now, and they'll be there in five minutes. The file is called “Sales by city.” I'll also print one copy and leave it on your desk before two, in case you have problems with the computer in the meeting room.\n\nPlease look at the last table before you present it. The number for Manaus is lower than last month, but that isn't a mistake. The store there was closed for two weeks because of the flood. I've written a short note under the table to explain it.\n\nCould you tell me how many people will be at the meeting? If there are more than ten, I can make extra copies. I'd also like to know if you want me to join you, just in case someone asks about the details. I'm free from three thirty.\n\nBest,\nWalter"] },
    t: [
      { c: 'vizinho', i: 'Pergunte de forma indireta a uma vizinha quando ela vai viajar e se você pode usar a vaga dela na garagem.', f: ['Perguntar quando ela vai viajar, de forma indireta', 'Perguntar se pode usar a vaga'], x: ['Could you let me know when you are going to travel? I was wondering if I could use your parking space.'] },
      { c: 'técnico · atendimento', i: 'Pergunte a um cliente, de forma indireta, qual versão do programa ele usa e se o erro ainda aparece.', f: ['Perguntar a versão, de forma indireta', 'Perguntar se o erro ainda aparece'], x: ['Could you tell me which version of the program you are using and whether the error still appears?'] },
    ],
  },
  {
    d: 63,
    h: ['Se outra pessoa ler, ela vai saber de quem ou do que você fala?', 'Conte: é uma coisa ou são várias? Se dois nomes cabem no mesmo pronome, repita o nome.'],
    ex: 'It retoma uma coisa e they retoma várias coisas ou pessoas. Se houver dois candidatos possíveis, repita o nome para evitar dúvida.',
    a: {
      c: 'técnico · artigo sobre ferramentas', p: "Cordless drills have changed small repairs at home. They're lighter than the old models, and they don't need an outlet. The battery, however, is still the weak point. It costs almost half the price of the drill, and it loses strength after about three years. Some companies now sell drills without batteries. They say this is better for customers who already own one from the same brand. Critics disagree: they point out that each company uses its own shape, so a battery from one brand never fits another. A group of European companies has promised a common battery by the end of the decade. If it arrives, it will save people a lot of money.",
      q: [
        { q: 'Em “It costs almost half the price of the drill”, a que se refere “it”?', o: ['À bateria', 'À furadeira', 'À tomada'], e: 'It costs almost half the price of the drill, and it loses strength after about three years.' },
        { q: 'Quem diz que vender furadeiras sem bateria é melhor para alguns clientes, e quem discorda?', f: ['As empresas dizem que é melhor', 'Os críticos discordam'], x: 'Quem diz isso são as empresas que vendem assim. Os críticos discordam.', e: 'They say this is better for customers who already own one from the same brand.' },
        { q: 'Na última frase, o que precisa chegar para as pessoas economizarem?', i: 1, f: ['A bateria comum, compatível com várias marcas'], x: 'A bateria comum que as empresas europeias prometeram.', e: 'If it arrives, it will save people a lot of money.' },
      ],
    },
    b: {
      c: 'resumo de notícia', p: "Two dolphins swam into the harbor of Itaporã on Tuesday and stayed there for five days. Hundreds of people came to see them, and some threw food into the water. Biologists asked them to stop. “It makes the animals sick, and they lose the habit of hunting,” said Dr. Lúcia Arantes. On Sunday, three fishing boats made noise behind the dolphins and guided them slowly back to the open sea. It took four hours. The mayor thanked the fishermen and promised them free fuel for a month. They laughed and said that they had enjoyed the morning more than the prize.",
      q: [
        { q: 'A quem os biólogos pediram que parasse?', o: ['Às pessoas que jogavam comida', 'Aos golfinhos', 'Aos pescadores'], e: 'Biologists asked them to stop.' },
        { q: 'Quem riu no fim e do que essas pessoas gostaram mais?', f: ['Os pescadores', 'Gostaram mais da manhã que do prêmio'], x: 'Foram os pescadores, que gostaram mais da manhã do que do combustível grátis.', e: 'They laughed and said that they had enjoyed the morning more than the prize.' },
      ],
    },
    cl: [
      ['gap', 'I bought two lamps, but ___ don’t work.', 'they', 'it', 'he'],
      ['gap', 'The report is long. ___ has ninety pages.', 'It', 'They', 'She'],
      ['fix', 'The scissors are on the table. It is new.', "The scissors are on the table. They're new.", 'The scissors are on the table. They are new.'],
      ['turn', 'Elimine a dúvida: quem chegou atrasada foi a Bia. Repita o nome no lugar de she.', 'Bia called Ana because she was late.', 'Bia called Ana because Bia was late.', 'Because Bia was late, she called Ana.'],
    ],
    tl: [['Comprei três cadeiras. Elas são de madeira.', "I bought three chairs. They're made of wood.", "I bought three chairs. They're wooden."], ['O filme é ótimo, mas ele é muito longo.', "The movie is great, but it's very long.", "The movie is great, but it's too long."]],
    w: { c: 'eliminar ambiguidade', i: 'Este recado está confuso: “Lia told Sara that she lost her keys. They were in the bag, but it fell in the river. She is angry.” Reescreva a história de modo que não haja dúvida sobre quem perdeu, o que caiu e quem está com raiva. Você decide os fatos que o recado deixa em aberto e acrescenta o que aconteceu depois.', f: ['Deixar claro quem perdeu as chaves', 'Deixar claro o que caiu no rio', 'Deixar claro quem está com raiva', 'Contar o que aconteceu depois'], x: ["Lia had borrowed Sara's house keys for the weekend because she was taking care of Sara's plants. On Saturday afternoon, Lia went for a boat ride with her cousins. She put the keys in a small green bag and left the bag on the seat next to her. When the boat turned, the bag fell into the river and disappeared. The keys were still inside it.\n\nLia felt terrible. She called Sara that night and told her everything. Sara was angry, not because of the keys themselves, but because Lia had taken them on a boat. She had asked Lia to leave them at home. They argued for a few minutes, and then Sara remembered that her mother had another set of keys.\n\nThe next morning, Lia went to the mother's house and picked up the second set. She also paid for a new lock, since the green bag had Sara's address in it. Sara isn't angry anymore, but now her brother waters the plants."] },
    t: [
      { c: 'notícia', i: 'Resuma sem ambiguidade: uma onça entrou em uma escola no sábado. Os alunos não estavam lá. Os bombeiros levaram o animal para a floresta.', f: ['Uma onça entrou em uma escola no sábado', 'Os alunos não estavam lá', 'Os bombeiros levaram o animal para a floresta'], x: ['A jaguar entered a school on Saturday, when no students were there. Firefighters took the animal back to the forest.'] },
      { c: 'técnico · recado', i: 'Escreva a um colega: os dois arquivos estão na pasta azul. Um deles, o contrato, está com a data errada.', f: ['Os dois arquivos estão na pasta azul', 'O contrato está com a data errada'], x: ['Both files are in the blue folder. One of them, the contract, has the wrong date.'] },
    ],
  },
  {
    d: 64,
    h: ['O que você viu e o que você conclui a partir disso?', 'Escreva primeiro a pista. Depois use um verbo que mostra conclusão, e não certeza, e só então a hipótese.'],
    ex: 'Suggests liga uma pista a uma conclusão possível. Seems mostra uma impressão. Nos dois casos, deixe a pista visível para o leitor julgar.',
    a: {
      c: 'discussão em fórum', p: "Mona: I found this photo in my grandmother's drawer. Where and when was it taken? There's nothing written on the back.\n\nHilário: The car behind them was made only from 1958 to 1961, so the photo can't be older than that.\n\nQuitéria: Everyone is wearing coats, but the trees are full of leaves. That suggests the south of Brazil, maybe in early fall.\n\nHilário: Good point. The sign on the shop seems to be in German, which also suggests the south.\n\nMona: My grandmother never told us that she had lived there! But look at her hand. She isn't wearing a ring, and she got married in 1960.\n\nQuitéria: Then we have a small window of time.",
      q: [
        { q: 'Que pista mostra que a foto não é anterior a 1958?', o: ['O carro', 'A placa da loja', 'Os casacos'], e: "The car behind them was made only from 1958 to 1961, so the photo can't be older than that." },
        { q: 'Que duas pistas apontam para o sul do Brasil?', f: ['Os casacos com as árvores cheias de folhas', 'A placa que parece estar em alemão'], x: 'As pessoas usam casaco com as árvores ainda cheias, e a placa parece estar em alemão.', e: 'The sign on the shop seems to be in German, which also suggests the south.' },
        { q: 'Entre que anos a foto deve ter sido tirada? Explique com as duas pistas.', i: 1, f: ['Entre 1958 e 1960', 'O carro só existe a partir de 1958', 'Sem aliança, ela ainda não tinha se casado, o que ocorreu em 1960'], x: 'Entre 1958 e 1960, porque o carro é de 1958 em diante e ela, sem aliança, ainda não havia se casado.', e: "She isn't wearing a ring, and she got married in 1960." },
      ],
    },
    b: {
      c: 'motivo de um cancelamento', p: "Our chess club got this message on Friday: “Tomorrow's trip to the regional final won't happen. Sorry for the late notice. We'll explain on Monday.” Nobody answered the phone, so we started looking for clues. The bus company told us that no bus had been reserved. The website of the regional final still showed our club's name. And our coach, who always posts pictures of his breakfast, had posted nothing since Wednesday. The missing bus suggests a money or planning problem. However, the coach's silence seems more serious. He might be sick. We don't know, and it would be unfair to blame him before Monday.",
      q: [
        { q: 'O clube foi desclassificado? Que pista responde?', i: 1, f: ['Parece que não, porque o nome do clube ainda aparecia no site'], x: 'Tudo indica que não, já que o nome do clube continuava no site da final.', e: "The website of the regional final still showed our club's name." },
        { q: 'O que o texto diz com certeza sobre o treinador?', o: ['Ele não postou nada desde quarta', 'Ele está doente', 'Ele gastou o dinheiro'], e: 'And our coach, who always posts pictures of his breakfast, had posted nothing since Wednesday.' },
      ],
    },
    cl: [
      ['gap', 'The wet street ___ that it rained last night.', 'suggests', 'suggest', 'suggesting'],
      ['gap', 'She ___ tired. She has yawned three times.', 'seems', 'seem', 'is seeming'],
      ['fix', 'The empty plates suggests that they liked the food.', 'The empty plates suggest that they liked the food.'],
      ['turn', 'Troque a certeza por uma impressão, com seems.', 'The owner is angry.', 'The owner seems angry.', 'The owner seems to be angry.'],
    ],
    tl: [['A casa parece vazia.', 'The house seems empty.', 'The house seems to be empty.'], ['As janelas quebradas sugerem que ninguém mora lá.', 'The broken windows suggest that nobody lives there.', 'The broken windows suggest nobody lives there.', 'The broken windows suggest that no one lives there.']],
    w: { c: 'conclusão com pista', i: 'Você chegou a uma casa alugada para as férias e acha que alguém esteve lá naquela manhã. Escreva ao dono: descreva três pistas, diga o que cada uma sugere, deixe claro o que você não sabe e peça uma ação.', f: ['Descrever três pistas', 'Dizer o que as pistas sugerem', 'Deixar claro o que não sabe', 'Pedir uma ação'], x: ["Dear Mr. Falcão,\n\nWe arrived at the beach house at two this afternoon. The house is lovely, but a few things seem strange, and I'd like to ask you about them.\n\nFirst, the coffee pot on the stove was still warm. That suggests that somebody used it only an hour or two before we got here. Second, there were wet footprints near the shower, and they were small, so they might be a child's. Finally, one of the beds wasn't made, although your message said that the cleaning was finished yesterday.\n\nNothing is broken, and the door was locked, so it doesn't seem to be a robbery. Maybe the last guests left later than you expected, or maybe your family stopped by this morning. I really don't know, and I don't want to blame anyone. However, I'd feel better if I knew who has a key.\n\nCould you please check with the cleaning team and let me know tonight? We're traveling with two small children, so this is important to us.\n\nThank you,\nIracema"] },
    t: [
      { c: 'cancelamento', i: 'O cinema da sua rua está fechado há dez dias, e há um cartaz de “aluga-se” na porta. Diga o que isso sugere, sem afirmar com certeza.', f: ['Fechado há dez dias', 'Há um cartaz de aluga-se', 'Conclusão como hipótese'], x: ["The movie theater has been closed for ten days, and there's a “For rent” sign on the door. That suggests that it won't open again."] },
      { c: 'técnico · pista', i: 'Escreva à equipe: todas as reclamações vieram de celulares antigos. Diga o que isso sugere e o que falta verificar.', f: ['Todas as reclamações vieram de celulares antigos', 'Conclusão como hipótese', 'Dizer o que falta verificar'], x: ['All the complaints came from old phones. That suggests that the problem is related to the age of the phone, but we still need to test a new one.'] },
    ],
  },
  {
    d: 65,
    h: ['A palavra parece com uma do português. O sentido na frase é mesmo esse?', 'Procure a pista ao redor: a frase corrige algo, conta um desfecho, fala de fingir ou fala de um lugar com livros?'],
    ex: 'Actually é na verdade e eventually é por fim, depois de um tempo. Pretend é fingir e library é biblioteca. Para atualmente, use currently. Para pretender, intend.',
    a: {
      c: 'nota com actually e eventually', p: "People think that I grew up surrounded by books. Actually, there were only two in our house: a Bible and a book about chickens. When I was nine, I used to pretend that I was sick so that I could stay home from school. My mother actually knew the truth, but she never said anything. Instead, she took me to the public library every time I was “sick.” I found it boring at first. Eventually, after five or six visits, I opened a book about pirates and forgot to go home.\n\nI currently work in that same library. I don't intend to leave soon. And when a child tells me, “I can't go to school today; I have a terrible headache,” I pretend to believe it, and I show them the pirates.",
      q: [
        { q: 'Quando criança, o que a autora fazia para faltar à escola?', o: ['Fingia que estava doente', 'Pretendia ficar doente', 'Ficava doente de verdade'], e: 'When I was nine, I used to pretend that I was sick so that I could stay home from school.' },
        { q: 'A autora gostou da biblioteca logo na primeira visita? O que “eventually” acrescenta?', f: ['Não, no começo achou chata', 'Com o tempo, depois de cinco ou seis visitas, abriu um livro'], x: 'Não. No início achou chato, e só depois de cinco ou seis visitas ela se interessou.', e: 'Eventually, after five or six visits, I opened a book about pirates and forgot to go home.' },
        { q: 'Onde ela trabalha hoje e quais são os planos dela?', f: ['Trabalha na mesma biblioteca', 'Não pretende sair tão cedo'], x: 'Atualmente trabalha na mesma biblioteca e não pretende sair tão cedo.', e: "I don't intend to leave soon." },
        { q: 'Por que ela finge acreditar nas crianças?', i: 1, f: ['Ela fez o mesmo e quer que elas descubram os livros, como a mãe fez com ela'], x: 'Porque ela viveu isso, e a mãe a levou aos livros da mesma maneira.', e: "I pretend to believe it, and I show them the pirates." },
      ],
    },
    b: {
      c: 'técnico · mensagem mal traduzida', p: "Hi, Benício. I think your last email has a small language problem, and the client got worried. You wrote: “Actually, we have three servers, and we pretend to buy one more.” In English, that means something like, “To tell you the truth, we have three servers, and we're faking a purchase.” I'm sure you meant “We currently have three servers, and we intend to buy one more.”\n\nDon't feel bad. I once told a client that we would eventually need help, and he thought that we would certainly need it one day. I actually meant “occasionally”! I called the client this morning and explained, and we both laughed. Could you send a corrected version by noon?",
      q: [
        { q: 'O que o cliente entendeu com “we pretend to buy one more”?', o: ['Que eles fingiam uma compra', 'Que eles planejavam uma compra', 'Que eles cancelaram uma compra'], e: "In English, that means something like, “To tell you the truth, we have three servers, and we're faking a purchase.”" },
        { q: 'Que palavras Benício deveria ter usado no lugar de “actually” e “pretend”? O que elas querem dizer?', f: ['Currently, atualmente', 'Intend, pretender'], x: 'Currently, que é atualmente, e intend, que é pretender.', e: 'I\'m sure you meant “We currently have three servers, and we intend to buy one more.”' },
      ],
    },
    cl: [
      ['gap', 'I looked for my ring for days, and I ___ found it in the car.', 'eventually', 'currently', 'actual'],
      ['gap', 'Everyone thinks he is Italian. ___, he is from Chile.', 'Actually', 'Currently', 'Eventually'],
      ['gap', 'You can borrow books for free at the ___.', 'library', 'bookstore', 'librarian'],
      ['fix', 'I pretend to travel to Peru next year. I have already bought the ticket.', 'I intend to travel to Peru next year. I have already bought the ticket.', "I plan to travel to Peru next year. I've already bought the ticket.", "I'm going to travel to Peru next year. I've already bought the ticket."],
    ],
    tl: [['Na verdade, eu nunca li esse livro.', "Actually, I've never read that book.", 'Actually, I never read that book.', "I've actually never read that book."], ['As crianças fingiram que estavam dormindo.', 'The children pretended to be asleep.', 'The kids pretended to be asleep.', 'The kids pretended they were sleeping.', 'The children pretended that they were sleeping.'], ['Depois de muitas tentativas, ele acabou passando na prova.', 'After many attempts, he eventually passed the test.', 'After many tries, he eventually passed the test.', 'After many attempts, he eventually passed the exam.']],
    w: { c: 'parafrasear sem tradução literal', i: 'Explique em inglês, a um brasileiro que está começando, o que querem dizer actually, eventually, pretend e library. Para cada palavra, dê uma frase sua e diga com que palavra ela costuma ser confundida.', f: ['Explicar as quatro palavras', 'Dar uma frase para cada uma', 'Dizer a confusão comum de cada uma'], x: ["Some English words look like Portuguese words, but they mean something else. Here are four that confused me for years.\n\n“Actually” means “in fact.” We use it to correct an idea: “You think I'm a doctor, but actually I'm a nurse.” It doesn't mean “at this moment.” For that, say “currently.”\n\n“Eventually” means “in the end, after some time.” For example: “The bus was very late, but it eventually came.” It doesn't mean “from time to time.” The word for that is “occasionally.”\n\n“Pretend” means “act as if something were true.” My son pretends to be a dog when he doesn't want to answer me. If you have a plan, use “intend” instead: “I intend to study tonight.”\n\nFinally, a “library” is a place where you can borrow books for free. If you want to buy them, you need a “bookstore.” I once spent ten minutes trying to pay for a novel at the library. The librarian was very patient, and she eventually understood my mistake!"] },
    t: [
      { c: 'planos e fingimento', i: 'Conte a um amigo: você pretende fazer uma festa surpresa para a Rita e, até sábado, todos precisam fingir que esqueceram o aniversário dela.', f: ['Pretende fazer uma festa surpresa', 'Todos precisam fingir que esqueceram o aniversário'], x: ['I intend to throw a surprise party for Rita. Until Saturday, everyone has to pretend that they forgot her birthday.'] },
      { c: 'técnico · correção', i: 'Corrija com educação um colega que disse que o sistema é novo: na verdade, ele tem oito anos. Atualmente, vocês usam a versão 5.', f: ['Na verdade, o sistema tem oito anos', 'Atualmente usam a versão 5'], x: ['Actually, the system is eight years old. We currently use version 5.', "Actually, the system isn't new. It's eight years old, and we're currently using version 5."] },
    ],
  },
  {
    d: 66,
    h: ['A pessoa obteve uma informação ou abandonou uma tentativa?', 'São verbos de duas palavras. Só a primeira muda no passado, e a partícula fica igual.'],
    ex: 'Find out é descobrir uma informação e give up é desistir. No passado, found out e gave up: a partícula não muda.',
    a: {
      c: 'relato com find out e give up', p: "Two years ago, I found out that my grandfather had written songs. I came across a box of papers in his closet, and there were twenty-three songs inside, all without music. I decided to learn the guitar so that I could play them for him on his ninetieth birthday.\n\nIt was a disaster. My fingers hurt, and my dog left the room every time I started. After three months, I almost gave up. Then I ran into an old friend, Tobias, who plays in a wedding band. He looked at the papers and pointed out something that I hadn't noticed: little numbers above the words. They were notes! Grandpa hadn't left out the music after all.\n\nOn his birthday, I played only four songs, and badly. He sang all of them without looking at the paper.",
      q: [
        { q: 'O que o autor descobriu há dois anos?', o: ['Que o avô havia escrito canções', 'Que o avô tocava violão', 'Que o avô faria noventa anos'], e: 'Two years ago, I found out that my grandfather had written songs.' },
        { q: 'Ele desistiu do violão? O que quase o fez parar?', f: ['Não desistiu', 'Dor nos dedos, o cachorro saindo ou o pouco progresso'], x: 'Não, mas chegou perto, porque os dedos doíam e nada saía bem depois de três meses.', e: 'After three months, I almost gave up.' },
        { q: 'O que Tobias mostrou e por que isso mudou tudo?', f: ['Havia números acima das palavras', 'Os números eram as notas da música'], x: 'Mostrou os números sobre as palavras, que eram as notas. Então a música existia.', e: "He looked at the papers and pointed out something that I hadn't noticed: little numbers above the words." },
        { q: 'O que o último fato revela sobre o avô?', i: 1, f: ['Ele ainda lembrava as canções de cor'], x: 'Que ele se lembrava de todas as canções de cor.', e: 'He sang all of them without looking at the paper.' },
      ],
    },
    b: {
      c: 'técnico · investigação de um erro', p: "For a week, our reports showed two extra sales every morning, and nobody could figure out why. Marisol checked the code three times and found nothing. Two of us were ready to give up and simply subtract two from the total. She refused. On Friday, she stayed late and found out that the sales always appeared at 5:58, when the store is closed. So she looked at the security video. The cleaning team was leaning a broom against the register, and the broom was pressing the “repeat” key! We moved the broom. Marisol pointed out that a small mistake we can explain is better than a big one we can only hide.",
      q: [
        { q: 'O que causava as vendas extras?', o: ['Uma vassoura encostada em uma tecla', 'Um erro no código', 'Um funcionário desonesto'], e: 'The cleaning team was leaning a broom against the register, and the broom was pressing the “repeat” key!' },
        { q: 'O que dois colegas queriam fazer e como Marisol reagiu?', f: ['Queriam desistir e subtrair dois do total', 'Ela se recusou e continuou investigando'], x: 'Queriam desistir e só descontar dois do total. Ela não aceitou e continuou procurando.', e: 'Two of us were ready to give up and simply subtract two from the total.' },
      ],
    },
    cl: [
      ['gap', 'I want to find ___ who sent this letter.', 'out', 'up', 'off'],
      ['gap', "Don't give ___! You're almost there.", 'up', 'out', 'off'],
      ['fix', 'We finded out the truth last week.', 'We found out the truth last week.'],
      ['turn', 'Troque a palavra discovered pelo verbo do dia.', 'She discovered that the shop was closed.', 'She found out that the shop was closed.', 'She found out the shop was closed.'],
    ],
    tl: [['Ele desistiu de fumar em janeiro.', 'He gave up smoking in January.', 'In January, he gave up smoking.'], ['Você descobriu quem ganhou?', 'Did you find out who won?', 'Have you found out who won?']],
    w: { c: 'reformular com o mesmo sentido', i: 'Conte uma história sua ou inventada sobre algo difícil que você aprendeu. Diga o que descobriu no caminho, quando quase desistiu e o que mudou. Use find out e give up pelo menos uma vez.', f: ['Dizer o que queria aprender', 'Contar algo que descobriu', 'Contar quando quase desistiu', 'Dizer o que mudou', 'Usar find out e give up'], x: ["Last year, I decided to bake my own bread. I thought it would take one weekend. My first loaf was so hard that my son used it as a hammer. The second one was raw inside. I watched videos every night, but every teacher said something different.\n\nAfter the sixth loaf, I was ready to give up. I threw the flour in the trash and went to the bakery on my corner. While I was paying, I told the baker, Dona Efigênia, about my disasters. She asked me only one question: “How hot is your kitchen?” That's how I found out that my dough was growing too fast. We live in Teresina, and my kitchen is like an oven! She told me to leave the dough in the fridge overnight.\n\nI bought more flour the same day. The next loaf wasn't perfect, but it was soft, and my family ate all of it in ten minutes. I still make mistakes, but I don't give up anymore. When something goes wrong, I try to find out why before I blame myself."] },
    t: [
      { c: 'hobby', i: 'Conte: você descobriu um grupo de corrida no bairro, quase desistiu na primeira semana e agora corre três vezes por semana.', f: ['Descobriu um grupo de corrida no bairro', 'Quase desistiu na primeira semana', 'Agora corre três vezes por semana'], x: ['I found out about a running group in my neighborhood. I almost gave up in the first week, but now I run three times a week.'] },
      { c: 'técnico · investigação', i: 'Informe a equipe: vocês descobriram a causa do atraso, um endereço errado. Peça que ninguém desista do cliente.', f: ['Descobriram a causa do atraso', 'A causa era um endereço errado', 'Pedir que não desistam do cliente'], x: ["We found out what caused the delay: the address was wrong. Please don't give up on this customer."] },
    ],
  },
  {
    d: 67,
    h: ['A ação é ligar algo ou deixar tudo preparado para uso?', 'O verbo tem duas palavras. A coisa pode vir depois das duas ou entre elas. Se for um pronome, fica no meio.'],
    ex: 'Turn on é ligar e set up é montar ou configurar. Com pronome, a partícula vai para o fim: turn it on. Setup, junto, é o nome.',
    a: {
      c: 'guia com turn on e set up', p: "Setting up your projector for movie night\n\nPick a white wall and set up the small table about three meters away from it. Plug in the projector, but don't turn it on yet: the lamp gets hot quickly, and you still have work to do. Connect the speaker first. If you turn the projector on before the speaker, the sound will come from the projector itself, and it's terrible.\n\nNow turn off the lights and turn on the speaker, then the projector. Pick up the remote and choose “Wall” as the screen type. You only have to set this up once; the projector will remember it.\n\nWhen the movie ends, don't unplug anything right away. Turn off the lamp, wait until the fan stops, and only then put everything away.",
      q: [
        { q: 'O que se deve ligar antes do projetor?', o: ['A caixa de som', 'As luzes', 'O ventilador'], e: 'Now turn off the lights and turn on the speaker, then the projector.' },
        { q: 'Se o projetor for ligado antes da caixa de som, de onde sai o som e como ele fica?', f: ['O som sai do próprio projetor', 'A qualidade é ruim'], x: 'O som sai do próprio projetor, e a qualidade é péssima.', e: "If you turn the projector on before the speaker, the sound will come from the projector itself, and it's terrible." },
        { q: 'O tipo de tela precisa ser configurado a cada filme?', i: 1, f: ['Não, só uma vez, porque o projetor guarda a configuração'], x: 'Não, basta uma vez, porque o aparelho se lembra.', e: 'You only have to set this up once; the projector will remember it.' },
      ],
    },
    b: {
      c: 'preparar uma barraca de feira', p: "Hi, Samuel. Thanks for opening the stand for me on Saturday! The market lets us set up from 6:30, and customers arrive at eight. Put up the tent before you take out the boxes, because the cheese can't stay in the sun. The scale is in the blue bag. Turn it on and wait until it shows zero. If you put cheese on it too early, the price will be wrong all day.\n\nThe card machine is slow, so set it up while you're still alone. My code is on the back. When it starts to rain, take down the flags first; they're made of paper. At noon, turn off the scale to save the battery, and pick me up at the station if you can.",
      q: [
        { q: 'Por que montar a tenda antes de tirar as caixas?', o: ['O queijo não pode ficar no sol', 'As caixas são pesadas', 'Os clientes chegam cedo'], e: "Put up the tent before you take out the boxes, because the cheese can't stay in the sun." },
        { q: 'O que pode dar errado com a balança e como evitar?', f: ['O preço pode ficar errado o dia todo', 'Esperar que ela mostre zero antes de pôr o queijo'], x: 'O preço sai errado o dia inteiro. É preciso esperar o zero antes de usar.', e: 'If you put cheese on it too early, the price will be wrong all day.' },
      ],
    },
    cl: [
      ['gap', "It's dark in here. Please turn ___ the light.", 'on', 'off', 'in'],
      ['gap', 'We ___ the chairs before the guests arrived.', 'set up', 'setup', 'turned on'],
      ['fix', 'The radio is off. Turn on it, please.', 'The radio is off. Turn it on, please.'],
      ['turn', 'Troque the heater por um pronome.', 'Turn off the heater before you go.', 'Turn it off before you go.'],
    ],
    tl: [['Ligue a câmera e espere a luz verde.', 'Turn on the camera and wait for the green light.', 'Turn the camera on and wait for the green light.'], ['Eles montaram o palco em uma hora.', 'They set up the stage in an hour.', 'They set up the stage in one hour.', 'They set the stage up in an hour.']],
    w: { c: 'instruções alternativas', i: 'Seu tio ganhou um celular e nunca usou um. Escreva instruções para ele ligar o aparelho, configurar o essencial e fazer a primeira chamada. Evite termos técnicos e diga o que fazer se algo der errado.', f: ['Explicar como ligar', 'Explicar como configurar o essencial', 'Explicar a primeira chamada', 'Dizer o que fazer se algo der errado'], x: ["Dear Uncle Nestor,\n\nCongratulations on your new phone! Don't be afraid of it. Here is how to start.\n\nFirst, charge it for an hour. Then find the small button on the right side. Press it and count to three. The phone will shake a little, and the screen will turn on. If nothing happens, charge it a bit longer and try again.\n\nNow you have to set it up, but only once. The phone will ask you some questions. Choose Portuguese as the language. When it asks for the Wi-Fi password, look at the yellow note on your fridge and copy the letters slowly. You can skip all the other questions for now. We'll answer them together on Sunday.\n\nTo call me, touch the green square with a white telephone inside it. I've already saved my number, so touch my name and hold the phone to your ear. When we finish, touch the red circle.\n\nIf you get lost, press the side button. The screen will go dark, and you can start again. You can't break anything by touching the wrong place!"] },
    t: [
      { c: 'equipamento de som', i: 'Explique a um voluntário: montar as caixas de som perto do palco e só ligar o microfone às oito.', f: ['Montar as caixas de som perto do palco', 'Ligar o microfone só às oito'], x: ["Set up the speakers near the stage, and don't turn on the microphone until eight."] },
      { c: 'técnico · configuração', i: 'Oriente uma colega nova: ligar o computador, configurar uma senha e desligar o aparelho no fim do dia.', f: ['Ligar o computador', 'Configurar uma senha', 'Desligar no fim do dia'], x: ['Turn on the computer and set up a password. Turn it off at the end of the day.'] },
    ],
  },
]
