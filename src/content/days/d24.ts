import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 24,
    h: ['Você decide ajudar agora, enquanto fala.', 'O auxiliar da promessa fica igual para todas as pessoas e vem antes do verbo na forma básica. O prazo entra no fim.'],
    ex: 'Use I’ll para oferecer ajuda ou assumir uma tarefa na hora. By indica o prazo máximo: by Friday quer dizer até sexta.',
    a: {
      c: 'pedido de um colega', p: "Hi, everyone. Karina is sick, and her presentation is tomorrow at two. I'll give the talk for her, but I need help. Can someone print the handouts? — I'll do it by noon. How many copies? — Thirty, please. I'll also need the small projector. — Sérgio has it. I'll ask him tonight and leave it on your desk. — Perfect. I'll buy you both a coffee!",
      q: [
        { q: 'Até quando as cópias vão ficar prontas?', o: ['Até o meio-dia', 'Até as duas', 'Até a noite'], e: "I'll do it by noon." },
        { q: 'Quem está com o projetor e onde ele vai ficar?', f: ['Está com Sérgio', 'Vai ficar na mesa de quem vai apresentar'], x: 'Está com o Sérgio e vai ficar na mesa de quem vai apresentar.', e: "I'll ask him tonight and leave it on your desk." },
        { q: 'Por que não é Karina que vai apresentar?', o: ['Ela está doente', 'Ela está de férias', 'Ela não tem projetor'], e: 'Karina is sick, and her presentation is tomorrow at two.' },
      ],
    },
    b: {
      c: 'carona', p: "Hi, Tina. Don't take the bus on Saturday! I'll pick you up at 7:20, in front of the bakery. Fabi will sit in the back with the dog, so you'll have the front seat. I won't have time to stop for breakfast, but I'll bring sandwiches. If it's raining, I'll wait inside the bakery.",
      q: [
        { q: 'Onde Tina deve esperar a carona?', o: ['Na frente da padaria', 'No ponto de ônibus', 'Na casa de Fabi'], e: "I'll pick you up at 7:20, in front of the bakery." },
        { q: 'Haverá parada para o café da manhã? O que a pessoa promete?', f: ['Não haverá parada', 'Vai levar sanduíches'], x: 'Não vai dar tempo de parar, mas a pessoa vai levar sanduíches.', e: "I won't have time to stop for breakfast, but I'll bring sandwiches." },
      ],
    },
    cl: [
      ['gap', 'The phone is ringing. I ___ answer it.', 'will', 'am', 'did'],
      ['gap', 'I need your answer ___ Friday, not later.', 'by', 'until', 'since'],
      ['fix', 'I will to help you tomorrow.', "I'll help you tomorrow.", 'I will help you tomorrow.'],
      ['turn', 'Transforme em promessa, com I’ll e by Monday.', 'I fix the door.', "I'll fix the door by Monday."],
    ],
    tl: [['Vou te ligar até as cinco.', "I'll call you by five."], ['Não se preocupe, eu levo as cadeiras.', "Don't worry, I'll bring the chairs.", "Don't worry. I'll bring the chairs.", "Don't worry, I'll take the chairs."]],
    w: { c: 'assumir uma tarefa', i: 'Um colega está sem tempo antes de um evento. Ofereça ajuda: assuma duas tarefas e diga o prazo de cada uma.', f: ['Oferecer ajuda', 'Assumir uma primeira tarefa com prazo', 'Assumir uma segunda tarefa com prazo'], x: ["Hi, Bruno. I heard you have too much work this week, so I'll help you with the open house. I'll write the welcome sign by Wednesday, and I'll send it to you before I print it. I'll also call the snack company by Thursday morning and confirm the number of people. You can focus on your speech. If you need anything else, I'll be in the office until six every day."] },
    t: [
      { c: 'carona', i: 'Um amigo não tem como voltar da festa. Ofereça uma carona, diga a que horas você sai e onde vai esperar.', f: ['Oferecer a carona', 'Dizer a hora da saída', 'Dizer onde vai esperar'], x: ["I'll drive you home after the party. I'll leave at eleven and wait for you near the front gate."] },
      { c: 'técnico · suporte', i: 'Um cliente está sem acesso. Diga que você vai verificar a conta e que vai mandar uma resposta até amanhã.', f: ['Vai verificar a conta', 'Vai responder até amanhã'], x: ["I'll check your account now, and I'll send you an answer by tomorrow."] },
    ],
  },
  {
    d: 25,
    h: ['Você está pedindo um favor. A frase precisa soar como pergunta.', 'Comece pelo verbo que indica possibilidade, depois a pessoa e o verbo na forma básica, sem to.'],
    ex: 'Can you… e could you… fazem pedidos. Could soa mais cuidadoso. Depois deles o verbo vem sem to. Please pode ir no fim.',
    a: {
      c: 'serviço de hospedagem', p: "Dear Hotel Mirante, I have a reservation for two nights, from April 4 to April 6. Could you change it to three nights? Our flight home is now on April 7. Could you also give us a room on a low floor? My father can't climb stairs. We don't need breakfast on the last day because we leave at five. Can you confirm the new price by email? Thank you, Ivone Braga",
      q: [
        { q: 'Quantas noites Ivone quer agora?', o: ['Três', 'Duas', 'Quatro'], e: 'Could you change it to three nights?' },
        { q: 'Por que ela pede um andar baixo?', f: ['O pai dela não consegue subir escadas'], x: 'Porque o pai não consegue subir escada.', e: "My father can't climb stairs." },
        { q: 'O que o hotel deve confirmar e por qual meio?', f: ['O novo preço', 'Por e-mail'], x: 'Deve confirmar o novo preço por e-mail.', e: 'Can you confirm the new price by email?' },
      ],
    },
    b: {
      c: 'biblioteca', p: "Hi! Can you help me? I borrowed this book two weeks ago, and I'm only on page 40. Could I keep it for one more week? — Sure. Could you show me your card? — I left it at home. Can I give you my number instead? — That's fine. Next time, please bring the card.",
      q: [
        { q: 'O que a pessoa quer fazer com o livro?', o: ['Ficar com ele por mais uma semana', 'Devolver hoje', 'Comprar um exemplar'], e: 'Could I keep it for one more week?' },
        { q: 'O pedido foi aceito mesmo sem o cartão? Como resolveram?', i: 1, f: ['Sim, foi aceito', 'A pessoa informou o número no lugar do cartão'], x: 'Foi aceito, porque ela pôde informar o número no lugar do cartão.', e: "That's fine." },
      ],
    },
    cl: [
      ['gap', 'Could you ___ the window, please?', 'open', 'to open', 'opening'],
      ['gap', '___ you wait five minutes, please?', 'Could', 'Are', 'To'],
      ['fix', 'Can you to hold this bag?', 'Can you hold this bag?', 'Could you hold this bag?'],
      ['turn', 'Transforme a ordem em pedido educado, com could you.', 'Send me the address.', 'Could you send me the address?', 'Could you please send me the address?', 'Could you send me the address, please?'],
    ],
    tl: [['Você pode repetir, por favor?', 'Can you repeat that, please?', 'Could you repeat that, please?', 'Can you say that again, please?'], ['Você poderia mudar a nossa mesa?', 'Could you change our table?', 'Can you change our table?']],
    w: { c: 'pedir alteração', i: 'Você tem uma reserva em um restaurante. Escreva pedindo com educação para mudar o horário e o número de pessoas. Explique o motivo.', f: ['Pedir a mudança de horário', 'Pedir a mudança do número de pessoas', 'Explicar o motivo'], x: ["Good afternoon. I have a table for four people this Saturday at seven, under the name Prado. Could you change it to eight o'clock? My brother works until seven, and his office is far away. Also, could you add two more chairs? My aunt and uncle are in town, and they want to come. One of them uses a wheelchair, so can you give us a table near the door? Thank you very much for your help."] },
    t: [
      { c: 'técnico · arquivo', i: 'Peça a um colega o arquivo com as fotos da festa e peça que ele não mande pelo celular, porque a qualidade fica ruim.', f: ['Pedir o arquivo com as fotos', 'Pedir que não mande pelo celular', 'Dar o motivo'], x: ["Could you send me the file with the party photos? Please don't send it by phone because the quality is bad."] },
      { c: 'vizinho', i: 'Peça a uma vizinha que receba uma encomenda para você na terça.', f: ['Pedir que receba a encomenda', 'Dizer que é na terça'], x: ['Could you receive a package for me on Tuesday?', 'Can you get a package for me on Tuesday, please?'] },
    ],
  },
  {
    d: 26,
    h: ['O que é o fato e o que é o motivo?', 'Diga primeiro o que aconteceu. Depois ligue o motivo com uma palavra só, seguida de sujeito e verbo.'],
    ex: 'Depois de because vem o motivo, com sujeito e verbo: because the train stopped. Para um motivo que é só um nome, existe because of.',
    a: {
      c: 'aviso de atraso', p: "Dear guests, the boat tour will start forty minutes late today because the captain is waiting for a safety check. You don't need to stay at the dock. The café is open, and coffee is free for ticket holders because we value your time. If you can't wait, visit the ticket window. We can only change your ticket before 11, because the office closes for lunch.",
      q: [
        { q: 'Por que o passeio vai atrasar?', o: ['O capitão espera uma verificação de segurança', 'O café está cheio', 'O mar está agitado'], e: 'the boat tour will start forty minutes late today because the captain is waiting for a safety check.' },
        { q: 'Quem não quer esperar deve fazer o quê, e até que horas?', f: ['Ir ao guichê trocar o bilhete', 'Antes das onze'], x: 'Deve trocar o bilhete no guichê antes das onze.', e: 'We can only change your ticket before 11, because the office closes for lunch.' },
      ],
    },
    b: {
      c: 'técnico · escolha de ferramenta', p: "Why did we choose this notes app? We tried three. The first one was beautiful, but we dropped it because it only works on new phones. The second was free, but half the team hated it because the text was tiny. We chose Folha because it works offline and Nuno, who is blind, can use it with his screen reader. It's not pretty, and that's fine.",
      q: [
        { q: 'Por que o primeiro aplicativo foi descartado?', o: ['Só funciona em celulares novos', 'O texto era pequeno', 'Era caro'], e: 'The first one was beautiful, but we dropped it because it only works on new phones.' },
        { q: 'Quais foram os dois motivos para escolher o Folha?', f: ['Funciona sem internet', 'Nuno, que é cego, consegue usar com o leitor de tela'], x: 'Ele funciona off-line e Nuno, que é cego, consegue usá-lo com leitor de tela.', e: 'We chose Folha because it works offline and Nuno, who is blind, can use it with his screen reader.' },
        { q: 'O que o autor considera menos importante no Folha?', i: 1, f: ['A aparência'], x: 'A beleza. Ele diz que não é bonito e que tudo bem.', e: "It's not pretty, and that's fine." },
      ],
    },
    cl: [
      ['gap', "I'm tired ___ I slept badly.", 'because', 'so', 'but'],
      ['gap', 'We took a taxi because ___ late.', 'it was', 'was', 'be'],
      ['fix', "I didn't go because was raining.", "I didn't go because it was raining."],
      ['turn', 'Una o fato e o motivo com because.', 'The store is closed. Today is a holiday.', 'The store is closed because today is a holiday.', "The store is closed because it's a holiday today.", "The store is closed because it's a holiday."],
    ],
    tl: [['Cheguei atrasado porque o elevador quebrou.', 'I was late because the elevator broke.', 'I arrived late because the elevator broke.', 'I arrived late because the elevator broke down.'], ['Ela estuda à noite porque trabalha de dia.', 'She studies at night because she works during the day.']],
    w: { c: 'justificar um atraso', i: 'Você vai atrasar a entrega de um trabalho. Escreva ao professor ou chefe: diga o que vai atrasar, dê o motivo e proponha uma nova data.', f: ['Dizer o que vai atrasar', 'Dar o motivo', 'Propor uma nova data'], x: ["Dear Ms. Farias, I'm writing because I need more time for the history essay. I started it last week, but my computer stopped working on Sunday because someone spilled juice on it. I lost four pages. The repair shop will return the computer tomorrow. I can use my sister's laptop at night because she works during the day. Could I send the essay on Thursday instead of Tuesday? I'm sorry for the trouble."] },
    t: [
      { c: 'técnico · ferramenta', i: 'Um colega pergunta por que você usa papel, e não um aplicativo, para a lista de tarefas. Dê dois motivos.', f: ['Dizer que usa papel', 'Dar um primeiro motivo', 'Dar um segundo motivo'], x: ['I use paper because I remember things better when I write them, and because my phone distracts me.'] },
      { c: 'família', i: 'Explique a uma criança por que ela não pode nadar agora: ela acabou de comer e a água está fria.', f: ['Dizer que não pode nadar agora', 'Motivo: acabou de comer', 'Motivo: a água está fria'], x: ["You can't swim now because you just ate and because the water is cold."] },
    ],
  },
  {
    d: 27,
    h: ['Separe a causa do que veio por causa dela.', 'Escreva a causa primeiro. Depois da vírgula, use a palavra curta que introduz o resultado.'],
    ex: 'So apresenta o resultado: It was late, so we left. Because apresenta o motivo. A ordem das ideias se inverte entre os dois.',
    a: {
      c: 'técnico · nota de manutenção', p: "Maintenance note. We are moving our data to a new building tonight, so the online store will be offline from midnight to 4 am. Customers can't pay during this time, so we will extend today's sale until Sunday. Phone support will stay open. The new building uses less energy, so our costs will go down. We tested everything twice, so we don't expect other problems.",
      q: [
        { q: 'O que vai acontecer com a promoção de hoje?', o: ['Vai continuar até domingo', 'Vai acabar à meia-noite', 'Vai ser cancelada'], e: "Customers can't pay during this time, so we will extend today's sale until Sunday." },
        { q: 'Por que a loja on-line vai ficar fora do ar?', f: ['Os dados vão ser transferidos para outro prédio'], x: 'Porque a empresa vai mudar os dados para um prédio novo.', e: 'We are moving our data to a new building tonight, so the online store will be offline from midnight to 4 am.' },
        { q: 'Quem precisar de ajuda durante a noite tem alguma opção?', i: 1, f: ['Sim, o atendimento por telefone continua'], x: 'Tem, porque o suporte por telefone continua aberto.', e: 'Phone support will stay open.' },
      ],
    },
    b: {
      c: 'mudança por chuva', p: "It rained all morning, so the wedding moved from the garden to the barn. The barn was dark, so the guests used their phones as lights. The piano was too heavy to carry, so the bride's uncle played the accordion. In the end, the rain stopped, and everybody danced in the mud. Our shoes were ruined, so we threw them away and drove home barefoot.",
      q: [
        { q: 'Por que o tio tocou acordeão?', o: ['O piano era pesado demais para carregar', 'Ele não sabe tocar piano', 'O piano molhou'], e: "The piano was too heavy to carry, so the bride's uncle played the accordion." },
        { q: 'Como resolveram a falta de luz?', f: ['Os convidados usaram os celulares para iluminar'], x: 'Os convidados iluminaram o lugar com os celulares.', e: 'The barn was dark, so the guests used their phones as lights.' },
      ],
    },
    cl: [
      ['gap', 'The soup was cold, ___ I heated it.', 'so', 'because', 'or'],
      ['gap', 'I stayed in bed ___ I had a fever.', 'because', 'so', 'then'],
      ['fix', 'I was hungry, because I made a sandwich.', 'I was hungry, so I made a sandwich.'],
      ['turn', 'Reescreva com so, trocando a ordem das ideias.', 'We took the stairs because the elevator was full.', 'The elevator was full, so we took the stairs.'],
    ],
    tl: [['Perdi as chaves, então dormi na casa do Rui.', "I lost my keys, so I slept at Rui's house.", "I lost my keys, so I slept at Rui's place.", "I lost my keys, so I slept at Rui's."], ['O prato era enorme, então dividimos.', 'The dish was huge, so we shared it.', 'The plate was huge, so we shared it.']],
    w: { c: 'efeito sobre clientes', i: 'Você cuida de uma academia. Avise os clientes de um problema, diga dois efeitos sobre eles e o que a academia vai fazer.', f: ['Informar o problema', 'Dizer dois efeitos para os clientes', 'Dizer o que a academia vai fazer'], x: ["Dear members, a pipe broke in the men's locker room last night, so the showers are closed today. The floor of the weight room is also wet, so you can't use the machines before 3 pm. The yoga and dance rooms are fine, so all classes will happen as usual. We know this is annoying, so we will add two free days to everyone's plan. We hope to open the showers again tomorrow morning."] },
    t: [
      { c: 'mudança por chuva', i: 'Avise os amigos: vai chover à tarde, então o churrasco vai ser na garagem e vai começar mais cedo.', f: ['Vai chover à tarde', 'O churrasco será na garagem', 'Vai começar mais cedo'], x: ["It's going to rain this afternoon, so the barbecue will be in the garage. We'll start earlier, too."] },
      { c: 'técnico · efeito', i: 'Explique ao gerente: dois programadores estão doentes, então a versão nova vai sair só na quarta.', f: ['Dois programadores estão doentes', 'A versão nova vai sair só na quarta'], x: ["Two programmers are sick, so the new version won't come out until Wednesday.", 'Two developers are sick, so we will release the new version on Wednesday.'] },
    ],
  },
  {
    d: 28,
    h: ['Há um lado bom e um lado ruim. Os dois precisam aparecer.', 'Diga um lado, ponha vírgula e abra o outro lado com a palavra que marca oposição.'],
    ex: 'But liga duas ideias que se opõem. A informação depois de but costuma pesar mais. Too antes do adjetivo quer dizer demais.',
    a: {
      c: 'duas ofertas', p: "Offer 1: used bike, blue, $80. It's ten years old, but it has new brakes. The seat is a little torn. Pick it up in Lapa. Offer 2: electric bike, $450. It's almost new, but the battery lasts only one hour, and a new one costs $120. It's heavy, but it folds, so it fits in a car. Delivery is free. Both sellers accept bank transfers.",
      q: [
        { q: 'O que a bicicleta velha tem de novo?', o: ['Os freios', 'O banco', 'A bateria'], e: "It's ten years old, but it has new brakes." },
        { q: 'Qual é o principal limite da bicicleta elétrica e quanto custa resolver?', f: ['A bateria dura só uma hora', 'Uma bateria nova custa 120 dólares'], x: 'A bateria dura só uma hora, e uma nova custa 120 dólares.', e: "It's almost new, but the battery lasts only one hour, and a new one costs $120." },
        { q: 'Que forma de entrega cada vendedor oferece?', f: ['A primeira precisa ser retirada na Lapa', 'A segunda tem entrega gratuita'], x: 'A primeira a gente busca na Lapa. A elétrica é entregue de graça.', e: 'Pick it up in Lapa.' },
      ],
    },
    b: {
      c: 'apartamento', p: "I saw the apartment on Rua Tupi this morning. The living room is bright, but the kitchen has no window. The neighbors seem nice, but there is a bar downstairs, and it closes at two. The rent is lower than ours, but we would pay for parking. My sister loved it. I liked it, but I want to go back at night before we decide.",
      q: [
        { q: 'O que há no andar de baixo?', o: ['Um bar', 'Um estacionamento', 'Uma padaria'], e: 'The neighbors seem nice, but there is a bar downstairs, and it closes at two.' },
        { q: 'Por que a pessoa quer voltar à noite?', i: 1, f: ['Para verificar o barulho do bar, que fecha às duas'], x: 'Provavelmente para ver se o bar faz barulho, já que ele fecha às duas.', e: 'I liked it, but I want to go back at night before we decide.' },
      ],
    },
    cl: [
      ['gap', 'The hotel is cheap, ___ it is far from the beach.', 'but', 'so', 'or'],
      ['gap', 'The coat is nice, but it is ___ big for me.', 'too', 'to', 'two'],
      ['fix', 'The phone is new, but is slow.', "The phone is new, but it's slow.", 'The phone is new, but it is slow.'],
      ['turn', 'Una as duas ideias com but.', 'The class is difficult. The teacher is great.', 'The class is difficult, but the teacher is great.'],
    ],
    tl: [['O restaurante é caro, mas a comida é ótima.', 'The restaurant is expensive, but the food is great.'], ['Gosto da cor, mas não gosto do tamanho.', "I like the color, but I don't like the size."]],
    w: { c: 'vantagem e limite', i: 'Um amigo quer comprar um celular usado ou um carro velho. Escolha um dos dois, diga duas vantagens e um limite e dê a sua opinião.', f: ['Dizer duas vantagens', 'Dizer um limite', 'Dar a opinião'], x: ["I looked at the old car you want to buy. The engine is strong, and the seats are in good condition. The price is also fair for that model. But I found one problem: there is rust under the back door, and it will get worse. The repair isn't expensive now, but it will be next year. I like the car, but I wouldn't pay the full price. Ask the owner for a discount."] },
    t: [
      { c: 'apartamento', i: 'Descreva o seu quarto ou sala a alguém que vai morar com você: diga uma coisa boa e uma ruim.', f: ['Dizer uma coisa boa', 'Dizer uma coisa ruim'], x: ['The room is big and gets a lot of sun, but the street is noisy in the morning.'] },
      { c: 'técnico · avaliação', i: 'Avalie um aplicativo de mapas: ele é rápido e gratuito, mas gasta muita bateria.', f: ['É rápido', 'É gratuito', 'Gasta muita bateria'], x: ['The map app is fast and free, but it uses a lot of battery.'] },
    ],
  },
  {
    d: 29,
    h: ['Quais são as duas coisas comparadas e em que ponto elas diferem?', 'Palavras curtas mudam no fim. Palavras longas pedem more. A segunda coisa entra depois da palavra de comparação.'],
    ex: 'Adjetivos curtos ganham -er: cheaper, faster. Os longos usam more. Para quantidades, use more e less com than.',
    a: {
      c: 'planos mensais', p: "Gym plans. Basic costs $20 a month and includes the machines only. Plus costs $32 a month and includes classes and the pool. Family includes everything in Plus and costs $50 a month for up to four people, so it's cheaper than Plus if two or more people join. All plans are $5 less if you pay for a full year. Basic has fewer hours: you can't enter after 6 pm.",
      q: [
        { q: 'Que limite de horário tem o plano Basic?', o: ['Não permite entrar depois das 18h', 'Só vale nos fins de semana', 'Não permite entrar de manhã'], e: "Basic has fewer hours: you can't enter after 6 pm." },
        { q: 'Um casal quer aulas e piscina. Que plano sai mais barato? Explique.', i: 1, f: ['O Family', 'Custa 50 dólares para até quatro pessoas, menos que dois planos Plus'], x: 'O Family, porque custa 50 no total, e dois Plus custariam 64.', e: "Family includes everything in Plus and costs $50 a month for up to four people, so it's cheaper than Plus if two or more people join." },
        { q: 'O que muda para quem paga o ano inteiro?', o: ['Cinco dólares a menos', 'Um mês grátis', 'Mais horas de uso'], e: 'All plans are $5 less if you pay for a full year.' },
      ],
    },
    b: {
      c: 'transporte', p: "How do I get to the airport? The bus costs $4 and takes ninety minutes. The train is faster, only thirty-five minutes, but it costs $11. A taxi takes more time than the train in the morning because of traffic, and it's about $40. With three friends and a lot of bags, though, the taxi costs less than four train tickets.",
      q: [
        { q: 'Qual é a opção mais rápida?', o: ['O trem', 'O ônibus', 'O táxi'], e: 'The train is faster, only thirty-five minutes, but it costs $11.' },
        { q: 'Em que situação o táxi compensa? Por quê?', f: ['Quando são quatro pessoas com muitas malas', 'O táxi custa menos que quatro passagens de trem'], x: 'Quando vão quatro pessoas, porque sai mais barato que quatro passagens de trem.', e: 'With three friends and a lot of bags, though, the taxi costs less than four train tickets.' },
      ],
    },
    cl: [
      ['gap', 'This bag is ___ than that one.', 'heavier', 'more heavy', 'heavy'],
      ['gap', 'The red one costs less ___ the blue one.', 'than', 'that', 'then'],
      ['fix', 'My phone is more cheap than yours.', 'My phone is cheaper than yours.'],
      ['turn', 'Diga a mesma coisa começando por The car.', 'The bus is slower than the car.', 'The car is faster than the bus.'],
    ],
    tl: [['Este plano custa menos que o outro.', 'This plan costs less than the other one.', 'This plan is cheaper than the other one.'], ['A viagem de carro é mais longa que a de trem.', 'The car trip is longer than the train trip.', 'The trip by car is longer than the trip by train.']],
    w: { c: 'recomendar o mais econômico', i: 'Uma amiga vai estudar inglês e compara dois cursos. Invente preço e duração dos dois, compare e recomende o mais econômico.', f: ['Comparar o preço dos dois cursos', 'Comparar a duração ou a carga', 'Recomendar o mais econômico'], x: ["Hi, Malu! I compared the two English courses for you. The one downtown costs $60 a month and has two classes a week. The online course costs $45 a month, but it has three shorter classes. The online course is cheaper than the other one, and you get more classes. You also spend less on the bus. I recommend the online course. The downtown course is better only if you want to meet people."] },
    t: [
      { c: 'transporte', i: 'Compare as duas formas de ir ao trabalho: a bicicleta leva 50 minutos e é de graça; o ônibus leva 30 e custa 2 dólares.', f: ['O ônibus é mais rápido: 30 minutos contra 50', 'A bicicleta é mais barata: grátis contra 2 dólares'], x: ['The bus is faster than my bike. It takes 30 minutes, not 50. But the bus costs two dollars, and the bike is free.'] },
      { c: 'técnico · planos', i: 'Recomende a um cliente o plano A: ele custa menos que o B e tem mais espaço.', f: ['Recomendar o plano A', 'Custa menos que o B', 'Tem mais espaço'], x: ['I recommend plan A. It costs less than plan B and has more space.'] },
    ],
  },
  {
    d: 30,
    h: ['O que já está feito e o que ainda vai acontecer?', 'Separe em duas partes. A primeira pede o passado. A segunda pede uma forma de futuro com o prazo.'],
    ex: 'Uma boa atualização separa os tempos: o que aconteceu vai no passado, e o próximo passo vai com I’ll ou I’m going to.',
    a: {
      c: 'conversa sobre viagem', p: "— Hi, Dad! We arrived in Bonito last night. The bus broke down on the way, so we had dinner at a gas station. — Oh no! Are you OK? — Yes, we slept well. This morning, we rented bikes and saw a blue lake. Tomorrow we're going to swim in the river with a guide. — Did you buy water shoes? — Not yet. I'll get them tonight. We'll come home on Monday, not Sunday, because the Sunday bus was full.",
      q: [
        { q: 'Quando eles voltam para casa?', o: ['Na segunda', 'No domingo', 'Amanhã'], e: "We'll come home on Monday, not Sunday, because the Sunday bus was full." },
        { q: 'O que já fizeram hoje e o que está planejado para amanhã?', f: ['Alugaram bicicletas e viram um lago azul', 'Vão nadar no rio com um guia'], x: 'Hoje alugaram bicicletas e viram um lago. Amanhã vão nadar no rio com um guia.', e: "Tomorrow we're going to swim in the river with a guide." },
        { q: 'O que falta comprar?', o: ['Sapatos para a água', 'Passagens', 'Comida'], e: 'Did you buy water shoes?' },
      ],
    },
    b: {
      c: 'técnico · projeto', p: "Project update, Thursday. Yesterday we finished the login page and fixed the problem with accents in names. Livia talked to three users, and two of them didn't understand the word “dashboard,” so we changed it to “home.” Today we didn't write any code because the internet was down. Tomorrow I'll send the new version to the client, and Livia is going to call the third user again.",
      q: [
        { q: 'Que palavra foi trocada por “home”?', o: ['Dashboard', 'Login', 'Client'], e: "Livia talked to three users, and two of them didn't understand the word “dashboard,” so we changed it to “home.”" },
        { q: 'O que a equipe vai fazer amanhã? Diga quem faz o quê.', f: ['Quem escreve vai mandar a versão nova ao cliente', 'Livia vai ligar de novo para o terceiro usuário'], x: 'Quem escreve manda a versão ao cliente, e Livia liga para o terceiro usuário.', e: "Tomorrow I'll send the new version to the client, and Livia is going to call the third user again." },
      ],
    },
    cl: [
      ['gap', 'We ___ the walls yesterday, and tomorrow we will paint the door.', 'painted', 'paint', 'will paint'],
      ['gap', 'I talked to her last week, and I ___ her again next Friday.', 'will call', 'called', 'was calling'],
      ['fix', 'Yesterday I send the photos. Tomorrow I will send the video.', "Yesterday I sent the photos. Tomorrow I'll send the video.", 'Yesterday I sent the photos. Tomorrow I will send the video.'],
      ['turn', 'Troque yesterday por tomorrow e ajuste o verbo, com will.', 'She visited the factory yesterday.', 'She will visit the factory tomorrow.', "She'll visit the factory tomorrow."],
    ],
    tl: [['Ontem compramos as passagens e amanhã vamos reservar o hotel.', "Yesterday we bought the tickets, and tomorrow we're going to book the hotel.", "We bought the tickets yesterday, and we'll book the hotel tomorrow.", "Yesterday we bought the tickets, and tomorrow we'll book the hotel."], ['Falei com o dono e vou te mandar o contrato.', "I talked to the owner, and I'll send you the contract.", "I spoke to the owner, and I'll send you the contract."]],
    w: { c: 'recapitular e combinar', i: 'Você e um amigo organizam uma viagem. Recapitule duas coisas que já foram feitas e combine dois próximos passos, com quem faz cada um.', f: ['Recapitular duas coisas feitas', 'Combinar dois próximos passos', 'Dizer quem faz cada passo'], x: ["Hi, Gabriel! Here is where we are with the trip. Last weekend, I bought the bus tickets, and you found a cheap hostel near the river. I also asked my boss for Friday off, and she said yes. Now we have two things to do. I'll pay for the hostel tomorrow because the price goes up on Thursday. You're going to call the kayak company, right? Please ask about the weather, too. After that, we'll be ready!"] },
    t: [
      { c: 'técnico · projeto', i: 'Escreva a atualização de um projeto: ontem você corrigiu o formulário e hoje à tarde vai testar com dois usuários.', f: ['Corrigiu o formulário ontem', 'Vai testar com dois usuários hoje à tarde'], x: ["I fixed the form yesterday. This afternoon, I'm going to test it with two users."] },
      { c: 'reforma', i: 'Informe o dono da casa: vocês tiraram o piso velho na segunda e vão colocar o novo na semana que vem.', f: ['Tiraram o piso velho na segunda', 'Vão colocar o novo na semana que vem'], x: ["We took out the old floor on Monday, and we'll put in the new one next week."] },
    ],
  },
]
