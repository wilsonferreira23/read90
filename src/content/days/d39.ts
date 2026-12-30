import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 39,
    h: ['Quais são as duas opções e que fato sustenta a sua escolha?', 'Primeiro a comparação, com a segunda opção no lugar certo. Depois o motivo, com sujeito e verbo.'],
    ex: 'Use a forma em -er com adjetivos curtos e more com os longos, sempre com than antes da segunda opção. O motivo vem com because.',
    a: {
      c: 'técnico · ficha de dois notebooks', p: "Which laptop is better for my mother? The Lumo is lighter than the Vega, and its battery lasts eleven hours, three more than the Vega's. The Vega has a larger screen and a louder speaker. It's also $90 cheaper. My mother is 71. She keeps the computer on the kitchen table, always plugged in, and she complains about small letters. So the Vega is more useful than the Lumo for her, even though the reviews prefer the Lumo.",
      q: [
        { q: 'Quanto tempo dura a bateria do Vega?', o: ['Oito horas', 'Onze horas', 'Três horas'], e: "The Lumo is lighter than the Vega, and its battery lasts eleven hours, three more than the Vega's." },
        { q: 'Por que o peso e a bateria não importam para essa mãe?', i: 1, f: ['O computador fica na mesa da cozinha', 'Ele fica sempre ligado na tomada'], x: 'Porque o computador fica parado na mesa e sempre na tomada.', e: 'She keeps the computer on the kitchen table, always plugged in, and she complains about small letters.' },
        { q: 'Que característica do Vega resolve a reclamação dela?', o: ['A tela maior', 'O som mais alto', 'O preço'], e: 'The Vega has a larger screen and a louder speaker.' },
      ],
    },
    b: {
      c: 'opções de curso', p: "I tried two pottery studios this month. Casa de Barro is closer than Forno Alto, and the teacher is more patient. At Forno Alto, the group is smaller, only five people, and you can use the studio on weekends, which is more important to me than a short walk. It costs a bit more than the other one, but the clay is included. I signed up for Forno Alto because I learn better when I can practice alone.",
      q: [
        { q: 'Qual estúdio fica mais perto?', o: ['Casa de Barro', 'Forno Alto', 'Os dois ficam à mesma distância'], e: 'Casa de Barro is closer than Forno Alto, and the teacher is more patient.' },
        { q: 'Que motivo decidiu a escolha?', f: ['A pessoa aprende melhor quando pode praticar sozinha'], x: 'Ela aprende melhor praticando sozinha, e lá pode usar o estúdio no fim de semana.', e: 'I signed up for Forno Alto because I learn better when I can practice alone.' },
      ],
    },
    cl: [
      ['gap', 'This chair is ___ comfortable than that one.', 'more', 'most', 'much'],
      ['gap', 'The second test was ___ than the first.', 'easier', 'more easy', 'easy'],
      ['fix', 'My street is more quiet that yours.', 'My street is quieter than yours.', 'My street is more quiet than yours.'],
      ['turn', 'Acrescente o motivo com because: it has more light.', 'I prefer the big room.', 'I prefer the big room because it has more light.'],
    ],
    tl: [['Este caminho é mais seguro que o outro porque tem mais luz.', 'This path is safer than the other one because it has more light.', 'This route is safer than the other one because it has more light.', 'This way is safer than the other one because it has more light.'], ['O livro é mais interessante que o filme.', 'The book is more interesting than the movie.']],
    w: { c: 'defender uma escolha', i: 'Você precisa escolher entre dois lugares para morar, dois empregos ou dois celulares. Compare as opções em três pontos e defenda a sua escolha.', f: ['Comparar em três pontos', 'Dizer a escolha', 'Defender a escolha com um motivo'], x: ["I have two job offers, and I made my choice last night. The hotel job pays more than the bookstore job, about $200 more each month. It's also closer to my house. However, the hours are worse, because I would work every weekend and some nights. The bookstore is quieter, and the owner is more flexible. I'm studying for an exam in December, so time is more important than money right now. I chose the bookstore because I'll have two free evenings a week. Maybe next year I'll look for something better paid."] },
    t: [
      { c: 'curso', i: 'Recomende a um primo um de dois cursos de violão: o presencial é mais caro que o on-line, mas ele aprende mais rápido com um professor ao lado.', f: ['Recomendar o curso presencial', 'É mais caro que o on-line', 'Motivo: aprende mais rápido com o professor'], x: ["I'd choose the in-person guitar course. It's more expensive than the online one, but you'll learn faster because the teacher is next to you."] },
      { c: 'técnico · monitor', i: 'Explique ao chefe por que o monitor A é melhor que o B para a equipe. Dê dois motivos concretos.', f: ['Dizer que A é melhor que B', 'Dar um primeiro motivo', 'Dar um segundo motivo'], x: ['Monitor A is better than monitor B for our team because it has a bigger screen and uses less energy.'] },
    ],
  },
  {
    d: 40,
    h: ['Você está dando a duração ou o ponto de partida?', 'O verbo liga o passado ao agora. Para duração, uma palavra. Para o momento em que começou, a outra.'],
    ex: 'For vem antes de uma duração: for two years. Since vem antes do início: since 2020. Os dois pedem have ou has com o particípio, porque a situação continua.',
    a: {
      c: 'biografia profissional', p: "Luzia Barros has repaired violins since 1998. She learned the work from her uncle in Recife and opened her own shop when she was 26. She has lived in Curitiba for twelve years, and she has taught at the music school since 2016. Her son Davi has worked with her for two years. “I've had the same tools since the first day,” she says. “I've changed the light bulbs, but not the hammer.”",
      q: [
        { q: 'Há quanto tempo Luzia mora em Curitiba?', o: ['Doze anos', 'Dois anos', 'Desde 1998'], e: 'She has lived in Curitiba for twelve years, and she has taught at the music school since 2016.' },
        { q: 'O que não mudou desde o primeiro dia e o que mudou?', f: ['As ferramentas são as mesmas', 'As lâmpadas mudaram'], x: 'As ferramentas são as mesmas. Só as lâmpadas foram trocadas.', e: "“I've had the same tools since the first day,” she says." },
        { q: 'Desde quando ela dá aulas na escola de música?', o: ['2016', '1998', 'Há dois anos'], e: 'She has lived in Curitiba for twelve years, and she has taught at the music school since 2016.' },
      ],
    },
    b: {
      c: 'técnico · histórico de um serviço', p: "Service history. The online calendar has been down since 9:15 this morning. We have worked on it for three hours, and we have found the cause: a full disk. The calendar hasn't had a problem like this since last October. Your events are safe, because we've made copies every night for six years. The phone app has worked normally since noon. We'll write again at two.",
      q: [
        { q: 'Desde quando o calendário on-line está fora do ar?', o: ['Desde as 9h15', 'Desde o meio-dia', 'Desde outubro'], e: 'The online calendar has been down since 9:15 this morning.' },
        { q: 'Quem usa o calendário deve temer pela perda dos eventos? Por quê?', f: ['Não', 'São feitas cópias toda noite'], x: 'Não, porque há cópias feitas toda noite.', e: "Your events are safe, because we've made copies every night for six years." },
      ],
    },
    cl: [
      ['gap', "I've known her ___ ten years.", 'for', 'since', 'from'],
      ['gap', "He has worked here ___ March.", 'since', 'for', 'during'],
      ['fix', 'I live here since 2015.', "I've lived here since 2015.", 'I have lived here since 2015.', "I've been living here since 2015."],
      ['turn', 'Troque a data de início pela duração: three years.', "She has had that car since 2022.", 'She has had that car for three years.'],
    ],
    tl: [['Moro nesta rua há cinco anos.', "I've lived on this street for five years.", 'I have lived on this street for five years.', "I've been living on this street for five years."], ['Eles são amigos desde a escola.', "They've been friends since school.", 'They have been friends since school.', "They've been friends since high school."]],
    w: { c: 'biografia curta', i: 'Escreva uma pequena biografia sua ou de alguém que você admira, para o site de um grupo. Diga há quanto tempo a pessoa faz algo, desde quando mora em um lugar e um fato do passado com data.', f: ['Dizer há quanto tempo faz algo', 'Dizer desde quando mora em um lugar', 'Contar um fato do passado com data'], x: ["My aunt Odete is a swimming teacher. She has taught children for more than thirty years, and she has worked at the same club since 1994. She was born in Belém, but she has lived in Fortaleza since she got married. In 2010, she started a free class for people over sixty. The class has grown a lot since then: it had four students in the first year, and now it has forty. She has never missed a Monday. She's 68, and she has swum in the ocean every Sunday for ten years. She says that cold water keeps her young."] },
    t: [
      { c: 'técnico · serviço', i: 'Informe um cliente: o site está lento desde ontem à noite, e a equipe trabalha no problema há cinco horas.', f: ['O site está lento desde ontem à noite', 'A equipe trabalha nisso há cinco horas'], x: ['The website has been slow since last night. Our team has worked on the problem for five hours.'] },
      { c: 'consulta médica', i: 'Explique ao médico: você está com dor nas costas há duas semanas e não corre desde o início do mês.', f: ['Dor nas costas há duas semanas', 'Não corre desde o início do mês'], x: ["I've had back pain for two weeks, and I haven't run since the beginning of the month."] },
    ],
  },
  {
    d: 41,
    h: ['A frase diz quando aconteceu ou só que já aconteceu?', 'Sem data, use have e o particípio. Se aparecer uma data ou um momento encerrado, mude para o passado simples.'],
    ex: 'I’ve been to Peru conta uma experiência, sem dizer quando. I went to Peru in May conta um episódio com data. Have não combina com yesterday ou in 2020.',
    a: {
      c: 'entrevista escrita', p: "— You've traveled a lot, Mr. Okada. — Yes, I've been to thirty countries, but I've never been to Africa. — Have you ever been really scared? — Once. In 1987, I got lost in the Andes for two days. I found a small house, and an old man gave me potato soup. I've eaten in famous restaurants since then, but I've never had a better meal. — Have you gone back there? — I went back in 2005. The house wasn't there anymore.",
      q: [
        { q: 'Em que ano ele se perdeu nos Andes?', o: ['1987', '2005', '1978'], e: 'In 1987, I got lost in the Andes for two days.' },
        { q: 'Ele já foi à África? E o que aconteceu quando voltou aos Andes?', f: ['Nunca foi à África', 'A casa não existia mais'], x: 'Ele nunca foi à África. Quando voltou aos Andes, a casa já não estava lá.', e: 'The house wasn\'t there anymore.' },
        { q: 'O que ele considera a melhor refeição da vida?', i: 1, f: ['A sopa de batata do velho nos Andes'], x: 'A sopa de batata que o velho lhe deu.', e: "I've eaten in famous restaurants since then, but I've never had a better meal." },
      ],
    },
    b: {
      c: 'candidatura a voluntário', p: "Dear team, I'd like to help at the animal shelter. I've worked with dogs before: I walked them for a neighbor from 2019 to 2021. I haven't worked with cats, but I've read a lot about them. Last summer, I took a first aid course for animals, and I passed the test. I've also driven a van, so I can help with transport. I've visited your shelter twice, and I loved the garden. Best, Ícaro",
      q: [
        { q: 'O que Ícaro fez no verão passado?', o: ['Um curso de primeiros socorros para animais', 'Passeios com cachorros', 'Uma visita ao abrigo'], e: 'Last summer, I took a first aid course for animals, and I passed the test.' },
        { q: 'O que Ícaro conta sobre gatos? Diga o que ele nunca fez e o que já fez.', f: ['Nunca trabalhou com gatos', 'Leu bastante sobre eles'], x: 'Ele nunca trabalhou com gatos, mas leu muito sobre o assunto.', e: "I haven't worked with cats, but I've read a lot about them." },
      ],
    },
    cl: [
      ['gap', 'I ___ to Salvador in 2021.', 'went', 'have been', 'have gone'],
      ['gap', 'She has never ___ snow.', 'seen', 'saw', 'see'],
      ['fix', 'I have visited my aunt yesterday.', 'I visited my aunt yesterday.'],
      ['turn', 'Tire a data e transforme em experiência, com have.', 'We ate Indian food last week.', "We've eaten Indian food.", 'We have eaten Indian food before.'],
    ],
    tl: [['Já andei a cavalo. Foi em 2018.', "I've ridden a horse. It was in 2018.", "I've ridden a horse before. It was in 2018."], ['Ele nunca comeu sushi.', "He's never eaten sushi.", 'He has never eaten sushi.', "He's never had sushi."]],
    w: { c: 'experiência e episódio', i: 'Um site de viagens pede um perfil de leitor. Conte duas experiências que você já teve, sem data, e um episódio com data e detalhes. Diga também algo que nunca fez.', f: ['Contar duas experiências sem data', 'Contar um episódio com data e detalhes', 'Dizer algo que nunca fez'], x: ["I'm not a professional traveler, but I've had some good adventures. I've slept in a tree house, and I've crossed a river on a wooden raft. I've never been on a plane, though, because all my trips were by bus or boat. My favorite memory is from 2017. In July of that year, I went to a small town in Pará with my father. We arrived during a big party, and there were no free hotels. A family invited us to sleep in hammocks on their porch. We stayed for four days, and we still call them every Christmas."] },
    t: [
      { c: 'viagem', i: 'Um amigo vai a Belo Horizonte. Diga que você já esteve lá duas vezes, que a última foi em março e que a comida foi a melhor parte.', f: ['Já esteve lá duas vezes', 'A última vez foi em março', 'A comida foi a melhor parte'], x: ["I've been to Belo Horizonte twice. The last time was in March. The food was the best part."] },
      { c: 'técnico · experiência', i: 'Em uma entrevista, diga que você já treinou novos funcionários e conte que em 2022 organizou um curso para dez pessoas.', f: ['Já treinou novos funcionários', 'Organizou um curso para dez pessoas em 2022'], x: ["I've trained new employees before. In 2022, I organized a course for ten people."] },
    ],
  },
  {
    d: 42,
    h: ['A ação já terminou, falta acontecer ou continua acontecendo?', 'Uma palavra fica no meio e mostra que terminou. Outra vai ao fim da negativa. A terceira mostra que nada mudou.'],
    ex: 'Already mostra que algo está feito. Yet fecha a negativa ou a pergunta: not yet, ainda não. Still mostra que a situação continua.',
    a: {
      c: 'atualização de pedido', p: "Order update. We've already packed your books, and the painting has already left our store. The lamp hasn't arrived from the factory yet, so we can't send it this week. Have you received the painting? If you haven't, don't worry: the driver is still in your city. We still need your apartment number for the second delivery. You haven't paid for the lamp yet, and you don't have to until it leaves the factory.",
      q: [
        { q: 'Que item ainda não chegou da fábrica?', o: ['A luminária', 'O quadro', 'Os livros'], e: "The lamp hasn't arrived from the factory yet, so we can't send it this week." },
        { q: 'Que informação a loja ainda precisa receber?', f: ['O número do apartamento'], x: 'Falta o número do apartamento.', e: 'We still need your apartment number for the second delivery.' },
        { q: 'O cliente está em dívida com a loja? Explique.', i: 1, f: ['Não, só precisa pagar a luminária quando ela sair da fábrica'], x: 'Não. Ele só precisa pagar quando a luminária sair da fábrica.', e: "You haven't paid for the lamp yet, and you don't have to until it leaves the factory." },
      ],
    },
    b: {
      c: 'mudança de casa', p: "Moving day, 4 pm. Mom, we've already taken the beds and the fridge to the new house. The truck is still here because the sofa doesn't fit through the door. Dad hasn't eaten yet, and he's still trying! We haven't found the box with the plates. Did you already unpack it? The cat is fine. She's still sleeping in your suitcase. The new neighbors have already brought us a pie.",
      q: [
        { q: 'O que o pai ainda está tentando fazer?', o: ['Passar o sofá pela porta', 'Achar a caixa dos pratos', 'Montar as camas'], e: "The truck is still here because the sofa doesn't fit through the door." },
        { q: 'O que já foi levado para a casa nova e o que ainda não foi achado?', f: ['As camas e a geladeira já foram levadas', 'A caixa com os pratos ainda não foi achada'], x: 'Já levaram as camas e a geladeira, mas a caixa dos pratos sumiu.', e: "We haven't found the box with the plates." },
      ],
    },
    cl: [
      ['gap', "The bus hasn't come ___.", 'yet', 'already', 'still'],
      ['gap', "It's midnight, and he is ___ working.", 'still', 'yet', 'ever'],
      ['fix', "I don't have finished yet.", "I haven't finished yet.", 'I have not finished yet.'],
      ['turn', 'Diga que isso já foi feito, com already.', "I haven't called the plumber yet.", "I've already called the plumber.", 'I have already called the plumber.'],
    ],
    tl: [['Já paguei a conta, mas ainda não recebi o recibo.', "I've already paid the bill, but I haven't received the receipt yet.", "I've already paid the bill, but I haven't gotten the receipt yet."], ['Ela ainda mora com os pais.', 'She still lives with her parents.']],
    w: { c: 'esclarecer o que falta', i: 'Você organiza uma festa de formatura e alguém pergunta como está tudo. Diga duas coisas que já estão prontas, duas que ainda faltam e uma que continua sem solução.', f: ['Dizer duas coisas já prontas', 'Dizer duas coisas que ainda faltam', 'Dizer algo que continua sem solução'], x: ["Hi, Jussara! Thanks for asking. We've already rented the hall, and we've already sent all the invitations. Forty people have confirmed. We haven't chosen the music yet, because half the group wants a band and the other half wants a DJ. We haven't paid for the flowers yet, either, but the store will wait until Monday. The biggest problem is still the food. The first company still hasn't answered my emails, and it's three weeks to the party! Do you know a good cook? If you do, please send me the number tonight."] },
    t: [
      { c: 'técnico · correções', i: 'Escreva um status: o erro do menu já foi corrigido, o do login ainda não, e a equipe continua testando.', f: ['O erro do menu já foi corrigido', 'O do login ainda não foi corrigido', 'A equipe continua testando'], x: ["We've already fixed the menu bug, but we haven't fixed the login bug yet. We're still testing."] },
      { c: 'aeroporto', i: 'Avise quem vai buscar você: o avião já pousou, mas a sua mala ainda não apareceu.', f: ['O avião já pousou', 'A mala ainda não apareceu'], x: ["The plane has already landed, but my suitcase hasn't come out yet."] },
    ],
  },
  {
    d: 43,
    h: ['Há uma objeção e uma ideia principal. Qual é qual?', 'Uma palavra une as duas ideias em uma frase só. A outra abre uma nova frase, seguida de vírgula.'],
    ex: 'Although une duas orações na mesma frase e dispensa but. However costuma abrir a frase seguinte, com vírgula depois.',
    a: {
      c: 'opiniões sobre um produto', p: "Review: the Brisa fan. Although it looks cheap, this fan is very well made. I've used it every night for two months. It's strong and almost silent. However, the remote control stopped working after three weeks. The company answered quickly, although I had to send them a video first. They mailed me a new one for free. The cord is too short; however, that's easy to solve with an extension. Four stars.",
      q: [
        { q: 'Que peça parou de funcionar?', o: ['O controle remoto', 'O motor', 'O fio'], e: 'However, the remote control stopped working after three weeks.' },
        { q: 'A aparência do ventilador combina com a qualidade? Explique.', f: ['Não, parece barato', 'Mas é muito bem-feito'], x: 'Não. Ele parece barato, mas é muito bem-feito.', e: 'Although it looks cheap, this fan is very well made.' },
        { q: 'Como foi o atendimento? Diga o que a empresa fez e o que ela exigiu antes.', f: ['Respondeu rápido e mandou um controle novo de graça', 'Exigiu um vídeo antes'], x: 'Foi rápido e trocaram de graça, mas pediram um vídeo antes.', e: 'The company answered quickly, although I had to send them a video first.' },
      ],
    },
    b: {
      c: 'avaliação de filme', p: "“The Last Ferry” is almost three hours long. However, I didn't look at my watch once. Although the story is simple (two brothers try to save their boat), the actors make every scene feel real. The music is beautiful. However, it's so loud in the storm scenes that I missed some of the dialogue. Although critics hated the ending, my whole family stayed in the theater to talk about it. Go, but take a snack.",
      q: [
        { q: 'O filme pareceu longo para quem escreve?', o: ['Não', 'Sim, muito', 'O texto não diz'], e: "However, I didn't look at my watch once." },
        { q: 'Que crítica o autor faz à música?', f: ['É alta demais nas cenas de tempestade e atrapalha ouvir os diálogos'], x: 'Ela fica alta demais nas tempestades e encobre os diálogos.', e: "However, it's so loud in the storm scenes that I missed some of the dialogue." },
      ],
    },
    cl: [
      ['gap', '___ he is rich, he lives in a small house.', 'Although', 'However', 'Because'],
      ['gap', 'The hotel was full. ___, they found us a room.', 'However', 'Although', 'Because'],
      ['fix', 'Although of the rain, we went out.', 'Although it was raining, we went out.', 'Despite the rain, we went out.', 'In spite of the rain, we went out.', 'Although it rained, we went out.'],
      ['turn', 'Una em uma frase com although no começo.', 'The soup is simple. It tastes great.', 'Although the soup is simple, it tastes great.', "Although it's simple, the soup tastes great."],
    ],
    tl: [['Embora estivesse cansada, ela terminou o trabalho.', 'Although she was tired, she finished the work.', 'Although she was tired, she finished the job.', 'She finished the work although she was tired.'], ['O carro é velho. No entanto, funciona bem.', 'The car is old. However, it works well.', 'The car is old. However, it runs well.']],
    w: { c: 'reconhecer uma objeção', i: 'Avalie um produto, livro ou lugar de que você gosta. Reconheça dois pontos fracos e explique por que mesmo assim recomenda.', f: ['Dizer o que está avaliando', 'Reconhecer dois pontos fracos', 'Explicar por que recomenda'], x: ["I've had my coffee grinder for a year, and I want to defend it. Although it's heavy and takes up half of my small kitchen counter, I use it every single morning. It's also noisy. My neighbor once asked me if I was building something at 6 am! However, the coffee tastes much better than before, and the machine is very easy to clean. It cost more than I wanted to pay. However, I don't buy coffee on the street anymore, so I've already saved that money. If you have thick walls and love coffee, I recommend it."] },
    t: [
      { c: 'filme', i: 'Recomende um filme de que os críticos não gostaram. Diga isso e dê o seu motivo.', f: ['Dizer que os críticos não gostaram', 'Recomendar o filme', 'Dar um motivo'], x: ['Although the critics hated it, I recommend this movie because it made me laugh from beginning to end.'] },
      { c: 'técnico · ferramenta', i: 'Avalie um programa para a equipe: ele é difícil no começo. No entanto, economiza duas horas por semana.', f: ['É difícil no começo', 'Economiza duas horas por semana'], x: ['The program is hard to learn at first. However, it saves us two hours a week.'] },
    ],
  },
  {
    d: 44,
    h: ['De que pessoa ou coisa exatamente você está falando?', 'Depois do nome, coloque a palavra que liga a descrição e, em seguida, o verbo que combina com esse nome.'],
    ex: 'Who liga uma descrição a uma pessoa e that liga a uma coisa. O verbo concorda com o nome anterior: a woman who speaks, people who speak.',
    a: {
      c: 'catálogo de serviços', p: "Who can help you? Marta is the person who repairs clothes, but she doesn't work with leather. For shoes and bags that need new leather, talk to Mr. Pinho. We also have a tailor who makes suits, and he needs three weeks. The service that most customers choose is the express repair: small jobs that take less than an hour. People who leave their items for more than sixty days pay a storage fee.",
      q: [
        { q: 'Quem conserta uma bolsa de couro?', o: ['O senhor Pinho', 'Marta', 'O alfaiate'], e: 'For shoes and bags that need new leather, talk to Mr. Pinho.' },
        { q: 'O que é o serviço expresso?', f: ['Consertos pequenos que levam menos de uma hora'], x: 'São consertos pequenos, feitos em menos de uma hora.', e: 'The service that most customers choose is the express repair: small jobs that take less than an hour.' },
        { q: 'Quem paga taxa de armazenamento?', o: ['Quem deixa o item por mais de 60 dias', 'Quem pede um terno', 'Quem usa o serviço expresso'], e: 'People who leave their items for more than sixty days pay a storage fee.' },
      ],
    },
    b: {
      c: 'identificar um participante', p: "Hi! I met someone at the bird-watching group who might help you. She's the woman who was wearing a green raincoat, not the one who had the telescope. She works for a magazine that publishes nature photos. She told me about a contest that accepts pictures from beginners. The photo that won last year was taken with a phone! I don't remember her name, but Paulo, who organizes the group, has everyone's email.",
      q: [
        { q: 'Como reconhecer a mulher certa na descrição?', o: ['Usava uma capa de chuva verde', 'Tinha um telescópio', 'Organizava o grupo'], e: "She's the woman who was wearing a green raincoat, not the one who had the telescope." },
        { q: 'Como conseguir o contato dela?', f: ['Pedir a Paulo'], x: 'Falando com o Paulo, que organiza o grupo e tem os e-mails.', e: "I don't remember her name, but Paulo, who organizes the group, has everyone's email." },
      ],
    },
    cl: [
      ['gap', 'The man ___ lives upstairs plays the drums.', 'who', 'what', 'where'],
      ['gap', 'I want a bag ___ has two pockets.', 'that', 'who', 'what'],
      ['fix', 'I know a girl who speak Japanese.', 'I know a girl who speaks Japanese.'],
      ['turn', 'Una em uma frase com who.', 'I have a friend. She sells honey.', 'I have a friend who sells honey.'],
    ],
    tl: [['Preciso de uma mesa que caiba na varanda.', 'I need a table that fits on the balcony.', 'I need a table that fits on the porch.'], ['A professora que me ajudou se aposentou.', 'The teacher who helped me retired.', 'The teacher who helped me has retired.']],
    w: { c: 'especificar o que quer', i: 'Você procura alguém para dividir um apartamento ou cuidar do seu cachorro. Escreva um anúncio: diga que pessoa procura, com duas características, e descreva o lugar ou a tarefa.', f: ['Dizer que pessoa procura', 'Dar duas características da pessoa', 'Descrever o lugar ou a tarefa'], x: ["I'm looking for someone who can take care of my dog for ten days in January. Bolota is an old dog that sleeps most of the day, so this isn't hard work. I need a person who has a yard and who doesn't have cats, because Bolota hates them. He takes a pill that you have to hide in his food every morning. The person who took care of him last year moved to another city, but you can call her and ask about him. I'll pay $20 a day and bring all the food that he needs. If you're interested, please send me a message."] },
    t: [
      { c: 'evento', i: 'Descreva para a segurança uma pessoa perdida: um senhor que usa bengala e que perdeu a esposa na multidão.', f: ['Um senhor que usa bengala', 'Perdeu a esposa na multidão'], x: ["We're helping an older man who walks with a cane. He's the one who lost his wife in the crowd."] },
      { c: 'técnico · compra', i: 'Peça uma impressora ao setor de compras: você quer uma que imprima dos dois lados e que funcione sem fio.', f: ['Imprime dos dois lados', 'Funciona sem fio'], x: ['I need a printer that prints on both sides and works without a cable.', 'I need a wireless printer that prints on both sides.'] },
    ],
  },
  {
    d: 45,
    h: ['A recomendação depende do que a pessoa precisa. Qual é essa necessidade?', 'Declare a condição, ponha vírgula e só então indique a escolha.'],
    ex: 'Em uma recomendação condicional, diga primeiro a necessidade e depois a escolha: If you need speed, take the train. Assim o leitor decide pelo próprio caso.',
    a: {
      c: 'técnico · comparativo de ferramentas', p: "Which note-taking tool should you choose? If you write long texts, choose Pena, because it has the best editor. If you work with a team, Pena isn't ideal: only one person can edit at a time. In that case, choose Grupo. If you're often without internet, avoid Grupo and use Pena or plain paper. If price is your main concern, both have free versions, but Grupo's allows only three projects. We use Grupo at work and paper at home.",
      q: [
        { q: 'Que ferramenta serve para quem trabalha em equipe?', o: ['Grupo', 'Pena', 'Papel'], e: 'In that case, choose Grupo.' },
        { q: 'Uma jornalista viaja muito, fica sem internet e escreve textos longos. O que você recomenda e por quê?', i: 1, f: ['Pena', 'Funciona sem internet ou é o melhor para textos longos'], x: 'O Pena, porque tem o melhor editor para textos longos e funciona sem internet.', e: "If you're often without internet, avoid Grupo and use Pena or plain paper." },
        { q: 'Que limite tem a versão gratuita do Grupo?', o: ['Três projetos', 'Três pessoas', 'Um editor por vez'], e: "If price is your main concern, both have free versions, but Grupo's allows only three projects." },
      ],
    },
    b: {
      c: 'itinerário', p: "Three ways to cross the bay. If you have a car, take the bridge, but not between five and seven, because the traffic is terrible. If you travel with a bike, take the slow boat: the fast one doesn't accept them. If you're in a hurry and only have a backpack, the fast boat is perfect. It takes twelve minutes. If you get seasick, forget both boats and take the bus. It's boring, but your stomach will thank you.",
      q: [
        { q: 'Que transporte não aceita bicicleta?', o: ['O barco rápido', 'O barco lento', 'O ônibus'], e: "If you travel with a bike, take the slow boat: the fast one doesn't accept them." },
        { q: 'Para quem o texto recomenda o ônibus e por quê?', f: ['Para quem enjoa no mar'], x: 'Para quem fica enjoado em barco.', e: 'If you get seasick, forget both boats and take the bus.' },
      ],
    },
    cl: [
      ['gap', 'If you ___ quiet, choose the room at the back.', 'need', 'will need', 'needed'],
      ['gap', 'If money is a problem, ___ the free course.', 'take', 'taking', 'to take'],
      ['fix', 'If you like fish, you will to try this place.', "If you like fish, try this place.", 'If you like fish, you should try this place.', 'If you like fish, you will like this place.'],
      ['turn', 'Junte a condição e a recomendação com if.', 'You want a view. Ask for the tenth floor.', 'If you want a view, ask for the tenth floor.', 'Ask for the tenth floor if you want a view.'],
    ],
    tl: [['Se você tiver pouco tempo, visite só o jardim.', 'If you have little time, visit only the garden.', "If you don't have much time, just visit the garden.", "If you don't have much time, visit only the garden."], ['Se o conforto for importante, fique no hotel.', 'If comfort is important, stay at the hotel.', 'If comfort is important to you, stay at the hotel.']],
    w: { c: 'recomendar sob condição', i: 'Uma família vai visitar a sua cidade e pergunta onde ficar e como se locomover. Faça duas recomendações que dependam de condições diferentes e explique o motivo de cada uma.', f: ['Recomendar algo sob uma primeira condição', 'Recomendar algo sob uma segunda condição', 'Explicar o motivo de cada uma'], x: ["Hello! I'm glad you're coming. The right place depends on what you want to do. If your kids want to swim every day, stay near the north beach, because the water is calm and there are lifeguards. If you prefer museums and restaurants, stay in the old town. You can walk everywhere, and it's lively at night, but it's also noisier. You don't need a car if you stay in the old town. If you choose the beach, rent one, because the last bus leaves at eight and taxis are expensive. If you tell me your dates, I'll check the prices for you."] },
    t: [
      { c: 'itinerário', i: 'Oriente um turista que vai ao aeroporto: se tiver muitas malas, deve pegar um táxi; se quiser economizar, deve pegar o ônibus 12.', f: ['Com muitas malas, táxi', 'Para economizar, ônibus 12'], x: ['If you have a lot of bags, take a taxi. If you want to save money, take bus 12.'] },
      { c: 'técnico · suporte', i: 'Um cliente quer mandar um vídeo. Recomende um link se o vídeo for grande e e-mail se for curto.', f: ['Vídeo grande: link', 'Vídeo curto: e-mail'], x: ['If the video is large, send us a link. If it is short, you can send it by email.'] },
    ],
  },
]
