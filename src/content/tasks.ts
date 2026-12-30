// Tarefa integrada dos marcos 30, 60 e 90 e do reteste: ler um texto inédito e escrever a partir dele. Textos originais.
// Cada marco tem a forma principal e uma paralela para falha técnica. Nada daqui pode aparecer em treino, geração, cartão ou professor.
// Forma já usada não muda: correção de texto pede versão nova.
export const TASK_VERSION = 'integrada.1'
type Ask = [question: string, facts: string[]]
export type Task = {
  id: string; title: string; /** Começo do pedido: a quem escrever. */ to: string
  /** Faixa do pedido de escrita. Fica fora da nota: extensão tem resultado próprio. */
  words: [min: number, max: number]
  passage: string
  /** Ideia central, detalhe decisivo e inferência, nesta ordem. */
  read: [central: Ask, detail: Ask, inference: Ask]
  /** Pontos do pedido, um por linha na tela. Cada fato privado corresponde a um ponto visível. */
  write: string[]; facts: string[]; sample: string
}

export const tasks: Record<30 | 60 | 90 | 'followup', [main: Task, spare: Task]> = {
  30: [
    {
      id: 'INT30A', title: 'Mudança na aula', to: 'Responda a Paula', words: [30, 50],
      passage: `Hi Renato,

This is Paula from the Riverside Judo Club. Our room will be closed for repairs next week, so your daughter's class will not be on Tuesday. The new class is on Thursday at 5:30 p.m. at the school on Oak Street. The teacher is the same, and the price does not change.

Please bring a bottle of water, because there is no water at the school. The room there is small and has only eight places, so I need your answer before Monday at noon. If Thursday is not good for you, Julia can come on Saturday morning at ten.

Can she come on Thursday?

Thank you,
Paula`,
      read: [
        ['O que mudou na aula de Julia e por quê?', ['A aula de terça passou para quinta', 'A sala do clube vai fechar para conserto']],
        ['Até quando Renato precisa responder?', ['Antes de segunda-feira ao meio-dia']],
        ['Se Renato só responder na segunda à tarde, o que pode acontecer com a vaga de Julia? Por quê?', ['Ela pode ficar sem vaga', 'Há só oito lugares, ou o prazo já terá passado']],
      ],
      write: ['Você é Renato. Aceite a aula nova e confirme o dia, a hora e o lugar.', 'Diga o que Julia vai levar.', 'Proponha chegar quinze minutos antes.'],
      facts: ['Aceitar a aula nova e confirmar quinta-feira às 17h30', 'Confirmar o lugar: a escola da Oak Street', 'Dizer que Julia vai levar água', 'Propor chegar quinze minutos antes'],
      sample: 'Hi Paula, thanks for telling me about the repairs. Julia can come on Thursday at 5:30 p.m. We will go to the school on Oak Street, and she will bring her water. Can we arrive fifteen minutes early to see the room? Renato',
    },
    {
      id: 'INT30B', title: 'Problema na encomenda', to: 'Responda a Victor', words: [30, 50],
      passage: `Hello Sônia,

This is Victor from Sweet Corner. I am writing about the chocolate cake for your son's party. Our big oven stopped working this morning, so we cannot make one cake for twenty people. We can make two small cakes with the same recipe. The total price does not change. It is still 45 dollars.

The cakes will be ready at eleven on Saturday morning, not on Friday. We cannot take them to your house this week, so please come to the store. We close at 2:00 p.m. on Saturdays. If you do not want the small cakes, we can return your money. I need your answer today.

Victor`,
      read: [
        ['Qual é o problema na loja e o que Victor oferece no lugar?', ['O forno grande parou de funcionar', 'Dois bolos pequenos no lugar de um grande']],
        ['Quando os bolos ficam prontos?', ['No sábado às 11h']],
        ['Imagine que a festa comece no sábado às 10h. Os bolos chegam a tempo? Por quê?', ['Não chegam a tempo', 'Eles só ficam prontos às 11h']],
      ],
      write: ['Você é Sônia. Aceite a oferta e confirme o preço.', 'Diga em que dia você vai buscar e proponha um horário com a loja aberta.', 'Peça para escreverem o nome Leo nos bolos.'],
      facts: ['Aceitar os dois bolos pequenos', 'Confirmar o preço de 45 dólares', 'Dizer que vai buscar no sábado, em um horário entre 11h e 14h', 'Pedir o nome Leo nos bolos'],
      sample: 'Hi Victor, thank you for telling me. The two small cakes are fine, and 45 dollars is OK. I can come to the store on Saturday at noon. Could you please write the name Leo on the cakes? Sônia',
    },
  ],
  60: [
    {
      id: 'INT60A', title: 'Horta do bairro', to: 'Escreva a Daniel', words: [45, 70],
      passage: `How to get a place in our community garden

Anyone who lives in the neighborhood can ask for a place to grow food. First, fill in the paper form at the front desk. Then show a document with your address. After that, we put your name on the list, and we call you when a place is free. You pay the yearly fee only after that call, never before.

You can use your place for one year. You can keep it for a second year if you come to at least six work days. There is one exception. People over seventy do not need to do the work days, but they still have to send the form again in November.

Water is free. You may use our tools here, but you cannot take them home. Do not use chemical products, because many families eat what they grow.

If you stop coming for more than thirty days, another family gets your place. If you are sick or if you travel, just send us a message before that, and we will wait for you.`,
      read: [
        ['Para que serve este texto?', ['Explicar como conseguir um lugar na horta do bairro']],
        ['Em que momento a pessoa paga a taxa do ano?', ['Só depois da ligação avisando que há um lugar livre']],
        ['Dona Lúcia tem 74 anos e não foi a nenhum dia de trabalho. Ela pode continuar no segundo ano? O que precisa fazer?', ['Ela pode continuar', 'Precisa enviar o formulário de novo em novembro']],
      ],
      write: ['Daniel, seu amigo, quer um lugar na horta e depois vai viajar por dois meses. Explique em ordem o que ele faz para entrar na lista.', 'Diga quando ele paga a taxa.', 'Diga o que ele deve fazer para não perder o lugar durante a viagem.', 'Pergunte em que mês ele viaja.'],
      facts: ['Explicar em ordem: preencher o formulário e depois mostrar um documento com o endereço', 'Dizer que a taxa só é paga depois da ligação da horta', 'Dizer que ele deve mandar uma mensagem à horta avisando da viagem', 'Perguntar em que mês ele viaja'],
      sample: 'Hi Daniel! To get a place in the garden, first fill in the form at the front desk. Then show them a document with your address. They will call you when a place is free, and you only pay after that call. Before your trip, send them a message, or you can lose your place. What month are you going to travel?',
    },
    {
      id: 'INT60B', title: 'Ferramentas emprestadas', to: 'Escreva a Priya', words: [45, 70],
      passage: `Welcome to the Tool Library

Here, neighbors can borrow tools for free. If this is your first time, bring a document and a recent bill with your address. We make your card in five minutes. Then choose up to three tools and show them at the desk. Before you leave, we check each tool together.

You can keep the tools for seven days. If nobody is waiting for them, you can call us and ask for seven more days. This is not possible with the big machines, such as the floor cleaner. They always come back after one week.

Clean the tools before you return them. If something breaks while you are using it, do not try to repair it. Put it in a bag and tell us what happened. You will not pay the first time. But if you return a tool dirty or late, you cannot borrow anything for a month.

You must be eighteen or older to have a card. Younger people can use the tools here on Saturday mornings, with one of our teachers.`,
      read: [
        ['Para que serve este texto?', ['Explicar como pegar ferramentas emprestadas']],
        ['Quantas ferramentas dá para levar de uma vez?', ['Até três']],
        ['Você está com a máquina de limpar piso há seis dias, e ninguém espera por ela. Pode ficar mais uma semana? Por quê?', ['Não pode', 'Máquina grande sempre volta depois de uma semana']],
      ],
      write: ['Priya, sua vizinha, quer pegar uma escada pela primeira vez. Explique em ordem o que ela faz para ter o cartão e levar a escada.', 'Diga por quantos dias ela pode ficar com a escada.', 'Diga o que ela deve fazer se a escada quebrar.', 'Pergunte para que dia ela precisa da escada.'],
      facts: ['Explicar em ordem: levar um documento e uma conta com o endereço para fazer o cartão e depois mostrar a escada no balcão', 'Dizer que ela pode ficar com a escada por sete dias', 'Dizer que, se quebrar, ela não deve consertar e deve contar o que aconteceu', 'Perguntar para que dia ela precisa da escada'],
      sample: 'Hi Priya! First, take a document and a recent bill with your address to the Tool Library, and they will make your card. Then choose the ladder and show it at the desk. You can keep it for seven days. If it breaks, do not repair it. Just tell them what happened. What day do you need the ladder?',
    },
  ],
  90: [
    {
      id: 'INT90A', title: 'Almoço dos voluntários', to: 'Responda a Amira', words: [70, 100],
      passage: `Hi,

I need your help with the lunch for our volunteers on October 12. We expect twenty-four people, and we cannot spend more than 400 dollars. I talked to two restaurants yesterday.

Casa Verde makes fresh pasta and salads. They charge 12 dollars for each person, and the drinks are included. The food is excellent. However, many of their dishes have nuts, and they prepare everything in the same kitchen. They also want the full payment this Friday, and they do not return the money if we cancel.

Blue Bowl prepares rice and vegetables in separate boxes. They charge 14 dollars for each person, and the drinks for the whole group cost another 40. They never use nuts. The menu is simple, and some people may find it a little boring. We can pay half now and the rest on the day. If we cancel at least ten days before, they return everything.

Two more things. Mr. Costa signed up yesterday, and he has a serious allergy to nuts. I promised him that the food would be safe. Also, the museum still has not confirmed the date of our visit. They will answer next Tuesday.

I am flying to Lima tonight, so I cannot decide this week. Please tell me which restaurant you prefer, why, and what you will do first.

Thanks,
Amira`,
      read: [
        ['O que Amira pede que você faça?', ['Escolher o restaurante do almoço dos voluntários']],
        ['Quanto custaria tudo no Blue Bowl, com as bebidas? Isso cabe no limite?', ['376 dólares', 'Cabe no limite']],
        ['Por que pagar a Casa Verde nesta sexta seria arriscado, se a data ainda pode mudar?', ['A Casa Verde não devolve o dinheiro em caso de cancelamento', 'O museu só confirma a data na terça, depois do pagamento']],
      ],
      write: ['Escolha o restaurante seguro para todos os convidados.', 'Explique o motivo com uma informação do texto.', 'Reconheça uma desvantagem da sua escolha.', 'Diga quanto vai custar no total.', 'Diga o que você vai fazer primeiro.'],
      facts: ['Escolher o Blue Bowl', 'Justificar com a alergia do Sr. Costa ou com a ausência de nozes e castanhas', 'Reconhecer uma desvantagem do Blue Bowl, como o cardápio simples ou o preço maior', 'Dizer que o total é 376 dólares', 'Dizer qual será o primeiro passo, sem contrariar o texto'],
      sample: 'Hi Amira, I prefer Blue Bowl. Mr. Costa has a serious allergy to nuts, and they never use nuts, so the food will be safe for him. The menu is simple, and it costs more than Casa Verde, but the total is 376 dollars with the drinks, so it is inside our limit. First, I will call them today and pay half of the money. If the museum changes the date next Tuesday, we can still cancel and get everything back. Have a good flight!',
    },
    {
      id: 'INT90B', title: 'Feira de livros', to: 'Responda a Helena', words: [70, 100],
      passage: `Hello,

Thanks for taking care of the book fair while I am away. The fair is on March 3, and we still need a company to bring the tables. We need forty tables, and we cannot spend more than 500 dollars. I asked two companies.

QuickRent charges 8 dollars for each table, and the delivery is free. They can only bring the tables on the morning of the fair, between 9:00 and 11:00. They have good reviews, and they accept changes until the last day.

Bento Events charges 10 dollars for each table, plus 60 dollars for the delivery. They bring everything on the afternoon before the fair, and they also put the tables in the right places. If we change the number of tables, we have to tell them at least five days before.

Remember that the doors open at 10:00 in the morning, and the sellers need two hours to organize their books before that. The school gave me the key for the day before, so the room will be free from noon.

One more problem. Three sellers have not answered yet. If they all come, we will need forty-three tables. They promised to answer by February 20.

Please choose a company, explain your reasons, and tell me your first step. I will read your message tonight.

Best,
Helena`,
      read: [
        ['O que Helena pede que você faça?', ['Escolher a empresa que vai levar as mesas da feira']],
        ['Quanto custariam as quarenta mesas na Bento Events, com a entrega? Isso cabe no limite?', ['460 dólares', 'Cabe no limite']],
        ['A que horas as mesas precisam estar prontas no dia da feira? Por quê?', ['Às 8h', 'A feira abre às 10h e os vendedores precisam de duas horas antes']],
      ],
      write: ['Escolha a empresa que entrega as mesas a tempo.', 'Explique o motivo com uma informação do texto.', 'Reconheça uma desvantagem da sua escolha.', 'Diga quanto vão custar as quarenta mesas no total.', 'Diga o que você vai fazer primeiro.'],
      facts: ['Escolher a Bento Events', 'Justificar com a entrega na véspera ou com o tempo de que os vendedores precisam', 'Reconhecer uma desvantagem da Bento Events, como o preço maior ou o prazo para mudar a quantidade', 'Dizer que o total é 460 dólares', 'Dizer qual será o primeiro passo, sem contrariar o texto'],
      sample: 'Hi Helena, I think we should choose Bento Events. They bring the tables on the afternoon before the fair, so the sellers will have time to organize their books in the morning. QuickRent may arrive after the doors open. Bento is more expensive, but forty tables cost 460 dollars with the delivery, and that is inside our limit. First, I will write to the three sellers again, because we must tell the company the final number five days before. Then I will confirm the order.',
    },
  ],
  followup: [
    {
      id: 'INT120A', title: 'Hospedagem para a família', to: 'Responda a Ines', words: [70, 100],
      passage: `Hi there,

My parents are coming to visit me in July, and I have to work a lot, so I cannot look for a place myself. You know the city better than I do. Could you help me choose? They will stay for six nights, and they want to spend 600 dollars or less.

The first option is a small guesthouse near the lake. It costs 95 dollars a night, with breakfast, and there are no other fees. It is on a quiet street. Guests cannot cook there, and the closest restaurant is twenty minutes away.

The second option is an apartment in the old town. It costs 80 dollars a night, and there is one cleaning fee of 50 dollars. It has a complete kitchen and a balcony. There is a bar on the corner, so the street can be loud on weekends.

My father has a health problem, and his doctor told him to prepare all his own meals. My mother likes quiet places, but she says that his health comes first. They arrive at 11:00 p.m. on July 3. The owner of the apartment only waits for guests until 9:00 p.m. After that, you open the door with a code, but you have to ask for it by email two days before.

Please tell me which place you would choose, and why. Also tell me what we need to do first.

Thank you so much,
Ines`,
      read: [
        ['O que Ines pede que você faça?', ['Ajudar a escolher onde os pais dela vão ficar']],
        ['Quanto custariam as seis noites no apartamento, com a taxa de limpeza? Isso cabe no limite?', ['530 dólares', 'Cabe no limite']],
        ['O dono do apartamento vai estar esperando quando os pais de Ines chegarem? Por quê?', ['Não vai estar', 'Eles chegam às 23h e ele só espera até as 21h']],
      ],
      write: ['Escolha o lugar que respeita a orientação do médico.', 'Explique o motivo com uma informação do texto.', 'Reconheça uma desvantagem da sua escolha.', 'Diga quanto vai custar no total.', 'Diga o que é preciso fazer antes da chegada, por causa do horário.'],
      facts: ['Escolher o apartamento', 'Justificar com a cozinha ou com as refeições que o pai precisa preparar', 'Reconhecer uma desvantagem do apartamento, como o barulho ou a taxa de limpeza', 'Dizer que o total é 530 dólares', 'Dizer que é preciso pedir o código por e-mail antes da chegada'],
      sample: 'Hi Ines, I would choose the apartment in the old town. Your father has to prepare all his own meals, and the apartment has a complete kitchen. At the guesthouse, he could not cook. The street can be loud on weekends, and your mother likes quiet places, but she said that his health comes first. Six nights and the cleaning fee cost 530 dollars in total. They arrive after 9:00 p.m., so please send the owner an email two days before and ask for the door code.',
    },
    {
      id: 'INT120B', title: 'Ida ao teatro', to: 'Responda a Marcos', words: [70, 100],
      passage: `Hello,

I am writing about the theater trip on May 16. I have to give the bus company an answer by Wednesday, but I am at the hospital with my son, so I need you to decide for me. He is fine, so do not worry.

We are thirty-two people, and each person paid 20 dollars for the transportation. The show starts at 7:30 p.m., and nobody can enter the theater after that.

Blue Line has a bus with forty seats. It costs 600 dollars. It leaves at 5:00 p.m., and the trip takes an hour and a half. The driver waits for us and brings us back after the show. There is no bathroom on the bus.

The other choice is the train. The tickets cost 15 dollars for each person, both ways. It is faster and more comfortable, and the station is close to the theater. The train arrives at 6:45 p.m. However, the last train back is at 9:50 p.m., and the show ends at 10:15 p.m.

Some people asked me if they can bring a friend. I said that it depends on the number of seats. I still do not have their names.

Please tell me what you prefer and why, and what you will do first. The money is in the office, inside the blue box.

Thank you,
Marcos`,
      read: [
        ['O que Marcos pede que você faça?', ['Decidir como o grupo vai ao teatro']],
        ['Quanto dinheiro o grupo juntou? Isso paga o ônibus?', ['640 dólares', 'Paga o ônibus']],
        ['Se o grupo for de ônibus, quantos amigos ainda cabem? Por quê?', ['Oito', 'São quarenta lugares para trinta e duas pessoas']],
      ],
      write: ['Escolha o transporte que consegue trazer todos de volta.', 'Explique o motivo com uma informação do texto.', 'Reconheça uma desvantagem da sua escolha.', 'Diga quanto vai custar no total.', 'Diga o que você vai fazer primeiro e até quando.'],
      facts: ['Escolher o ônibus da Blue Line', 'Justificar com a volta: o último trem sai antes do fim do espetáculo, ou o motorista espera o grupo', 'Reconhecer uma desvantagem do ônibus, como demorar mais, não ter banheiro ou custar mais que o trem', 'Dizer que o total é 600 dólares', 'Dizer qual será o primeiro passo e o prazo, sem contrariar o texto'],
      sample: 'Hi Marcos, I think we should take the bus. The show ends at 10:15 p.m., but the last train leaves at 9:50 p.m., so the train cannot bring us home. The bus is slower, and it does not have a bathroom, but the driver waits for us. It costs 600 dollars, and we have 640. First, I will call Blue Line and confirm the bus before Wednesday. Then I will ask for the names of the friends, because we still have eight seats. I hope your son gets better soon!',
    },
  ],
}
