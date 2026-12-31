export default `
#1
R Hi! I'm {n}. I'm {j}. I'm from {c}.
n: Lia | Hugo | Cris | Davi
j: a cook=cozinha | an engineer=trabalha com engenharia | a driver=dirige | an artist=faz arte | a student=estuda
c: Salvador | Lisbon=Lisboa | Chile | Goiânia
? j: O que {n} faz?
? c: De onde é {n}?
R My name is {n} and I'm {a}. I'm {p} with {w}.
n: Rosa | Caio | Noemi
a: hungry=com fome | tired=cansado(a) | happy=feliz | sick=doente
p: at home=em casa | at the beach=na praia | on a bus=em um ônibus
w: my dog=o cachorro | two friends=dois amigos | my grandmother=a avó
? a: Como {n} está?
? p: Onde {n} está?
? w: Quem está com {n}?
W My name is {n} and I'm {j}. == Meu nome é {n} e eu sou {j}.
n: Alex | Noa | Rita | Caio
j: a dentist=dentista | a pilot=piloto | an artist=artista | a driver=motorista | a journalist=jornalista
gap I'm / I / I is
W I'm {p} and I'm {a}. == Estou {p} e estou {a}.
p+a: at home+calm=em casa+calmo(a) | at work+tired=no trabalho+cansado(a) | at the park+happy=no parque+feliz | at school+hungry=na escola+com fome | at the hospital+worried=no hospital+preocupado(a)
gap at / to / the
R This is my friend {n}. {he} is {b}, and I'm {a}. We are {p}.
a+b: a cook+a driver=cozinha+dirige | a driver+an artist=dirige+faz arte | an artist+a cook=faz arte+cozinha
n: Rosa | Caio | Lara | Hugo
p: at the station=na estação | in the park=no parque | on a bus=em um ônibus
? a: O que faz quem escreve?
? b: O que {n} faz?
R Hello! I'm in {a} today. My sister is in {b}. {n} is with me.
a+b: Recife+Lima=Recife+Lima | Lima+Natal=Lima+Natal | Natal+Recife=Natal+Recife
n: Noemi | Davi | Bia | Leo
? a: Em que cidade está quem escreve?
? b: Em que cidade está a irmã de quem escreve?
#2
R {n} is my {r}. {he} is {j}. We are {t}.
n: Helena | Joana | Yara
r: cousin=prima | aunt=tia | boss=chefe | teacher=professora
j: very kind=muito gentil | very tall=muito alta | very funny=muito engraçada
t: at the beach=na praia | in the kitchen=na cozinha | on a train=em um trem
? r: Quem é {n}, em relação a quem escreve?
? j: Como é {n}?
? t: Onde as duas pessoas estão?
R {n} and {m} are {r}. They are {j}. They live in {c}.
n+m+r: Marcos+Ivo+brothers=Marcos+Ivo+irmãos | Tales+Alma+neighbors=Tales+Alma+vizinhos | Bento+Leo+friends=Bento+Leo+amigos | Dora+Raul+cousins=Dora+Raul+primos
j: doctors=médicos | farmers=agricultores | singers=cantores | cooks=cozinheiros
c: Belém | Curitiba | Lima
? r: Qual é a relação entre {n} e {m}?
? j: Qual é a profissão das duas pessoas?
? c: Onde essas pessoas moram?
W This is {w}. She is {j}. == Esta é {w}. Ela é {j}.
w: Tina=a Tina | Clara=a Clara | Olga=a Olga | Bia=a Bia
j: my sister=minha irmã | a doctor=médica | my neighbor=minha vizinha | a teacher=professora | my boss=minha chefe
gap She / He / Her
W {a} are {j}. They are {p}. == {a} são {j}. Eles estão {p}.
a: Ravi and Leo=Ravi e Leo | Caio and Rui=Caio e Rui | Paulo and Ana=Paulo e Ana
j: friends=amigos | musicians=músicos | cousins=primos
p: at home=em casa | at the beach=na praia | in Lima=em Lima | at school=na escola
gap They / He / Them
R {n} and {m} are my friends. He is {a}, and she is {b}. They live near me.
a+b: kind+strong=gentil+forte | strong+smart=forte+inteligente | smart+kind=inteligente+gentil
n+m: Helena+Davi=Helena+Davi | Yara+Hugo=Yara+Hugo | Laura+Caio=Laura+Caio
? a: Que qualidade {m} tem?
? b: Que qualidade {n} tem?
R {n} is not with my {r} today. They are {a}, and {he} is {b}.
a+b: at home+at work=em casa+no trabalho | at work+at school=no trabalho+na escola | at school+at home=na escola+em casa
r: parents=os pais | brothers=os irmãos | friends=os amigos
n: Joana | Marcos | Clara | Leo
? a: Onde estão {r} de quem escreve?
? b: Onde {n} está?
#3
R {n} has {a} and {b}. {he} needs {k} for the {f}.
n: Selma | Otto | Lívia
a: a map=um mapa | a mirror=um espelho | an alarm clock=um despertador | a radio=um rádio
b: an umbrella=um guarda-chuva | a lamp=uma luminária | an old camera=uma câmera velha
k+f: two bags+trip=duas malas+viagem | four chairs+party=quatro cadeiras+festa | six pens+class=seis canetas+aula | nine eggs+cake=nove ovos+bolo
? k: Do que {n} precisa?
? a: Qual destas coisas {n} tem?
R There is {a} on the {t}. {k} are on the floor.
a: an apple=uma maçã | a hat=um chapéu | an open book=um livro aberto | a phone=um celular
t: bed=cama | table=mesa | chair=cadeira
k: Two shoes=dois sapatos | Three boxes=três caixas | Five coins=cinco moedas
? k: O que está no chão?
? t: Em que móvel está o primeiro objeto?
? a: O que está em cima do móvel?
W I have an {a} and {b}. == Tenho {a} e {b}.
a: old bike=uma bicicleta velha | orange chair=uma cadeira laranja | empty box=uma caixa vazia | umbrella=um guarda-chuva
b: two cats=dois gatos | three hats=três chapéus | five coins=cinco moedas | four plants=quatro plantas
gap an / a / two
W We need {a} and {b} for the {e}. == Precisamos de {a} e {b} para a {e}.
e+a+b: party+a table+six cups=festa+uma mesa+seis copos | trip+a camera+two backpacks=viagem+uma câmera+duas mochilas | class+a map+ten pens=aula+um mapa+dez canetas | race+a clock+eight bikes=corrida+um relógio+oito bicicletas | show+a guitar+two chairs=apresentação+um violão+duas cadeiras
gap a / an / two
R On the table, I see {a} and {b}. {n} is in the kitchen.
a+b: a cup+plates=copo+pratos | a plate+forks=prato+garfos | a fork+cups=garfo+copos
n: Rita | Caio | Lara | Davi
? a: Que objeto aparece uma vez só na mesa?
? b: Que objeto aparece mais de uma vez na mesa?
R {n} has {a}, {b} and some water in {his} bag.
a+b: an apple+eggs=maçã+ovos | an egg+oranges=ovo+laranjas | an orange+apples=laranja+maçãs
n: Alba | Hugo | Joana | Raul
? a: De que alimento {n} leva só uma unidade?
? b: De que alimento {n} leva mais de uma unidade?
#4
R Hi, {n}. Sorry! Your {o} is with me. It is {p}. Is my {k} {q}?
n: Dora | Lucas | Sam
o+p: bag+in the car=bolsa+no carro | jacket+on the chair=jaqueta+na cadeira | bottle+in the kitchen=garrafa+na cozinha | key+near the door=chave+perto da porta
k+q: phone+in your bag=celular+na bolsa de {n} | book+on your desk=livro+na mesa de {n} | camera+at your house=câmera+na casa de {n}
? p: Onde está o objeto de {n}?
? q: Onde pode estar o objeto de quem escreve?
R Is this your {o}? It is {c}. My {o} is {d}.
o: umbrella=guarda-chuva | notebook=caderno | wallet=carteira | hat=chapéu
c+d: black+blue=preto+azul | green+white=verde+branco | red+gray=vermelho+cinza | small+big=pequeno+grande
? c: Como é o objeto sobre o qual a pessoa pergunta?
? d: Como é o objeto de quem escreve?
? o: Sobre que objeto a pessoa pergunta?
W Is this your {o}? It is {p}. == Esta é a sua {o}? Ela está {p}.
o: pen=caneta | cup=xícara | bag=bolsa | key=chave | shirt=camisa
p: on my desk=na minha mesa | in my car=no meu carro | in my room=no meu quarto | near my chair=perto da minha cadeira
gap your / you / yours
W My {o} is {c}, but your {o} is {k}. == Minha {o} é {c}, mas a sua {o} é {k}.
o+c+k: bike+new+old=bicicleta+nova+velha | house+small+big=casa+pequena+grande | chair+white+green=cadeira+branca+verde | shirt+blue+yellow=camisa+azul+amarela | bag+heavy+light=mala+pesada+leve
gap My / I / Mine
#5
R This is the {a}. It is {x} because the {b} are {y}.
a: kitchen=cozinha | garage=garagem | classroom=sala de aula | library=biblioteca
x+b+y: cold+windows+open=fria+janelas+abertas | dark+lamps+broken=escura+luminárias+quebradas | hot+windows+small=quente+janelas+pequenas | empty+chairs+outside=vazia+cadeiras+lá fora
? x: Como está a {a}?
? y: Como estão as {b}?
R {n} is {a} today. The {k} is {c}, and {his} {f} are {g}.
n: Edgar | Zélia | Nuno
a+k+c+f+g: happy+hotel+clean+bags+light=feliz+hotel+limpo+malas+leves | tired+train+late+bags+heavy=cansado(a)+trem+atrasado+malas+pesadas | nervous+room+dark+hands+cold=nervoso(a)+quarto+escuro+mãos+frias | angry+tea+cold+socks+wet=com raiva+chá+frio+meias+molhadas
? c: Como o texto descreve o {k}?
? g: Como estão as {f} de {n}?
? a: Como {n} está hoje?
W The {a} is {x} today. == A {a} está {x} hoje.
a: beach=praia | pharmacy=farmácia | school=escola | square=praça | library=biblioteca
x: full=cheia | closed=fechada | quiet=tranquila | empty=vazia
gap is / are / be
W The {a} are {x} and {y}. == As {a} estão {x} e {y}.
a+x+y: bottles+clean+empty=garrafas+limpas+vazias | boxes+full+heavy=caixas+cheias+pesadas | streets+wet+dark=ruas+molhadas+escuras | rooms+clean+ready=salas+limpas+prontas | stores+open+full=lojas+abertas+cheias
gap are / is / be
R Are you {a}? No, I'm not. I'm {b}. {n} is here too. {he} is {c}.
a+b+c: hungry+thirsty+cold=com fome+com sede+com frio | thirsty+cold+hungry=com sede+com frio+com fome | cold+hungry+thirsty=com frio+com fome+com sede
n: Rosa | Hugo | Lara | Davi
? b: Como está quem responde à pergunta?
? c: Como {n} está?
#6
R Hi! I'm {q}, but my {o} is at home. It is {p}.
o: coat=casaco | money=dinheiro | passport=passaporte | book=livro
p: in the closet=no armário | on the shelf=na estante | in the kitchen=na cozinha | on the floor=no chão
q: at the airport=no aeroporto | at the market=no mercado | at the hospital=no hospital
? p: Em que parte da casa está o {o}?
? q: Onde está quem escreve?
R {n} is {q}. {his} {o} is {p}. The {k} are {r}.
n: Júnior | Ester | Moema
q: at the bus stop=no ponto de ônibus | at the door=na porta | in the garden=no jardim
o+p: phone+on the table=celular+na mesa | coat+on the bed=casaco+na cama | lunch+in the bag=almoço+na bolsa
k+r: keys+in the box=chaves+na caixa | photos+on the wall=fotos+na parede | cookies+in the kitchen=bolachas+na cozinha
? q: Onde está {n}?
? p: Onde está o {o} de {n}?
? r: Onde estão as {k}?
W The {o} is on the {p}. == O {o} está em cima da {p}.
o: cat=gato | plate=prato | hat=chapéu | book=livro
p: chair=cadeira | bed=cama | table=mesa | box=caixa
gap on / in / at
W I'm at the {a} and my {o} is in the {p}. == Estou {a} e meu {o} está {p}.
a: bank=no banco | airport=no aeroporto | bus stop=no ponto de ônibus | theater=no teatro
o+p: phone+car=celular+no carro | umbrella+kitchen=guarda-chuva+na cozinha | passport+bag=passaporte+na bolsa
gap in / on / at
R The {o} is {a} the {t}. The {k} is {b} it.
a+b: on+under=em cima+embaixo | under+in=embaixo+dentro | in+on=dentro+em cima
o: key=a chave | card=o cartão | photo=a foto
k: book=o livro | hat=o chapéu | phone=o celular
t: box=a caixa | bag=a bolsa | basket=a cesta
? a: Olhando para {t}, em que posição está {o}?
? b: Olhando para {t}, em que posição está {k}?
R The bank is {a} the {s}. The {k} is {b} the {s}. {n} is at the bank now.
a+b: next to+behind=ao lado+atrás | behind+in front of=atrás+em frente | in front of+next to=em frente+ao lado
s: hotel=o hotel | park=o parque | market=o mercado
k: school=a escola | bus stop=o ponto de ônibus | hospital=o hospital
n: Lia | Caio | Dora
? a: Olhando para {s}, onde fica o banco?
? b: Olhando para {s}, onde fica {k}?
#7
R Hello. I'm {n}, your {j}. I'm {p}. The {o} are {q}.
n: Gil | Nadia | Otto
j+o: guide+maps=guia+mapas | driver+tickets=motorista+bilhetes | dentist+forms=dentista+formulários
p: in room two=na sala dois | at the gate=no portão | on the third floor=no terceiro andar
q: on the counter=no balcão | in the blue box=na caixa azul | on the table=na mesa
? p: Onde está {n}?
? q: Onde estão os {o}?
? j: Qual é a função de {n}?
R {n} is new here. {he} is {j}. {his} desk is {p}, and {his} boss is {q}.
n: Judite | Ciro | Lorena
j: an engineer=engenharia | a nurse=enfermagem | a photographer=fotografia
p: near the window=perto da janela | in room five=na sala cinco | on the first floor=no primeiro andar
q: at lunch=no almoço | in a meeting=em uma reunião | at the airport=no aeroporto
? j: Em que área {n} trabalha?
? p: Onde fica a mesa de {n}?
? q: Onde está o chefe de {n}?
W Hello! I'm {j}, and I'm {p}. == Olá! Eu sou {j} e estou {p}.
j: the new teacher=o novo professor | the manager=o gerente | the photographer=o fotógrafo | the guide=o guia
p: in room ten=na sala dez | at home today=em casa hoje | in my office=na minha sala | at work until six=no trabalho até as seis
gap the / a / an
W {n} is a {j}. She is {p}. == {n} é {j}. Ela está {p}.
n: Carol | Inês | Vera
j+p: student+in the classroom=estudante+na sala de aula | singer+at the theater=cantora+no teatro | doctor+at the clinic=médica+na clínica | cook+in the kitchen=cozinheira+na cozinha
gap She / He / Her
R This isn't my {o}. My {o} is {a}. This is {n}'s {o}, and {his} desk is {b}.
a+b: near the door+by the window=perto da porta+ao lado da janela | by the window+on the second floor=ao lado da janela+no segundo andar | on the second floor+near the door=no segundo andar+perto da porta
o: bag=a bolsa | phone=o celular | cup=o copo
n: Clara | Raul | Dora | Davi
? a: Onde está {o} de quem escreve?
? b: Onde fica a mesa de {n}?
#8
R On {d}, I {a} in the morning. In the evening, I {b}. I go to bed at {t}.
d: Mondays=segunda | Thursdays=quinta | Sundays=domingo
a: study music=estuda música | clean the yard=limpa o quintal | bake bread=faz pão | visit my aunt=visita a tia
b: cook dinner=prepara o jantar | play chess with my son=joga xadrez com o filho | walk with a neighbor=caminha com um vizinho
t: ten=às dez | eleven=às onze | midnight=à meia-noite
? a: O que a pessoa faz de manhã?
? b: O que a pessoa faz à noite?
? t: A que horas a pessoa vai dormir?
R We {a} every {d}. My parents {b} at {t}, and I {c}.
a: eat together=comem juntos | swim in the river=nadam no rio | play cards=jogam cartas
d: Saturday=sábado | Friday=sexta | Wednesday=quarta
b+t+c: arrive+noon+open the door=chegam+ao meio-dia+abre a porta | leave+six+wash the dishes=vão embora+às seis+lava a louça | call+nine+answer the phone=ligam+às nove+atende o telefone
? a: O que o grupo faz toda semana?
? c: Qual é a tarefa de quem escreve?
? d: Em que dia isso acontece?
W I {a} every {d}. == Eu {a} {d}.
a+d: make coffee+morning=faço café+toda manhã | feed the cat+night=dou comida ao gato+toda noite | ride my bike+weekend=ando de bicicleta+todo fim de semana | call my mother+Sunday=ligo para minha mãe+todo domingo | read the news+day=leio as notícias+todos os dias | cook fish+Friday=faço peixe+toda sexta | clean my room+Saturday=limpo meu quarto+todo sábado
gap every / many / these
W We {a} on {d}. == Nós {a} {d}.
a: play soccer=jogamos futebol | study English=estudamos inglês | have dinner early=jantamos cedo | swim=nadamos
d: Tuesdays=às terças | weekdays=nos dias úteis | Saturdays=aos sábados | Fridays=às sextas
gap on / in / at
R I {a} every day. I {b} only on {d}. {n} works with me.
a+b: cook+walk=cozinha+caminha | walk+read=caminha+lê | read+cook=lê+cozinha
d: Saturdays=aos sábados | Mondays=às segundas | Fridays=às sextas
n: Lia | Hugo | Dora
? a: O que a pessoa faz todos os dias?
? b: O que a pessoa só faz {d}?
R We {a} every morning and {b} every night. On {d}, we {c}.
a+b+c: clean the house+watch TV+play music=limpam a casa+veem TV+tocam música | watch TV+play music+clean the house=veem TV+tocam música+limpam a casa | play music+clean the house+watch TV=tocam música+limpam a casa+veem TV
d: Sundays=aos domingos | Wednesdays=às quartas | holidays=nos feriados
? b: O que essas pessoas fazem toda noite?
? c: O que essas pessoas fazem {d}?
#9
R {n} is a {j}. {he} works {t} and {a} after work. I live with {him}, and I {b}.
n: Gabi | Milton | Rosa
j: cook | nurse | driver
t: at night=à noite | on weekends=nos fins de semana | six days a week=seis dias por semana
a: plays the piano=toca piano | goes to the gym=vai à academia | studies French=estuda francês
b: cook dinner=faz o jantar | clean the house=limpa a casa | feed the cats=dá comida aos gatos
? a: O que {n} faz depois do trabalho?
? b: E quem escreve, o que faz?
? t: Quando {n} trabalha?
R My {w} {a} every morning. {k} {b}. We all {c} together.
w: uncle=tio | father=pai | brother=irmão
a: drives a school bus=dirige um ônibus escolar | sells fruit=vende frutas | teaches math=ensina matemática
k: My mother=a mãe | My sister=a irmã | My aunt=a tia
b: works at a bank=trabalha em um banco | takes care of the house=cuida da casa | studies at home=estuda em casa
c: have dinner=jantam | watch soccer=assistem a futebol | make lunch=fazem o almoço
? a: O que o {w} faz de manhã?
? b: O que {k} faz?
? c: O que a família faz junta?
W My {w} works {p} and I work {q}. == Minha {w} trabalha {p} e eu trabalho {q}.
w: sister=irmã | wife=esposa | neighbor=vizinha | cousin=prima
p+q: at a bank+at a school=em um banco+em uma escola | at the airport+at home=no aeroporto+em casa | in a hotel+in a store=em um hotel+em uma loja | at night+on weekends=à noite+nos fins de semana
gap works / work / working
W {n} {a} every {d}. == {n} {a} {d}.
n: Flávio | Irene | Nico
a+d: goes to the beach+Sunday=vai à praia+todo domingo | washes the car+week=lava o carro+toda semana | studies math+day=estuda matemática+todos os dias | cooks fish+Friday=faz peixe+toda sexta | takes the bus+morning=pega o ônibus+toda manhã
gap every / many / these
R On {d}, my parents {a}, but my {w} {b}.
a+b: cook at home+eats out=cozinham em casa+come fora | eat out+orders pizza=comem fora+pede pizza | order pizza+cooks at home=pedem pizza+cozinha em casa
w: sister=a irmã | brother=o irmão | aunt=a tia
d: Fridays=às sextas | Sundays=aos domingos | holidays=nos feriados
? a: O que os pais de quem escreve fazem {d}?
? b: O que {w} de quem escreve faz {d}?
#10
R {n} likes {a}, but {he} doesn't {b}. At home, we don't {c}.
n: Lara | Félix | Cecília
a: fruit=frutas | soup=sopa | bread=pão
b: eat onions=come cebola | drink wine=bebe vinho | eat meat=come carne
c: use salt=usam sal | eat late=comem tarde | buy soda=compram refrigerante
? b: O que {n} não faz?
? a: De que {n} gosta?
? c: O que a família não faz em casa?
R My {o} doesn't {a}. I don't {b}, so I {c}.
o+a+b+c: phone+work well+have money for a new one+use my sister's=celular+o celular não funciona bem+não tem dinheiro para outro+usa o da irmã | car+start+understand cars+take the bus=carro+o carro não liga+não entende de carros+pega o ônibus | street+have a market+drive+order food online=rua+a rua não tem mercado+não dirige+pede comida pela internet | building+have an elevator+like stairs+stay home a lot=prédio+o prédio não tem elevador+não gosta de escada+fica muito em casa
? a: Qual é o problema?
? c: O que a pessoa faz por causa disso?
? b: E o que a pessoa diz de si mesma?
W He doesn't {a}, but he {b}. == Ele não {a}, mas {b}.
a+b: smoke+drinks beer=fuma+bebe cerveja | speak English+understands movies=fala inglês+entende filmes | drive+has a car=dirige+tem um carro | cook+washes the dishes=cozinha+lava a louça | work on Mondays+works on Sundays=trabalha às segundas+trabalha aos domingos | sing+plays the guitar=canta+toca violão
gap doesn't / don't / not
W We don't {a} on {d}. == Nós não {a} {d}.
a: open=abrimos | use the car=usamos o carro | have classes=temos aula | answer calls=atendemos ligações
d: Sundays=aos domingos | Mondays=às segundas | holidays=nos feriados | Thursdays=às quintas
gap don't / doesn't / not
#11
R Does the {o} include {a}? No, it only includes {b}. Do you {c}? Yes, {d}.
o: tour=passeio | course=curso | ticket=ingresso
a+b: lunch+water=almoço+água | transport+a map=transporte+um mapa | insurance+a guide=seguro+um guia | drinks+breakfast=bebidas+café da manhã
c: open early=abrem cedo | offer discounts=dão desconto | have groups in English=têm grupos em inglês
d: every day=todos os dias | on weekdays=nos dias úteis | in July=em julho
? b: O que o {o} inclui?
? d: Quando eles {c}?
R Do you know {n}? {he} lives {p}. Does {n} work? Yes, {he} {j}. Do {n}'s children live here? No, they live in {c}.
n: Edson | Ingrid | Abel
p: next to the bakery=ao lado da padaria | on my street=na rua de quem escreve | above the bank=em cima do banco
j: sells houses=vende casas | teaches dance=ensina dança | fixes computers=conserta computadores
c: Portugal | Canada=Canadá | Recife
? p: Onde {n} mora?
? j: Em que {n} trabalha?
? c: Onde moram os filhos de {n}?
W Do you {a} on {d}? == Você {a} {d}?
a: work=trabalha | take the train=pega o trem | study=estuda | eat out=come fora | play tennis=joga tênis
d: Wednesdays=às quartas | weekends=nos fins de semana | Fridays=às sextas
gap Do / Does / Are
W Does the {o} {a}? == {o} {a}?
o+a: gym+open on Sundays=A academia+abre aos domingos | library+have computers=A biblioteca+tem computadores | clinic+close at noon=A clínica+fecha ao meio-dia | café+offer Wi-Fi=A cafeteria+oferece Wi-Fi | bakery+accept cards=A padaria+aceita cartão | school+have a pool=A escola+tem piscina
gap Does / Do / Is
R Hi, {n}! Do you {a} on {d}? I {b} on {d}.
a+b: work+study=se trabalha+estuda | study+cook=se estuda+cozinha | cook+work=se cozinha+trabalha
d: Saturdays=aos sábados | Tuesdays=às terças | holidays=nos feriados
n: Rita | Caio | Olga
? a: O que quem escreve quer saber sobre {n}?
? b: O que quem escreve já conta sobre si?
R Does {n} {a}? {m} {b}, but I don't know about {n}.
a+b: drive+swims=se dirige+nada | swim+speaks Spanish=se nada+fala espanhol | speak Spanish+drives=se fala espanhol+dirige
n+m: Hugo+Rita=Hugo+Rita | Lara+Ivo=Lara+Ivo | Bento+Olga=Bento+Olga
? a: Qual é a dúvida sobre {n}?
? b: O que a pessoa já sabe sobre {m}?
#12
R Who runs the {o}? {m} does. When does the {k} open? {t}. Where is the {l}? {p}.
o+k+l: art club+club+door=clube de arte+clube+a porta | flower market+market+entrance=mercado de flores+mercado+a entrada | chess school+school+main room=escola de xadrez+escola+a sala principal | small museum+museum+ticket office=pequeno museu+museu+a bilheteria
m: Mrs. Reis=a senhora Reis | Fábio | My uncle=o tio de quem escreve
t: At seven=às sete | On Saturdays=aos sábados | After lunch=depois do almoço
p: Behind the church=atrás da igreja | In the park=no parque | Next to the bank=ao lado do banco
? m: Quem cuida do lugar?
? t: Quando o lugar abre?
? p: Onde fica {l}?
R Where do {n} and {m} work? {p}. When does {n} eat? {t}. Who cooks? {w}.
n+m: Raul+Selma | Tim+Dalva | Igor+Rosa
p: At a hotel=em um hotel | In a hospital=em um hospital | On a farm=em uma fazenda
t: At noon=ao meio-dia | At one=à uma | After three=depois das três
w: Their son=o filho deles | An old friend=um velho amigo | A neighbor=um vizinho
? p: Onde {n} e {m} trabalham?
? t: Quando {n} come?
? w: Quem cozinha?
W Where do you {a}? == Onde você {a}?
a: buy fruit=compra frutas | study=estuda | park your car=estaciona o carro | have lunch=almoça | keep your keys=guarda suas chaves | play basketball=joga basquete | take the bus=pega o ônibus
gap Where / Who / What
W When does the {o} {a}? == Quando {o} {a}?
o: show=o show | class=a aula | race=a corrida | game=o jogo | play=a peça
a: start=começa | end=termina
gap When / Where / Who
W Who {a} on {d}? == Quem {a} {d}?
a: cooks=cozinha | works=trabalha | cleans the office=limpa o escritório | drives the van=dirige a van
d: Mondays=às segundas | Sundays=aos domingos | Fridays=às sextas
gap Who / Where / When
R Hi, {n}. {a} is the {e}? I don't see it in your message.
a: Where=o lugar | When=a data | How much=o preço
e: class=a aula | show=o show | lunch=o almoço | tour=o passeio
n: Rita | Leo | Dora
? a: O que quem escreve quer saber sobre {e}?
R {n} has a question for you: {a} do you {b} with {m}? Please answer today.
a: Where=o lugar | When=o horário | Why=o motivo
b: work=trabalha | study=estuda | cook=cozinha
n+m: Clara+Ivo=Clara+Ivo | Hugo+Rosa=Hugo+Rosa | Dora+Leo=Dora+Leo
? a: Que informação {n} quer receber?
#13
R The {o} leaves on {d} at {t}. It arrives at {u}.
o: boat=barco | tour bus=ônibus de turismo | night train=trem noturno
d: Tuesday=terça | Friday=sexta | Sunday=domingo | Monday=segunda
t+u: 6:15+10:30=às 6h15+às 10h30 | 7:40+11:20=às 7h40+às 11h20 | 8:05+noon=às 8h05+ao meio-dia
? d: Em que dia sai o {o}?
? t: A que horas o {o} sai?
? u: A que horas o {o} chega?
R {n} has {a} on {d}. It starts at {t} and ends at {u}. {his} birthday is in {m}.
n: Alba | Renan | Sueli
a: an exam=uma prova | a job interview=uma entrevista de emprego | a dance class=uma aula de dança
d: March 3=3 de março | June 20=20 de junho | April 11=11 de abril
t+u: 2:00+3:30=às 14h+às 15h30 | 9:00+10:15=às 9h+às 10h15 | 4:30+6:00=às 16h30+às 18h
m: May=maio | August=agosto | December=dezembro
? a: O que {n} tem nesse dia?
? u: A que horas o compromisso termina?
? m: Em que mês é o aniversário de {n}?
W The {o} starts at {t} on {d}. == {o} começa às {t} {d}.
o: movie=O filme | concert=O concerto | race=A corrida | course=O curso | tour=O passeio
t: eight=oito | ten=dez | four=quatro
d: Thursday=na quinta | Saturday=no sábado | Tuesday=na terça
gap at / on / in
W My {o} is on {d} at {t}. == Minha {o} é {d} às {t}.
o: class=aula | interview=entrevista | party=festa | trip=viagem
d: Monday=na segunda | May 5=no dia 5 de maio | Wednesday=na quarta
t: nine=nove | seven=sete | eleven=onze
gap on / at / in
#14
R The {o} is on {d}, and it is {a}. I can bring {b}, but I need {c}.
o: picnic=piquenique | barbecue=churrasco | garden party=festa no jardim
d: Thursday=quinta | Sunday=domingo | Friday=sexta
a: free=de graça | near the lake=perto do lago | for everyone=para todos
b: juice=suco | chairs=cadeiras | a cake=um bolo | games=jogos
c: a ride=uma carona | the address=o endereço | some help=ajuda
? b: O que a pessoa pode levar?
? c: Do que a pessoa precisa?
? d: Em que dia é o encontro?
R {n} lives {p} and works {q}. {he} likes {a}, but {he} doesn't have {b}.
n: Kátia | Nilo | Olívia
p: near the beach=perto da praia | with two friends=com dois amigos | in a small town=em uma cidade pequena
q: at night=à noite | from home=em casa | at a school=em uma escola
a+b: animals+a pet=animais+bicho de estimação | music+a guitar=música+violão | movies+a TV=filmes+televisão
? b: O que {n} não tem?
? p: Onde ou com quem {n} mora?
? q: Onde ou quando {n} trabalha?
W The {o} is {a}, but it is {b}. == A {o} é {a}, mas é {b}.
o: jacket=jaqueta | bag=mala | chair=cadeira | table=mesa
a: beautiful=bonita | comfortable=confortável | strong=resistente
b: expensive=cara | heavy=pesada | difficult to clean=difícil de limpar
gap but / and / or
W I work until {t} and I can {a} at {u}. == Trabalho até as {t} e posso {a} às {u}.
t+u: five+six=cinco+seis | six+eight=seis+oito | four+five=quatro+cinco
a: call you=ligar para você | meet you=encontrar você | help Rui=ajudar o Rui | pick up the cake=buscar o bolo
gap and / but / or
R {n} likes {a} and {b}, but not {c}. {he} is at the {p} now.
a+b+c: coffee+tea+milk=café+chá+leite | tea+milk+coffee=chá+leite+café | milk+coffee+tea=leite+café+chá
n: Clara | Hugo | Lara | Raul
p: market=mercado | office=escritório | hotel=hotel
? c: De que bebida {n} não gosta?
R Let's go to the {p}! {n} is free on {a} and {b}, but not on {c}. I work on {b}.
a+b+c: Monday+Tuesday+Friday=segunda+terça+sexta | Tuesday+Friday+Monday=terça+sexta+segunda | Friday+Monday+Tuesday=sexta+segunda+terça
n: Rosa | Caio | Olívia | Ivan
p: beach=praia | museum=museu | park=parque
? c: Em que dia {n} não pode ir?
? a: Em que dia as duas pessoas podem ir?
#15
R {a} first. Then {b}. Don't {c}. {d} at the end.
a+b+c+d: Wash your hands+mix the eggs and the sugar+add salt+Wait one hour=lavar as mãos+misturar os ovos e o açúcar+pôr sal+esperar uma hora | Read the label+put the powder in warm water+use hot water+Close the box=ler o rótulo+pôr o pó em água morna+usar água quente+fechar a caixa | Clean the glass+cut the paper+touch the glue+Take a photo=limpar o vidro+cortar o papel+tocar na cola+tirar uma foto | Check the size+open the bag+throw away the receipt+Wash the shirt=conferir o tamanho+abrir o saco+jogar fora o recibo+lavar a camisa
? a: O que se faz primeiro?
? c: O que não se deve fazer?
? d: O que se faz no fim?
? b: Qual é o segundo passo?
R {n}, please {a} before you leave. {b} on the table. Don't {c}. Call me at {t}.
n: Dimas | Nair | Wagner
a: feed the cat=dar comida ao gato | turn off the oven=desligar o forno | lock the back door=trancar a porta dos fundos
b: Leave the keys=deixar as chaves | Put the money=pôr o dinheiro | Leave a note=deixar um bilhete
c: open the windows=abrir as janelas | wake the baby=acordar o bebê | use the elevator=usar o elevador
t: six=às seis | ten=às dez | noon=ao meio-dia
? a: O que {n} precisa fazer antes de sair?
? b: O que {n} deve fazer na mesa?
? c: O que {n} não deve fazer?
? t: Quando {n} deve ligar?
W {a} and {b}. == {a} e {b}.
a+b: Turn off the light+close the door=Apague a luz+feche a porta | Take the stairs+wait for me=Suba pela escada+espere por mim | Save the file+send me a copy=Salve o arquivo+mande uma cópia para mim | Wash the rice+boil the water=Lave o arroz+ferva a água | Write your name+call the front desk=Escreva seu nome+ligue para a recepção | Open the box+read the card=Abra a caixa+leia o cartão | Sit down+drink some water=Sente-se+beba água
gap and / but / for
W Don't {a} before {t}. == Não {a} antes {t}.
a: open the box=abra a caixa | turn on the oven=ligue o forno | leave=saia | paint the wall=pinte a parede
t: lunch=do almoço | ten=das dez | Friday=de sexta
gap Don't / Not / No
#16
R On {t}, we {a} the {o} and {b} the windows. After that, we {c}.
t: Monday=segunda | Friday=sexta | Sunday=domingo
a+o: painted+kitchen | cleaned+classroom | painted+old store | cleaned+garage
b: washed=lavou | repaired=consertou | closed=fechou
c: ordered pizza=pediu pizza | listened to music=ouviu música | walked home=voltou a pé para casa
? c: O que o grupo fez no fim?
? b: O que o grupo fez com as janelas?
? t: Em que dia isso aconteceu?
R {n} moved to {p} in {y}. {he} worked {j} and lived {w}. Last month, {he} {c}.
n: Artur | Lígia | Mirela
p: Santiago | Porto | Montevideo=Montevidéu
y: 2012 | 2017 | 2020
j: at a hotel=em um hotel | in a factory=em uma fábrica | at a market=em um mercado
w: with an aunt=com uma tia | near the port=perto do porto | in a small room=em um quarto pequeno
c: opened a store=abriu uma loja | finished a course=terminou um curso | returned to Brazil=voltou ao Brasil
? j: Onde {n} trabalhou?
? w: Onde ou com quem {n} morou?
? c: O que {n} fez no mês passado?
W Yesterday I called {w} and {b}. == Ontem liguei para {w} e {b}.
w+b: my dentist+asked about the price=meu dentista+perguntei sobre o preço | the school+talked to the teacher=a escola+conversei com a professora | my uncle+invited him to dinner=meu tio+o convidei para jantar | the bank+waited for an hour=o banco+esperei por uma hora | the hotel+changed my room=o hotel+troquei de quarto | a taxi+waited outside=um táxi+esperei do lado de fora
gap called / call / calling
W She worked {p} and {b} {t}. == Ela trabalhou {p} e {b} {t}.
p+b: at a hotel+learned Spanish=em um hotel+aprendeu espanhol | at the market+saved some money=no mercado+guardou dinheiro | in a kitchen+cooked for tourists=em uma cozinha+cozinhou para turistas | at the museum+helped the visitors=no museu+ajudou os visitantes
t: last year=no ano passado | last summer=no verão passado | last month=no mês passado
gap worked / work / working
R My name is {n}. I worked at {a}. I work at {b}, and I like the people there.
a+b: a bank+a school=em um banco+em uma escola | a school+a hotel=em uma escola+em um hotel | a hotel+a bank=em um hotel+em um banco
n: Rita | Caio | Olga | Leo
? a: Onde {n} trabalhou antes?
? b: Onde {n} trabalha hoje?
R {n} and {his} friends played {a}. They play {b}, and they practice near {p}.
a+b: tennis+soccer=tênis+futebol | soccer+chess=futebol+xadrez | chess+tennis=xadrez+tênis
n: Clara | Hugo | Lara | Raul
p: my house=a minha casa | the station=a estação | the beach=a praia
? a: Que jogo ficou no passado do grupo?
? b: O que o grupo joga hoje?
#17
R {t}, {n} went to the {p} with {w}. They saw {s} and had {f} after that.
t: Yesterday | Last Friday | On Tuesday
n: Rita | Leandro | Sílvia
p+s: zoo+a baby elephant=ao zoológico+um filhote de elefante | harbor+a huge ship=ao porto+um navio enorme | old town+a street band=ao centro histórico+uma banda de rua | science fair+a small robot=à feira de ciências+um robô pequeno
w: a neighbor=um vizinho | two friends=dois amigos | a cousin=um primo
f: ice cream=sorvete | soup=sopa | tea=chá
? p: Aonde {n} foi?
? s: O que eles viram?
? w: Quem estava com {n}?
R I had {a} {t}. I went {p} and saw {s}. We {c}.
a: a free day=um dia livre | a job interview=uma entrevista de emprego | a doctor's appointment=uma consulta médica
t: on Monday=na segunda | last week=na semana passada | yesterday=ontem
p: by bike=de bicicleta | on foot=a pé | by train=de trem
s: my old boss=o antigo chefe | a friend from school=um amigo da escola | my cousin=um primo
c: had coffee together=tomaram café | went home together=foram juntos para casa | had a long talk=tiveram uma longa conversa
? a: O que a pessoa teve nesse dia?
? p: Como a pessoa foi?
? c: O que aconteceu depois do encontro?
W I went to {p} and saw {s}. == Fui {p} e vi {s}.
p: the park=ao parque | the airport=ao aeroporto | the market=ao mercado | a party=a uma festa
s: my old teacher=meu antigo professor | your sister=sua irmã | a black cat=um gato preto | two police cars=dois carros de polícia
gap went / go / gone
W {t}, we had {f} at {p}. == {t}, {f} {p}.
t: Yesterday=Ontem | Last Monday=Na segunda passada | Last Thursday=Na quinta passada
f: breakfast=tomamos café da manhã | lunch=almoçamos | dinner=jantamos
p: a small café=em um café pequeno | Leo's house=na casa do Leo | the airport=no aeroporto | the hotel=no hotel
gap had / have / has
R I go to {a} with {n}. I went to {b} with {m}.
a+b: the beach+the movies=ir à praia+ir ao cinema | the movies+the park=ir ao cinema+ir ao parque | the park+the beach=ir ao parque+ir à praia
n+m: Rita+Ivo=Rita+Ivo | Hugo+Lara=Hugo+Lara | Olga+Bento=Olga+Bento
? a: Que passeio faz parte da rotina de quem escreve?
? b: Que passeio já aconteceu?
R This is {n}'s store. It had {b}. It has {a}, and I like it.
a+b: books+toys=livros+brinquedos | toys+plants=brinquedos+plantas | plants+books=plantas+livros
n: Rosa | Raul | Lara | Hugo
? a: O que a loja tem hoje?
? b: O que a loja teve no passado?
#18
R {n} went to the {p} yesterday but didn't {a}. {he} also {b}. In the end, {c}.
n: Joel | Aline | Kátia
p+a: bank+talk to the manager=ao banco+falou com o gerente | post office+send the package=ao correio+mandou o pacote | clinic+see the doctor=à clínica+passou pela consulta | repair shop+get the car back=à oficina+pegou o carro de volta
b: forgot the umbrella=esqueceu o guarda-chuva | lost a glove=perdeu uma luva | missed the bus=perdeu o ônibus
c: a friend helped=um amigo ajudou | {he} laughed about it=riu de tudo | {he} went home early=foi cedo para casa
? a: O que {n} não fez?
? b: Que outro problema {n} teve?
? c: Como o dia terminou?
R The {o} didn't {a} on {d}. We didn't {b}, so we {c}.
o+a+b+c: package+arrive+have the gift+gave her flowers=encomenda+chegou+tinha o presente+deu flores para ela | band+play+know about the change+went to a restaurant=banda+tocou+sabia da mudança+foi a um restaurante | van+stop+want to be late+took a taxi=van+parou+queria se atrasar+pegou um táxi | teacher+come+have a class+studied in the library=professora+veio+teve aula+estudou na biblioteca
d: Saturday=sábado | Monday=segunda | Thursday=quinta
? a: A {o} não…
? b: O grupo não…
? c: O que o grupo fez então?
W {n} didn't {a} {t}. == {n} não {a} {t}.
n: My brother=Meu irmão | The driver=O motorista | Sara
a: send the photos=mandou as fotos | go to the party=foi à festa | eat breakfast=tomou café da manhã | lock the door=trancou a porta
t: yesterday=ontem | on Friday=na sexta | on Monday=na segunda
gap didn't / doesn't / wasn't
W I went to the {p}, but I didn't {a}. == Fui {p}, mas não {a}.
p+a: store+buy anything=à loja+comprei nada | beach+swim=à praia+nadei | museum+take pictures=ao museu+tirei fotos | station+see Teo=à estação+vi o Teo | party+stay long=à festa+fiquei muito tempo | bank+get the money=ao banco+peguei o dinheiro
gap didn't / don't / wasn't
#19
R Did {n} {a} yesterday? No. {he} {b} at {t} and then {c}.
n: Zeca | Lorena | Davi
a: feed the dog=deu comida ao cachorro | pay the rent=pagou o aluguel | pick up the kids=buscou as crianças
b: left work=saiu do trabalho | went to the doctor=foi ao médico | took a taxi=pegou um táxi
t: three=três | seven=sete | six=seis
c: lost the phone=perdeu o celular | forgot everything=esqueceu tudo | met an old friend=encontrou um velho amigo
? a: O que {n} não fez?
? c: O que aconteceu por último com {n}?
? b: O que {n} fez às {t}?
R Did you enjoy the {o}? Yes, {a}. Did you {b}? No, {c}.
o: concert=show | play=teatro | game=jogo
a: the seats were great=os lugares eram ótimos | we laughed a lot=o grupo riu muito | it was free=foi de graça
b+c: eat there+we had dinner before=comeram lá+jantaram antes | drive+we took the subway=foram de carro+pegaram o metrô | stay until the end+we left at ten=ficaram até o fim+saíram às dez | take pictures+my phone died=tiraram fotos+o celular descarregou
? a: Por que a pessoa gostou do {o}?
? c: O que aconteceu, segundo a segunda resposta?
? b: Sobre o que é a segunda pergunta? Se as pessoas…
W Did you {a} {t}? == Você {a} {t}?
a: see the game=viu o jogo | go to the bank=foi ao banco | buy the milk=comprou o leite | write to Ruth=escreveu para a Ruth
t: yesterday=ontem | last week=na semana passada | on Saturday=no sábado
gap Did / Do / Were
W When did {n} {a}? == Quando {n} {a}?
n+a: your boss+leave the office=seu chefe+saiu do escritório | the plumber+fix the sink=o encanador+consertou a pia | your cousin+sell the boat=seu primo+vendeu o barco | Tomás+call you=Tomás+ligou para você | the guests+arrive=os convidados+chegaram | your son+start school=seu filho+começou na escola
gap did / does / was
#20
R The {o} was {a} last {t}. The {k} were {b}, and the owner was {c}.
o: hotel | restaurant=restaurante | campsite=camping | beach bar=bar da praia
a: full=cheio | dirty=sujo | very cheap=muito barato
t: week=semana | summer=verão | month=mês
k: waiters=garçons | other guests=outros clientes
b: noisy=barulhentos | very kind=muito gentis | very young=muito jovens
c: on vacation=de férias | very helpful=muito prestativo | in a bad mood=de mau humor
? a: Como o texto descreve o {o}?
? c: Como o texto descreve o dono?
? b: Como eram os {k}?
R {n} was {a} last night. {his} keys were {p}, and the {k} were {b}.
n: Suzana | Breno | Clara
a: at work until ten=no trabalho até as dez | sick in bed=de cama, doente | alone at home=só em casa
p: in the car=no carro | under the bed=embaixo da cama | at a friend's house=na casa de um amigo
k+b: lights+off=luzes+apagadas | streets+empty=ruas+vazias | stores+closed=lojas+fechadas
? a: O que o texto diz sobre a noite de {n}? Estava…
? p: Onde estavam as chaves de {n}?
? b: Como estavam as {k}?
W The {o} was {a}, and the {k} were {b}. == A {o} era {a}, e as {k} eram {b}.
o+a+k+b: house+small+stairs+narrow=casa+pequena+escadas+estreitas | kitchen+old+walls+green=cozinha+antiga+paredes+verdes | town+beautiful+streets+clean=cidade+bonita+ruas+limpas | school+big+classes+short=escola+grande+aulas+curtas | party+fun+songs+old=festa+divertida+músicas+antigas | beach+quiet+houses+white=praia+tranquila+casas+brancas | library+quiet+chairs+comfortable=biblioteca+tranquila+cadeiras+confortáveis | store+cheap+clothes+pretty=loja+barata+roupas+bonitas
gap were / was / are
W I was {a} because {k} were {b}. == Eu estava {a} porque {k} estavam {b}.
a+k+b: worried+the kids+quiet=preocupado(a)+as crianças+em silêncio | sad+my friends+far away=triste+meus amigos+longe | nervous+the stairs+wet=nervoso(a)+as escadas+molhadas | late+the buses+full=atrasado(a)+os ônibus+cheios | happy+my parents+here=feliz+meus pais+aqui | cold+the windows+open=com frio+as janelas+abertas | surprised+the tickets+free=surpreso(a)+os ingressos+de graça | angry+my things+on the floor=com raiva+minhas coisas+no chão
gap was / were / is
R The {o} was {a}. It is {b}, and {n} is there.
a+b: closed+full=fechado+cheio | full+empty=cheio+vazio | empty+closed=vazio+fechado
o: restaurant=o restaurante | museum=o museu | market=o mercado
n: Rita | Caio | Olga
? a: Como {o} estava no passado?
? b: Como {o} está agora?
R {n} and {m} were in {a}. They are in {b}. I was at home with {w}.
a+b: Chile+Portugal=Chile+Portugal | Portugal+Canada=Portugal+Canadá | Canada+Chile=Canadá+Chile
n+m: Rosa+Hugo=Rosa+Hugo | Raul+Dora=Raul+Dora | Lara+Leo=Lara+Leo
w: my mother=a mãe | my dog=o cachorro | my sister=a irmã
? a: Em que país {n} e {m} estavam?
? b: Em que país {n} e {m} estão?
#21
R First, {n} {a}. Then {he} {b}. Finally, {he} {c}.
n: Bento | Sônia | Ravi
a+b+c: made a list+went to the store+cooked lunch=fez uma lista+foi à loja+preparou o almoço | read the instructions+asked for help+built the shelf=leu as instruções+pediu ajuda+montou a estante | opened the old box+found a photo+called a cousin=abriu a caixa antiga+achou uma foto+ligou para um primo | washed the door+waited two hours+painted it blue=lavou a porta+esperou duas horas+pintou tudo de azul
? a: O que {n} fez primeiro?
? b: O que {n} fez no meio da sequência?
? c: O que {n} fez por último?
R We arrived at {t}. First, we {a}. Then {b}. Finally, {c}.
t: noon=ao meio-dia | nine=às nove | five=às cinco
a: parked near the river=estacionou perto do rio | ate at a small café=comeu em um café pequeno | walked around the lake=caminhou em volta do lago
b: it started to rain=começou a chover | the lights went out=a luz acabou | we lost the map=o mapa se perdeu
c: a woman showed us the way=uma mulher mostrou o caminho | we slept in the car=o grupo dormiu no carro | we found the house=o grupo achou a casa
? a: O que o grupo fez primeiro?
? b: O que aconteceu no meio do passeio?
? c: Como a história terminou?
W First we {a}, and then we {b}. == Primeiro nós {a} e depois {b}.
a+b: had lunch+visited my aunt=almoçamos+visitamos minha tia | parked the car+walked to the beach=estacionamos o carro+andamos até a praia | bought flowers+went to the hospital=compramos flores+fomos ao hospital | closed the store+went home=fechamos a loja+fomos para casa | saw the house+talked to the owner=vimos a casa+conversamos com o dono | made coffee+opened the letter=fizemos café+abrimos a carta | took a photo+sent it to Leo=tiramos uma foto+mandamos para o Leo
gap then / after / finally
W Finally, she {a} and {b}. == Finalmente, ela {a} e {b}.
a: found the address=achou o endereço | opened the letter=abriu a carta | paid the bill=pagou a conta | got on the train=subiu no trem
b: smiled=sorriu | called her son=ligou para o filho | sat down=sentou | thanked everyone=agradeceu a todos
gap Finally / First / Before
`
