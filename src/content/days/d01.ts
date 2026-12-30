import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 1,
    h: ['Você está dizendo quem você é.', 'Depois de “I”, o verbo be tem uma forma própria, diferente de is e are.'],
    ex: 'Para dizer quem você é, use I am ou I’m. Antes de uma profissão no singular, use a ou an. A idade também usa be: I’m 40.',
    a: {
      c: 'perfil de um colega', p: "Hi! I'm Marta. I'm a nurse. I'm from Belém.",
      q: [
        { q: 'Qual é a profissão de Marta?', o: ['Enfermeira', 'Professora', 'Médica'], e: "I'm a nurse." },
        { q: 'O que Marta conta sobre ela? Diga duas coisas, além do nome.', f: ['É enfermeira', 'É de Belém'], x: 'Ela é enfermeira e é de Belém.', e: "I'm a nurse. I'm from Belém." },
      ],
    },
    b: {
      c: 'grupo de música', p: "Hello, everyone. I'm Diego. I'm new here. I'm a singer and I'm 30.",
      q: [
        { q: 'Quantos anos Diego tem?', o: ['30', '13', '20'], e: "I'm a singer and I'm 30." },
        { q: 'Diego já é conhecido no grupo? Explique com o texto.', i: 1, f: ['Não, ele é novo no grupo'], x: 'Não, porque ele diz que é novo ali.', e: "I'm new here." },
      ],
    },
    cl: [
      ['gap', 'I ___ a student.', 'am', 'is', 'are'],
      ['gap', "I'm ___ engineer.", 'an', 'a', 'two'],
      ['fix', 'I am teacher.', 'I am a teacher.'],
      ['fix', 'I have 25 years.', "I'm 25.", "I'm 25 years old."],
    ],
    tl: [['Eu sou a Carla.', "I'm Carla.", 'I am Carla.'], ['Sou artista.', "I'm an artist."]],
    w: { c: 'apresentação pessoal', i: 'Um colega novo pergunta quem você é. Diga seu nome e o que você faz. Pode inventar os dados.', f: ['Dizer o nome', 'Dizer a ocupação'], x: ["I'm Rafael. I'm a driver."] },
    t: [
      { c: 'fórum na internet', i: 'Você entrou em um fórum de fotografia. Apresente-se: você é Nina, é nova ali e é cozinheira.', f: ['Dizer que é Nina', 'Dizer que é nova no fórum', 'Dizer que é cozinheira'], x: ["Hi! I'm Nina. I'm new here. I'm a cook."] },
      { c: 'aula de dança', i: 'Na primeira aula de dança, diga ao grupo que você é o Beto, que é de Curitiba e que está feliz.', f: ['Dizer que é Beto', 'Dizer que é de Curitiba', 'Dizer que está feliz'], x: ["I'm Beto. I'm from Curitiba. I'm happy."] },
    ],
  },
  {
    d: 2, guided: ['Tom é músico. Ele é de Natal.', 'Tom is a musician. He is from Natal.'],
    h: ['Pense em quem você já citou: uma mulher, um homem ou mais de uma pessoa?', 'Primeiro diga o nome. Na segunda frase, troque o nome pelo pronome.'],
    ex: 'She retoma uma mulher, he retoma um homem e they retoma mais de uma pessoa. Com she e he, use is. Com they, use are.',
    a: {
      c: 'equipe de trabalho', p: 'This is my team. Bruna is a designer. She is from Recife. Otto and Lee are writers. They are from Canada.',
      q: [
        { q: 'Quem é do Canadá?', o: ['Otto e Lee', 'Bruna', 'Bruna e Otto'], e: 'They are from Canada.' },
        { q: 'O que o texto conta sobre Bruna? Diga duas coisas.', f: ['É designer', 'É de Recife'], x: 'Bruna é designer e vem de Recife.', e: 'Bruna is a designer. She is from Recife.' },
      ],
    },
    b: {
      c: 'foto de família', p: "Look at this photo. This is my aunt Vera. She is a baker. The boys are my cousins. They are twins. The tall man is Vera's husband. He is very funny.",
      q: [
        { q: 'Quem são os meninos da foto?', o: ['Primos gêmeos', 'Filhos do autor', 'Irmãos do padeiro'], e: 'The boys are my cousins. They are twins.' },
        { q: 'A quem se refere “He” na última frase e o que se diz dele?', f: ['Refere-se ao marido de Vera', 'Ele é muito engraçado'], x: 'É o marido da Vera, e ele é muito engraçado.', e: "The tall man is Vera's husband. He is very funny." },
      ],
    },
    cl: [
      ['gap', 'My sister is a lawyer. ___ is 32.', 'She', 'He', 'They'],
      ['gap', 'Pedro and Ana ___ here.', 'are', 'is', 'am'],
      ['fix', 'My father is a cook. She is at work.', 'My father is a cook. He is at work.'],
      ['turn', 'Troque o nome pelo pronome.', 'Laura is my friend.', 'She is my friend.'],
    ],
    tl: [['Ele é meu irmão.', 'He is my brother.'], ['Elas são professoras.', 'They are teachers.']],
    w: { c: 'apresentar colegas', i: 'Apresente duas pessoas do seu trabalho ou da sua escola. Diga o nome e uma informação de cada uma.', f: ['Apresentar uma primeira pessoa com uma informação', 'Apresentar uma segunda pessoa com uma informação'], x: ['This is Paula. She is a manager. This is Igor. He is an assistant.'] },
    t: [
      { c: 'família', i: 'Mostre uma foto a um amigo. Diga que Rosa é sua avó e que ela é de Minas.', f: ['Dizer que Rosa é a avó', 'Dizer que ela é de Minas'], x: ['This is Rosa. She is my grandmother. She is from Minas.'] },
      { c: 'banda', i: 'Fale de uma banda: Theo e Mila são músicos e eles são de Porto Alegre.', f: ['Dizer que Theo e Mila são músicos', 'Dizer que são de Porto Alegre'], x: ['Theo and Mila are musicians. They are from Porto Alegre.'] },
    ],
  },
  {
    d: 3,
    h: ['É uma coisa só ou mais de uma?', 'Para uma coisa, coloque a ou an antes do nome, conforme o som inicial. Para várias, use o número e o plural.'],
    ex: 'Use a antes de som de consoante e an antes de som de vogal. Com dois ou mais, tire o artigo e coloque -s no nome.',
    a: {
      c: 'mochila', p: 'This is my backpack. I have a notebook, an umbrella, two pens and three keys. I need a bottle of water.',
      q: [
        { q: 'Quantas chaves há na mochila?', o: ['Três', 'Duas', 'Uma'], e: 'I have a notebook, an umbrella, two pens and three keys.' },
        { q: 'O que a pessoa ainda precisa levar?', f: ['Uma garrafa de água'], x: 'Falta uma garrafa de água.', e: 'I need a bottle of water.' },
      ],
    },
    b: {
      c: 'piquenique', p: 'Picnic list: a cake, an apple pie, six sandwiches and ten plates. We have the cake and the plates. We need the sandwiches.',
      q: [
        { q: 'Quantos pratos estão na lista?', o: ['Dez', 'Seis', 'Dois'], e: 'Picnic list: a cake, an apple pie, six sandwiches and ten plates.' },
        { q: 'O que já está pronto e o que falta, segundo as duas últimas frases?', f: ['Já há o bolo e os pratos', 'Faltam os sanduíches'], x: 'Já têm o bolo e os pratos, mas faltam os sanduíches.', e: 'We have the cake and the plates. We need the sandwiches.' },
      ],
    },
    cl: [
      ['gap', 'I have ___ old phone.', 'an', 'a', 'two'],
      ['gap', 'She has two ___.', 'boxes', 'box', 'a box'],
      ['fix', 'I have a orange.', 'I have an orange.'],
      ['turn', 'Passe para o plural, com três.', 'I have a book.', 'I have three books.'],
    ],
    tl: [['Preciso de uma caneta e um envelope.', 'I need a pen and an envelope.'], ['Tenho duas malas.', 'I have two bags.', 'I have two suitcases.']],
    w: { c: 'mochila', i: 'Você vai a uma aula amanhã. Diga duas coisas que você tem e uma coisa que está faltando.', f: ['Citar duas coisas que tem', 'Citar uma coisa que falta'], x: ['I have a notebook and two pens. I need an eraser.'] },
    t: [
      { c: 'escritório', i: 'Faça um inventário curto da sala: uma impressora, quatro cadeiras e um computador antigo.', f: ['Uma impressora', 'Quatro cadeiras', 'Um computador antigo'], x: ['We have a printer, four chairs and an old computer.', 'The room has one printer, four chairs and an old computer.'] },
      { c: 'cozinha', i: 'Mande uma mensagem a quem está no mercado: você precisa de uma cebola e cinco tomates.', f: ['Uma cebola', 'Cinco tomates'], x: ['I need an onion and five tomatoes.'] },
    ],
  },
  {
    d: 4,
    h: ['De quem é a coisa: de quem fala ou de quem ouve?', 'O possessivo vem antes do objeto, sem artigo. Para perguntar, comece por “Is”.'],
    ex: 'My indica o que é de quem fala. Your indica o que é de quem ouve. Os dois vêm antes do nome e dispensam o artigo.',
    a: {
      c: 'celular esquecido', p: 'Hi, Paulo. There is a black phone on my desk. My phone is white. Is this your phone?',
      q: [
        { q: 'De que cor é o celular encontrado?', o: ['Preto', 'Branco', 'Azul'], e: 'There is a black phone on my desk.' },
        { q: 'Como a pessoa sabe que o celular encontrado não é dela?', i: 1, f: ['O celular dela é branco'], x: 'Porque o dela é branco e o encontrado é preto.', e: 'My phone is white.' },
      ],
    },
    b: {
      c: 'vizinhos', p: 'Good morning! Your dog is in my garden. He is fine. Your gate is open. My number is 555-0142.',
      q: [
        { q: 'Onde está o cachorro?', o: ['No jardim de quem escreve', 'Na casa do dono', 'Na rua'], e: 'Your dog is in my garden.' },
        { q: 'Que problema o vizinho aponta na casa do dono do cachorro?', f: ['O portão está aberto'], x: 'O portão da pessoa está aberto.', e: 'Your gate is open.' },
      ],
    },
    cl: [
      ['gap', "I'm Vitor. ___ last name is Souza.", 'My', 'Your', 'I'],
      ['gap', 'You are in room 4. Here is ___ key.', 'your', 'you', 'my'],
      ['fix', 'This is the my bag.', 'This is my bag.'],
      ['turn', 'Transforme em pergunta.', 'This is your coat.', 'Is this your coat?'],
    ],
    tl: [['Esta é a sua cadeira?', 'Is this your chair?'], ['Meu carro é azul.', 'My car is blue.']],
    w: { c: 'objeto perdido', i: 'Você achou um par de óculos na sala. Escreva a um colega: diga onde os óculos estão e pergunte se são dele.', f: ['Dizer onde os óculos estão', 'Perguntar se são do colega'], x: ['Hi! There are glasses on the table. Are these your glasses?', 'The glasses are on my desk. Are they your glasses?'] },
    t: [
      { c: 'hotel', i: 'Você trabalha na recepção. Confirme com o hóspede se a reserva é dele e diga o número do quarto: 12.', f: ['Perguntar se a reserva é da pessoa', 'Informar o quarto 12'], x: ['Is this your reservation? Your room number is 12.'] },
      { c: 'festa', i: 'Depois da festa, diga a uma amiga que o casaco dela está na sua casa.', f: ['O casaco é da amiga', 'Está na casa de quem escreve'], x: ['Your coat is at my house.', 'Your jacket is at my place.'] },
    ],
  },
  {
    d: 5,
    h: ['Você está dizendo como a coisa está agora.', 'Diga primeiro a coisa, depois is ou are, depois o adjetivo.'],
    ex: 'O estado vem depois de is ou are. O adjetivo em inglês não muda no plural: the stores are open.',
    a: {
      c: 'lojas do bairro', p: 'The bakery is open today. The bookstore is closed. The two restaurants are open, but they are full.',
      q: [
        { q: 'Que lugar está fechado?', o: ['A livraria', 'A padaria', 'Os restaurantes'], e: 'The bookstore is closed.' },
        { q: 'Os restaurantes estão abertos? Qual é a dificuldade para comer neles agora?', f: ['Estão abertos', 'Estão cheios'], x: 'Estão abertos, mas estão cheios.', e: 'The two restaurants are open, but they are full.' },
      ],
    },
    b: {
      c: 'técnico · aplicativo', p: 'The app is slow today. Your photos are safe. The search button is broken. We are sorry.',
      q: [
        { q: 'O que está quebrado?', o: ['O botão de busca', 'As fotos', 'O celular'], e: 'The search button is broken.' },
        { q: 'O usuário precisa se preocupar com as fotos? Por quê?', i: 1, f: ['Não, as fotos estão seguras'], x: 'Não, porque o aviso diz que as fotos estão seguras.', e: 'Your photos are safe.' },
      ],
    },
    cl: [
      ['gap', 'The windows ___ dirty.', 'are', 'is', 'am'],
      ['gap', 'The soup is ___.', 'hot', 'heat', 'a hot'],
      ['fix', 'The streets are quiets.', 'The streets are quiet.'],
      ['turn', 'Passe para o plural.', 'The door is open.', 'The doors are open.'],
    ],
    tl: [['A farmácia está aberta.', 'The pharmacy is open.', 'The drugstore is open.'], ['As ruas estão molhadas.', 'The streets are wet.']],
    w: { c: 'comércio local', i: 'Um amigo quer sair agora. No seu bairro, o mercado está aberto e a academia está fechada. Avise o amigo.', f: ['Dizer que o mercado está aberto', 'Dizer que a academia está fechada'], x: ['The market is open. The gym is closed.'] },
    t: [
      { c: 'técnico · status', i: 'Descreva o estado de um aplicativo: o mapa está fora do ar e as mensagens estão normais.', f: ['O mapa está fora do ar', 'As mensagens estão normais'], x: ['The map is down. The messages are fine.', 'The map is offline, but messages are normal.'] },
      { c: 'viagem', i: 'Você chegou ao hotel. Escreva à família: o quarto é pequeno, mas está limpo.', f: ['O quarto é pequeno', 'O quarto está limpo'], x: ['The room is small, but it is clean.'] },
    ],
  },
  {
    d: 6, guided: ['Estou no aeroporto. Meu passaporte está na mala.', "I'm at the airport. My passport is in the suitcase."],
    h: ['A coisa está dentro, em cima ou em um ponto da cidade?', 'Dentro pede uma preposição, superfície pede outra e ponto de encontro pede a terceira.'],
    ex: 'In indica o interior, on indica a superfície e at indica um ponto, como at the station.',
    a: {
      c: 'mapa em texto', p: "You are at the main gate. The café is on Lake Street. My office is in the blue building. The key is in a box on the wall.",
      q: [
        { q: 'Em que rua fica o café?', o: ['Lake Street', 'Main Street', 'Blue Street'], e: 'The café is on Lake Street.' },
        { q: 'Onde está a chave? Dê a posição completa.', f: ['Dentro de uma caixa', 'A caixa está na parede'], x: 'Está dentro de uma caixa presa na parede.', e: 'The key is in a box on the wall.' },
      ],
    },
    b: {
      c: 'entrega em casa', p: "Your package is here. It isn't at the front door. It is on the bench in the garden. The receipt is in the box.",
      q: [
        { q: 'Onde está o pacote?', o: ['No banco do jardim', 'Na porta da frente', 'Na garagem'], e: 'It is on the bench in the garden.' },
        { q: 'Onde a pessoa vai achar o recibo?', f: ['Dentro da caixa'], x: 'O recibo está dentro da caixa.', e: 'The receipt is in the box.' },
      ],
    },
    cl: [
      ['gap', 'The milk is ___ the bottle.', 'in', 'on', 'at'],
      ['gap', "I'm ___ the bus stop.", 'at', 'in', 'on'],
      ['gap', 'The picture is ___ the wall.', 'on', 'in', 'at'],
      ['fix', 'The book is in the table, under the lamp.', 'The book is on the table, under the lamp.'],
    ],
    tl: [['O gato está na caixa.', 'The cat is in the box.'], ['Estou na escola.', "I'm at school."]],
    w: { c: 'casa', i: 'Um amigo vai buscar a chave da sua casa. Explique onde a chave está, com dois detalhes.', f: ['Dizer onde a chave está', 'Dar um segundo detalhe de posição'], x: ['The key is in a blue cup. The cup is on the window.'] },
    t: [
      { c: 'entrega', i: 'Avise ao entregador que você está na entrada do prédio e que a caixa está em cima da mesa.', f: ['A pessoa está na entrada', 'A caixa está em cima da mesa'], x: ["I'm at the entrance. The box is on the table."] },
      { c: 'estádio', i: 'Seu amigo está perdido. Diga que você está no portão 3 e que os bilhetes estão no seu bolso.', f: ['A pessoa está no portão 3', 'Os bilhetes estão no bolso'], x: ["I'm at gate 3. The tickets are in my pocket."] },
    ],
  },
  {
    d: 7,
    h: ['São duas informações: quem é a pessoa e onde ela está.', 'Use uma frase para cada informação. As duas podem começar igual.'],
    ex: 'O mesmo I’m serve para a identidade e para o lugar. Para o interior de uma sala, use in.',
    a: {
      c: 'recado de recepção', p: "Good morning. I'm Teresa, the receptionist. Your doctor is in room 6. The restroom is on the second floor. I'm at the front desk.",
      q: [
        { q: 'Em que sala está o médico?', o: ['Sala 6', 'Sala 2', 'Recepção'], e: 'Your doctor is in room 6.' },
        { q: 'Quem é Teresa e onde ela está?', f: ['É a recepcionista', 'Está no balcão da recepção'], x: 'Teresa é a recepcionista e está no balcão de entrada.', e: "I'm Teresa, the receptionist." },
      ],
    },
    b: {
      c: 'curso de culinária', p: "Hi! I'm Bruno, your teacher. I'm in the big kitchen on the first floor. The aprons are on the table. The students are at the door.",
      q: [
        { q: 'Onde estão os aventais?', o: ['Em cima da mesa', 'Na porta', 'No segundo andar'], e: 'The aprons are on the table.' },
        { q: 'Os alunos já entraram na cozinha? Que trecho mostra isso?', i: 1, f: ['Ainda não, eles estão na porta'], x: 'Não. O texto diz que eles estão na porta.', e: 'The students are at the door.' },
      ],
    },
    cl: [
      ['gap', "I'm Sofia and I'm ___ room 9.", 'in', 'on', 'a'],
      ['gap', '___ your teacher in this room?', 'Is', 'Are', 'Am'],
      ['fix', 'I Lucas. I am at the door.', "I'm Lucas. I am at the door.", "I'm Lucas. I'm at the door."],
      ['turn', 'Diga a mesma coisa sobre ela, com She.', "I'm a guide. I'm at the museum.", 'She is a guide. She is at the museum.'],
    ],
    tl: [['Sou o motorista. Estou na entrada.', "I'm the driver. I'm at the entrance."], ['Sou Lívia. Estou no segundo andar.', "I'm Lívia. I'm on the second floor."]],
    w: { c: 'recepção', i: 'Você chegou a uma reunião. Apresente-se à recepção e confirme a sala: é a sala 14.', f: ['Dizer quem é', 'Confirmar a sala 14'], x: ["Good morning. I'm Célia Prado. Is the meeting in room 14?", "Hi, I'm Célia. The meeting is in room 14, right?"] },
    t: [
      { c: 'curso', i: 'Primeiro dia de curso. Mande uma mensagem ao professor: você é aluno novo e está na sala 3.', f: ['Dizer que é aluno novo', 'Dizer que está na sala 3'], x: ["Hello! I'm a new student. I'm in room 3."] },
      { c: 'show', i: 'Encontre um grupo no show. Diga que você é a Mel, que está no bar e que seu chapéu é amarelo.', f: ['Dizer que é Mel', 'Dizer que está no bar', 'Dizer que o chapéu é amarelo'], x: ["I'm Mel. I'm at the bar. My hat is yellow."] },
    ],
  },
]
