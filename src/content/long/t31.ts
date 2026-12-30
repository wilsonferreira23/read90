export default `
@31.c README curto
Tiny Timer

This is a small app with one job: it counts down from 25 minutes, and then it makes a sound.

What's inside the folder? There are three files. There is one file for the screen, one file for the clock, and one file with the sound. There is also a folder with the name "old stuff". Please don't open it. There are things in there that nobody can explain, including me.

There is no account, no login and no menu. There are two buttons: Start and Stop. In version one, there was a third button with the name "Magic". It did nothing, but people loved it.

Are there any bugs? There is one. If your computer goes to sleep, the timer goes to sleep too. You come back after lunch, and the screen still says 24 minutes. Some users call this a problem. Other users call it the best feature, because their break never ends.

There are no plans to fix it this week.
? O que acontece com o timer quando o computador dorme? | Ele também para de contar | Ele toca o som mais cedo | Ele apaga os três arquivos ^ the timer goes to sleep too
! Quais são os dois botões do app? | Start; Stop | Start e Stop. ^ There are two buttons: Start and Stop.
!i Por que alguns usuários chamam o bug de melhor recurso? | Porque o intervalo deles parece não acabar | Porque o timer fica parado e a pausa deles nunca termina. ^ because their break never ends
@33.c chat de trabalho
Nina: The release is on Friday. What do we have to do before that?
Omar: Three things. We have to test the login screen, we have to write the release note, and somebody has to wake up the designer.
Nina: Is the designer asleep?
Omar: He works from another time zone. When we start, it's 3 a.m. for him.
Nina: OK. Do I have to test on an old phone too?
Omar: Yes, you do. Half of our users have old phones. On a new phone, the app opens fast. On an old one, you can make coffee while it opens.
Nina: And the release note? Does it have to be long?
Omar: No. It has to be true. Last month, the note said "small fixes". The small fix removed the Save button.
Nina: I remember that. My mom called me about it.
Omar: So this time we have to list every change. And we don't have to use the word "exciting". Nobody is excited about a new password rule.
? Qual era o problema da nota de versão do mês passado? | Ela dizia pouco sobre uma mudança grande | Ela era longa demais para ler | Ela usava a palavra exciting muitas vezes ^ The small fix removed the Save button.
! Por que Nina tem que testar em um celular antigo? | Metade dos usuários tem celular antigo | Porque metade dos usuários usa celulares antigos. ^ Half of our users have old phones.
!i Por que o designer está dormindo quando a equipe começa? | Ele está em outro fuso horário | Porque ele trabalha em outro fuso, onde ainda é madrugada. ^ He works from another time zone.
@35.c fórum técnico
Question: My laptop is full. The disk has 2 GB free, and my project needs 10. What should I delete?

Answer 1: Delete everything. Start a new life as a farmer.

Answer 2: Please don't do that. First, you should find out what is using the space. Open your project folder and look for a folder with the name node_modules. It holds the code that your project downloads from other people. You can delete it, because one install command brings it back. Do you have old projects? You should check them too. Every one of them probably has its own copy.

You shouldn't delete the .git folder. It has the history of your work, and no install command can bring it back.

Reply from the author: Thank you! I had 43 old projects. Most of them were "to-do list" apps that I never finished. Now I have 31 GB free. I feel light. I also feel a little sad, because my to-do list app had a to-do: "finish this app".

Answer 2: You should keep that one.
? O que o autor descobriu ao limpar o computador? | Que tinha dezenas de projetos antigos | Que o app de tarefas já estava terminado | Que o disco tinha só 10 GB no total ^ I had 43 old projects.
! Por que dá para apagar a pasta node_modules? | Um comando de instalação traz tudo de volta | Porque um comando de instalação baixa o código de novo. ^ because one install command brings it back
! Que pasta não se deve apagar, e o que ela guarda? | A pasta .git; O histórico do trabalho | A pasta .git, que guarda o histórico do trabalho. ^ You shouldn't delete the .git folder. It has the history of your work
@37.c regra de comunidade
How our robot closes issues

Hello, and thank you for reporting problems in our project. We are four volunteers, and we have 900 open issues. So we have a robot. His name is Broom.

Broom checks every issue once a day. When an issue has no new comments for 60 days, he adds the label "stale" and writes a polite message. Then he waits 14 more days. After that, he closes the issue, unless somebody answers.

Any answer counts. "I still have this bug" is enough. Even a sad face works, unless it's only a reaction under the old message. Broom can't see reactions.

He never closes an issue with the label "security". He also doesn't touch issues from the last release, unless a person asks him to.

Some users don't like Broom. One user wrote to him every 59 days for two years, only to keep an issue open. The issue was about the color of a button. We changed the color last week. She was very happy, and also a little lost.
? O que a usuária que escrevia a cada 59 dias queria? | Manter aberto um pedido sobre a cor de um botão | Ganhar o rótulo de segurança para um bug | Virar uma das voluntárias do projeto ^ only to keep an issue open
! Quando o robô fecha uma issue marcada como stale? | Depois de mais 14 dias; Se ninguém responder | Depois de mais 14 dias, a menos que alguém responda. ^ Then he waits 14 more days. After that, he closes the issue, unless somebody answers.
! Que tipo de resposta o robô não consegue ver? | Uma reação na mensagem antiga | Uma reação embaixo da mensagem antiga. ^ Broom can't see reactions.
@39.c avaliação de ferramenta
Two code editors, one tired programmer

I used two editors for one week each. I'll call them the Big One and the Small One.

The Big One is slower than the Small One. It takes twelve seconds to open, and my laptop gets hotter than soup. But it is much smarter. It finds mistakes before I run the code, and it can rename a function in fifty files at once.

The Small One opens in one second. It is lighter, cleaner and quieter. It is more honest too: when something breaks, it doesn't try to help. It just looks at me. Of course, I can add plugins. I added nineteen. After that, the Small One was bigger than the Big One, and I was the only person who knew how it worked.

So which one is better? For a large project with a team, the Big One is safer. For a quick fix on an old machine, the Small One is the better choice.

Me? I use the Small One to write about how slow the Big One is.
? O que aconteceu depois de instalar dezenove plugins? | O editor pequeno ficou maior que o grande | O notebook passou a esquentar menos | O editor grande parou de achar erros ^ the Small One was bigger than the Big One
! Cite uma vantagem do editor grande. | Uma destas: é mais esperto, acha erros antes de rodar, renomeia uma função em muitos arquivos de uma vez | Ele acha erros antes de o código rodar. ^ It finds mistakes before I run the code
! Para que caso o autor recomenda o editor pequeno? | Um conserto rápido em uma máquina antiga | Para um conserto rápido em um computador velho. ^ For a quick fix on an old machine
@41.c entrevista escrita
Job application: junior developer. Question 4: Tell us about a mistake.

I have made many mistakes, but I have only made one famous mistake.

It happened in March of last year. I was in my second week at a small online shop. My task was simple: send a test email to myself. I wrote the subject "test test banana" and clicked Send. Then I saw the list at the top. It didn't say "me". It said "all customers". There were 8,000 of them.

I wanted to hide under the desk. Instead, I told my boss. She didn't shout. We wrote a second email together: "Sorry, the banana was a test."

Something strange happened after that. About two hundred people answered. Some of them asked for bananas. Sales went up that day, although I don't recommend this method.

Since then, I have added a warning to every send button I have built. I have never sent another email to the wrong list. I have sent one to the wrong boss, but that is Question 5.
? Qual era o erro famoso? | Mandar um e-mail de teste para todos os clientes | Gritar com a chefe na segunda semana | Apagar a lista de clientes da loja ^ It said "all customers".
! Quando isso aconteceu? | Em março do ano passado | Em março do ano passado, na segunda semana de trabalho. ^ It happened in March of last year. I was in my second week
! O que a pessoa passou a fazer desde então? | Coloca um aviso em cada botão de enviar | Ela acrescenta um aviso a todo botão de enviar que constrói. ^ I have added a warning to every send button I have built.
@43.c post de opinião
I asked a robot to review my code

Although I was sure my code was perfect, I asked an AI tool to review it. I expected two comments. I got thirty-one.

Some of them were very good. It found a password in a file that was ready to go to a public repository. That one comment saved my week. It also noticed that a loop asked the database the same question 500 times.

However, not every comment was useful. It wanted me to rename "x" to "horizontalPositionOfTheCursor". It suggested a test for a function that only says hello. And it was very sure about a library that does not exist.

Although I laughed, I understand the problem now. The tool writes every comment in the same calm voice. The great idea and the invented one look exactly alike.

So I still use it. However, I read its review like advice from a clever stranger on a bus: maybe right, maybe not, always worth a second look.
? Qual é a conclusão do autor sobre a ferramenta? | Vale usar, mas conferindo cada conselho | É melhor parar de usá-la | Os comentários dela podem ser aceitos sem ler ^ always worth a second look
! Qual achado salvou a semana do autor? | Uma senha em um arquivo que ia para um repositório público | Uma senha num arquivo pronto para ir a um repositório público. ^ It found a password in a file
!i Por que é difícil separar as boas ideias das inventadas? | A ferramenta escreve tudo no mesmo tom calmo | Porque todos os comentários vêm com a mesma voz segura. ^ The tool writes every comment in the same calm voice.
@45.c comparativo de ferramentas
Notes from the team meeting: where do we keep our passwords?

Today they are in a chat message with the title "PASSWORDS do not share". Forty people can read it. We have to move, and we have two options.

Option A is a password manager. It costs a few dollars per person each month. If somebody leaves the company, we remove that account, and the access is gone. Then we change the passwords that the person saw.

Option B is a shared file with its own password. It's free. However, if somebody leaves, they may still have a copy. And if we forget the file password, everything is lost.

Carlos likes Option B because it's cheaper. Ana asked him what happens if the file is on his laptop and the laptop falls in a river. Carlos said he never goes near rivers. Ana showed a photo of Carlos on a boat.

Decision: if the company pays, we choose A. If it doesn't, we ask again. We will not choose "the chat message", although it has worked "fine" for three years.
? Qual é a decisão da reunião? | Escolher o gerenciador de senhas se a empresa pagar | Usar o arquivo compartilhado porque é de graça | Deixar as senhas no chat por mais três anos ^ if the company pays, we choose A
! Cite um risco do arquivo compartilhado. | Um destes: quem sai pode ficar com uma cópia; esquecer a senha do arquivo faz perder tudo | Quem sai da empresa pode continuar com uma cópia. ^ if somebody leaves, they may still have a copy
!i Para que Ana mostrou a foto de Carlos em um barco? | Para mostrar que ele chega perto de rios | Para provar que não é verdade que ele nunca chega perto de rios. ^ Carlos said he never goes near rivers. Ana showed a photo of Carlos on a boat.
@47.c e-mail de trabalho
Subject: Quote for the booking app, and a small question about the date

Dear Mr. Ramos,

Thank you for your message. I would be happy to build the booking app for your barber shop. Could you please send me three things by Thursday: your logo, your price list and your opening hours?

You asked for a quote and a date. The first version will cost 1,800 dollars. It includes online booking, reminders and a simple page for your staff. I could deliver it in six weeks.

You also asked if it could be ready "by Saturday, because my cousin says apps are easy now". I'm afraid I can't promise that. Your cousin is welcome to try, and I would like to see the result.

Would it be possible to meet on Tuesday at 10? We could look at the screens together before I write any code. I would rather change a drawing than change a finished app.

Please let me know if the time works for you. If it doesn't, could you suggest another one?

Best regards,
Dani
? Para que Dani quer se reunir na terça? | Para ver as telas juntos antes de programar | Para receber o pagamento da primeira versão | Para conhecer o primo do cliente ^ We could look at the screens together before I write any code.
! O que o cliente precisa enviar até quinta? | O logotipo; A lista de preços; O horário de funcionamento | O logo, a lista de preços e o horário de funcionamento. ^ your logo, your price list and your opening hours
! Quanto vai custar a primeira versão e em quanto tempo sai? | 1.800 dólares; Seis semanas | Custa 1.800 dólares e pode ser entregue em seis semanas. ^ The first version will cost 1,800 dollars. It includes online booking, reminders and a simple page for your staff. I could deliver it in six weeks.
@49.c tutorial
Before you install: read this, or meet us in the help channel

You want to run our app on your computer. Great. The install takes five minutes if you are ready, and about two days if you are not.

You need four things. First, you need version 20 or newer of the runtime. Older versions start the app and then crash with a message that helps nobody. Second, you need Git, to copy the project. Third, you need 3 GB of free space. Fourth, you need a file called .env with your settings.

We don't send you that file. It contains secrets, so it is never in the repository. Make a copy of .env.example, give it the new name, and fill in the empty lines.

Then open a terminal inside the project folder. Run the install command, and only then run the start command.

Do not run the commands as administrator. It is not necessary, and it can create files that your normal user cannot change later.

If it works on the first try, please tell us.
? O que acontece com versões antigas do runtime? | O app abre e depois quebra | A instalação leva só cinco minutos | O arquivo .env é apagado ^ Older versions start the app and then crash
! Por que o arquivo .env não vem com o projeto? | Ele contém segredos | Porque ele guarda segredos e por isso nunca vai para o repositório. ^ It contains secrets, so it is never in the repository.
! Por que não rodar os comandos como administrador? | Pode criar arquivos que o usuário normal não consegue mudar; Não é necessário | Não precisa, e pode criar arquivos que o usuário comum não consegue alterar depois. ^ it can create files that your normal user cannot change later
@51.c relato de erro
Bug report number 212: the shopping cart buys too many socks

Steps:
1. Put one pair of socks in the cart.
2. Click "Pay" on a slow connection.
3. Nothing seems to happen, so click "Pay" again. Click it five more times, with feeling.

Expected result: one order with one pair of socks. The button should stop working after the first click and show that the payment is in progress.

Actual result: seven orders. The customer paid seven times and now owns fourteen socks. The screen showed no message at all until the end, when it showed "Success!" seven times.

Device: an old phone on a train. It also happens on my laptop with a slow connection.

What I think is wrong: the button stays active while the app waits for the server. Also, the server accepts the same order again and again. We need to fix both. Disabling the button is not enough, because a bad network can send one request twice.

Priority: high. Winter will not last forever.
? Qual era o resultado esperado? | Um pedido só, com um par de meias | Sete pedidos com aviso de sucesso | Um botão que pudesse ser clicado várias vezes ^ one order with one pair of socks
! Em que aparelho e em que lugar o erro foi visto? | Em um celular antigo; Em um trem | Num celular velho, dentro de um trem. ^ an old phone on a train
! Por que desativar o botão não basta? | Uma rede ruim pode mandar o mesmo pedido duas vezes | Porque a rede ruim pode enviar uma mesma requisição duas vezes. ^ because a bad network can send one request twice
@53.c regras de equipe
Who can touch production? A short guide for new people

Welcome. In your first week you will get many permissions. Read this before you use them.

You can read the logs on the first day. You may copy a line from them into a ticket, but you must not copy customer data. No names, no emails, no addresses.

You are able to open the production database. This is a mistake in our setup, and we are fixing it. Until then, "you can" does not mean "you may". Look, if your task asks for it, but never change a row by hand.

You may deploy after your second week, from Monday to Thursday. Nobody may deploy on Friday after noon. This rule has no exceptions, except for its author, and she knows we don't like it.

You can't delete backups. We made sure of that after an event that we now call "the quiet Sunday".

If you are not sure that you are allowed to do something, ask. A question takes one minute. The quiet Sunday took nineteen hours.
? Como o texto trata o acesso ao banco de produção? | É possível abrir, mas isso não dá direito de mudar nada à mão | É proibido e tecnicamente impossível no primeiro dia | É liberado para mudar linhas sempre que a tarefa pedir ^ "you can" does not mean "you may"
! O que não se pode copiar dos logs para um ticket? | Dados de clientes | Dados de clientes, como nomes, e-mails e endereços. ^ you must not copy customer data
! Quando uma pessoa nova pode fazer deploy? | Depois da segunda semana; De segunda a quinta | Depois de duas semanas, de segunda a quinta. ^ You may deploy after your second week, from Monday to Thursday.
@55.c chat de trabalho
Lucas: Morning. Quick updates before the call?
Priya: I've finished the new search page. It works, and I'm testing it on small screens now.
Lucas: Great. Any blockers?
Priya: One. I'm still waiting for access to the payment sandbox. I asked for it on Monday.
Lucas: Who approves it?
Priya: That's the second blocker. The person who approves it is on vacation.
Lucas: OK, I'll ask her manager today. Sam, how is the upload bug?
Sam: I've made some progress. I found out that it only happens with files bigger than 10 MB.
Lucas: Have you fixed it?
Sam: Not yet. I've tried three solutions. The first one did nothing. The second one fixed uploads and broke login. The third one is running now.
Lucas: And if it fails?
Sam: Then I'm going to need another pair of eyes. Or a long walk.
Priya: I can look at it with you after lunch. I can't move on payments anyway.
Lucas: Perfect. My update: I've had four coffees, and the call starts in one minute.
? Por que Priya pode ajudar Sam depois do almoço? | Porque o trabalho dela está parado de qualquer jeito | Porque já consertou o bug de upload | Porque a chamada foi cancelada ^ I can't move on payments anyway.
! Quais são os dois bloqueios de Priya? | Falta o acesso ao sandbox de pagamento; Quem aprova está de férias | Ela espera o acesso ao sandbox de pagamentos, e quem aprova está de férias. ^ I'm still waiting for access to the payment sandbox
! O que Sam descobriu sobre o bug de upload? | Só acontece com arquivos maiores que 10 MB | Que ele só ocorre com arquivos de mais de 10 MB. ^ it only happens with files bigger than 10 MB
@57.c fórum de suporte
Title: IT DOESN'T WORK!!!

User: Your app is broken.

Helper: I'm sorry. I'd like to help, but I need a few details. What were you trying to do when it happened?

User: Use the app.

Helper: Which part of the app? Were you opening a file, saving one, or logging in?

User: Saving.

Helper: What did you see after you clicked Save? Was there an error message?

User: It said "Not enough space".

Helper: That helps. How much free space is there on your disk?

User: I don't know. How do I check?

Helper: Right-click the disk and choose the information option. Could you tell me the number next to "free" or "available"?

User: 0.

Helper: Did it work before today?

User: Yes. Yesterday I downloaded some videos of my dog.

Helper: How many videos?

User: All of them. Eight years.

Helper: Then I think we have found the problem, and it is very cute. Could you move some videos to another disk and try again?

User: It works. The app is not broken. The dog is too popular.
? Qual era a causa do problema? | O disco estava cheio de vídeos do cachorro | O botão de salvar estava quebrado | O usuário não conseguia fazer login ^ Yesterday I downloaded some videos of my dog.
! O que a pessoa estava fazendo no app quando o problema aconteceu? | Salvando um arquivo | Estava tentando salvar um arquivo. ^ User: Saving.
!i Por que a primeira mensagem não permitia ajudar? | Ela não dava detalhes do que aconteceu | Porque só dizia que o app estava quebrado, sem dizer o que a pessoa fazia nem o que viu. ^ Your app is broken.
@59.c e-mail de trabalho
Subject: Friday's launch: who does what

Hi all,

Thanks for the long call yesterday. We talked for ninety minutes and agreed on many things. I think we agreed. Three people have since told me three different plans, so here is the written one.

We will launch on Friday at 9 a.m. We will not add the dark mode. It can wait for the next version.

Bea will write the message to our users and send it to me by Wednesday. Tom will test the payment page on Thursday morning, with a real card and a very small amount. I will press the button on Friday.

If the payment test fails, we will move the launch to Monday. Tom, please tell me the result by noon on Thursday, even if everything is fine. Silence is not a result.

Could each of you reply with "OK" or with your problem by the end of today? If you have a new idea, please put it in the "later" list. The list is friendly and has plenty of room.

Thanks,
Rui
? O que acontece se o teste de pagamento falhar? | O lançamento passa para segunda-feira | O modo escuro entra nesta versão | Bea aperta o botão no lugar de Rui ^ we will move the launch to Monday
! O que Bea precisa fazer, e até quando? | Escrever a mensagem aos usuários; Mandar até quarta | Escrever a mensagem para os usuários e enviar ao Rui até quarta. ^ Bea will write the message to our users and send it to me by Wednesday.
!i Por que Rui decidiu escrever o plano? | Cada pessoa tinha entendido um plano diferente | Porque depois da chamada três pessoas lhe contaram três planos diferentes. ^ Three people have since told me three different plans
@61.c comentários de revisão de código
Same bug, two comments

Our team keeps a folder of examples for new reviewers. This one is about tone.

The code was a function that calculated discounts. When the cart was empty, it divided by zero, and the whole checkout page crashed. The author, Jun, was in the second week of the job.

The first reviewer wrote: "Did you even run this? It breaks with an empty cart. Obviously. Fix it."

The second reviewer wrote: "Nice work on the discount rules, they are much easier to read now. I found one case that we should handle: with an empty cart, the total is zero and the division fails. Could you add a check and a test for it? Happy to pair if that helps."

Both comments are correct. Both find the same bug. But they do not have the same result. After the first one, Jun fixed the line and did not ask another question for a month. After the second one, a different new developer fixed the line, added the test, and then asked about two other cases that nobody had noticed.

When you write a review, talk about the code, not about the person. Say what happens, when it happens, and what you suggest. You can be direct and kind in the same sentence. And never write "obviously". If it were obvious to the author, the bug would not be there.
? Em que os dois comentários são iguais? | Ambos apontam o mesmo erro e estão certos | Ambos elogiam as regras de desconto | Ambos oferecem programar junto com o autor ^ Both comments are correct. Both find the same bug.
! Quando a função quebrava a página de pagamento? | Quando o carrinho estava vazio | Quando não havia nada no carrinho, porque dividia por zero. ^ When the cart was empty, it divided by zero
! O que o texto manda dizer em uma revisão? | O que acontece; Quando acontece; O que você sugere | Dizer o que acontece, quando acontece e o que se sugere. ^ Say what happens, when it happens, and what you suggest.
@63.c post de opinião
The tool is not the plan

Every few months, a small team finds a new tool and falls in love with it. I have seen it happen with task boards, chat apps and AI assistants. They promise to save time. Sometimes they do.

The problem starts when a team has a messy process and buys a tool to fix it. The tool cannot fix it. It only makes the mess faster, and it adds colors.

Last year my team had too many bugs and no owner for most of them. We moved them to a beautiful new board. It had labels, charts and a little animation when a card was done. After one month we had the same bugs, still without owners. They were just easier to admire.

What helped was boring. Every Monday, two people read the list together. They gave each bug a name, a person and a date, or they closed it. We could do this with paper. In fact, we did it with paper for one week when the board was down, and it was our best week.

Tools are useful. A good one removes work that nobody should do by hand. But before you choose it, write down the work you want it to remove. If you can't, you are only shopping.
? Quando o quadro novo ficou fora do ar, o que a equipe usou? | Papel | Um aplicativo de chat | Um assistente de IA ^ we did it with paper for one week when the board was down
! Depois de um mês com o quadro novo, como estavam os bugs? | Eram os mesmos; Continuavam sem responsável | Os mesmos bugs continuavam lá, sem ninguém responsável. ^ we had the same bugs, still without owners
! O que o autor manda fazer antes de escolher uma ferramenta? | Escrever o trabalho que se quer eliminar | Anotar qual trabalho você quer que ela elimine. ^ write down the work you want it to remove
@65.c relato de primeiro emprego
Words that only look friendly

My first remote job was with a team that wrote everything in English. My English was good enough to read code and bad enough to be dangerous.

In my first week, my lead wrote: "We will eventually delete the old server." I understood that they might delete it, maybe, one day, if they felt like it. So I kept building things on it. Eventually means that it will happen in the end. It did, on a Wednesday, with my things on it.

Then there was "actually". In a call, I said, "I am actually working on the login page." I wanted to say that I was working on it at that moment. My teammate heard a correction, as if someone had said I was doing something else. She asked, very politely, who had said that.

The best one was "pretend". I told a client, "I pretend to finish this on Friday." I meant that I planned to finish it. In English, I had just promised to fake it. The client was quiet for a long time.

Now I write "I intend to" or simply "I plan to". I also ask when I am not sure. Actually, I ask a lot.
? O que o autor entendeu errado sobre o servidor antigo? | Que talvez nunca fosse apagado | Que já tinha sido apagado na primeira semana | Que o autor deveria apagá-lo na quarta ^ they might delete it, maybe, one day
! O que o autor queria dizer ao cliente sobre sexta-feira? | Que planejava terminar na sexta | Que pretendia terminar o trabalho na sexta-feira. ^ I meant that I planned to finish it.
!i Por que o cliente ficou calado por muito tempo? | Entendeu que o autor ia fingir que terminou | Porque em inglês a frase soou como uma promessa de fingir o serviço. ^ I had just promised to fake it
@67.c tutorial
How to set up your new machine without losing a day

Here is the list we give to every new developer. Follow it in order and you should be writing code before lunch.

Turn on the laptop and sign in with the account from your welcome email. Before anything else, turn on disk encryption. If the machine gets lost, nobody can read it.

Next, set up your password manager. You will need it for everything that comes after. Do not write passwords down on the sticky note that came in the box.

Now clone the main project and run the setup script. It installs most of what you need. It takes about twenty minutes, so go and find the coffee. Please don't close the window while it is running. If you shut it down halfway, you will have to clean up by hand.

When the script is done, start the app and log in with the test user. If you see a green page, you are all set.

If you see a red page, don't try to work it out alone for three hours. Copy the error, post it in the setup channel and say what you have already tried. Someone will pick it up.

Finally, update this list. Something in it is already out of date, and you are the best person to find out.
? O que o texto manda fazer antes de qualquer outra coisa depois de entrar na conta? | Ligar a criptografia do disco | Rodar o script de instalação | Atualizar a lista de passos ^ Before anything else, turn on disk encryption.
! O que acontece se a pessoa interromper o script no meio? | Vai ter que limpar à mão | Ela terá que fazer a limpeza manualmente. ^ If you shut it down halfway, you will have to clean up by hand.
! Em caso de página vermelha, o que escrever no canal além do erro? | O que já tentou | Dizer o que a pessoa já tentou fazer. ^ say what you have already tried
@69.c post de fórum
Two job offers, one brain

I have two offers and I have until Friday. Please help me think.

The first one is at a bank. The pay is higher, the office is downtown, and I would have to be there four days a week. The code is old. In the interview, a developer showed me a file that is older than me. He showed it with respect, the way you show a church.

The second one is at a small company that makes an app for dentists. It is fully remote. The pay is about 15 percent lower. There are six developers, and the tests actually run.

I would rather work from home than sit on a train for two hours a day. That part is easy. What worries me is learning. At the bank, there are many senior people. In the small company, I might be the only junior, and nobody may have time to teach me.

Even though the money matters, I think I can give up some of it. I can't give up having someone who reviews my code. So I have decided to ask the second company one question: who will read my pull requests, and how fast? If the answer is good, I'm going with the dentists, although I'm a little afraid of them.
? Qual é a maior preocupação do autor com a segunda vaga? | Não ter quem ensine | Ter que ficar duas horas por dia no trem | Ter que trabalhar com código mais velho que ele ^ nobody may have time to teach me
! De que o autor não abre mão? | De ter alguém que revise o código | De ter uma pessoa revisando o código que escreve. ^ I can't give up having someone who reviews my code.
! Que pergunta o autor vai fazer à segunda empresa? | Quem vai ler os pull requests; Com que rapidez | Quem vai revisar os pull requests e em quanto tempo. ^ who will read my pull requests, and how fast?
@71.c resumo de incidente
The night the certificate expired: a short version

The full report has nine pages. This is the summary for people who have nine minutes, or one.

What happened: on Saturday at 00:00, the security certificate of our website expired. Browsers started to show a big warning, and the mobile app could not connect at all. The problem lasted three hours and ten minutes.

Why it happened: the certificate was renewed by hand, once a year. The reminder went to the email address of a person who had left the company in March. The message arrived four times. Nobody was there to read it.

How we fixed it: the engineer on call created a new certificate and installed it on the servers. Most of the three hours went into finding who had access to do that.

What we will change: certificates will now renew automatically. An alert will go to the whole team, not to one person, 30 days before any certificate expires. We will also write down who can reach each system at night.

What we will not do: blame the person who left. The process depended on one inbox, and sooner or later it was going to fail. It chose a Saturday.
? Segundo o resumo, o que consumiu a maior parte das três horas? | Descobrir quem tinha acesso para resolver | Escrever o relatório de nove páginas | Esperar o navegador mostrar o aviso ^ Most of the three hours went into finding who had access to do that.
! Para onde ia o lembrete de renovação? | Para o e-mail de uma pessoa que tinha saído da empresa | Para o endereço de alguém que já não trabalhava lá. ^ The reminder went to the email address of a person who had left the company in March.
! Cite duas mudanças que a equipe fará. | Duas destas: renovação automática; alerta para a equipe toda 30 dias antes; anotar quem acessa cada sistema à noite | Os certificados vão renovar sozinhos e o alerta vai para a equipe inteira. ^ certificates will now renew automatically. An alert will go to the whole team
@73.c debate sobre trabalho remoto
Thread: Should cameras be on in meetings?

Marta: I think cameras should be on, at least in small meetings. When I explain a design and see a wall of black squares, I can't tell if people are confused, bored or gone. Last week I asked a question and waited so long that I thought my internet had died. For example, a confused face would have told me to slow down.

Devon: I see your point, but I don't think it should be a rule. My connection is weak, and when my camera is on, my voice breaks up. I'd rather be heard than seen. I also share a small room with my brother, who does not wear a shirt after noon.

Marta: That's a good reason, for you and for all of us.

Devon: In my opinion, the real problem is that the meeting is too long. People turn off their cameras when they stop taking part. Make it shorter, send the design a day before, and ask two people by name for their view.

Marta: I can try that. But for the first meeting with a new teammate, I still want faces.

Devon: Agreed. It is easier to argue kindly with someone you have seen. I'll ask my brother to get dressed.
? O que Devon considera o verdadeiro problema? | A reunião é longa demais | A internet de Marta é fraca | O irmão atrapalha as reuniões ^ the real problem is that the meeting is too long
! Por que Marta quer as câmeras ligadas? | Sem elas, não dá para saber se as pessoas estão entendendo | Porque com as telas pretas ela não sabe se estão confusas, entediadas ou ausentes. ^ I can't tell if people are confused, bored or gone
! Em que situação os dois concordam em ver os rostos? | Na primeira reunião com um colega novo | No primeiro encontro com alguém novo na equipe. ^ for the first meeting with a new teammate
@75.c chat e e-mail
The same news, twice

Chat message to a teammate, 4:40 p.m.

hey Kim, bad news. the export thing is totally broken for big accounts. my fault, I messed up the date filter yesterday. rolling it back now, should be fine in like 20 min. can you hold off on telling people it works? lol

E-mail to the customer, 5:15 p.m.

Dear Ms. Okafor,

I am writing about the problem you reported this afternoon with exporting your data. The export failed for large accounts because of a change that we made yesterday. We have reversed that change, and the export is working again as of 5:05 p.m. We tested it with a file of the same size as yours.

No data was lost or changed. You do not need to do anything, although you may want to run the export once more to get a complete file.

We are adding a test with a large account so that we can catch this kind of problem before it reaches you. I am sorry for the trouble, especially so close to the end of the month.

Kind regards,
Andre

Chat message to Kim, 5:16 p.m.

sent. I did not write lol. I want credit for that.
? O que o e-mail ao cliente deixa de fora e o chat diz? | Que a culpa foi de quem escreve | Que a exportação falhou para contas grandes | Que a mudança foi feita ontem ^ my fault, I messed up the date filter yesterday
! Que garantia o e-mail dá sobre os dados? | Nenhum dado foi perdido nem alterado | Que nada foi perdido ou modificado. ^ No data was lost or changed.
! O que a equipe vai fazer para pegar esse tipo de erro antes? | Adicionar um teste com uma conta grande | Vão criar um teste usando uma conta grande. ^ We are adding a test with a large account
@77.c prompt e resposta de IA
Prompt: Please fix my message to the team. I want it to sound normal. Here it is: "I am agree with the new schedule. I have 25 years and I never worked in a team so big. Yesterday I have finished the API. Can you explain me the next step?"

Answer: Here is a natural version: "I agree with the new schedule. I'm 25, and I have never worked in such a big team. I finished the API yesterday. Can you explain the next step to me?"

The four main points:
1. "Agree" is a verb, so you don't need "am".
2. In English, you are an age. You don't have it.
3. "Yesterday" is a finished time, so use "finished", not "have finished".
4. After "explain", put the thing first and the person after "to".

One more note. Your message was already clear. Your team would understand it. These changes only make people notice your ideas instead of your grammar.

Prompt: Thanks. Can you rewrite it to sound like I'm a genius?

Answer: I can make it sound confident. I can't make it sound like a genius without inventing things that you did not do. For that, I suggest finishing a second API.
? Segundo a resposta, para que servem as correções? | Para as pessoas notarem as ideias, não a gramática | Para a equipe conseguir entender a mensagem, que estava confusa | Para a pessoa parecer um gênio ^ These changes only make people notice your ideas instead of your grammar.
! Por que usar finished e não have finished na frase sobre ontem? | Ontem é um tempo já encerrado | Porque yesterday indica um momento que já terminou. ^ "Yesterday" is a finished time
! Por que a IA não quer fazer a mensagem soar como a de um gênio? | Teria que inventar coisas que a pessoa não fez | Porque para isso precisaria inventar feitos que não aconteceram. ^ without inventing things that you did not do
@79.c licença
The Friendly Cat License, explained for humans

Our library draws small cats in the terminal. A lot of people ask what they are allowed to do with it, so here is the short version. The legal file is still the one that counts.

You may use the library in any project, including one that makes money. You do not have to pay us, and you do not have to ask first.

You may change the code. However, if you share your changed version, you must keep our license file and you must say that you changed it. You may not say that your version is the official one.

You may not use our name or our cat logo to sell your product, unless we agree in writing. "Built with Friendly Cat" is fine. "Friendly Cat Pro, by the Friendly Cat team" is not, if you are not the Friendly Cat team.

Only the code is covered by this license. The drawings in the gallery folder belong to the artists who made them. Not all of them can be reused, so check the note next to each one.

There is no warranty. If the cat crashes your server, we are sorry, but we are not responsible. No cats were harmed, and none of them can be held to account.
? O que se pode fazer com a biblioteca num projeto que dá lucro? | Usar sem pagar e sem pedir | Usar só com autorização por escrito | Usar o logotipo para vender o produto ^ You do not have to pay us, and you do not have to ask first.
! Ao compartilhar uma versão modificada, o que é obrigatório? | Manter o arquivo de licença; Avisar que mudou o código | Manter a licença e dizer que o código foi alterado. ^ you must keep our license file and you must say that you changed it
!i Posso copiar qualquer desenho da pasta gallery usando esta licença? Por quê? | Não; A licença cobre só o código e os desenhos são dos artistas | Não, porque a licença vale apenas para o código, e é preciso ver a nota de cada desenho. ^ Only the code is covered by this license. The drawings in the gallery folder belong to the artists who made them.
@81.c tutorial para iniciante
Saving your work with Git, for someone who has never heard of it

Imagine that you are writing a long recipe. You keep saving it as recipe_final, recipe_final2 and recipe_REALLY_final. Git is a tool that stops this. It keeps one folder, and it remembers the earlier versions for you.

Do this once, at the start. Open a terminal inside your project folder and type git init. It prints one short line, and then nothing else happens. That is normal. Git is now ready.

After that, work as usual. When you reach a point that you would like to remember, do two things.

First, choose what to remember. Type git add and then the name of the file. Think of it as putting things into a box.

Second, close the box and write a label on it. Type git commit -m and then a short note in quotes, such as "add the sauce". This is the step that saves the version.

Write notes that you will understand in a month. "stuff" will not help you. "fix oven time" will.

One warning: all of this stays on your computer. A commit is not a backup. If the laptop falls into the soup, your history goes with it. Sending a copy to another place is a different step, and it will be our next lesson.
? Qual comando realmente salva a versão? | git commit | git init | git add ^ This is the step that saves the version.
! Com o que o texto compara o git add? | Com colocar coisas em uma caixa | É como guardar coisas numa caixa antes de fechar. ^ Think of it as putting things into a box.
! Por que um commit não serve como backup? | Ele fica só no seu computador | Porque tudo continua apenas na máquina, e se ela estragar o histórico vai junto. ^ all of this stays on your computer
@83.c chat de trabalho
Thursday, 2:10 p.m.

Sofia: Change of plans. The client moved the demo from next Wednesday to tomorrow at 10.

Ben: Tomorrow? The report screen is half done. It shows the numbers, but the charts are still empty boxes.

Sofia: I know. Their director is flying out on Saturday and wants to see something before that. I didn't say yes yet. What can we really show?

Ben: Login, the dashboard and the search work well. If I stay up all night, I could maybe finish one chart. Then I would be asleep during the demo, and probably on the keyboard.

Sofia: No heroes, please. What if we show the three finished parts tomorrow, and offer a second short call on Tuesday for the reports?

Ben: That works for me. But let's say it clearly, so they don't think the empty boxes are a bug.

Sofia: I'll put it in writing. "Tomorrow we will show login, the dashboard and search. Reports are still being built, and we would be glad to show them on Tuesday."

Ben: Good. Could you also hide the report menu for the demo? Someone always clicks it.

Sofia: Someone meaning the director?

Ben: Someone meaning every director I have ever met.
? O que Sofia propõe fazer? | Mostrar o que está pronto amanhã e os relatórios na terça | Passar a noite terminando os gráficos | Manter a demonstração só na quarta que vem ^ show the three finished parts tomorrow, and offer a second short call on Tuesday for the reports
! Por que o cliente antecipou a demonstração? | O diretor viaja no sábado e quer ver algo antes | Porque o diretor deles vai viajar no sábado. ^ Their director is flying out on Saturday
! O que Ben pede para esconder, e por quê? | O menu de relatórios; Alguém sempre clica nele | O menu de relatórios, porque sempre há quem clique. ^ Could you also hide the report menu for the demo? Someone always clicks it.
@85.c ticket incompleto
Ticket 847: "Make the app faster"

The whole ticket was those four words. It was marked urgent, and it had no screenshot, no numbers and no name of a screen. My lead asked me how long it would take. I almost said "two days", because that is what I always say.

Instead, I wrote to the person who opened it. "Thanks for reporting this. Before I estimate, could you tell me which screen feels slow? What are you doing when it happens, and on what device? Roughly how long do you wait, and was it faster before?"

I did not ask "Is it the database?" or "Is your internet bad?" Those are guesses dressed as questions, and people tend to agree with them just to be helpful.

The answer came the next morning. She works in the warehouse. She opens the list of orders on a shared tablet, and it takes forty seconds. Only the Monday list is that slow, because it includes the whole weekend.

The fix was to load fifty orders at a time. It took me three hours. If I had guessed, I would have spent two days making the login screen beautiful and fast. She logs in once a week.
? O que a resposta revelou sobre quando a lista fica lenta? | Só a lista de segunda, que inclui o fim de semana | Toda vez que a pessoa faz login | Sempre que a internet do galpão está ruim ^ Only the Monday list is that slow
! Qual era a solução para a lentidão? | Carregar cinquenta pedidos por vez | Passar a carregar os pedidos de cinquenta em cinquenta. ^ The fix was to load fifty orders at a time.
!i Por que não perguntar se o problema é o banco de dados? | É um palpite disfarçado de pergunta, e as pessoas tendem a concordar | Porque a pessoa pode concordar só para ajudar, mesmo sem saber. ^ Those are guesses dressed as questions, and people tend to agree with them just to be helpful.
@87.c revisão do próprio texto
I rewrote my pull request description

This is what I wrote at 6 p.m. on a Friday: "Changed some stuff in the notifications. Should be better now. Also fixed the thing. Please approve, I want to go home."

Nobody approved it, and I went home anyway. On Monday I read it as if a stranger had written it, and I did not like the stranger.

So I asked myself the questions a reviewer would ask. What changed? Why? How can I check it? What could break?

The new version said: "Users were getting the same notification twice when they had the app open on two devices. The server now records each notification before sending it, and skips one that was already sent. To test, log in on a phone and a laptop and send yourself a message. You should get one alert on each, not two. Risk: if the record fails to save, the notification is not sent."

Writing that last sentence made me stop. Did I really want to lose a message because of a failed record? I did not. I changed the code before anyone saw it.

The description was supposed to explain my work to others. It turned out to be the first review, and I was the reviewer.
? O que fez o autor mudar o código? | Escrever qual era o risco | Um comentário de um colega na sexta | Um teste que falhou no celular ^ Writing that last sentence made me stop.
! Qual problema os usuários tinham? | Recebiam a mesma notificação duas vezes; Com o app aberto em dois aparelhos | A mesma notificação chegava duas vezes a quem estava com o app aberto em dois aparelhos. ^ Users were getting the same notification twice
! Quais perguntas um revisor faria? Cite duas. | Duas destas: o que mudou; por quê; como verificar; o que pode quebrar | O que mudou e como posso testar. ^ What changed? Why? How can I check it? What could break?
@89.c relato de open source
My first year in an open source project

A year ago, I found a typo in the documentation of a tool that I used every day. Fixing it was one letter. Asking for permission to fix it took me three evenings, because I was sure that real programmers would laugh at me.

They didn't. A maintainer called Noor merged it in ten minutes and wrote, "Thank you, this one has annoyed me since spring."

Since then I have opened forty pull requests. Eleven were rejected. At first each rejection felt personal. Now I read the reason, and usually it is a good one: the change was too big, or it solved a problem that only I had. Once it was because someone else had done it better an hour earlier.

Last month a new person opened their first issue. It was badly written and marked "critical", and it was not critical. I wanted to close it. Instead I asked two questions, thanked them for the report, and found a real bug hiding in the third paragraph.

I still don't understand half of the code. That used to scare me. Now I know that nobody understands all of it, not even Noor, who says so in public every time the build fails.
? Como a primeira contribuição foi recebida? | Foi aceita rápido e com um agradecimento | Foi recusada por ser pequena demais | Virou motivo de risada entre os programadores ^ merged it in ten minutes
! Cite um motivo dado para recusar um pull request. | Um destes: mudança grande demais; problema que só o autor tinha; outra pessoa já tinha feito melhor | A mudança era grande demais. ^ the change was too big, or it solved a problem that only I had
! O que havia escondido no terceiro parágrafo da issue? | Um bug de verdade | Um erro real no software. ^ a real bug hiding in the third paragraph
`
