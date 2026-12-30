// Escada de Frases, dias 2 a 18 (docs/ESCADA.md). `@dia+letra` abre a escada; três degraus `português = inglês`;
// `~` é a frase da semana seguinte, com uma parte trocada; `+` são as palavras que o app ainda não ensinou, mostradas quando aparecem.
// Em inglês, [a/b] são alternativas (a primeira é o modelo), [x/] é uma palavra opcional e ` | ` separa frases inteiras.
export default `
@2a
Ela é minha amiga = She is my friend
Ela é minha amiga do trabalho = She is my friend from work
Ela é minha amiga do trabalho, não minha irmã = She is my friend from work, not my sister
~ Ele é meu amigo da escola, não meu irmão = He is my friend from school, not my brother
+ my = meu, minha; work = trabalho; not = não; friend = amigo, amiga; from = de; sister = irmã; school = escola; brother = irmão

@2b
Nós estamos em casa = We are [at home/home]
Nós estamos em casa hoje = We are [at home/home] today
Nós estamos em casa hoje, mas eles estão no trabalho = We are [at home/home] today, but they are at work
~ Eu estou no trabalho hoje, mas ela está em casa = I am at work today, but she is [at home/home]
+ at home = em casa; today = hoje; but = mas; at work = no trabalho

@3a
Preciso de uma caneta = I need a pen
Preciso de uma caneta e dois cadernos = I need a pen and two notebooks
Preciso de uma caneta e dois cadernos para a aula = I need a pen and two notebooks for [/the /my ]class
~ Preciso de um lápis e três livros para a aula = I need a pencil and three books for [/the /my ]class
+ two = dois; for = para; three = três; pen = caneta; notebooks = cadernos; class = aula; pencil = lápis; books = livros

@3b
Quero uma maçã = I want an apple
Quero uma maçã e dois ovos = I want an apple and two eggs
Quero uma maçã e dois ovos para o café da manhã = I want an apple and two eggs for breakfast
~ Quero um ovo e duas maçãs para o almoço = I want [an/one] egg and two apples for lunch
+ two = dois, duas; apple = maçã; eggs = ovos; breakfast = café da manhã; egg = ovo; apples = maçãs; lunch = almoço

@4a
Seu celular está aqui = Your [phone/cell phone/cellphone] is here
Seu celular está aqui com a minha bolsa = Your [phone/cell phone/cellphone] is here with my [bag/purse]
Seu celular está aqui com a minha bolsa e as suas chaves = Your [phone/cell phone/cellphone] is here with my [bag/purse] and your keys
~ Meu celular está aqui com a sua bolsa e as minhas chaves = My [phone/cell phone/cellphone] is here with your [bag/purse] and my keys
+ with = com; phone = celular; here = aqui; bag = bolsa; keys = chaves

@4b
Este é o meu primeiro trabalho = This is my first job
Este é o meu primeiro trabalho com a sua equipe = This is my first job with your team
Este é o meu primeiro trabalho com a sua equipe este ano = This is my first job with your team this year
~ Este é o seu último trabalho com a minha equipe este ano = This is your last job with my team this year
+ this = este; job = trabalho; with = com; team = equipe

@5a
A loja está fechada = The [store/shop] is closed
A loja está fechada, mas o café está aberto = The [store/shop] is closed, but the [café/cafe/coffee shop] is open
A loja está fechada, mas o café está aberto hoje = The [store/shop] is closed, but the [café/cafe/coffee shop] is open today
~ O café está fechado, mas a loja está aberta hoje = The [café/cafe/coffee shop] is closed, but the [store/shop] is open today
+ store = loja; closed = fechado, fechada; but = mas; open = aberto, aberta

@5b
O aplicativo está muito lento = The app is [very/really] slow
O aplicativo está muito lento hoje = The app is [very/really] slow today
O aplicativo está muito lento hoje, mas o site está bem = The app is [very/really] slow today, but the [website/site] is [fine/OK/okay]
~ O site está muito lento hoje, mas o aplicativo está bem = The [website/site] is [very/really] slow today, but the app is [fine/OK/okay]
+ app = aplicativo; slow = lento; today = hoje; but = mas; website = site; fine = bem

@6a
Ele está em casa = He is [at home/home]
Ele está em casa, no quarto = He is [at home/home], in [the/his] [bedroom/room]
Ele está em casa, no quarto, com o cachorro = He is [at home/home], in [the/his] [bedroom/room], with [the/his] dog
~ Ela está no trabalho, no escritório, com o chefe = She is at work, [in/at] [the/her] office, with [the/her] [boss/manager]
+ bedroom = quarto; dog = cachorro; office = escritório; boss = chefe

@6b
A chave está na mesa = The key is on the table
A chave está na mesa da cozinha = The key is on the table in the kitchen | The key is on the kitchen table
A chave está na mesa da cozinha, perto da porta = The key is on the table in the kitchen, [near/by/close to] the door | The key is on the kitchen table, [near/by/close to] the door
~ O celular está na mesa do escritório, perto da janela = The [phone/cell phone/cellphone] is on the [desk/table] in the office, [near/by/close to] the window | The [phone/cell phone/cellphone] is on the office [desk/table], [near/by/close to] the window
+ key = chave; table = mesa; kitchen = cozinha; near = perto de; door = porta; phone = celular; desk = mesa de trabalho; office = escritório; window = janela

@8a
Eu trabalho de manhã = I work in the [morning/mornings]
Eu trabalho de manhã e estudo inglês = I work in the [morning/mornings] and [/I ]study English
Eu trabalho de manhã e estudo inglês à noite = I work in the [morning/mornings] and [/I ]study English [at night/in the evening/in the evenings]
~ Eu estudo inglês de manhã e trabalho à noite = I study English in the [morning/mornings] and [/I ]work [at night/in the evening/in the evenings]
+ in the morning = de manhã; study = estudar; English = inglês; at night = à noite

@8b
Eu gosto de café = I like coffee
Eu gosto de café sem açúcar = I like coffee [without/with no] sugar
Eu gosto de café sem açúcar depois do almoço = I like coffee [without/with no] sugar after lunch
~ Eu gosto de chá com açúcar antes do jantar = I like tea with sugar before dinner
+ coffee = café; without = sem; sugar = açúcar; after = depois de; lunch = almoço; tea = chá; before = antes de; dinner = jantar

@9a
Ela mora aqui = She lives here
Ela mora aqui e trabalha em casa = She lives here and [/she ]works [at home/from home]
Ela mora aqui e trabalha em casa com o marido = She lives here and [/she ]works [at home/from home] with her husband
~ Ele mora aqui e trabalha em casa com a esposa = He lives here and [/he ]works [at home/from home] with his wife
+ husband = marido; wife = esposa

@9b
Ele escreve código = He writes code
Ele escreve código, e eu testo o aplicativo = He writes code, and I test the app
Ele escreve código, e eu testo o aplicativo toda semana = He writes code, and I test the app [every/each] week
~ Eu escrevo código, e ela testa o aplicativo toda semana = I write code, and she tests the app [every/each] week
+ week = semana; code = código; test = testar; app = aplicativo; every = todo, toda

@10a
Eu não bebo leite = I don't drink milk
Eu não bebo leite, mas gosto de queijo = I don't drink milk, but I like cheese
Eu não bebo leite, mas gosto de queijo no café da manhã = I don't drink milk, but I like cheese [for/at] breakfast
~ Ela não bebe suco, mas gosta de fruta no café da manhã = She doesn't drink juice, but she likes fruit [for/at] breakfast
+ drink = beber; milk = leite; but = mas; cheese = queijo; breakfast = café da manhã; juice = suco; fruit = fruta

@10b
O aplicativo não funciona = The app [doesn't work/isn't working]
O aplicativo não funciona no meu celular novo = The app [doesn't work/isn't working] on my new [phone/cell phone/cellphone]
O aplicativo não funciona no meu celular novo hoje = The app [doesn't work/isn't working] on my new [phone/cell phone/cellphone] today
~ O site não funciona no meu computador antigo hoje = The [website/site] [doesn't work/isn't working] on my old computer today
+ app = aplicativo; phone = celular; website = site; computer = computador

@11a
Você tem tempo? = Do you have [/any /some ]time?
Você tem tempo para me ajudar? = Do you have [/any /some /the ]time to help me?
Você tem tempo para me ajudar com isto hoje? = Do you have [/any /some /the ]time to help me with this today? | Do you have [/any /some /the ]time today to help me with this?
~ Ela tem tempo para nos ajudar com isto hoje? = Does she have [/any /some /the ]time to help us with this today? | Does she have [/any /some /the ]time today to help us with this?

@11b
Ele fala inglês? = Does he speak English?
Ele fala inglês no trabalho? = Does he speak English at work?
Ele fala inglês no trabalho todos os dias? = Does he speak English at work every day?
~ Você fala inglês em casa todos os dias? = Do you speak English at home every day?
+ speak = falar

@12a
Onde você mora? = Where do you live?
Onde você mora e trabalha? = Where do you live and work?
Onde você mora e trabalha agora? = Where do you live and work now? | Where are you living and working now?
~ Onde ela mora e estuda agora? = Where does she live and study now? | Where is she living and studying now?

@12b
Quem é ela? = Who is she?
Quem é ela e o que ela quer? = Who is she and what does she want?
Quem é ela e o que ela quer saber? = Who is she and what does she want to know?
~ Quem é ele e o que ele quer fazer? = Who is he and what does he want to do?

@13a
O ônibus sai às sete = The bus [leaves/departs] at seven
O ônibus sai às sete e chega às nove = The bus [leaves/departs] at seven and [arrives/gets there] at nine
O ônibus sai às sete e chega às nove às sextas = The bus [leaves/departs] at seven and [arrives/gets there] at nine [on Fridays/every Friday] | [On Fridays/Every Friday], the bus [leaves/departs] at seven and [arrives/gets there] at nine
~ O trem sai às oito e chega às dez às segundas = The train [leaves/departs] at eight and [arrives/gets there] at ten [on Mondays/every Monday] | [On Mondays/Every Monday], the train [leaves/departs] at eight and [arrives/gets there] at ten
+ seven = sete; nine = nove; eight = oito; ten = dez; bus = ônibus; arrive = chegar; on Fridays = às sextas; train = trem; on Mondays = às segundas

@13b
A reunião é na terça = The meeting is on Tuesday
A reunião é na terça às três = The meeting is on Tuesday at three | The meeting is at three on Tuesday
A reunião é na terça às três, não na quarta = The meeting is on Tuesday at three, not [/on ]Wednesday | The meeting is at three on Tuesday, not [/on ]Wednesday
~ A aula é na quinta às seis, não na sexta = The class is on Thursday at six, not [/on ]Friday | The class is at six on Thursday, not [/on ]Friday
+ three = três; six = seis; meeting = reunião; Tuesday = terça; Wednesday = quarta; class = aula; Thursday = quinta; Friday = sexta

@15a
Abra o aplicativo = Open the app
Abra o aplicativo e escolha um idioma = Open the app and [choose/pick/select] a language
Abra o aplicativo e escolha um idioma antes de começar = Open the app and [choose/pick/select] a language before [you start/starting/you begin/beginning]
~ Feche o aplicativo e escolha outro idioma antes de começar = Close the app and [choose/pick/select] another language before [you start/starting/you begin/beginning]
+ app = aplicativo; choose = escolher; language = idioma

@15b
Não envie a mensagem = Don't send the message
Não envie a mensagem agora = Don't send the message [now/right now]
Não envie a mensagem agora, espere a minha resposta = Don't send the message [now/right now]. Wait for my [answer/reply/response]
~ Não abra o arquivo agora, espere a minha mensagem = Don't open the file [now/right now]. Wait for my message
+ send = enviar; message = mensagem; wait for = esperar; answer = resposta; file = arquivo

@16a
Eu terminei o trabalho = I finished [the/my] [work/job] | I finished work
Eu terminei o trabalho ontem = I finished [the/my] [work/job] yesterday | I finished work yesterday
Eu terminei o trabalho ontem e ajudei a equipe = I finished [the/my] [work/job] yesterday and [/I ]helped [the/my] team
~ Ela terminou o relatório ontem e ajudou os amigos = She finished [the/her] report yesterday and [/she ]helped [her/the] friends
+ finish = terminar; report = relatório; yesterday = ontem; team = equipe

@16b
Ontem nós conversamos com o cliente = Yesterday we [talked/spoke] [to/with] the [client/customer] | We [talked/spoke] [to/with] the [client/customer] yesterday
Ontem nós conversamos com o cliente e mudamos o plano = Yesterday we [talked/spoke] [to/with] the [client/customer] and [/we ]changed the plan | We [talked/spoke] [to/with] the [client/customer] and [/we ]changed the plan yesterday
Ontem nós conversamos com o cliente e mudamos o plano depois do almoço = Yesterday we [talked/spoke] [to/with] the [client/customer] and [/we ]changed the plan after lunch
~ Ontem eu conversei com o chefe e mudei o plano depois do almoço = Yesterday I [talked/spoke] [to/with] [the/my] [boss/manager] and [/I ]changed the plan after lunch
+ yesterday = ontem; client = cliente; after = depois de; lunch = almoço; boss = chefe

@17a
Eu fui ao mercado = I went to the [market/supermarket/grocery store]
Eu fui ao mercado e vi o seu irmão = I went to the [market/supermarket/grocery store] and [/I ]saw your brother
Eu fui ao mercado e vi o seu irmão lá = I went to the [market/supermarket/grocery store] and [/I ]saw your brother there
~ Ela foi ao banco e viu a minha irmã lá = She went to the bank and [/she ]saw my sister there
+ market = mercado; brother = irmão; bank = banco; sister = irmã

@17b
Nós tivemos uma reunião longa = We had a long meeting
Nós tivemos uma reunião longa e fomos para casa = We had a long meeting and [/we ]went home
Nós tivemos uma reunião longa e fomos para casa tarde = We had a long meeting and [/we ]went home late
~ Eles tiveram um dia longo e foram para casa cedo = They had a long day and [/they ]went home early
+ meeting = reunião

@18a
O pacote não chegou = The [package/parcel] [didn't arrive/didn't come/hasn't arrived/hasn't come]
O pacote não chegou ontem = The [package/parcel] [didn't arrive/didn't come] yesterday
O pacote não chegou ontem, e eu não recebi um e-mail = The [package/parcel] [didn't arrive/didn't come] yesterday, and I didn't [get/receive] [an/any] [email/e-mail]
~ O dinheiro não chegou hoje, e ela não recebeu uma mensagem = The money [didn't arrive/didn't come] today, and she didn't [get/receive] [a/any] message
+ package = pacote; arrive = chegar; yesterday = ontem; get = receber; email = e-mail; message = mensagem

@18b
Eu não vi a sua mensagem = I didn't see your message
Eu não vi a sua mensagem ontem = I didn't see your message yesterday | Yesterday I didn't see your message
Eu não vi a sua mensagem ontem porque trabalhei até tarde = I didn't see your message yesterday because I worked [late/until late] | Yesterday I didn't see your message because I worked [late/until late]
~ Ela não leu o meu e-mail ontem porque dormiu cedo = She didn't read my [email/e-mail] yesterday because she [went to bed/went to sleep/fell asleep] early
+ message = mensagem; yesterday = ontem; went to bed = foi dormir
`
