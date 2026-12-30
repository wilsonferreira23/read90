import type { CatalogItem, MethodPairTemplate, MethodTarget, Modality } from '../domain/types.ts'
import { difficultyOf, make, readHints } from './build.ts'
import { skillRows } from './import.ts'
import { cap, hash, variants } from './util.ts'

const ASSESSMENT = new Set([14, 21, 30, 45, 60, 75])
/** Duas faixas curriculares: cada uma comporta mais de 20 pares, o mínimo do protocolo. */
const bandOf = (day: number) => (day <= 45 ? 'dias-08-45' : 'dias-46-75')
const eligible = Array.from({ length: 68 }, (_, i) => i + 8).filter((d) => !ASSESSMENT.has(d))

// ---------- WRITE: um verbo dentro de um padrão gramatical ----------
type P = [en: string, pt: string]
type Verb = { v: string; past: string; pp: string; ing: string; inf: string; eu: string; eu1: string; ele1: string; o: [P, P, P, P] }
/** o: alvo do treino, objeto do modelo B, verificação de 7–14 dias, verificação de 30 dias. */
function verb(en: string, inf: string, o: [P, P, P, P], x: Partial<Verb> = {}): Verb {
  const [v, past, pp] = en.split('/') as [string, string?, string?]
  const reg = v.endsWith('e') ? `${v}d` : `${v}ed`
  const stem = inf.slice(0, -2), ar = inf.endsWith('ar'), soft = stem.endsWith('g') ? `${stem}u` : stem.endsWith('c') ? `${stem.slice(0, -1)}qu` : stem.endsWith('ç') ? `${stem.slice(0, -1)}c` : stem
  return { v, past: past ?? reg, pp: pp ?? past ?? reg, ing: v.endsWith('e') ? `${v.slice(0, -1)}ing` : `${v}ing`, inf, eu: `${stem}o`, eu1: ar ? `${soft}ei` : `${stem}i`, ele1: ar ? `${stem}ou` : inf.endsWith('er') ? `${stem}eu` : `${stem}iu`, o, ...x }
}
const V: Verb[] = [
  verb('send/sent', 'enviar', [['the invitation', 'o convite'], ['the photos', 'as fotos'], ['the report', 'o relatório'], ['the contract', 'o contrato']]),
  verb('open', 'abrir', [['the window', 'a janela'], ['the box', 'a caixa'], ['the file', 'o arquivo'], ['the gate', 'o portão']]),
  verb('check', 'conferir', [['the address', 'o endereço'], ['the oven', 'o forno'], ['the list', 'a lista'], ['the calendar', 'o calendário']], { eu: 'confiro' }),
  verb('wash', 'lavar', [['the car', 'o carro'], ['the towels', 'as toalhas'], ['the uniform', 'o uniforme'], ['the fruit', 'a fruta']]),
  verb('call', 'chamar', [['the doctor', 'o médico'], ['a taxi', 'um táxi'], ['the manager', 'o gerente'], ['the vet', 'o veterinário']]),
  verb('print', 'imprimir', [['the map', 'o mapa'], ['the tickets', 'os ingressos'], ['the form', 'o formulário'], ['the menu', 'o cardápio']]),
  verb('sell/sold', 'vender', [['the bike', 'a bicicleta'], ['the piano', 'o piano'], ['the old printer', 'a impressora antiga'], ['the tent', 'a barraca']]),
  verb('close', 'fechar', [['the garage', 'a garagem'], ['the curtains', 'as cortinas'], ['the account', 'a conta'], ['the kitchen', 'a cozinha']]),
  verb('bring/brought', 'trazer', [['the umbrella', 'o guarda-chuva'], ['the dessert', 'a sobremesa'], ['the documents', 'os documentos'], ['the ball', 'a bola']], { eu: 'trago', eu1: 'trouxe', ele1: 'trouxe' }),
  verb('sign', 'assinar', [['the letter', 'a carta'], ['the card', 'o cartão'], ['the agreement', 'o acordo'], ['the receipt', 'o recibo']]),
  verb('water', 'regar', [['the plants', 'as plantas'], ['the roses', 'as rosas'], ['the vegetables', 'as verduras'], ['the trees', 'as árvores']]),
  verb('repair', 'consertar', [['the chair', 'a cadeira'], ['the radio', 'o rádio'], ['the elevator', 'o elevador'], ['the fence', 'a cerca']]),
  verb('read/read', 'ler', [['the instructions', 'as instruções'], ['the poem', 'o poema'], ['the message', 'a mensagem'], ['the warning', 'o aviso']], { eu: 'leio', eu1: 'li', ele1: 'leu' }),
  verb('move', 'mover', [['the sofa', 'o sofá'], ['the lamp', 'a luminária'], ['the boxes', 'as caixas'], ['the truck', 'o caminhão']]),
  verb('invite', 'convidar', [['the neighbors', 'os vizinhos'], ['the teacher', 'o professor'], ['the client', 'o cliente'], ['the band', 'a banda']]),
  verb('paint', 'pintar', [['the door', 'a porta'], ['the bench', 'o banco'], ['the sign', 'a placa'], ['the ceiling', 'o teto']]),
  verb('copy/copied', 'copiar', [['the recipe', 'a receita'], ['the address', 'o endereço'], ['the spreadsheet', 'a planilha'], ['the key', 'a chave']], { ing: 'copying' }),
  verb('hide/hid/hidden', 'esconder', [['the present', 'o presente'], ['the chocolate', 'o chocolate'], ['the password', 'a senha'], ['the cable', 'o cabo']]),
  verb('count', 'contar', [['the chairs', 'as cadeiras'], ['the coins', 'as moedas'], ['the boxes', 'as caixas'], ['the votes', 'os votos']]),
  verb('delete', 'apagar', [['the video', 'o vídeo'], ['the message', 'a mensagem'], ['the old folder', 'a pasta antiga'], ['the contact', 'o contato']]),
  verb('taste', 'provar', [['the soup', 'a sopa'], ['the cheese', 'o queijo'], ['the sauce', 'o molho'], ['the cake', 'o bolo']]),
  verb('lock', 'trancar', [['the front door', 'a porta da frente'], ['the bike', 'a bicicleta'], ['the office', 'o escritório'], ['the drawer', 'a gaveta']]),
  verb('return', 'devolver', [['the book', 'o livro'], ['the ladder', 'a escada'], ['the laptop', 'o notebook'], ['the costume', 'a fantasia']]),
  verb('record', 'gravar', [['the song', 'a música'], ['the interview', 'a entrevista'], ['the meeting', 'a reunião'], ['the class', 'a aula']]),
  verb('empty/emptied', 'esvaziar', [['the fridge', 'a geladeira'], ['the bucket', 'o balde'], ['the shelf', 'a estante'], ['the tank', 'o tanque']], { ing: 'emptying' }),
  verb('test', 'testar', [['the microphone', 'o microfone'], ['the alarm', 'o alarme'], ['the new version', 'a versão nova'], ['the brakes', 'os freios']]),
  verb('choose/chose/chosen', 'escolher', [['the color', 'a cor'], ['the movie', 'o filme'], ['the supplier', 'o fornecedor'], ['the hotel', 'o hotel']]),
  verb('fill', 'encher', [['the bottle', 'a garrafa'], ['the pool', 'a piscina'], ['the tank', 'o tanque'], ['the basket', 'a cesta']]),
  verb('cut/cut', 'cortar', [['the bread', 'o pão'], ['the ribbon', 'a fita'], ['the budget', 'o orçamento'], ['the grass', 'a grama']], { ing: 'cutting' }),
  verb('change', 'trocar', [['the light bulb', 'a lâmpada'], ['the sheets', 'os lençóis'], ['the battery', 'a bateria'], ['the tire', 'o pneu']]),
  verb('measure', 'medir', [['the table', 'a mesa'], ['the wall', 'a parede'], ['the room', 'a sala'], ['the fabric', 'o tecido']], { eu: 'meço' }),
  verb('carry/carried', 'carregar', [['the suitcase', 'a mala'], ['the groceries', 'as compras'], ['the equipment', 'o equipamento'], ['the chairs', 'as cadeiras']], { ing: 'carrying' }),
  verb('cover', 'cobrir', [['the food', 'a comida'], ['the pool', 'a piscina'], ['the machine', 'a máquina'], ['the sofa', 'o sofá']], { eu: 'cubro' }),
  verb('cancel/canceled', 'cancelar', [['the trip', 'a viagem'], ['the class', 'a aula'], ['the subscription', 'a assinatura'], ['the reservation', 'a reserva']], { ing: 'canceling' }),
  verb('hang/hung', 'pendurar', [['the picture', 'o quadro'], ['the wet clothes', 'as roupas molhadas'], ['the poster', 'o cartaz'], ['the lights', 'as luzes']]),
  verb('show/showed/shown', 'mostrar', [['the photos', 'as fotos'], ['the garden', 'o jardim'], ['the results', 'os resultados'], ['the passport', 'o passaporte']]),
  verb('translate', 'traduzir', [['the letter', 'a carta'], ['the menu', 'o cardápio'], ['the manual', 'o manual'], ['the lyrics', 'a letra da música']]),
  verb('fold', 'dobrar', [['the shirts', 'as camisas'], ['the blanket', 'o cobertor'], ['the brochure', 'o folheto'], ['the map', 'o mapa']]),
  verb('pack', 'embalar', [['the glasses', 'os copos'], ['the gifts', 'os presentes'], ['the order', 'o pedido'], ['the cookies', 'os biscoitos']]),
  verb('update', 'atualizar', [['the phone', 'o celular'], ['the list', 'a lista'], ['the price', 'o preço'], ['the profile', 'o perfil']]),
]
const WEEKLY = new Set(['water', 'wash', 'update', 'empty', 'send', 'check'])
type Pattern = { id: string; from: number; use: string; hint: string; train: (v: Verb, o: P) => P; probe: (v: Verb, o: P) => P; probe30: (v: Verb, o: P) => P; skill: number }
const PATTERNS: Pattern[] = [
  { id: 'habit', from: 8, skill: 8, use: 'Use o presente simples com every week.', hint: 'É algo que se repete toda semana.', train: (v, [e, p]) => [`I ${v.v} ${e} every week.`, `Eu ${v.eu} ${p} toda semana.`], probe: (v, [e, p]) => [`We ${v.v} ${e} every week.`, `Conte a um colega novo o que a sua equipe faz toda semana: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`My friends ${v.v} ${e} every week.`, `Diga que seus amigos fazem isto toda semana: ${v.inf} ${p}.`] },
  { id: 'dont', from: 10, skill: 10, use: 'Use do not ou don’t.', hint: 'A frase nega algo que vale no presente.', train: (v, [e, p]) => [`I don't ${v.v} ${e}.`, `Eu não ${v.eu} ${p}.`], probe: (v, [e, p]) => [`We don't ${v.v} ${e}.`, `Diga ao seu chefe que a sua equipe não tem esta tarefa: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`They don't ${v.v} ${e}.`, `Diga que eles não têm o costume de ${v.inf} ${p}.`] },
  { id: 'past', from: 16, skill: 16, use: 'Use o passado simples.', hint: 'A ação terminou ontem.', train: (v, [e, p]) => [`Yesterday I ${v.past} ${e}.`, `Ontem eu ${v.eu1} ${p}.`], probe: (v, [e, p]) => [`The team ${v.past} ${e} yesterday.`, `Avise ao gerente que a equipe ${v.ele1} ${p} ontem.`], probe30: (v, [e, p]) => [`My brother ${v.past} ${e} on Sunday.`, `Conte a uma amiga que seu irmão ${v.ele1} ${p} no domingo.`] },
  { id: 'didnt', from: 18, skill: 18, use: 'Use o passado com did not ou didn’t.', hint: 'A ação não aconteceu, e o prazo dela já passou.', train: (v, [e, p]) => [`I didn't ${v.v} ${e} yesterday.`, `Ontem eu não ${v.eu1} ${p}.`], probe: (v, [e, p]) => [`The team didn't ${v.v} ${e}.`, `Avise ao colega que a equipe não ${v.ele1} ${p}.`], probe30: (v, [e, p]) => [`My sister didn't ${v.v} ${e} on Saturday.`, `Conte que sua irmã não ${v.ele1} ${p} no sábado.`] },
  { id: 'going', from: 23, skill: 23, use: 'Use be going to.', hint: 'É um plano já decidido.', train: (v, [e, p]) => [`I'm going to ${v.v} ${e} tomorrow.`, `Amanhã eu vou ${v.inf} ${p}.`], probe: (v, [e, p]) => [`We're going to ${v.v} ${e} on Monday.`, `Informe ao grupo o plano de vocês para segunda-feira: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`They're going to ${v.v} ${e} tonight.`, `Conte o plano deles para hoje à noite: ${v.inf} ${p}.`] },
  { id: 'could', from: 25, skill: 25, use: 'Use could you ou can you.', hint: 'É um pedido educado, feito como pergunta.', train: (v, [e, p]) => [`Could you ${v.v} ${e}?`, `Você poderia ${v.inf} ${p}?`], probe: (v, [e, p]) => [`Could you ${v.v} ${e}, please?`, `Mande uma mensagem educada a um colega de trabalho. O pedido é ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`Could you ${v.v} ${e} today?`, `Peça com educação a um conhecido, para hoje: ${v.inf} ${p}.`] },
  { id: 'haveto', from: 33, skill: 33, use: 'Use have to.', hint: 'É uma obrigação, e não uma sugestão.', train: (v, [e, p]) => [`You have to ${v.v} ${e} today.`, `Você precisa ${v.inf} ${p} hoje.`], probe: (v, [e, p]) => [`You have to ${v.v} ${e} first.`, `Explique a um colega novo a primeira obrigação dele: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`We have to ${v.v} ${e} before noon.`, `Avise à família que vocês são obrigados a fazer isto antes do meio-dia: ${v.inf} ${p}.`] },
  { id: 'should', from: 35, skill: 35, use: 'Use should.', hint: 'É um conselho. A pessoa pode recusar.', train: (v, [e, p]) => [`You should ${v.v} ${e}.`, `Você deveria ${v.inf} ${p}.`], probe: (v, [e, p]) => [`I think you should ${v.v} ${e}.`, `Um colega pede sua opinião. Aconselhe em inglês: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`They should ${v.v} ${e} soon.`, `Diga o que seria bom eles fazerem logo: ${v.inf} ${p}.`] },
  { id: 'already', from: 42, skill: 42, use: 'Use have com already.', hint: 'A ação está pronta agora e a data não importa.', train: (v, [e, p]) => [`I've already ${v.pp} ${e}.`, `Eu já ${v.eu1} ${p}.`], probe: (v, [e, p]) => [`We've already ${v.pp} ${e}.`, `Responda ao gerente que a sua equipe já fez isto: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`They've already ${v.pp} ${e}.`, `Diga que eles já terminaram esta tarefa: ${v.inf} ${p}.`] },
  { id: 'might', from: 56, skill: 56, use: 'Use might.', hint: 'É só uma possibilidade.', train: (v, [e, p]) => [`I might ${v.v} ${e} today.`, `Talvez eu vá ${v.inf} ${p} hoje.`], probe: (v, [e, p]) => [`We might ${v.v} ${e} this week.`, `Avise ao cliente que existe a possibilidade de a sua equipe fazer isto nesta semana: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`They might ${v.v} ${e} tomorrow.`, `Diga que é possível que eles façam isto amanhã: ${v.inf} ${p}.`] },
  { id: 'mind', from: 61, skill: 61, use: 'Use would you mind.', hint: 'É um pedido cuidadoso, que pergunta se a pessoa se incomoda.', train: (v, [e, p]) => [`Would you mind ${v.ing} ${e}?`, `Você se importaria de ${v.inf} ${p}?`], probe: (v, [e, p]) => [`Would you mind ${v.ing} ${e} today?`, `Escreva a um cliente com muita cortesia. O pedido, para hoje, é ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`Would you mind ${v.ing} ${e} for me?`, `Peça a um vizinho, com bastante cuidado, um favor: ${v.inf} ${p} para você.`] },
  { id: 'would', from: 68, skill: 68, use: 'Use if com had e would.', hint: 'A situação é imaginária. A pessoa não tem esse tempo.', train: (v, [e, p]) => [`If I had time, I would ${v.v} ${e}.`, `Se eu tivesse tempo, iria ${v.inf} ${p}.`], probe: (v, [e, p]) => [`If we had a free day, we would ${v.v} ${e}.`, `Explique ao gerente o que vocês fariam se tivessem um dia livre: ${v.inf} ${p}.`], probe30: (v, [e, p]) => [`If they had more help, they would ${v.v} ${e}.`, `Diga o que eles fariam se tivessem mais ajuda: ${v.inf} ${p}.`] },
]
function writeTarget(p: Pattern, v: Verb, day: number): MethodTarget {
  const skillId = skillRows[p.skill - 1]!.id, micro = `mp.${p.id}.${v.v}`, key = `mp-W-${p.id}-${v.v}`
  const [train, model, probe, probe30] = v.o
  const item = (suffix: string, [en, pt]: P, role: CatalogItem['role'], seconds: number, instruction: string, stimulus: string | null, m: CatalogItem['model'] = null): CatalogItem => ({
    ...make({
      id: `${key}-${suffix}`, family: `mp.w.${p.id}.${v.v}.${suffix.startsWith('p') ? suffix : 'treino'}`, day, skillId, modality: 'WRITE', kind: suffix.startsWith('p') ? 'transfer' : m ? 'reconstruct' : 'translate', role, seconds,
      context: suffix === 'p' ? 'trabalho' : suffix === 'p30' ? 'amigos e família' : 'casa e rotina', instruction, stimulus, locale: 'en-US', rubric: 'directed', target: `${p.use} Verbo ${v.v}.`,
      examples: variants(en), facts: [`Sentido: ${pt.replace(/^Você pode.*?: /, '')}`], exhaustive: false, hints: suffix.startsWith('p') ? [] : [p.hint, p.use, `Exemplo parecido: “${p.train(v, model)[0]}”`],
      explanation: `${p.use} O verbo aqui é ${v.v}.`, micro: suffix, model: m,
    }), microTarget: micro,
  })
  const t = p.train(v, train)
  return {
    microTarget: micro, skillId, familyId: `mp.w.${p.id}.${v.v}`, difficulty: difficultyOf(day), seconds: 60,
    a: item('a', t, 'write', 60, `Escreva em inglês. ${p.use}`, t[1]),
    b: item('b', t, 'write', 70, `Leia o exemplo. Ele será ocultado. Depois escreva em inglês esta outra ideia. ${p.use}`, t[1], { en: p.train(v, model)[0], notePt: p.use }),
    probe: item('p', p.probe(v, probe), 'transfer', 60, `${p.probe(v, probe)[1]} Escreva em inglês. ${p.use}`, null),
    probe30: item('p30', p.probe30(v, probe30), 'transfer', 60, `${p.probe30(v, probe30)[1]} Escreva em inglês. ${p.use}`, null),
  }
}

// ---------- READ: um sinal linguístico dentro de um tipo de informação ----------
type Domain = { id: string; q: string; base: string; s3: string; past: string; move: string; subj: P[]; val: [P, P, P][] }
/** val: [antigo, atual, distrator]. */
const DOMAINS: Domain[] = [
  { id: 'hora', q: 'Qual é o horário', base: 'start at', s3: 'starts at', past: 'started at', move: 'moved', subj: [['the swimming class', 'a aula de natação'], ['the museum tour', 'a visita ao museu'], ['the staff call', 'a chamada da equipe'], ['the puppet show', 'o teatro de bonecos'], ['the night bus', 'o ônibus noturno'], ['the yoga session', 'a sessão de ioga']], val: [[['2 pm', '14h'], ['4 pm', '16h'], ['3 pm', '15h']], [['8 am', '8h'], ['10 am', '10h'], ['9 am', '9h']], [['7 pm', '19h'], ['6 pm', '18h'], ['5 pm', '17h']], [['noon', 'meio-dia'], ['1 pm', '13h'], ['2 pm', '14h']]] },
  { id: 'lugar', q: 'Qual é o lugar', base: 'meet in', s3: 'meets in', past: 'met in', move: 'moved', subj: [['the book club', 'o clube do livro'], ['the sales team', 'a equipe de vendas'], ['the chess group', 'o grupo de xadrez'], ['the parents group', 'o grupo de pais'], ['the cooking class', 'a aula de culinária'], ['the support team', 'a equipe de suporte']], val: [[['the library', 'biblioteca'], ['the gym', 'ginásio'], ['the garden', 'jardim']], [['the music room', 'sala de música'], ['the art room', 'sala de artes'], ['the tea room', 'salão de chá']], [['the lobby', 'saguão'], ['the cafeteria', 'refeitório'], ['the library', 'biblioteca']], [['the red building', 'prédio vermelho'], ['the old theater', 'teatro antigo'], ['the lobby', 'saguão']]] },
  { id: 'preco', q: 'Qual é o preço', base: 'cost', s3: 'costs', past: 'cost', move: 'gone', subj: [['the monthly pass', 'o passe mensal'], ['the lunch menu', 'o menu do almoço'], ['the boat ride', 'o passeio de barco'], ['the photo service', 'o serviço de fotos'], ['the haircut', 'o corte de cabelo'], ['the storage plan', 'o plano de armazenamento']], val: [[['$10', '10 dólares'], ['$12', '12 dólares'], ['$2', '2 dólares']], [['$30', '30 dólares'], ['$25', '25 dólares'], ['$55', '55 dólares']], [['$7', '7 dólares'], ['$9', '9 dólares'], ['$16', '16 dólares']], [['$40', '40 dólares'], ['$45', '45 dólares'], ['$5', '5 dólares']]] },
  { id: 'dia', q: 'Qual é o dia', base: 'take place on', s3: 'takes place on', past: 'took place on', move: 'moved', subj: [['the street market', 'a feira de rua'], ['the team lunch', 'o almoço da equipe'], ['the garbage pickup', 'a coleta de lixo'], ['the guitar lesson', 'a aula de violão'], ['the safety drill', 'o treino de segurança'], ['the poetry night', 'a noite de poesia']], val: [[['Monday', 'segunda'], ['Wednesday', 'quarta'], ['Friday', 'sexta']], [['Saturday', 'sábado'], ['Sunday', 'domingo'], ['Monday', 'segunda']], [['Tuesday', 'terça'], ['Thursday', 'quinta'], ['Saturday', 'sábado']], [['Friday', 'sexta'], ['Tuesday', 'terça'], ['Sunday', 'domingo']]] },
  { id: 'limite', q: 'Qual é o limite', base: 'allow', s3: 'allows', past: 'allowed', move: 'gone', subj: [['the party room', 'o salão de festas'], ['the free plan', 'o plano gratuito'], ['the reading room', 'a sala de leitura'], ['the ferry', 'a balsa'], ['the workshop', 'a oficina'], ['the shared folder', 'a pasta compartilhada']], val: [[['20 people', '20 pessoas'], ['15 people', '15 pessoas'], ['5 people', '5 pessoas']], [['40 people', '40 pessoas'], ['30 people', '30 pessoas'], ['70 people', '70 pessoas']], [['8 people', '8 pessoas'], ['6 people', '6 pessoas'], ['14 people', '14 pessoas']], [['60 people', '60 pessoas'], ['50 people', '50 pessoas'], ['10 people', '10 pessoas']]] },
  { id: 'pessoa', q: 'Com quem fica', base: 'stay with', s3: 'stays with', past: 'stayed with', move: 'moved', subj: [['the pool key', 'a chave da piscina'], ['the office dog', 'o cachorro do escritório'], ['the first aid kit', 'o kit de primeiros socorros'], ['the team camera', 'a câmera da equipe'], ['the spare helmet', 'o capacete reserva'], ['the guest list', 'a lista de convidados']], val: [[['Olívia', 'Olívia'], ['Tomás', 'Tomás'], ['Renata', 'Renata']], [['Mr. Costa', 'senhor Costa'], ['Ms. Prado', 'senhora Prado'], ['Mr. Lins', 'senhor Lins']], [['Yuri', 'Yuri'], ['Marina', 'Marina'], ['Pedro', 'Pedro']], [['the driver', 'motorista'], ['the cook', 'cozinheiro(a)'], ['the guard', 'segurança']]] },
]
type Signal = { id: string; when: string; words: string; f: (s: string, o: string, n: string, d: Domain) => string }
/** Em pares, do mais simples ao mais denso. */
const SIGNALS: Signal[] = [
  { id: 'today', when: 'hoje', words: 'usually… but today', f: (s, o, n, d) => `${cap(s)} usually ${d.s3} ${o}, but today it ${d.s3} ${n}.` },
  { id: 'correction', when: 'segundo o aviso', words: 'correction… not', f: (s, o, n, d) => `Correction. ${cap(s)} ${d.s3} ${n}, not ${o}.` },
  { id: 'now-not', when: 'agora', words: 'doesn’t… anymore', f: (s, o, n, d) => `${cap(s)} doesn't ${d.base} ${o} anymore. It ${d.s3} ${n}.` },
  { id: 'was-is', when: 'neste mês', words: 'last month… this month', f: (s, o, n, d) => `Last month, ${s} ${d.past} ${o}. This month, it ${d.s3} ${n}.` },
  { id: 'from-to', when: 'agora', words: 'from… to', f: (s, o, n, d) => `${cap(s)} has ${d.move} from ${o} to ${n}.` },
  { id: 'instead-of', when: 'agora', words: 'instead of', f: (s, o, n) => `The information about ${s} has changed. It's now ${n} instead of ${o}.` },
  { id: 'until', when: 'no mês que vem', words: 'until… after that', f: (s, o, n, d) => `${cap(s)} ${d.s3} ${o} until the end of this month. After that, it ${d.s3} ${n}.` },
  { id: 'starting', when: 'a partir da semana que vem', words: 'starting next week', f: (s, o, n, d) => `${cap(s)} ${d.s3} ${o} this week. Starting next week, it will ${d.base} ${n}.` },
  { id: 'used-to', when: 'agora', words: 'used to', f: (s, o, n, d) => `${cap(s)} used to ${d.base} ${o}, but now it ${d.s3} ${n}.` },
  { id: 'no-longer', when: 'agora', words: 'no longer', f: (s, o, n, d) => `${cap(s)} no longer ${d.s3} ${o}. It ${d.s3} ${n}.` },
  { id: 'rather-than', when: 'nesta semana', words: 'rather than', f: (s, o, n, d) => `This week, ${s} ${d.s3} ${n} rather than ${o}.` },
  { id: 'ignore', when: 'segundo o aviso', words: 'ignore… the right information is', f: (s, o, n) => `Please ignore the old sign about ${s}. It says “${o}”, but the right information is “${n}”.` },
]
type Rule = { act: P; x: P; y: P }
const THEMES: { id: string; rows: Rule[] }[] = [
  { id: 'clube', rows: [{ act: ['use the sauna', 'usar a sauna'], x: ['adult members', 'sócios adultos'], y: ['teenagers', 'adolescentes'] }, { act: ['book the tennis court', 'reservar a quadra de tênis'], x: ['full members', 'sócios plenos'], y: ['weekend members', 'sócios de fim de semana'] }] },
  { id: 'arquivos', rows: [{ act: ['delete shared files', 'apagar arquivos compartilhados'], x: ['project owners', 'donos do projeto'], y: ['new editors', 'novos editores'] }, { act: ['change the logo', 'mudar o logotipo'], x: ['designers', 'designers'], y: ['writers', 'redatores'] }] },
  { id: 'evento', rows: [{ act: ['enter through the side door', 'entrar pela porta lateral'], x: ['performers', 'artistas'], y: ['reporters', 'repórteres'] }, { act: ['sit in the front row', 'sentar na primeira fila'], x: ['sponsors', 'patrocinadores'], y: ['volunteers', 'voluntários'] }] },
  { id: 'transporte', rows: [{ act: ['board early', 'embarcar antes'], x: ['families with babies', 'famílias com bebês'], y: ['large groups', 'grupos grandes'] }, { act: ['park near the platform', 'estacionar perto da plataforma'], x: ['drivers of electric cars', 'motoristas de carros elétricos'], y: ['van drivers', 'motoristas de vans'] }] },
  { id: 'escola', rows: [{ act: ['leave at lunchtime', 'sair na hora do almoço'], x: ['older students', 'alunos mais velhos'], y: ['first-year students', 'alunos do primeiro ano'] }, { act: ['borrow tablets', 'pegar tablets emprestados'], x: ['science teachers', 'professores de ciências'], y: ['substitute teachers', 'professores substitutos'] }] },
  { id: 'loja', rows: [{ act: ['return items without a receipt', 'devolver itens sem recibo'], x: ['cardholders', 'clientes com cartão'], y: ['online buyers', 'compradores da internet'] }, { act: ['order custom sizes', 'encomendar tamanhos especiais'], x: ['local customers', 'clientes da cidade'], y: ['international customers', 'clientes do exterior'] }] },
]
const RULES: { id: string; words: string; f: (r: Rule) => string }[] = [
  { id: 'but-not', words: 'but not', f: ({ act, x, y }) => `${cap(x[0])}, but not ${y[0]}, can ${act[0]}.` },
  { id: 'only', words: 'only', f: ({ act, x, y }) => `${cap(y[0])} often ask to ${act[0]}, but only ${x[0]} can do it.` },
  { id: 'except', words: 'except', f: ({ act, x, y }) => `Everyone, including ${x[0]}, can ${act[0]}, except ${y[0]}.` },
  { id: 'unlike', words: 'unlike', f: ({ act, x, y }) => `Unlike ${y[0]}, ${x[0]} can ${act[0]}.` },
  { id: 'while', words: 'while', f: ({ act, x, y }) => `While ${x[0]} can ${act[0]}, ${y[0]} cannot.` },
  { id: 'reserved', words: 'reserved for', f: ({ act, x, y }) => `The right to ${act[0]} is reserved for ${x[0]}. ${cap(y[0])} must ask for help.` },
  { id: 'not-yet', words: 'not… yet', f: ({ act, x, y }) => `${cap(y[0])} are not allowed to ${act[0]} yet. ${cap(x[0])} already are.` },
  { id: 'apart-from', words: 'apart from', f: ({ act, x, y }) => `Apart from ${y[0]}, everybody can ${act[0]}, including ${x[0]}.` },
  { id: 'although', words: 'although', f: ({ act, x, y }) => `Although ${y[0]} have a pass, they can't ${act[0]}. ${cap(x[0])} can.` },
  { id: 'neither', words: 'neither… nor', f: ({ act, x, y }) => `Neither ${y[0]} nor visitors can ${act[0]}. ${cap(x[0])} can.` },
]
type Stim = { passage: string; ask: string; options: [string, string, string]; relate: string; facts: string[]; answer: string }
function readTarget(evidence: 'specific' | 'general', micro: string, key: string, day: number, skillId: string, words: string, stims: [Stim, Stim, Stim]): MethodTarget {
  const item = (suffix: 'a' | 'b' | 'p' | 'p30', s: Stim): CatalogItem => ({
    ...make({
      id: `${key}-${suffix}`, family: `${micro}.${suffix.startsWith('p') ? suffix : 'treino'}`, day, skillId, modality: 'READ', kind: suffix === 'b' ? 'read_meaning' : 'read_fact', role: suffix.startsWith('p') ? 'transfer' : 'read',
      seconds: suffix === 'b' ? 60 : 50, context: suffix === 'p' ? 'novo aviso' : suffix === 'p30' ? 'outro lugar' : 'aviso', passage: s.passage, locale: 'pt-BR',
      instruction: suffix === 'b' ? s.relate : s.ask, options: suffix === 'b' ? undefined : s.options.map(cap), rubric: 'facts', target: `Interpretar o sinal ${words}.`,
      examples: [suffix === 'b' ? s.answer : cap(s.options[0])], facts: suffix === 'b' ? s.facts : [cap(s.options[0])], exhaustive: suffix !== 'b',
      hints: suffix.startsWith('p') ? [] : readHints(s.passage, s.passage), explanation: `O sinal é “${words}”.`, micro: suffix, evidence,
    }), microTarget: micro,
  })
  return { microTarget: micro, skillId, familyId: micro, difficulty: difficultyOf(day), seconds: 50, a: item('a', stims[0]), b: item('b', stims[0]), probe: item('p', stims[1]), probe30: item('p30', stims[2]) }
}
function changeTarget(sig: Signal, d: Domain, day: number, shift: number): MethodTarget {
  const at = (i: number): Stim => {
    const s = d.subj[(shift + i * 2 + (SIGNALS.indexOf(sig) % 2)) % d.subj.length]!, [o, n, z] = d.val[(shift + i + (SIGNALS.indexOf(sig) % 2) * 2) % d.val.length]!
    const wrong = sig.id === 'correction' || sig.id === 'ignore'
    return {
      passage: sig.f(s[0], o[0], n[0], d), ask: `Sobre ${s[1]}: ${d.q.toLowerCase()} ${sig.when}?`, options: [n[1], o[1], z[1]],
      relate: `Sobre ${s[1]}: copie as palavras que mostram a mudança e explique em português ${wrong ? 'o que estava errado' : 'o que valia'} e o que vale ${sig.when}.`,
      facts: [`O que vale ${sig.when}: ${n[1]}`, `${wrong ? 'O que estava errado' : 'O que valia ou aparece como substituído'}: ${o[1]}`], answer: `As palavras são “${sig.words}”. ${wrong ? 'A informação errada era' : 'Antes era'} ${o[1]}. O que vale ${sig.when} é ${n[1]}.`,
    }
  }
  // O sinal de mudança não é a habilidade do dia 5 nem do 13, em que o par fica guardado: serve só para comparar os formatos.
  return readTarget('general', `mp.${d.id}.${sig.id}`, `mp-R-${d.id}-${sig.id}-${shift}`, day, skillRows[(day < 13 ? 5 : 13) - 1]!.id, sig.words, [at(0), at(1), at(2)])
}
function ruleTarget(rule: (typeof RULES)[number], theme: number, day: number, shift: number): MethodTarget {
  const all = THEMES.flatMap((t) => t.rows), n = all.length, side = RULES.indexOf(rule) % 2
  const at = (i: number): Stim => {
    const k = i === 0 ? theme * 2 + ((side + shift) % 2) : (theme * 2 + side + i * 4 + 1 + shift) % n
    const r = all[k]!, z = all[k ^ 1]!, no = rule.id === 'neither' ? `${r.y[1]} e visitantes` : r.y[1]
    return {
      passage: rule.f(r), ask: `Que grupo não pode ${r.act[1]}?`, options: [r.y[1], r.x[1], z.x[1]],
      relate: `Copie as palavras que marcam a diferença e explique em português quem pode e quem não pode ${r.act[1]}.`,
      facts: [`Pode: ${r.x[1]}`, `Não pode: ${no}`], answer: `A diferença aparece em “${rule.words}”. Podem: ${r.x[1]}. Não podem: ${no}.`,
    }
  }
  return readTarget('specific', `mp.${THEMES[theme]!.id}.${rule.id}`, `mp-R-${THEMES[theme]!.id}-${rule.id}-${shift}`, day, skillRows[52]!.id, rule.words, [at(0), at(1), at(2)])
}

/** Um par novo por dia elegível (8–75, fora de avaliações). Nenhum microalvo se repete entre dias com a mesma seed. */
export function methodPairs(day: number, modality: Modality, seed: string): MethodPairTemplate[] {
  const i = eligible.indexOf(day)
  if (i < 0) return []
  const shift = hash(`${seed}/pairs`), band = bandOf(day)
  let first: MethodTarget, second: MethodTarget
  if (modality === 'WRITE') {
    const p = PATTERNS.findLast((e) => e.from <= day)!
    // No hábito semanal só cabem ações que alguém de fato repete toda semana.
    const pool = p.id === 'habit' ? V.filter((v) => WEEKLY.has(v.v)) : p.id === 'already' ? V.filter((v) => v.v !== 'change') : V
    // “already changed” esbarra na reserva.
    const at = (k: number) => pool[(shift + i * 2 + k) % pool.length]!
    first = writeTarget(p, at(0), day); second = writeTarget(p, at(1), day)
  } else if (day <= 45) {
    const d = DOMAINS[(i + shift) % 6]!, s = Math.floor(i / 6) * 2
    first = changeTarget(SIGNALS[s]!, d, day, shift % 4); second = changeTarget(SIGNALS[s + 1]!, d, day, shift % 4)
  } else {
    const j = i - eligible.findIndex((d) => d > 45), theme = (j + shift) % 6, s = Math.floor(j / 6) * 2
    first = ruleTarget(RULES[s]!, theme, day, shift % 2); second = ruleTarget(RULES[s + 1]!, theme, day, shift % 2)
  }
  return [{ id: `${first.microTarget}+${second.microTarget}`, modality, band, first, second }]
}
