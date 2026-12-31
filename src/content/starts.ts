// As duas primeiras pistas de cada tarefa aberta: as partes do pedido e como começar cada uma em inglês, sem as palavras da resposta.
// `dia` + w (texto do dia), t1 e t2 (outra situação), m (mensagem) ou k (texto com tempo), depois `parte: começo`, separados por ` | `.
const lines = `
1w Seu nome: I'm | O que você faz: I'm a
1t1 Quem você é: I'm | Que é nova ali: I'm new | O que você faz: I'm a
1t2 Seu nome: I'm | De onde você é: I'm from | Como está: I'm
1m Dar as boas-vindas: Nice to | Quem você é: I'm
2w Apresentar alguém: This is | Falar mais dessa pessoa: He is… ou She is
2t1 Mostrar quem é: This is | Falar mais dela: She is
2t2 Dizer o que fazem: Theo and Mila are | Falar mais deles: They are
2m Quem está na foto: This is my | Como a pessoa é: She's… ou He's
3w O que você tem: I have | O que falta: I need… ou I don't have
3t1 O que há na sala: We have
3t2 O que você precisa: I need
3m O que você precisa: I need my | Como é a coisa: It is
4w Onde estão: There are | A pergunta: Are these
4t1 A pergunta: Is this | O quarto: Your room
4t2 O casaco: Your coat is
4m Como é a mala: My bag is | O que tem dentro: I have
5w Cada lugar em uma frase: The… is
5t1 Uma coisa só: The… is | Várias: The… are
5t2 O quarto: The room | O lado bom: but it is
5m O sistema: The app | A equipe: Our team
6w Onde está a chave: The key is | Mais um detalhe: The… is
6t1 Onde você está: I'm at | Onde está a caixa: The box
6t2 Onde você está: I'm at | Onde estão os bilhetes: The tickets
6m Onde está a chave: The key is | Onde você está: I'm
7w Quem você é: I'm | A sala: Is the meeting
7t1 Quem você é: I'm a | Onde você está: I'm in
7t2 Quem você é: I'm | Onde está: I'm at | O chapéu: My hat
7m Por que está aí: I'm here for | Onde você está: I'm at
8w Primeira ação: I… at | As outras: Then I
8t1 De manhã: On Saturday mornings, I | À noite: At night, I
8t2 Toda segunda: We… every Monday | Toda sexta: We… every
8m De manhã: I usually | À tarde: In the afternoon, I
9w Uma diferença: I…, but my | Outra diferença: She… ou He
9t1 A farmácia: The pharmacy | O banco: and the bank
9t2 O que ele faz: The app saves | Toda noite: and sends
9m Quando a pessoa trabalha: My… works | Como conversam: We talk
10w O que você não come: I don't | O que a outra pessoa não bebe: She doesn't… ou He doesn't
10t1 O que não mostra: The watch doesn't | O que mais não faz: and it
10t2 O que não tem: The apartment doesn't | O que vocês não servem: We don't
10m O que falta: The app doesn't | O que você quer: I want
11w O que você quer: I want to | As perguntas: Do you… e Does the course
11t1 A entrega: Do you | O preço: Does the price
11t2 Uma pergunta: Does she | A outra: Does she
11m Sobre você: I work… ou I have | As perguntas: Does the room… e How much
12w Lugar: Where is | Hora: When does | Pessoas: Who
12t1 Quando chega: When do you | Onde quer dormir: Where
12t2 Onde salva: Where do you | Quem usa: Who
12m Se você vai: Yes, I… ou Sorry, I | A hora: What time
13w O dia: I travel on | A saída: My bus leaves | A chegada: and arrives
13t1 O pedido: I need | Quando você pode: I'm free on
13t2 O convite: There is a | Começo e fim: It starts… and ends
13m Dia e hora: We can go on | Quantas pessoas: There are | A pergunta: When is… ou How much is
14w Confirmar: I want to | A que horas: I can arrive | O que vai levar: and I can bring
14t1 A sua resposta: I want to…, but | Quando pode: I'm free
14t2 O que está pronto: The new screen | O botão: and the button | O que falta: but the text
14m Se você vai: I'm free… ou I can't | O que leva: I can bring
15w Primeiro passo: Open | Os outros: Then
15t1 O documento: Bring | O balcão: Go to | O código: and show
15t2 O que fazer: Water | O que não fazer: Don't
15m O que fazer: First, | O que evitar: Don't
16w O que terminou: Yesterday I | Com quem falou: I talked
16t1 O que a equipe fez: Yesterday the team
16t2 O que você fez: On Saturday I | O cachorro: He
16m O que você fez: Last Sunday I | Como foi: It was
17w Aonde foi: Last month, I went | O que viu: We saw
17t1 As reuniões: Yesterday I went | O chefe: I saw | O almoço: I had
17t2 Aonde foi: On Sunday I went | O que viu: I saw | O café: and I had
17m Aonde foi: I went to… for | O que viu: I saw | Como terminou: So I
18w O que não aconteceu: The package didn't | O que você fez: I checked… ou I called | O que quer: I want
18t1 A tentativa: I tried to | O problema: but the website didn't | O e-mail: I didn't
18t2 O trem: The train didn't | Por isso: so I
18m O que aconteceu: The keyboard didn't | O que verificou: I checked | O que quer: Please send
19w Por que saiu: I left early because | As perguntas: Did the… e Did you
19t1 O show: Did you | A banda: Did the band | A volta: Did you get
19t2 O arquivo: Did you | O aviso: Did the program
19m Onde você foi: I went | O que não viu: but I didn't | A pergunta: Did you
20w O lugar: The restaurant was | As pessoas: The waiters were | O ponto negativo: The only problem was
20t1 A tela: The screen was | Os botões: The buttons | A internet: The internet
20t2 O prédio: My school was | Os professores: The teachers were
20m O bom: The… was | O problema: The only problem was
21w O começo: First, I | O meio: Then | O fim: In the end,
21t1 Primeiro: First, the screen | Depois: Then the | Por fim: Finally, I
21t2 Primeiro: First, I | Depois: Then I | Por fim: After that, I
21m O começo: At first, | O meio: Then | O fim: In the end,
22w O normal: I usually | Hoje: Today I'm
22t1 A fila: There is a | O cliente: A customer is | Você: and I'm
22t2 O normal: It usually | Hoje: but today the sun | Você: I'm
22m O que costuma fazer: I usually | O que faz agora: Right now I'm
23w Um plano: On Monday, I'm going to | O que não vai fazer: I'm not going to
23t1 A equipe: We're going to | Ana: Ana is going to | O logotipo: We're not
23t2 O seu plano: I'm going to | O seu irmão: My brother is | O convite: Do you
23m O que vai fazer: I'm going to | O que não vai fazer: I'm not
24w Uma tarefa: I'll…, by | A outra: I'll also
24t1 A carona: I'll drive | A hora: I'll leave at | O lugar: and wait for you
24t2 A conta: I'll check | A resposta: I'll send you
24m O que vai fazer: I'll take care | Quando avisa: I'll let you know
25w A reserva: I have a table | O pedido: Could you | O motivo: because
25t1 O que você quer: Could you | O que não quer: Please don't | O motivo: because
25t2 O pedido: Could you
25m O quarto: I'd like to | O outro pedido: Could you please
26w O que vai atrasar: I need more time | O motivo: because | A nova data: Can I… by
26t1 O motivo: I use paper because | O outro: and because
26t2 A regra: You can't… because | O outro motivo: and because
26m Se vai: I can't… ou I can | Por quê: because | O plano novo: Can we
27w O problema: The… is broken | O efeito: so you can't | O que vão fazer: We'll
27t1 A chuva: It's going to rain | O efeito: so the barbecue | O horário: We'll
27t2 O fato: Two programmers are | O efeito: so the new version
27m O que aconteceu: Your app sent me | O que causou: so I
28w O lado bom: The… is | O limite: but it | A sua opinião: I think
28t1 O lado bom: The room is | O lado ruim: but
28t2 O lado bom: The map app is | O lado ruim: but it uses
28m Um lado bom: The first job | Um lado ruim: but it | O que sugere: I think you
29w O primeiro: The… course costs | A comparação: It is cheaper than | A escolha: I recommend
29t1 O tempo: The bus is faster | O preço: but the bike
29t2 A escolha: I recommend | O preço: It costs | O espaço: and has
29m A comparação: … is cheaper than | A escolha: Take
30w O que já foi feito: Last week, I | O próximo passo: Next, I'm going to | O do seu amigo: and you
30t1 Ontem: Yesterday I | Hoje: This afternoon, I'm going to
30t2 O que já fizeram: On Monday we | O próximo passo: Next week we'll
31w O que há na casa: There are | O que há no bairro: There's a | O que não há: There isn't
31t1 O que há: There's a | O que não há: but there isn't
31t2 O que há: There are | Muitos: There are also a lot
31m O que há: There is… ou There isn't | O problema: The problem is | O pedido: Could you
32w O que já tem: We have enough | O que falta: We don't have enough | Quanto comprar: Please get
32t1 O espaço: How much | As pessoas: How many
32t2 O que basta: We have enough | O que falta: but we don't have | As pessoas: We need two more
32m Quanto comprar: Buy about | O que falta: We don't have | O que já tem: We have enough
33w O que ele tem de fazer: You have to | O motivo: because
33t1 Todos: Everyone has to | Os menores: People under 16
33t2 A senha: Your password has to | A troca: and you
33m Uma obrigação: You have to | O lembrete: Make sure
34w O que é proibido: You must not | O que não é necessário: You don't have to | O motivo: because
34t1 O que não precisa: You don't have to | O que não pode: but you must not
34t2 O que não pode: You must not | O que não precisa: You don't have to
34m A proibição: You must not | O que não é obrigatório: You don't have to
35w Um conselho: You should | O motivo: because | O que evitar: You shouldn't
35t1 O que ver: You should | O que evitar: You shouldn't
35t2 O conselho: You should | O motivo: because
35m O que tentar: I think you should | O que evitar: You shouldn't
36w Se chover: If it rains, we'll | Se fizer sol: If it's sunny, we'll | Até quando: We'll decide by
36t1 Se salvar: If you click | Se fechar: If you close
36t2 A condição: If you clean | O resultado: we'll
36m A sua escolha: I'd like | Se der certo: If you have…, I'll | Se não: If there isn't
37w O normal: You can keep the bike | A exceção: unless
37t1 O prazo: You can sign up | A exceção: unless
37t2 A chegada: I'll arrive | A exceção: unless
37m A decisão: Please | A condição: I don't need…, unless
38w Antes: Before you | Em ordem: First, …, then | Depois: After that,
38t1 O arroz: Wash… before | O sal: Add… after
38t2 As fotos: Save… before | A venda: Sell it only after
38m Antes do voo: Before you | Dentro do avião: After you
39w A comparação: The first… is … than | A escolha: I prefer | O motivo: because
39t1 A escolha: I'd choose | O preço: It's more expensive | O motivo: but you'll learn
39t2 A comparação: Monitor A is better | O motivo: because it has
39m A comparação: The Condor is … than | A escolha: I recommend | O motivo: because
40w Há quanto tempo: She has… for | Desde quando: She has lived… since | O fato com data: In 2010, she
40t1 O problema: The website has been | O trabalho: Our team has worked
40t2 A dor: I've had | A corrida: I haven't
40m Há quanto tempo: I've… for | Como começou: I started | Hoje: Today I
41w Sem data: I've | Com data: In 2017, I | O que nunca fez: I've never
41t1 Quantas vezes: I've been to | A última: The last time | A comida: The food
41t2 Sem data: I've trained | Com data: In 2022, I
41m O que você fez: In 2020, I | A crítica: Someone said | O que nunca aconteceu: I've never
42w O que está pronto: We've already | O que falta: We haven't | Sem solução: We still
42t1 Já corrigido: We've already | Ainda não: but we haven't | A equipe: We're still
42t2 O avião: The plane has | A mala: but my suitcase
42m O que está pronto: I've already | O que falta: I haven't
43w O ponto fraco: Although it's | O lado bom: I use it… ou I like it | Outro ponto fraco: However, it
43t1 Os críticos: Although the critics | A sua opinião: I recommend… because
43t2 O problema: The program is hard | A vantagem: However, it saves
43m O bom: I like | O problema: However, it | A recomendação: Try it if
44w Quem você procura: I'm looking for someone who | Outra característica: and who | O lugar ou a tarefa: The… is
44t1 Quem é: We're helping an older man who | Mais um dado: and who
44t2 O que você quer: I need a printer that | Mais um pedido: and
44m O que vai fazer: We need someone who can | Como precisa ser: a person who is
45w Uma condição: If you like…, stay | A outra: If you prefer | O motivo: because
45t1 Muitas malas: If you have | Economizar: If you want to
45t2 Vídeo grande: If the video is large, | Vídeo curto: If it's short,
45m De que depende: It depends on | Um caso: If they want | O outro: If they don't,
46w O assunto: Subject: Gift exchange | O que vai acontecer: We're going to | A ação e o prazo: Please… by
46t1 O assunto: Subject: | O problema: The payment screen | O pedido: Please
46t2 O assunto: Subject: | O aviso: The water will | O pedido: Please
46m A desculpa: I'm sorry I | Se você vai: I'm coming… ou I can't | O que vai levar: I'll bring
47w O serviço: I'd like to renovate | O orçamento: Could you send me | A restrição: I don't want to
47t1 A mudança: Could you move | O custo: Is there
47t2 O preço: Could you send me | A data: and tell me when
47m Os dois Rafael: Please add | O prazo: Could you… by | A pergunta: How long
48w O que você entendeu: Just to confirm, | Uma dúvida: Do you want | Outra: Are there
48t1 A confirmação: Just to confirm, | O prazo: and is the
48t2 A confirmação: Just to confirm, she | A comida: and she
48m O que foi decidido: Just to confirm, | O que está em aberto: We still need to | A pergunta: Did I
49w Antes: The day before, make sure | A ordem: Then | O cuidado: Don't
49t1 Quando: Before you travel, | O que conferir: make sure
49t2 Quando: Before updating | O que conferir: make sure
49m O que ter: Before you start, make sure you have | O passo: Then | O aviso: Be careful
50w Obrigatório: Your… is required | Opcional: The… is optional | Se faltar: If you leave
50t1 Obrigatório: Your… are | Opcional: Your… is
50t2 O problema: Your registration failed because | O apelido: The nickname
50m O que você acha: I don't think | O motivo: because | A sugestão: You could
51w O que você fez: I clicked… ou I added | O que esperava: I expected to | O que aconteceu: Instead,
51t1 O pedido: I ordered | O que veio: but I received
51t2 O que esperava: I clicked Print and expected | O que aconteceu: Instead,
51m O que devia acontecer: The alarm was supposed to | O que aconteceu: but it | O que tentou: I tried
52w O que foi feito: The front gate was | O que não foi: The… wasn't | O próximo passo: Next week,
52t1 A aula: Today's class was | O motivo: because the teacher | As tarefas: The homework was
52t2 O erro: The error | Os dados: No data
52m A sua opinião: I think | Onde deve ficar: It should be | O motivo: because
53w Um grupo: Visitors can | Só um grupo: Only teachers can | Para todos: Nobody can
53t1 Os ciclistas: Cyclists can | A ponte: but only
53t2 Ela: You can read | O financeiro: but only
53m O que não pode: You can't | O que pode: You can | O convite: Feel free
54w O pedido: Please write | O público: The guests are | As restrições: Don't… e Use
54t1 A sala: Please clean… without | A janela: and keep
54t2 A tradução: Translate… without | O tamanho: Use no more than
54m O disfarce: It must look like | O limite: Do not use | A pergunta: Before you write, ask me
55w Pronto: We've finished | Em andamento: We're | Bloqueado: We're waiting for
55t1 Pronto: The roof | O que falta: but we're | O prazo: They'll
55t2 Pronto: I've finished | O que falta: but I'm waiting
55m Pronto: The… is ready | O que falta: I'm still waiting | O problema: but the
56w O que você viu: The leaves are… ou The car makes | A hipótese: It might be | O que tentou: I've tried
56t1 A dúvida: I'm not sure why | As causas: He might
56t2 O fato: The website is slow | A hipótese: It might | O que falta: but I haven't
56m A sua: Mine is | A causa possível: It could be | O teste: Try to
57w A simpatia: I'm sorry about | As perguntas: What happens when… e Does the water | O motivo: This is important because
57t1 A caixa: What was | A etiqueta: What name
57t2 Uma pergunta: What happens when | A outra: Does the
57m A calma: Sorry to hear | As perguntas: What… e Do you see | O que pode mandar: Could you send
58w Como entrar: The key is | Se não funcionar: If that doesn't work, | O terceiro plano: Otherwise,
58t1 O ingresso: Show | Se falhar: If that fails,
58t2 O arquivo: Download | Se não der: Otherwise,
58m A regra: Water the plants | A exceção: except | Se der errado: If a plant
59w O combinado: You'll play | Quem faz o quê: My sister will… by | O que falta: Could you confirm
59t1 Você: I'll be | As chaves: Please bring | A confirmação: Could you
59t2 O teste: Igor, please | O resultado: and send
59m O preço: Yes, we | O pagamento: I'll send | O pedido: Can you confirm
60w Segurança: Please unplug | Os passos: First, …, then | Se nada mudar: If it still
60t1 Primeiro: If the scanner | Se continuar: If it still
60t2 Primeiro: Please refresh | Se continuar: If it's still
61w O agradecimento: Thank you for | O problema: The form you sent | O pedido: Would you mind
61t1 A recusa: Thank you, but unfortunately | O motivo: because | Outro dia: Would you like
61t2 O pedido: Would you mind | A urgência: as soon as
61m Mostrar que ouviu: I'm sorry you and | O que a loja faz: We'll send | Quando: It should arrive
62w A desculpa: I'm sorry about | A ação e o prazo: I'll put them… by | A pergunta: Could you tell me
62t1 A viagem: Could you let me know | A vaga: I was wondering if
62t2 A versão: Could you tell me which version | O erro: and whether
62m O agradecimento: Thank you for | A recusa: I'm afraid I can't | O que pode fazer: but I can
63w Quem perdeu: Lia lost | O que caiu: The bag fell | Quem está com raiva: Sara was angry because
63t1 O fato: A jaguar entered | Os alunos: The students were | O fim: Firefighters took
63t2 Os arquivos: Both files | O contrato: One of them,
63m O que o robô fazia: The robot was | O que vai mudar: From now on, we'll | O conselho: Please tell your mother
64w A pista: The coffee pot was | O que sugere: That suggests that | O que não sabe: I don't know if
64t1 O cinema: The movie theater has been | O cartaz: and there's a | O que sugere: That suggests
64t2 A pista: All the complaints came | O que sugere: That suggests | O que falta: but we still need to
64m O que você acha: It looks like | A pista: He put it | A ideia: Next time, you could
65w O sentido: “Actually” means | A sua frase: For example, | A confusão: It looks like the Portuguese word
65t1 O seu plano: I intend to | Todos: Everyone has to pretend
65t2 A correção: Actually, the system | Agora: We currently
65m O que queria dizer: I meant to say | A confusão: In Portuguese, “pretendo” | A situação: The page is
66w O começo: I decided to | O que descobriu: I found out that | O momento ruim: I almost gave up
66t1 O grupo: I found out about | A primeira semana: I almost | Agora: but now I
66t2 A causa: We found out | O pedido: Please don't give up
66m O que queria: I wanted to | O que deu errado: but | O que descobriu: Then I found out
67w Ligar: To turn on the phone, | Configurar: Then set up | Se der errado: If something goes wrong,
67t1 As caixas: Set up | O microfone: and don't turn on
67t2 Ligar: Turn on | A senha: Set up | No fim do dia: Turn it
67m Como investigar: First, look at | A hipótese: Maybe someone | A ajuda: If it still happens,
68w O que faria: If I had the money, I would | O que mudaria: People would | O risco: If the city didn't
68t1 A viagem: If I had three free months, I'd | Quem iria: and I'd take
68t2 A condição: If the server stopped | Os clientes: customers wouldn't | Vocês: and we would
68m O que faria: If I were you, I would | O que não faria: I wouldn't | O que já dá: For now, you can
69w A preferência: I'd rather | De que abre mão: even if | Quando mudaria: I would change my mind if
69t1 A preferência: I'd rather | O que aceita: even if | O motivo: because
69t2 A preferência: We'd rather | O que aceitam: even if | O motivo: because
69m O lugar: I'd choose | O ponto fraco: The bad part is | O conselho: You should
70w O que alega: The ad claims that | O que não prova: but it doesn't show | A recomendação: Before you pay, ask
70t1 O que ele alega: He claims that | Por que não prova: but he has never
70t2 O que alega: The company claims | O teste: but our test
71w A fonte: According to the article, | Um apoio: The researchers found | O limite: However, the study
71t1 A fonte: According to the fire department, | A recomendação: The note recommends
71t2 A fonte: According to the doctor, Grandma | O limite: but she has to
71m A ideia principal: In short, | Como parar: To stop it, you can | O toque pessoal: When this happens to me,
72w Em comum: Both guests say | Onde discordam: Anita loved…, while Gérson | Para quem serve: It's a good place for
72t1 Em comum: Both painters | A diferença: but only Aldo | O outro: The other one
72t2 Em comum: Both reports | A diferença: The first one…, while
72m Em comum: They both say | Por que discordam: Leo sits…, while Mia | O que não sabe: I'm not sure if
73w A posição: I think phones should | O motivo: because | O exemplo: For example, | O limite: However,
73t1 A posição: I think all adults | O motivo: because | O exemplo: For example,
73t2 A posição: I think we should | O motivo: because
73m A posição: In my opinion, you | O exemplo: For example, | O cuidado: But be careful
74w O que é justo: I agree that | A resposta: However, | O teste: Let's try
74t1 O que é justo: I agree that | O seu motivo: However, I
74t2 O que é justo: I agree that | A vantagem: but it prevents
74m A razão dele: It is true that | O seu argumento: but I | O exemplo: For example,
75w A apresentação: My name is | O pedido: I'm writing to ask | A confirmação: Could you please confirm
75t1 A notícia: Your sewing machine has | O horário: Please note that
75t2 A desculpa: I'm so sorry, but I | O motivo: I'm
75m O pedido: I would like to request | O motivo: because | O trabalho: Before I leave, I will
76w O que confirmar: I'd like to make sure that | Por que importa: This is important because | A pergunta: Could you tell me
76t1 A regra: Everyone brings a dish except | O seu caso: I'm coming from | A pergunta: Does that
76t2 A regra: All our services | A exceção: except | A volta: which
76m O que mudou: Our flight now leaves | O que continua: The time is still | O encontro: Let's meet
77w O que aconteceu: We left | O que deu errado: The car didn't | As perguntas: Did you… e What did
77t1 O trabalho: Did he | O lanche: Did he | O choro: Why did he
77t2 O servidor: Did you | A hora: What time did | O aviso: Did anyone
77m O sentido: The rule means that | A frase nova: You can't delete | O motivo: because
78w A conta: A day pass costs…, so four days | A escolha: I recommend | A taxa: Be careful: if you
78t1 O plano A: Plan A includes up to | O plano B: while plan B
78t2 O preço: The boat costs | O limite: for up to | O combustível: Fuel
78m O preço: The plan costs… per | O que não inclui: It doesn't include | A sugestão: I suggest
79w Quem pode: Ingrid, you can take part because | Quem não pode: Fausto, you can't | A condição: Júlia, you can…, but only if
79t1 As quadras: Not all | A coberta: and only
79t2 O que podem: We can use | O que não podem: but not on | A condição: and only with
79m A resposta: I'm afraid you can't | A regra: You can only get | A alternativa: However, you can
80w O começo: On Sunday night, Theo | Depois: The next day, | O que não se sabe: We still don't know
80t1 Primeiro: First, I | Depois: After that, I | Por fim: Three hours later,
80t2 Primeiro: The customer wrote | Depois: and we | O fim: but he canceled before
80m Onde ficou: My bag stayed | Depois: First, I…, then | O fim: In the end,
81w O primeiro passo: First, touch | O que ela vai ver: You'll see | Se errar: If you make a mistake,
81t1 O começo: Put | Os outros: Then | O último: Finally,
81t2 As teclas: Press | A imagem: Then look for
81m Antes: Before the lesson, | O primeiro passo: Start with | O que evitar: Don't
82w O objetivo: The goal is to | Um comportamento: When a family…, show | O limite: Don't
82t1 O pedido: Could you write | O limite: but don't mention | Como saber: It's ready when
82t2 Sem resultado: When there are no results, | O tempo: The search must
82m O que mostra: The screen should show | Quem usa: The people using it | A regra: Don't
83w O que aceita: I'm happy to | A mudança: However, could we…, because | A data: I can send the cover
83t1 O motivo: It's going to rain | A proposta: How about… instead of | A pergunta: Is that
83t2 A troca: We could build… instead of | A pergunta: Would that
83m O que aconteceu: My bus is | As opções: We could…, or | O prazo: Please answer by
84w As rosas: The roses can | O limoeiro: The lemon tree must | A solução: If you want, we can
84t1 O prazo: You can cancel within | O dinheiro: and get | A exceção: except for
84t2 O prazo: Our support team answers within | A exceção: except on | O feriado: when you will
84m Os preços: On those nights, a child pays | A regra normal: Children usually… except | O que levar: Please bring
85w Mostrar que leu: I'm sorry that | As perguntas: Which… e What happens when | O motivo: I need this because
85t1 A tinta: Could you tell me whether | O começo: and when
85t2 O aparelho: Which phone | A tela: and what do you see
85m A calma: I'll help you | As perguntas: Which…, When… e What | O teste: While I look, try
86w A escolha: I recommend Option | Os fatos: because…, and | A objeção: Some of you may think that
86t1 A escolha: I recommend | Os dois fatos: because it has… and
86t2 A escolha: I recommend delaying | Os dois fatos: because we still have… and
86m A escolha: I recommend | O motivo: because | Os outros: The fish restaurant is
87w Quem e o quê: The owner of… called | A mudança: We can't…, so | A nova data: We're going to… on
87t1 Quem e quando: When the gardener comes, | O que entregar: give him the | O que não: Please don't
87t2 Quem e o quê: The… team needs | O prazo: by
87m A sua opinião: I think | O que tirar: Take out | A versão nova: You could write
88w Um pedido: You can change | A promessa: I'll… by | A pergunta: Could you tell me
88t1 O linho: I accept | O endereço: The new address | O recibo: I'll send
88t2 O almoço: Yes, I'm | A sobremesa: and I'll bring | O cachorro: How big
88m A desculpa: I'm very sorry | O combinado: As we agreed, a driver will | O que ele faz: Please
89w A rotina: Before opening | A exceção: except | A hipótese: It might | O pedido: Please… by
89t1 A comida: Please feed | O remédio: Give him… before | A porta: Don't let
89t2 O problema: Yesterday's backup | O que já fez: I've already | A causa: but I don't know | O pedido: Could you check
5k Cada coisa em uma frase: The… is
12k O horário: The class… starts at | O que não precisam: Children don't
19k O pacote: I got | O que não fez: but I didn't | A pergunta: Are you
26k Se você vai: I'm going | O lugar no carro: Can I | O que vai levar: I'll
33k O prazo: You have to | O preço: but you don't have to
40k Há quanto tempo: I've lived | O que quer: I'd like to | A pergunta: How much
47k O orçamento: Could you send me | O prazo: How many days
54k O pedido: Could you | O que não muda: Please keep | O limite: and use no more than
61k O agradecimento: Thank you | A recusa: I'm afraid I | Outro dia: Would
68k A ideia: If I had | O motivo: because
74k O limite: I agree that | A vantagem: However,
82k O pedido: Write a | O que proíbe: Do not | O aviso: Show a… when
89k Primeiro: Ring | Depois: After you
70m A dúvida: I don't think | O problema: They don't say | O que fazer: Before you buy it,
89m A lembrança: I remember when | O agradecimento: Thank you for | O recado: I hope you
`
const quoted = (s: string) => s.split(/… (e|ou) /).map((x, i) => i % 2 ? x : `“${x}…”`).join(' ')
const low = (s: string) => /^Ana\b/.test(s) ? s : s[0]!.toLowerCase() + s.slice(1)
/** [o que escrever, em português; como começar cada parte, em inglês]. O inglês fica para a segunda pista: a primeira ainda deixa a pessoa lembrar sozinha. */
export const starts = new Map(lines.trim().split('\n').map((l) => {
  const at = l.indexOf(' '), parts = l.slice(at + 1).split(' | ').map((part) => { const cut = part.indexOf(': '); return [part.slice(0, cut), quoted(part.slice(cut + 2))] as const })
  return [l.slice(0, at), [`Escreva${parts.length > 1 ? ' cada parte' : ''}: ${parts.map(([pt]) => low(pt)).join('; ')}.`, parts.map(([pt, en]) => `${pt}: ${en}.`).join(' ')] as const]
}))
