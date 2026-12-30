// Reserva para falha técnica (GUIA, item 5): mesmo desenho dos formulários originais. Nunca aparece em treino.
// shortcut: duas reposições para nove marcos, escrever mais se um piloto real consumir as duas
type Core = { id: string; band: 1 | 2 | 3; kind: 'read_fact' | 'read_meaning' | 'transform' | 'compose'; source: string | null; instruction: string; facts: string[]; exampleEn: string | null }
const NEG = 'Negue a frase mantendo a pessoa, o tempo e o sentido do verbo.'
const PAST = 'Reescreva no passado simples e acrescente yesterday.'
const IF = 'Una a condição e o resultado com if, mantendo o sentido.'
const form = (f: string, rows: [Core['kind'], string | null, string, string[], string | null][]): Core[] =>
  rows.map(([kind, source, instruction, facts, exampleEn], i) => ({ id: `${f}-B${Math.floor(i / 4) + 1}-${(i % 4) + 1}`, band: (Math.floor(i / 4) + 1) as 1 | 2 | 3, kind, source, instruction, facts, exampleEn }))

export const spareCore: Core[][] = [
  form('PS1', [
    ['read_fact', 'The farm has three horses and eleven sheep.', 'Quantas ovelhas há na fazenda?', ['11'], null],
    ['read_meaning', 'The scissors are in the blue cup. Please give them to Nina.', 'Onde está a tesoura e quem deve recebê-la?', ['No copo azul', 'Nina'], null],
    ['transform', 'I wear a tie.', NEG, ['Negar que a pessoa usa gravata, no presente'], "I don't wear a tie."],
    ['compose', null, 'Escreva em inglês. Você é Caio e toca bateria.', ['Apresentar-se como Caio', 'Dizer que toca bateria'], "I'm Caio. I play the drums."],
    ['read_fact', 'The choir now practices on floor 6. It used to practice on floor 3.', 'Em que andar o coral ensaia hoje?', ['6'], null],
    ['read_meaning', 'The elevator is out of service. Take the stairs or ask the guard for help with heavy bags.', 'Qual é o problema e o que fazer com malas pesadas?', ['O elevador não funciona', 'Pedir ajuda ao segurança'], null],
    ['transform', 'I paint the fence.', PAST, ['Pintar a cerca, no passado, com yesterday'], 'I painted the fence yesterday.'],
    ['compose', null, 'Escreva em inglês. A blusa chegou manchada. Peça outra.', ['Dizer que a blusa chegou manchada', 'Pedir outra blusa'], 'The blouse arrived with a stain. Could you send another one?'],
    ['read_fact', 'Each member can invite two friends per month. Tess has invited one friend this month.', 'Quantos amigos Tess ainda pode convidar neste mês?', ['1'], null],
    ['read_meaning', 'Books can be renewed by phone unless another reader is waiting. Someone is waiting for the book Omar has.', 'Omar pode renovar o livro? Por quê?', ['Não pode renovar', 'Outra pessoa está esperando o livro'], null],
    ['transform', 'The snow melts. We will plant the seeds.', IF, ['A condição é a neve derreter', 'O resultado é plantar as sementes'], "If the snow melts, we'll plant the seeds."],
    ['compose', null, 'Escreva em inglês. A mochila A é impermeável. B tem mais bolsos. Escolha para uma trilha com chuva e cite a perda.', ['Escolher a mochila A', 'Justificar com a chuva ou a proteção contra água', 'Citar que ela tem menos bolsos'], "I'd take A because it's waterproof, although it has fewer pockets."],
  ]),
  form('PS2', [
    ['read_fact', 'The bakery sold twelve pies and four cakes this morning.', 'Quantos bolos a padaria vendeu de manhã?', ['4'], null],
    ['read_meaning', 'My umbrella is behind the sofa. Please hang it near the stairs.', 'Onde está o guarda-chuva e onde pendurá-lo?', ['Atrás do sofá', 'Perto da escada'], null],
    ['transform', 'I grow tomatoes.', NEG, ['Negar que a pessoa planta tomates, no presente'], "I don't grow tomatoes."],
    ['compose', null, 'Escreva em inglês. Você é Nara e conserta relógios.', ['Apresentar-se como Nara', 'Dizer que conserta relógios'], "I'm Nara. I repair watches."],
    ['read_fact', 'The boat trip lasted 50 minutes last year. This summer it lasts 40 minutes.', 'Quantos minutos dura o passeio neste verão?', ['40'], null],
    ['read_meaning', 'The gym showers have no hot water. Members can shower at the pool building or get a free day pass for Sunday.', 'Qual é o problema e onde é possível tomar banho?', ['Falta água quente nos chuveiros da academia', 'No prédio da piscina'], null],
    ['transform', 'I park near the lake.', PAST, ['Estacionar perto do lago, no passado, com yesterday'], 'I parked near the lake yesterday.'],
    ['compose', null, 'Escreva em inglês. A chave do quarto não abre a porta. Peça outra chave.', ['Dizer que a chave não abre a porta', 'Pedir outra chave'], "My room key doesn't open the door. Could I have another one?"],
    ['read_fact', 'A family card admits four people. The Lima family has six members and one card.', 'Quantas pessoas da família precisam de outra entrada?', ['2'], null],
    ['read_meaning', 'Volunteers may take photos of the animals, but posting them requires approval from the shelter. Bea has photos and no approval.', 'O que Bea já pode fazer e o que falta para publicar?', ['Pode fotografar os animais', 'Falta a aprovação do abrigo'], null],
    ['transform', 'The road is blocked. We will take the boat.', IF, ['A condição é a estrada estar bloqueada', 'O resultado é ir de barco'], "If the road is blocked, we'll take the boat."],
    ['compose', null, 'Escreva em inglês. O restaurante A tem mesas ao ar livre. B é mais barato. Escolha para quem leva um cachorro e cite o custo.', ['Escolher o restaurante A', 'Justificar com as mesas ao ar livre ou o cachorro', 'Citar que ele custa mais'], "I'd choose A because you can sit outside with the dog, but it's more expensive."],
  ]),
]

const spareCase = (id: string, category: string, passage: string, question: string, criticalFacts: string[], task: string, writeFacts: string[], sampleAnswer: string) =>
  ({ id, category, readPublic: { passage, question }, writePublic: { task }, private: { criticalFacts, sampleAnswer }, writeFacts })
export const spareCases = [
  spareCase('CASES1', 'agenda', 'The pottery lesson is on Saturday at two, in the garden room. If it rains, we will use the kitchen. Bring an old shirt.', 'Quando é a aula e onde ela será se chover?', ['Sábado às duas', 'Na cozinha se chover'], 'Confirme dia e hora e pergunte onde deixar o carro.', ['Confirmar sábado às duas', 'Perguntar onde estacionar'], "I'll be there on Saturday at two. Where can I park?"),
  spareCase('CASES2', 'suporte', 'The lamp I bought turns on, but it goes off after a few seconds. I have already changed the bulb.', 'O que acontece com a luminária e o que a pessoa já tentou?', ['Acende e apaga depois de alguns segundos', 'Já trocou a lâmpada'], 'Reconheça o problema e pergunte se acontece em outra tomada. Não peça para trocar a lâmpada.', ['Reconhecer que a luminária apaga sozinha', 'Perguntar se acontece em outra tomada'], "I'm sorry your lamp keeps going off. Does it also happen with a different outlet?"),
  spareCase('CASES3', 'instrucoes', 'Wash the rice before cooking it. Brown rice needs forty minutes. White rice needs only fifteen.', 'O que fazer antes de cozinhar e quanto tempo leva o arroz integral?', ['Lavar o arroz', 'Quarenta minutos para o integral'], 'Explique a alguém como preparar arroz branco, incluindo o tempo.', ['Lavar o arroz antes', 'Cozinhar o branco por quinze minutos'], 'Wash the rice first. Then cook the white rice for fifteen minutes.'),
  spareCase('CASES4', 'decisao', 'The morning class has six students and no homework. The evening class has twenty students, and the teacher gives weekly exercises.', 'Qual turma é menor e qual delas tem exercícios semanais?', ['A turma da manhã é menor', 'A turma da noite tem exercícios semanais'], 'Recomende uma turma para quem quer praticar em casa e cite a desvantagem.', ['Recomendar a turma da noite', 'Justificar com os exercícios semanais', 'Citar que a turma é maior'], 'I recommend the evening class because it has weekly exercises, but the group is much larger.'),
]
