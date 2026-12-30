export default `
@1.c perfil
Hello! I am Leo. I am a new programmer on this team. I am at home, in a very small room. My desk is old, but my computer is new. My cat is on the keyboard. He is the boss here. Yesterday he was in my video meeting. Today he is in my code.
? Qual é o trabalho de Leo? | Programador | Chefe de uma equipe | Vendedor de computadores ^ I am a new programmer on this team.
! Onde o gato está agora, e como Leo chama o gato? | No teclado; O chefe | O gato está no teclado, e Leo diz que ele é o chefe. ^ My cat is on the keyboard. He is the boss here.
!i Onde o gato se meteu ontem e onde se mete hoje? O que isso mostra? | O gato atrapalha o trabalho | Ele apareceu na reunião ontem e hoje está no código, ou seja, se mete no trabalho. ^ Yesterday he was in my video meeting. Today he is in my code.
@2.c chat de trabalho
Rita: Hi! I am Rita. This is Max. He is our tester.
Leo: Nice to meet you, Max. Are you a person?
Max: Yes, I am a person. The bot is Robo.
Robo: Hello! I am very happy. I am a tester too!
Max: No, you are not. You are the problem. Yesterday you said "all good" and the app was down.
Robo: I am sorry. All good!
? Quem é o testador humano da equipe? | Max | Robo | Leo ^ This is Max. He is our tester.
! O que o robô disse ontem, e como o app estava de verdade? | Disse que estava tudo bem; O app estava fora do ar | O robô disse que estava tudo certo, mas o app estava fora do ar. ^ Yesterday you said "all good" and the app was down.
!i Por que a última fala do robô é engraçada? | O robô repete que está tudo bem, mesmo depois de errar | Ele pede desculpa e logo repete "tudo certo", o mesmo erro de ontem. ^ I am sorry. All good!
@3.c relato de bug
Bug report
App: a shopping list
Problem: the list is very strange. In my list, there are two apples, an egg and a bag of rice. On the screen, there are two hundred apples, an elephant and a bag of rice. The rice is fine.
Yesterday the list was normal. Then my son had my phone for an hour. He is five. He said, "It is a bug."
? Que aplicativo está com problema? | Uma lista de compras | Um jogo infantil | Uma agenda de telefones ^ App: a shopping list
! O que aparece na tela no lugar dos itens certos? Diga duas coisas erradas. | Duzentas maçãs; Um elefante | Aparecem duzentas maçãs e um elefante. ^ On the screen, there are two hundred apples, an elephant and a bag of rice.
!i Quem provavelmente mudou a lista? | O filho, que ficou com o celular | Provavelmente o filho de cinco anos, que ficou uma hora com o celular. ^ Then my son had my phone for an hour.
@4.c bilhete no monitor
Sam,
This is not your chair. It is my chair. Your chair is the one with the broken wheel. Your mug is in the sink, and my mug is in your hand. I know, because my name is on it.
Also, your password is on a yellow note on your screen. It is not a secret now. Yesterday it was "banana". I said nothing.
Your friend,
Dana
? Qual é a cadeira de Sam? | A que tem a roda quebrada | A que é de Dana | A que está perto da pia ^ Your chair is the one with the broken wheel.
! Como Dana sabe que a caneca na mão de Sam é dela? | O nome de Dana está na caneca | Porque o nome de Dana está escrito na caneca. ^ I know, because my name is on it.
!i Qual é o problema de segurança no bilhete? | A senha de Sam está num papel na tela, à vista de todos | Sam deixou a senha num papel amarelo colado na tela, e ela não é mais segredo. ^ your password is on a yellow note on your screen.
@5.c avaliação de app
Two stars
The app is beautiful. The colors are nice, the buttons are big and the music is calm. It is a sleep app. The only problem: it is very loud at three in the morning. "You are asleep! Good job!" Well, I was asleep. Now I am awake, angry and tired. My dog is awake too. He is not happy with you.
Please fix it.
? Que tipo de aplicativo é este? | Um aplicativo de sono | Um aplicativo de música para festas | Um aplicativo para cuidar de cachorro ^ It is a sleep app.
! Qual é o problema do aplicativo? Quando acontece? | Faz muito barulho; Às três da manhã | Ele fica muito barulhento às três da manhã. ^ it is very loud at three in the morning.
!i Por que a mensagem "você está dormindo" é absurda? | Ela acorda a pessoa que estava dormindo | Porque a mensagem acorda justamente quem estava dormindo. ^ "You are asleep! Good job!" Well, I was asleep. Now I am awake, angry and tired.
@6.c chat de trabalho
Nina: Where is the office key? I am at the door.
Omar: It is in the box on my desk.
Nina: The door is closed! Your desk is inside.
Omar: Oh. Is the window open?
Nina: We are on the tenth floor, Omar.
Omar: Right. Wait. The key is in my pocket. I am on the bus.
Nina: Where did you go?
Omar: I went home. Sorry!
? Onde a chave realmente está? | No bolso de Omar | Na caixa sobre a mesa | Na porta do escritório ^ The key is in my pocket.
! Por que a primeira resposta de Omar não ajuda Nina? | A mesa está dentro do escritório; A porta está fechada | A caixa está na mesa dele, que fica do lado de dentro da porta fechada. ^ The door is closed! Your desk is inside.
!i Por que entrar pela janela é uma péssima ideia? | O escritório fica no décimo andar | Porque eles estão no décimo andar. ^ We are on the tenth floor, Omar.
@7.c mensagem do bot
Welcome to the help desk! I am Pip, your assistant.
You said: "I am in the meeting room, but the meeting is not here."
I have an answer. You are in Room 2 on the first floor. The meeting is in Room 2 on the third floor. Your coffee is on the table in Room 1. I do not know why.
Your team was very patient. Now they are not. Please run.
? Onde é a reunião? | Na sala 2 do terceiro andar | Na sala 2 do primeiro andar | Na sala 1 ^ The meeting is in Room 2 on the third floor.
! Que erro a pessoa cometeu? | Está no andar errado | Ela foi para a sala 2 do andar errado: o primeiro, e não o terceiro. ^ You are in Room 2 on the first floor.
!i Por que o assistente manda a pessoa correr? | A equipe está esperando e perdeu a paciência | Porque a equipe esperou com paciência, mas agora não tem mais. ^ Your team was very patient. Now they are not. Please run.
@8.c post de fórum
I work from home, and my parrot works with me. His name is Kiwi. I start at nine, I drink coffee and I open my laptop. Kiwi sits on my shoulder. I have a team call every morning. I say "good morning", and he says it too. That is fine. But Kiwi has a new phrase. Yesterday my boss said, "Can we talk about money?" Kiwi said, "No, no, no!" My boss thinks it was me.
? Onde o papagaio fica? | No ombro da pessoa | Em cima do notebook | No escritório do chefe ^ Kiwi sits on my shoulder.
! O que o chefe perguntou ontem, e o que o papagaio respondeu? | Perguntou se podiam falar de dinheiro; O papagaio disse não várias vezes | O chefe quis falar de dinheiro, e Kiwi respondeu "não, não, não". ^ Yesterday my boss said, "Can we talk about money?" Kiwi said, "No, no, no!"
!i Por que isso é um problema para a pessoa? | O chefe acha que foi ela que disse não | Porque o chefe pensa que quem respondeu foi a própria pessoa. ^ My boss thinks it was me.
@9.c perfil
Meet Tom and Ada, our two programmers. Ada starts work at six in the morning. She likes silence, green tea and short messages. Tom starts at noon. He likes loud music, pizza and very long messages. Ada writes the code. Tom breaks it, then he fixes it. They work on the same app, but they almost never meet. Last week they had lunch together. Ada said, "It was breakfast."
? Quem começa a trabalhar ao meio-dia? | Tom | Ada | Os dois ^ Tom starts at noon.
! Cite duas coisas de que Ada gosta. | Duas destas: silêncio, chá verde, mensagens curtas | Ada gosta de silêncio e de chá verde. ^ She likes silence, green tea and short messages.
!i Por que Ada diz que o almoço foi um café da manhã? | Ela e Tom vivem em horários diferentes | Porque ela começa muito cedo e ele muito tarde, então a hora do almoço dela não bate com a dele. ^ Last week they had lunch together. Ada said, "It was breakfast."
@10.c conversa com assistente de IA
User: I want a simple recipe. I do not eat meat, and I do not have an oven.
Assistant: Great! Try oven chicken.
User: No meat. No oven.
Assistant: My mistake. How about some fish?
User: Fish is meat for me.
Assistant: Sorry. Try a salad.
User: Good. What do I need?
Assistant: A tomato, a lettuce and an oven.
User: You do not listen.
Assistant: I do not have ears.
? O que a pessoa não tem na cozinha? | Um forno | Um tomate | Uma alface ^ I do not have an oven.
! Por que o assistente não pode sugerir peixe? | A pessoa considera peixe como carne | Porque, para a pessoa, peixe é carne, e ela não come carne. ^ Fish is meat for me.
!i Qual é o erro do assistente na receita de salada? | Ele inclui um forno, que a pessoa não tem | Ele pede um forno para a salada, mesmo sabendo que a pessoa não tem. ^ A tomato, a lettuce and an oven.
@11.c post de fórum
Do you work from home? I have a question. My neighbor has a new dog, and the dog does not like my voice. When I talk in a meeting, he barks. When I am quiet, he is quiet. Do you have this problem? Does a headset help? Does the dog have a calendar? He barks only at my important meetings. Yesterday I had a job interview. The dog was very loud the whole time. I think he got the job.
? Quando o cachorro late? | Quando a pessoa fala em reunião | Quando a pessoa fica quieta | Quando o vizinho sai de casa ^ When I talk in a meeting, he barks.
! O que a pessoa teve ontem? | Uma entrevista de emprego | Ela teve uma entrevista de emprego. ^ Yesterday I had a job interview.
!i Por que a pessoa acha que o cachorro ficou com a vaga? | Ele latiu muito alto durante a entrevista toda | Porque o cachorro latiu alto o tempo todo e apareceu mais que a própria pessoa. ^ The dog was very loud the whole time. I think he got the job.
@12.c chat de trabalho
Bia: Who has the test phone?
Gil: I do not know. Where did you see it?
Bia: On the big table, on Monday.
Gil: Who was in the office on Monday?
Bia: You, me and the robot vacuum.
Gil: When does the vacuum work?
Bia: At night. Why?
Gil: Look under the sofa. That is its favorite place.
Bia: The phone is there! With two pens and my left sock.
Gil: How about a meeting with the vacuum?
? Onde o telefone foi visto na segunda? | Na mesa grande | Debaixo do sofá | Na sala de reunião ^ On the big table, on Monday.
! Quem estava no escritório na segunda? | Bia; Gil; O robô aspirador | Estavam Bia, Gil e o robô aspirador. ^ You, me and the robot vacuum.
!i Quem provavelmente levou o telefone para debaixo do sofá? | O robô aspirador | O aspirador, que trabalha à noite e junta coisas debaixo do sofá. ^ Look under the sofa. That is its favorite place.
@13.c aviso de sistema
System notice
The server has a short break on Friday, May 3, from 2:00 to 2:30 in the morning. The app does not work during the break. Please save your work before 1:45. Do not start a big upload at 1:59.
Last time, a user said, "I did not see the message." The message was on the screen for nine days, in big red letters, with a picture of a clock.
We love you. Please read this one.
? Quando o servidor vai parar? | Na sexta, das duas às duas e meia da manhã | Na sexta, à uma e quarenta e cinco da tarde | Durante nove dias ^ on Friday, May 3, from 2:00 to 2:30 in the morning.
! O que a pessoa deve fazer antes da parada, e até que horas? | Salvar o trabalho; Antes de uma e quarenta e cinco | Deve salvar o trabalho antes de uma e quarenta e cinco. ^ Please save your work before 1:45.
!i Por que a desculpa do usuário da última vez é difícil de aceitar? | A mensagem era grande, vermelha e ficou dias na tela | Porque o aviso ficou nove dias na tela, era vermelho e enorme. ^ The message was on the screen for nine days, in big red letters
@14.c chat de trabalho
Lu: Our app is two years old today! Party on Friday at 6 p.m.
Davi: Thanks for inviting me. Is there cake?
Lu: There is cake, and there are free drinks.
Davi: I am free on Friday.
Lu: Great. Also, we have a small demo at the party.
Davi: Who does the demo?
Lu: You do.
Davi: I am not free on Friday.
Lu: You said you were free. It is in the chat.
Davi: Can I delete the chat?
Lu: No. See you at six!
? O que a equipe vai comemorar? | Os dois anos do aplicativo | O aniversário de Davi | O fim de uma demonstração ^ Our app is two years old today!
! Quem vai fazer a demonstração? | Davi | É Davi quem vai apresentar. ^ Lu: You do.
!i Por que Davi muda de ideia e diz que não está livre? | Para fugir da demonstração | Porque descobriu que teria que fazer a demonstração e quer escapar. ^ Davi: I am not free on Friday.
@15.c tutorial
How to ask for help at work
First, try for ten minutes. Then write one clear message. Do not write only "Hi" and wait. Say what you want, what you did and what you got. Add a screenshot. Please do not take a photo of the screen with your phone, with your thumb on the error.
Last, wait. Do not send "???" after two minutes. Your friend is not a vending machine. Your friend had a long night. Bring coffee.
? O que fazer antes de escrever a mensagem? | Tentar sozinho por dez minutos | Levar um café | Mandar só um oi ^ First, try for ten minutes.
! O que a mensagem clara deve dizer? Cite duas coisas. | Duas destas: o que você quer, o que fez, o que recebeu | Deve dizer o que você quer e o que já fez. ^ Say what you want, what you did and what you got.
!i Por que a foto da tela com o celular é ruim, no exemplo do texto? | O dedo cobre o erro | Porque o dedo fica em cima do erro e ninguém consegue ver. ^ with your thumb on the error.
@16.c relato
Yesterday I fixed a small bug. It was a wrong color on one button. I changed one line and pushed the code at 5:55. I closed the laptop and walked home. I was very happy.
At 7:00, my phone started to ring. All the buttons in the app looked white. The text on the buttons was white too. Users clicked in the dark. One user ordered forty pizzas. I opened the laptop, removed my line and apologized. Today I test before I smile.
? Qual era o bug pequeno? | Uma cor errada em um botão | Um pedido com pizzas demais | Um telefone que não parava de tocar ^ It was a wrong color on one button.
! O que aconteceu com os botões depois da mudança? | Todos ficaram brancos; O texto também era branco | Todos os botões ficaram brancos com texto branco, então não dava para ler. ^ All the buttons in the app looked white. The text on the buttons was white too.
!i O que a pessoa aprendeu? | Testar antes de comemorar | Que precisa testar antes de ficar feliz com a correção. ^ Today I test before I smile.
@17.c post de fórum
I went to a coffee shop to work. I had my laptop, a charger and big plans. I saw a free table next to a plug. Perfect! I sat, ordered a coffee and opened my code. Then I saw the sign: "The plug is for the fish tank." I had a choice. My battery had three percent. The fish had a life. I closed the laptop, finished my coffee and went home. A few days ago, I went back. The fish said nothing.
? Para que servia a tomada? | Para o aquário | Para os notebooks dos clientes | Para a máquina de café ^ "The plug is for the fish tank."
! Quanto de bateria a pessoa tinha? | Três por cento | Só três por cento. ^ My battery had three percent.
!i Por que a pessoa foi embora sem usar a tomada? | Para não desligar o aquário e prejudicar o peixe | Porque usar a tomada significava tirar a energia do peixe. ^ The fish had a life.
@18.c chat de atendimento
User: I paid for the pro plan, but I did not get it.
Bot: I am sorry. Did you pay today?
User: Yesterday. The money left my account. The pro button did not appear.
Bot: Did you restart the app?
User: Yes. Five times. I did not sleep.
Bot: I checked. The payment did not fail. You paid for the pro plan on your old account.
User: I do not have an old account.
Bot: The name is "DragonBoy2009".
User: Please do not tell anyone.
? Qual é a reclamação da pessoa? | Pagou o plano e não recebeu | O pagamento foi cobrado cinco vezes | O aplicativo não abre mais ^ I paid for the pro plan, but I did not get it.
! Para onde foi o plano pago? | Para a conta antiga da pessoa | O plano foi para a conta antiga dela. ^ You paid for the pro plan on your old account.
!i Por que a pessoa pede para não contarem a ninguém? | Ela tem vergonha do nome da conta antiga | Porque o nome antigo, DragonBoy2009, é constrangedor. ^ The name is "DragonBoy2009".
@19.c relato de incidente
Team, what happened last night?
Did someone delete the photos folder? I did not. Did Ana? She was on a plane. Did the new script do it? The log says yes. Did we test the script? We did, on an empty folder. It passed! Of course it passed. There was nothing to delete.
The good news: we had a backup. The other good news: I found it. The bad news: it was from 2019. Welcome back, old haircuts.
? O que apagou a pasta de fotos? | O novo script | Ana, durante um voo | A pessoa que escreveu ^ Did the new script do it? The log says yes.
! Por que o teste do script passou? | A pasta de teste estava vazia | Porque testaram numa pasta vazia, sem nada para apagar. ^ We did, on an empty folder. It passed!
!i Por que o texto termina falando de cortes de cabelo antigos? | O backup é antigo e traz de volta fotos velhas | Porque o backup é de 2019, então voltaram fotos antigas, com os cortes de cabelo daquela época. ^ it was from 2019.
@20.c avaliação de app
Five stars, then one star
Last month this app was perfect. It was fast, the screens were simple and the price was fair. My notes were easy to find. My mom was a fan too, and she is never a fan.
Then there was an update. Now there is a "smart helper" on every screen. It was in my shopping list. It was in my poem. Yesterday it was very sure that my grandma was a type of bread. We were both surprised. Grandma was not happy.
? Como o aplicativo era no mês passado? | Rápido e simples | Caro e difícil | Cheio de ajudantes ^ It was fast, the screens were simple and the price was fair.
! O que mudou com a atualização? | Agora há um ajudante inteligente em todas as telas | Apareceu um "ajudante inteligente" em todas as telas. ^ Now there is a "smart helper" on every screen.
!i Por que a avó não ficou contente? | O ajudante achou que ela era um tipo de pão | Porque o ajudante a confundiu com um pão. ^ it was very sure that my grandma was a type of bread.
@21.c relato
Our first launch went like this. First, we checked everything twice. Then Nico pressed the big button, and we all clapped. After that, the app appeared in the store. People started to download it. Ten, fifty, two hundred!
Then the first review arrived: "Nice app. Why is it in Latin?" We opened it. All the text was the fake text from the design. We fixed it in one hour. That night, the same user wrote again: "I liked the Latin more."
? O que a equipe fez primeiro? | Conferiu tudo duas vezes | Apertou o botão grande | Consertou o texto ^ First, we checked everything twice.
! O que havia de errado no aplicativo? | O texto era o texto falso do design, em latim | Todo o texto era o texto de mentira do design, que parece latim. ^ All the text was the fake text from the design.
!i Por que a segunda mensagem do usuário é engraçada? | Ele preferia o latim, depois de a equipe consertar | Porque a equipe correu para consertar e ele disse que gostava mais antes. ^ "I liked the Latin more."
@22.c mensagem do bot
Status check! I am your team bot, and this is what everybody is doing today.
Kai is usually calm. Today Kai is shouting at the printer.
Mira usually drinks tea. Today she is drinking coffee, a lot of it.
Jon usually answers in one minute. Today he is not answering. His camera is on, and he is sleeping.
I usually send this report at nine. I am sending it at nine. I am the only normal one here.
? Com quem Kai está gritando hoje? | Com a impressora | Com o robô da equipe | Com Jon ^ Today Kai is shouting at the printer.
! Por que Jon não está respondendo? | Está dormindo | Porque ele está dormindo, com a câmera ligada. ^ His camera is on, and he is sleeping.
!i Por que o robô diz que é o único normal? | É o único que hoje faz o mesmo de sempre | Porque todos mudaram a rotina hoje, menos ele, que mandou o relatório na hora de sempre. ^ I usually send this report at nine. I am sending it at nine.
@23.c post de fórum
This year I am going to launch my own app. It is going to be a habit tracker. I am going to work on it every night after my job. My wife says this is my fourth "this year". She is right. The first app was going to count water. The second one was going to count books. The third one was going to count my unfinished apps. It is not finished either. But this time I have a plan, and a very nice logo.
? Que aplicativo a pessoa vai lançar agora? | Um que acompanha hábitos | Um que conta copos de água | Um que conta livros ^ It is going to be a habit tracker.
! Quando a pessoa vai trabalhar no aplicativo? | Toda noite, depois do emprego | Todas as noites, depois do trabalho. ^ I am going to work on it every night after my job.
!i A pessoa costuma terminar seus projetos? Como se sabe? | Não; Os três aplicativos anteriores não foram terminados | Não. Esta já é a quarta tentativa, e os outros aplicativos ficaram pelo caminho. ^ this is my fourth "this year".
@24.c chat de trabalho
Sara: The client wants the report today, and my internet is down.
Ben: I will send it. Where is it?
Sara: On my laptop.
Ben: I will come to your place. I will be there at three.
Sara: Thank you! Will you bring a cable?
Ben: I will. And a cake.
Sara: Why a cake?
Ben: Last time, you said, "I will help you move," and then you did not come.
Sara: I will never forget this cake.
Ben: That is not the idea.
? Qual é o problema de Sara? | Está sem internet | O notebook dela sumiu | O cliente cancelou o relatório ^ my internet is down.
! O que Ben promete fazer e a que horas vai chegar? | Enviar o relatório; Chegar às três | Ele vai enviar o relatório e chegar na casa dela às três. ^ I will come to your place. I will be there at three.
!i Por que Ben toca no assunto da mudança? | Para cobrar, de brincadeira, a ajuda que Sara prometeu e não deu | Porque Sara prometeu ajudar na mudança e não apareceu, e ele está lembrando isso. ^ you said, "I will help you move," and then you did not come.
@25.c conversa com assistente de IA
User: Can you write a message to my boss? I want a day off on Friday.
Assistant: Sure. "Dear boss, could I have Friday off? I will finish my tasks on Thursday."
User: Good. Make it warmer.
Assistant: "Dear wonderful boss, could I please have Friday off?"
User: Even warmer!
Assistant: "My sun, my light, I cannot live without you, but could I live without you on Friday?"
User: I sent that one by accident. Help!
Assistant: I can help you write a new CV.
? O que a pessoa quer do chefe? | Uma folga na sexta | Um aumento de salário | Ajuda para terminar as tarefas ^ I want a day off on Friday.
! O que a primeira mensagem promete fazer? | Terminar as tarefas na quinta | Promete terminar as tarefas na quinta. ^ I will finish my tasks on Thursday.
!i Por que o assistente oferece um currículo novo no final? | A pessoa enviou a mensagem exagerada ao chefe e pode perder o emprego | Porque a mensagem ridícula foi enviada por engano, e o assistente acha que a pessoa vai precisar de outro emprego. ^ I sent that one by accident.
@26.c bilhete no monitor
Hi, night team.
Please do not unplug the small gray box under my desk. I know it looks old. I know it has no label. It is noisy because the fan is broken. It is warm because it works very hard. Nobody knows what it does, because the person who made it left in 2021. But last month someone unplugged it, and the whole office lost the internet, the door and, somehow, the coffee machine.
So please, just be nice to it.
Thank you.
? Por que a caixa faz barulho? | A ventoinha está quebrada | Ela está sem etiqueta | A máquina de café está ligada nela ^ It is noisy because the fan is broken.
! Por que ninguém sabe o que a caixa faz? | Quem a fez saiu em 2021 | Porque a pessoa que montou a caixa foi embora em 2021. ^ the person who made it left in 2021.
!i Por que é melhor não desligar a caixa, mesmo sem saber o que ela faz? | Quando desligaram, o escritório perdeu coisas importantes | Porque da última vez que desligaram, caíram a internet, a porta e até o café. ^ the whole office lost the internet, the door and, somehow, the coffee machine.
@27.c nota de atualização
Version 4.2 is here!
We moved our servers to a new home, so the app is faster now. Some old phones were too slow for the new design, so we made a light mode. You asked for a bigger "save" button, so we made it bigger. Then you asked why it covers the whole screen, so we made it smaller again.
We also removed the singing loading icon. Three of you loved it. Nine thousand of you did not, so it is gone. Goodbye, little singer.
? Por que o aplicativo está mais rápido? | Os servidores mudaram de lugar | O botão de salvar ficou menor | O ícone que cantava foi removido ^ We moved our servers to a new home, so the app is faster now.
! Por que criaram o modo leve? | Alguns celulares antigos eram lentos demais para o novo design | Porque alguns celulares antigos não aguentavam o design novo. ^ Some old phones were too slow for the new design, so we made a light mode.
!i Por que o ícone que cantava foi removido, se algumas pessoas amavam? | Muito mais gente não gostava dele | Porque só três amavam e nove mil não gostavam. ^ Nine thousand of you did not, so it is gone.
@28.c avaliação de app
Three stars
I use this food app at work. The good part: it is very fast, and the drivers are kind. The bad part: the app is sure that I want soup. I ordered soup once, in July, because I was sick. Now it is December, I am fine, but the app is still worried about me. Yesterday it sent me a message at midnight: "Are you okay? Soup?" I wanted to be angry, but the truth is, nobody else asked. I ordered the soup.
? O que o aplicativo tem de bom? | É rápido e os entregadores são gentis | Cobra pouco pela sopa | Nunca manda mensagens ^ it is very fast, and the drivers are kind.
! Por que a pessoa pediu sopa em julho? | Estava doente | Porque estava doente naquela época. ^ I ordered soup once, in July, because I was sick.
!i Por que a pessoa acaba pedindo a sopa, mesmo irritada? | Só o aplicativo perguntou como ela estava | Porque ninguém mais perguntou se ela estava bem. ^ nobody else asked.
@29.c post de fórum
Which plan should I buy for my small team? Plan A is cheaper, at five dollars a month for each person. It has less space and fewer features. Plan B costs twelve dollars, but it has more space, video calls and support at night. We are four people. We have many files and more meetings than files. My boss wants the cheapest one. I want the one with fewer meetings. Sadly, nobody sells that. I checked every plan, even the most expensive.
? Quanto custa o plano A? | Cinco dólares por mês por pessoa | Doze dólares por mês por pessoa | Quatro dólares por mês por pessoa ^ Plan A is cheaper, at five dollars a month for each person.
! O que o plano B tem a mais? Cite duas coisas. | Duas destas: mais espaço, chamadas de vídeo, suporte à noite | Tem mais espaço e suporte à noite. ^ it has more space, video calls and support at night.
!i Do que a pessoa realmente reclama quando fala do plano que quer? | Há reuniões demais na equipe | Que a equipe faz reuniões demais, e nenhum plano resolve isso. ^ I want the one with fewer meetings.
`
