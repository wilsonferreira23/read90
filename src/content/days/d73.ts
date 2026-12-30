import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 73,
    h: ['Qual é a sua posição e que caso concreto ajuda o leitor a entendê-la?', 'Primeiro a posição, em uma frase. Depois o motivo, com sujeito e verbo. Por fim, um exemplo real.'],
    ex: 'Uma opinião fica mais forte com um motivo e um exemplo. I think apresenta a posição, because dá o motivo e for example abre o caso concreto.',
    a: {
      c: 'debate sobre trabalho remoto', p: "Should our company let people work from home every day? Two colleagues answered.\n\nDenise: “I think we should. I used to spend three hours a day on the bus. For example, last year I missed eleven of my son's dinners in one month. Now I have dinner with him, and I finish more work, because nobody interrupts me. The company also pays less rent.”\n\nEvandro: “I don't think every day is a good idea. New employees learn by watching others. When I started, I sat next to Marta, and I learned more from her phone calls than from any course. I support two days at home and three in the office. For people like Denise, who live far away, we could make an exception.”",
      q: [
        { q: 'Qual é a proposta de Evandro?', o: ['Dois dias em casa e três no escritório', 'Todos os dias em casa', 'Todos os dias no escritório'], e: 'I support two days at home and three in the office.' },
        { q: 'Que exemplo pessoal sustenta a opinião de Evandro?', f: ['Quando começou, ele aprendeu mais ouvindo as ligações de Marta do que em cursos'], x: 'Ele conta que aprendeu mais ouvindo as ligações da Marta, ao lado dele, do que em qualquer curso.', e: 'When I started, I sat next to Marta, and I learned more from her phone calls than from any course.' },
        { q: 'Os dois discordam em tudo? Aponte algo em que Evandro cede.', i: 1, f: ['Não discordam em tudo', 'Evandro aceita uma exceção para quem mora longe, como Denise'], x: 'Não. Ele aceita abrir exceção para quem mora longe, como a Denise.', e: 'For people like Denise, who live far away, we could make an exception.' },
      ],
    },
    b: {
      c: 'argumentar sobre ensino', p: "I think children should learn to cook at school. I'm not talking about fancy dishes. I mean rice, eggs, soup and a decent salad.\n\nMy main reason is health. Young people who can't cook depend on whatever is ready, and what is ready is usually salty, sweet or expensive. Cooking also teaches math without anyone noticing: if a recipe is for four and you are six, you have to work with fractions.\n\nSome parents say that this is a job for families. I agree, in theory. But many parents get home at eight at night, exhausted. For example, my neighbor's twins, who are fourteen, had never held a knife until a teacher started a cooking club. Last Sunday, they made lunch for nine people. Their mother cried, and it wasn't because of the onions.",
      q: [
        { q: 'Qual é o principal motivo do autor?', o: ['A saúde', 'A matemática', 'A economia'], e: 'My main reason is health.' },
        { q: 'Como o autor responde a quem diz que isso é tarefa da família? Diga com o que ele concorda e que problema aponta.', f: ['Concorda em teoria', 'Diz que muitos pais chegam exaustos às oito da noite'], x: 'Ele concorda em teoria, mas lembra que muitos pais chegam tarde e exaustos.', e: 'But many parents get home at eight at night, exhausted.' },
      ],
    },
    cl: [
      ['gap', 'I think the city needs more trees. ___, my street has none.', 'For example', 'Instead', 'Although'],
      ['gap', 'I support the plan ___ it helps small shops.', 'because', 'but', 'unless'],
      ['fix', 'I am agree with the new rule.', 'I agree with the new rule.'],
      ['turn', 'Transforme o fato em opinião com I think e should.', 'The library closes at five.', 'I think the library should close later.', "I think the library shouldn't close at five.", 'I think the library should not close at five.'],
    ],
    tl: [['Acho que as reuniões deveriam ser mais curtas.', 'I think meetings should be shorter.', 'I think that meetings should be shorter.', 'I think the meetings should be shorter.'], ['Apoio a ideia porque ela protege o rio.', 'I support the idea because it protects the river.']],
    w: { c: 'posição e exemplo', i: 'Os celulares deveriam ser proibidos nas escolas? Escreva a sua posição, dois motivos, um exemplo concreto e o limite da sua opinião.', f: ['Dizer a posição', 'Dar dois motivos', 'Dar um exemplo concreto', 'Reconhecer um limite'], x: ["I think phones should stay out of the classroom, but not out of the school.\n\nMy first reason is attention. A phone doesn't need to ring to interrupt a class. It's enough to know that a message might be there. My second reason is friendship. During the break, students with phones often sit side by side without saying a word.\n\nFor example, my niece's school started to collect phones in the morning last year. In the first week, everybody complained, including her. By the second month, the students had organized a volleyball tournament and a card game club. She still says that the rule is unfair, but she also says that she has three new friends.\n\nI know that my opinion has a limit. Some students need a phone for health reasons, and others take care of younger brothers and sisters. A complete ban would hurt them. That's why I support a simple rule: phones stay in a box during class, and any family with a good reason can ask for an exception. Teachers shouldn't use theirs in class, either!"] },
    t: [
      { c: 'ensino', i: 'Defenda que os adultos deveriam aprender a nadar. Dê um motivo e um exemplo.', f: ['Defender que adultos aprendam a nadar', 'Dar um motivo', 'Dar um exemplo'], x: ['I think all adults should learn to swim because it can save lives. For example, my uncle once pulled a child out of a river.'] },
      { c: 'técnico · posição', i: 'Defenda perante a equipe que vocês testem o aplicativo com pessoas idosas. Dê um motivo.', f: ['Defender o teste com pessoas idosas', 'Dar um motivo'], x: ['I think we should test the app with older people because half of our customers are over sixty.'] },
    ],
  },
  {
    d: 74,
    h: ['Que parte da crítica é justa? E o que ela não considera?', 'Aceite primeiro o ponto verdadeiro. Depois vire a frase com uma palavra de contraste e apresente a sua resposta.'],
    ex: 'I agree that aceita um ponto da crítica. However ou but apresenta a resposta. Quem reconhece um limite de verdade convence mais.',
    a: {
      c: 'proposta com crítica', p: "Proposal: a shared tool room for our building. Each family would pay $5 a month, and we'd buy a ladder, a drill and a vacuum cleaner that everyone could use.\n\nComment from Mr. Pacheco, apartment 12: “People will break things and nobody will pay. We tried this with the barbecue in 2016, and it was a disaster.”\n\nReply: “I agree that the barbecue was a disaster, and I understand your concern. However, there was no list of users then, so we never knew who had broken it. This time, each tool will have a card with names and dates. It's true that accidents will still happen, but we'd have $120 a month for repairs. If more than two tools are lost in the first six months, I'll be the first to vote against the room.”",
      q: [
        { q: 'O que o senhor Pacheco usa como prova de que a ideia não funciona?', o: ['A experiência com a churrasqueira em 2016', 'O preço das ferramentas', 'A opinião dos vizinhos'], e: 'We tried this with the barbecue in 2016, and it was a disaster.”' },
        { q: 'Que duas mudanças a resposta apresenta para desta vez?', f: ['Cada ferramenta teria um cartão com nomes e datas', 'Haveria dinheiro mensal para consertos'], x: 'Haveria um cartão com nomes e datas em cada ferramenta e 120 dólares por mês para consertos.', e: 'This time, each tool will have a card with names and dates.' },
        { q: 'Quantas famílias pagariam a mensalidade? Mostre a conta.', i: 1, f: ['24 famílias', '120 dólares por mês divididos por 5'], x: 'Vinte e quatro, porque 120 dividido por 5 dá 24.', e: "It's true that accidents will still happen, but we'd have $120 a month for repairs." },
        { q: 'Em que situação o próprio autor votaria contra?', f: ['Se mais de duas ferramentas se perderem nos primeiros seis meses'], x: 'Se sumirem mais de duas ferramentas em seis meses.', e: "If more than two tools are lost in the first six months, I'll be the first to vote against the room.”" },
      ],
    },
    b: {
      c: 'discordar em um fórum', p: "Forum: Is it cruel to keep cats indoors?\n\nBigode77 wrote: “A cat that never goes outside isn't really a cat. You people love your sofas more than your animals.”\n\nPandora replied: “I agree that cats need to run, climb and hunt. An indoor cat with nothing to do gets fat and sad, and I've seen that. But my last cat went out every night and was killed by a car when he was two. Since then, I've built shelves up to the ceiling, and my two cats chase a toy for half an hour before dinner. They're nine now. I'd rather have a cat that's a little less wild than another small grave in the garden. And please, let's leave my sofa out of this. The cats destroyed it years ago.”",
      q: [
        { q: 'O que aconteceu com o gato anterior de Pandora?', o: ['Foi morto por um carro', 'Ficou gordo e triste', 'Fugiu de casa'], e: 'But my last cat went out every night and was killed by a car when he was two.' },
        { q: 'Que parte da crítica ela aceita e como resolve esse problema em casa?', f: ['Aceita que gatos precisam correr, escalar e caçar', 'Construiu prateleiras até o teto e brinca com eles antes do jantar'], x: 'Ela aceita que eles precisam correr, escalar e caçar, por isso fez prateleiras e brinca com eles todos os dias.', e: "Since then, I've built shelves up to the ceiling, and my two cats chase a toy for half an hour before dinner." },
      ],
    },
    cl: [
      ['gap', 'I agree ___ the price is high, but the quality is better.', 'that', 'with', 'what'],
      ['gap', 'You have a point. ___, we have no time to change it now.', 'However', 'Because', 'Unless'],
      ['fix', "I'm agree that it's risky, but we need to try.", "I agree that it's risky, but we need to try.", 'I agree that it is risky, but we need to try.', "I agree it's risky, but we need to try."],
      ['turn', 'Aceite a crítica com I agree that e responda com but: it is safe.', 'The road is long.', 'I agree that the road is long, but it is safe.', "I agree that the road is long, but it's safe.", "I agree the road is long, but it's safe."],
    ],
    tl: [['Concordo que é caro. No entanto, dura muitos anos.', "I agree that it's expensive. However, it lasts for many years.", "I agree that it's expensive. However, it lasts many years.", "I agree it's expensive. However, it lasts for many years."], ['É verdade que chove muito, mas a cidade é linda.', "It's true that it rains a lot, but the city is beautiful."]],
    w: { c: 'reconhecer limite e responder', i: 'Você propôs fechar a sua rua para carros aos domingos. Um comerciante escreveu: “I will lose customers, and old people won’t be able to park.” Responda: reconheça o que é justo, responda às duas críticas, proponha um teste e diga em que caso você desistiria.', f: ['Reconhecer o que é justo', 'Responder às duas críticas', 'Propor um teste', 'Dizer em que caso desistiria'], x: ["Dear Mr. Abreu,\n\nThank you for reading our proposal and for answering it so openly.\n\nI agree that your concern about older people is serious. Many of them can't walk far, and a plan that keeps them at home isn't a good plan. That's why we'd like to leave six parking spaces at the corner of Rua Sete, only for them, and two volunteers would help with bags.\n\nI also understand that you're worried about your sales. However, I'm not sure that you would lose customers. Most people who stop their cars here on Sundays go to the pharmacy, not to your shop. Families with bicycles and small children, on the other hand, walk slowly, get thirsty and look at windows. Your juice bar is the only one on the street!\n\nStill, neither of us can prove it, so I suggest a test. Let's close the street on four Sundays in September. You could write down your sales on those days, and we'd compare them with August. If they fall by more than ten percent, I'll withdraw the proposal myself.\n\nCould we talk about it this week?\n\nRegards,\nMarina"] },
    t: [
      { c: 'fórum', i: 'Discorde com respeito de alguém que diz que livros de papel são inúteis: aceite que eles ocupam espaço e responda com um motivo seu.', f: ['Aceitar que ocupam espaço', 'Responder com um motivo'], x: ['I agree that paper books take up a lot of space. However, I remember stories better when I read them on paper.'] },
      { c: 'técnico · objeção', i: 'Responda a um colega que acha o programa novo lento: reconheça isso e diga que ele evita erros que custavam horas.', f: ['Reconhecer que é lento', 'Ele evita erros que custavam horas'], x: ['I agree that the new program is slow, but it prevents mistakes that used to cost us hours.'] },
    ],
  },
  {
    d: 75,
    h: ['Quem vai ler: um amigo ou alguém que você não conhece?', 'Mantenha os mesmos fatos. O que muda é a saudação, a forma do pedido e a despedida.'],
    ex: 'O registro muda com o leitor. Entre amigos, frases curtas e thanks bastam. Com clientes, use could you please, frases completas e uma despedida.',
    a: {
      c: 'pedido informal e e-mail formal', p: "Message 1 (chat, 9:12)\nHey Lu! The band's van broke down, ugh. No way we'll get there by 6. Can we play at 8 instead? Also, any chance of a parking spot near the back door? Our drummer hurt his back. Sorry!! Call me.\n\nMessage 2 (email, 9:40)\nDear Mr. Vilhena,\n\nI'm writing about tonight's concert. The band has had a problem with its van and will not be able to arrive by six. Would it be possible to move the start from six to eight o'clock? In addition, one of the musicians has a back injury. Could you please reserve a parking space close to the back entrance?\n\nI apologize for the short notice. Please confirm by noon so that we can inform the audience.\n\nKind regards,\nLuana Freitas\nEvent coordinator",
      q: [
        { q: 'Que informação só aparece na segunda mensagem?', o: ['O prazo para confirmar', 'O problema da van', 'A lesão do músico'], e: 'Please confirm by noon so that we can inform the audience.' },
        { q: 'Que dois pedidos aparecem nas duas mensagens?', f: ['Mudar o show das seis para as oito', 'Reservar uma vaga perto da porta dos fundos'], x: 'Passar o show para as oito e reservar uma vaga perto da porta dos fundos.', e: "Would it be possible to move the start from six to eight o'clock?" },
        { q: 'Qual é a relação entre Luana e quem escreveu a primeira mensagem? Que pistas mostram isso?', i: 1, f: ['São próximos ou amigos', 'A mensagem usa apelido, gírias e frases curtas'], x: 'São próximos, porque a mensagem usa o apelido “Lu”, gírias e frases curtas.', e: "Hey Lu! The band's van broke down, ugh." },
      ],
    },
    b: {
      c: 'mensagem para cliente', p: "Before you send that message, imagine the person who will open it. A friend knows your voice and forgives a short answer. A customer sees only the words.\n\n“We got it, will check” is fine for a colleague at the next desk. To a customer who has waited three days, it can sound cold. “Thank you for your message. We have received your photos, and I will answer you by tomorrow afternoon” says the same thing, but it also says who will act and when.\n\nFormal doesn't mean complicated, though. “We hereby acknowledge the receipt of your communication” helps nobody. If you wouldn't say it to your grandmother in a polite moment, don't write it to a customer.\n\nMy own test is simple: I read the message aloud. If I sound like a robot or like a teenager, I start again.",
      q: [
        { q: 'O que o autor faz antes de enviar uma mensagem?', o: ['Lê em voz alta', 'Mostra para a avó', 'Espera três dias'], e: 'My own test is simple: I read the message aloud.' },
        { q: 'Segundo o texto, que duas informações a versão mais longa dá e “We got it, will check” não dá?', f: ['Quem vai agir', 'Quando vai responder'], x: 'Diz quem vai cuidar do assunto e até quando responde.', e: '“Thank you for your message. We have received your photos, and I will answer you by tomorrow afternoon” says the same thing, but it also says who will act and when.' },
      ],
    },
    cl: [
      ['gap', 'Dear Ms. Nobre, ___ send us the signed form by Friday?', 'could you please', 'can u', 'gonna'],
      ['gap', '(A um amigo) ___ for the ride yesterday!', 'Thanks', 'We hereby thank you', 'I acknowledge'],
      ['fix', 'Dear Mr. Lins, send me the file now, thanks.', 'Dear Mr. Lins, could you please send me the file?', 'Dear Mr. Lins, could you please send me the file now?', 'Dear Mr. Lins, please send me the file.'],
      ['turn', 'Reescreva para um cliente, com could you please.', 'Hey, tell me your address.', 'Could you please tell me your address?', 'Could you please send me your address?', 'Could you please confirm your address?'],
    ],
    tl: [['(A um cliente) Agradecemos a sua paciência. Por favor, confirme o novo horário.', 'Thank you for your patience. Please confirm the new time.', 'We appreciate your patience. Please confirm the new time.', 'Thank you for your patience. Could you please confirm the new time?'], ['(A um amigo) Valeu pela ajuda! Até amanhã.', 'Thanks for the help! See you tomorrow.', 'Thanks for your help! See you tomorrow.']],
    w: { c: 'reescrever para outro público', i: 'Reescreva a mensagem abaixo para a diretora de uma escola que você não conhece. Mantenha todos os fatos e pedidos, mude o registro e feche com um pedido de confirmação.', s: "Hey! So our theater group wants to use your big hall on May 9 & 10. We're 14 people, no fire or anything crazy. We can pay 200 bucks and clean up after. Can somebody open the door at 5? Oh, and we need like 60 chairs. Let me know soon, posters go to print on Friday!", f: ['Pedir o salão para 9 e 10 de maio', 'Dizer que são 14 pessoas e que não haverá fogo', 'Oferecer 200 dólares e a limpeza', 'Pedir a porta aberta às cinco e 60 cadeiras', 'Pedir confirmação antes de sexta'], x: ["Dear Principal,\n\nMy name is Dalton Reis, and I coordinate a small theater group in the neighborhood. I'm writing to ask whether we could use the main hall of your school for a play on May 9 and 10.\n\nThere are fourteen people in our group. The play is suitable for all ages, and we don't use fire or any dangerous equipment. We would be happy to pay $200 for the two evenings, and we would clean the hall after each performance, so your staff wouldn't have any extra work.\n\nWe have two practical requests. Could someone open the door for us at five in the afternoon on both days? We would also need about sixty chairs. If the school doesn't have enough, please let me know, and we'll borrow some from the church.\n\nOur posters will be printed on Friday. Could you please confirm by Thursday whether the hall is available? I would also be glad to visit you and show you the text of the play.\n\nThank you for your time and attention.\n\nKind regards,\nDalton Reis"] },
    t: [
      { c: 'técnico · mensagem para cliente', i: 'Reescreva para uma cliente: “Yo, your thing is fixed. Come get it before 6.” Mantenha os fatos: o conserto da máquina de costura terminou e a loja fecha às seis.', f: ['O conserto da máquina de costura terminou', 'Ela pode buscar antes das seis'], x: ['Dear customer, your sewing machine has been repaired and is ready to be picked up. Please note that our store closes at six.'] },
      { c: 'informal', i: 'Transforme em mensagem para um amigo: “I regret to inform you that I will be unable to attend your dinner this evening due to illness.”', f: ['Não vai ao jantar hoje', 'Está doente', 'Tom informal'], x: ["Hey, I'm so sorry, but I can't make it to dinner tonight. I'm sick. Let's do it another day!"] },
    ],
  },
]
