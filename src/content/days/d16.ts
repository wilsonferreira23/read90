import type { DayText } from '../authoring.ts'

export const days: DayText[] = [
  {
    d: 16,
    h: ['As ações já terminaram. Que marca de tempo mostra isso?', 'Os verbos desta lição são regulares. A mudança fica no fim do verbo.'],
    ex: 'Verbos regulares ganham -ed no passado, para todas as pessoas: I called, she called. O verbo em -e só recebe -d.',
    a: {
      c: 'diário de ontem', p: 'Yesterday was a good day. I finished my report at noon and emailed it to my manager. In the afternoon, I cleaned the garage and talked to my brother on the phone. I cooked dinner at eight. I planned to study too, but I watched a movie instead.',
      q: [
        { q: 'O que a pessoa fez com o relatório depois de terminar?', o: ['Mandou por e-mail', 'Imprimiu', 'Entregou em mãos'], e: 'I finished my report at noon and emailed it to my manager.' },
        { q: 'Com quem a pessoa conversou e como?', f: ['Com o irmão', 'Por telefone'], x: 'Conversou com o irmão por telefone.', e: 'I cleaned the garage and talked to my brother on the phone.' },
        { q: 'Que plano não aconteceu e o que a pessoa fez no lugar?', i: 1, f: ['Não estudou', 'Assistiu a um filme'], x: 'Ela queria estudar, mas acabou vendo um filme.', e: 'I planned to study too, but I watched a movie instead.' },
      ],
    },
    b: {
      c: 'horta comunitária', p: 'On Saturday, twelve neighbors worked in the garden. The children watered the plants, and Mr. Reis repaired the old fence. We planted carrots and beans near the wall. At the end, everyone tasted a soup that Lúcia cooked.',
      q: [
        { q: 'Quem consertou a cerca?', o: ['O senhor Reis', 'As crianças', 'Lúcia'], e: 'The children watered the plants, and Mr. Reis repaired the old fence.' },
        { q: 'O que o grupo plantou e em que lugar?', f: ['Cenouras e feijão', 'Perto do muro'], x: 'Plantaram cenoura e feijão perto do muro.', e: 'We planted carrots and beans near the wall.' },
      ],
    },
    cl: [
      ['gap', 'We ___ the kitchen last night.', 'cleaned', 'clean', 'cleaning'],
      ['gap', 'She ___ to Porto in 2019.', 'moved', 'moves', 'move'],
      ['fix', 'Yesterday I call my mother.', 'Yesterday I called my mother.'],
      ['turn', 'Passe para o passado e troque today por last week.', 'They wash the car today.', 'They washed the car last week.'],
    ],
    tl: [['Ontem trabalhei em casa.', 'Yesterday I worked from home.', 'I worked from home yesterday.', 'I worked at home yesterday.'], ['Ela ajudou a vizinha no domingo.', 'She helped her neighbor on Sunday.', 'She helped the neighbor on Sunday.']],
    w: { c: 'fim do dia', i: 'Conte a um colega o que você terminou ontem. Cite três ações encerradas e uma pessoa com quem falou.', f: ['Citar três ações encerradas', 'Citar uma pessoa com quem falou'], x: ['Yesterday I finished two important tasks. In the morning, I updated the price list and checked all the numbers. After lunch, I called Renata and we discussed the new catalog. She liked the colors, but she asked for bigger photos. At five, I closed my computer and walked home. I was tired but happy.'] },
    t: [
      { c: 'técnico · equipe', i: 'Escreva uma nota curta: ontem a equipe testou o site, corrigiu dois links e ligou para o cliente.', f: ['Testou o site', 'Corrigiu dois links', 'Ligou para o cliente'], x: ['Yesterday the team tested the website, fixed two links and called the client.'] },
      { c: 'cuidar de um cachorro', i: 'Você cuidou do cachorro de uma amiga no sábado. Conte que passeou com ele, que lavou a tigela e que ele brincou no parque.', f: ['Passeou com o cachorro', 'Lavou a tigela', 'O cachorro brincou no parque'], x: ['On Saturday I walked your dog and washed his bowl. He played in the park.'] },
    ],
  },
  {
    d: 17,
    h: ['A ação já terminou. Pense no que aconteceu, e não no que acontece sempre.', 'Estes três verbos não aceitam -ed. Cada um tem uma forma própria no passado.'],
    ex: 'Went, saw e had são irregulares e valem para todas as pessoas. Had também aparece em had lunch e had coffee.',
    a: {
      c: 'escritório', p: 'Yesterday, I went to the office to pick up my laptop. The office was closed, so I called Ana. She told me to come back on Friday. On the way home, I saw a new coffee shop and had a sandwich there.',
      q: [
        { q: 'Por que a pessoa telefonou para Ana?', f: ['O escritório estava fechado'], x: 'Porque o escritório estava fechado.', e: 'The office was closed, so I called Ana.' },
        { q: 'Quando a pessoa deve voltar ao escritório?', o: ['Na sexta-feira', 'Amanhã', 'Na segunda-feira'], e: 'She told me to come back on Friday.' },
        { q: 'A pessoa conseguiu pegar o notebook ontem? Que trecho sustenta sua resposta?', i: 1, f: ['Não conseguiu, porque o escritório estava fechado'], x: 'Não. O escritório estava fechado e Ana pediu para voltar na sexta.', e: 'She told me to come back on Friday.' },
      ],
    },
    b: {
      c: 'passeio', p: 'Last Sunday, my cousins and I went to an island near Paraty. We took a small boat at nine. From the boat, we saw two dolphins and a lot of birds. We had fish and rice for lunch on the beach. Clara had a headache, so she went back early with my aunt. The rest of us stayed until five.',
      q: [
        { q: 'O que o grupo viu do barco?', o: ['Golfinhos e pássaros', 'Uma baleia', 'Peixes e tartarugas'], e: 'From the boat, we saw two dolphins and a lot of birds.' },
        { q: 'Por que Clara voltou antes e com quem ela foi?', f: ['Estava com dor de cabeça', 'Voltou com a tia de quem escreve'], x: 'Ela teve dor de cabeça e voltou com a tia.', e: 'Clara had a headache, so she went back early with my aunt.' },
        { q: 'O que o grupo comeu no almoço?', o: ['Peixe com arroz', 'Sanduíches', 'Frango com salada'], e: 'We had fish and rice for lunch on the beach.' },
      ],
    },
    cl: [
      ['gap', 'Last night we ___ to a concert.', 'went', 'goed', 'go'],
      ['gap', 'I ___ your brother at the bank yesterday.', 'saw', 'seen', 'see'],
      ['fix', 'She haved breakfast at six.', 'She had breakfast at six.'],
      ['turn', 'Conte a mesma coisa sobre ontem, com yesterday no fim.', 'They go to the gym.', 'They went to the gym yesterday.'],
    ],
    tl: [['Ontem fui ao escritório.', 'I went to the office yesterday.', 'Yesterday I went to the office.', 'Yesterday, I went to the office.'], ['No sábado, fomos ao mercado.', 'On Saturday, we went to the market.', 'We went to the market on Saturday.', 'We went to the supermarket on Saturday.']],
    w: { c: 'passeio', i: 'Conte um passeio que você fez, real ou inventado. Diga aonde foi, o que viu e o que comeu ou bebeu.', f: ['Dizer aonde foi', 'Dizer o que viu', 'Dizer o que comeu ou bebeu'], x: ['Last month, I went to Ouro Preto with two friends. We walked for hours and saw beautiful old churches. In the main square, we saw a small orchestra, and the music was great. At noon we had beans, rice and pork at a family restaurant. In the evening, we had hot chocolate because it was cold. I took a lot of photos and slept on the bus home.'] },
    t: [
      { c: 'dia de trabalho', i: 'Descreva seu dia de trabalho de ontem a um amigo: você foi a duas reuniões, viu o novo chefe e almoçou tarde.', f: ['Foi a duas reuniões', 'Viu o novo chefe', 'Almoçou tarde'], x: ['Yesterday I went to two meetings and saw my new boss. I had lunch very late.'] },
      { c: 'visita à família', i: 'Escreva à sua irmã: no domingo você foi à casa da avó, viu fotos antigas e tomou café com ela.', f: ['Foi à casa da avó no domingo', 'Viu fotos antigas', 'Tomou café com a avó'], x: ["On Sunday I went to Grandma's house. I saw some old photos and had coffee with her."] },
    ],
  },
]
