// Escada de Frases, dias 19 a 44 (docs/ESCADA.md). Além das marcas de l01.ts: `? pedido # fato; fato = modelo` é degrau aberto, julgado pelo sentido;
// `<` é a frase dirigida que volta nos dias seguintes, com detalhes trocados; `~?` é a volta de uma semana depois, em situação nova.
export default `
@19a
Você salvou o arquivo ontem? = Did you save the file yesterday? | Yesterday, did you save the file?
Você salvou o arquivo ontem ou ele sumiu de novo? = Did you save the file yesterday, or did it [disappear/vanish] again?
? Pergunte à Nina se ela salvou o arquivo ontem e onde ela o colocou. # Perguntar se ela salvou o arquivo ontem; Perguntar onde ela colocou o arquivo = Nina, did you save the file yesterday? Where did you put it?
< Ela mandou o arquivo ontem ou esqueceu de novo? = Did she send the file yesterday, or did she forget again?
~? Um amigo foi a uma feira de jogos no sábado. Pergunte se ele gostou e o que comprou. # Perguntar se ele gostou da feira; Perguntar o que ele comprou = Did you like the game fair on Saturday? What did you buy there?
+ save = salvar; file = arquivo; yesterday = ontem; again = de novo; disappear = sumir; forget = esquecer; fair = feira; send = mandar

@20a
A página estava lenta hoje de manhã = The page was slow this morning | This morning the page was slow
A página estava lenta hoje de manhã, e os usuários estavam bravos = The page was slow this morning, and the users were [angry/mad/upset] | This morning the page was slow, and the users were [angry/mad/upset]
? Conte à sua chefe como estavam o site e os usuários hoje de manhã. Diga também que agora está tudo bem. # Dizer que o site estava lento ou com problema de manhã; Dizer como os usuários estavam; Dizer que agora está tudo bem = The site was slow this morning, and the users were angry, but everything is fine now.
< A loja estava cheia, e os vendedores estavam cansados = The [store/shop] was [full/crowded/busy/packed], and the [salespeople/sellers/clerks/shop assistants] were tired
~? Você jantou na casa nova de um colega. Conte a uma amiga como era a casa e como estavam as pessoas. # Dizer como era a casa; Dizer como as pessoas estavam = His new house was small, but it was really nice. The people were happy, and the food was great.
+ slow = lento; user = usuário; angry = bravo; full = cheio; salespeople = vendedores; tired = cansado; morning = manhã

@22a
Eu geralmente trabalho em casa = I usually work [from/at] home | Usually, I work [from/at] home
Eu geralmente trabalho em casa, mas hoje estou trabalhando em um café = I usually work [from/at] home, but today I'm working [at/in/from] a [café/cafe/coffee shop] | I usually work [from/at] home, but I'm working [at/in/from] a [café/cafe/coffee shop] today
? Um colega não achou você na sua mesa. Diga onde você costuma trabalhar, onde está trabalhando hoje e por quê. # Dizer onde costuma trabalhar; Dizer onde está trabalhando hoje; Dar o motivo = I usually work at my desk, but today I'm working in the meeting room because it's quiet.
< Ela geralmente responde rápido, mas hoje está viajando = She usually [answers/replies/responds] [fast/quickly], but today she's [traveling/travelling] | She usually [answers/replies/responds] [fast/quickly], but she's [traveling/travelling] today
~? Avise o grupo da academia: você costuma ir às sete, mas esta semana está indo em outro horário. # Dizer que costuma ir às sete; Dizer em que horário está indo esta semana = I usually go to the gym at seven, but this week I'm going at noon because I'm starting work early.
+ usually = geralmente; quiet = silencioso; desk = mesa de trabalho; answer = responder; traveling = viajando; noon = meio-dia; fast = rápido

@23a
Nós vamos testar o aplicativo amanhã = [We're going to/We will/We'll] test the app tomorrow | Tomorrow [we're going to/we will/we'll] test the app
Nós vamos testar o aplicativo amanhã e lançar na sexta = [We're going to/We will/We'll] test the app tomorrow and [launch it/release it/launch/release] on Friday
? Conte o plano à cliente: testar o aplicativo amanhã, lançar na sexta e mandar o link para ela no sábado. # Dizer que o teste é amanhã; Dizer que o lançamento é na sexta; Dizer que manda o link no sábado = We're going to test the app tomorrow, launch it on Friday, and send you the link on Saturday.
< Eu vou limpar a casa hoje e cozinhar amanhã = [I'm going to/I will/I'll] clean the house today and cook tomorrow
~? O seu time de vôlei mudou o dia do treino. Conte a quem faltou quando vocês vão treinar e o que cada um vai levar. # Dizer quando vão treinar; Dizer quem leva o quê = We're going to practice on Monday at seven this week. I'm going to bring the balls, and Téo is going to bring the water.
+ launch = lançar; tomorrow = amanhã; link = link; clean = limpar; cook = cozinhar; Friday = sexta-feira

@24a
Eu te ajudo com isso amanhã = [I'll/I will] help you with [that/this/it] tomorrow | Tomorrow [I'll/I will] help you with [that/this/it]
Eu te ajudo com isso amanhã e te mando as fotos hoje = [I'll/I will] help you with [that/this/it] tomorrow, and [I'll/I will] send you the [photos/pictures] today | [I'll/I will] help you with [that/this/it] tomorrow and send you the [photos/pictures] today
? Uma colega tem trabalho demais. Ofereça ajuda com uma tarefa e diga quando você termina. # Oferecer ajuda com uma tarefa; Dizer quando termina = Don't worry, I'll take care of the photos. I'll send them to you by four today.
< Eu levo a comida, e ele traz as bebidas = [I'll/I will] [bring/take] the food, and [he'll/he will] bring the drinks
~? Seu irmão vai se mudar no sábado e não tem carro. Ofereça ajuda e combine a hora. # Oferecer ajuda na mudança; Dizer a hora = I'll help you move on Saturday. I'll be at your place at nine with my car.
+ tomorrow = amanhã; take care of = cuidar de; drinks = bebidas; bring = trazer; move = mudar de casa; food = comida

@25a
Você poderia mudar o meu horário? = [Could/Can] you change my appointment? | [Could/Can] you change my appointment time?
Você poderia mudar o meu horário para sexta, por favor? = [Could/Can] you change my appointment to Friday, please? | [Could/Can] you please change my appointment to Friday?
? Escreva à barbearia: você precisa mudar o seu horário para sexta e quer um horário depois das cinco. # Pedir a mudança para sexta; Dizer que prefere depois das cinco = Hi! Could you please change my appointment to Friday? I'd like a time after five.
< Você poderia deixar o pacote com a minha vizinha? = [Could/Can] you leave the [package/parcel] with my neighbor?
~? Você esqueceu o carregador na casa de um amigo. Peça a ele que o traga amanhã e combine onde ou quando se encontram. # Pedir que traga o carregador amanhã; Dizer onde ou quando se encontram = I forgot my charger at your place. Could you bring it tomorrow? We can meet at noon.
+ appointment = horário marcado; package = pacote; neighbor = vizinho, vizinha; leave = deixar; charger = carregador; Friday = sexta-feira

@26a
Eu me atrasei porque perdi o ônibus = I was late because I missed the bus | I [got/arrived] [here /there /]late because I missed the bus
Eu me atrasei porque perdi o ônibus e deixei o telefone em casa = I was late because I missed the bus and [/I ]left my [phone/cell phone] [at home/home]
? Explique ao seu time de futebol por que você chegou tarde ao jogo e por que não avisou. # Dizer por que se atrasou; Dizer por que não avisou = Sorry I was late for the game. I missed the bus, and I couldn't call because I left my phone at home.
< Nós escolhemos esta ferramenta porque ela é rápida e gratuita = We chose this tool because it's [fast/quick] and free
~? Um amigo convidou você para jantar hoje, mas você não pode. Recuse e dê o motivo. # Dizer que não pode ir hoje; Dar o motivo = I can't come to dinner tonight because I have a test tomorrow. Can we go on Saturday?
+ late = atrasado, tarde; miss = perder (o ônibus); left = deixei; tool = ferramenta; free = gratuito; tonight = hoje à noite; chose = escolhemos; fast = rápido

@27a
O servidor parou, então reiniciamos tudo = The server [stopped/went down/crashed/stopped working], so we restarted everything
O servidor parou, então reiniciamos tudo e perdemos uma hora = The server [stopped/went down/crashed/stopped working], so we restarted everything and [/we ]lost [an/one] hour
? Avise os clientes: o servidor parou hoje cedo, vocês reiniciaram tudo, e alguns pedidos vão atrasar. # Dizer que o servidor parou; Dizer que foi reiniciado; Avisar que alguns pedidos vão atrasar = Our server stopped early today, so we restarted everything. Some orders will be late. We're sorry!
< Estava chovendo, então ficamos em casa e vimos um filme = It was raining, so we stayed [home/at home/in] and [/we ][watched/saw] a [movie/film]
~? O elevador do seu prédio quebrou. Conte à visita que vem hoje o que aconteceu e o que ela precisa fazer. # Dizer que o elevador quebrou; Dizer o que a visita precisa fazer = The elevator is broken, so you need to take the stairs. I live on the third floor.
+ server = servidor; restart = reiniciar; order = pedido; stay = ficar; raining = chovendo; elevator = elevador; stairs = escada; everything = tudo

@28a
Este celular é barato, mas a bateria é fraca = This [phone/cell phone] is cheap, but the battery is [weak/bad/poor/not good]
Este celular é barato, mas a bateria é fraca e a tela é pequena = This [phone/cell phone] is cheap, but the battery is [weak/bad/poor] and the screen is small
? Seu primo quer comprar um celular barato de bateria fraca. Diga uma vantagem, um problema e se vale a pena. # Dizer uma vantagem; Dizer um problema; Dizer se vale a pena = It's cheap, and the camera is good, but the battery is weak. I don't think it's worth it.
< O curso é curto, mas as aulas são muito boas = The course is short, but the [classes/lessons] are [very/really] good
~? Uma amiga perguntou como é o seu bairro. Conte uma coisa boa e uma ruim. # Dizer uma coisa boa; Dizer uma coisa ruim = My neighborhood is quiet and safe, but there's no supermarket, so I need a car for everything.
+ cheap = barato; weak = fraco; screen = tela; battery = bateria; worth it = que vale a pena; short = curto; neighborhood = bairro

@29a
O plano anual é mais barato que o mensal = The [annual/yearly] plan is cheaper than the monthly [plan/one]
O plano anual é mais barato que o mensal, mas tem menos espaço = The [annual/yearly] plan is cheaper than the monthly [plan/one], but it has less [space/storage]
? Uma amiga não sabe se assina o plano anual ou o mensal. Recomende um e compare o preço ou o espaço. # Recomendar um dos planos; Comparar preço ou espaço = I recommend the annual plan. It's cheaper than the monthly one, and you don't need more space.
< Este teclado é mais caro que o meu, mas é mais silencioso = This keyboard is more expensive than mine, but it's [quieter/more quiet/more silent]
~? Um amigo não sabe se compra um livro em papel ou digital. Compare os dois e diga qual você prefere. # Comparar os dois; Dizer qual prefere = Digital books are cheaper than paper books, and they're lighter. But I like paper more because my eyes don't get tired.
+ annual = anual; monthly = mensal; cheaper = mais barato; space = espaço; keyboard = teclado; expensive = caro; lighter = mais leve; mine = o meu

@31a
Há um problema com a página, e não há botão de voltar = There's a problem with the page, and there's no back button | There's a problem with the page, and there isn't a back button
? Escreva à Lia, que fez a página: há dois botões iguais e não há link para voltar. # Dizer que há dois botões iguais; Dizer que não há link para voltar = Hi, Lia. There are two buttons that look the same, and there's no link to go back.
? Escreva a mensagem completa à Lia: algo bom da página, os dois problemas (botões iguais e nenhum link para voltar) e um pedido. # Dizer algo bom da página; Contar os dois problemas; Fazer um pedido = Hi, Lia! The page is fast, and there's a nice photo at the top. But there are two buttons that look the same, and there's no link to go back. Can you change one of them?
< Há três salas no andar, mas há só um banheiro = There are three rooms on [the/this] floor, but there's only one bathroom
~? Um colega vai passar o dia no seu bairro. Conte o que há para fazer lá e o que não há. # Dizer o que há no bairro; Dizer o que não há = There's a big park near my house, and there are two good cafés. There isn't a movie theater, but there's a street market on Sundays.
+ button = botão; back = de volta; look the same = são iguais, parecem iguais; floor = andar; bathroom = banheiro; movie theater = cinema

@32a
Temos muitas cadeiras, mas não temos mesas suficientes = We have [many/a lot of/lots of] chairs, but we don't have enough tables
? Escreva ao Caio, que ajuda na festa da rua: há copos suficientes, mas falta gelo. Diga quanto gelo você precisa. # Dizer que há copos suficientes; Dizer que falta gelo; Dizer a quantidade de gelo = Caio, we have enough cups, but we don't have enough ice. We need about four bags.
? Escreva a mensagem completa ao Caio sobre a festa da rua: o que já há, o que falta, quanto comprar e até que horas. # Dizer o que já há; Dizer o que falta e quanto; Dizer até que horas = Hi, Caio! We have enough cups and chairs for the party, but we don't have much ice. Could you buy four bags? We need them before six, please.
< Não tenho muito tempo hoje, mas tenho dinheiro suficiente = I don't have much time today, but I have enough money
~? Você vai fazer sopa para oito pessoas. Diga a quem vai ao mercado o que você já tem e peça o que falta, com as quantidades. # Dizer o que já tem; Pedir o que falta; Dizer a quantidade = I have enough onions and carrots, but I don't have many potatoes. Can you buy two kilos? I also need a little salt.
+ enough = suficiente; cup = copo; ice = gelo; bag = saco; chair = cadeira; onion = cebola; carrot = cenoura; potato = batata

@33a
Os alunos novos têm que trazer um documento na sexta = [New/The new] students [have to/need to/must] bring [an ID/a document/their ID/ID] on Friday
? Avise a Rosa, aluna nova da escola de dança: ela tem que chegar 15 minutos antes e levar um documento. # Dizer que tem que chegar 15 minutos antes; Dizer que tem que levar um documento = Hi, Rosa. You have to arrive 15 minutes early, and you have to bring your ID.
? Escreva o aviso completo à Rosa, aluna nova da dança: chegar 15 minutos antes, levar documento, algo que ela não precisa levar e o que fazer se atrasar. # Dizer as duas exigências; Dizer o que não precisa levar; Dizer o que fazer se atrasar = Hi, Rosa! You have to arrive 15 minutes early and bring your ID. You don't have to bring special shoes because we have some here. If you're late, please call me.
< Ele tem que assinar o contrato antes de segunda = He [has to/needs to/must] sign the contract before Monday
~? Um amigo vai cuidar do seu cachorro por dois dias. Diga duas coisas que ele tem que fazer e uma que é opcional. # Dizer duas obrigações; Dizer uma coisa opcional = You have to feed him twice a day, and you have to close the gate. You don't have to give him a bath!
+ ID = documento de identidade; early = cedo, antes; sign = assinar; contract = contrato; feed = dar comida; gate = portão; Friday = sexta-feira; Monday = segunda-feira

@34a
Vocês não precisam usar crachá, mas não podem entrar com comida = You don't [have to/need to] [wear/use] a badge, but you [must not/can't/mustn't/cannot] [bring food in/bring food/enter with food/come in with food/bring in food]
? Escreva ao grupo que vai visitar a fábrica de chocolate: é proibido tocar nas máquinas, e o uniforme é opcional. # Dizer que é proibido tocar nas máquinas; Dizer que o uniforme é opcional = You must not touch the machines. You don't have to wear a uniform, but you can if you want.
? Escreva as regras completas da visita à fábrica de chocolate: máquinas proibidas e por quê, uniforme opcional e onde esperar o guia. # Dizer que é proibido tocar nas máquinas e o motivo; Dizer que o uniforme é opcional; Dizer onde esperar o guia = Welcome! You must not touch the machines because they're very hot. You don't have to wear a uniform, but please tie your hair back. Wait for your guide near the front door.
< Você não precisa pagar hoje, mas não pode perder este recibo = You don't [have to/need to] pay today, but you [must not/can't/mustn't/cannot] lose this receipt
~? Um primo vai usar o seu computador. Diga o que ele não pode apagar e o que ele não precisa fazer. # Dizer o que não pode apagar; Dizer o que não precisa fazer = You can use my computer, but you must not delete the folder on the screen. You don't have to turn it off when you finish.
+ badge = crachá; machine = máquina; touch = tocar; uniform = uniforme; receipt = recibo; lose = perder; folder = pasta; delete = apagar; wear = usar (roupa, crachá)

@35a
Você deveria fazer uma pausa a cada duas horas = You should take a break every two hours
? Dê um conselho ao Téo: ele programa dez horas por dia sem parar e está com dor nas costas. # Dar um conselho; Ligar o conselho à dor nas costas ou à falta de pausa = Téo, I think you should take a break every two hours. Your back hurts because you never stand up.
? Escreva a mensagem completa ao Téo, que programa dez horas por dia e está com dor nas costas: um conselho, o motivo e algo que ele não deveria fazer. # Dar um conselho; Dar o motivo; Dizer algo que ele não deveria fazer = Téo, I think you should take a break every two hours and walk a little. Your back hurts because you sit all day. You shouldn't work in bed. If the pain doesn't stop, you should see a doctor.
< Ela deveria falar com o chefe antes de decidir = She should [talk to/speak to/talk with/speak with] [her/the] boss before [deciding/she decides/making a decision/she makes a decision]
~? Uma amiga vai fazer a primeira entrevista de emprego e está nervosa. Dê dois conselhos e um motivo. # Dar dois conselhos; Dar pelo menos um motivo = You should practice your answers out loud because it helps you relax. You should also arrive early, so you have time to drink some water.
+ take a break = fazer uma pausa; back = costas; hurt = doer; pain = dor; boss = chefe; out loud = em voz alta; stand up = levantar

@36a
Se você clicar aqui, o arquivo vai abrir em outra janela = If you click here, the file [will/is going to] open in [another/a different/a new] window
? Explique à Olga: se ela apertar o botão verde, o aplicativo salva o texto; se apertar o vermelho, o texto some. # Dizer o que acontece com o botão verde; Dizer o que acontece com o vermelho = If you press the green button, the app will save your text. If you press the red one, the text will disappear.
? Escreva à Olga a explicação completa: o verde salva o texto, o vermelho apaga, e o que ela deve fazer se errar. # Dizer que o verde salva; Dizer que o vermelho apaga; Dizer o que fazer se errar = Hi, Olga! If you press the green button, the app will save your text. If you press the red one, the text will disappear. Don't worry: if you make a mistake, call me and I'll get it back.
< Se o trem atrasar, vou pegar um táxi = If the train is late, [I'll/I will/I'm going to] [take/get/grab/catch] a [taxi/cab]
~? Você está vendendo a sua bicicleta. Diga à compradora o que acontece se ela pagar hoje e o que acontece se esperar. # Dizer o que acontece se pagar hoje; Dizer o que acontece se esperar = If you pay today, I'll give you the helmet for free. If you wait until next week, I'll probably sell it to someone else.
+ window = janela; press = apertar; button = botão; disappear = sumir; mistake = erro; late = atrasado; helmet = capacete

@37a
A reunião começa às nove, a menos que o cliente se atrase = The meeting [starts/begins/will start/will begin] at nine unless the [client/customer] is late
? Avise o Rui: vocês se encontram no café às três, a não ser que ele precise trabalhar. # Dizer o lugar e a hora; Dizer a exceção = Rui, let's meet at the café at three, unless you have to work.
? Escreva ao Rui a mensagem completa: café às três, a única exceção (ele precisar trabalhar), o que você leva e o que ele não precisa levar. # Dizer o lugar e a hora; Dizer a exceção; Dizer o que leva e o que ele não precisa levar = Rui, let's meet at the café at three, unless you have to work. I'll bring the game, so you don't need to bring anything. If I don't hear from you, I'll be there.
< O plano continua, a menos que você cancele hoje = The plan [continues/will continue] unless you cancel [/it ]today
~? Você vai emprestar a sua câmera a uma colega. Diga quando ela precisa devolver e qual é a única exceção. # Dizer quando devolver; Dizer a exceção = You can use my camera this week. I need it back on Friday, unless it rains. In that case, you can keep it until Monday.
+ unless = a menos que; meeting = reunião; client = cliente; late = atrasado; cancel = cancelar; need it back = preciso dela de volta

@38a
Desligue o roteador antes de trocar o cabo = Turn off the router before [you change/changing/you replace/replacing] the cable | Turn the router off before [you change/changing/you replace/replacing] the cable
? Explique a ordem ao Davi: desligar o roteador, trocar o cabo e só depois ligar de novo. # Dizer para desligar antes de trocar o cabo; Dizer para ligar depois da troca = Davi, turn off the router before you change the cable. After that, turn it on again.
? Escreva ao Davi a instrução completa para trocar o cabo do roteador: a ordem, o que conferir no fim e o que fazer se não funcionar. # Dizer a ordem dos passos; Dizer o que conferir; Dizer o que fazer se não funcionar = Davi, turn off the router before you change the cable. After you change it, turn it on and wait two minutes. The light should be green. If it isn't, send me a photo.
< Eu tomo banho depois de caminhar com o cachorro = I [take/have] a [shower/bath] after [I walk/walking] [the/my] dog
~? Ensine alguém a lavar uma blusa de lã em três passos, sem trocar a ordem. # Dar pelo menos três passos; Deixar clara a ordem = Read the label before you wash the sweater. Use cold water and a little soap. After you wash it, don't hang it: put it on a towel.
+ turn off = desligar; turn it on = ligá-lo; router = roteador; cable = cabo; shower = banho; label = etiqueta; sweater = blusa de lã; hang = pendurar; towel = toalha

@39a
Eu prefiro este monitor porque ele é maior que o antigo = I prefer this monitor because it's [bigger/larger] than the old one | I like this monitor [more/better] because it's [bigger/larger] than the old one
? O Enzo não sabe qual mochila comprar: a azul é mais leve, e a preta é mais barata. Diga qual você escolheria e por quê. # Escolher uma das mochilas; Comparar as duas no motivo = I prefer the blue backpack because it's lighter than the black one. You're going to carry it every day.
? Escreva ao Enzo o conselho completo sobre as mochilas (a azul é mais leve, a preta é mais barata): a sua escolha, o motivo e o que a outra tem de melhor. # Escolher uma das mochilas; Dar o motivo; Dizer a vantagem da outra = Enzo, I prefer the blue backpack because it's lighter than the black one, and you're going to carry it every day. The black one is cheaper, but I think you won't use it much.
< A nova versão é mais rápida que a antiga, mas usa mais memória = The new version is faster than the old [one/version], but it uses more memory
~? Compare estudar de manhã e estudar à noite, e diga qual é melhor para você e por quê. # Comparar os dois horários; Dizer qual é melhor e por quê = For me, the morning is better than the evening because I'm less tired. At night it's quieter, but I fall asleep on my books.
+ backpack = mochila; lighter = mais leve; carry = carregar; cheaper = mais barato; tired = cansado; quieter = mais silencioso; fall asleep = pegar no sono; faster = mais rápido

@40a
Eu trabalho aqui há três anos e moro perto desde março = [I've worked/I've been working] here for three years, and [I've lived/I've been living] [nearby/near here/close by/close/near] since March | [I've worked/I've been working] here for three years and [lived/have lived] [nearby/near here/close by] since March
? Apresente-se a um grupo de estudo novo: há quanto tempo você estuda inglês e desde quando programa. # Dizer há quanto tempo estuda inglês; Dizer desde quando programa = Hi! I've studied English for two months, and I've written code since 2020.
? Escreva a sua apresentação completa ao grupo de estudo: há quanto tempo estuda inglês, desde quando programa, o que quer aprender e uma pergunta. # Dizer há quanto tempo estuda e desde quando programa; Dizer o que quer aprender; Fazer uma pergunta = Hi, everyone! I've studied English for two months, and I've written code since 2020. I want to write better messages because I work with people from other countries. How long have you studied together?
< Este site está fora do ar desde ontem à noite = This [site/website] has been [down/offline] since last night
~? Fale de um lugar a que você vai há muito tempo: desde quando vai lá e por que ainda gosta. # Dizer desde quando ou há quanto tempo vai lá; Dizer por que ainda gosta = I've gone to the same barber since I was ten. He has worked there for thirty years, and he still remembers my school stories.
+ since = desde; code = código; together = juntos; down = fora do ar; last night = ontem à noite; barber = barbeiro; March = março

@41a
Eu nunca fui ao Chile, mas visitei o Peru em 2022 = I've never [been to/visited/gone to] Chile, but I [visited/went to] Peru in 2022 | I've never [been to/visited] Chile, but in 2022 I [visited/went to] Peru
? A Vera está planejando acampar. Conte a ela que você já acampou duas vezes e quando foi a última. # Dizer que já acampou duas vezes; Dizer quando foi a última = I've camped twice, Vera. The last time was in July, and it was very cold.
? Escreva a mensagem completa à Vera, que vai acampar: a sua experiência, algo que aconteceu na última vez e um conselho. # Contar a experiência; Contar algo da última vez; Dar um conselho = I've camped twice, Vera. The last time was in July, and we forgot the matches, so we ate cold beans. I've never been so cold! Take a good jacket and check your bag twice.
< Eu nunca trabalhei à noite, mas estudei à noite no ano passado = I've never worked at night, but I studied at night last year | I've never worked nights, but I studied at night last year
~? Um site de empregos pergunta se você já resolveu um problema difícil. Diga que sim e conte quando e como. # Dizer que já resolveu; Dizer quando; Dizer como = Yes, I have. Last year our store lost all its orders for one day. I found the copy on an old computer, and we called every customer.
+ never = nunca; camp = acampar; twice = duas vezes; matches = fósforos; beans = feijão; last year = ano passado; customer = cliente

@42a
Eu já corrigi o menu, mas ainda não testei a busca = [I've already/I already] fixed the menu, but I [haven't tested/didn't test] the search yet | I've already fixed the menu, but I still haven't tested the search | I've fixed the menu already, but I haven't tested the search yet
? A Nádia espera a tradução. Diga a ela que a primeira parte já está pronta e que a segunda ainda não. # Dizer que a primeira parte está pronta; Dizer que a segunda ainda não está = I've already finished the first part, Nádia, but I haven't started the second one yet.
? Escreva a resposta completa à Nádia, que espera a tradução: o que já está pronto, o que falta, por quê e quando você entrega. # Dizer o que está pronto e o que falta; Dizer por quê; Dizer quando entrega = Hi, Nádia. I've already finished the first part, but I haven't started the second one yet. I'm still waiting for the photos from the museum. If they arrive today, I'll finish tomorrow.
< Ela já pagou a conta, mas o recibo ainda não chegou = [She's already/She already] paid the bill, but the receipt [hasn't arrived yet/still hasn't arrived/hasn't come yet/didn't arrive yet]
~? Você e um amigo viajam amanhã. Conte a ele o que já está pronto e o que ainda falta. # Dizer o que já está pronto; Dizer o que ainda falta = I've already packed the bags and printed the tickets. I haven't bought any snacks yet, and I still need to find my passport!
+ already = já; yet = ainda (em negativas); still = ainda; fix = corrigir; search = busca; bill = conta; receipt = recibo; pack = arrumar (a mala)

@43a
Embora o aplicativo seja bonito, ele é difícil de usar = [Although/Though/Even though] the app is [beautiful/pretty/nice], it's [hard/difficult] to use | The app is [hard/difficult] to use, [although/though/even though] it's [beautiful/pretty/nice]
? Dê a sua opinião sobre um jogo bonito, mas curto, que você terminou em três horas. # Dizer que o jogo é bonito; Dizer que é curto ou que terminou em três horas = Although the game is beautiful, it's very short. I finished it in three hours.
? Escreva a opinião completa sobre esse jogo bonito e curto, que você terminou em três horas: o lado bom, o problema e se você recomenda. # Dizer um lado bom; Dizer que é curto; Dizer se recomenda = Although the game is beautiful, it's very short. I finished it in three hours. However, the story is great, and the music is even better. Wait for a sale, and then buy it.
< Embora o hotel fosse antigo, o quarto era confortável = [Although/Though/Even though] the hotel was old, the room was comfortable | The room was comfortable, [although/though/even though] the hotel was old
~? Um colega acha que ouvir música atrapalha o trabalho. Reconheça a ideia dele e diga o que acontece com você. # Reconhecer a ideia do colega; Dizer o que acontece com você = It's true that music can be a problem when I read. However, it helps me when I'm fixing small things, although I never play songs with words.
+ although = embora; however = porém; short = curto; sale = promoção; comfortable = confortável; hard = difícil; beautiful = bonito

@44a
A luminária que eu comprei ontem não funciona = The [lamp/light] [that /which /]I bought yesterday [doesn't work/isn't working]
? Escreva à loja: a luminária que você comprou ontem não acende, e você quer falar com a pessoa que a vendeu. # Dizer que a luminária comprada ontem não acende; Pedir para falar com quem vendeu = Hi. The lamp that I bought yesterday doesn't turn on. Can I talk to the person who sold it to me?
? Escreva a mensagem completa à loja: a luminária comprada ontem que não acende, como era a pessoa que vendeu e o que você quer no lugar. # Dizer o problema da luminária; Descrever quem vendeu; Dizer o que quer no lugar = Hi. The lamp that I bought yesterday doesn't turn on. The man who helped me had a red shirt, but I don't know his name. I'd like a new lamp or one that has the same price.
< A mulher que mora aqui tem um gato que abre portas = The woman [who/that] lives here has a cat [that/which] [opens/can open] doors
~? Fale de um aplicativo que você usa muito e da pessoa que mostrou esse aplicativo a você. # Dizer o que o aplicativo faz; Dizer algo da pessoa que mostrou = There's an app that turns my notes into lists. The friend who showed it to me uses it for everything, even for the plants that he forgets to water.
+ lamp = luminária; turn on = ligar, acender; sold = vendeu; shirt = camisa; same = mesmo; price = preço; turns = transforma
`
