import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 68,
    h: ['Isso é real agora ou é só imaginação?', 'A condição imaginada usa uma forma que parece passado. O resultado leva o auxiliar hipotético.'],
    ex: 'If I had fala de algo que não é verdade agora, embora use a forma do passado. O resultado leva would, e nunca vem depois de if.',
    a: {
      c: 'dilema de orçamento', p: "Our community garden has $900 left for this year, and we can't agree on how to use it. If we bought a water tank, we would save about $40 a month, and the plants would survive the dry season. However, we'd have nothing left for tools, and half of ours are broken. If we chose the tools, more people could work at the same time. We'd still depend on the city's water, though, and last August it was cut off for nine days.\n\nMr. Amaro has another idea. If we rented one corner of the garden to the school, it would pay for the tools by itself. The teachers would love it, but some members wouldn't. “If I were younger,” he said, “I'd build the tank myself.”",
      q: [
        { q: 'Quanto o reservatório economizaria por mês?', o: ['40 dólares', '900 dólares', '9 dólares'], e: 'If we bought a water tank, we would save about $40 a month, and the plants would survive the dry season.' },
        { q: 'O grupo já comprou o reservatório? Que forma do texto mostra isso?', i: 1, f: ['Não comprou, é uma hipótese', 'O texto usa if com would'], x: 'Não. É só uma hipótese, porque o texto usa “if we bought” e “would save”.', e: 'If we bought a water tank, we would save about $40 a month, and the plants would survive the dry season.' },
        { q: 'Qual é a ideia do senhor Amaro e que resistência ela teria?', f: ['Alugar um canto da horta para a escola e pagar as ferramentas com isso', 'Alguns membros não gostariam'], x: 'Alugar um canto para a escola, o que pagaria as ferramentas. Alguns membros não gostariam.', e: "The teachers would love it, but some members wouldn't." },
      ],
    },
    b: {
      c: 'viagem ideal', p: "If I could take any trip, I wouldn't choose Paris or New York. I'd take a cargo ship from Santos to Hamburg. It would last about three weeks. There would be no Wi-Fi, no shows and no shops, only the ocean and a small library. My wife says she'd go crazy after two days. If she came with me, I'd have to bring a lot of card games.\n\nIn real life, I get seasick on the ferry to Niterói, and I can't take three weeks off. So I bought a book about ships instead. It cost me twelve dollars, and I read it in the bathtub.",
      q: [
        { q: 'O que o autor fez de verdade?', o: ['Comprou um livro sobre navios', 'Viajou para Hamburgo', 'Foi a Paris'], e: 'So I bought a book about ships instead.' },
        { q: 'Que dois obstáculos reais impedem a viagem?', f: ['Ele enjoa até na balsa', 'Não pode tirar três semanas de folga'], x: 'Ele enjoa no mar e não consegue três semanas de folga.', e: "In real life, I get seasick on the ferry to Niterói, and I can't take three weeks off." },
      ],
    },
    cl: [
      ['gap', 'If I ___ a car, I would drive to work.', 'had', 'have', 'would have'],
      ['gap', 'If she lived here, we ___ see her more often.', 'would', 'will', 'did'],
      ['fix', 'If I would be rich, I would buy an island.', 'If I were rich, I would buy an island.', "If I was rich, I'd buy an island.", "If I were rich, I'd buy an island."],
      ['turn', 'Transforme em hipótese irreal, com if e would.', "I don't have time, so I don't cook.", 'If I had time, I would cook.', "If I had time, I'd cook."],
    ],
    tl: [['Se eu morasse perto da praia, nadaria todos os dias.', 'If I lived near the beach, I would swim every day.', "If I lived near the beach, I'd swim every day.", "I'd swim every day if I lived near the beach."], ['O que você faria se perdesse o passaporte?', 'What would you do if you lost your passport?']],
    w: { c: 'escolha hipotética', i: 'Imagine que você recebeu dinheiro para melhorar o seu bairro, mas só pode escolher um projeto. Diga o que faria, o que mudaria, por que não escolheria a outra opção e qual seria o risco.', f: ['Dizer o que faria', 'Dizer o que mudaria', 'Explicar por que não escolheria outra opção', 'Dizer um risco'], x: ["If someone gave me $20,000 to improve my neighborhood, I would put lights on the path between the bus stop and the school. It's only three hundred meters long, but it's completely dark after six. Many teenagers study at night, and most of them take a longer way home because they're afraid.\n\nIf the path had lights, students would save fifteen minutes every evening, and parents would sleep better. The lady who sells popcorn at the bus stop would probably sell more, too.\n\nSome of my neighbors would prefer a new soccer field. I love soccer, and I understand them. However, we already have a field two streets away. It isn't beautiful, but it works. Nobody has another safe path.\n\nOf course, there would be a risk. If the city didn't take care of the lights, they would break in a few months, and we'd be in the dark again. That's why I wouldn't spend all the money at once. I'd keep about $3,000 for repairs and choose lamps that use energy from the sun."] },
    t: [
      { c: 'viagem ideal', i: 'Conte a um amigo que viagem você faria se tivesse três meses livres e quem você levaria.', f: ['Dizer que viagem faria', 'Dizer quem levaria'], x: ["If I had three free months, I'd travel around South America by train, and I'd take my best friend with me."] },
      { c: 'técnico · hipótese', i: 'Explique à equipe o que aconteceria se o servidor parasse hoje: os clientes não conseguiriam comprar e vocês perderiam os pedidos da tarde.', f: ['Os clientes não conseguiriam comprar', 'Perderiam os pedidos da tarde'], x: ["If the server stopped today, customers wouldn't be able to buy anything, and we would lose this afternoon's orders."] },
    ],
  },
  {
    d: 69,
    h: ['O que você prefere e o que aceita perder em troca?', 'A preferência vem com o verbo na forma básica, sem to. Depois, a palavra de concessão introduz o que você aceita.'],
    ex: 'I’d rather é I would rather, e o verbo seguinte vem sem to: I’d rather walk. Even if apresenta uma desvantagem que não muda a escolha.',
    a: {
      c: 'comparação de serviços', p: "I tried three ways of getting my groceries. The big supermarket delivers in two hours and charges nothing, but its fruit is often green or bruised, and you can't complain to anyone. The farm box comes only on Wednesdays. You don't choose what's inside, so last week I got four kilos of beets. The street market is cheap and fun, but it takes my whole Saturday morning.\n\nIn the end, I'd rather have the farm box, even if it means eating beets for a week. I'd rather support a family I know than save eleven dollars. My husband doesn't agree: he'd rather choose his own tomatoes, even if he has to wake up at six. So now he goes to the market, and I sleep.",
      q: [
        { q: 'Em que dia chega a caixa da fazenda?', o: ['Quarta', 'Sábado', 'Todos os dias'], e: 'The farm box comes only on Wednesdays.' },
        { q: 'De que duas coisas a autora aceita abrir mão ao escolher a caixa?', f: ['De escolher o que vem dentro', 'De economizar onze dólares'], x: 'De escolher os produtos e de economizar onze dólares.', e: "I'd rather support a family I know than save eleven dollars." },
        { q: 'O que o marido prefere e que custo ele aceita?', f: ['Prefere escolher os próprios tomates na feira', 'Aceita acordar às seis'], x: 'Prefere escolher os tomates na feira, mesmo tendo de acordar às seis.', e: "My husband doesn't agree: he'd rather choose his own tomatoes, even if he has to wake up at six." },
      ],
    },
    b: {
      c: 'escolher um local de trabalho', p: "Dear Lorenzo,\n\nThank you for offering me two places to work. The downtown office is modern, close to my house and has a good kitchen. The old warehouse is an hour away, and it has only two windows. Still, I'd rather work at the warehouse, even if I spend more time on the train.\n\nThe reason is simple: I design furniture, and I need to touch the wood and talk to the people who cut it. Downtown, I would only see pictures. I'd rather be cold and useful than comfortable and blind!\n\nI have one request. I'd rather not travel every day. Could I work from home on Mondays, when the machines are off?",
      q: [
        { q: 'Que lugar a pessoa escolheu?', o: ['O galpão antigo', 'O escritório do centro', 'A casa dela, todos os dias'], e: "Still, I'd rather work at the warehouse, even if I spend more time on the train." },
        { q: 'Que motivo profissional sustenta a escolha?', f: ['Desenha móveis e precisa tocar a madeira e falar com quem a corta'], x: 'Ela projeta móveis e precisa do contato com a madeira e com quem corta.', e: 'The reason is simple: I design furniture, and I need to touch the wood and talk to the people who cut it.' },
      ],
    },
    cl: [
      ['gap', "I'd rather ___ at home tonight.", 'stay', 'to stay', 'staying'],
      ['gap', "I don't mind the rain. I'll go with you ___ it rains.", 'even if', 'unless', 'because of'],
      ['fix', "I'd rather to take the train.", "I'd rather take the train.", 'I would rather take the train.'],
      ['turn', 'Diga a preferência com I’d rather … than.', 'I prefer tea to coffee.', "I'd rather have tea than coffee.", "I'd rather drink tea than coffee."],
    ],
    tl: [['Prefiro esperar, mesmo que demore uma hora.', "I'd rather wait, even if it takes an hour.", "I'd rather wait even if it takes one hour."], ['Ela prefere viajar sozinha.', "She'd rather travel alone.", 'She would rather travel alone.']],
    w: { c: 'do que abriria mão', i: 'Você pode escolher entre dois empregos ou duas casas. Diga qual prefere, de que abriria mão, o que não aceitaria perder e em que caso mudaria de ideia.', f: ['Dizer a preferência', 'Dizer de que abriria mão', 'Dizer o que não aceitaria perder', 'Dizer em que caso mudaria de ideia'], x: ["We have to leave our apartment in June, and we've found two houses. One is new, with three bathrooms and a garage, but it's in a closed neighborhood far from everything. The other is seventy years old and has only one bathroom, but it's on a street full of life, next to my mother's building.\n\nI'd rather live in the old house, even if we have to wait for the shower every morning. I'd also give up the garage. We could sell the car, because we'd be able to walk to work and to the kids' school. Honestly, I'd rather hear neighbors laughing than have a perfect lawn.\n\nThere's one thing that I wouldn't give up: a room with a door that closes. I work at home two days a week, and I can't do it in the kitchen.\n\nI'd change my mind only if the engineer found a serious problem in the roof. A new roof would cost more than we have. If that happened, we'd take the new house and visit my mother on weekends."] },
    t: [
      { c: 'local de trabalho', i: 'Diga ao gerente que você prefere trabalhar cedo, mesmo que o escritório esteja frio. Dê um motivo.', f: ['Prefere trabalhar cedo', 'Mesmo que o escritório esteja frio', 'Dar um motivo'], x: ["I'd rather start early, even if the office is cold, because it's quiet and I can concentrate."] },
      { c: 'técnico · escolha', i: 'Explique que vocês preferem um programa simples, mesmo que ele tenha menos funções, porque a equipe é pequena.', f: ['Preferem um programa simples', 'Mesmo que tenha menos funções', 'Motivo: a equipe é pequena'], x: ["We'd rather have a simple program, even if it has fewer features, because our team is small."] },
    ],
  },
  {
    d: 70,
    h: ['O texto prova isso ou só afirma?', 'Diga quem afirma e o que afirma. Depois, em contraste, diga que prova aparece ou falta.'],
    ex: 'Claims indica que alguém afirma algo, sem garantir que é verdade. Shows indica que há dados. Diga sempre o que falta para acreditar.',
    a: {
      c: 'texto de divulgação', p: "SLEEPWELL TEA: Wake up a new person!\n\nMore than 10,000 people have already changed their nights with SleepWell. Our tea is made from five natural plants and contains no caffeine. In a study with 24 adults, those who drank SleepWell for two weeks fell asleep nine minutes faster, on average, than before. “I feel twenty years younger!” says Dirceu, 58. Doctors recommend a good night's sleep for a healthy heart. SleepWell: science in a cup.\n\nSmall print: the study was paid for by SleepWell. Participants also stopped using their phones after nine o'clock. No comparison group was used.",
      q: [
        { q: 'O que o estudo mediu, em números?', o: ['Nove minutos a menos para dormir', 'Vinte anos a menos', 'Dez mil noites melhores'], e: 'In a study with 24 adults, those who drank SleepWell for two weeks fell asleep nine minutes faster, on average, than before.' },
        { q: 'Por que não dá para saber se o efeito veio do chá? Diga o que mais mudou para os participantes e o que faltou no estudo.', i: 1, f: ['Os participantes também pararam de usar o celular à noite', 'Não havia grupo de comparação'], x: 'Porque eles também largaram o celular depois das nove, e não havia grupo de comparação.', e: "Participants also stopped using their phones after nine o'clock." },
        { q: 'Os médicos recomendam o chá? O que o texto realmente diz?', f: ['Não, eles recomendam uma boa noite de sono', 'O texto não diz que recomendam o produto'], x: 'Não. O texto só diz que médicos recomendam dormir bem.', e: "Doctors recommend a good night's sleep for a healthy heart." },
        { q: 'Que informação põe em dúvida a independência do estudo?', o: ['Foi pago pela própria empresa', 'Durou duas semanas', 'Tinha só adultos'], e: 'Small print: the study was paid for by SleepWell.' },
      ],
    },
    b: {
      c: 'opinião de usuário', p: "“This is the worst backpack ever made,” writes a user called Trilheiro88. “Everyone knows that the brand is terrible. I bought it in March. By May, the left strap had come off twice, and I had to carry it in my arms for six kilometers. The store repaired it once for free. The zipper is excellent, I admit. They only care about money.”\n\nIf we separate the feelings from the facts, two things remain: the strap broke twice in about two months, and the store repaired it once. “Everyone knows” isn't evidence. Still, a photo of the broken strap is attached, and three other people report the same problem with the left side. That's worth knowing before you buy.",
      q: [
        { q: 'Que parte da mochila o usuário elogia?', o: ['O zíper', 'A alça', 'O preço'], e: 'The zipper is excellent, I admit.' },
        { q: 'Que duas evidências apoiam a reclamação sobre a alça?', f: ['Há uma foto da alça quebrada', 'Três outras pessoas relatam o mesmo problema'], x: 'Uma foto da alça quebrada e mais três relatos do mesmo defeito.', e: 'Still, a photo of the broken strap is attached, and three other people report the same problem with the left side.' },
      ],
    },
    cl: [
      ['gap', 'The company ___ that its soap is the best, but it gives no proof.', 'claims', 'shows', 'proves'],
      ['gap', 'The graph ___ that sales fell in June.', 'shows', 'show', 'showing'],
      ['fix', 'The ad claims that the car use less gas.', 'The ad claims that the car uses less gas.', 'The ad claims the car uses less gas.'],
      ['turn', 'Troque says por um verbo que mostre que falta prova.', 'The seller says the watch is gold.', 'The seller claims the watch is gold.', 'The seller claims that the watch is gold.'],
    ],
    tl: [['O anúncio diz que o creme funciona, mas não mostra provas.', 'The ad claims that the cream works, but it shows no evidence.', "The ad claims the cream works, but it doesn't show any evidence.", "The ad claims that the cream works, but it doesn't show any proof."], ['Os dados mostram que menos pessoas fumam hoje.', 'The data shows that fewer people smoke today.', 'The data show that fewer people smoke today.', 'The data shows that fewer people smoke now.']],
    w: { c: 'alegação e suporte', i: 'Um curso anuncia: “Speak English in 30 days! 95% of our students love it. Taught by experts.” Escreva a um amigo que quer se inscrever: diga o que o anúncio alega, o que ele não prova, que perguntas fazer e qual é a sua recomendação.', f: ['Dizer o que o anúncio alega', 'Dizer o que ele não prova', 'Sugerir perguntas', 'Dar uma recomendação'], x: ["Hi, Rogério,\n\nI read the ad you sent me, and I think you should be careful. It claims three things, but it doesn't really prove any of them.\n\nFirst, it says that you'll speak English in 30 days. What does “speak” mean? After a month, you might be able to order food, but the ad seems to promise much more. It gives no examples of what students can actually do at the end.\n\nThe number looks serious: 95% of students love the course. However, the ad doesn't say how many people answered or who asked them. If only twenty students replied, and they were the ones who finished, the number tells us very little. People can also love a course and learn nothing!\n\nFinally, “experts” is an empty word without names.\n\nBefore you pay, ask them for a free class, the names of the teachers and the number of students who gave up last year. If they answer clearly, that's a good sign. If they don't, I'd look for another course. I wouldn't pay for all three months now, even with the discount."] },
    t: [
      { c: 'opinião', i: 'Um conhecido diz que o restaurante novo é “o mais sujo da cidade”, mas nunca foi lá. Escreva o que ele alega e por que isso não é prova.', f: ['Dizer o que ele alega', 'Dizer que ele nunca foi lá, portanto não é prova'], x: ["He claims that the new restaurant is the dirtiest in town, but he has never been there, so that isn't evidence."] },
      { c: 'técnico · avaliação', i: 'Resuma para a chefe: o fabricante diz que o programa é duas vezes mais rápido, mas o teste de vocês mostrou só 10% de diferença.', f: ['O fabricante alega ser duas vezes mais rápido', 'O teste mostrou 10% de diferença'], x: ['The company claims that the program is twice as fast, but our test showed a difference of only 10 percent.'] },
    ],
  },
  {
    d: 71,
    h: ['Isso é a sua opinião ou é o que a fonte diz?', 'Abra com a fonte, ponha vírgula e conte a ideia principal com as suas palavras.'],
    ex: 'According to apresenta a fonte. Um resumo fiel traz a ideia principal e o apoio, sem acrescentar a sua opinião nem copiar frases inteiras.',
    a: {
      c: 'artigo curto sobre música', p: "Why old songs stay with us\n\nAsk people over sixty to name their favorite song, and most will choose one from when they were between fifteen and twenty-five. Researchers call this the “reminiscence bump.” Songs from those years are connected to first loves, first jobs and close friends, so the brain stores them with strong emotions.\n\nThe effect can be useful. In some care homes, nurses play music from the patients' youth before meals. According to the staff at one home in Porto Alegre, patients who hear these songs eat better and talk more. The researchers warn, however, that music doesn't cure memory loss. The improvement lasts for minutes, not days. And it doesn't work with just any old song: it has to be one that mattered to that person.",
      q: [
        { q: 'De que fase da vida costuma ser a música favorita das pessoas com mais de sessenta anos?', o: ['Entre 15 e 25 anos', 'A infância', 'Depois dos sessenta'], e: 'Ask people over sixty to name their favorite song, and most will choose one from when they were between fifteen and twenty-five.' },
        { q: 'Por que essas canções ficam na memória?', f: ['Estão ligadas a emoções fortes, como primeiros amores, empregos e amigos'], x: 'Porque se ligam a momentos de emoção forte, como o primeiro amor e o primeiro emprego.', e: 'Songs from those years are connected to first loves, first jobs and close friends, so the brain stores them with strong emotions.' },
        { q: 'Um resumo que diga “music cures memory loss” é fiel ao artigo? O que os pesquisadores dizem sobre a cura e sobre a duração do efeito?', i: 1, f: ['Não, os pesquisadores avisam que a música não cura', 'O efeito dura minutos'], x: 'Não é fiel. O artigo diz que a música não cura e que a melhora dura minutos.', e: "The researchers warn, however, that music doesn't cure memory loss." },
        { q: 'Quem diz que os pacientes comem melhor?', o: ['A equipe de uma casa em Porto Alegre', 'Os pesquisadores', 'Os pacientes'], e: 'According to the staff at one home in Porto Alegre, patients who hear these songs eat better and talk more.' },
      ],
    },
    b: {
      c: 'técnico · nota técnica', p: "Technical note: storing batteries at home\n\nLoose batteries can start a fire when their ends touch metal, such as coins or keys. This risk is higher with nine-volt batteries, because both ends are on the same side. Between 2018 and 2022, the fire department of our state recorded 61 fires caused by batteries in kitchen drawers.\n\nKeep batteries in their original box or cover the ends with tape. Don't put them in the fridge: the cold doesn't make modern batteries last longer, and the water can damage them. Never mix old and new batteries in the same device. Used batteries should go to a collection point, not to the kitchen trash. Most supermarkets have one near the entrance.",
      q: [
        { q: 'Por que as baterias de nove volts são mais perigosas?', o: ['Os dois polos ficam do mesmo lado', 'Elas são mais pesadas', 'Elas duram menos'], e: 'This risk is higher with nine-volt batteries, because both ends are on the same side.' },
        { q: 'Resuma as recomendações: o que fazer e o que não fazer com as pilhas guardadas?', f: ['Guardar na caixa original ou cobrir os polos com fita', 'Não colocar na geladeira'], x: 'Guardar na caixa ou com fita nos polos, e nunca na geladeira.', e: 'Keep batteries in their original box or cover the ends with tape.' },
      ],
    },
    cl: [
      ['gap', '___ to the report, the river is cleaner today.', 'According', 'Accord', 'Agree'],
      ['gap', 'A good summary gives the main idea ___ adding your opinion.', 'without', 'and', 'by'],
      ['fix', 'According the author, cats sleep sixteen hours a day.', 'According to the author, cats sleep sixteen hours a day.'],
      ['turn', 'Mostre a fonte com according to.', 'The museum says that the statue is a copy.', 'According to the museum, the statue is a copy.'],
    ],
    tl: [['Segundo o jornal, a ponte vai abrir em maio.', 'According to the newspaper, the bridge will open in May.', 'According to the paper, the bridge will open in May.'], ['De acordo com o estudo, poucos alunos leem à noite.', 'According to the study, few students read at night.']],
    w: { c: 'resumo fiel', i: 'Resuma o artigo sobre música para alguém que não o leu. Diga a fonte, a ideia principal, dois apoios e o limite apontado pelos pesquisadores. Não dê a sua opinião.', s: "Why old songs stay with us: most people over sixty choose a favorite song from when they were 15 to 25. These songs are linked to strong emotions. Some care homes play them before meals; staff at one home say patients eat better and talk more. Researchers warn that music doesn't cure memory loss: the effect lasts minutes, and the song has to matter to the person.", f: ['Dizer a fonte', 'Dar a ideia principal', 'Dar dois apoios', 'Dizer o limite apontado'], x: ["The article “Why old songs stay with us” explains why older people often prefer the music of their youth. According to the text, most people over sixty choose a favorite song from the time when they were between fifteen and twenty-five years old. Researchers have a name for this: the “reminiscence bump.” They say that these songs stay with us because they're connected to important moments, such as a first love or a first job, and the brain keeps strong emotions for a long time.\n\nThe article also describes a practical use. In some care homes, nurses play songs from the patients' youth before meals. According to the staff at one of these homes, the patients eat better and talk more when they hear the music.\n\nHowever, the researchers point out two limits. Music doesn't cure memory loss, and the improvement lasts for only a few minutes. In addition, the song has to be important to that person. An old song that means nothing to the patient doesn't have the same effect."] },
    t: [
      { c: 'técnico · nota técnica', i: 'Resuma em duas frases a nota sobre pilhas: segundo os bombeiros, houve 61 incêndios em cinco anos, e a nota recomenda cobrir os polos com fita.', f: ['Fonte: os bombeiros', '61 incêndios em cinco anos', 'Recomendação de cobrir os polos com fita'], x: ['According to the fire department, batteries caused 61 fires in five years. The note recommends covering the ends with tape.'] },
      { c: 'conversa em família', i: 'Conte à sua irmã o que o médico disse, sem acrescentar a sua opinião: a avó está melhor, mas precisa ficar no hospital até quinta.', f: ['Fonte: o médico', 'A avó está melhor', 'Precisa ficar no hospital até quinta'], x: ['According to the doctor, Grandma is better, but she has to stay in the hospital until Thursday.'] },
    ],
  },
  {
    d: 72,
    h: ['Em que as duas fontes concordam e onde elas se separam?', 'Una o ponto em comum em uma frase. Depois contraste as duas em outra, dizendo quem afirma cada coisa.'],
    ex: 'Both junta duas fontes que concordam. While contrasta as duas na mesma frase. Only mostra que só uma delas cita o ponto.',
    a: {
      c: 'duas avaliações divergentes', p: "Review by Anita: “Pousada do Vale is a dream. We were given a warm welcome and a homemade cake. The room was small but spotless. Breakfast was so good that we skipped lunch. The river sang us to sleep. The road up is steep, so rent a strong car. Five stars!”\n\nReview by Gérson: “The owners are kind, and the place is very clean. But nobody told us about the noise! The river runs under the bedroom window, and I didn't sleep for two nights. There's no phone signal, either, which was a problem because I was waiting for news from work. The road is dangerous after dark. Good breakfast. Two stars.”",
      q: [
        { q: 'Além da estrada, em que os dois concordam? Cite três pontos.', f: ['Os donos são simpáticos', 'O lugar é limpo', 'O café da manhã é bom'], x: 'Os dois elogiam os donos, a limpeza e o café da manhã.', e: '“The owners are kind, and the place is very clean.' },
        { q: 'O mesmo fato agradou a Anita e incomodou Gérson. Qual é?', o: ['O som do rio', 'O tamanho do quarto', 'O bolo'], e: 'The river sang us to sleep.' },
        { q: 'Que problema só Gérson menciona, além do barulho?', f: ['Não há sinal de telefone'], x: 'A falta de sinal de celular.', e: "There's no phone signal, either, which was a problem because I was waiting for news from work." },
        { q: 'Um escritor quer silêncio para trabalhar sem contato com ninguém. A pousada serve para ele? Use as duas avaliações.', i: 1, f: ['A falta de sinal ajudaria', 'O barulho do rio poderia atrapalhar'], x: 'Em parte. Ficar sem sinal ajudaria, mas o barulho do rio pode atrapalhar.', e: "But nobody told us about the noise!" },
      ],
    },
    b: {
      c: 'confrontar dois orçamentos', p: "Quote 1, Telhados Lima: new roof, $4,200. This includes the removal of the old tiles and a ten-year guarantee. We can begin on August 3 and need six days. Payment: half at the start, half at the end.\n\nQuote 2, Irmãos Prado: new roof, $3,650. We use the same tiles as other companies in the area. The guarantee is five years. Removal of the old tiles is not included; most customers pay about $400 for that. We can begin on July 20 and need six days if it doesn't rain. Payment: 20% now, and the rest in four monthly payments.",
      q: [
        { q: 'Quanto tempo de trabalho os dois orçamentos preveem?', o: ['Seis dias', 'Dez dias', 'Quatro semanas'], e: 'We can begin on August 3 and need six days.' },
        { q: 'Somando a retirada das telhas velhas, quanto passa a custar o segundo orçamento e qual é a diferença real para o primeiro?', i: 1, f: ['Cerca de 150 dólares', 'O segundo sobe para cerca de 4.050'], x: 'Cerca de 150 dólares, porque o segundo sobe para uns 4.050.', e: 'Removal of the old tiles is not included; most customers pay about $400 for that.' },
      ],
    },
    cl: [
      ['gap', '___ hotels have a pool.', 'Both', 'Every', 'Each'],
      ['gap', 'Ana liked the film, ___ her brother hated it.', 'while', 'both', 'during'],
      ['fix', 'Both the teachers agrees about the date.', 'Both teachers agree about the date.', 'Both the teachers agree about the date.', 'Both teachers agree on the date.'],
      ['turn', 'Una as duas frases com while.', 'The first text talks about health. The second talks about money.', 'The first text talks about health, while the second talks about money.', 'The first text talks about health while the second talks about money.'],
    ],
    tl: [['Os dois livros falam da guerra, mas só um fala das crianças.', 'Both books talk about the war, but only one talks about the children.', 'Both books talk about the war, but only one talks about children.', 'Both books are about the war, but only one talks about the children.'], ['Ele quer vender a casa, enquanto ela quer alugar.', 'He wants to sell the house, while she wants to rent it.', 'He wants to sell the house, while she wants to rent it out.']],
    w: { c: 'acordo e conflito', i: 'Um amigo não sabe se reserva a Pousada do Vale. Relate o que as avaliações de Anita e Gérson têm em comum, onde discordam, o que só uma delas menciona e para que tipo de pessoa o lugar serve.', s: "Anita (5 stars): warm welcome, small but spotless room, great breakfast, the river helped her sleep, steep road. Gérson (2 stars): kind owners, very clean, good breakfast, the river kept him awake, no phone signal, road dangerous after dark.", f: ['Dizer em que concordam', 'Dizer em que discordam', 'Dizer o que só uma menciona', 'Dizer para quem o lugar serve'], x: ["I read two reviews of Pousada do Vale, and they seem to describe different places. In fact, they agree about almost everything.\n\nBoth guests say that the owners are kind, that the place is very clean and that breakfast is good. They also agree that the road is difficult. Anita says it's steep, while Gérson says it's dangerous after dark. So if you go, I'd arrive in the afternoon.\n\nThe big conflict is the river. It runs under the bedroom window. Anita loved the sound and slept well, while Gérson didn't sleep for two nights. That isn't really about the hotel. It's about how each person sleeps.\n\nOnly Gérson mentions the phone signal: there isn't any. Anita doesn't say anything about it, so maybe she didn't notice or didn't care. Only Anita talks about the size of the room, which is small.\n\nI think it's a good place for a couple who want to rest and don't need to answer calls. If you're a light sleeper, take earplugs or ask for a room on the other side. You told me that you're expecting news about your new job, so it might not be the best weekend for it."] },
    t: [
      { c: 'orçamentos', i: 'Compare para o seu pai: os dois pintores usam a mesma tinta, mas só o Aldo inclui a garagem. O outro cobra menos.', f: ['Os dois usam a mesma tinta', 'Só Aldo inclui a garagem', 'O outro cobra menos'], x: ['Both painters use the same paint, but only Aldo includes the garage. The other one charges less.'] },
      { c: 'técnico · duas fontes', i: 'Relate à equipe: os dois relatórios confirmam a queda nas vendas. O primeiro culpa o preço, enquanto o segundo culpa o frete.', f: ['Os dois confirmam a queda nas vendas', 'O primeiro culpa o preço', 'O segundo culpa o frete'], x: ['Both reports confirm that sales fell. The first one blames the price, while the second one blames shipping.'] },
    ],
  },
]
