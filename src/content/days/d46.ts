import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 46,
    h: ['O que a pessoa precisa fazer depois de ler? Isso tem de aparecer logo.', 'Abra com um assunto de duas ou três palavras. Depois use please, o verbo da ação e o prazo.'],
    ex: 'Um bom assunto diz o tema em poucas palavras. O pedido vem com please e um verbo de ação, para o leitor saber o que fazer.',
    a: {
      c: 'caixa de entrada fictícia', p: "Subject: Friday's photo session — reply needed by Wednesday\n\nHi, all. The photographer will be here on Friday from ten to twelve. We'll take one group picture in the garden and then individual pictures for the website. Please reply with the time you prefer. If I don't hear from you by Wednesday, I'll choose a time for you. You don't need special clothes, but avoid green, because the background is green. If you're away on Friday, tell me, and we'll use your old photo.",
      q: [
        { q: 'Qual é a ação que o e-mail pede a todos?', o: ['Responder com o horário preferido', 'Mandar uma foto antiga', 'Escolher uma roupa verde'], e: 'Please reply with the time you prefer.' },
        { q: 'O que acontece com quem não responde até quarta?', f: ['Quem escreve escolhe um horário para a pessoa'], x: 'O horário é escolhido por quem mandou o e-mail.', e: "If I don't hear from you by Wednesday, I'll choose a time for you." },
        { q: 'Por que é melhor não usar verde?', i: 1, f: ['O fundo da foto é verde'], x: 'Porque o fundo é verde e a roupa se confundiria com ele.', e: "You don't need special clothes, but avoid green, because the background is green." },
      ],
    },
    b: {
      c: 'mensagem de uma clínica', p: "Subject: Your blood test on Monday\n\nDear Mr. Leal, this is a reminder about your test on Monday at 7:45 am. Please don't eat anything after ten on Sunday night. You can drink water. The parking lot is closed for repairs, so please allow extra time to find a space on the street. Your results will be online on Thursday. You don't need to answer this message unless you want to change the time. In that case, please call us before Saturday at noon.",
      q: [
        { q: 'Que cuidado o paciente deve ter no domingo à noite?', o: ['Não comer nada depois das dez', 'Não beber água', 'Ligar para a clínica'], e: "Please don't eat anything after ten on Sunday night." },
        { q: 'O senhor Leal precisa responder à mensagem? Em que caso, e o que ele deve fazer então?', f: ['Só se quiser mudar o horário', 'Nesse caso, deve ligar antes de sábado ao meio-dia'], x: 'Só se quiser trocar o horário, e então deve ligar antes do meio-dia de sábado.', e: "You don't need to answer this message unless you want to change the time." },
      ],
    },
    cl: [
      ['gap', 'Please ___ your address by Friday.', 'confirm', 'to confirm', 'confirming'],
      ['gap', 'Which subject line shows the action? ___', 'Contract: please sign today', 'Hello', 'Important!!!'],
      ['fix', 'Please to send the photos today.', 'Please send the photos today.'],
      ['turn', 'Transforme em um pedido com please.', 'I need you to check the price list.', 'Please check the price list.', 'Check the price list, please.'],
    ],
    tl: [['Mudança de endereço. Por favor, atualize o cadastro.', 'Change of address. Please update your records.', 'Address change. Please update your records.', 'Change of address. Please update our information.'], ['Por favor, responda até quinta.', 'Please reply by Thursday.', 'Please answer by Thursday.', 'Please respond by Thursday.']],
    w: { c: 'assunto e ação', i: 'Você organiza o amigo secreto da empresa. Escreva o assunto e o e-mail: explique o que vai acontecer, diga a ação que cada pessoa precisa fazer e o prazo.', f: ['Escrever um assunto que mostre o tema', 'Explicar o que vai acontecer', 'Dizer a ação pedida', 'Dizer o prazo'], x: ["Subject: Gift exchange: please confirm by December 5\n\nHi, everyone. We're going to have our gift exchange on December 18, after lunch, in the big meeting room. Each person will buy one present for a colleague and keep the name secret until the party. The limit is $15, so please don't spend more than that. If you want to join, please reply to this email by December 5 and tell me two things: something you like and something you don't want. I'll write the names on small pieces of paper and leave one on each desk the next morning. If you don't want to take part, that's fine. You don't have to explain, and you can still come and eat cake with us."] },
    t: [
      { c: 'técnico · pedidos de suporte', i: 'Escreva o assunto e uma frase de ação para o suporte: a tela de pagamento não abre, e você precisa de uma resposta ainda hoje.', f: ['Assunto sobre a tela de pagamento', 'A tela não abre', 'Pedir resposta hoje'], x: ['Subject: Payment screen not opening. The payment screen does not open on my computer. Please reply today.'] },
      { c: 'condomínio', i: 'Escreva o assunto e o pedido aos moradores: a água será desligada na terça, das nove às onze, e eles devem fechar as torneiras.', f: ['Assunto sobre a falta de água', 'Terça, das nove às onze', 'Pedir que fechem as torneiras'], x: ['Subject: No water on Tuesday morning. The water will be off from nine to eleven on Tuesday. Please close all your taps.'] },
    ],
  },
  {
    d: 47,
    h: ['Que informações faltam para você decidir? Liste antes de pedir.', 'Abra com uma pergunta educada, seguida do verbo e dos dois itens ligados por and.'],
    ex: 'Quote é o orçamento, um preço por escrito. Junte os dois itens no mesmo pedido, sem inventar um prazo que ninguém combinou.',
    a: {
      c: 'troca com fornecedor', p: "Hello, Ms. Prates. We make wooden toys and need 400 small boxes with our logo. Could you send us a quote for two options, plain cardboard and white cardboard? Please include delivery to Joinville. We'd also like to know how long the boxes take to make. Our store opens on September 1, so we need everything at least one week before that. If you can't print logos, please tell us, and we'll buy plain boxes and use stickers instead. Kind regards, Otto",
      q: [
        { q: 'Que tipos de caixa Otto quer comparar?', o: ['Papelão simples e papelão branco', 'Madeira e papelão', 'Grandes e pequenas'], e: 'Could you send us a quote for two options, plain cardboard and white cardboard?' },
        { q: 'Até quando, no máximo, as caixas precisam chegar? Explique como você chegou à data.', i: 1, f: ['Cerca de 25 de agosto', 'A loja abre em 1º de setembro e tudo precisa chegar uma semana antes'], x: 'Até 25 de agosto, uma semana antes da abertura em 1º de setembro.', e: 'Our store opens on September 1, so we need everything at least one week before that.' },
        { q: 'Qual é o plano se a empresa não imprimir logotipos?', f: ['Comprar caixas sem impressão e usar adesivos'], x: 'Eles compram caixas lisas e colam adesivos.', e: "If you can't print logos, please tell us, and we'll buy plain boxes and use stickers instead." },
      ],
    },
    b: {
      c: 'festa de quinze anos', p: "Hi! I'm planning my daughter's birthday party for March 22, and a friend recommended your band. We expect about eighty guests. Could you tell me how much you charge for three hours? Does the price include the sound system? My daughter loves samba, but the grandparents want some old songs, too, so could you send me a list of the music you play? The hall closes at midnight, and that can't change. I'd like to decide by the end of this week.",
      q: [
        { q: 'O que não pode mudar?', o: ['O horário de fechamento do salão', 'A lista de músicas', 'O número de convidados'], e: "The hall closes at midnight, and that can't change." },
        { q: 'Que três informações a pessoa pede à banda?', f: ['O preço para três horas', 'Se o preço inclui o som', 'A lista de músicas'], x: 'Quanto custam três horas, se o som está incluído e a lista de músicas.', e: 'Could you tell me how much you charge for three hours?' },
      ],
    },
    cl: [
      ['gap', 'Could you send us a ___ for fifty chairs?', 'quote', 'quota', 'question'],
      ['gap', 'Does the price ___ delivery?', 'include', 'includes', 'including'],
      ['fix', 'Could you tell me how much costs the repair?', 'Could you tell me how much the repair costs?'],
      ['turn', 'Transforme em pedido educado, com could you.', 'Tell me the delivery date.', 'Could you tell me the delivery date?', 'Could you please tell me the delivery date?'],
    ],
    tl: [['Você poderia nos mandar o preço de vinte camisetas?', 'Could you send us the price of twenty T-shirts?', 'Could you send us the price for twenty T-shirts?', 'Could you send us a quote for twenty T-shirts?'], ['Precisamos do pedido antes de 10 de maio.', 'We need the order before May 10.']],
    w: { c: 'solicitar prazo e orçamento', i: 'Você quer reformar o banheiro. Escreva a uma empresa: descreva o serviço, peça orçamento e prazo, diga uma restrição sua e faça uma pergunta.', f: ['Descrever o serviço', 'Pedir o orçamento', 'Pedir o prazo', 'Dizer uma restrição', 'Fazer uma pergunta'], x: ["Good morning. I found your company on the neighborhood website, and I'd like to renovate my bathroom. It's small, about four square meters. I want to replace the shower, the sink and all the tiles, but I don't want to move the pipes. Could you send me a quote, with the material and the work as separate prices? Could you also tell me how many days the job takes? We have only one bathroom, and my mother lives with us, so the work can't take more than a week. If you prefer to see the room first, I'm at home on Monday and Thursday mornings. Do you remove the old tiles, or do I need to hire someone else for that?"] },
    t: [
      { c: 'remarcação', i: 'Peça ao dentista para mudar a sua consulta de quarta para a semana seguinte e pergunte se há custo.', f: ['Mudar a consulta de quarta para a semana seguinte', 'Perguntar se há custo'], x: ['Could you move my appointment from Wednesday to next week? Is there a fee for the change?'] },
      { c: 'técnico · fornecedor', i: 'Peça a uma empresa o preço de dez licenças de um programa e a data em que elas ficam disponíveis.', f: ['Pedir o preço de dez licenças', 'Pedir a data em que ficam disponíveis'], x: ['Could you send me the price of ten licenses and tell me when they will be available?'] },
    ],
  },
  {
    d: 48,
    h: ['O que você entendeu e o que ainda pode estar errado?', 'Anuncie que está confirmando, ponha vírgula e faça a pergunta. A palavra de limite fica perto daquilo que ela restringe.'],
    ex: 'Just to confirm avisa que você está checando o que entendeu. Only fica perto do que limita: you only need two copies, só duas.',
    a: {
      c: 'briefing incompleto', p: "— We'd like a poster for the jazz night. — Great. Just to confirm, do you need only the poster, or also posts for social media? — Only the poster. Oh, and maybe a small version for tables. — So, two sizes, same design. What about the date? Your message says June 14, but the ticket page says June 15. — It's the 15th. Sorry! — No problem. One more thing: you wrote “bright colors,” but the example you sent is black and white. Which one do you want? — I'll ask Neide and tell you tomorrow.",
      q: [
        { q: 'Qual é a data certa do show?', o: ['15 de junho', '14 de junho', 'Ainda não foi definida'], e: "It's the 15th." },
        { q: 'O que o cliente vai receber no fim, e o que ele dispensou?', f: ['O cartaz em dois tamanhos, com o mesmo desenho', 'Sem posts para redes sociais'], x: 'Só o cartaz, em dois tamanhos com o mesmo desenho.', e: 'So, two sizes, same design.' },
        { q: 'Que ponto continua em aberto e por que surgiu a dúvida?', i: 1, f: ['As cores', 'O texto pedia cores vivas, mas o exemplo era em preto e branco'], x: 'As cores, porque o pedido falava em cores vivas e o exemplo era preto e branco.', e: 'One more thing: you wrote “bright colors,” but the example you sent is black and white.' },
      ],
    },
    b: {
      c: 'planos de fim de semana', p: "Hi, Vera! Just to confirm the plan for Saturday: we're meeting at the ferry at nine, not at your house, right? I'll bring the food, and you'll only bring the beach chairs. My brother is coming, but only until lunch, because he works at two. You said the kids can't swim well, so do we need life jackets, or will they stay on the sand? And are we coming back on the five o'clock ferry or the last one? I need to tell my mother when to expect us for dinner.",
      q: [
        { q: 'O que Vera precisa levar?', o: ['Só as cadeiras de praia', 'A comida', 'Os coletes'], e: "I'll bring the food, and you'll only bring the beach chairs." },
        { q: 'Que duas dúvidas Vera precisa responder sobre as crianças e a volta?', f: ['Se são necessários coletes ou as crianças ficam na areia', 'Em que balsa eles voltam'], x: 'Se as crianças vão precisar de colete e em qual balsa eles voltam.', e: "And are we coming back on the five o'clock ferry or the last one?" },
      ],
    },
    cl: [
      ['gap', 'Just to ___, is the meeting on Tuesday?', 'confirm', 'confirming', 'confirmed'],
      ['gap', 'So you need ___ one ticket, not two?', 'only', 'alone', 'lonely'],
      ['fix', 'Just to confirm, you need only the logo or also the menu?', 'Just to confirm, do you need only the logo or also the menu?', 'Just to confirm, do you only need the logo or also the menu?'],
      ['turn', 'Transforme em pergunta de confirmação, com just to confirm.', 'The event starts at six.', 'Just to confirm, does the event start at six?', 'Just to confirm, the event starts at six, right?'],
    ],
    tl: [['Só para confirmar, você quer três cópias?', 'Just to confirm, do you want three copies?', 'Just to confirm, do you need three copies?'], ['Então o prazo é sexta, certo?', 'So the deadline is Friday, right?', 'So the deadline is on Friday, right?']],
    w: { c: 'recapitular e confirmar', i: 'Uma cliente pediu por telefone um bolo de casamento. Escreva recapitulando três detalhes que você entendeu e faça duas perguntas sobre o que ficou incerto.', f: ['Recapitular três detalhes', 'Fazer duas perguntas sobre pontos incertos'], x: ["Dear Helena, thank you for calling this morning. I'd like to make sure that I understood everything before I buy the ingredients. The wedding is on Saturday, November 8, and you need the cake at the farm by three in the afternoon. You want three layers, with lemon cream inside and white flowers on top. There will be around ninety guests. I still have two questions. Just to confirm, do you want real flowers or sugar flowers? Sugar flowers cost a little more, but people can eat them. You also said that one guest can't have eggs. Do you need a small separate cake for that person, or should the whole cake be without eggs? Please answer by Friday so that I can reserve your date."] },
    t: [
      { c: 'técnico · escopo', i: 'Confirme com um cliente: você entendeu que ele quer só a versão em português e que o prazo é 30 de abril.', f: ['Só a versão em português', 'Prazo de 30 de abril', 'Pedir confirmação'], x: ['Just to confirm, do you only need the Portuguese version, and is the deadline April 30?'] },
      { c: 'babá', i: 'Confirme com os pais de uma criança: ela só pode ver TV até as sete e não come queijo.', f: ['TV só até as sete', 'Não come queijo', 'Pedir confirmação'], x: ["Just to confirm, she can only watch TV until seven, and she doesn't eat cheese, right?"] },
    ],
  },
  {
    d: 49,
    h: ['O que precisa ser verdade antes da ação principal?', 'Peça a verificação com um verbo no imperativo e ligue a ação que depende dela com a palavra de ordem.'],
    ex: 'Make sure pede uma verificação. Before introduz a ação que só vem depois. Inverter as duas partes muda a instrução.',
    a: {
      c: 'técnico · guia de instalação', p: "Installing the scanner app. Before you begin, make sure your computer has at least 2 GB of free space and that you know the administrator password. Don't connect the scanner yet. Download the installer from the support page and close all other programs before you open it. When the installer asks for the serial number, look under the scanner. Restart the computer, and only then connect the cable. If you connect it before restarting, the computer won't recognize the device, and you'll have to remove the app and start again.",
      q: [
        { q: 'Onde está o número de série?', o: ['Embaixo do scanner', 'Na página de suporte', 'Dentro do instalador'], e: 'When the installer asks for the serial number, look under the scanner.' },
        { q: 'Quando se conecta o cabo e o que acontece se isso for feito cedo demais?', f: ['Só depois de reiniciar o computador', 'O computador não reconhece o aparelho e é preciso recomeçar'], x: 'Só depois de reiniciar. Antes disso, o aparelho não é reconhecido e é preciso reinstalar tudo.', e: "If you connect it before restarting, the computer won't recognize the device, and you'll have to remove the app and start again." },
        { q: 'Que duas coisas é preciso ter antes de começar?', f: ['2 GB livres', 'A senha de administrador'], x: 'Dois gigabytes de espaço e a senha de administrador.', e: 'Before you begin, make sure your computer has at least 2 GB of free space and that you know the administrator password.' },
      ],
    },
    b: {
      c: 'trilha na montanha', p: "Pico da Onça trail: read this before you go. Make sure the weather is clear, because the rocks near the top are dangerous when they're wet. You have to sign the book at the gate before you start and again when you return. If you don't sign out by six, the rangers will go and look for you. Take two liters of water per person, since there's no spring after the bridge. Check that your flashlight works. Even fast walkers often finish in the dark in winter.",
      q: [
        { q: 'Por que levar água desde o início?', o: ['Não há fonte depois da ponte', 'A água da montanha é suja', 'O portão vende água cara'], e: "Take two liters of water per person, since there's no spring after the bridge." },
        { q: 'O que acontece com quem esquece de assinar o livro na volta?', i: 1, f: ['Os guardas saem para procurar a pessoa, mesmo que ela já tenha voltado'], x: 'Os guardas vão procurá-la, porque pensam que ela ainda está na trilha.', e: "If you don't sign out by six, the rangers will go and look for you." },
      ],
    },
    cl: [
      ['gap', 'Make ___ the door is locked.', 'sure', 'safe', 'certainly'],
      ['gap', 'Check the oil before ___ the engine.', 'starting', 'start', 'to start'],
      ['fix', 'Make sure of you have your passport.', 'Make sure you have your passport.', 'Make sure that you have your passport.'],
      ['turn', 'Reescreva com make sure no lugar de check that.', 'Check that the lights are off before you leave.', 'Make sure the lights are off before you leave.', 'Make sure that the lights are off before you leave.'],
    ],
    tl: [['Certifique-se de que o forno está frio antes de limpá-lo.', 'Make sure the oven is cold before you clean it.', 'Make sure the oven is cold before cleaning it.', 'Make sure that the oven is cold before you clean it.'], ['Verifique se há água no radiador antes da viagem.', 'Make sure there is water in the radiator before the trip.', "Make sure there's water in the radiator before the trip."]],
    w: { c: 'checklist', i: 'Um amigo vai fazer um churrasco pela primeira vez. Escreva uma lista de verificação: o que ele precisa ter e conferir antes, a ordem das tarefas e um cuidado importante.', f: ['Dizer o que ter ou conferir antes', 'Dar a ordem das tarefas', 'Dar um cuidado importante'], x: ["Hi, Tomé! Your first barbecue will be great if you prepare well. The day before, make sure you have enough charcoal, because it's hard to find on Sundays. Buy the meat in the morning, and keep it in the fridge until you need it. Before you light the fire, clean the grill with a brush and move the plastic chairs away. Don't start cooking as soon as you see flames. Wait until the charcoal is gray, which takes about forty minutes. While you wait, make the salad and cut the bread. Before you serve the chicken, cut one piece and make sure it's white inside. Finally, please don't leave the fire alone, even for a minute. My uncle did that once, and we lost a tree!"] },
    t: [
      { c: 'viagem', i: 'Lembre sua mãe do que fazer antes de viajar: verificar se o passaporte está válido e desligar o gás.', f: ['Verificar se o passaporte está válido', 'Desligar o gás'], x: ['Before you travel, make sure your passport is valid and turn off the gas.'] },
      { c: 'técnico · atualização', i: 'Escreva uma instrução: antes de atualizar o celular, a pessoa deve conferir se a bateria está acima de 50% e salvar as fotos.', f: ['Bateria acima de 50%', 'Salvar as fotos', 'Fazer isso antes de atualizar'], x: ['Before updating your phone, make sure the battery is above 50 percent and save your photos.'] },
    ],
  },
  {
    d: 50,
    h: ['O que impede a pessoa de continuar se faltar? E o que ela pode deixar em branco?', 'Diga cada item em uma frase curta, com be e o adjetivo que mostra se ele é obrigatório ou não.'],
    ex: 'Required quer dizer obrigatório e optional quer dizer opcional. Deixe claro a qual campo cada palavra se refere.',
    a: {
      c: 'técnico · documentação fictícia de serviço', p: "Creating a contact. Two fields are required: “name” and “email.” The name can have up to 60 characters. The “phone” field is optional, but if you send it, it must include the country code. “Birthday” is also optional. If you leave it out, the contact won't get a birthday message. The “group” field is required only for business accounts; personal accounts can't use groups at all. If a required field is missing, the service returns an error and doesn't save anything.",
      q: [
        { q: 'Quais campos são obrigatórios para todas as contas?', o: ['Nome e e-mail', 'Nome e telefone', 'E-mail e grupo'], e: 'Two fields are required: “name” and “email.”' },
        { q: 'O telefone pode ficar em branco? Que regra vale quando ele é enviado?', f: ['Pode ficar em branco', 'Se for enviado, precisa ter o código do país'], x: 'Pode, mas, se for informado, precisa ter o código do país.', e: 'The “phone” field is optional, but if you send it, it must include the country code.' },
        { q: 'Uma conta pessoal enviou nome, mas não e-mail. O contato foi salvo?', i: 1, f: ['Não, porque falta um campo obrigatório e o serviço não salva nada'], x: 'Não. O e-mail é obrigatório e, sem ele, nada é salvo.', e: "If a required field is missing, the service returns an error and doesn't save anything." },
      ],
    },
    b: {
      c: 'inscrição em uma corrida', p: "Night Run: how to fill out the form. Your full name, age and T-shirt size are required. An emergency contact is required, too, and it can't be another runner. A team name is optional: if you leave it blank, you'll run alone. A medical certificate is required only for the ten-kilometer race; for the five-kilometer race, it's recommended. You can add a photo, but it's optional and only our staff will see it. We don't accept forms on the day of the race.",
      q: [
        { q: 'Quem não pode ser o contato de emergência?', o: ['Outro corredor', 'Um parente', 'Alguém de fora da cidade'], e: "An emergency contact is required, too, and it can't be another runner." },
        { q: 'O atestado médico é obrigatório? Explique para cada prova.', f: ['Obrigatório para a prova de dez quilômetros', 'Apenas recomendado para a de cinco'], x: 'Na de dez quilômetros é obrigatório. Na de cinco, é só recomendado.', e: "A medical certificate is required only for the ten-kilometer race; for the five-kilometer race, it's recommended." },
      ],
    },
    cl: [
      ['gap', "A photo is ___. You can send one if you want.", 'optional', 'required', 'missing'],
      ['gap', 'All the fields with a star are ___. You must fill them out.', 'required', 'optional', 'empty'],
      ['fix', 'The phone number is require.', 'The phone number is required.', 'A phone number is required.'],
      ['turn', 'Diga a mesma coisa com optional.', "You don't have to give your age.", 'Your age is optional.', 'Age is optional.', 'Giving your age is optional.'],
    ],
    tl: [['A assinatura é obrigatória. A data é opcional.', 'The signature is required. The date is optional.', 'A signature is required. The date is optional.'], ['O campo de comentários pode ficar em branco.', 'You can leave the comments field blank.']],
    w: { c: 'explicar campos', i: 'Você criou um formulário para adoção de cães. Explique aos interessados quais campos são obrigatórios, quais são opcionais, o motivo de um deles e o que acontece se faltar algo.', f: ['Dizer quais campos são obrigatórios', 'Dizer quais são opcionais', 'Explicar o motivo de um campo', 'Dizer o que acontece se faltar algo'], x: ["Thank you for your interest in our dogs! The form is short, but please read this first. Your name, address and phone number are required. The question about other pets is also required, because some of our dogs are afraid of cats and we don't want any accidents. Tell us how many hours the dog will be alone each day. There is no wrong answer, but we need to know. A photo of your home is optional. It helps us choose the right dog for you, but we won't refuse your form without it. The last field, “Tell us about yourself,” is optional, too. If a required field is empty, the form won't be sent, and you'll see a red line around it. After that, someone will call you within three days."] },
    t: [
      { c: 'inscrição', i: 'Explique o formulário de um curso de teatro: nome e idade são obrigatórios; experiência anterior é opcional.', f: ['Nome e idade são obrigatórios', 'Experiência anterior é opcional'], x: ['Your name and age are required. Previous experience is optional.'] },
      { c: 'técnico · cadastro', i: 'Explique a um usuário por que o cadastro falhou: a senha é obrigatória e estava em branco. O apelido é opcional.', f: ['A senha é obrigatória e estava em branco', 'O apelido é opcional'], x: ['Your registration failed because the password was blank, and it is required. The nickname is optional.'] },
    ],
  },
  {
    d: 51,
    h: ['O que deveria ter acontecido e o que aconteceu de verdade?', 'Os dois fatos ficam no passado. Primeiro a expectativa, depois a palavra de contraste e o resultado real.'],
    ex: 'I expected apresenta o que deveria acontecer. Instead abre a frase seguinte, com vírgula, e apresenta o que ocorreu no lugar.',
    a: {
      c: 'técnico · relato de erro', p: "Title: Wrong currency in the invoice. What I did: I opened order 512, clicked “Print invoice” and chose Portuguese. What I expected: an invoice in Brazilian reais, like the one on the screen. What happened instead: the paper showed the same numbers, but with a dollar sign. So a customer who owes R$ 80 thinks the price is $80! It happens every time in Portuguese, but never in English. I tried another browser and got the same result. For now, I'm writing the correct symbol by hand.",
      q: [
        { q: 'O que estava errado na nota impressa?', o: ['O símbolo da moeda', 'Os números', 'O nome do cliente'], e: 'What happened instead: the paper showed the same numbers, but with a dollar sign.' },
        { q: 'Em que condição o erro aparece e em que condição não aparece?', f: ['Aparece sempre em português', 'Não aparece em inglês'], x: 'Sempre que a nota é em português. Em inglês nunca acontece.', e: 'It happens every time in Portuguese, but never in English.' },
        { q: 'O navegador é a causa provável? Que trecho ajuda a decidir?', i: 1, f: ['Provavelmente não, porque outro navegador deu o mesmo resultado'], x: 'Provavelmente não, já que em outro navegador aconteceu igual.', e: 'I tried another browser and got the same result.' },
      ],
    },
    b: {
      c: 'reclamação de compra', p: "Dear Loja Pinheiro, last week I ordered the oak bookshelf from your catalog. I expected five shelves, as in the picture, but the box had only four. The color is also different: I ordered dark oak and received something almost orange. When I called, I expected an apology. Instead, the person told me to “read the small letters.” I did, and they say five shelves. I haven't thrown away the box. Please collect the bookshelf and return my money by the end of the month.",
      q: [
        { q: 'Quantas prateleiras vieram na caixa?', o: ['Quatro', 'Cinco', 'Seis'], e: 'I expected five shelves, as in the picture, but the box had only four.' },
        { q: 'O que a pessoa esperava da ligação e o que recebeu no lugar?', f: ['Esperava um pedido de desculpas', 'Mandaram que lesse as letras miúdas'], x: 'Queria um pedido de desculpas, mas disseram para ela ler as letras miúdas.', e: 'Instead, the person told me to “read the small letters.”' },
      ],
    },
    cl: [
      ['gap', 'I expected a window seat. ___, I got one next to the bathroom.', 'Instead', 'Because', 'Although'],
      ['gap', 'We ___ good weather, but it snowed.', 'expected', 'waited', 'expect'],
      ['fix', 'I expected that a call, but I got an email.', 'I expected a call, but I got an email.'],
      ['turn', 'Una com expected e but: o esperado era a blue shirt.', 'I received a green shirt.', 'I expected a blue shirt, but I received a green shirt.', 'I expected a blue shirt, but I received a green one.', 'I expected a blue shirt, but I got a green one.'],
    ],
    tl: [['Eu esperava uma sopa quente, mas ela veio fria.', 'I expected a hot soup, but it was cold.', 'I expected hot soup, but it was cold.', 'I expected a hot soup, but it came cold.'], ['Pedi dois cafés. Em vez disso, trouxeram dois chás.', 'I ordered two coffees. Instead, they brought two teas.', 'I asked for two coffees. Instead, they brought two teas.']],
    w: { c: 'escrever um chamado', i: 'O aplicativo do seu banco, do ônibus ou da escola falhou. Escreva um chamado: o que você fez, o que esperava, o que aconteceu e quantas vezes isso ocorreu.', f: ['Dizer o que fez', 'Dizer o que esperava', 'Dizer o que aconteceu', 'Dizer quantas vezes ocorreu'], x: ["Hello. I'm having a problem with the bus card app. On Monday morning, I added $20 to my card and received a message that the payment was approved. I expected to see the new balance in a few minutes, as usual. Instead, the app showed zero dollars, and the machine on the bus didn't accept my card. I had to pay in cash. I tried again on Tuesday with only $5, and the same thing happened. The money left my bank account both times, so now $25 is missing. I closed the app, opened it again and restarted my phone, but nothing changed. My phone is new, and the app is up to date. I'm sending a picture of the two payments. Please check my card and return the money."] },
    t: [
      { c: 'compra', i: 'Reclame de uma pizzaria: você pediu uma pizza grande sem cebola e recebeu uma média com cebola.', f: ['Pediu grande sem cebola', 'Recebeu média com cebola'], x: ['I ordered a large pizza without onions, but I received a medium one with onions.'] },
      { c: 'técnico · relato', i: 'Relate: você clicou em Imprimir e esperava duas páginas. Em vez disso, saíram vinte páginas em branco.', f: ['Clicou em Imprimir', 'Esperava duas páginas', 'Saíram vinte páginas em branco'], x: ['I clicked Print and expected two pages. Instead, twenty blank pages came out.'] },
    ],
  },
  {
    d: 52, model: 'The old bridge was repaired.',
    h: ['O que importa aqui é o que aconteceu com a coisa, e não quem fez.', 'Coloque a coisa no início, depois be no passado e o verbo no particípio.'],
    ex: 'Na voz passiva, a coisa afetada vem primeiro: The road was closed. Use was para uma coisa e were para várias.',
    a: {
      c: 'técnico · histórico de alterações', p: "Changes in version 3.2. The search box was moved to the top of the page. Two spelling mistakes in the Spanish menu were corrected. The “Share” button was removed because it was used by less than 1% of visitors. Photos are now saved in a smaller size; the ones you uploaded before May 6 were not changed. The night theme was tested, but it wasn't included in this version. A problem with long names was found by one of our users, Pilar, and was fixed the same day. Thank you, Pilar!",
      q: [
        { q: 'Por que o botão “Share” foi retirado?', o: ['Quase ninguém o usava', 'Ele tinha um erro', 'Ele foi mudado de lugar'], e: 'The “Share” button was removed because it was used by less than 1% of visitors.' },
        { q: 'O tema noturno está nesta versão? O que se fez com ele?', f: ['Não está na versão', 'Foi testado'], x: 'Não. Ele foi testado, mas ficou fora desta versão.', e: "The night theme was tested, but it wasn't included in this version." },
        { q: 'Quem achou o problema com nomes longos?', o: ['Uma usuária', 'A equipe de testes', 'Um programador'], e: 'A problem with long names was found by one of our users, Pilar, and was fixed the same day.' },
      ],
    },
    b: {
      c: 'aviso de um teatro', p: "Tonight's performance was canceled because one of the actors was hurt during rehearsal. He was taken to the hospital and is already at home. All tickets were moved automatically to Thursday, at the same time and with the same seats. An email was sent to everyone who bought online. If you bought your ticket at the door, please keep it: it is still valid. If you can't come on Thursday, your money will be returned at the box office. The café was not affected and is open until eleven.",
      q: [
        { q: 'Por que a apresentação foi cancelada?', o: ['Um ator se machucou', 'O teatro estava vazio', 'O café fechou'], e: "Tonight's performance was canceled because one of the actors was hurt during rehearsal." },
        { q: 'O que precisa fazer quem comprou o ingresso na porta e pode ir na quinta?', i: 1, f: ['Só guardar o ingresso, que continua válido'], x: 'Basta guardar o ingresso, porque ele continua valendo.', e: 'If you bought your ticket at the door, please keep it: it is still valid.' },
      ],
    },
    cl: [
      ['gap', 'The windows ___ cleaned yesterday.', 'were', 'was', 'did'],
      ['gap', 'My bike was ___ last night.', 'stolen', 'stole', 'steal'],
      ['fix', 'The museum was build in 1910.', 'The museum was built in 1910.'],
      ['turn', 'Passe para a voz passiva, sem dizer quem fez.', 'Someone painted the bridge last year.', 'The bridge was painted last year.'],
    ],
    tl: [['As chaves foram encontradas no jardim.', 'The keys were found in the garden.', 'The keys were found in the yard.'], ['O voo foi cancelado por causa da neve.', 'The flight was canceled because of the snow.', 'The flight was cancelled because of the snow.', 'The flight was canceled because of snow.']],
    w: { c: 'explicar o que foi corrigido', i: 'O prédio onde você mora passou por uma reforma. Escreva o aviso aos moradores: três coisas que foram feitas, uma que não foi e o próximo passo.', f: ['Dizer três coisas que foram feitas', 'Dizer uma que não foi feita', 'Dizer o próximo passo'], x: ["Dear neighbors, the first part of the work is finished, and I want to tell you what was done. The front gate was replaced, and the old locks were removed. New keys were left in your mailboxes on Monday. The stairs were painted, and rubber strips were added to every step, so they're much safer when it rains. A small leak was found behind the elevator, and it was fixed the same day. The garden lights were not changed this month, because the company sent the wrong model. They were returned, and the right ones will arrive in about two weeks. The garden will stay dark until then, so please use a flashlight at night. The second part of the work starts on April 7, with the roof. I'll send you the dates soon."] },
    t: [
      { c: 'cancelamento', i: 'Avise os alunos: a aula de hoje foi cancelada porque o professor está doente, e as tarefas foram enviadas por e-mail.', f: ['A aula de hoje foi cancelada', 'O professor está doente', 'As tarefas foram enviadas por e-mail'], x: ["Today's class was canceled because the teacher is sick. The homework was sent by email."] },
      { c: 'técnico · correção', i: 'Informe os clientes: o erro no relatório foi corrigido ontem e nenhum dado foi perdido.', f: ['O erro foi corrigido ontem', 'Nenhum dado foi perdido'], x: ['The error in the report was fixed yesterday. No data was lost.'] },
    ],
  },
]
