/** Blocos prontos, escritos para o app. O dia é o primeiro em que a gramática do currículo permite a frase. */
export type Chunk = { id: string; day: number; en: string; meaningPt: string; sentenceEn: string; sentencePt: string; recallEn: string; recallPt: string }

// dia|expressão|sentido|frase|tradução|segunda frase|tradução
const T = `
1|Nice to meet you|Prazer em conhecer você|Hi, Ana. Nice to meet you.|Oi, Ana. Prazer em conhecer você.|So you are Pedro's mother. Nice to meet you.|Então você é a mãe do Pedro. Prazer em conhecer você.
2|This is my…|Este é meu, esta é minha…|This is my friend Caio.|Este é meu amigo Caio.|This is my dog. He sleeps all day.|Este é meu cachorro. Ele dorme o dia todo.
2|It was…|Era, foi, estava|It was a long day.|Foi um dia longo.|My coffee was here! It was hot.|Meu café estava aqui! Estava quente.
3|I need…|Preciso de…|I need a new pen.|Preciso de uma caneta nova.|I need a chair. My feet hurt.|Preciso de uma cadeira. Meus pés doem.
4|Is this your…?|Este é seu, esta é sua…?|Is this your bag?|Esta é sua bolsa?|Is this your phone under my bed?|Este é seu celular debaixo da minha cama?
4|I went to…|Fui a, fui para…|I went to the bank.|Fui ao banco.|I'm tired. I went to three stores today.|Estou cansado. Fui a três lojas hoje.
5|Everything is fine|Está tudo bem|Everything is fine at home.|Está tudo bem em casa.|Don't worry, Mom. Everything is fine here.|Não se preocupe, mãe. Está tudo bem aqui. (três palavras)
5|I did it|Eu consegui, eu fiz|I did it! The app is ready.|Consegui! O aplicativo está pronto.|It's clean now. I did it for you.|Está limpo agora. Eu fiz por você.
6|I'm on my way|Estou a caminho|I'm on my way to your house.|Estou a caminho da sua casa.|Don't start the game. I'm on my way!|Não comecem o jogo. Estou a caminho!
6|next to|ao lado de|The market is next to the bank.|O mercado fica ao lado do banco.|The cat likes to sit next to the heater.|O gato gosta de sentar ao lado do aquecedor.
7|I'm here for…|Estou aqui para…|I'm here for the meeting.|Estou aqui para a reunião.|Good morning. I'm here for my English class.|Bom dia. Estou aqui para minha aula de inglês.
7|See you soon|Até logo|I'm at the door. See you soon!|Estou na porta. Até logo!|Have a good trip, and see you soon.|Boa viagem, e até logo. (use “soon”)
7|I had a…|Tive um, tive uma…|I had a problem with my car.|Tive um problema com meu carro.|I had a good idea in the shower.|Tive uma boa ideia no chuveiro.
8|I usually…|Eu geralmente…|I usually work in the morning.|Eu geralmente trabalho de manhã.|I usually drink coffee before I talk.|Eu geralmente tomo café antes de falar.
9|most of the time|na maior parte do tempo|He works at home most of the time.|Ele trabalha em casa na maior parte do tempo.|My baby is happy most of the time.|Meu bebê está feliz na maior parte do tempo.
10|I don't know|Não sei|I don't know his address.|Não sei o endereço dele.|Where are my keys? I don't know!|Onde estão minhas chaves? Não sei!
10|It doesn't matter|Não importa|It doesn't matter. We have time.|Não importa. Temos tempo.|It doesn't matter what color the car is.|Não importa de que cor é o carro.
11|Do you have…?|Você tem…? Vocês têm…?|Do you have a smaller size?|Vocês têm um tamanho menor?|Excuse me, do you have a room for tonight?|Com licença, vocês têm um quarto para hoje à noite?
11|How much does it cost?|Quanto custa?|I like this chair. How much does it cost?|Gosto desta cadeira. Quanto custa?|Nice bike! How much does it cost?|Bela bicicleta! Quanto custa? (use “cost”)
12|What time does it start?|A que horas começa?|The class is on Monday. What time does it start?|A aula é na segunda. A que horas começa?|I want to see the game. What time does it start?|Quero ver o jogo. A que horas começa?
12|How about…?|Que tal…?|How about Thursday?|Que tal quinta?|I don't want fish. How about pizza?|Não quero peixe. Que tal pizza?
13|See you on…|Até… (dia)|See you on Friday!|Até sexta!|Good night. See you on Monday at work.|Boa noite. Até segunda no trabalho.
14|I'm free on…|Estou livre em… (dia)|I'm free on Sunday.|Estou livre no domingo.|I work all week, but I'm free on Saturday.|Trabalho a semana toda, mas estou livre no sábado.
14|Thanks for inviting me|Obrigado por me convidar|Thanks for inviting me to the party.|Obrigado por me convidar para a festa.|The dinner is great. Thanks for inviting me.|O jantar está ótimo. Obrigado por me convidar. (começa com “Thanks”)
15|Don't forget to…|Não se esqueça de…|Don't forget to lock the door.|Não se esqueça de trancar a porta.|Don't forget to feed the fish.|Não se esqueça de dar comida ao peixe.
15|Let me know|Me avise|Let me know the time.|Me avise o horário.|If you want a ride, let me know.|Se quiser carona, me avise. (use “know”)
16|By the way|Aliás, a propósito|By the way, I called your mother.|Aliás, liguei para sua mãe.|By the way, your mother called this morning.|Aliás, sua mãe ligou hoje de manhã.
17|I had a great time|Eu me diverti muito|I had a great time at the beach.|Eu me diverti muito na praia.|Thank you for yesterday. I had a great time.|Obrigado por ontem. Eu me diverti muito.
17|a few days ago|há alguns dias|I saw Leo a few days ago.|Vi o Leo há alguns dias.|We moved to this house a few days ago.|Mudamos para esta casa há alguns dias.
18|It didn't work|Não funcionou|I tried again, but it didn't work.|Tentei de novo, mas não funcionou.|I pushed the red button, but it didn't work.|Apertei o botão vermelho, mas não funcionou.
19|Did you get my message?|Você recebeu minha mensagem?|I wrote to you on Monday. Did you get my message?|Escrevi para você na segunda. Você recebeu minha mensagem?|I'm at the station. Did you get my message?|Estou na estação. Você recebeu minha mensagem?
19|What happened?|O que aconteceu?|You look sad. What happened?|Você parece triste. O que aconteceu?|The floor is all wet! What happened?|O chão está todo molhado! O que aconteceu?
20|The only problem was…|O único problema foi…|The only problem was the noise.|O único problema foi o barulho.|The party was good. The only problem was the food.|A festa foi boa. O único problema foi a comida.
20|It was worth it|Valeu a pena|The trip was long, but it was worth it.|A viagem foi longa, mas valeu a pena.|I waited two hours, but it was worth it.|Esperei duas horas, mas valeu a pena.
21|At first|No começo|At first, I was afraid.|No começo, eu estava com medo.|At first, the baby didn't like the water.|No começo, o bebê não gostou da água. (use “first”)
21|In the end|No fim|In the end, we took a taxi.|No fim, pegamos um táxi.|We talked for hours and, in the end, stayed home.|Conversamos por horas e, no fim, ficamos em casa.
22|I'm looking for…|Estou procurando…|I'm looking for a quiet place.|Estou procurando um lugar tranquilo.|Excuse me, I'm looking for the bathroom.|Com licença, estou procurando o banheiro.
22|I'm working on…|Estou trabalhando em…|I'm working on the report today.|Estou trabalhando no relatório hoje.|I'm working on a new song.|Estou trabalhando numa música nova.
22|make a mistake|errar, cometer um erro|It's easy to make a mistake when you're tired.|É fácil errar quando você está cansado.|Did I make a mistake with your name?|Eu errei o seu nome?
23|I'm planning to…|Estou planejando…|I'm planning to visit my aunt.|Estou planejando visitar minha tia.|I'm planning to paint my room next week.|Estou planejando pintar meu quarto semana que vem.
23|I'm not going to…|Não vou…|I'm not going to buy a car this year.|Não vou comprar um carro este ano.|I'm not going to cook tonight.|Não vou cozinhar hoje à noite.
24|I'll take care of it|Eu cuido disso|The door is broken, but I'll take care of it.|A porta está quebrada, mas eu cuido disso.|Don't touch the broken glass. I'll take care of it.|Não toque no vidro quebrado. Eu cuido disso.
24|I'll let you know|Eu aviso você|I'll let you know tomorrow.|Eu aviso você amanhã.|I don't have the price now, but I'll let you know.|Não tenho o preço agora, mas eu aviso você.
25|Could you please…?|Você poderia, por favor…?|Could you please send me the photos?|Você poderia, por favor, me mandar as fotos?|Could you please open the window?|Você poderia, por favor, abrir a janela?
25|I'd like to…|Eu gostaria de…|I'd like to change my order.|Eu gostaria de mudar meu pedido.|I'd like to pay with my card.|Eu gostaria de pagar com meu cartão.
26|I can't make it|Não vou poder ir|I'm sorry, but I can't make it tonight.|Desculpe, mas não vou poder ir hoje à noite.|I can't make it to lunch on Friday.|Não vou poder ir ao almoço na sexta. (use “make”)
26|Something came up|Surgiu um imprevisto|Something came up at work.|Surgiu um imprevisto no trabalho.|Something came up, so I will be late.|Surgiu um imprevisto, então vou me atrasar.
26|make an appointment|marcar horário, marcar consulta|I need to make an appointment for a haircut.|Preciso marcar horário para cortar o cabelo.|You can't just walk in. You have to make an appointment.|Não dá para chegar sem avisar. É preciso marcar horário.
27|That's why…|É por isso que…|The road is closed. That's why I'm late.|A estrada está fechada. É por isso que estou atrasado.|I slept three hours. That's why I look like this.|Dormi três horas. É por isso que estou com esta cara.
27|because of|por causa de|We stayed home because of the rain.|Ficamos em casa por causa da chuva.|I can't sleep because of your music.|Não consigo dormir por causa da sua música.
28|The good news is…|A boa notícia é…|The good news is that the food is free.|A boa notícia é que a comida é de graça.|The good news is that nobody got hurt.|A boa notícia é que ninguém se machucou.
28|It's not a big deal|Não é nada grave|I broke a cup, but it's not a big deal.|Quebrei uma xícara, mas não é nada grave.|You're a little late, but it's not a big deal.|Você se atrasou um pouco, mas não é nada grave.
28|get ready|arrumar-se, preparar-se|Get ready! The bus leaves in ten minutes.|Arrume-se! O ônibus sai em dez minutos.|It takes my brother an hour to get ready.|Meu irmão leva uma hora para se arrumar.
29|The cheapest option is…|A opção mais barata é…|The cheapest option is the night bus.|A opção mais barata é o ônibus noturno.|The cheapest option is to walk there.|A opção mais barata é ir andando.
29|get better|melhorar|Drink this tea and you'll get better.|Tome este chá e você vai melhorar.|My cooking didn't get better, but it's cheaper now.|Minha comida não melhorou, mas agora sai mais barata.
31|So far|Até agora|So far, I like my new job.|Até agora, gosto do meu novo trabalho.|We visited five houses. So far, I like this one.|Visitamos cinco casas. Até agora, gosto desta.
31|There's a problem with…|Há um problema com…|There's a problem with the shower.|Há um problema com o chuveiro.|There's a problem with my hotel key.|Há um problema com a chave do meu hotel.
31|take care of|cuidar de|Can you take care of my fish this weekend?|Você pode cuidar do meu peixe neste fim de semana?|My sisters take care of the family bakery.|Minhas irmãs cuidam da padaria da família.
32|We're out of…|Acabou nosso, acabou nossa…|We're out of coffee.|Acabou nosso café.|We're out of milk, so drink water.|Acabou nosso leite, então beba água.
32|How many do we need?|De quantos precisamos?|I can buy the cups. How many do we need?|Posso comprar os copos. De quantos precisamos?|You want to buy eggs? How many do we need?|Quer comprar ovos? De quantos precisamos?
33|Make sure…|Verifique se…, garanta que…|Make sure the windows are closed.|Verifique se as janelas estão fechadas.|Make sure the baby is asleep.|Verifique se o bebê está dormindo.
34|You don't have to…|Você não precisa…|You don't have to pay today.|Você não precisa pagar hoje.|It's Sunday. You don't have to get up early.|É domingo. Você não precisa levantar cedo.
34|You're not allowed to…|Você não tem permissão para…|You're not allowed to smoke here.|Você não tem permissão para fumar aqui.|You're not allowed to park in front of my door.|Você não tem permissão para estacionar na frente da minha porta.
35|I think you should…|Acho que você deveria…|I think you should see a doctor.|Acho que você deveria ir ao médico.|I think you should call your father.|Acho que você deveria ligar para seu pai.
35|It's a good idea to…|É uma boa ideia…|It's a good idea to bring water.|É uma boa ideia levar água.|It's a good idea to check the car first.|É uma boa ideia verificar o carro antes.
36|If you need anything|Se você precisar de algo|If you need anything, call me.|Se você precisar de algo, me ligue.|I'm in the next room if you need anything.|Estou no quarto ao lado se você precisar de algo.
36|In that case|Nesse caso|In that case, we'll wait.|Nesse caso, vamos esperar.|You're not hungry? In that case, I'll eat yours.|Não está com fome? Nesse caso, vou comer o seu.
36|do well|ir bem, sair-se bem|If you sleep tonight, you'll do well tomorrow.|Se você dormir hoje, vai se sair bem amanhã.|Small shops do well on this street.|Lojas pequenas vão bem nesta rua.
37|unless something changes|a menos que algo mude|We leave at six, unless something changes.|Saímos às seis, a menos que algo mude.|I will work here all year, unless something changes.|Vou trabalhar aqui o ano todo, a menos que algo mude.
38|as soon as|assim que|Call me as soon as you arrive.|Me ligue assim que você chegar.|I will open the gift as soon as he leaves.|Vou abrir o presente assim que ele sair.
39|the best way to…|a melhor forma de…|The best way to learn is to practice.|A melhor forma de aprender é praticar.|The best way to get there is by train.|A melhor forma de chegar lá é de trem.
40|for a long time|há muito tempo, por muito tempo|I've known her for a long time.|Eu a conheço há muito tempo.|We waited for the bus for a long time.|Esperamos o ônibus por muito tempo.
40|Since then|Desde então|I moved in May. Since then, I've been happy.|Eu me mudei em maio. Desde então, estou feliz.|I broke my leg in June. Since then, I've worked from home.|Quebrei a perna em junho. Desde então, trabalho de casa.
41|I've never…|Eu nunca…|I've never seen snow.|Eu nunca vi neve.|I've never eaten anything so hot.|Eu nunca comi nada tão apimentado.
41|I've been to…|Já estive em…|I've been to Chile twice.|Já estive no Chile duas vezes.|I've been to that restaurant many times.|Já estive naquele restaurante muitas vezes.
42|I'm still waiting for…|Ainda estou esperando…|I'm still waiting for an answer.|Ainda estou esperando uma resposta.|I'm still waiting for my food.|Ainda estou esperando minha comida.
43|even though|embora|I went to work even though I was sick.|Fui trabalhar embora estivesse doente.|He bought a new phone even though he has no money.|Ele comprou um celular novo embora não tenha dinheiro.
43|On the other hand|Por outro lado|The room is small. On the other hand, it's quiet.|O quarto é pequeno. Por outro lado, é silencioso.|The job is hard. On the other hand, it pays well.|O trabalho é difícil. Por outro lado, paga bem.
44|someone who…|alguém que…|We need someone who speaks French.|Precisamos de alguém que fale francês.|I know someone who can fix your computer.|Conheço alguém que sabe consertar seu computador.
44|the one that…|aquele que, aquela que…|I want the one that has two doors.|Quero aquele que tem duas portas.|My dog is the one that is eating your shoe.|Meu cachorro é aquele que está comendo seu sapato.
45|It depends on…|Depende de…|It depends on the weather.|Depende do tempo.|Can I go on Friday? It depends on my boss.|Posso ir na sexta? Depende do meu chefe.
45|Either way|De qualquer forma|Either way, I'll call you.|De qualquer forma, eu ligo para você.|You can pay now or later. Either way, it's fine.|Você pode pagar agora ou depois. De qualquer forma, tudo bem.
46|I'm writing to…|Escrevo para…|I'm writing to ask for a new card.|Escrevo para pedir um cartão novo.|I'm writing to thank you for your help.|Escrevo para agradecer sua ajuda.
46|as soon as possible|o mais rápido possível|Please answer as soon as possible.|Por favor, responda o mais rápido possível.|I need a doctor as soon as possible.|Preciso de um médico o mais rápido possível.
47|How long will it take?|Quanto tempo vai levar?|I need my car back. How long will it take?|Preciso do meu carro de volta. Quanto tempo vai levar?|You're fixing the elevator? How long will it take?|Vocês estão consertando o elevador? Quanto tempo vai levar?
47|I'm interested in…|Tenho interesse em…|I'm interested in the blue sofa.|Tenho interesse no sofá azul.|I'm interested in your English course.|Tenho interesse no seu curso de inglês.
48|Just to confirm|Só para confirmar|Just to confirm, we start at eight.|Só para confirmar, começamos às oito.|Just to confirm, you want the coffee without milk?|Só para confirmar, você quer o café sem leite?
48|Did I get that right?|Entendi direito?|You want two rooms. Did I get that right?|Você quer dois quartos. Entendi direito?|Your name has two t's. Did I get that right?|Seu nome tem dois tês. Entendi direito?
48|I don't get it|Não entendi|Everyone laughed at the photo, but I don't get it.|Todo mundo riu da foto, mas eu não entendi.|You paid twice for one coffee? I don't get it.|Você pagou duas vezes por um café? Não entendi.
49|before you start|antes de começar|Read the list before you start.|Leia a lista antes de começar.|Wash your hands before you start to cook.|Lave as mãos antes de começar a cozinhar.
50|It's up to you|Você decide|We can stay or leave. It's up to you.|Podemos ficar ou ir embora. Você decide.|Pizza or soup? It's up to you.|Pizza ou sopa? Você decide.
51|was supposed to…|era para…|The box was supposed to arrive on Monday.|Era para a caixa chegar na segunda.|I was supposed to study, but I slept.|Era para eu estudar, mas dormi.
51|instead of|em vez de|I got tea instead of coffee.|Recebi chá em vez de café.|Let's take the stairs instead of the elevator.|Vamos de escada em vez de elevador.
52|has been fixed|foi consertado|The kitchen light has been fixed.|A luz da cozinha foi consertada.|Good news: the shower has been fixed.|Boa notícia: o chuveiro foi consertado.
53|Feel free to…|Fique à vontade para…|Feel free to use the kitchen.|Fique à vontade para usar a cozinha.|Feel free to ask me anything.|Fique à vontade para me perguntar qualquer coisa.
54|no more than|no máximo|Write no more than ten lines.|Escreva no máximo dez linhas.|The walk takes no more than ten minutes.|A caminhada leva no máximo dez minutos.
55|We're almost done|Estamos quase terminando|We're almost done with the garden.|Estamos quase terminando o jardim.|Don't sit down yet. We're almost done cleaning.|Não sente ainda. Estamos quase terminando a limpeza.
56|It might be…|Pode ser…|It might be the battery.|Pode ser a bateria.|Someone is at the door. It might be the neighbor.|Tem alguém na porta. Pode ser o vizinho.
56|I'm not sure if…|Não tenho certeza se…|I'm not sure if she knows.|Não tenho certeza se ela sabe.|I'm not sure if I locked the car.|Não tenho certeza se tranquei o carro.
57|Could you tell me…?|Você poderia me dizer…?|Could you tell me your room number?|Você poderia me dizer o número do seu quarto?|Could you tell me where the bank is?|Você poderia me dizer onde fica o banco?
57|Have you tried…?|Você já tentou…?|Have you tried the other door?|Você já tentou a outra porta?|Have you tried turning the phone off?|Você já tentou desligar o celular?
58|If that doesn't work|Se isso não funcionar|If that doesn't work, call me.|Se isso não funcionar, me ligue.|Push the door hard. If that doesn't work, pull it.|Empurre a porta com força. Se isso não funcionar, puxe.
59|Can you confirm that…?|Você pode confirmar que…?|Can you confirm that the room is free?|Você pode confirmar que a sala está livre?|Can you confirm that my seat is by the window?|Você pode confirmar que meu lugar é na janela?
59|I look forward to hearing from you|Aguardo seu retorno|Thank you. I look forward to hearing from you.|Obrigado. Aguardo seu retorno.|I sent my papers today. I look forward to hearing from you.|Enviei meus documentos hoje. Aguardo seu retorno.
61|I'm afraid…|Infelizmente…, lamento, mas…|I'm afraid the store is closed.|Infelizmente a loja está fechada.|I'm afraid we have no more tables tonight.|Infelizmente não temos mais mesas hoje à noite.
61|Thank you for your patience|Obrigado pela paciência|We're sorry for the wait. Thank you for your patience.|Desculpe a espera. Obrigado pela paciência.|The doctor will see you now. Thank you for your patience.|O médico vai atender você agora. Obrigado pela paciência.
61|in the meantime|enquanto isso|You can use my old key in the meantime.|Você pode usar minha chave antiga enquanto isso.|The food is coming. In the meantime, have some bread.|A comida está vindo. Enquanto isso, coma um pão.
62|I was wondering if…|Eu queria saber se…|I was wondering if you could help me.|Eu queria saber se você poderia me ajudar.|I was wondering if I could leave early today.|Eu queria saber se eu poderia sair cedo hoje.
62|Do you know when…?|Você sabe quando…?|Do you know when he's coming back?|Você sabe quando ele volta?|Do you know when the store opens?|Você sabe quando a loja abre?
62|get along with|dar-se bem com|I get along with everyone except the printer.|Eu me dou bem com todo mundo, menos com a impressora.|Does your dog get along with cats?|Seu cachorro se dá bem com gatos?
63|In other words|Em outras palavras|The shop is full. In other words, we have to wait.|A loja está cheia. Em outras palavras, temos que esperar.|He has a meeting again. In other words, he's sleeping.|Ele está em reunião de novo. Em outras palavras, está dormindo.
64|It looks like…|Parece que…|It looks like nobody is home.|Parece que não há ninguém em casa.|It looks like someone ate my cake.|Parece que alguém comeu meu bolo.
64|That's probably why…|É provavelmente por isso que…|He was sick. That's probably why he left.|Ele estava doente. É provavelmente por isso que foi embora.|My phone is old. That's probably why it's so slow.|Meu celular é velho. É provavelmente por isso que está tão lento.
65|I meant to…|Eu queria…, minha intenção era…|I meant to call you, but I forgot.|Eu queria ligar para você, mas esqueci.|I meant to buy bread, but I came home with shoes.|Eu queria comprar pão, mas voltei para casa com sapatos.
66|I found out that…|Descobri que…|I found out that she lives near me.|Descobri que ela mora perto de mim.|I found out that my neighbor plays the drums.|Descobri que meu vizinho toca bateria.
66|I got used to…|Eu me acostumei com…|I got used to the cold.|Eu me acostumei com o frio.|I got used to getting up early.|Eu me acostumei a acordar cedo.
67|figure out|descobrir, entender como|I can't figure out this machine.|Não consigo entender esta máquina.|We need to figure out who broke the window.|Precisamos descobrir quem quebrou a janela.
67|get rid of|livrar-se de|We need to get rid of these empty boxes.|Precisamos nos livrar destas caixas vazias.|I can't get rid of the smell of fish in my car.|Não consigo tirar o cheiro de peixe do meu carro.
68|If I were you|Se eu fosse você|If I were you, I would wait.|Se eu fosse você, eu esperaria.|If I were you, I would not eat that.|Se eu fosse você, não comeria isso.
69|I'd rather…|Prefiro…|I'd rather stay home tonight.|Prefiro ficar em casa hoje à noite.|I'd rather walk than wait for that bus.|Prefiro ir andando a esperar aquele ônibus.
69|I don't mind…|Não me importo com…|I don't mind the noise.|Não me importo com o barulho.|I don't mind washing the dishes if you cook.|Não me importo de lavar a louça se você cozinhar.
70|According to…|Segundo…, de acordo com…|According to the news, it will rain.|Segundo as notícias, vai chover.|According to my daughter, I dance very badly.|Segundo minha filha, eu danço muito mal.
71|The main idea is that…|A ideia principal é que…|The main idea is that sleep helps memory.|A ideia principal é que o sono ajuda a memória.|The main idea is that everyone helps a little.|A ideia principal é que todos ajudem um pouco.
71|In short|Em resumo|In short, we need more time.|Em resumo, precisamos de mais tempo.|The bed was bad and it was cold. In short, terrible.|A cama era ruim e fazia frio. Em resumo, terrível.
72|They both say that…|Os dois dizem que…|They both say that the food is good.|Os dois dizem que a comida é boa.|I asked two doctors. They both say that I'm fine.|Perguntei a dois médicos. Os dois dizem que estou bem.
73|In my opinion|Na minha opinião|In my opinion, the first photo is better.|Na minha opinião, a primeira foto é melhor.|In my opinion, this soup needs salt.|Na minha opinião, falta sal nesta sopa.
73|For example|Por exemplo|I like old things. For example, I collect clocks.|Gosto de coisas antigas. Por exemplo, coleciono relógios.|You can help at home. For example, wash your cup.|Você pode ajudar em casa. Por exemplo, lave sua xícara.
74|I see your point|Entendo seu argumento|I see your point, but I don't agree.|Entendo seu argumento, mas não concordo.|I see your point, but the dog stays.|Entendo seu argumento, mas o cachorro fica.
75|I'm sorry to hear that|Sinto muito por isso|You lost your job? I'm sorry to hear that.|Você perdeu o emprego? Sinto muito por isso.|Your cat is sick? I'm sorry to hear that.|Seu gato está doente? Sinto muito por isso.
76|I want to make sure that…|Quero ter certeza de que…|I want to make sure that the date is right.|Quero ter certeza de que a data está certa.|I want to make sure that the children are safe.|Quero ter certeza de que as crianças estão seguras.
77|What I'm trying to say is…|O que estou tentando dizer é…|What I'm trying to say is that I need help.|O que estou tentando dizer é que preciso de ajuda.|What I'm trying to say is that I miss you.|O que estou tentando dizer é que sinto sua falta.
78|is not included|não está incluído|Breakfast is not included.|O café da manhã não está incluído.|The price of the drink is not included.|O preço da bebida não está incluído.
79|only if|somente se|You can enter only if you have a ticket.|Você pode entrar somente se tiver ingresso.|I will go to the party only if you go.|Só vou à festa se você for.
80|It turned out that…|No fim das contas…|It turned out that the key was in my pocket.|No fim das contas, a chave estava no meu bolso.|It turned out that the noise was just the cat.|No fim das contas, o barulho era só o gato.
81|Don't worry if…|Não se preocupe se…|Don't worry if the screen goes dark.|Não se preocupe se a tela escurecer.|Don't worry if you make mistakes in class.|Não se preocupe se errar na aula.
82|at least|pelo menos|We need at least four people.|Precisamos de pelo menos quatro pessoas.|Call your mother at least once a week.|Ligue para sua mãe pelo menos uma vez por semana.
83|Would it be possible to…?|Seria possível…?|Would it be possible to meet on Tuesday?|Seria possível nos encontrarmos na terça?|Would it be possible to change my flight?|Seria possível mudar meu voo?
83|What if we…?|E se a gente…?|What if we go by train?|E se a gente for de trem?|What if we eat dessert first?|E se a gente comer a sobremesa primeiro?
84|except for|exceto, com exceção de|Everything is ready, except for the cake.|Está tudo pronto, exceto o bolo.|Everyone came to the meeting, except for the boss.|Todos vieram à reunião, exceto o chefe.
85|Before I can answer|Antes de poder responder|Before I can answer, I need two details.|Antes de poder responder, preciso de dois detalhes.|Before I can answer, I need to see the car.|Antes de poder responder, preciso ver o carro.
86|The main reason is…|O principal motivo é…|The main reason is the price.|O principal motivo é o preço.|I don't run. The main reason is that I like sleeping.|Eu não corro. O principal motivo é que gosto de dormir.
87|What do you think?|O que você acha?|I want to paint it green. What do you think?|Quero pintar de verde. O que você acha?|This hat is for the wedding. What do you think?|Este chapéu é para o casamento. O que você acha?
88|As we agreed|Como combinamos|As we agreed, I'll pay on Friday.|Como combinamos, vou pagar na sexta.|As we agreed, you cook and I clean.|Como combinamos, você cozinha e eu limpo.
89|One last thing|Uma última coisa|One last thing: turn off the lights.|Uma última coisa: apague as luzes.|One last thing before you go: take out the trash.|Uma última coisa antes de ir: leve o lixo para fora.`

export const chunks: Chunk[] = T.trim().split('\n').map((l) => {
  const [day, en, meaningPt, sentenceEn, sentencePt, recallEn, recallPt] = l.split('|') as [string, string, string, string, string, string, string]
  return { id: `c-${en.toLowerCase().replace(/['’]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')}`, day: +day, en, meaningPt, sentenceEn, sentencePt, recallEn, recallPt }
})

/** Blocos já apresentados que aparecem no exemplo, do mais novo ao mais antigo. */
export const chunksIn = (text: string, day: number): Chunk[] =>
  chunks.filter((c) => c.day <= day && text.toLowerCase().includes(c.en.toLowerCase().replace(/…?\??$/, ''))).reverse().slice(0, 3)
