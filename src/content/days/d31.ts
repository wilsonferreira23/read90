import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 31,
    h: ['Você está dizendo o que existe em um lugar, e não quem possui.', 'Conte primeiro: é um item ou são vários? A forma do verbo segue o número do que vem depois.'],
    ex: 'There is apresenta uma coisa só e there are apresenta várias. Não use have para dizer que algo existe em um lugar.',
    a: {
      c: 'anúncio de imóvel', p: "House for rent in Santa Teresa. There are three bedrooms upstairs, and there is a small office next to the kitchen. There's one full bathroom, plus a toilet near the garage. There isn't a pool, but there are two public beaches within walking distance. There's space for one car only. The owner lives next door, so there is always someone to help. No fridge or stove included.",
      q: [
        { q: 'Quantos carros cabem?', o: ['Um', 'Dois', 'Três'], e: "There's space for one car only." },
        { q: 'Que duas coisas o inquilino precisa levar para usar a cozinha?', i: 1, f: ['Geladeira', 'Fogão'], x: 'Precisa levar geladeira e fogão, porque não estão incluídos.', e: 'No fridge or stove included.' },
        { q: 'O que compensa a falta de piscina e por que é fácil conseguir ajuda?', f: ['Há duas praias públicas perto', 'O dono mora ao lado'], x: 'Há duas praias por perto, e o dono mora na casa ao lado.', e: 'The owner lives next door, so there is always someone to help.' },
      ],
    },
    b: {
      c: 'técnico · recursos de uma página', p: "Welcome to your profile page. At the top, there is a photo and a short text about you. Below that, there are four tabs: Posts, Friends, Music and Settings. There's no button to delete your account here, because many people clicked it by accident. If you want to do that, there is a link at the bottom of Settings. There are also two color themes, and a third one is coming in May.",
      q: [
        { q: 'Onde está o link para apagar a conta?', o: ['No fim da aba Settings', 'No topo da página', 'Na aba Posts'], e: 'If you want to do that, there is a link at the bottom of Settings.' },
        { q: 'Por que não há um botão para apagar a conta nessa página?', f: ['Muitas pessoas clicavam nele sem querer'], x: 'Porque muita gente clicava por acidente.', e: "There's no button to delete your account here, because many people clicked it by accident." },
      ],
    },
    cl: [
      ['gap', '___ a bank near here?', 'Is there', 'Are there', 'Has'],
      ['gap', 'There ___ twelve chairs in the room.', 'are', 'is', 'have'],
      ['fix', 'Have a problem with my key.', "There's a problem with my key.", 'There is a problem with my key.', 'I have a problem with my key.'],
      ['turn', 'Passe para o plural, com five.', 'There is a cat on the roof.', 'There are five cats on the roof.'],
    ],
    tl: [['Há uma farmácia na esquina.', "There's a pharmacy on the corner.", "There's a drugstore on the corner.", "There's a pharmacy at the corner."], ['Não há cadeiras na varanda.', "There aren't any chairs on the balcony.", 'There are no chairs on the balcony.', "There aren't any chairs on the porch."]],
    w: { c: 'descrever o que existe', i: 'Um casal estrangeiro vai alugar a sua casa nas férias. Descreva o que existe na casa e no bairro e diga algo que não existe.', f: ['Descrever o que há na casa', 'Descrever o que há no bairro', 'Dizer algo que não há'], x: ["Hello! Let me tell you about the house. There are two bedrooms, and each one has a fan. There's a big table on the porch, so you can eat outside. In the kitchen, there's everything you need: pans, plates and a good coffee maker. There isn't an air conditioner, but there are many trees, so the house stays cool. Near us, there's a bakery that opens at six, and there are two small restaurants on the main square. There's also a bike path to the river."] },
    t: [
      { c: 'técnico · página', i: 'Descreva a página inicial de um site para um colega: um menu, três fotos e nenhum campo de busca.', f: ['Há um menu', 'Há três fotos', 'Não há campo de busca'], x: ["There's a menu and there are three photos on the home page, but there isn't a search box."] },
      { c: 'acampamento', i: 'Diga a um grupo o que há no camping: dois banheiros, um rio e muitos mosquitos.', f: ['Dois banheiros', 'Um rio', 'Muitos mosquitos'], x: ['There are two bathrooms and a river at the campsite. There are also a lot of mosquitoes!'] },
    ],
  },
  {
    d: 32,
    h: ['Dá para contar uma a uma ou é uma quantidade em bloco?', 'Coisas contáveis pedem uma palavra e coisas em bloco pedem outra. Para dizer que basta, a palavra vem antes do nome.'],
    ex: 'Many vai com o que se conta: many chairs. Much vai com o que não se conta: much water. Enough antes do nome quer dizer suficiente.',
    a: {
      c: 'lista de suprimentos', p: "Hi, Gil. I checked the supplies for the summer camp. We have enough tents, but there aren't many blankets: only twelve for thirty kids. There's plenty of rice, and we don't need much oil. How many bottles of sunscreen did you buy? I found two, and that isn't enough for a week. We also have too many plastic cups, so please don't buy more. How much money is left?",
      q: [
        { q: 'Que item existe em excesso?', o: ['Copos de plástico', 'Cobertores', 'Barracas'], e: "We also have too many plastic cups, so please don't buy more." },
        { q: 'Que dois itens não são suficientes?', f: ['Cobertores', 'Protetor solar'], x: 'Faltam cobertores e protetor solar.', e: "We have enough tents, but there aren't many blankets: only twelve for thirty kids." },
        { q: 'Que duas perguntas Gil precisa responder?', f: ['Quantos frascos de protetor comprou', 'Quanto dinheiro sobrou'], x: 'Quantos protetores ele comprou e quanto dinheiro ainda há.', e: 'How much money is left?' },
      ],
    },
    b: {
      c: 'técnico · espaço em disco', p: "Your laptop is almost full. You have 6 GB free, and the update needs 15 GB, so there isn't enough space. Most of the space is used by videos: there are 212 of them. Your documents don't take up much room. Do you really need so many copies of the same movie? Delete a few, empty the trash and try again. You don't need to buy a new disk.",
      q: [
        { q: 'Por que a atualização não pode ser instalada?', o: ['Falta espaço', 'A internet está lenta', 'O disco quebrou'], e: "You have 6 GB free, and the update needs 15 GB, so there isn't enough space." },
        { q: 'O que o texto recomenda apagar e o que diz que não é preciso comprar?', f: ['Apagar alguns vídeos ou cópias de filmes', 'Não é preciso comprar um disco novo'], x: 'Apagar algumas cópias de filmes. Não precisa de disco novo.', e: 'Delete a few, empty the trash and try again.' },
      ],
    },
    cl: [
      ['gap', 'How ___ people are coming?', 'many', 'much', 'enough'],
      ['gap', "We don't have ___ time.", 'much', 'many', 'a few'],
      ['fix', 'There are too much cars here.', 'There are too many cars here.'],
      ['gap', 'Is there ___ bread for everyone?', 'enough', 'many', 'too'],
    ],
    tl: [['Quantas pilhas você comprou?', 'How many batteries did you buy?'], ['Não temos leite suficiente.', "We don't have enough milk."]],
    w: { c: 'pedir itens e quantidades', i: 'Você organiza um almoço para vinte pessoas. Escreva a quem vai ao mercado: diga o que já existe em quantidade suficiente, o que falta e quanto comprar.', f: ['Dizer o que já é suficiente', 'Dizer o que falta', 'Dizer as quantidades a comprar'], x: ["Hi, Nando. Thanks for going to the market! Twenty people are coming on Sunday, so here is the list. We have enough rice and beans, and there are plenty of onions. We don't have enough chicken, so please get five kilos. We need twenty bread rolls, three bags of ice and two big watermelons. How much cheese do we have at your house? I only found one small piece. Don't buy many sodas, because most people drink juice. I'll pay you back tonight."] },
    t: [
      { c: 'técnico · armazenamento', i: 'Pergunte ao suporte quanto espaço o seu plano tem e quantas pessoas podem usar a conta.', f: ['Perguntar quanto espaço', 'Perguntar quantas pessoas'], x: ['How much space does my plan have, and how many people can use the account?'] },
      { c: 'mudança de casa', i: 'Avise a amiga que ajuda na mudança: há caixas suficientes, mas não há muita fita e faltam duas pessoas para carregar o sofá.', f: ['Há caixas suficientes', 'Não há muita fita', 'Faltam duas pessoas para o sofá'], x: ["We have enough boxes, but we don't have much tape. We also need two more people to carry the sofa."] },
    ],
  },
  {
    d: 33,
    h: ['Não é uma escolha. É uma exigência para quem faz a ação.', 'A forma muda com he, she e it. Depois dela, o verbo fica na forma básica.'],
    ex: 'Have to indica obrigação. Com he, she e it, use has to. O verbo seguinte não muda: she has to bring.',
    a: {
      c: 'política de devolução', p: "Returns. You have thirty days to return an item. You have to bring the receipt, and the item has to be clean. If you paid by card, you have to show the same card. Shoes have to be in their original box. Gift cards can't be returned. If the item was a gift, the person who bought it has to come with you, because we only refund the original buyer.",
      q: [
        { q: 'O que não pode ser devolvido?', o: ['Vale-presente', 'Sapatos', 'Presentes'], e: "Gift cards can't be returned." },
        { q: 'Você ganhou uma blusa e quer devolvê-la. Quem precisa ir à loja com você e por quê?', f: ['A pessoa que comprou', 'A loja só devolve o dinheiro ao comprador original'], x: 'Quem comprou, porque o reembolso só é feito ao comprador.', e: 'If the item was a gift, the person who bought it has to come with you, because we only refund the original buyer.' },
        { q: 'Qual é a exigência extra para sapatos?', o: ['Estar na caixa original', 'Ter menos de sete dias', 'Estar com o cartão'], e: 'Shoes have to be in their original box.' },
      ],
    },
    b: {
      c: 'acesso a um evento', p: "Volunteers for the river cleanup, please read this. You have to arrive by 7:30 and sign the list. Everyone has to wear closed shoes and gloves. We have gloves, but you have to bring your own water. Children under twelve have to stay with an adult. Rogério has to leave at eleven with the truck, so all the bags have to be near the road before that.",
      q: [
        { q: 'O que cada voluntário precisa levar?', o: ['Água', 'Luvas', 'Sacos'], e: 'We have gloves, but you have to bring your own water.' },
        { q: 'Qual é o prazo para deixar os sacos perto da estrada e por quê?', i: 1, f: ['Antes das onze', 'Rogério sai com o caminhão às onze'], x: 'Antes das onze, porque o caminhão sai nesse horário.', e: 'Rogério has to leave at eleven with the truck, so all the bags have to be near the road before that.' },
      ],
    },
    cl: [
      ['gap', 'My sister ___ work on Saturdays.', 'has to', 'have to', 'has'],
      ['gap', 'Do we have ___ a uniform?', 'to wear', 'wear', 'wearing'],
      ['fix', 'He have to pay today.', 'He has to pay today.'],
      ['turn', 'Diga que é uma obrigação de todos.', 'We lock the door at night.', 'We have to lock the door at night.', 'We all have to lock the door at night.'],
    ],
    tl: [['Você precisa mostrar um documento com foto.', 'You have to show a photo ID.'], ['Ela tem de sair às quatro.', 'She has to leave at four.']],
    w: { c: 'explicar exigências', i: 'Um amigo vai usar a sua casa ou o seu carro por uma semana. Explique três coisas que ele tem de fazer e o motivo de pelo menos uma.', f: ['Explicar três obrigações', 'Dar o motivo de pelo menos uma'], x: ["Hi, Marcelo! The house is yours for a week, but there are a few things you have to do. You have to lock the back door at night, because the wind opens it. You also have to feed the fish every two days. Just a little food, please! On Wednesday, you have to put the trash outside before seven. The gardener has to come in on Friday morning, so please leave the gate open for him. Everything else is easy. Use the bikes and enjoy the porch!"] },
    t: [
      { c: 'evento', i: 'Escreva a lista de acesso a um show: todos têm de mostrar o ingresso, e menores de 16 têm de ir com um adulto.', f: ['Todos têm de mostrar o ingresso', 'Menores de 16 têm de ir com um adulto'], x: ['Everyone has to show a ticket. People under 16 have to come with an adult.'] },
      { c: 'técnico · senha', i: 'Explique a regra de senha a um usuário: ela tem de ter doze caracteres e ele tem de trocá-la a cada ano.', f: ['A senha tem de ter doze caracteres', 'É preciso trocar a cada ano'], x: ['Your password has to have twelve characters, and you have to change it every year.'] },
    ],
  },
  {
    d: 34,
    h: ['Se a pessoa fizer isso, ela quebra uma regra ou só faz algo desnecessário?', 'Uma forma fecha a porta. A outra diz que não há exigência. Escolha pela consequência.'],
    ex: 'Must not proíbe. Do not have to diz que não é necessário, mas a pessoa pode fazer se quiser. Trocar um pelo outro muda a regra.',
    a: {
      c: 'regras de acesso', p: "Laboratory rules. You must not eat or drink inside the lab. You don't have to wear a white coat in the computer area, but you must wear one near the chemicals. Visitors don't have to book a time, but they must not enter alone. You must not open the yellow cabinet: only Dr. Sá has permission. You don't have to clean the machines. Our team does that every evening.",
      q: [
        { q: 'O que é proibido para visitantes?', o: ['Entrar sozinhos', 'Entrar sem hora marcada', 'Usar jaleco'], e: "Visitors don't have to book a time, but they must not enter alone." },
        { q: 'O jaleco é obrigatório? Explique a diferença entre as áreas.', f: ['Não é obrigatório na área dos computadores', 'É obrigatório perto dos produtos químicos'], x: 'Na área dos computadores é opcional, mas perto dos produtos químicos é obrigatório.', e: "You don't have to wear a white coat in the computer area, but you must wear one near the chemicals." },
        { q: 'Se um visitante limpar uma máquina, ele quebra uma regra?', i: 1, f: ['Não, limpar as máquinas é só desnecessário'], x: 'Não. O texto diz que não é preciso, e não que é proibido.', e: "You don't have to clean the machines." },
      ],
    },
    b: {
      c: 'termos de uma reserva', p: "Your cabin booking. You don't have to print this page; a photo on your phone is fine. You don't have to pay today, but you must pay before you arrive. You must not bring more than four guests. Fires are allowed only in the metal ring, and you must not leave them alone. You don't have to strip the beds when you go. Quiet time starts at ten, so you must not play music outside after that.",
      q: [
        { q: 'O que não é necessário fazer na saída?', o: ['Tirar a roupa de cama', 'Apagar o fogo', 'Pagar a reserva'], e: "You don't have to strip the beds when you go." },
        { q: 'O que o texto diz sobre o pagamento: precisa ser hoje? Até quando deve ser feito?', f: ['Não precisa ser hoje', 'Precisa ser feito antes da chegada'], x: 'Não precisa pagar hoje, mas tem de pagar antes de chegar.', e: "You don't have to pay today, but you must pay before you arrive." },
      ],
    },
    cl: [
      ['gap', 'Entry is free. You ___ pay.', "don't have to", 'must not', 'have to'],
      ['gap', 'The water is dangerous. You ___ drink it.', 'must not', "don't have to", 'have to'],
      ['fix', "You don't must smoke here.", 'You must not smoke here.', "You mustn't smoke here."],
      ['turn', 'Diga que isso é opcional.', 'You have to wear a tie.', "You don't have to wear a tie."],
    ],
    tl: [['Você não precisa esperar por mim.', "You don't have to wait for me."], ['É proibido alimentar os animais.', 'You must not feed the animals.']],
    w: { c: 'proibição e opção', i: 'Você administra um prédio com piscina. Escreva as regras: duas coisas proibidas e duas coisas que não são necessárias. Explique o motivo de uma proibição.', f: ['Escrever duas proibições', 'Escrever duas coisas não necessárias', 'Explicar o motivo de uma proibição'], x: ["Pool rules. Please read this before you swim. You must not run near the water, because the floor is slippery and two children fell last month. You must not bring glass bottles or plates to the pool area. You don't have to book a time during the week, but weekends are busy. You don't have to bring a towel: there are clean ones in the blue cabinet. Guests are welcome. They don't have to pay, but they must stay with a resident. The pool closes at nine every night."] },
    t: [
      { c: 'reserva', i: 'Explique a um hóspede: ele não precisa deixar a chave na recepção, mas não pode levar animais para o quarto.', f: ['Não é preciso deixar a chave na recepção', 'É proibido levar animais para o quarto'], x: ["You don't have to leave your key at the front desk, but you must not take animals to your room."] },
      { c: 'técnico · dados', i: 'Oriente um colega: ele não pode mandar senhas por e-mail, mas não precisa mudar a dele hoje.', f: ['É proibido mandar senhas por e-mail', 'Não é preciso mudar a senha hoje'], x: ["You must not send passwords by email. You don't have to change yours today."] },
    ],
  },
  {
    d: 35,
    h: ['É um conselho, e não uma ordem.', 'O verbo do conselho não muda com a pessoa. Depois dele, use a forma básica, sem to. Acrescente o motivo.'],
    ex: 'Should dá um conselho e vale para todas as pessoas. O verbo seguinte vem sem to: you should save. Um motivo com because ajuda o leitor a decidir.',
    a: {
      c: 'técnico · dúvida de um usuário', p: "Question: My phone gets very hot when I play games. Should I worry? — Answer: A little heat is normal, but you shouldn't play while the phone is charging, because that makes it hotter. You should also take off the case during long games. If the screen shows a temperature warning, stop immediately. You shouldn't put the phone in the fridge! Fast cooling can create water inside it. If it happens every day, a technician should look at the battery.",
      q: [
        { q: 'O que o texto diz para não fazer enquanto se joga?', o: ['Carregar o celular', 'Tirar a capa', 'Diminuir o brilho'], e: "A little heat is normal, but you shouldn't play while the phone is charging, because that makes it hotter." },
        { q: 'Por que não se deve colocar o celular na geladeira?', f: ['O resfriamento rápido pode criar água dentro dele'], x: 'Porque esfriar rápido pode formar água lá dentro.', e: 'Fast cooling can create water inside it.' },
        { q: 'Em que caso um técnico deve ver a bateria?', o: ['Se acontece todos os dias', 'Se o celular é novo', 'Se a capa é grossa'], e: 'If it happens every day, a technician should look at the battery.' },
      ],
    },
    b: {
      c: 'conselho de viagem', p: "You're going to Lençóis in July? Great choice! You should book a guide before you go, because the good ones are busy that month. You shouldn't wear new shoes on the sand. Go barefoot or take old sandals. Should you rent a car? I don't think so. The roads are difficult, and the tour trucks go everywhere. You should definitely see the lagoons at sunset. Take a jacket, too. It gets windy.",
      q: [
        { q: 'O que levar por causa do vento?', o: ['Uma jaqueta', 'Sapatos novos', 'Uma barraca'], e: 'Take a jacket, too.' },
        { q: 'O amigo recomenda alugar carro? Dê os dois motivos.', f: ['Não recomenda', 'As estradas são difíceis', 'Os caminhões de passeio vão a todos os lugares'], x: 'Não, porque as estradas são ruins e os caminhões de passeio vão a toda parte.', e: 'The roads are difficult, and the tour trucks go everywhere.' },
      ],
    },
    cl: [
      ['gap', 'You should ___ more water.', 'drink', 'to drink', 'drinking'],
      ['gap', 'It is late. The kids ___ be in bed.', 'should', 'do', 'did'],
      ['fix', 'She should to see a doctor.', 'She should see a doctor.'],
      ['turn', 'Transforme em conselho negativo.', 'You drive when you are tired.', "You shouldn't drive when you're tired."],
    ],
    tl: [['Você deveria falar com a professora.', 'You should talk to the teacher.', 'You should speak to the teacher.', 'You should talk to your teacher.'], ['Não deveríamos gastar tanto.', "We shouldn't spend so much.", "We shouldn't spend that much."]],
    w: { c: 'recomendar com motivo', i: 'Um amigo dorme mal e trabalha até tarde. Dê três conselhos e explique o motivo de dois deles.', f: ['Dar três conselhos', 'Explicar o motivo de dois conselhos'], x: ["Hi, Tadeu. I'm sorry you're sleeping badly. I had the same problem last year, so here is what I think. First, you should stop working at least one hour before bed, because your brain needs time to slow down. You shouldn't drink coffee after lunch, either. It stays in your body for many hours. Also, you should tell your boss how you feel. Maybe she doesn't know that you answer emails at midnight. If nothing changes in two weeks, you should talk to a doctor."] },
    t: [
      { c: 'viagem', i: 'Uma turista quer conhecer a sua cidade em um dia. Dê um conselho sobre o que ver e outro sobre o que evitar.', f: ['Aconselhar o que ver', 'Aconselhar o que evitar'], x: ["You should visit the old market in the morning. You shouldn't drive downtown because parking is impossible."] },
      { c: 'técnico · cópia', i: 'Aconselhe um colega que guarda tudo só no computador: ele deveria fazer uma cópia por semana. Dê o motivo.', f: ['Aconselhar uma cópia por semana', 'Dar o motivo'], x: ['You should make a copy of your files every week because computers can break at any time.'] },
    ],
  },
  {
    d: 36,
    h: ['Qual parte é a condição e qual é a consequência?', 'A condição fica no presente, mesmo falando do futuro. A consequência leva o auxiliar de futuro.'],
    ex: 'Depois de if, use o presente: if it rains. O resultado leva will: we’ll cancel. Se o if abre a frase, separe as partes com vírgula.',
    a: {
      c: 'condições de cancelamento', p: "Cooking class: cancellation rules. If you cancel five days before the class, you'll get all your money back. If you cancel two to four days before, we'll give you a credit for another class. If you cancel later than that, you won't get anything, but you can send a friend in your place. If fewer than four people sign up, we will cancel the class and call everyone. If you're late, we'll wait ten minutes.",
      q: [
        { q: 'O que recebe quem cancela três dias antes?', o: ['Um crédito para outra aula', 'Todo o dinheiro', 'Nada'], e: "If you cancel two to four days before, we'll give you a credit for another class." },
        { q: 'O que ainda pode fazer quem desiste na véspera?', f: ['Mandar um amigo no lugar'], x: 'Pode mandar um amigo em seu lugar.', e: "If you cancel later than that, you won't get anything, but you can send a friend in your place." },
        { q: 'Em que situação a própria escola cancela a aula?', f: ['Se menos de quatro pessoas se inscreverem'], x: 'Quando há menos de quatro inscritos.', e: 'If fewer than four people sign up, we will cancel the class and call everyone.' },
      ],
    },
    b: {
      c: 'técnico · comportamento de um botão', p: "What does the green button do? If you press it once, the machine will start. If you hold it for three seconds, the machine will clean itself, so don't do that with coffee inside! If the light turns orange, there's no water. If you add water and the light is still orange, unplug the machine and wait a minute. If you press the button again too soon, nothing will happen.",
      q: [
        { q: 'O que acontece se o botão ficar pressionado por três segundos?', o: ['A máquina se limpa', 'A máquina desliga', 'A luz fica laranja'], e: "If you hold it for three seconds, the machine will clean itself, so don't do that with coffee inside!" },
        { q: 'O que significa a luz laranja e o que fazer se ela continuar acesa depois de pôr água?', f: ['Falta água', 'Tirar da tomada e esperar um minuto'], x: 'Falta água. Se continuar, é preciso tirar da tomada e esperar um minuto.', e: 'If you add water and the light is still orange, unplug the machine and wait a minute.' },
      ],
    },
    cl: [
      ['gap', 'If you ___ now, you will catch the train.', 'leave', 'will leave', 'left'],
      ['gap', 'If the baby wakes up, I ___ him some milk.', 'will give', 'gave', 'giving'],
      ['fix', 'If it will be sunny, we will go to the beach.', "If it's sunny, we'll go to the beach.", 'If it is sunny, we will go to the beach.'],
      ['turn', 'Una em uma condição com if.', 'You study every day. You will pass the exam.', "If you study every day, you'll pass the exam.", "You'll pass the exam if you study every day."],
    ],
    tl: [['Se eu terminar cedo, vou te ligar.', "If I finish early, I'll call you.", "I'll call you if I finish early."], ['Se você não regar a planta, ela vai morrer.', "If you don't water the plant, it will die.", 'The plant will die if you do not water it.']],
    w: { c: 'explicar dois resultados', i: 'Um grupo de amigos quer viajar, mas o tempo está incerto. Explique o que vocês vão fazer se chover e o que vão fazer se fizer sol. Diga até quando decidem.', f: ['Dizer o que farão se chover', 'Dizer o que farão se fizer sol', 'Dizer o prazo da decisão'], x: ["Hi, everyone. I checked the forecast for Saturday, and nobody seems sure, so let's make two plans. If it's sunny, we'll drive to the waterfall and have a picnic there. Lia will bring the fruit, and I'll take my speaker. If it rains, the road to the waterfall will be dangerous, so we'll stay in town. We'll visit the train museum, and if it closes early, we'll cook pasta at my place. I'll decide on Friday night and send you a message before ten. If you have a better idea, tell me!"] },
    t: [
      { c: 'técnico · botão', i: 'Explique a um usuário: se ele clicar em Salvar, o texto vai para a nuvem; se ele fechar a janela, vai perder as mudanças.', f: ['Se clicar em Salvar, o texto vai para a nuvem', 'Se fechar a janela, perde as mudanças'], x: ["If you click Save, the text will go to the cloud. If you close the window, you'll lose your changes."] },
      { c: 'filhos', i: 'Combine com uma criança: se ela arrumar o quarto, vocês vão ao parque.', f: ['Condição: arrumar o quarto', 'Resultado: ir ao parque'], x: ["If you clean your room, we'll go to the park."] },
    ],
  },
  {
    d: 37,
    h: ['Qual é o resultado normal e o que faria isso mudar?', 'A palavra da exceção já traz a negação dentro dela. O verbo que vem depois fica afirmativo.'],
    ex: 'Unless quer dizer a menos que, ou se não. O verbo depois dele fica afirmativo: unless you cancel, e não unless you don’t cancel.',
    a: {
      c: 'regra de renovação', p: "Magazine subscription. Your plan renews on the first day of each month unless you cancel before the 25th. We won't charge you more unless you choose a bigger plan. Unless you tell us your new address, we'll keep sending the magazine to the old one. You can pause the plan for two months. Unless you start it again, it will end after that, and you won't receive any more emails.",
      q: [
        { q: 'Até que dia é preciso cancelar para o plano não renovar?', o: ['Antes do dia 25', 'No primeiro dia do mês', 'Em dois meses'], e: 'Your plan renews on the first day of each month unless you cancel before the 25th.' },
        { q: 'O que acontece com um plano em pausa se a pessoa não fizer nada?', f: ['O plano termina depois de dois meses'], x: 'Depois de dois meses ele acaba.', e: "Unless you start it again, it will end after that, and you won't receive any more emails." },
        { q: 'Em que caso o preço aumenta?', o: ['Se a pessoa escolher um plano maior', 'Se ela mudar de endereço', 'Se ela pausar o plano'], e: "We won't charge you more unless you choose a bigger plan." },
      ],
    },
    b: {
      c: 'prazo de inscrição', p: "The city chess tournament is open to everyone. You can sign up until May 10 unless all 64 places are taken before that. We'll play in the main square unless it rains; in that case, look for us inside the bus station. Players can't bring phones to the table unless they are waiting for a medical call. If so, tell the judge first. Games last one hour. Unless a player asks for a break, there is no pause.",
      q: [
        { q: 'Onde será o torneio se chover?', o: ['Dentro da rodoviária', 'Na praça principal', 'Na escola'], e: "We'll play in the main square unless it rains; in that case, look for us inside the bus station." },
        { q: 'O prazo de 10 de maio é garantido? Explique.', i: 1, f: ['Não, a inscrição fecha antes se as 64 vagas acabarem'], x: 'Não, porque pode fechar antes, se as 64 vagas forem preenchidas.', e: 'You can sign up until May 10 unless all 64 places are taken before that.' },
      ],
    },
    cl: [
      ['gap', "I hate the rain. I'll go for a run ___ it rains.", 'unless', 'if', 'because'],
      ['gap', 'Unless you ___, you will miss the bus.', 'hurry', "don't hurry", 'hurried'],
      ['fix', "Unless you don't have a ticket, you can't enter.", "Unless you have a ticket, you can't enter.", "You can't enter unless you have a ticket."],
      ['turn', 'Reescreva com unless.', "If you don't call, we will cancel the order.", 'Unless you call, we will cancel the order.', 'We will cancel the order unless you call.'],
    ],
    tl: [['Vou dormir cedo, a menos que você precise de mim.', "I'll go to bed early unless you need me."], ['A loja abre todos os dias, a menos que seja feriado.', "The store opens every day unless it's a holiday.", "The store is open every day unless it's a holiday."]],
    w: { c: 'reformular exceção', i: 'Você aluga bicicletas. Explique aos clientes as regras do aluguel: diga o que acontece normalmente e duas exceções. Use exemplos claros.', f: ['Explicar a regra normal', 'Explicar uma primeira exceção', 'Explicar uma segunda exceção'], x: ["Welcome to Pedal Bikes! You can keep the bike for the whole day unless you booked the half-day price. In that case, please bring it back by one o'clock. We close at six, and we'll charge you for an extra day unless you call us before that. For example, if you have a flat tire at five, just send a message and we'll wait for you. You don't have to leave money with us, but we need to see your ID. Unless the bike comes back broken, you won't pay anything else. Helmets are free. Enjoy the ride!"] },
    t: [
      { c: 'inscrição', i: 'Avise um colega: a inscrição no curso termina na sexta, a menos que as vagas acabem antes.', f: ['A inscrição termina na sexta', 'Exceção: as vagas acabarem antes'], x: ['You can sign up for the course until Friday unless it fills up before that.'] },
      { c: 'família', i: 'Diga aos seus pais que você chega às oito, a menos que o trânsito esteja ruim.', f: ['Chega às oito', 'Exceção: trânsito ruim'], x: ["I'll arrive at eight unless the traffic is bad."] },
    ],
  },
  {
    d: 38,
    h: ['Qual ação vem primeiro na vida real, mesmo que apareça depois na frase?', 'Depois da palavra de ordem, use sujeito e verbo ou o verbo com -ing. Confira se a sequência continua a mesma.'],
    ex: 'Before e after ligam duas ações. Trocar as partes de lugar não muda a ordem real, desde que a palavra continue junto da ação certa.',
    a: {
      c: 'manual de instalação', p: "Installing your ceiling fan. Before you start, turn off the power in the room. After opening the box, count the screws: there should be eight. Attach the metal base to the ceiling before you connect the wires. After connecting them, check that the blue wire touches nothing else. Put the blades on last. Don't turn on the power before every screw is tight. After an hour of use, stop the fan and check the screws again.",
      q: [
        { q: 'O que se faz antes de ligar os fios?', o: ['Prender a base de metal no teto', 'Colocar as pás', 'Ligar a energia'], e: 'Attach the metal base to the ceiling before you connect the wires.' },
        { q: 'Quando se pode religar a energia e o que fazer depois de uma hora de uso?', f: ['Só depois de apertar todos os parafusos', 'Parar o ventilador e conferir os parafusos'], x: 'Só com todos os parafusos apertados. Depois de uma hora, é preciso parar e conferir de novo.', e: "Don't turn on the power before every screw is tight." },
        { q: 'O que é instalado por último?', o: ['As pás', 'A base', 'Os fios'], e: 'Put the blades on last.' },
      ],
    },
    b: {
      c: 'receita curta', p: "My grandmother's banana cake. Before mixing anything, heat the oven. Mash three old bananas and add two eggs. Mix the sugar with the butter before you add the flour, not after. After pouring the dough into the pan, put cinnamon on top. Bake it for forty minutes. The hardest part comes after that: wait until the cake is cold before you cut it. I never do, and it always breaks.",
      q: [
        { q: 'O que se mistura antes de colocar a farinha?', o: ['Açúcar e manteiga', 'Canela e banana', 'Ovos e canela'], e: 'Mix the sugar with the butter before you add the flour, not after.' },
        { q: 'Por que o bolo de quem escreve sempre quebra?', i: 1, f: ['A pessoa corta o bolo antes de ele esfriar'], x: 'Porque ela não espera o bolo esfriar para cortar.', e: 'I never do, and it always breaks.' },
      ],
    },
    cl: [
      ['gap', 'Wash your hands ___ you eat. Your food must stay clean.', 'before', 'after', 'until'],
      ['gap', 'After ___ the room, turn off the light.', 'leaving', 'leave', 'left'],
      ['fix', 'Before to leave, close the windows.', 'Before leaving, close the windows.', 'Before you leave, close the windows.'],
      ['turn', 'Reescreva com after, mantendo a mesma ordem das ações.', 'I had a shower before I went out.', 'I went out after I had a shower.', 'After I had a shower, I went out.', 'I went out after having a shower.'],
    ],
    tl: [['Leia o contrato antes de assinar.', 'Read the contract before you sign it.', 'Read the contract before signing it.', 'Read the contract before signing.', 'Before you sign the contract, read it.'], ['Depois do almoço, vamos ao museu.', "After lunch, we'll go to the museum.", "After lunch, we're going to the museum.", "We'll go to the museum after lunch."]],
    w: { c: 'instruir sem inverter etapas', i: 'Ensine alguém a fazer algo que você sabe: trocar um pneu, passar uma camisa, plantar uma muda. Dê pelo menos quatro passos e marque a ordem.', f: ['Dizer o que está ensinando', 'Dar pelo menos quatro passos', 'Marcar a ordem dos passos'], x: ["Here is how I plant tomatoes in a pot. Before you begin, choose a sunny place, because tomatoes need at least six hours of light. First, make small holes in the bottom of the pot. Then put some stones inside and cover them with soil. After that, make a hole with your finger and put in the young plant. Water it slowly after you press the soil. Don't use a small pot, or the roots will stop growing. After two weeks, tie the plant to a stick before it falls over. You'll have tomatoes in about two months."] },
    t: [
      { c: 'receita', i: 'Explique a ordem de um arroz simples: lavar o arroz antes de cozinhar e pôr o sal depois da água.', f: ['Lavar o arroz antes de cozinhar', 'Pôr o sal depois da água'], x: ['Wash the rice before you cook it, and add the salt after the water.'] },
      { c: 'técnico · troca de celular', i: 'Oriente uma cliente: salvar as fotos antes de apagar o celular velho e só vendê-lo depois de tirar o chip.', f: ['Salvar as fotos antes de apagar o celular', 'Tirar o chip antes de vender'], x: ['Save your photos before you erase your old phone. Sell it only after you remove the SIM card.'] },
    ],
  },
]
