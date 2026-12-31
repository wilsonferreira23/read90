// Dados sintéticos da prévia de interface. Nunca entram no build nem no perfil do aluno.
import { dayScenes, explain } from '../../src/content/explain/index.ts'
import { makeCafe } from '../../src/content/games/cafe.ts'
import { makeDetective } from '../../src/content/games/detective.ts'
import { MISSIONS } from '../../src/content/games/robot.ts'
import type {
  AppEvent, CommandName, EvidenceDetail, Feedback, ProgressView, PublicItem, PublicWord, Read90Api, ReadingChoice, ReadingView, Result, SessionView, SettingsView, SummaryView, TodayView,
} from '../../src/shared/api.ts'

const ok = <T>(data: T): Result<T> => ({ ok: true, data })
type Handler = (input: any, state: State) => unknown
type State = { today: TodayView; session: SessionView | null; progress: ProgressView; settings: SettingsView }
export type Scenario = { today: TodayView; screen?: SessionView['screen']; session?: Partial<SessionView>; progress?: ProgressView; settings?: Partial<SettingsView>; open?: string[]; reading?: ReadingView; choices?: ReadingChoice[]; on?: Partial<Record<CommandName, Handler>>; delay?: Partial<Record<CommandName, number>> }

const dia17: TodayView = {
  state: 'planned', programId: 'p', profileName: 'Wilson', ordinal: 17, completed: 16, calendarDays: 18, track: 'intensive',
  title: 'Treino de hoje', focusLine: 'Hoje você vai praticar verbos no passado.',
  reason: 'Em 4 de 10 respostas, você usou o presente ao contar algo de ontem.',
  blocks: [
    { kind: 'review', title: 'Revisão', minutes: 15 },
    { kind: 'read', title: 'Leitura e interpretação', minutes: 35 },
    { kind: 'write', title: 'Escrita e correção', minutes: 45 },
  ],
  activeMinutes: 95, breakMinutes: 10, durationLabel: '1h45 com pausas', ctaLabel: 'Iniciar treino', remainingMinutes: null,
  pendingCount: 0, notice: null, canMaintain: true, lastSummary: null, recoveryMessage: null, extraReading: null, tutorMessage: null,
}
const summary: SummaryView = {
  ordinal: 17, title: 'Por hoje é só, Wilson.', subtitle: 'Treino 17 de 90 concluído. Volte amanhã.', completionReason: 'budget',
  activeMinutes: 94, breakMinutes: 11, independent: { hit: 9, n: 14 }, highlight: 'Você corrigiu “Yesterday I go” e depois usou “went” em outra frase sem pista.',
  words: [['enough', 'suficiente, o bastante'], ['improve', 'melhorar'], ['late', 'atrasado, tarde'], ['schedule', 'horário, agenda'], ['as soon as', 'assim que'], ['bring', 'trazer']].map(([en, pt]) => ({ en: en!, pt: pt! })),
  nextReview: 'Amanhã você revisa perguntas no passado.', pendingCount: 2, provisional: true, unknownCount: 1,
}
const item: PublicItem = {
  presentationId: 'q1', seq: 4, kind: 'translate', modality: 'WRITE', mode: 'answer', assessment: false, skillLabel: 'Passado de go',
  instructionPt: 'Escreva em inglês. Use o passado de go.', passageEn: null, stimulus: 'Ontem fui ao escritório.', stimulusLocale: 'pt-BR', responseLocale: 'en-US', options: [],
  fix: null, model: null, source: null, timedReading: false, passageHidden: false, position: null, assistance: 'H0', hints: [], hintsLeft: 3, attemptNo: 1, focus: null, situation: null, draft: '', reread: null, draftRevision: 0, check: false, ladder: null,
}
const short = 'Yesterday, I went to the office to pick up my laptop. The office was closed, so I called Ana. She told me to come back on Friday.'
const long = `The support team changed the way it handles urgent tickets last month. Before the change, every ticket went to the same queue, and the first person who was free answered it. This was simple, but customers with serious problems often waited behind customers with small questions.

Now each ticket receives a level when it arrives. Level one means that the customer cannot work at all. Level two means that part of the system is slow or broken, but there is another way to finish the task. Level three is for questions and small requests. A person on duty checks the level during the first ten minutes and can change it.

The team also wrote one rule about weekends. If a level one ticket arrives on Saturday or Sunday, the person on duty must call the customer before sending any written answer. If nobody answers the phone, they should send a short message with a time for the next call. The rule does not apply to the other levels, which can wait until Monday morning.

After four weeks, the average waiting time for level one tickets fell from three hours to forty minutes.`
const reading: PublicItem = { ...item, kind: 'read_meaning', modality: 'READ', skillLabel: 'Causa e consequência', instructionPt: 'Por que a pessoa telefonou para Ana?', passageEn: short, stimulus: null, responseLocale: 'pt-BR' }
const exam: PublicItem = { ...item, kind: 'compose', assessment: true, skillLabel: 'Mensagem curta', instructionPt: 'Responda à mensagem em inglês. Confirme o novo horário e pergunte onde será a reunião.', passageEn: 'Hi! Our meeting is not at 2 p.m. today. Can we meet at 4 p.m. instead? Please confirm.', stimulus: null, position: { index: 3, total: 12 }, hintsLeft: 0 }
const missed: Feedback = {
  presentationId: 'q1', attemptId: 'a1', verdict: 'miss', answer: 'Yesterday I go to the office.', title: 'Quase lá.',
  points: [{ quote: 'go', advicePt: 'A ação aconteceu ontem. Como fica go no passado?' }], suggestionEn: null, explanationPt: 'A ideia está clara e a ordem da frase funciona.', explain: null, evidence: null, next: 'retry', canDispute: true, canFix: false,
}
const passed: Feedback = { ...missed, attemptId: 'a2', verdict: 'pass', answer: 'Yesterday I went to the office.', title: 'Certo.', points: [], suggestionEn: 'I went to the office yesterday.', explanationPt: null, explain: explain({ day: 17, from: null, right: 'Yesterday I went to the office.' }, () => 1), next: 'advance' }

const settings: SettingsView = {
  version: '2.3.0', name: 'Wilson', timezone: 'America/Sao_Paulo', interests: ['tecnologia', 'viagens'],
  ai: { mode: 'local', status: 'unchecked', statusLine: 'Modo local. As correções de texto ficam aguardando conexão.', execPath: null, consentAt: null, requested: 'Sonnet 5.6 · Médio', usedToday: 0, dailyLimit: 60, failuresToday: 0, queue: 2, renewsAt: null },
  adaptive: { enabled: true, asked: true, revision: 1 }, news: { enabled: false, topics: ['tech', 'ai', 'travel', 'curiosities'], sources: ['The Conversation', 'Agência Brasil', 'Wikivoyage', 'Wikipedia'], query: '', statusLine: '' }, storage: { path: '/Users/wilson/Library/Application Support/Read90', bytes: 4_812_000, lastBackupAt: '2026-05-17T13:40:00Z', backupFailedAt: null },
  tutor: { enabled: false, consentAt: null, statusLine: 'Para ligar, use antes sua conta Claude.', notes: '', notesAt: null },
}
const r = (hit: number, n: number, label: string, note: string | null = null) => ({ hit, n, label, note })
const practice = (modality: 'READ' | 'WRITE', a: number[]): ProgressView['practice'][number] => ({
  modality, autonomy: r(a[0]!, a[1]!, 'Autonomia no treino'), h0: r(a[2]!, a[3]!, 'Acerto entre tentativas sem ajuda'), help: r(a[4]!, a[5]!, 'Uso de ajuda'),
  transfer: r(a[6]!, a[7]!, 'Transferência'), retention: r(0, 0, 'Retenção observada', 'Aguardando revisão'), independentUnits: a[8]!,
})
const emptyProgress: ProgressView = {
  measures: (['read', 'accuracy', 'write'] as const).map((key) => ({ key, values: [], stalled: false })),
  errors: (['free', 'check', 'exam'] as const).map((kind) => ({ kind, weeks: [], total: { rate: null, words: 0, annotated: 0, texts: 0 }, done: { hit: 0, n: 0 }, omissions: 0, length: null })),
  completed: 0, calendarDays: 0, activeMinutes: 0, reducedSessions: 0, pending: { waiting: 0, disputed: 0, inconclusive: 0 }, assessments: [], checks: [],
  practice: [practice('READ', [0, 0, 0, 0, 0, 0, 0, 0, 0]), practice('WRITE', [0, 0, 0, 0, 0, 0, 0, 0, 0])], skills: [], cases: [], tasks: [], weekly: null,
  speed: [{ modality: 'READ', median: null, unit: 'palavras por minuto', n: 0, note: 'Aguardando três leituras válidas' }, { modality: 'WRITE', median: null, unit: 'segundos', n: 0, note: 'Aguardando três mensagens válidas' }],
  yields: [{ modality: 'READ', passed: 0, observed: 0, eligible: 0, minutes: 0, perHour: null, note: 'Amostra insuficiente' }, { modality: 'WRITE', passed: 0, observed: 0, eligible: 0, minutes: 0, perHour: null, note: 'Amostra insuficiente' }],
  days: [], adaptive: [], followup: { available: false, availableOn: null, status: 'none' }, report: null, tutor: { weeks: [], targets: [] }, formats: [],
  vocabulary: { introduced: 0, cognates: 0, consolidated: 0, due: 0, readingMinutes: 0, textsRead: 0, checks: [] },
}
const score = (ordinal: number, date: string, modality: 'READ' | 'WRITE', scores: (number | null)[]): ProgressView['assessments'][number] => {
  const judged = scores.filter((s) => s !== null)
  return { ordinal, date, modality, scores, judged: judged.length, total: 6, waiting: scores.length === 6 && judged.length < 6, score: judged.length === 6 ? judged.reduce((a, b) => a + b, 0) / 6 : null }
}
const cases = (ordinal: number, v: [number | null, number | null, ProgressView['cases'][number]['verdict'], string | null][]): ProgressView['cases'] =>
  ['Mensagem cotidiana', 'Suporte de software', 'Documentação curta', 'Proposta ou artigo'].map((title, i) => ({ ordinal, caseId: `${ordinal}-${i}`, title, read: v[i]![0], write: v[i]![1], verdict: v[i]![2], criticalDetail: v[i]![3] }))
const progress: ProgressView = {
  ...emptyProgress, measures: [
    { key: 'read', values: [118, 126, 131], stalled: false }, { key: 'accuracy', values: [72, null, 81], stalled: false }, { key: 'write', values: [3.1, 3.4, 3.6], stalled: false },
  ],
  errors: [
    { kind: 'free', weeks: [{ rate: 14.3, words: 98, annotated: 5, texts: 6 }, { rate: 11.8, words: 187, annotated: 6, texts: 6 }, { rate: 10.5, words: 124, annotated: 4, texts: 6 }], total: { rate: 12, words: 409, annotated: 15, texts: 18 }, done: { hit: 9, n: 16 }, omissions: 4, length: 26 },
    { kind: 'check', weeks: [{ rate: null, words: 0, annotated: 0, texts: 0 }, { rate: 12.5, words: 32, annotated: 1, texts: 1 }], total: { rate: 12.5, words: 32, annotated: 1, texts: 1 }, done: { hit: 1, n: 1 }, omissions: 0, length: 32 },
    { kind: 'exam', weeks: [{ rate: null, words: 0, annotated: 0, texts: 3 }], total: { rate: null, words: 0, annotated: 0, texts: 3 }, done: { hit: 0, n: 2 }, omissions: 1, length: 14 },
  ],
  completed: 17, calendarDays: 20, activeMinutes: 1384, reducedSessions: 1, pending: { waiting: 2, disputed: 1, inconclusive: 0 },
  vocabulary: { introduced: 180, cognates: 37, consolidated: 41, due: 9, readingMinutes: 146, textsRead: 14, checks: [{ ordinal: 2, date: '2026-05-01', words: 248, result: { hit: 2, n: 6 } }] },
  assessments: [
    score(1, '2026-04-28', 'READ', [100, 50, 50, 0, 0, 0]), score(7, '2026-05-05', 'READ', [100, 100, 50, 50, 0, 0]), score(14, '2026-05-14', 'READ', [100, 100, 100, 67, 50, 0]),
    score(1, '2026-04-28', 'WRITE', [40, 25, 0, 0, 0, 0]), score(7, '2026-05-05', 'WRITE', [100, 45, 30, 0, 0, 0]), score(14, '2026-05-14', 'WRITE', [100, 70, 55, 30, null, null]),
  ],
  practice: [practice('READ', [48, 71, 48, 60, 11, 71, 9, 14, 12]), practice('WRITE', [39, 82, 39, 61, 21, 82, 3, 4, 7])],
  skills: [
    { group: 'alone', skillId: 'a', label: 'Confirmar um horário', modality: 'WRITE', state: 'independent', example: 'Yes, 4 p.m. works for me.', dueAt: null },
    { group: 'alone', skillId: 'b', label: 'Encontrar o motivo em uma mensagem', modality: 'READ', state: 'independent', example: null, dueAt: null },
    { group: 'help', skillId: 'c', label: 'Contar o que aconteceu ontem', modality: 'WRITE', state: 'practice', example: 'Yesterday I go to the office.', dueAt: null },
    { group: 'next', skillId: 'd', label: 'Perguntas no passado com did', modality: 'WRITE', state: 'review', example: null, dueAt: '2026-05-18' },
  ],
  cases: cases(1, [[100, 25, 'Parcial', null], [50, 0, 'Ainda em prática', null], [33, 0, 'Ainda em prática', 'Inverteu a condição obrigatória'], [null, 0, 'Sem evidência', null]]),
  weekly: {
    goal: 'Contar uma ação que já terminou', difference: 'Na segunda resposta, o verbo está no passado.',
    before: { date: '2026-05-08', prompt: 'Conte aonde você foi ontem.', answer: 'Yesterday I go to the market with my sister.', assistance: 'H0' },
    after: { date: '2026-05-16', prompt: 'Conte o que você fez no sábado.', answer: 'On Saturday I went to the park and saw a friend.', assistance: 'H0' },
  },
  formats: [{ label: 'Traduzir', later: { hit: 17, n: 24 } }, { label: 'Reconstruir a frase', later: { hit: 16, n: 21 } }],
  speed: [{ modality: 'READ', median: 84, unit: 'palavras por minuto', n: 3, note: 'Leituras curtas, sem reabrir o texto' }, { modality: 'WRITE', median: null, unit: 'segundos', n: 2, note: 'Aguardando três mensagens válidas' }],
  yields: [{ modality: 'READ', passed: 7, observed: 11, eligible: 13, minutes: 168, perHour: 2.5, note: '' }, { modality: 'WRITE', passed: 3, observed: 6, eligible: 12, minutes: 214, perHour: null, note: 'Amostra insuficiente' }],
  days: Array.from({ length: 17 }, (_, i) => ({ ordinal: 17 - i, date: `2026-05-${String(17 - i).padStart(2, '0')}`, activeMinutes: i % 3 ? 70 : 94, reason: i === 5 ? 'reduced' : i % 4 ? 'budget' : 'complete', sessionId: `s${17 - i}` })),
  adaptive: [
    { modality: 'READ', protocolId: 'r1', enabled: true, state: 'trial', line: 'Ainda estamos comparando as duas formas de praticar. Seu treino continua igual.', reason: 'Faltam pares completos para decidir.', a: { hit: 2, n: 4 }, b: { hit: 3, n: 4 }, secondsA: 1260, secondsB: 1340, coverage: { hit: 4, n: 6 }, waiting: 3, lost: 1, invalid: 1, gapPoints: null, lift: null, day30: { a: { hit: 0, n: 0 }, b: { hit: 0, n: 0 } }, decisionId: null, limits: 'A comparação cobre só uma parte do treino e não mede a jornada inteira.' },
    { modality: 'WRITE', protocolId: 'w1', enabled: true, state: 'personalized', line: 'Na escrita, você resolveu 16 de 20 situações após reconstruir frases e 12 de 20 após traduzir. Vamos usar mais reconstrução em parte do treino.', reason: 'A diferença se manteve em duas semanas seguidas.', a: { hit: 12, n: 20 }, b: { hit: 16, n: 20 }, secondsA: 5400, secondsB: 5520, coverage: { hit: 20, n: 23 }, waiting: 2, lost: 2, invalid: 1, gapPoints: 20, lift: 30.4, day30: { a: { hit: 1, n: 3 }, b: { hit: 2, n: 3 } }, decisionId: 'd1', limits: 'A comparação cobre só uma parte do treino e não mede a jornada inteira.' },
  ],
}
// Jornada completa: nove avaliações por modalidade, a do dia 45 não feita na escrita, 90 treinos e quatro medições.
const task = (ordinal: number, title: string, hit: number, write: number, facts: [number, number], words: number, range: [number, number], reason: string | null, comparison: string | null = null): ProgressView['tasks'][number] => ({
  ordinal, title, version: 'integrada.1', read: { hit, n: 3 }, write, facts: { hit: facts[0], n: facts[1] }, organization: 3, words, range, extended: words >= range[0], minutes: 16, assistance: 'H0', pending: false, autonomy: !reason, verdict: reason ? 'Ainda em prática' : 'Fez sozinho', reason, comparison,
})
const tasks = [task(30, 'Mudança na aula', 2, 56.25, [3, 4], 24, [30, 50], 'Leitura: 2 de 3 respostas certas. Escrita: faltou confirmar o lugar.'), task(60, 'Horta do bairro', 3, 81.25, [4, 4], 52, [45, 70], null), task(90, 'Almoço dos voluntários', 3, 87.5, [5, 5], 78, [70, 100], null)]
const full: ProgressView = {
  ...progress, tasks, cases: [1, 30, 60, 90].flatMap((o, i) => cases(o, [[50 + i * 16, 25 + i * 20, 'Parcial', null], [50 + i * 10, i * 25, 'Ainda em prática', null], [33 + i * 20, i * 20, 'Ainda em prática', i ? null : 'Inverteu a condição obrigatória'], [i * 25, i * 15, 'Ainda em prática', null]])),
  skills: [...progress.skills, ...['Pedir ajuda no suporte', 'Entender um prazo', 'Responder a um convite', 'Descrever um problema'].map((label, i) => ({ ...progress.skills[i % 2]!, skillId: `m${i}`, label }))],
  completed: 90, calendarDays: 104, activeMinutes: 6890, reducedSessions: 5, pending: { waiting: 0, disputed: 0, inconclusive: 0 },
  assessments: [1, 7, 14, 21, 30, 45, 60, 75, 90].flatMap((o, i) => {
    const day = new Date(Date.UTC(2026, 3, 28 + Math.round(o * 1.15))).toISOString().slice(0, 10)
    const six = (from: number, step: number) => Array.from({ length: 6 }, (_, k) => Math.max(0, Math.min(100, from + i * step - k * 9)))
    return [score(o, day, 'READ', six(56, 6)), ...(o === 45 ? [] : [score(o, day, 'WRITE', six(34, 7))])]
  }),
  days: Array.from({ length: 90 }, (_, i) => ({ ordinal: 90 - i, date: new Date(Date.UTC(2026, 3, 28 + Math.round((90 - i) * 1.15))).toISOString().slice(0, 10), activeMinutes: i % 3 ? 78 : 94, reason: i === 1 ? 'exhausted' : i % 19 === 5 ? 'reduced' : i % 4 ? 'budget' : 'complete', sessionId: `s${90 - i}` })),
  vocabulary: { introduced: 996, cognates: 148, consolidated: 402, due: 31, readingMinutes: 1105, textsRead: 81, checks: [[2, '2026-05-01', 248, 2], [32, '2026-06-02', 251, 3], [62, '2026-07-08', 246, 5], [89, '2026-08-10', 253, 5]].map(([ordinal, d, words, hit]) => ({ ordinal: ordinal as number, date: d as string, words: words as number, result: { hit: hit as number, n: 6 } })) },
}
/** Evolução com todos os grupos de "Ver detalhes" abertos. */
const details = ['#nav-progress', '.more > details > summary', ...[1, 2, 3, 4, 5].map((n) => `.more > details > details:nth-of-type(${n}) > summary`)]
/** Os primeiros treinos de uma jornada, sem par semanal e com uma medição corrigida. */
const early: ProgressView = {
  ...emptyProgress, completed: 4, calendarDays: 4, activeMinutes: 269, assessments: [progress.assessments[0]!, progress.assessments[3]!],
  measures: [{ key: 'read', values: [112], stalled: false }, { key: 'accuracy', values: [68], stalled: false }, { key: 'write', values: [3.1], stalled: false }],
  practice: [practice('READ', [14, 22, 14, 19, 3, 22, 0, 0, 0]), practice('WRITE', [9, 24, 9, 20, 6, 24, 0, 0, 0])], cases: progress.cases, days: progress.days.slice(13),
  vocabulary: { ...emptyProgress.vocabulary, introduced: 38, due: 12, readingMinutes: 22, textsRead: 2 },
  checks: [{ date: '2026-04-30', ordinal: 2, pending: 0, right: 2, total: 5, longest: 6, textWords: 19, textScore: 55, textPass: false, answers: [
    { pt: 'Eu trabalho em casa.', answer: 'I work at home.', example: 'I work at home.', pass: true }, { pt: 'Ela não gosta de café.', answer: 'She not like coffee.', example: "She doesn't like coffee.", pass: false },
    { pt: 'Meu irmão mora perto da praia.', answer: 'My brother lives near the beach.', example: 'My brother lives near the beach.', pass: true }, { pt: 'Você pode me ligar amanhã?', answer: '', example: 'Can you call me tomorrow?', pass: false },
    { pt: 'Preciso de um celular novo.', answer: 'I need a cell new.', example: 'I need a new phone.', pass: false },
  ] }],
}
const evidence: EvidenceDetail = {
  ordinal: 17, date: '2026-05-17', entries: [
    { presentationId: 'q0', attemptId: 'e0', prompt: 'Por que a pessoa telefonou para Ana?', passage: short, answer: 'Porque o escritório estava fechado.', verdict: 'pass', score: 100, assistance: 'H0', explanation: null, modality: 'READ', assessment: false, canDispute: false, disputed: false },
    { presentationId: 'q1', attemptId: 'e1', prompt: 'Escreva em inglês: Ontem fui ao escritório.', passage: null, answer: 'Yesterday I go to the office.', verdict: 'miss', score: 0, assistance: 'H0', explanation: 'A ação terminou ontem, então o verbo vai para o passado: went.', modality: 'WRITE', assessment: false, canDispute: true, disputed: false },
  ],
}
const closed: TodayView = { ...dia17, state: 'closed', completed: 17, title: 'Por hoje é só, Wilson.', focusLine: 'Treino 17 de 90 concluído. Volte amanhã.', blocks: [], pendingCount: 2, canMaintain: false, lastSummary: summary }
const finished: TodayView = { ...closed, state: 'finished', ordinal: 90, completed: 90, title: 'Você concluiu os 90 treinos', focusLine: 'O balanço compara o dia 1 com a prova final.', pendingCount: 0, lastSummary: { ...summary, ordinal: 90, subtitle: 'Treino 90 de 90 concluído.', nextReview: null, pendingCount: 0, provisional: false } }
const connected: SettingsView['ai'] = { ...settings.ai, mode: 'subscription', status: 'ready', statusLine: 'Conectado com sua assinatura Claude.', execPath: '/Users/wilson/.local/bin/claude', consentAt: '2026-05-01T12:00:00Z', usedToday: 14 }
const tutorMessage = 'Você já usa went sem pista. O did ainda some nas perguntas, então vamos praticar perguntas curtas sobre o fim de semana.'
const tutorWeeks: ProgressView['tutor'] = {
  weeks: [
    { firstOrdinal: 8, lastOrdinal: 14, date: '2026-05-14', textPt: 'Avançou: contar o que aconteceu ontem, com went e saw.\nVoltou: a ordem das palavras em perguntas.\nMuda: mais perguntas curtas e menos tradução de frases inteiras.' },
    { firstOrdinal: 1, lastOrdinal: 7, date: '2026-05-05', textPt: 'Avançou: localizar horários em mensagens.\nMuda: frases com he e she antes de textos maiores.' },
  ],
  targets: [{ modality: 'READ', chosen: { hit: 6, n: 9 }, others: { hit: 21, n: 28 } }, { modality: 'WRITE', chosen: { hit: 2, n: 4 }, others: { hit: 17, n: 30 } }],
}
const tutorOn: SettingsView['tutor'] = {
  enabled: true, consentAt: '2026-05-01T12:00:00Z', statusLine: 'Última análise: treino 17.', notesAt: '2026-05-17T13:40:00Z', notes: 'Usa went e saw em frases afirmativas sem pista.\nEsquece did em perguntas: “You went there?”. Hipótese: traduz a ordem do português.\nResponde melhor quando o tema é trabalho ou viagem.',
}
const tutorOff: SettingsView['tutor'] = { ...settings.tutor, statusLine: 'Desligado. O treino segue as regras do app.' }
const present: PublicWord = { wordId: 'w1', step: 'present', lemma: 'enough', form: 'enough', formPt: 'suficiente', sentenceEn: 'We have enough time for one more coffee.', sentencePt: 'Temos tempo suficiente para mais um café.', meaningPt: 'suficiente, o bastante', options: [], feedback: null }
const meaning: PublicWord = { ...present, step: 'meaning', sentencePt: null, meaningPt: null, options: ['pouco', 'suficiente, o bastante', 'quase', 'demais'] }
const recall: PublicWord = { ...present, step: 'recall', lemma: null, form: null, sentenceEn: 'Is there ___ room in the car for my bike?', sentencePt: 'Tem espaço suficiente no carro para a minha bicicleta?', meaningPt: 'suficiente, o bastante' }
const at = { index: 3, total: 14 }
const daily: ReadingView = { readingId: 'r17', kind: 'daily', origin: 'app', easy: false, excerpt: false, original: null, savedWords: 0, learned: [], rating: null, title: 'The key under the plant', paragraphs: ['Marta came home late on Thursday. It was raining, and she did not have her key. She looked in her bag, in her coat and in the car. The key was not there.', 'She called her brother, but he did not answer. Then she remembered something. Last year, she put a second key under the big plant near the door.', 'The plant was very heavy. She moved it slowly, and there was the key, dirty but fine. Inside the house, she made tea and wrote a message to her brother: “Do not call back. I am home.”'], source: null, budgetMs: 15 * 60000, activeMs: 3 * 60000, status: 'reading', questions: [], result: null }
const questions: ReadingView['questions'] = [
  ['Qual problema a biblioteca queria resolver?', ['Poucos livros novos', 'Livros devolvidos com atraso', 'Barulho na sala']], ['O que mudou em março?', ['O horário', 'A multa', 'O endereço']], ['Quem sugeriu a mudança?', ['Uma leitora', 'A diretora', 'A prefeitura']],
  ['O que acontece se o livro for perdido?', ['Nada', 'É preciso pagar o livro', 'O cartão é cancelado']], ['Por que o autor cita as crianças?', ['Elas leem mais agora', 'Elas perdem mais livros', 'Elas não pagavam multa']], ['O que ainda não se sabe?', ['Se o resultado vai durar', 'Quantos livros existem', 'Quem paga a conta']],
].map(([promptPt, options], i) => ({ id: `k${i}`, promptPt: promptPt as string, options: options as string[] }))
const measured: ReadingView = { ...daily, readingId: 'r32', kind: 'check', title: 'A library without fines', paragraphs: ['For many years, the city library asked people to pay when they returned a book late. In March, the library stopped doing this. A reader had written a letter to say that some families were afraid to come back.', 'Six months later, more books are coming home. The library still asks people to pay for a lost book. Nobody knows yet if the change will work for a long time.'] }
const nav = (id: string) => [`#nav-${id}`]
const inSession = (screen: SessionView['screen'], session: Partial<SessionView> = {}, extra: Partial<Scenario> = {}): Scenario => ({ today: dia17, screen, session, open: ['#start'], ...extra })
const fail = (errorCode: 'STORAGE_FAILED' | 'BACKUP_INVALID', message: string): Result<never> => ({ ok: false, errorCode, retryable: true, message })

const choices: ReadingChoice[] = [
  { id: 'n1', origin: 'news', title: 'Why small AI models are moving onto your phone', topic: 'ai', known: 82, easy: true, again: false, sourceLabel: 'The Conversation', publishedAt: '2026-05-16' },
  { id: 'n2', origin: 'news', title: 'NASA sends a new telescope to look at the edge of the solar system', topic: 'curiosities', known: 88, easy: false, again: false, sourceLabel: 'NASA', publishedAt: '2026-05-15' },
  { id: 'c1', origin: 'casual', title: 'My flight got cancelled and honestly it was kinda great', topic: 'travel', known: 91, easy: false, again: true, sourceLabel: null, publishedAt: null },
  { id: 'o1', origin: 'own', title: 'Release notes for our design tool', topic: null, known: 74, easy: false, again: false, sourceLabel: null, publishedAt: null },
]
const offer = { ...closed, extraReading: { minutes: 15, kind: 'daily', status: 'available' } } as TodayView
const news: ReadingView = {
  ...daily, readingId: 'rn', origin: 'news', title: 'NASA sends a new telescope to look at the edge of the solar system', excerpt: true, paragraphs: long.split('\n\n'), learned: ['call', 'day', 'before', 'team', 'after', 'person', 'first', 'work', 'open', 'close', 'help', 'time', 'the', 'and'],
  source: { label: 'NASA', url: 'https://www.nasa.gov/news-release/example', author: 'Example Author', license: 'uso público', publishedAt: '2026-05-15' },
}
const newsOn: SettingsView['news'] = { ...settings.news, enabled: true, topics: ['tech', 'ai'], statusLine: 'Última busca em 17 mai. 2026.' }

const message: PublicItem = {
  ...item, presentationId: 'm1', kind: 'compose', skillLabel: 'Mensagem do dia', stimulus: null,
  instructionPt: 'Responda a Denise em inglês. Você só pode na quinta. Use de 40 a 60 palavras.\nQual dia funciona para você\nQuem vai com você\nUma pergunta sobre o lugar',
  passageEn: 'Hi! We need to move our lunch. Is Wednesday or Thursday better for you?\n\nAlso, are you coming alone or with your sister? I have to book the table today.\n\nDenise',
}
const reply = 'Hi, Denise! Thursday is better for me because I work on Wednesday. My sister go with me, so we are two people. She likes your lunch last time. Where is the restaurant? Is there a parking near? Thank you for book the table. See you on Thursday!'
const focus = [{ quote: 'My sister go', advicePt: 'Com uma pessoa só, o verbo ganha uma letra no fim.' }, { quote: 'She likes your lunch last time', advicePt: 'Isso já aconteceu, então o verbo vai para o passado.' }]
const running: PublicItem = { ...reading, presentationId: 't2', instructionPt: 'O que acontece quando um chamado de nível um chega no sábado?', passageEn: long, position: { index: 2, total: 4 }, responseLocale: 'pt-BR', options: ['A pessoa de plantão liga para o cliente antes de escrever.', 'O chamado espera até segunda de manhã.', 'O cliente recebe primeiro uma mensagem curta.'] }

export const scenarios: Record<string, Scenario> = {
  'hoje-dia17': { today: dia17 },
  'hoje-dia1': { today: { ...dia17, state: 'first', ordinal: 1, completed: 0, calendarDays: 0, track: 'diagnostic', title: 'Seu ponto de partida', focusLine: 'Vamos descobrir o que você já lê e escreve sem ajuda.', reason: 'O diagnóstico escolhe por onde seu treino começa. Você não precisa acertar para continuar.', blocks: [{ kind: 'core', title: 'Diagnóstico', minutes: 30 }, { kind: 'read', title: 'Situações de leitura', minutes: 25 }, { kind: 'write', title: 'Situações de escrita e prática', minutes: 35 }], durationLabel: '1h40 com pausas', ctaLabel: 'Começar diagnóstico', canMaintain: false }, settings: { adaptive: { enabled: false, asked: false, revision: 1 } }, progress: emptyProgress },
  'hoje-motivo': { today: dia17, open: ['button.focus'] },
  'hoje-retomada': { today: { ...dia17, state: 'resume', ctaLabel: 'Retomar dia 17 · 32 min restantes', remainingMinutes: 32, durationLabel: '', canMaintain: false, notice: 'Modo local · correções de texto aguardando conexão' } },
  'hoje-encerrado': { today: closed },
  'hoje-aviso': { today: { ...dia17, notice: 'Modo local · correções de texto aguardando conexão', tutorMessage } },
  // Tudo o que o dia concluído pode mostrar, com o recado no limite de 280 caracteres.
  'hoje-encerrado-cheio': { today: { ...closed, tutorMessage: `${tutorMessage} Quando a frase fala de ontem, procure primeiro a palavra que marca o tempo e só depois escolha o verbo. Se travar, escreva a parte que já sabe e siga em frente, sem parar.`.slice(0, 280), extraReading: { minutes: 15, kind: 'check', status: 'available' } } },
  'hoje-final': { today: { ...finished, tutorMessage, extraReading: { minutes: 15, kind: 'daily', status: 'available' } } },
  'hoje-longo': { today: { ...dia17, focusLine: 'Hoje você vai praticar como pedir desculpas, explicar um atraso e combinar um novo horário por mensagem.', blocks: dia17.blocks.map((b) => ({ ...b, title: `${b.title} com situações de trabalho e viagem` })) } },
  'hoje-atualizar': { today: dia17, on: { getUpdate: () => ({ version: '2.7.2', notice: null }) } },
  'hoje-atualizado': { today: dia17, on: { getUpdate: () => ({ version: null, notice: 'Atualizado para a versão 2.7.2.' }) } },
  'hoje-nao-atualizou': { today: dia17, on: { getUpdate: () => ({ version: '2.7.2', notice: 'Não atualizou. Seu progresso está intacto.' }) } },
  'hoje-final-atualizar': { today: { ...closed, tutorMessage }, on: { getUpdate: () => ({ version: '2.7.2', notice: null }) } },
  recuperacao: { today: { ...dia17, state: 'recovery', title: 'Seus dados precisam de atenção', recoveryMessage: 'O banco de dados não passou na verificação. O arquivo original foi preservado. Restaure um backup para continuar.' } },
  concluido: { today: finished, progress: { ...progress, completed: 90, calendarDays: 104, followup: { available: true, availableOn: '2026-09-10', status: 'none' }, report: { firstOrdinal: 1, lastOrdinal: 90, lines: ['Leitura: de 33 para 83 pontos.', 'Escrita: de 11 para 71 pontos.', 'Ainda em prática: comparar duas propostas.'] } } },
  exposicao: inSession({ type: 'item', item: { ...item, mode: 'exposure', instructionPt: 'Leia o exemplo com atenção', stimulus: null, model: { en: 'She went home after the meeting.', note: [], scenes: dayScenes(17) } } }),
  escrita: inSession({ type: 'item', item }),
  'escrita-pistas': inSession({ type: 'item', item: { ...item, assistance: 'H2', hints: ['A ação já terminou.', 'O passado de go é irregular.'], hintsLeft: 1, attemptNo: 2, draft: 'Yesterday I go to the office.', reread: null, draftRevision: 3 } }, { activeMs: 52 * 60000 }),
  leitura: inSession({ type: 'item', item: reading }, { blockLabel: 'Leitura' }),
  situacao: inSession({ type: 'item', item: {
    ...item, presentationId: 's1', kind: 'transfer', skillLabel: 'I am, I’m', stimulus: null,
    instructionPt: 'Você chega à recepção de uma clínica de fisioterapia onde só se fala inglês. Neste exercício, seu nome é Rafael. Diga quem você é. Use I am ou I’m.',
    situation: [[{ text: 'Você chega à recepção de uma clínica de fisioterapia onde só se fala inglês. Neste exercício, seu nome é Rafael. Diga quem você é. Use ', en: false }, { text: 'I am', en: true }, { text: ' ou ', en: false }, { text: 'I’m', en: true }, { text: '.', en: false }]],
  } }, { blockLabel: 'Escrita' }),
  'mensagem': inSession({ type: 'item', item: message }, { blockLabel: 'Escrita' }),
  'mensagem-inicio': inSession({ type: 'item', item: { ...message, instructionPt: 'Responda a Denise em inglês. Faça duas frases.\nQual dia funciona para você\nQuem vai com você', passageEn: 'Hi! Is Wednesday or Thursday better for you?\n\nAre you coming with your sister?\n\nDenise' } }, { blockLabel: 'Escrita' }),
  'mensagem-blocos': inSession({ type: 'item', item: { ...message, draft: reply, assistance: 'H1', hintsLeft: 2, hints: ['Blocos que ajudam: I can make it on (consigo ir na); would it be possible to (seria possível); let me know (me avise).'] } }, { blockLabel: 'Escrita' }),
  'correcao-artigo': inSession({ type: 'feedback', item: message, feedback: { ...missed, verdict: 'pass', answer: 'Nice to meet you, I’m wilson. I am software developer', title: 'Dá para entender. Reescreva com estes ajustes.', points: [{ quote: 'I am software developer', advicePt: 'Em inglês, profissão no singular pede artigo antes do nome.' }, { quote: 'wilson', advicePt: 'Nomes próprios começam com letra maiúscula.' }], suggestionEn: null, explanationPt: null, next: 'retry', canDispute: true, canFix: false } }, { blockLabel: 'Escrita' }),
  'mensagem-correcao': inSession({ type: 'feedback', item: message, feedback: { ...missed, verdict: 'pass', answer: reply, title: 'Dá para entender. Reescreva com estes ajustes.', points: focus, suggestionEn: null, explanationPt: null, next: 'retry', canDispute: true, canFix: false } }, { blockLabel: 'Escrita' }),
  'mensagem-reescrita': inSession({ type: 'item', item: { ...message, attemptNo: 2, draft: reply, focus } }, { blockLabel: 'Escrita' }),
  'mensagem-pendente': inSession({ type: 'feedback', item: message, feedback: { ...missed, verdict: 'pending', answer: reply, title: 'Resposta salva. A correção fica para depois.', points: ['Você respondeu às duas perguntas de Denise?', 'Cada frase tem quem faz a ação e um verbo?', 'Os verbos combinam com o dia de que você fala?'].map((advicePt) => ({ quote: null, advicePt })), suggestionEn: null, explanationPt: null, next: 'advance', canDispute: false, canFix: false } }, { blockLabel: 'Escrita' }),
  'texto-corrido': inSession({ type: 'item', item: running }, { blockLabel: 'Leitura' }),
  'texto-corrido-correcao': inSession({ type: 'feedback', item: running, feedback: { ...missed, answer: running.options[1]!, title: 'Ainda não.', points: [{ quote: null, advicePt: 'Releia a frase sobre sábado e domingo.' }], suggestionEn: null, explanationPt: null, next: 'retry', canDispute: false, canFix: false } }, { blockLabel: 'Leitura' }),
  'leitura-longa': inSession({ type: 'item', item: { ...reading, instructionPt: 'O que a pessoa de plantão deve fazer se um chamado de nível um chegar no domingo?', passageEn: long, source: { label: 'Texto original do Read90', url: 'https://example.com' } } }, { blockLabel: 'Leitura' }),
  'leitura-cronometrada': inSession({ type: 'item', item: { ...reading, instructionPt: 'Leia o texto no seu ritmo. Depois ele some e vêm quatro perguntas.', timedReading: true } }, { blockLabel: 'Leitura' }),
  opcoes: inSession({ type: 'item', item: { ...reading, kind: 'read_fact', instructionPt: 'Quando a pessoa deve voltar?', options: ['Na quinta-feira', 'Na sexta-feira', 'No sábado'] } }, { blockLabel: 'Leitura' }),
  prova: inSession({ type: 'item', item: exam }, { blockLabel: 'Avaliação', activeMs: 9 * 60000 }),
  erro: inSession({ type: 'feedback', item, feedback: missed }),
  'correcao-prova': inSession({ type: 'feedback', item: exam, feedback: { ...missed, next: 'advance' } }),
  'correcao-uma-palavra': inSession({ type: 'feedback', item: { ...reading, instructionPt: 'Qual é o papel de Carla na turma? Diga o que no texto mostra isso.', passageEn: "Good morning, everyone! I'm Carla. Welcome to the class. Please open your books and write your names." }, feedback: { ...missed, answer: 'Professora', title: 'Quase lá.', points: [{ quote: null, advicePt: 'Faltou dizer o que no texto mostra o papel de Carla. Cite uma fala ou ação dela.' }], suggestionEn: null, explanationPt: null, next: 'retry' } }, { blockLabel: 'Treino' }),
  'correcao-oculta': inSession({ type: 'feedback', item: { ...reading, passageHidden: true, passageEn: long }, feedback: { ...missed, next: 'advance' } }, { blockLabel: 'Leitura' }),
  acerto: inSession({ type: 'feedback', item, feedback: passed }),
  'acerto-ajuste': inSession({ type: 'feedback', item: { ...item, instructionPt: 'Em um encontro com amigos, uma pessoa que você ainda não conhece se aproxima. Neste exercício, você é Lucas. Escreva em inglês uma ou duas frases curtas para cumprimentar essa pessoa e dizer o seu nome, usando I am ou I\'m.', stimulus: null }, feedback: { ...passed, answer: 'Hello, I am Lucas. a you?', title: 'Falta só um ajuste.', points: [{ quote: 'a you?', advicePt: 'Esse final ficou incompleto e não dá para entender bem. Se quis devolver a pergunta, comece com “And”; se quis perguntar o nome, escreva a pergunta completa.' }], suggestionEn: 'Hello, I am Lucas. And you?', explanationPt: null } }),
  espera: inSession({ type: 'waiting', item: { ...item, draft: 'I was at the office yesterday.' } }),
  'jogo-robo': inSession({ type: 'game', game: { gameId: 'g1', kind: 'robot', missions: MISSIONS.filter(m => ['r06', 'r12'].includes(m.id)) } }, { blockLabel: 'Jogo' }),
  'jogo-cafe': inSession({ type: 'game', game: { gameId: 'g2', kind: 'cafe', ...makeCafe('foto', 12) } }, { blockLabel: 'Jogo' }),
  'jogo-detetive': inSession({ type: 'game', game: { gameId: 'g3', kind: 'detective', ...makeDetective('foto', 24) } }, { blockLabel: 'Jogo' }),
  intervalo: inSession({ type: 'break', minutes: 5, startedAt: new Date(Date.now() - 72_000).toISOString(), kind: 'move' }, { status: 'BREAK' }),
  'intervalo-calmo': inSession({ type: 'break', minutes: 5, startedAt: new Date(Date.now() - 72_000).toISOString(), kind: 'calm' }, { status: 'BREAK' }),
  pausa: inSession({ type: 'paused', reason: 'Você pausou o treino.', remainingMinutes: 63 }, { status: 'PAUSED' }),
  'ainda-lendo': inSession({ type: 'idle-check' }),
  fadiga: inSession({ type: 'fatigue-check' }),
  'desistencia-agrupada': inSession({ type: 'group-unknown', band: 3, count: 4 }, { blockLabel: 'Diagnóstico' }),
  conclusao: inSession({ type: 'summary', summary }, { status: 'CLOSING' }),
  evolucao: { today: closed, open: nav('progress') },
  'evolucao-vazia': { today: dia17, progress: emptyProgress, open: nav('progress') },
  'evolucao-um-ponto': { today: dia17, open: nav('progress'), progress: { ...emptyProgress, completed: 1, calendarDays: 1, activeMinutes: 88, assessments: [progress.assessments[0]!, score(1, '2026-04-28', 'WRITE', [40, 25, 0, 0, 0, null])], practice: [practice('READ', [3, 6, 3, 5, 1, 6, 0, 0, 0]), practice('WRITE', [1, 4, 1, 4, 2, 4, 0, 0, 0])], days: [{ ordinal: 1, date: '2026-04-28', activeMinutes: 88, reason: 'budget', sessionId: 's1' }], vocabulary: { ...emptyProgress.vocabulary, introduced: 6, due: 6 } } },
  'evolucao-sem-nota': { today: closed, open: nav('progress'), progress: { ...progress, assessments: [score(1, '2026-04-28', 'READ', [100, 50, 50, 0, 0, 0]), score(1, '2026-04-28', 'WRITE', [40, 25, 0, 0, 0, 0]), score(7, '2026-05-05', 'READ', [100, 100, 50, 50, 0]), score(7, '2026-05-05', 'WRITE', [100, 45, 30, 0, 0, 0])] } },
  'evolucao-queda': { today: closed, open: nav('progress'), progress: { ...progress, assessments: [score(1, '2026-04-28', 'READ', [100, 50, 50, 0, 0, 0]), score(7, '2026-05-05', 'READ', [50, 50, 50, 50, 0, 0]), score(1, '2026-04-28', 'WRITE', [100, 100, 100, 100, 100, 70]), score(7, '2026-05-05', 'WRITE', [40, 25, 0, 0, 0, 0])] } },
  'evolucao-4': { today: closed, open: nav('progress'), progress: early },
  'evolucao-30': { today: closed, open: nav('progress'), progress: { ...full, completed: 30, calendarDays: 34, activeMinutes: 2310, tasks: tasks.slice(0, 1), cases: full.cases.filter((c) => c.ordinal <= 30), assessments: full.assessments.filter((a) => a.ordinal <= 30), days: full.days.slice(60), vocabulary: { ...full.vocabulary, introduced: 322, cognates: 61, consolidated: 118, due: 17, readingMinutes: 361, textsRead: 27, checks: full.vocabulary.checks.slice(0, 1) } } },
  'evolucao-90': { today: finished, open: nav('progress'), progress: full },
  'evolucao-90-detalhes': { today: finished, open: details, progress: full },
  'evolucao-evidencia': { today: closed, open: ['#nav-progress', '#day-s17'] },
  reteste: { today: finished, open: nav('progress'), progress: { ...progress, tasks: [...tasks, task(120, 'Hospedagem para a família', 3, 81.25, [5, 5], 74, [70, 100], null, 'Dia 90: leitura 3 de 3 e pedido cumprido. Reteste: leitura 3 de 3 e pedido cumprido.')], completed: 90, calendarDays: 140, vocabulary: { introduced: 996, cognates: 148, consolidated: 402, due: 31, readingMinutes: 1105, textsRead: 81, checks: [[2, '2026-05-01', 248, 2], [32, '2026-06-02', 251, 3], [62, '2026-07-08', 246, 5], [89, '2026-08-10', 253, 5]].map(([ordinal, d, words, hit]) => ({ ordinal: ordinal as number, date: d as string, words: words as number, result: { hit: hit as number, n: 6 } })) }, followup: { available: true, availableOn: '2026-09-10', status: 'done' }, cases: [...progress.cases, ...cases(120, [[100, 80, 'Fez sozinho', null], [100, 60, 'Parcial', null], [67, 55, 'Parcial', null], [100, 75, 'Fez sozinho', null]])], assessments: [...progress.assessments, score(90, '2026-08-11', 'READ', [100, 100, 100, 100, 67, 33]), score(120, '2026-09-12', 'READ', [100, 100, 100, 67, 67, 67])], adaptive: [...progress.adaptive, { ...progress.adaptive[0]!, modality: 'WRITE', protocolId: 'w2' }] } },
  'professor-hoje': { today: { ...dia17, tutorMessage }, open: ['button.focus'] },
  'professor-encerrado': { today: { ...closed, tutorMessage } },
  'professor-evolucao': { today: closed, progress: { ...progress, tutor: tutorWeeks }, open: details },
  'professor-preferencias': { today: dia17, settings: { ai: connected, tutor: tutorOn }, open: nav('settings') },
  'professor-desligado': { today: dia17, settings: { ai: connected, tutor: tutorOff }, open: nav('settings') },
  'palavra-nova': inSession({ type: 'words', word: present, position: at }, { blockLabel: 'Revisão' }),
  'palavra-sentido': inSession({ type: 'words', word: meaning, position: at }, { blockLabel: 'Revisão' }),
  'palavra-lacuna': inSession({ type: 'words', word: recall, position: at }, { blockLabel: 'Revisão' }),
  'palavra-certa': inSession({ type: 'words', word: { ...meaning, feedback: { correct: true, answer: 'enough', meaningPt: 'suficiente, o bastante' } }, position: at }, { blockLabel: 'Revisão' }),
  'palavra-familia': inSession({ type: 'words', word: { ...meaning, lemma: 'improve', sentenceEn: 'I want to improve my English this year.', sentencePt: null, feedback: { correct: true, answer: 'melhorar', meaningPt: 'melhorar', family: [{ form: 'improvement', meaningPt: 'melhoria' }, { form: 'improved', meaningPt: 'melhorado' }] } }, position: at }, { blockLabel: 'Revisão' }),
  'palavra-errada': inSession({ type: 'words', word: { ...recall, lemma: 'enough', form: 'enough', feedback: { correct: false, answer: 'enough', meaningPt: 'suficiente, o bastante' } }, position: at }, { blockLabel: 'Revisão' }),
  'leitura-extra-oferta': { today: { ...closed, extraReading: { minutes: 15, kind: 'daily', status: 'available' } } },
  'leitura-extra-oferta-sem-tempo': { today: { ...closed, extraReading: { minutes: 0, kind: 'daily', status: 'full' } } },
  'leitura-extra': { today: { ...closed, extraReading: { minutes: 12, kind: 'daily', status: 'open' } }, reading: daily, open: ['#extra-reading'] },
  'leitura-extra-fim': { today: { ...closed, extraReading: { minutes: 12, kind: 'daily', status: 'open' } }, reading: { ...daily, status: 'done' }, open: ['#extra-reading'] },
  'leitura-escolha': { today: offer, open: ['#extra-reading'] },
  'leitura-escolha-vazia': { today: offer, choices: [], open: ['#extra-reading'] },
  'leitura-colar': { today: offer, open: ['#extra-reading', '#paste-text'] },
  'leitura-noticia': { today: { ...offer, extraReading: { minutes: 15, kind: 'daily', status: 'open' } }, reading: news, open: ['#extra-reading'] },
  'leitura-facil': { today: { ...offer, extraReading: { minutes: 15, kind: 'daily', status: 'open' } }, reading: { ...news, easy: true, excerpt: false, title: 'Why small AI models are moving onto your phone', original: { title: 'Why small language models are migrating to handheld devices', paragraphs: ['Compact language models have begun migrating from data centers to handheld devices, a shift driven by cost, latency and privacy.'], excerpt: true }, source: { label: 'The Conversation: Why small language models are migrating to handheld devices', url: 'https://theconversation.com/example', author: 'Example Author', license: 'CC BY-ND', publishedAt: '2026-05-16' } }, open: ['#extra-reading'] },
  'leitura-noticia-fim': { today: { ...offer, extraReading: { minutes: 15, kind: 'daily', status: 'open' } }, reading: { ...news, status: 'done', savedWords: 2 }, choices: choices.slice(1), open: ['#extra-reading'] },
  'preferencias-noticias': { today: dia17, open: [...nav('settings'), '.pref:nth-child(3) summary'] },
  'preferencias-noticias-ligadas': { today: dia17, open: [...nav('settings'), '.pref:nth-child(3) summary'], settings: { news: newsOn } },
  'medicao-leitura': { today: { ...closed, extraReading: { minutes: 15, kind: 'check', status: 'available' } }, reading: measured, open: ['#extra-reading'] },
  'medicao-perguntas': { today: { ...closed, extraReading: { minutes: 15, kind: 'check', status: 'open' } }, reading: { ...measured, status: 'questions', paragraphs: [], questions }, open: ['#extra-reading'] },
  'medicao-fim': { today: { ...closed, extraReading: { minutes: 15, kind: 'check', status: 'open' } }, reading: { ...measured, status: 'done', paragraphs: [], result: { hit: 4, n: 6 } }, open: ['#extra-reading'] },
  preferencias: { today: dia17, open: nav('settings') },
  'preferencias-atualizar': { today: dia17, open: nav('settings'), on: { getUpdate: () => ({ version: '2.7.2', notice: null }) } },
  'preferencias-conectado': { today: dia17, open: nav('settings'), settings: { ai: { ...settings.ai, mode: 'subscription', status: 'ready', statusLine: 'Conectado com sua assinatura Claude.', execPath: '/Users/wilson/.local/bin/claude', consentAt: '2026-05-01T12:00:00Z', usedToday: 14, failuresToday: 1 } } },
  'preferencias-perfil-novo': { today: dia17, open: [...nav('settings'), '.pref:last-child summary'], settings: { adaptive: { enabled: true, asked: false, revision: 0 } } },
  'preferencias-backup-falhou': { today: dia17, open: nav('settings'), settings: { storage: { ...settings.storage, backupFailedAt: '2026-05-17T13:40:00Z' } } },
  'preferencias-escolha': { today: dia17, open: [...nav('settings'), '.pref:last-child summary'], settings: { adaptive: { enabled: false, asked: false, revision: 1 } } },
  'preferencias-ia': { today: { ...dia17, state: 'first' }, open: ['#configure-ai'] },
  ...Object.fromEntries([['conta', 1], ['perfil', 4], ['backup', 5], ['avancado', 6]].map(([n, i]) => [`preferencias-aberta-${n}`, { today: dia17, open: [...nav('settings'), `.pref:nth-child(${i}) summary`], settings: { ai: connected, tutor: tutorOn } }])),
  'preferencias-aberta-professor': { today: dia17, open: [...nav('settings'), '.pref:nth-child(2) summary'], settings: { ai: connected, tutor: tutorOn } },
  'preferencias-limite': { today: dia17, open: nav('settings'), settings: { ai: { ...connected, status: 'limit', statusLine: 'O Claude informou que o limite do plano foi atingido. Renova: 3pm (America/Sao_Paulo). As correções aguardam sua retomada.', renewsAt: '3pm (America/Sao_Paulo)' }, tutor: tutorOn } },
  'preferencias-sem-claude': { today: dia17, open: nav('settings'), settings: { ai: { ...connected, status: 'missing-cli', statusLine: 'O Claude Code não foi encontrado neste Mac.', execPath: null } } },
  'erro-gravacao': inSession({ type: 'item', item }, {}, { on: { saveDraft: () => fail('STORAGE_FAILED', 'Não foi possível gravar.'), pause: () => fail('STORAGE_FAILED', 'Não foi possível gravar.') } }),
}

/** window.read90 falso: devolve o estado do cenário e registra as chamadas em window.calls. */
export function install(s: Scenario) {
  const state: State = { today: s.today, progress: s.progress ?? progress, settings: { ...settings, ...s.settings }, session: null }
  const listeners = new Set<(e: AppEvent) => void>()
  const calls: { name: string; input: any }[] = []
  const base: SessionView = { sessionId: 's', revision: 1, ordinal: s.today.ordinal, track: s.today.track, status: 'ACTIVE', blockLabel: 'Escrita', activeMs: 32 * 60000, budgetMs: 95 * 60000, screen: { type: 'item', item }, ...s.session, ...(s.screen ? { screen: s.screen } : {}) }
  const next = (screen: SessionView['screen'], status: SessionView['status'] = 'ACTIVE') => (state.session = { ...state.session!, revision: state.session!.revision + 1, status, screen })
  const now = () => (state.session!.screen as { item: PublicItem }).item
  let revision = 0
  let reading = s.reading ?? daily
  let list = s.choices ?? choices
  const handlers: Partial<Record<CommandName, Handler>> = {
    getToday: () => state.today,
    startOrResume: () => (state.session = base),
    saveDraft: () => ({ reread: null, draftRevision: ++revision, savedAt: new Date().toISOString() }),
    heartbeat: () => ({ activeMs: state.session!.activeMs }),
    requestHint: (i) => next({ type: 'item', item: { ...now(), assistance: `H${i.grade}` as 'H1', hints: ['A ação já terminou.', 'O passado de go é irregular.', 'Outro exemplo: “She went home.”'].slice(0, i.grade), hintsLeft: 3 - i.grade } }),
    lookupWord: (i) => ({ word: i.word, notePt: 'significado no contexto da frase', view: next({ type: 'item', item: { ...now(), assistance: 'H1' } }) }),
    finishReading: () => next({ type: 'item', item: { ...now(), passageHidden: true, instructionPt: 'Por que a pessoa telefonou para Ana?' } }),
    reopenPassage: () => next({ type: 'item', item: { ...now(), passageHidden: false } }),
    submitAnswer: (i) => next(now().assessment ? { type: 'item', item: { ...exam, presentationId: 'q2', position: { index: 4, total: 12 } } } : { type: 'feedback', item: now(), feedback: { ...(/went/.test(i.text) ? passed : missed), answer: i.text } }),
    nextItem: () => next(state.session!.screen.type === 'words' ? { type: 'words', word: recall, position: { ...at, index: 4 } } : { type: 'item', item: { ...now(), mode: 'answer', attemptNo: 2, draft: '' } }),
    endGame: () => next({ type: 'item', item }),
    answerWord: (i) => {
      const { word, position } = state.session!.screen as { word: PublicWord; position: typeof at }
      const right = word.step === 'recall' ? 'enough' : 'suficiente, o bastante'
      return next(word.step === 'present' ? { type: 'words', word: meaning, position } : { type: 'words', position, word: { ...word, lemma: 'enough', form: 'enough', feedback: { correct: i.text.trim() === right, answer: 'enough', meaningPt: 'suficiente, o bastante' } } })
    },
    readingChoices: () => list,
    addOwnText: (i) => { const c: ReadingChoice = { id: 'o2', origin: 'own', title: i.title, topic: null, known: 69, easy: false, again: false, sourceLabel: null, publishedAt: null }; list = [c, ...list]; return c },
    deleteOwnText: (i) => (list = list.filter((c) => c.id !== i.choiceId)),
    saveReadingWord: () => { reading = { ...reading, savedWords: reading.savedWords + 1 }; return { status: 'saved' } },
    askDoubt: ({ question }: { question: string }) => (question.includes('limite') ? { status: 'unavailable', answerPt: 'O restante do limite de hoje fica para as correções. Tente amanhã.' } : { status: 'ready', answerPt: 'Artigo é a palavrinha antes do nome, como “um” em português. Exemplo: I am a teacher (sou professor).' }),
    explainExcerpt: () => ({ status: 'ready', notePt: 'Quer dizer que o trabalho parou de vez, sem outro jeito de terminar a tarefa.' }),
    rateReading: (i) => (reading = { ...reading, rating: i.rating }),
    setNews: (i) => (state.settings = { ...state.settings, news: { ...state.settings.news, ...i } }),
    startReading: () => reading,
    readingBeat: () => ({ activeMs: reading.activeMs }),
    readingLookup: (i) => ({ word: i.word, notePt: 'significado na frase' }),
    endReading: () => (reading = reading.kind === 'check' ? { ...reading, status: 'questions', paragraphs: [], questions } : { ...reading, status: 'done' }),
    answerReading: () => (reading = { ...reading, status: 'done', questions: [], result: { hit: 4, n: 6 } }),
    deferGrade: () => next({ type: 'item', item: { ...item, presentationId: 'q2' } }),
    reportItem: () => next({ type: 'item', item: { ...item, presentationId: 'q3', stimulus: 'No sábado, fomos ao mercado.' } }),
    pause: () => next({ type: 'paused', reason: 'Você pausou o treino.', remainingMinutes: 63 }, 'PAUSED'),
    resume: () => next(base.screen.type === 'paused' || base.screen.type === 'break' ? { type: 'item', item } : base.screen),
    confirmActivity: () => next({ type: 'item', item }),
    answerFatigue: () => next({ type: 'item', item }),
    answerGroupUnknown: () => next({ type: 'item', item: exam }),
    finish: () => { state.today = closed; return next({ type: 'summary', summary }, 'COMPLETED') },
    reviewGrade: () => ({ status: 'queued', message: 'Pedido de revisão registrado. O resultado aparece em Evolução.' }),
    getProgress: () => state.progress,
    getEvidence: () => evidence,
    getDecisionEvidence: () => ({ decisionId: 'd1', date: '2026-05-16', state: 'personalized', reasons: ['Diferença de 20 pontos percentuais em 20 pares', 'Acertos sem ajuda, de 7 a 14 dias depois: 12 de 20 após traduzir; 16 de 20 após reconstruir.'], situations: [{ arm: 'Após reconstruir', prompt: 'Conte aonde você foi no sábado.', answer: 'I went to the park.', date: '2026-05-14' }, { arm: 'Após traduzir', prompt: 'Conte onde você almoçou.', answer: 'I eat at home yesterday.', date: '2026-05-15' }] }),
    getSettings: () => state.settings,
    updateSettings: ({ dailyLimit, ...i }) => (state.settings = { ...state.settings, ...i, ai: { ...state.settings.ai, dailyLimit: dailyLimit ?? state.settings.ai.dailyLimit } }),
    configureAI: (i) => (state.settings = { ...state.settings, ai: { ...state.settings.ai, mode: i.mode, status: i.mode === 'local' ? 'unchecked' : 'ready', statusLine: i.mode === 'local' ? settings.ai.statusLine : 'Conectado com sua assinatura Claude.' } }),
    testAI: () => state.settings,
    pickExecutable: () => state.settings,
    retryPending: () => state.settings,
    setAdaptiveEnabled: (i) => (state.settings = { ...state.settings, adaptive: { enabled: i.value, asked: true, revision: i.revision + 1 } }),
    setTutor: (i) => (i.enabled && !i.consent && !state.settings.tutor.consentAt ? { ok: false, errorCode: 'NOT_ALLOWED', retryable: false, message: 'Falta a autorização.' }
      : (state.settings = { ...state.settings, tutor: { ...state.settings.tutor, enabled: i.enabled, consentAt: state.settings.tutor.consentAt ?? '2026-05-18T12:00:00Z', statusLine: i.enabled ? 'Ligado. A próxima análise acontece no fim do próximo treino.' : tutorOff.statusLine } })),
    eraseTutorNotes: () => (state.settings = { ...state.settings, tutor: { ...state.settings.tutor, notes: '', notesAt: null } }),
    getPending: () => [{ jobId: 'j1', label: 'Mensagem para confirmar horário', status: 'Aguardando conexão', since: '2026-05-16T12:00:00Z' }],
    exportReport: () => ({ path: '/Users/wilson/Documents/read90-relatorio.html' }),
    exportBackup: () => ({ path: '/Users/wilson/Documents/read90-backup.zip' }),
    previewRestore: () => ({ token: 't', createdAt: '2026-05-15T12:00:00Z', completed: 15, attempts: 412, cards: 96, pending: 1, version: '2.3.0' }),
    restoreBackup: () => { state.today = dia17; return { restored: true } },
    newProgram: () => (state.today = scenarios['hoje-dia1']!.today),
    openExternal: () => ({ opened: true }),
    dictate: () => ({ started: true }),
    getUpdate: () => ({ version: null, notice: null }),
    applyUpdate: () => ({ started: true }),
    // Um décimo de segundo de silêncio.
    speak: () => { const b = new Uint8Array(44 + 4410), v = new DataView(b.buffer); [...'RIFF'].forEach((c, i) => { b[i] = c.charCodeAt(0) }); v.setUint32(4, 36 + 4410, true); [...'WAVEfmt '].forEach((c, i) => { b[8 + i] = c.charCodeAt(0) }); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); [...'data'].forEach((c, i) => { b[36 + i] = c.charCodeAt(0) }); v.setUint32(40, 4410, true); return b },
    ...s.on,
  }
  const read90 = {
    async call(name: CommandName, input: unknown) {
      calls.push({ name, input: structuredClone(input) })
      await new Promise((r) => setTimeout(r, s.delay?.[name] ?? 5))
      const out = handlers[name]!(input, state) as Result<unknown>
      return out && typeof out === 'object' && 'ok' in out ? out : ok(out)
    },
    on: (l: (e: AppEvent) => void) => { listeners.add(l); return () => listeners.delete(l) },
  } as unknown as Read90Api
  Object.assign(window, { read90, calls, emit: (e: AppEvent) => listeners.forEach((l) => l(e)), state, override: (n: CommandName, r: unknown) => { handlers[n] = () => r } })
}
