import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 8,
    h: ['Você está contando algo que se repete, e não algo de agora.', 'Diga quem faz, depois a ação na forma básica e, no fim, quando isso se repete.'],
    ex: 'Para rotina, use o verbo na forma básica com I, you, we e they. Expressões como every day e on weekdays mostram a repetição.',
    a: {
      c: 'agenda de trabalho', p: 'I start work at eight. In the morning, I answer emails and call clients. I have lunch at noon with my team. In the afternoon, we write reports. On Fridays, I work from home and finish early.',
      q: [
        { q: 'O que a equipe faz à tarde?', o: ['Escreve relatórios', 'Liga para clientes', 'Responde a e-mails'], e: 'In the afternoon, we write reports.' },
        { q: 'O que muda na sexta-feira? Diga duas coisas.', f: ['Trabalha de casa', 'Termina cedo'], x: 'Na sexta a pessoa trabalha de casa e termina mais cedo.', e: 'On Fridays, I work from home and finish early.' },
      ],
    },
    b: {
      c: 'fim de semana', p: 'My weekends are simple. On Saturdays, I sleep late and clean the house. In the evening, my friends come over and we play cards. On Sundays, my parents cook a big lunch. I wash the pots and then I take a nap.',
      q: [
        { q: 'O que a pessoa faz com os amigos?', o: ['Joga cartas', 'Limpa a casa', 'Cozinha'], e: 'In the evening, my friends come over and we play cards.' },
        { q: 'No domingo, quem cozinha e o que faz quem escreve?', f: ['Os pais cozinham', 'Quem escreve lava as panelas'], x: 'Os pais fazem o almoço e a pessoa lava as panelas.', e: 'On Sundays, my parents cook a big lunch.' },
      ],
    },
    cl: [
      ['gap', 'We ___ the news every morning.', 'read', 'reading', 'reads'],
      ['gap', 'I usually go to bed ___ eleven.', 'at', 'in', 'on'],
      ['fix', 'I am work every day.', 'I work every day.'],
      ['turn', 'Diga que isso acontece toda noite.', 'I walk the dog.', 'I walk the dog every night.', 'Every night, I walk the dog.'],
    ],
    tl: [['Eu acordo às seis todos os dias.', 'I wake up at six every day.', 'I get up at six every day.'], ['Nós almoçamos em casa nos dias úteis.', 'We have lunch at home on weekdays.', 'We eat lunch at home on weekdays.']],
    w: { c: 'rotina da manhã', i: 'Descreva a sua manhã em um dia comum. Conte três ações e diga o horário de uma delas.', f: ['Contar três ações da manhã', 'Dizer o horário de uma ação'], x: ['I wake up at six thirty. I take a shower and make coffee. I read for ten minutes, and then I walk to the bus stop.'] },
    t: [
      { c: 'fim de semana', i: 'Um colega de outro país pergunta sobre os seus sábados. Diga o que você faz de manhã e à noite.', f: ['Dizer o que faz no sábado de manhã', 'Dizer o que faz no sábado à noite'], x: ['On Saturday mornings, I go to the street market. At night, I watch movies with my wife.'] },
      { c: 'técnico · equipe', i: 'Explique a rotina da sua equipe a um novo colega: vocês fazem uma reunião toda segunda e testam o aplicativo toda sexta.', f: ['Reunião toda segunda', 'Teste do aplicativo toda sexta'], x: ['We have a meeting every Monday, and we test the app every Friday.'] },
    ],
  },
  {
    d: 9,
    h: ['Quem faz a ação: eu ou outra pessoa sozinha?', 'Com uma terceira pessoa sozinha, o verbo ganha um som a mais no fim. Com I, ele fica na forma básica.'],
    ex: 'No presente, he, she e it pedem -s ou -es no verbo: I work, he works, she goes. Have vira has.',
    a: {
      c: 'perfis de profissionais', p: 'Lena is a photographer. She works at night and sleeps in the morning. Her brother Iago teaches history. He gets up at five and goes to school by bike. On Sundays, they cook together, and I bring the dessert.',
      q: [
        { q: 'Como Iago vai para a escola?', o: ['De bicicleta', 'De ônibus', 'A pé'], e: 'He gets up at five and goes to school by bike.' },
        { q: 'Compare o horário de trabalho de Lena com o início do dia de Iago.', f: ['Lena trabalha à noite', 'Iago acorda às cinco da manhã'], x: 'Lena trabalha à noite e dorme de manhã. Iago levanta às cinco.', e: 'She works at night and sleeps in the morning.' },
      ],
    },
    b: {
      c: 'horários de lojas', p: 'The bakery opens at six and closes at two. The bookstore opens at ten and stays open until nine. Mr. Tanaka owns both. He makes the bread, and his daughter runs the bookstore.',
      q: [
        { q: 'Até que horas a livraria fica aberta?', o: ['Até as nove', 'Até as duas', 'Até as dez'], e: 'The bookstore opens at ten and stays open until nine.' },
        { q: 'Você quer comprar pão às quatro da tarde. É possível? Por quê?', i: 1, f: ['Não, a padaria fecha às duas'], x: 'Não, porque a padaria já fechou às duas.', e: 'The bakery opens at six and closes at two.' },
      ],
    },
    cl: [
      ['gap', 'My father ___ in a hospital.', 'works', 'work', 'working'],
      ['gap', 'She ___ two jobs.', 'has', 'have', 'having'],
      ['fix', 'He go to the gym every day.', 'He goes to the gym every day.'],
      ['turn', 'Diga o mesmo sobre Bia, usando She.', 'I study at night.', 'She studies at night.'],
    ],
    tl: [['Eu moro em Santos e meu irmão mora em Natal.', 'I live in Santos and my brother lives in Natal.', 'I live in Santos, and my brother lives in Natal.'], ['Ela assiste ao jornal toda noite.', 'She watches the news every night.']],
    w: { c: 'comparar rotinas', i: 'Compare a sua rotina com a de outra pessoa. Diga duas diferenças.', f: ['Dizer uma primeira diferença entre as rotinas', 'Dizer uma segunda diferença'], x: ['I get up at seven, but my wife gets up at five. I drive to work, and she takes the train. We both have dinner at eight.'] },
    t: [
      { c: 'horários de lojas', i: 'Avise a um turista: a farmácia abre às sete e o banco fecha às quatro.', f: ['A farmácia abre às sete', 'O banco fecha às quatro'], x: ['The pharmacy opens at seven, and the bank closes at four.'] },
      { c: 'técnico · aplicativo', i: 'Descreva o que um aplicativo faz sozinho: ele salva o texto e manda uma cópia toda noite.', f: ['Salva o texto', 'Manda uma cópia toda noite'], x: ['The app saves your text and sends a copy every night.'] },
    ],
  },
  {
    d: 10, model: "I don't use sugar. She doesn't like garlic.",
    h: ['A frase diz que algo não acontece.', 'O auxiliar carrega a negação e muda com a pessoa. O verbo depois dele fica na forma básica.'],
    ex: 'Use don’t com I, you, we e they, e doesn’t com he, she e it. Depois deles, o verbo não leva -s: she doesn’t like.',
    a: {
      c: 'preferências de comida', p: "Dinner is on Saturday. Tânia doesn't eat cheese. Hugo eats everything, but he doesn't like spicy food. The twins don't drink soda. I don't cook very well, so my husband makes the pasta.",
      q: [
        { q: 'O que Tânia não come?', o: ['Queijo', 'Massa', 'Peixe'], e: "Tânia doesn't eat cheese." },
        { q: 'Que cuidado é preciso ter com a comida de Hugo e com a bebida dos gêmeos?', f: ['Hugo não gosta de comida apimentada', 'Os gêmeos não bebem refrigerante'], x: 'Nada apimentado para o Hugo e nada de refrigerante para os gêmeos.', e: "Hugo eats everything, but he doesn't like spicy food." },
      ],
    },
    b: {
      c: 'técnico · produto', p: "This is a simple camera. It takes good photos, but it doesn't record video. It doesn't have Wi-Fi. You don't need batteries, because it charges by cable. The box doesn't include a bag.",
      q: [
        { q: 'O que a câmera não faz?', o: ['Gravar vídeo', 'Tirar fotos', 'Carregar por cabo'], e: "It takes good photos, but it doesn't record video." },
        { q: 'Por que não é preciso comprar pilhas?', f: ['Ela carrega por cabo'], x: 'Porque a câmera carrega com um cabo.', e: "You don't need batteries, because it charges by cable." },
      ],
    },
    cl: [
      ['gap', "My mother ___ drive.", "doesn't", "don't", "isn't"],
      ['gap', "They don't ___ here.", 'live', 'lives', 'living'],
      ['fix', "She doesn't likes coffee.", "She doesn't like coffee."],
      ['turn', 'Passe para a negativa.', 'We work on Sundays.', "We don't work on Sundays."],
    ],
    tl: [['Eu não uso açúcar.', "I don't use sugar."], ['O hotel não aceita animais.', "The hotel doesn't accept pets.", "The hotel doesn't allow pets."]],
    w: { c: 'restrições de comida', i: 'Um amigo vai cozinhar para você e outra pessoa. Explique uma coisa que você não come e uma que a outra pessoa não bebe.', f: ['Dizer algo que você não come', 'Dizer algo que a outra pessoa não bebe'], x: ["Thank you for the invitation! Shrimp makes me sick, so I don't eat it. My girlfriend doesn't drink milk, but she loves juice. We like rice, beans and salad."] },
    t: [
      { c: 'técnico · recursos', i: 'Um cliente pergunta sobre um relógio. Diga que ele não mostra a temperatura e que não funciona dentro da água.', f: ['Não mostra a temperatura', 'Não funciona dentro da água'], x: ["The watch doesn't show the temperature, and it doesn't work underwater."] },
      { c: 'hospedagem', i: 'Avise a um hóspede: o apartamento não tem garagem e vocês não servem café da manhã.', f: ['Não há garagem', 'Não servem café da manhã'], x: ["The apartment doesn't have a garage, and we don't serve breakfast."] },
    ],
  },
  {
    d: 11,
    h: ['Você quer uma informação que não tem. A frase precisa virar pergunta.', 'O auxiliar vem antes da pessoa. Ele muda com a pessoa, e o verbo principal fica na forma básica.'],
    ex: 'A pergunta no presente começa com do ou does: Do you…? Does she…? Com does, o verbo perde o -s.',
    a: {
      c: 'perguntas frequentes de uma escola', p: 'Do you offer evening classes? Yes, on Tuesdays and Thursdays. Does the course include a book? No, but the teacher sends free texts. Do students need a computer? No, they can use our lab. Does the school open on holidays? No, it doesn’t.',
      q: [
        { q: 'O curso inclui livro?', o: ['Não, mas o professor manda textos', 'Sim, um livro grátis', 'Sim, em formato digital'], e: 'No, but the teacher sends free texts.' },
        { q: 'Um aluno sem computador pode fazer o curso? Explique.', f: ['Pode, porque usa o laboratório da escola'], x: 'Pode, porque a escola tem um laboratório para os alunos.', e: 'No, they can use our lab.' },
      ],
    },
    b: {
      c: 'quarto para alugar', p: 'Hi! I like the room in your ad. Do you allow cats? My cat is old and very quiet. Does the kitchen have a stove? I cook every day. Do the other people work at night? I sleep early.',
      q: [
        { q: 'Por que a pessoa pergunta sobre o fogão?', o: ['Ela cozinha todos os dias', 'O gato dela come muito', 'Ela trabalha à noite'], e: 'I cook every day.' },
        { q: 'Que preocupação há por trás da última pergunta?', i: 1, f: ['A pessoa dorme cedo e pode ser incomodada por barulho à noite'], x: 'Ela dorme cedo e não quer barulho à noite.', e: 'I sleep early.' },
      ],
    },
    cl: [
      ['gap', '___ your brother play the guitar?', 'Does', 'Do', 'Is'],
      ['gap', '___ you know this song?', 'Do', 'Does', 'Are'],
      ['fix', 'Does she works on Saturdays?', 'Does she work on Saturdays?'],
      ['turn', 'Transforme em pergunta.', 'The bus stops here.', 'Does the bus stop here?'],
    ],
    tl: [['Você fala espanhol?', 'Do you speak Spanish?'], ['A loja aceita cartão?', 'Does the store accept cards?', 'Does the store take cards?', 'Do you accept cards?']],
    w: { c: 'informações de um curso', i: 'Você quer fazer um curso de fotografia. Escreva à escola: diga o que quer e faça duas perguntas.', f: ['Dizer que quer fazer o curso', 'Fazer uma primeira pergunta', 'Fazer uma segunda pergunta'], x: ['Hello! I want to take the photography course. Do you have classes on Saturday? Does the course include a camera? I have a phone, but I don’t have a camera. Thank you!'] },
    t: [
      { c: 'fornecedor', i: 'Escreva a um fornecedor de café: pergunte se ele entrega no centro e se o preço inclui os copos.', f: ['Perguntar se entrega no centro', 'Perguntar se o preço inclui os copos'], x: ['Do you deliver downtown? Does the price include cups?'] },
      { c: 'adoção de animal', i: 'Você quer adotar uma cachorra. Pergunte se ela gosta de crianças e se ela dorme dentro de casa.', f: ['Perguntar se gosta de crianças', 'Perguntar se dorme dentro de casa'], x: ['Does she like children? Does she sleep inside the house?'] },
    ],
  },
  {
    d: 12,
    h: ['Que informação falta: a pessoa, o lugar ou o momento?', 'A palavra que pede a informação abre a pergunta. Depois vem o auxiliar, quando houver, e a pessoa.'],
    ex: 'Who pergunta por pessoa, where por lugar e when por tempo. Com verbos comuns, use do ou does depois de where e when.',
    a: {
      c: 'convite por mensagem', p: "Hey! We have a surprise party for Júlio on Friday. It starts at eight. Please don't tell him! Can you bring some music? Text me if you have questions. See you there! Dani",
      q: [
        { q: 'Para quem é a festa?', o: ['Júlio', 'Dani', 'Quem recebe a mensagem'], e: 'We have a surprise party for Júlio on Friday.' },
        { q: 'Que informação importante falta no convite para você conseguir ir?', i: 1, f: ['O lugar da festa'], x: 'Falta dizer onde é a festa.', e: 'See you there!' },
      ],
    },
    b: {
      c: 'visita técnica em casa', p: 'Hello. I have your internet repair on my list for tomorrow. Where do you live, on Rua das Flores or Rua Flora? When do you get home from work? Who can open the door if you are not there? I finish at six.',
      q: [
        { q: 'O que o técnico quer saber primeiro?', o: ['A rua', 'O preço', 'O tipo de defeito'], e: 'Where do you live, on Rua das Flores or Rua Flora?' },
        { q: 'Até que horas a visita pode acontecer e como você sabe?', f: ['Até as seis, porque é quando o técnico termina'], x: 'Até as seis, porque ele diz que termina a essa hora.', e: 'I finish at six.' },
      ],
    },
    cl: [
      ['gap', '___ do they live? In Olinda.', 'Where', 'When', 'Who'],
      ['gap', '___ makes the coffee here? Pedro does.', 'Who', 'Where', 'When'],
      ['fix', 'When the class starts?', 'When does the class start?'],
      ['turn', 'Pergunte pelo lugar.', 'She works in a hospital.', 'Where does she work?'],
    ],
    tl: [['Quando começa o filme?', 'When does the movie start?'], ['Quem é aquela mulher?', 'Who is that woman?']],
    w: { c: 'convite incompleto', i: 'Você recebeu um convite para um jantar sem lugar, sem hora e sem lista de pessoas. Agradeça e peça as três informações.', f: ['Agradecer', 'Perguntar o lugar', 'Perguntar quando ou a que horas', 'Perguntar quem vai'], x: ['Thank you for the invitation! I have some questions. Where is the dinner? When does it start? Who is coming? I can bring dessert.'] },
    t: [
      { c: 'visita', i: 'Um primo vem visitar você. Pergunte quando ele chega e onde ele quer dormir.', f: ['Perguntar quando chega', 'Perguntar onde quer dormir'], x: ['When do you arrive? Where do you want to sleep?'] },
      { c: 'técnico · suporte', i: 'Um colega diz que um arquivo sumiu. Pergunte onde ele salva os arquivos e quem usa o computador.', f: ['Perguntar onde salva os arquivos', 'Perguntar quem usa o computador'], x: ['Where do you save your files? Who uses the computer?'] },
    ],
  },
  {
    d: 13,
    h: ['Separe o que é hora e o que é dia da semana ou data.', 'A hora pede uma preposição e o dia pede outra. Em geral, a hora vem primeiro.'],
    ex: 'Use at para horas (at nine), on para dias e datas (on Monday, on May 3) e in para meses (in May).',
    a: {
      c: 'horários de ônibus', p: 'Bus to Campinas. On weekdays, the first bus leaves at 5:30 and arrives at 7:15. On Saturday, the first bus leaves at 7:00. On Sunday, there is only one bus, at noon. Tickets cost nine dollars.',
      q: [
        { q: 'A que horas chega o primeiro ônibus nos dias úteis?', o: ['Às 7h15', 'Às 5h30', 'Às 7h'], e: 'On weekdays, the first bus leaves at 5:30 and arrives at 7:15.' },
        { q: 'O que muda no domingo? Diga quantos ônibus há e a que horas.', f: ['Só há um ônibus', 'Ele sai ao meio-dia'], x: 'No domingo só tem um ônibus, ao meio-dia.', e: 'On Sunday, there is only one bus, at noon.' },
      ],
    },
    b: {
      c: 'consulta no dentista', p: "Hello, this is Dr. Melo's office. Your appointment is on Tuesday, March 9, at 2:45 pm. Please come ten minutes early. The office closes for lunch from noon to one. To change the date, call us before Monday.",
      q: [
        { q: 'Em que dia é a consulta?', o: ['Terça, 9 de março', 'Segunda, 8 de março', 'Terça, 2 de março'], e: 'Your appointment is on Tuesday, March 9, at 2:45 pm.' },
        { q: 'A que horas a pessoa deve chegar e por quê?', i: 1, f: ['Às 14h35, porque pedem dez minutos de antecedência'], x: 'Às 14h35, porque o consultório pede para chegar dez minutos antes.', e: 'Please come ten minutes early.' },
      ],
    },
    cl: [
      ['gap', 'The train leaves ___ 6:20.', 'at', 'on', 'in'],
      ['gap', 'My birthday is ___ June 12.', 'on', 'at', 'in'],
      ['fix', 'The class is in Wednesday at seven.', 'The class is on Wednesday at seven.'],
      ['gap', 'We travel ___ December.', 'in', 'on', 'at'],
    ],
    tl: [['O voo sai às dez na quinta-feira.', 'The flight leaves at ten on Thursday.', 'The flight departs at ten on Thursday.', 'The flight leaves on Thursday at ten.'], ['A loja abre às nove no sábado.', 'The store opens at nine on Saturday.', 'The store opens at nine on Saturdays.', 'On Saturday, the store opens at nine.']],
    w: { c: 'viagem de ônibus', i: 'Sua tia vai buscar você na rodoviária. Confirme o dia, a hora em que o ônibus sai e a hora em que ele chega.', f: ['Dizer o dia', 'Dizer a hora da saída', 'Dizer a hora da chegada'], x: ['Hi, Aunt Lú! I travel on Friday. My bus leaves at two and arrives at five thirty. I have one big bag. See you soon!'] },
    t: [
      { c: 'consulta', i: 'Peça uma consulta por mensagem: você pode ir na quarta às três ou na sexta de manhã.', f: ['Pedir uma consulta', 'Oferecer quarta às três', 'Oferecer sexta de manhã'], x: ["Hello, I need an appointment. I'm free on Wednesday at three or on Friday morning."] },
      { c: 'jogo de futebol', i: 'Convide um amigo para um jogo de futebol: é no domingo, começa às quatro e termina às seis.', f: ['O jogo é no domingo', 'Começa às quatro', 'Termina às seis'], x: ['There is a soccer game on Sunday. It starts at four and ends at six. Do you want to come?'] },
    ],
  },
  {
    d: 14,
    h: ['São duas ideias completas. Elas se somam ou se opõem?', 'Escreva cada ideia com sujeito e verbo e ligue as duas com uma palavra curta.'],
    ex: 'And soma ideias e but mostra oposição. Cada parte precisa de um verbo. Mantenha a hora perto da ação a que ela pertence.',
    a: {
      c: 'anúncio de um evento', p: 'Open Music Night! It is on Friday at eight, and entry is free. Bring your guitar or just listen. We have tea and cake, but we don’t sell dinner. The room is small, so please confirm by Wednesday.',
      q: [
        { q: 'O que o lugar não vende?', o: ['Jantar', 'Chá', 'Bolo'], e: 'We have tea and cake, but we don’t sell dinner.' },
        { q: 'O que é preciso fazer até quarta e por quê?', f: ['Confirmar presença', 'A sala é pequena'], x: 'É preciso confirmar, porque a sala é pequena.', e: 'The room is small, so please confirm by Wednesday.' },
      ],
    },
    b: {
      c: 'convite de um amigo', p: "Hi, Vânia! We're at the lake house this weekend, and there is a bed for you. My brother drives on Saturday morning and he has space in the car. The water is cold, but the sun is strong. Do you want to come?",
      q: [
        { q: 'Como Vânia pode chegar à casa do lago?', o: ['De carro, com o irmão do amigo', 'De ônibus, no sábado', 'De barco'], e: 'My brother drives on Saturday morning and he has space in the car.' },
        { q: 'O que o amigo diz sobre a água e o sol?', f: ['A água é fria', 'O sol é forte'], x: 'A água é gelada, mas o sol está forte.', e: 'The water is cold, but the sun is strong.' },
      ],
    },
    cl: [
      ['gap', 'I like the shirt, ___ it is too small.', 'but', 'so', 'or'],
      ['gap', 'She plays the drums ___ sings.', 'and', 'because', 'so'],
      ['fix', 'I can go and I home at ten.', 'I can go and I get home at ten.', 'I can go and I am home at ten.'],
      ['turn', 'Una as duas frases com and.', 'The park opens at six. It closes at ten.', 'The park opens at six and closes at ten.', 'The park opens at six and it closes at ten.', 'The park opens at six, and it closes at ten.'],
    ],
    tl: [['Posso ir, mas chego às nove.', 'I can go, but I arrive at nine.', 'I can come, but I arrive at nine.', "I can go, but I'll arrive at nine."], ['O café é bom e o lugar é calmo.', 'The coffee is good and the place is quiet.', 'The coffee is good, and the place is quiet.', 'The coffee is good and the place is calm.']],
    w: { c: 'confirmar presença', i: 'Responda ao anúncio da noite de música: confirme que você vai, diga a que horas chega e o que vai levar.', f: ['Confirmar presença', 'Dizer a hora em que chega', 'Dizer o que vai levar'], x: ['Hi! I want to come to Open Music Night on Friday. I finish work at eight, so I can arrive at eight thirty. I play the flute, and I can bring some cookies. See you there!'] },
    t: [
      { c: 'convite de amigo', i: 'Um amigo convida você para o cinema no sábado. Diga que quer ir, mas que só está livre depois das cinco.', f: ['Dizer que quer ir', 'Só está livre depois das cinco'], x: ["I want to go, but I'm only free after five on Saturday."] },
      { c: 'técnico · equipe', i: 'Avise a equipe: a tela nova está pronta e o botão funciona, mas o texto ainda está em português.', f: ['A tela está pronta', 'O botão funciona', 'O texto está em português'], x: ['The new screen is ready and the button works, but the text is still in Portuguese.'] },
    ],
  },
  {
    d: 15,
    h: ['Você está dizendo o que o leitor deve fazer, passo a passo.', 'Não escreva quem faz. Cada passo começa direto pela ação. Para proibir, use don’t antes da ação.'],
    ex: 'A instrução em inglês começa pelo verbo na forma básica, sem you. Para dizer o que não fazer, use don’t.',
    a: {
      c: 'técnico · guia de cadastro', p: "Open the website and select “New account.” Type your name and email. Choose a strong password, but don't use your birthday. Check your inbox and click the link. Don't close the page before you see the green message.",
      q: [
        { q: 'O que não se deve usar na senha?', o: ['A data de aniversário', 'O nome', 'O e-mail'], e: "Choose a strong password, but don't use your birthday." },
        { q: 'O que a pessoa faz depois de abrir a caixa de entrada e o que deve esperar para fechar a página?', f: ['Clica no link', 'Espera a mensagem verde'], x: 'Ela clica no link e só fecha depois de ver a mensagem verde.', e: 'Check your inbox and click the link.' },
      ],
    },
    b: {
      c: 'chá de gengibre', p: 'Wash a small piece of ginger and cut it into thin slices. Boil two cups of water. Add the ginger and wait ten minutes. Turn off the stove. Add honey at the end, not before. Drink it warm.',
      q: [
        { q: 'Quanto tempo o gengibre fica na água?', o: ['Dez minutos', 'Dois minutos', 'Vinte minutos'], e: 'Add the ginger and wait ten minutes.' },
        { q: 'Quando se coloca o mel?', f: ['No final, depois de desligar o fogão'], x: 'Só no fim, com o fogão já desligado.', e: 'Add honey at the end, not before.' },
      ],
    },
    cl: [
      ['gap', '___ the door, please. It is cold.', 'Close', 'Closes', 'Closing'],
      ['gap', '___ touch the paint. It is wet.', "Don't", 'Not', "Doesn't"],
      ['fix', 'Please to press the red button.', 'Please press the red button.'],
      ['turn', 'Transforme em proibição.', 'Use this elevator.', "Don't use this elevator."],
    ],
    tl: [['Desligue o celular e guarde o livro.', 'Turn off your phone and put away the book.', 'Turn off the phone and put the book away.', 'Turn off your phone and put the book away.'], ['Não abra a janela.', "Don't open the window."]],
    w: { c: 'técnico · explicar três passos', i: 'Explique a um parente, em três passos, como mandar uma foto pelo celular.', f: ['Dar um primeiro passo', 'Dar um segundo passo', 'Dar um terceiro passo que termine no envio'], x: ['Open the photo on your phone. Tap the share button and choose my name. Then press “Send.” Wait for the blue check. Don’t close the app before that.'] },
    t: [
      { c: 'retirada de compra', i: 'Explique como retirar um pedido na loja: levar o documento, ir ao balcão 2 e mostrar o código.', f: ['Levar o documento', 'Ir ao balcão 2', 'Mostrar o código'], x: ['Bring your ID. Go to counter 2 and show the code.'] },
      { c: 'cuidar de plantas', i: 'Você vai viajar. Peça a um vizinho: regar as plantas na segunda e não abrir a porta para o gato.', f: ['Regar as plantas na segunda', 'Não abrir a porta para o gato'], x: ["Water the plants on Monday, please. Don't open the door for the cat."] },
    ],
  },
]
