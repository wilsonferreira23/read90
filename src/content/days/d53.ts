import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 53,
    h: ['A frase fala de saber fazer ou de estar autorizado?', 'Nomeie o grupo e o que ele pode fazer. Se só um grupo pode, a palavra de limite vem antes desse grupo.'],
    ex: 'Can mostra permissão ou capacidade. May é a permissão mais formal. Only antes do grupo limita quem pode: Only members can vote.',
    a: {
      c: 'técnico · regras de equipe', p: "Who can do what in our shared calendar? Everyone on the team can see all events. Only managers can create events for the whole company, but anyone may create one for their own group. You can invite people from outside; however, they can't see the list of guests. Interns may edit events only during their first project, with a manager in copy. Rui can speak Mandarin, so he may join the calls with Shanghai, even when he isn't on the list. Nobody can delete an event that has already happened.",
      q: [
        { q: 'Quem pode criar eventos para a empresa inteira?', o: ['Só os gerentes', 'Todos', 'Os estagiários'], e: 'Only managers can create events for the whole company, but anyone may create one for their own group.' },
        { q: 'O que um convidado de fora não consegue ver?', o: ['A lista de convidados', 'O horário', 'O nome do evento'], e: "You can invite people from outside; however, they can't see the list of guests." },
        { q: 'Na frase sobre Rui, o que é capacidade e o que é permissão?', i: 1, f: ['Falar mandarim é uma capacidade', 'Participar das ligações com Xangai é uma permissão'], x: 'Ele sabe falar mandarim, e por isso está autorizado a entrar nas ligações com Xangai.', e: "Rui can speak Mandarin, so he may join the calls with Shanghai, even when he isn't on the list." },
      ],
    },
    b: {
      c: 'regulamento de biblioteca', p: "Reading room rules. Anyone may use the reading room, but only people with a card can take books home. You may bring a laptop and a bottle of water. Food is not allowed. Children can stay in the room if an adult is with them. Old newspapers can be read only at the front desk, with gloves, and they may not be photographed with a flash. If you can't reach a book, don't climb the shelves! Ask us. Members can keep a book for three weeks and may renew it twice.",
      q: [
        { q: 'O que pode fazer quem não tem cartão?', o: ['Usar a sala de leitura', 'Levar livros para casa', 'Renovar um livro'], e: 'Anyone may use the reading room, but only people with a card can take books home.' },
        { q: 'Que regras valem para ler e para fotografar os jornais antigos?', f: ['Só podem ser lidos no balcão, com luvas', 'Não podem ser fotografados com flash'], x: 'Devem ser lidos no balcão com luvas, e não se pode usar flash.', e: 'Old newspapers can be read only at the front desk, with gloves, and they may not be photographed with a flash.' },
      ],
    },
    cl: [
      ['gap', '___ nurses can open this cabinet. Nobody else.', 'Only', 'Alone', 'Every'],
      ['gap', 'You ___ leave early today. I talked to the boss.', 'may', 'may to', 'can to'],
      ['fix', 'Members can to use the pool.', 'Members can use the pool.'],
      ['turn', 'Diga que só os sócios têm essa permissão.', 'Members can vote.', 'Only members can vote.'],
    ],
    tl: [['Só os pais podem buscar as crianças.', 'Only parents can pick up the children.', 'Only parents can pick up the kids.', 'Only parents may pick up the children.'], ['Vocês podem tirar fotos, mas não podem usar flash.', "You can take pictures, but you can't use a flash.", "You can take photos, but you can't use a flash."]],
    w: { c: 'explicar acessos', i: 'Um centro cultural tem visitantes, alunos e professores. Explique o que cada grupo pode fazer, o que só um grupo pode fazer e uma proibição para todos.', f: ['Dizer o que cada grupo pode fazer', 'Dizer o que só um grupo pode fazer', 'Dizer uma proibição para todos'], x: ["Welcome to Casa das Artes! Here is a short guide to who can do what. Visitors can see the exhibition for free and may sit in on one class before they decide to join. Students can use the studios from eight to eight, and they may invite one friend on Saturdays. They can also borrow brushes and paint, but they have to return them on the same day. Only teachers can use the oven, because it gets extremely hot and several people were hurt in the past. Teachers may also change the time of a class if all the students agree. Nobody can smoke or bring animals into the building, except guide dogs. If you'd like to sell your work in our shop, please talk to Zilda. Anyone may do that, even visitors."] },
    t: [
      { c: 'parque', i: 'Escreva a placa de um parque: ciclistas podem usar o caminho azul, mas só pedestres podem atravessar a ponte.', f: ['Ciclistas podem usar o caminho azul', 'Só pedestres podem atravessar a ponte'], x: ['Cyclists can use the blue path, but only people on foot can cross the bridge.', 'Cyclists may use the blue path, but only pedestrians may cross the bridge.'] },
      { c: 'técnico · acesso', i: 'Explique a uma colega nova: ela pode ler os relatórios, mas só o financeiro pode alterá-los.', f: ['Ela pode ler os relatórios', 'Só o financeiro pode alterar'], x: ['You can read the reports, but only the finance team can change them.'] },
    ],
  },
  {
    d: 54,
    h: ['O que precisa ser feito e o que não pode mudar?', 'Dê a ação primeiro. Depois una a restrição com a palavra que indica ausência, seguida do verbo com -ing.'],
    ex: 'Without pede o verbo com -ing: without changing. Keep mantém algo como está: keep the title short.',
    a: {
      c: 'técnico · instrução para uma IA', p: "Rewrite the text below for ten-year-old readers. Keep it under 120 words, and use short sentences. Don't change the names of the planets or any of the numbers. Explain “gravity” with an everyday example, without using the words “force” or “mass.” Keep the friendly tone of the original, but remove the joke about the teacher. If a fact in the text seems wrong, don't correct it: put a question mark after it, so that I can check. Give me only the final text, without a title or an introduction.",
      q: [
        { q: 'O que deve ser feito com um fato que pareça errado?', o: ['Marcar com um ponto de interrogação', 'Corrigir', 'Apagar'], e: "If a fact in the text seems wrong, don't correct it: put a question mark after it, so that I can check." },
        { q: 'O texto proíbe mudar duas coisas. Quais são?', f: ['Os nomes dos planetas', 'Os números'], x: 'Os nomes dos planetas e os números.', e: "Don't change the names of the planets or any of the numbers." },
        { q: 'O resultado “Gravity is a force that pulls you down” respeita o pedido? Por quê?', i: 1, f: ['Não, porque usa a palavra “force”, que foi proibida'], x: 'Não, porque a palavra “force” não podia ser usada.', e: 'Explain “gravity” with an everyday example, without using the words “force” or “mass.”' },
      ],
    },
    b: {
      c: 'pedido a uma costureira', p: "Dear Zuza, thank you for fixing my mother's wedding dress. Please make it five centimeters shorter without cutting the lace at the bottom. She sewed it herself. You can change the sleeves in any way you like, but keep the buttons: they came from my grandmother's coat. Could you wash it without using hot water? The cloth is old. I'd like the waist a little tighter, but leave enough room for me to dance and eat! Don't worry about the small stain on the back. Nobody will see it.",
      q: [
        { q: 'De onde vieram os botões?', o: ['Do casaco da avó', 'De uma loja', 'De outro vestido'], e: "You can change the sleeves in any way you like, but keep the buttons: they came from my grandmother's coat." },
        { q: 'O que a costureira tem liberdade para mudar e o que não pode cortar?', f: ['Pode mudar as mangas', 'Não pode cortar a renda da barra'], x: 'As mangas ela pode mudar como quiser, mas a renda da barra não pode ser cortada.', e: 'Please make it five centimeters shorter without cutting the lace at the bottom.' },
      ],
    },
    cl: [
      ['gap', 'Fix the chair without ___ the color.', 'changing', 'change', 'to change'],
      ['gap', '___ the text short, please.', 'Keep', 'Stay', 'Without'],
      ['fix', 'Translate the letter without to change the names.', 'Translate the letter without changing the names.'],
      ['turn', 'Una as duas partes com without.', 'Clean the table. Do not move the papers.', 'Clean the table without moving the papers.'],
    ],
    tl: [['Corte meu cabelo sem mudar a franja.', 'Cut my hair without changing the bangs.', 'Cut my hair without changing my bangs.'], ['Mantenha a lista em ordem alfabética.', 'Keep the list in alphabetical order.']],
    w: { c: 'objetivo e limites', i: 'Peça a uma IA, a um designer ou a um amigo que escreva um convite para a festa de 80 anos da sua avó. Diga o objetivo, o público, duas restrições e o que não pode faltar.', f: ['Dizer o objetivo', 'Dizer o público', 'Dar duas restrições', 'Dizer o que não pode faltar'], x: ["Please write an invitation for my grandmother's 80th birthday party. The guests are her family and her old friends from the sewing club, so many of them are over seventy. Use large letters and simple words, and keep the text under 80 words. The tone should be warm and happy, without making jokes about her age. She hates that! Include the date (Sunday, May 18), the time (noon) and the address: Rua das Acácias, 40. Mention that lunch will be served in the garden and that there is a ramp for wheelchairs. Don't say that my uncle is coming from Canada, because it's a surprise and she'll probably read the invitation. Give me two versions, one more formal than the other. Don't add any pictures. My cousin will draw some flowers around the text."] },
    t: [
      { c: 'colega', i: 'Peça a um colega que arrume a sala de reunião sem mexer no quadro branco e que deixe a janela aberta.', f: ['Arrumar a sala', 'Não mexer no quadro branco', 'Deixar a janela aberta'], x: ['Please clean the meeting room without touching the whiteboard, and keep the window open.'] },
      { c: 'técnico · texto', i: 'Peça a uma IA que traduza um e-mail para o inglês, sem traduzir os nomes dos produtos e com no máximo cinco frases.', f: ['Traduzir o e-mail para o inglês', 'Não traduzir os nomes dos produtos', 'No máximo cinco frases'], x: ['Translate this email into English without translating the product names. Keep it to five sentences or fewer.'] },
    ],
  },
  {
    d: 55,
    h: ['O que você já terminou e de quem depende o resto?', 'Separe em duas partes: o que está concluído e o que ainda espera. O verbo da espera pede uma preposição.'],
    ex: 'Use waiting for com aquilo que falta chegar: waiting for approval. Dizer quem ou o que bloqueia ajuda o leitor a agir.',
    a: {
      c: 'técnico · notas de projeto', p: "Museum audio guide: notes from Thursday. The texts for rooms 1 to 4 are done, and Amparo has recorded three of them. We're still waiting for the photos of room 5; the photographer promised them for Monday. The app works on Android, but we can't publish it for iPhone yet because we're waiting for Apple's approval. That usually takes two or three days, and there's nothing we can do about it. Meanwhile, Sílvio is testing the map. The biggest risk is room 6: it's closed for repairs, and nobody knows when it will open.",
      q: [
        { q: 'Quantos textos já foram gravados?', o: ['Três', 'Quatro', 'Cinco'], e: 'The texts for rooms 1 to 4 are done, and Amparo has recorded three of them.' },
        { q: 'O que impede a publicação no iPhone? A equipe pode acelerar isso?', f: ['Falta a aprovação da Apple', 'A equipe não pode fazer nada para acelerar'], x: 'Falta a aprovação da Apple, e a equipe não tem como apressar.', e: "The app works on Android, but we can't publish it for iPhone yet because we're waiting for Apple's approval." },
        { q: 'Por que a sala 6 é o maior risco? Dê os dois motivos.', f: ['Está fechada para reforma', 'Ninguém sabe quando vai abrir'], x: 'Porque está em obras e ninguém sabe quando reabre.', e: "The biggest risk is room 6: it's closed for repairs, and nobody knows when it will open." },
      ],
    },
    b: {
      c: 'acompanhar uma obra', p: "Hi, Dona Cida. Here's the news about your kitchen. The old cabinets are out, and the walls are ready for paint. The electrician finished this morning, so you can use the outlets again. We're waiting for two things: the sink, which is still at the store, and your decision about the color. Did you choose between white and light green? Without the color, we can't paint, and without paint, we can't hang the new cabinets. If you tell me today, we'll still finish by the 20th. If not, I'll need three more days.",
      q: [
        { q: 'O que já pode ser usado na cozinha?', o: ['As tomadas', 'A pia', 'Os armários novos'], e: 'The electrician finished this morning, so you can use the outlets again.' },
        { q: 'Por que a decisão da cor atrasa a colocação dos armários? Explique os dois passos.', i: 1, f: ['Sem a cor não dá para pintar', 'Sem pintar não dá para pendurar os armários'], x: 'Porque a pintura depende da cor, e os armários só entram depois da pintura.', e: "Without the color, we can't paint, and without paint, we can't hang the new cabinets." },
      ],
    },
    cl: [
      ['gap', "We're waiting ___ the results.", 'for', 'to', 'by'],
      ['gap', 'The first part is ___. We finished it yesterday.', 'done', 'do', 'waiting'],
      ['fix', "I'm waiting your answer.", "I'm waiting for your answer.", 'I am waiting for your answer.'],
      ['turn', 'Diga o que falta, com we’re waiting for.', "The key hasn't arrived yet.", "We're waiting for the key.", "We're still waiting for the key."],
    ],
    tl: [['O texto está pronto. Estamos esperando as fotos.', "The text is ready. We're waiting for the photos.", "The text is done. We're waiting for the photos.", "The text is ready. We're waiting for the pictures."], ['Ainda estou esperando a resposta do médico.', "I'm still waiting for the doctor's answer.", "I'm still waiting for an answer from the doctor.", "I'm still waiting for the doctor's reply."]],
    w: { c: 'atualização curta', i: 'Você organiza uma exposição de fotos no bairro. Escreva uma atualização ao grupo: o que está pronto, o que está em andamento, o que está bloqueado e de quem depende.', f: ['Dizer o que está pronto', 'Dizer o que está em andamento', 'Dizer o que está bloqueado e de quem depende'], x: ["Hi, everyone. The exhibition opens in two weeks, so here's where we are. We've chosen the thirty photos, and all of them are printed. The church lent us its hall for free, and Marlene has already cleaned it. I'm writing the small cards with the name of each photographer. I've finished eighteen, and I'll do the rest on Sunday. We have one real problem. The frames are ready at the shop, but we're waiting for the money from the neighborhood association, and we can't pick them up without paying. Mr. Teles is the only person who can sign the check, and he's traveling until Thursday. Does anyone have his son's phone number? If we don't have the frames by the 12th, we'll hang the photos with clips. It won't be as pretty, but it will work."] },
    t: [
      { c: 'obra', i: 'Atualize o dono da casa: o telhado está pronto, mas vocês estão esperando as janelas, que chegam na quarta.', f: ['O telhado está pronto', 'Estão esperando as janelas', 'As janelas chegam na quarta'], x: ["The roof is done, but we're waiting for the windows. They'll arrive on Wednesday."] },
      { c: 'técnico · bloqueio', i: 'Escreva ao gerente: você terminou o relatório de vendas e está aguardando os números de março, que dependem da Júlia.', f: ['Terminou o relatório de vendas', 'Aguarda os números de março', 'Dependem da Júlia'], x: ["I've finished the sales report, but I'm waiting for the March numbers from Júlia."] },
    ],
  },
  {
    d: 56,
    h: ['Você sabe a causa ou está supondo?', 'Troque a certeza por um auxiliar de possibilidade. Depois dele, o verbo fica na forma básica: be, e não is.'],
    ex: 'Might e could apresentam uma possibilidade, e não um diagnóstico. Depois deles vem a forma básica: it might be the battery.',
    a: {
      c: 'técnico · falha intermitente', p: "Problem: the front door camera stops recording two or three times a week, always at night. What we know: the camera is new, the videos stop at different times, and the red light stays on. What we don't know: the cause. It might be the internet connection, because the router is far from the door. It could also be the cold; last night it was three degrees, and the camera stopped twice. The memory card isn't the problem: we changed it on Tuesday, and nothing improved. Tonight we'll move the router closer. If the camera still stops, we'll look at the temperature.",
      q: [
        { q: 'Que causa já foi descartada?', o: ['O cartão de memória', 'O frio', 'A conexão de internet'], e: "The memory card isn't the problem: we changed it on Tuesday, and nothing improved." },
        { q: 'Quais são as duas hipóteses e que pista sustenta cada uma?', f: ['A internet, porque o roteador fica longe da porta', 'O frio, porque a câmera parou duas vezes em uma noite de três graus'], x: 'Pode ser a internet, já que o roteador fica longe, ou o frio, porque ela parou duas vezes na noite gelada.', e: 'It might be the internet connection, because the router is far from the door.' },
        { q: 'Que hipótese vão testar primeiro e como?', f: ['A internet', 'Aproximando o roteador'], x: 'A da internet, colocando o roteador mais perto hoje à noite.', e: "Tonight we'll move the router closer." },
      ],
    },
    b: {
      c: 'gato desaparecido', p: "Has anyone seen my cat, Farofa? He's gray, with a white nose, and he's been missing since Sunday. He might be in someone's garage, because he loves warm cars. He could also be at the old bakery; he was found there last year. Someone told me they saw a gray cat near the river, but it might not be him: that cat had a black tail. He's friendly, but he might run if you shout. If you see him, please don't chase him. Put out some tuna and call me at any hour.",
      q: [
        { q: 'Por que ele pode estar em uma garagem?', o: ['Gosta de carros quentes', 'Tem medo de gente', 'Procura atum'], e: "He might be in someone's garage, because he loves warm cars." },
        { q: 'O gato visto perto do rio é Farofa? O que a pessoa acha e por quê?', f: ['Talvez não seja', 'O gato visto tinha rabo preto'], x: 'Talvez não, porque aquele gato tinha o rabo preto.', e: 'Someone told me they saw a gray cat near the river, but it might not be him: that cat had a black tail.' },
      ],
    },
    cl: [
      ['gap', "I'm not sure, but it ___ rain tonight.", 'might', 'must', 'does'],
      ['gap', 'The noise could ___ the fridge.', 'be', 'is', 'being'],
      ['fix', 'She might to be sick.', 'She might be sick.'],
      ['turn', 'Transforme a certeza em hipótese, com might.', 'The key is in the car.', 'The key might be in the car.'],
    ],
    tl: [['O trem pode estar atrasado por causa da neve.', 'The train might be late because of the snow.', 'The train could be late because of the snow.'], ['Talvez eles não saibam o endereço.', 'They might not know the address.']],
    w: { c: 'separar hipótese de fato', i: 'As plantas da sua casa estão morrendo ou o seu carro faz um barulho estranho. Escreva a um especialista: diga dois fatos observados, duas hipóteses e o que você já tentou.', f: ['Dizer dois fatos observados', 'Apresentar duas hipóteses como hipóteses', 'Dizer o que já tentou'], x: ["Hello, Dr. Verde. I need help with my lemon tree. It's three years old, and it lives in a large pot on my balcony. Two weeks ago, the leaves started to turn yellow, first at the bottom and then everywhere. About thirty leaves have fallen since then. The branches are still green, and there are no insects that I can see. I have two ideas, but I'm not sure about either of them. I might be giving it too much water, because I water it every day. It could also be the wind. We removed a glass wall last month, and now the balcony is much colder at night. I've already moved the pot to a corner, but the leaves are still falling. I haven't changed the water yet. What do you think? I can send you some pictures if they'd help."] },
    t: [
      { c: 'atraso', i: 'Explique a uma amiga por que o irmão dela ainda não chegou: ele pode estar no trânsito ou pode ter esquecido. Deixe claro que você não sabe.', f: ['Pode estar no trânsito', 'Pode ter esquecido', 'Deixar claro que não há certeza'], x: ["I'm not sure why he's late. He might be in traffic, or he might have forgotten."] },
      { c: 'técnico · hipótese', i: 'Escreva ao suporte: o site está lento só à noite. Pode ser o número de visitantes, mas você ainda não confirmou.', f: ['O site está lento só à noite', 'Pode ser o número de visitantes', 'Ainda não confirmou'], x: ["The website is slow only at night. It might be the number of visitors, but I haven't confirmed that yet."] },
    ],
  },
  {
    d: 57,
    h: ['Que fato a pessoa consegue ver e contar para você?', 'Comece pela palavra que pergunta “o quê”, ponha o verbo no presente e ligue a situação com when.'],
    ex: 'What happens when…? pede um fato que a pessoa pode observar. É mais útil que perguntar a causa, que ela talvez não saiba.',
    a: {
      c: 'técnico · relato vago de usuário', p: "— Hi, the program doesn't work. Can you fix it? — I'm sorry about that. What happens when you open it? — It opens, but my drawings are gone. — I see. What do you see in the middle of the screen? — A white page and the word “Untitled.” — Good, that helps. When did you last see your drawings? — Yesterday, on my old computer. — Ah! Are you using a new computer now? — Yes, since this morning. — Then your drawings are probably safe. They're saved on the old one. Can you turn it on?",
      q: [
        { q: 'O que a pessoa vê no meio da tela?', o: ['Uma página branca', 'Um desenho', 'Uma mensagem de erro'], e: 'A white page and the word “Untitled.”' },
        { q: 'Que informação revelou a causa e qual é a causa provável?', i: 1, f: ['A pessoa trocou de computador hoje', 'Os desenhos ficaram salvos no computador antigo'], x: 'Ela usa um computador novo desde hoje, e os desenhos ficaram no antigo.', e: 'Yes, since this morning.' },
        { q: 'O programa não abre? Compare a queixa inicial com a primeira resposta.', f: ['O programa abre', 'O problema é que os desenhos sumiram'], x: 'Ele abre, sim. O que falta são os desenhos.', e: 'It opens, but my drawings are gone.' },
      ],
    },
    b: {
      c: 'consulta veterinária', p: "— My dog is strange, doctor. — Tell me more. What does he do when you put food in front of him? — He smells it and walks away. — How long has he done that? — Since Friday. — And what happens when you throw a ball? — He runs, but he doesn't bring it back in his mouth. — Interesting. Does he drink water? — Yes, a lot. — Has he chewed anything hard this week? — My son's skateboard! — Let me look at his teeth.",
      q: [
        { q: 'Desde quando o cachorro recusa a comida?', o: ['Desde sexta', 'Desde ontem', 'Há uma semana'], e: 'Since Friday.' },
        { q: 'Que pistas levaram o veterinário a olhar os dentes? Diga o que o cachorro não faz e o que ele mastigou.', f: ['O cachorro não come nem traz a bola na boca', 'Ele mastigou um skate'], x: 'Ele não come nem carrega a bola na boca, e mastigou um skate.', e: "He runs, but he doesn't bring it back in his mouth." },
      ],
    },
    cl: [
      ['gap', '___ happens when you press the button?', 'What', 'Why', 'Who'],
      ['gap', 'When ___ the noise start?', 'did', 'was', 'has'],
      ['fix', 'What happens when you opens the door?', 'What happens when you open the door?'],
      ['turn', 'Troque por uma pergunta sobre o que a pessoa vê, com when you open the page.', 'Is the page broken?', 'What do you see when you open the page?', 'What happens when you open the page?'],
    ],
    tl: [['O que você ouve quando liga o motor?', 'What do you hear when you start the engine?', 'What do you hear when you turn on the engine?'], ['Quando o problema começou?', 'When did the problem start?', 'When did the problem begin?']],
    w: { c: 'perguntas úteis', i: 'Um vizinho escreveu: “My shower is bad. Help!”. Responda com simpatia e faça quatro perguntas sobre fatos que ele pode observar. Diga por que uma delas é importante.', f: ['Responder com simpatia', 'Fazer quatro perguntas sobre fatos observáveis', 'Explicar por que uma pergunta importa'], x: ["Hi, Elias! I'm sorry about your shower. I've repaired a few of them, so I might be able to help, but I need to know a little more first. What happens when you turn it on? Does water come out, or is there nothing at all? If there is water, is it cold, or does it change from hot to cold? When did the problem start? Also, what do you hear when the water is running? This question sounds strange, but it's important, because a loud noise usually means that air is trapped in the pipes, and that's easy to fix. Finally, do you have the same problem in the kitchen? If the kitchen water is weak, too, the problem isn't in your shower. Please don't open anything before we talk. Is six o'clock good for you?"] },
    t: [
      { c: 'encomenda', i: 'Um cliente diz que a encomenda “chegou errada”. Pergunte o que havia dentro da caixa e que nome está na etiqueta.', f: ['Perguntar o que havia na caixa', 'Perguntar o nome na etiqueta'], x: ['What was inside the box? What name is on the label?'] },
      { c: 'técnico · diagnóstico', i: 'Um usuário diz que “o som sumiu”. Faça duas perguntas para entender o que ele observa.', f: ['Fazer uma primeira pergunta observável', 'Fazer uma segunda pergunta observável'], x: ['What happens when you play a video? Does the volume icon show a red line?'] },
    ],
  },
  {
    d: 58,
    h: ['Qual é o caminho principal e o que fazer se ele não der certo?', 'Escreva a primeira ação. Depois abra a segunda frase com a condição de falha e uma vírgula.'],
    ex: 'If that fails quer dizer se isso não funcionar. Otherwise quer dizer caso contrário. Os dois abrem o plano alternativo.',
    a: {
      c: 'técnico · guia de integração', p: "Connecting your store to the delivery service. Open Settings, choose Delivery and paste your code. If the light turns green, you're ready. Otherwise, wait one minute and paste the code again. If that fails, ask for a new code: each one works for only 24 hours. Orders are sent every ten minutes. If the service is down, your orders wait in a line and go out later, so you don't have to send them again. However, urgent orders don't wait. In that case, call the driver directly, or the order will be canceled after one hour.",
      q: [
        { q: 'Por quanto tempo cada código funciona?', o: ['24 horas', 'Dez minutos', 'Uma hora'], e: 'If that fails, ask for a new code: each one works for only 24 hours.' },
        { q: 'O serviço caiu. O que fazer com um pedido comum e com um urgente?', f: ['O comum espera na fila e sai depois, sem reenviar', 'O urgente exige ligar direto para o motorista'], x: 'O comum fica na fila e segue sozinho. Para o urgente, é preciso ligar para o motorista.', e: 'In that case, call the driver directly, or the order will be canceled after one hour.' },
        { q: 'O que fazer primeiro se a luz não ficar verde?', o: ['Esperar um minuto e colar o código de novo', 'Pedir outro código', 'Ligar para o motorista'], e: 'Otherwise, wait one minute and paste the code again.' },
      ],
    },
    b: {
      c: 'troca de ingressos', p: "Changing your concert ticket. You can change the date once, for free, on our website. If the new date is more expensive, you pay the difference; if it's cheaper, we don't return the money. Changes close 48 hours before the show. After that, try to sell your ticket on our fan page. If nobody buys it, give it to a friend: the name on the ticket doesn't matter. If the show is canceled by the band, forget all of the above. You'll get your money back automatically within ten days.",
      q: [
        { q: 'O que acontece se a nova data for mais barata?', o: ['A diferença não é devolvida', 'A pessoa recebe a diferença', 'A troca é recusada'], e: "If the new date is more expensive, you pay the difference; if it's cheaper, we don't return the money." },
        { q: 'Falta um dia para o show e você não pode ir. Que duas opções restam?', i: 1, f: ['Tentar vender na página de fãs', 'Dar a um amigo'], x: 'Já não dá para trocar a data. Resta tentar vender na página de fãs ou dar o ingresso a alguém.', e: 'After that, try to sell your ticket on our fan page.' },
      ],
    },
    cl: [
      ['gap', 'Call the office. ___ that fails, send an email.', 'If', 'Unless', 'Because'],
      ['gap', 'Hurry up! ___, we will miss the train.', 'Otherwise', 'Although', 'Unless'],
      ['fix', 'Try the back door. If that fail, call me.', 'Try the back door. If that fails, call me.'],
      ['turn', 'Acrescente o plano alternativo com if that fails: use the stairs.', 'Try the elevator.', 'Try the elevator. If that fails, use the stairs.'],
    ],
    tl: [['Reinicie o roteador. Se isso falhar, ligue para nós.', 'Restart the router. If that fails, call us.'], ['Chegue cedo. Caso contrário, você vai ficar em pé.', "Arrive early. Otherwise, you'll have to stand.", 'Arrive early. Otherwise, you will stand.', "Get there early. Otherwise, you'll have to stand."]],
    w: { c: 'fluxo alternativo', i: 'Um hóspede vai chegar à sua casa quando você não estiver. Explique como entrar, o que fazer se isso não funcionar e um terceiro plano.', f: ['Explicar como entrar', 'Dar um segundo plano, se o primeiro falhar', 'Dar um terceiro plano'], x: ["Hi, Akira! I'll be at work when you arrive, so here is how to get in. The key is in a small box next to the front door. Enter the code 4-0-7-1, pull the little handle down, and take the key. The door is heavy, so push it hard. If the box doesn't open, wait a few seconds and try the code again. It's old, and it often fails the first time. If that fails too, ring the bell at number 32, the yellow house. My neighbor Judite has another key, and she knows you're coming. She doesn't speak English, but just show her this message. If she isn't at home, go to Café Central on the corner and call me. I can be there in twenty minutes. Otherwise, relax! Your room is the first one upstairs, and there's soup in the fridge."] },
    t: [
      { c: 'ingressos', i: 'Explique a um amigo como entrar no show: mostrar o ingresso no celular; se a tela falhar, dizer o nome na bilheteria.', f: ['Mostrar o ingresso no celular', 'Se falhar, dizer o nome na bilheteria'], x: ['Show the ticket on your phone. If that fails, give your name at the box office.'] },
      { c: 'técnico · instrução', i: 'Escreva a instrução: baixar o arquivo pelo site; caso contrário, pedir uma cópia por e-mail.', f: ['Baixar o arquivo pelo site', 'Alternativa: pedir uma cópia por e-mail'], x: ['Download the file from the website if you can. Otherwise, ask for a copy by email.', "Download the file from the website. If that doesn't work, ask us for a copy by email."] },
    ],
  },
  {
    d: 59,
    h: ['Quem é a pessoa responsável, qual é a ação e quando termina o prazo?', 'Chame a pessoa pelo nome ou diga quem age, use um verbo de ação e termine com o prazo.'],
    ex: 'Um próximo passo claro tem pessoa, ação e prazo: Ana will call the hotel by Friday. By marca o limite, e não o dia exato.',
    a: {
      c: 'negociação simples', p: "Hi, Mr. Quadros. Thank you for meeting us yesterday. We're happy with the price of $3,400 for the garden, and we understand that it doesn't include the lights. To move forward, we agreed on the next steps. You'll send the contract by Tuesday. My wife, Aída, will check it and sign by Thursday. I'll pay the first half on the day you start, and the rest when the work is finished. You said that you could start on the 14th; could you confirm that date by tomorrow? We need to tell the neighbors about the noise.",
      q: [
        { q: 'Quem vai assinar o contrato?', o: ['Aída', 'O senhor Quadros', 'Os vizinhos'], e: 'My wife, Aída, will check it and sign by Thursday.' },
        { q: 'O que o senhor Quadros precisa confirmar, até quando e por quê?', f: ['A data de início, dia 14', 'Até amanhã', 'O casal precisa avisar os vizinhos sobre o barulho'], x: 'Que começa no dia 14, até amanhã, para que os vizinhos sejam avisados do barulho.', e: 'You said that you could start on the 14th; could you confirm that date by tomorrow?' },
        { q: 'O preço combinado inclui a iluminação?', o: ['Não', 'Sim', 'O texto não diz'], e: "We're happy with the price of $3,400 for the garden, and we understand that it doesn't include the lights." },
      ],
    },
    b: {
      c: 'trabalho de escola', p: "Hi, group! Our presentation about volcanoes is next Wednesday, so let's finish this. Here's what we decided at lunch. Kenji will draw the map by Friday. Rosa is going to find two short videos and send them to me by Saturday. I'll put everything together on Sunday and send you the first version by nine at night. Please read it before school on Monday, because we can only practice on Tuesday. The only thing without an owner is the model with real smoke. Who wants to do it? If nobody answers by tonight, we'll present without it.",
      q: [
        { q: 'Até quando Rosa deve mandar os vídeos?', o: ['Sábado', 'Sexta', 'Domingo'], e: 'Rosa is going to find two short videos and send them to me by Saturday.' },
        { q: 'Que tarefa está sem responsável e o que acontece se ninguém assumir?', f: ['A maquete com fumaça', 'O grupo apresenta sem ela'], x: 'A maquete com fumaça. Sem voluntário até hoje à noite, a apresentação será sem ela.', e: "If nobody answers by tonight, we'll present without it." },
      ],
    },
    cl: [
      ['gap', 'Iris will send the photos ___ Monday, so we can print them on Tuesday.', 'by', 'until', 'for'],
      ['gap', 'Which sentence has a person, an action and a deadline? ___', 'Leo will buy the tickets by noon.', 'Someone should buy tickets.', 'The tickets are important.'],
      ['fix', 'Could you confirm the address until tomorrow?', 'Could you confirm the address by tomorrow?'],
      ['turn', 'Diga quem faz e até quando: Tânia, by Friday.', 'Someone has to call the bank.', 'Tânia will call the bank by Friday.', 'Tânia has to call the bank by Friday.'],
    ],
    tl: [['O Davi vai mandar o contrato até quarta.', 'Davi will send the contract by Wednesday.', 'Davi is going to send the contract by Wednesday.'], ['O próximo passo é escolher a data.', 'The next step is to choose the date.', 'The next step is choosing the date.', 'The next step is to choose a date.']],
    w: { c: 'responsável e data', i: 'Depois de uma conversa, você e um músico combinaram o show do casamento da sua irmã. Escreva o e-mail final: o que ficou combinado, quem faz o quê, os prazos e uma confirmação que falta.', f: ['Dizer o que ficou combinado', 'Dizer quem faz o quê', 'Dar os prazos', 'Pedir a confirmação que falta'], x: ["Hi, Raimundo. It was great to talk to you today. I'm writing down what we agreed so that nobody forgets. You'll play for two hours, from eight to ten, on Saturday, October 4. The price is $600, and it includes your own speakers. My sister will choose ten songs and send you the list by September 15. You'll tell her by the 20th if there's a song you can't play, so she'll have time to choose another one. I'll pay half of the money by the end of this week and the other half after the party. My cousin Enzo will open the hall for you at six, so you can test the sound before the guests arrive. We have only one question left: how many people will be in your group? Could you tell me by Friday? I need the number for the dinner. Thank you!"] },
    t: [
      { c: 'visita', i: 'Agende a visita a uma casa: você vai chegar às três da tarde na quinta, e a corretora Lídia precisa trazer as chaves. Peça confirmação até amanhã.', f: ['Quinta às três da tarde', 'Lídia traz as chaves', 'Confirmar até amanhã'], x: ["Hi, Lídia. I'll be at the house on Thursday at 3 pm. Please bring the keys. Could you confirm by tomorrow?"] },
      { c: 'técnico · passagem de tarefa', i: 'Passe uma tarefa a um colega: Igor precisa testar a página nova até sexta e mandar o resultado para a Lúcia.', f: ['Igor testa a página nova', 'Prazo: sexta', 'Mandar o resultado para a Lúcia'], x: ['Igor, please test the new page by Friday and send the results to Lúcia.'] },
    ],
  },
  {
    d: 60,
    h: ['Qual é o primeiro teste e que resultado manda para o segundo?', 'Dê uma ação que a pessoa possa verificar. Depois ligue a condição de “continua igual” ao próximo passo.'],
    ex: 'If it’s still cobre o caso em que nada mudou depois do primeiro passo. Peça algo verificável e não prometa que vai resolver.',
    a: {
      c: 'técnico · manual de produto fictício', p: "Aurora lamp: solving common problems.\n\nThe lamp doesn't turn on. First, check that the cable is pushed all the way in. If it's still off, try another outlet. If the lamp works there, the problem is in your wall, not in the lamp.\n\nThe light blinks. This happens when the battery is below 10%. Charge the lamp for two hours. If it still blinks after a full charge, the battery is old. You can order a new one, but don't open the lamp yourself: the warranty ends if the seal is broken.\n\nThe color doesn't change. Color is available only on the Aurora Plus. Look at the label under the base.",
      q: [
        { q: 'O que significa a lâmpada funcionar em outra tomada?', o: ['O problema é da parede', 'O problema é da lâmpada', 'A bateria acabou'], e: 'If the lamp works there, the problem is in your wall, not in the lamp.' },
        { q: 'Por que o cliente não deve abrir a lâmpada?', f: ['Romper o lacre encerra a garantia'], x: 'Porque, se o lacre for rompido, a garantia acaba.', e: "You can order a new one, but don't open the lamp yourself: the warranty ends if the seal is broken." },
        { q: 'Um cliente tem o modelo comum e diz que a cor não muda. Há defeito?', i: 1, f: ['Não, só o Aurora Plus tem cores'], x: 'Não há defeito, porque só o Aurora Plus muda de cor.', e: 'Color is available only on the Aurora Plus.' },
      ],
    },
    b: {
      c: 'orientar uma cozinheira nova', p: "Welcome to the kitchen, Jô! Two things go wrong here almost every day.\n\nThe big oven doesn't get hot. First, make sure the door is closed; it often stays open a little. If it's still cold after ten minutes, use the small oven and tell Baltazar. Don't light it with a match!\n\nThe orders don't print. Check the paper first. If there is paper and it still doesn't print, turn the printer off, count to ten and turn it on again. If that fails, the waiters will write the orders by hand. It's slower, but nobody goes hungry.",
      q: [
        { q: 'O que fazer com o forno se ele continuar frio depois de dez minutos?', o: ['Usar o forno pequeno e avisar Baltazar', 'Acender com um fósforo', 'Fechar a cozinha'], e: "If it's still cold after ten minutes, use the small oven and tell Baltazar." },
        { q: 'Em que ordem se tenta resolver o problema da impressora?', f: ['Conferir o papel', 'Desligar e religar', 'Escrever os pedidos à mão'], x: 'Primeiro o papel, depois desligar e ligar. Se não der, os pedidos são escritos à mão.', e: "If there is paper and it still doesn't print, turn the printer off, count to ten and turn it on again." },
      ],
    },
    cl: [
      ['gap', "Close the app and open it again. If it's ___ slow, restart the phone.", 'still', 'yet', 'ever'],
      ['gap', '___, check the cable. If that does not help, call us.', 'First', 'Unless', 'Before'],
      ['fix', 'If still is wet, wait ten minutes.', "If it's still wet, wait ten minutes.", 'If it is still wet, wait ten minutes.'],
      ['turn', 'Una em uma frase com if it’s still.', 'The door is closed. Use the bell.', "If the door is still closed, use the bell.", "If it's still closed, use the bell."],
    ],
    tl: [['Primeiro, verifique a data. Se ela ainda estiver errada, nos avise.', "First, check the date. If it's still wrong, tell us.", "First, check the date. If it's still wrong, let us know."], ['Adicione sal. Se a sopa ainda estiver sem gosto, use limão.', 'Add salt. If the soup still has no taste, use lemon.', 'Add salt. If the soup is still bland, use lemon.', "Add salt. If the soup still doesn't taste good, use lemon."]],
    w: { c: 'passos verificáveis', i: 'Uma cliente escreveu: “My new blender makes a terrible noise and smells hot.” Responda com três passos em ordem, uma condição, um aviso de segurança e o que ela deve enviar se nada mudar.', f: ['Dar três passos em ordem', 'Usar uma condição', 'Dar um aviso de segurança', 'Dizer o que enviar se nada mudar'], x: ["Dear Ms. Sato, thank you for writing, and I'm sorry about the noise. Please unplug the blender now, and don't use it until you finish these steps. First, wait thirty minutes, so that the motor can cool down. Next, take off the glass and look under the blade. A small piece of ice or a seed can get stuck there. If you find something, remove it with a spoon, never with your fingers, because the blade is sharp. Then put the glass back and turn it until you hear a click. Finally, plug in the blender and run it with only water for ten seconds. If the noise is gone, you can use it normally. If it's still loud or still smells hot, unplug it again and don't try to repair it. Send us a short video and a photo of the label, and we'll tell you what to do next."] },
    t: [
      { c: 'novo integrante', i: 'Oriente um voluntário novo da biblioteca: se o leitor de código não funcionar, limpar o vidro. Se ainda não funcionar, digitar o número.', f: ['Limpar o vidro do leitor', 'Se ainda não funcionar, digitar o número'], x: ["If the scanner doesn't work, clean the glass. If it still doesn't work, type the number."] },
      { c: 'técnico · suporte', i: 'Oriente um cliente: atualizar a página; se ela ainda estiver em branco, tentar outro navegador e avisar você.', f: ['Atualizar a página', 'Se ainda estiver em branco, tentar outro navegador', 'Avisar'], x: ["Please refresh the page. If it's still blank, try another browser and let me know what happens."] },
    ],
  },
]
