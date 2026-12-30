import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 18,
    h: ['Algo não aconteceu. Em que palavra o passado vai aparecer?', 'O auxiliar já marca o passado e a negação. O verbo depois dele volta à forma básica.'],
    ex: 'Did já marca o passado. Por isso usamos go, e não went, depois de didn’t. A forma é igual para todas as pessoas.',
    a: {
      c: 'chamado de entrega', p: "Order 4471. The driver arrived at 3:10 but didn't find the building. He called twice, and the customer didn't answer. He didn't leave the box with a neighbor because it needed a signature. He took it back to the depot. The customer called at five and asked for a new delivery on Wednesday.",
      q: [
        { q: 'Onde a caixa está agora?', o: ['No depósito', 'Com um vizinho', 'Com o cliente'], e: 'He took it back to the depot.' },
        { q: 'Por que o entregador não deixou a caixa com um vizinho?', f: ['Era necessária uma assinatura'], x: 'Porque a entrega precisava de assinatura.', e: "He didn't leave the box with a neighbor because it needed a signature." },
        { q: 'O cliente recebeu a encomenda nesse dia? Que trecho confirma?', i: 1, f: ['Não recebeu'], x: 'Não, porque ele pediu uma nova entrega para quarta.', e: 'The customer called at five and asked for a new delivery on Wednesday.' },
      ],
    },
    b: {
      c: 'show cancelado', p: "We waited for two hours last night, but the band didn't play. The singer lost her voice in the afternoon. The staff didn't say anything until ten, and some people got angry. We didn't get our money back yet. On the bright side, we met a nice couple in line and had pizza with them.",
      q: [
        { q: 'Por que não houve show?', o: ['A cantora perdeu a voz', 'O público ficou irritado', 'O equipamento quebrou'], e: 'The singer lost her voice in the afternoon.' },
        { q: 'O que houve de ruim com os avisos da equipe e com o dinheiro?', f: ['A equipe demorou a avisar', 'O dinheiro ainda não foi devolvido'], x: 'Só avisaram às dez e o dinheiro ainda não voltou.', e: "The staff didn't say anything until ten, and some people got angry." },
      ],
    },
    cl: [
      ['gap', "I didn't ___ the email yesterday.", 'see', 'saw', 'seen'],
      ['gap', 'They ___ come to the meeting last week.', "didn't", "don't", "weren't"],
      ['fix', "She didn't went to school on Monday.", "She didn't go to school on Monday."],
      ['turn', 'Passe para a negativa.', 'We had time for lunch.', "We didn't have time for lunch."],
    ],
    tl: [['O ônibus não parou no meu ponto.', "The bus didn't stop at my stop."], ['Eu não vi sua mensagem ontem.', "I didn't see your message yesterday.", "Yesterday I didn't see your message."]],
    w: { c: 'loja', i: 'Uma encomenda não foi entregue ontem. Escreva à loja: diga o que não aconteceu, o que você fez e o que você quer agora.', f: ['Dizer que a encomenda não chegou ontem', 'Dizer o que você fez', 'Dizer o que quer agora'], x: ["Hello, my order number is 2093. I waited at home all day yesterday, but the package didn't arrive. The driver didn't call me, and he didn't leave a note. I checked your website last night, and it didn't show any problem. I called your office, but nobody answered. I need the shoes for a wedding on Saturday. Please send them before Friday."] },
    t: [
      { c: 'técnico · pagamento', i: 'Escreva ao suporte: você tentou pagar ontem, o site não aceitou seu cartão e você não recebeu um e-mail.', f: ['Tentou pagar ontem', 'O site não aceitou o cartão', 'Não recebeu e-mail'], x: ["I tried to pay yesterday, but the website didn't accept my card. I didn't receive an email."] },
      { c: 'viagem de trem', i: 'Conte a um amigo que você perdeu o passeio: o trem não parou na sua estação e você não chegou a tempo.', f: ['O trem não parou na estação', 'Não chegou a tempo'], x: ["The train didn't stop at my station, so I didn't arrive on time. I missed the tour."] },
    ],
  },
  {
    d: 19,
    h: ['Você quer confirmar algo que já passou.', 'O auxiliar no passado abre a pergunta. Depois da pessoa, o verbo fica na forma básica.'],
    ex: 'Did abre a pergunta no passado e já carrega o tempo. Depois dele, use see, e não saw: Did you see…?',
    a: {
      c: 'relato de incidente', p: "Security report, Sunday. At 9 pm, a guard saw an open window on the first floor. Did someone enter the building? We don't think so. Nothing was missing, and the alarm didn't ring. Did the cleaning team open the window? They left at six and closed everything. We are asking the painters now, because they worked until eight.",
      q: [
        { q: 'O alarme tocou?', o: ['Não', 'Sim, às nove', 'Sim, às seis'], e: "Nothing was missing, and the alarm didn't ring." },
        { q: 'Por que a segurança está perguntando aos pintores?', i: 1, f: ['Eles trabalharam até as oito, depois da saída da equipe de limpeza'], x: 'Porque eles ficaram até as oito, depois que a limpeza saiu.', e: 'We are asking the painters now, because they worked until eight.' },
        { q: 'Por que acreditam que ninguém entrou? Dê os dois motivos.', f: ['Nada sumiu', 'O alarme não tocou'], x: 'Nada sumiu e o alarme não disparou.', e: "Nothing was missing, and the alarm didn't ring." },
      ],
    },
    b: {
      c: 'festival de cinema', p: "Hi, Lu! Did you go to the film festival yesterday? I stayed home with a cold. Did you see the Chilean movie? My cousin worked on it. Did they show it in English? She was worried about the subtitles. Tell me everything, and don't tell me the ending!",
      q: [
        { q: 'Por que a pessoa não foi ao festival?', o: ['Estava resfriada', 'Não gosta de filmes chilenos', 'Precisou trabalhar'], e: 'I stayed home with a cold.' },
        { q: 'Que relação a prima tem com o filme e com o que ela estava preocupada?', f: ['Ela trabalhou no filme', 'Estava preocupada com as legendas'], x: 'A prima trabalhou no filme e se preocupava com as legendas.', e: 'She was worried about the subtitles.' },
      ],
    },
    cl: [
      ['gap', 'Did they ___ the bus?', 'miss', 'missed', 'missing'],
      ['gap', '___ you sleep well last night?', 'Did', 'Do', 'Were'],
      ['fix', 'Did you saw my glasses?', 'Did you see my glasses?'],
      ['turn', 'Transforme em pergunta.', 'She called the hotel.', 'Did she call the hotel?'],
    ],
    tl: [['Ele foi ao médico?', 'Did he go to the doctor?', 'Did he see the doctor?'], ['Vocês receberam o convite?', 'Did you get the invitation?', 'Did you receive the invitation?']],
    w: { c: 'confirmação sobre ontem', i: 'Ontem você saiu mais cedo do trabalho. Escreva a uma colega: explique por que saiu e faça três perguntas sobre o que aconteceu depois.', f: ['Explicar por que saiu cedo', 'Fazer três perguntas sobre o que aconteceu ontem'], x: ["Hi, Nair. I left early yesterday because my son had a fever. He is better now, thank you. I have a few questions about the afternoon. Did the client call back? Did you finish the presentation without me? I left my notes on your desk. Did you find them? I didn't check my email last night, so please tell me if I missed something important."] },
    t: [
      { c: 'show', i: 'Uma amiga foi a um show ontem. Pergunte se ela gostou, se a banda tocou a música favorita dela e se ela chegou bem em casa.', f: ['Perguntar se gostou', 'Perguntar se tocaram a música favorita', 'Perguntar se chegou bem em casa'], x: ['Did you like the concert? Did the band play your favorite song? Did you get home safely?'] },
      { c: 'técnico · suporte', i: 'Um cliente diz que perdeu um texto ontem. Pergunte se ele salvou o arquivo e se o programa mostrou algum aviso.', f: ['Perguntar se salvou o arquivo', 'Perguntar se apareceu algum aviso'], x: ['Did you save the file? Did the program show a warning?'] },
    ],
  },
  {
    d: 20,
    h: ['Você descreve como algo estava, e não uma ação.', 'Uma coisa ou pessoa pede uma forma. Mais de uma, e também you, pede a outra.'],
    ex: 'Was combina com I, he, she, it e uma coisa só. Were combina com you, we, they e várias coisas.',
    a: {
      c: 'avaliação de hospedagem', p: "We stayed at Casa Azul for three nights. The house was old but very clean, and the beds were comfortable. The owners were friendly and gave us a map of the town. Breakfast was simple. The only problem was the street: it was noisy until midnight. The photos on the website were from the garden, not from our room, so I was a little surprised.",
      q: [
        { q: 'Qual foi o único problema?', o: ['O barulho da rua', 'O café da manhã', 'As camas'], e: 'The only problem was the street: it was noisy until midnight.' },
        { q: 'O que surpreendeu a pessoa?', f: ['As fotos do site eram do jardim, e não do quarto'], x: 'As fotos mostravam o jardim, e não o quarto dela.', e: 'The photos on the website were from the garden, not from our room, so I was a little surprised.' },
        { q: 'O que a avaliação diz de bom sobre os donos? Cite duas coisas.', f: ['Eram simpáticos', 'Deram um mapa da cidade'], x: 'Foram simpáticos e deram um mapa.', e: 'The owners were friendly and gave us a map of the town.' },
      ],
    },
    b: {
      c: 'técnico · estado do sistema', p: "Morning note. At 7 am, the website was very slow, and two pages were empty. The payment page was fine. The servers weren't full, so space wasn't the problem. At 7:40, a cable was loose in the machine room. We connected it again, and by 8 am all the pages were normal.",
      q: [
        { q: 'Que página estava funcionando bem desde o começo?', o: ['A de pagamento', 'A inicial', 'Nenhuma'], e: 'The payment page was fine.' },
        { q: 'O que estava causando o problema e o que foi descartado?', i: 1, f: ['Um cabo solto causava o problema', 'Falta de espaço foi descartada'], x: 'Era um cabo solto. Não era falta de espaço, porque os servidores não estavam cheios.', e: 'At 7:40, a cable was loose in the machine room.' },
      ],
    },
    cl: [
      ['gap', 'The tickets ___ cheap.', 'were', 'was', 'is'],
      ['gap', 'I ___ at home last night.', 'was', 'were', 'am'],
      ['fix', 'We was very tired yesterday.', 'We were very tired yesterday.'],
      ['turn', 'Passe para o passado.', 'The museum is closed.', 'The museum was closed.'],
    ],
    tl: [['O quarto era pequeno, mas as janelas eram grandes.', 'The room was small, but the windows were big.', 'The bedroom was small, but the windows were large.'], ['Você estava em casa ontem?', 'Were you at home yesterday?', 'Were you home yesterday?']],
    w: { c: 'avaliação de um lugar', i: 'Escreva uma avaliação de um hotel, restaurante ou parque que você visitou. Descreva o lugar, as pessoas e um ponto negativo.', f: ['Descrever o lugar', 'Descrever as pessoas', 'Dizer um ponto negativo'], x: ["We had dinner at Sabor da Serra last Friday. The restaurant was full, but our table was ready. The food was hot and the portions were huge. The waiters were young and very polite. They were patient with my kids, too. The music was a problem because it was too loud. Our dessert was free because it was my birthday, so I was happy."] },
    t: [
      { c: 'técnico · estado anterior', i: 'Descreva como o sistema estava antes do conserto: a tela estava escura, os botões estavam lentos e a internet estava normal.', f: ['A tela estava escura', 'Os botões estavam lentos', 'A internet estava normal'], x: ['Before the repair, the screen was dark and the buttons were slow. The internet was normal.'] },
      { c: 'infância', i: 'Conte como era a sua escola quando você era criança: o prédio e os professores.', f: ['Descrever o prédio', 'Descrever os professores'], x: ['My school was small and yellow. The teachers were strict but kind.'] },
    ],
  },
  {
    d: 21,
    h: ['O que aconteceu antes e o que veio depois?', 'Abra cada frase com uma palavra de ordem e mantenha todos os verbos no passado.'],
    ex: 'First abre a sequência, then ou after that continua e finally fecha. O tempo dos verbos continua no passado.',
    a: {
      c: 'história curta', p: "Last winter, my grandfather decided to make cheese. First, he bought ten liters of milk from a farm. Then he heated it slowly and added lemon juice. After that, he forgot it on the stove and fell asleep. The smell woke up the whole house. Finally, he opened the windows, laughed and ordered a cheese pizza.",
      q: [
        { q: 'O que o avô fez logo depois de esquentar o leite?', o: ['Colocou suco de limão', 'Dormiu', 'Abriu as janelas'], e: 'Then he heated it slowly and added lemon juice.' },
        { q: 'O que deu errado e como a história terminou?', f: ['Ele esqueceu o leite no fogão e dormiu', 'Pediu uma pizza'], x: 'Ele esqueceu tudo no fogão, dormiu e acabou pedindo pizza.', e: 'After that, he forgot it on the stove and fell asleep.' },
        { q: 'O avô ficou irritado com o resultado? Que trecho indica isso?', i: 1, f: ['Não, ele riu da situação'], x: 'Não. O texto diz que ele riu.', e: 'Finally, he opened the windows, laughed and ordered a cheese pizza.' },
      ],
    },
    b: {
      c: 'técnico · sequência de uma falha', p: "This is what happened on Tuesday. First, the power went out for five seconds. Then the printer restarted by itself. After that, it printed the same page forty times. Nobody was in the room, so we lost a lot of paper. Finally, Edna saw it from the hallway and pulled the plug.",
      q: [
        { q: 'O que aconteceu primeiro?', o: ['Faltou energia', 'A impressora reiniciou', 'O papel acabou'], e: 'First, the power went out for five seconds.' },
        { q: 'Por que se perdeu tanto papel?', f: ['Não havia ninguém na sala enquanto a impressora repetia a página'], x: 'Porque a sala estava vazia e ninguém viu a impressora repetir a página.', e: 'Nobody was in the room, so we lost a lot of paper.' },
      ],
    },
    cl: [
      ['gap', 'First we ate. ___ we washed the plates.', 'Then', 'First', 'Before'],
      ['gap', '___, after three tries, the car started.', 'Finally', 'First', 'Before'],
      ['fix', 'First I opened the box. Then I find a letter.', 'First I opened the box. Then I found a letter.'],
      ['turn', 'Una em uma sequência com first e then.', 'I took a shower. I had breakfast.', 'First I took a shower. Then I had breakfast.', 'First, I took a shower. Then I had breakfast.', 'First, I took a shower, and then I had breakfast.'],
    ],
    tl: [['Primeiro fomos ao banco. Depois almoçamos.', 'First we went to the bank. Then we had lunch.', 'First, we went to the bank. Then we had lunch.'], ['Finalmente, ela achou as chaves.', 'Finally, she found the keys.', 'Finally, she found her keys.']],
    w: { c: 'recontar', i: 'Conte uma situação engraçada ou difícil em três etapas, na ordem em que aconteceram.', f: ['Contar a primeira etapa', 'Contar a segunda etapa', 'Contar como terminou'], x: ["Last Sunday, I tried to cut my own hair. First, I watched two videos and felt very confident. Then I cut the left side, and it looked fine. After that, my phone rang and I moved my hand too fast. The right side was a disaster. In the end, my sister came to help me. She laughed for ten minutes and then fixed everything with a machine. Now my hair is very short."] },
    t: [
      { c: 'técnico · falha', i: 'Informe a sequência: primeiro a tela congelou, depois o programa fechou e, por fim, você perdeu dois arquivos.', f: ['Primeiro a tela congelou', 'Depois o programa fechou', 'Por fim, perdeu dois arquivos'], x: ['First, the screen froze. Then the program closed. Finally, I lost two files.'] },
      { c: 'viagem', i: 'Conte a sua chegada a uma cidade: você pegou um trem, andou até o hotel e dormiu a tarde toda.', f: ['Pegou um trem', 'Andou até o hotel', 'Dormiu a tarde toda'], x: ['First, I took a train. Then I walked to the hotel. After that, I slept all afternoon.'] },
    ],
  },
  {
    d: 22,
    h: ['Isso acontece sempre ou só hoje, neste momento?', 'Para o que está em curso, junte be e o verbo com -ing. Para o costume, use o presente simples.'],
    ex: 'Usually pede o presente simples: I walk. Right now, today e this week pedem be mais -ing: I’m walking.',
    a: {
      c: 'status de colegas', p: "Good morning, team. Here is today's status. Heitor usually answers the phone, but he is helping the new intern this week. Mei is working from home because her daughter is sick. I normally write the newsletter on Tuesdays, but today I'm fixing the price list. If you need the phone line, Sandra is covering it until Friday.",
      q: [
        { q: 'Quem está atendendo o telefone nesta semana?', o: ['Sandra', 'Heitor', 'Mei'], e: 'If you need the phone line, Sandra is covering it until Friday.' },
        { q: 'O que quem escreve costuma fazer às terças e o que está fazendo hoje?', f: ['Costuma escrever o boletim', 'Hoje está corrigindo a lista de preços'], x: 'Normalmente escreve o boletim, mas hoje está arrumando a lista de preços.', e: "I normally write the newsletter on Tuesdays, but today I'm fixing the price list." },
        { q: 'Por que Mei está em casa?', o: ['A filha está doente', 'Ela está de férias', 'O escritório está fechado'], e: 'Mei is working from home because her daughter is sick.' },
      ],
    },
    b: {
      c: 'movimento de uma loja', p: "It's raining today, and the toy store is full. Usually, we sell five or six umbrellas a month. This morning, people are buying them every ten minutes. Two children are playing under the table, and their mother is looking for them near the door. My boss is smiling for the first time this week.",
      q: [
        { q: 'O que está vendendo mais do que o normal?', o: ['Guarda-chuvas', 'Brinquedos', 'Mesas'], e: 'This morning, people are buying them every ten minutes.' },
        { q: 'A mãe sabe onde as crianças estão? Que trecho mostra isso?', i: 1, f: ['Não sabe, porque está procurando por elas perto da porta'], x: 'Não, ela está procurando as crianças perto da porta.', e: 'Two children are playing under the table, and their mother is looking for them near the door.' },
      ],
    },
    cl: [
      ['gap', 'Be quiet! The baby ___.', 'is sleeping', 'sleeps', 'sleep'],
      ['gap', 'She usually ___ to work, but today she is walking.', 'drives', 'is driving', 'drive'],
      ['fix', 'I working from home today.', "I'm working from home today.", 'I am working from home today.'],
      ['turn', 'Diga que está acontecendo agora, com right now.', 'They eat lunch.', 'They are eating lunch right now.'],
    ],
    tl: [['Geralmente cozinho, mas hoje estou pedindo pizza.', "I usually cook, but today I'm ordering pizza.", "Usually I cook, but today I'm ordering pizza."], ['Eles estão esperando lá fora.', "They're waiting outside."]],
    w: { c: 'o que muda hoje', i: 'Explique a um colega o que você faz em um dia normal e o que está diferente hoje. Cite duas mudanças.', f: ['Dizer o que faz normalmente', 'Citar uma primeira mudança de hoje', 'Citar uma segunda mudança de hoje'], x: ["I usually work in the big room with the sales team, and I start at nine. Today is different. I'm working in the kitchen because they are painting our office. I'm using my old laptop, too, because a technician is repairing the new one. Normally, I take a long lunch, but today I'm eating a sandwich at my desk. It's not perfect, but the coffee is near!"] },
    t: [
      { c: 'loja', i: 'Conte ao dono da loja o que está acontecendo agora: há fila, um cliente está reclamando e você está ligando para o gerente.', f: ['Há fila', 'Um cliente está reclamando', 'Está ligando para o gerente'], x: ["There is a line right now. A customer is complaining, and I'm calling the manager."] },
      { c: 'praia', i: 'Mande uma mensagem da praia: diga que normalmente chove em julho, mas que hoje o sol está brilhando e você está lendo um livro.', f: ['Normalmente chove em julho', 'Hoje o sol está brilhando', 'Está lendo um livro'], x: ["It usually rains in July, but today the sun is shining. I'm reading a book on the beach."] },
    ],
  },
  {
    d: 23,
    h: ['É um plano que já existe, e não uma decisão de agora.', 'Use a forma de be que combina com a pessoa, depois going to e o verbo na forma básica.'],
    ex: 'Going to mostra um plano já feito. O verbo be muda com a pessoa: I’m, she’s, they’re going to travel.',
    a: {
      c: 'roteiro de viagem', p: "Here is our plan for Chile. On Monday, we're going to land in Santiago and rest. On Tuesday, we're going to visit the central market, and Beto is going to take a cooking class. We aren't going to rent a car, because the subway is good. On Thursday, we're going to take a bus to the coast. I'm going to book the hotel tonight.",
      q: [
        { q: 'Como eles vão se deslocar em Santiago?', o: ['De metrô', 'De carro alugado', 'De táxi'], e: "We aren't going to rent a car, because the subway is good." },
        { q: 'O que ainda falta fazer e quem vai fazer isso?', f: ['Reservar o hotel', 'Quem escreve vai reservar'], x: 'Falta reservar o hotel, e quem escreve vai fazer isso hoje à noite.', e: "I'm going to book the hotel tonight." },
        { q: 'O que Beto vai fazer sozinho?', o: ['Uma aula de culinária', 'Uma viagem ao litoral', 'Uma visita ao mercado'], e: "On Tuesday, we're going to visit the central market, and Beto is going to take a cooking class." },
      ],
    },
    b: {
      c: 'técnico · lançamento', p: "Launch plan. We're going to release the new version on June 3. Before that, ten customers are going to test it for one week. Paula is going to write the help page, and Edu is going to translate it. We're not going to change the price this year. After the launch, the support team is going to work on Saturday, too.",
      q: [
        { q: 'O que não vai mudar neste ano?', o: ['O preço', 'A página de ajuda', 'A versão'], e: "We're not going to change the price this year." },
        { q: 'O que acontece antes do lançamento e por quanto tempo?', f: ['Dez clientes vão testar a versão', 'Por uma semana'], x: 'Dez clientes vão testar a versão por uma semana.', e: 'Before that, ten customers are going to test it for one week.' },
      ],
    },
    cl: [
      ['gap', "They're going to ___ a new house.", 'buy', 'buying', 'bought'],
      ['gap', '___ you going to call her?', 'Are', 'Do', 'Is'],
      ['fix', 'She going to study tonight.', "She's going to study tonight.", 'She is going to study tonight.'],
      ['turn', 'Passe para a negativa.', "I'm going to sell my bike.", "I'm not going to sell my bike."],
    ],
    tl: [['Vamos visitar meus avós no domingo.', "We're going to visit my grandparents on Sunday.", "On Sunday, we're going to visit my grandparents."], ['Ele vai trocar de emprego em agosto.', "He's going to change jobs in August."]],
    w: { c: 'planos da semana', i: 'Conte a um amigo seus planos para a semana. Cite três planos com o dia de cada um e algo que você não vai fazer.', f: ['Citar três planos com o dia', 'Dizer algo que não vai fazer'], x: ["This week is going to be busy. On Monday, I'm going to start a swimming class. On Wednesday, my mother is going to visit us, so I'm going to clean the guest room. On Saturday, we're going to paint the balcony together. I'm not going to work late this week because my back hurts. What are you going to do on Sunday? We could have lunch at my place."] },
    t: [
      { c: 'técnico · lançamento', i: 'Anuncie à equipe: vocês vão lançar o site na sexta, Ana vai responder aos clientes e ninguém vai mudar o logotipo.', f: ['Lançar o site na sexta', 'Ana vai responder aos clientes', 'O logotipo não vai mudar'], x: ["We're going to launch the website on Friday. Ana is going to answer the customers. We're not going to change the logo."] },
      { c: 'aniversário', i: 'Convide um primo: você vai fazer um churrasco no sábado e seu irmão vai tocar violão.', f: ['Vai fazer churrasco no sábado', 'O irmão vai tocar violão', 'Convidar'], x: ["I'm going to have a barbecue on Saturday, and my brother is going to play the guitar. Do you want to come?"] },
    ],
  },
]
