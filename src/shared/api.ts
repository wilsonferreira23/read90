// Contrato IPC (PRD §13.3). Único arquivo que renderer, preload e main compartilham.
// Nada aqui pode carregar gabarito, rubrica, fatos privados ou método experimental.
import type { Drawing, Frame, Level } from '../domain/explain.ts'
import type { ErrorRate, WeeklyMeasure } from '../domain/metrics.ts'
import type { Cafe } from '../content/games/cafe.ts'
import type { Detective } from '../content/games/detective.ts'
import type { Mission } from '../content/games/robot.ts'

/** Caracteres de uma resposta enviada. */
export const MAX_ANSWER = 20_000
export type Modality = 'READ' | 'WRITE'
export type Track = 'normal' | 'intensive' | 'diagnostic' | 'intermediate' | 'milestone' | 'final' | 'maintenance' | 'followup'
export type SessionStatus = 'PLANNED' | 'ACTIVE' | 'BREAK' | 'PAUSED' | 'CLOSING' | 'COMPLETED'
export type Assistance = 'H0' | 'H1' | 'H2' | 'H3' | 'H4'

export type ErrorCode =
  | 'INVALID_INPUT' | 'CONFLICT' | 'STALE_REVISION' | 'NOT_FOUND' | 'NOT_ALLOWED' | 'DAY_CLOSED'
  | 'CONTENT_MISSING' | 'STORAGE_FAILED' | 'BACKUP_INVALID' | 'CANCELLED' | 'AI_UNAVAILABLE' | 'INTERNAL'

/** `current` traz o estado vigente quando a revisão enviada está defasada (não apaga o rascunho da tela). */
export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; errorCode: ErrorCode; retryable: boolean; message: string; current?: unknown }

export type Fraction = { hit: number; n: number }

// ---------- Hoje ----------
export type PlanBlock = { kind: 'review' | 'core' | 'read' | 'write'; title: string; minutes: number }
export type TodayView = {
  /** first: dia 1 nunca iniciado. closed: já concluiu ou fez manutenção hoje. finished: 90 concluídos. recovery: banco com problema. */
  state: 'first' | 'planned' | 'resume' | 'closed' | 'finished' | 'recovery'
  programId: string
  profileName: string
  ordinal: number
  completed: number
  calendarDays: number
  track: Track
  title: string
  focusLine: string
  /** Justificativa revelada ao clicar no objetivo. Só números calculados. */
  reason: string
  blocks: PlanBlock[]
  activeMinutes: number
  breakMinutes: number
  /** Ex.: "1h45 com pausas" */
  durationLabel: string
  ctaLabel: string
  remainingMinutes: number | null
  pendingCount: number
  /** Aviso discreto, ex.: "Modo local · correções de texto aguardando conexão". */
  notice: string | null
  canMaintain: boolean
  lastSummary: SummaryView | null
  recoveryMessage: string | null
  /** Leitura extra opcional, depois do treino do dia. `full`: não sobrou tempo dos 110 min da data. null quando não há leitura a oferecer. */
  extraReading: { minutes: number; kind: 'daily' | 'check'; status: 'available' | 'open' | 'done' | 'full' } | null
  /** Recado do professor; null sem recado, desligado ou ainda em análise. */
  tutorMessage: string | null
}

// ---------- Sessão ----------
export type PublicItem = {
  presentationId: string
  seq: number
  kind: string
  modality: Modality
  /** exposure: só leitura do exemplo, botão "Continuar". answer: exige resposta. */
  mode: 'exposure' | 'answer'
  /** true em núcleo, casos, final e reteste: sem dica, sem feedback, sem "Ver pista". */
  assessment: boolean
  skillLabel: string
  instructionPt: string
  passageEn: string | null
  stimulus: string | null
  /** Idioma do estímulo, para o atributo lang. */
  stimulusLocale: 'pt-BR' | 'en-US'
  responseLocale: 'pt-BR' | 'en-US' | 'value'
  options: string[]
  /** Medição da semana: sem ajuda, como a prova. */
  check: boolean
  /** Escada de Frases. fresh: parte nova do português, no fim do estímulo. */
  ladder: { fresh: string | null; gloss: { en: string; pt: string }[] } | null
  /** A resposta anterior com só a parte errada aberta. */
  fix: { note: string; pieces: { text: string; state: 'ok' | 'fix' }[] } | null
  /** Exemplo exibido na exposição guiada; ausente quando já deve estar oculto. */
  model: { en: string; note: SpokenPart[]; scenes: Explanation[] } | null
  /** Texto de um treino anterior: relido com áudio, ou sozinho, sem áudio nem sentido das palavras. */
  reread: 'listen' | 'alone' | null
  /** A situação a ler em voz alta, por parágrafo; null fora da prática e quando há frase, opções ou texto na tela. */
  situation: SpokenPart[][] | null
  source: { label: string; url: string } | null
  /** Medição de leitura com tempo (§11.2): mostrar "Esconder o texto e responder" e ocultar o texto depois. */
  timedReading: boolean
  passageHidden: boolean
  position: { index: number; total: number } | null
  assistance: Assistance
  hints: string[]
  hintsLeft: number
  attemptNo: number
  /** Só na reescrita da mensagem do dia: até 2 ajustes da tentativa anterior, sem a frase pronta. */
  focus: Feedback['points'] | null
  draft: string
  draftRevision: number
}

/** Uma ideia explicada com a frase na tela. `after`: a frase pronta, para a voz e para o leitor de tela. */
export type Explanation = {
  /** null: erro sem conceito no catálogo; a explicação sai da própria diferença entre as frases. */
  concept: string | null
  level: Level
  frames: Frame[]
  /** A resposta montada por partes: o pedido em português que cada quadro cumpre. As mesmas partes estão em `lines`. */
  asks?: string[]
  /** A frase com erro de onde a cena parte, quando há uma. Fica só o bastante para se reconhecer e nunca vira exemplo. */
  before: string | null
  after: string
  /** A regra do catálogo já diz tudo o que o único ajuste diria. Sem regra, o conselho de quem corrigiu diz mais. */
  covers: boolean
  note: SpokenPart[]
  /** Exemplos lado a lado. */
  lines: Example[]
  draw: Drawing | null
  /** Outra abordagem, para "Ainda não entendi". */
  more: { frames: Frame[]; lines: Example[]; note: SpokenPart[]; draw: Drawing | null } | null
}
export type Example = { en: Frame; pt: string }
/** O que aconteceu na tela da explicação. Só registro: não vira acerto nem nota. */
export type Seen = { concept: string; ms: number; replays: number; more: boolean; asked: boolean; cut: boolean }

export type Feedback = {
  presentationId: string
  attemptId: string
  verdict: 'pass' | 'partial' | 'miss' | 'pending' | 'inconclusive'
  answer: string
  title: string
  /** No máximo duas prioridades. `quote` é trecho literal da resposta. */
  points: { quote: string | null; advicePt: string }[]
  /** Só depois de permitido (acerto com alternativa, ou H4). */
  suggestionEn: string | null
  explanationPt: string | null
  explain: Explanation | null
  /** Leitura: o trecho que responde, marcado no texto que está na tela. */
  evidence: string | null
  next: 'retry' | 'reconstruct' | 'advance'
  canDispute: boolean
  canFix: boolean
}

export type DoubtTurn = { question: string; answer: string }
/** Sobre o que é a pergunta: a questão ou a palavra que está na tela. */
export type DoubtAbout = { presentationId: string } | { wordId: string }

export type SessionView = {
  sessionId: string
  revision: number
  ordinal: number
  track: Track
  status: SessionStatus
  blockLabel: string
  activeMs: number
  budgetMs: number
  /** Exatamente um destes painéis descreve a tela atual. */
  screen:
    | { type: 'item'; item: PublicItem }
    | { type: 'feedback'; item: PublicItem; feedback: Feedback }
    | { type: 'waiting'; item: PublicItem }
    /** calm: a última pausa do treino, com meditação opcional. */
    | { type: 'break'; minutes: number; startedAt: string; kind: 'move' | 'calm' }
    | { type: 'paused'; reason: string; remainingMinutes: number }
    | { type: 'idle-check' }
    | { type: 'fatigue-check' }
    | { type: 'group-unknown'; band: number; count: number }
    | { type: 'words'; word: PublicWord; position: { index: number; total: number } }
    | { type: 'game'; game: PublicGame }
    | { type: 'summary'; summary: SummaryView }
}
/** Jogo curto entre duas atividades. As regras rodam na tela; nada daqui vira nota. */
export type PublicGame = { gameId: string } & (({ kind: 'cafe' } & Cafe) | ({ kind: 'detective' } & Detective) | { kind: 'robot'; missions: Mission[] })

// ---------- Palavras e leitura extra (docs/VOCABULARIO.md) ----------
/** Trecho de explicação em português, com os pedaços em inglês marcados. */
export type SpokenPart = { text: string; en: boolean }
export type PublicWord = {
  wordId: string
  /** present: mostra palavra, frase e sentido. meaning: escolher o sentido. recall: escrever a palavra na lacuna. */
  step: 'present' | 'meaning' | 'recall'
  /** Em recall, a frase vem com ___ e lemma é null até responder. */
  lemma: string | null
  sentenceEn: string
  /** Forma da palavra dentro da frase; null na lacuna, até responder. */
  form: string | null
  sentencePt: string | null
  /** Trecho da tradução que corresponde à palavra. */
  formPt: string | null
  meaningPt: string | null
  options: string[]
  /** family: palavras derivadas, só no retorno. */
  feedback: { correct: boolean; answer: string; meaningPt: string; family?: { form: string; meaningPt: string }[] } | null
}
export type ReadingView = {
  readingId: string
  kind: 'daily' | 'check'
  title: string
  paragraphs: string[]
  source: { label: string; url: string; author?: string | null; license?: string | null; publishedAt?: string | null } | null
  origin: ReadingChoice['origin']
  easy: boolean
  /** O texto mostrado é só o começo do original. */
  excerpt: boolean
  /** Só na versão fácil: o texto da fonte, para quem quiser abrir. */
  original: { title: string; paragraphs: string[]; excerpt: boolean } | null
  savedWords: number
  /** Formas do texto que são palavras acertadas pelo aluno, uma por palavra, das mais novas às mais antigas. Vazio na medição. */
  learned: string[]
  rating: 'liked' | 'hard' | 'boring' | null
  budgetMs: number
  activeMs: number
  status: 'reading' | 'questions' | 'done'
  /** Só em check, depois de "Terminei de ler", com o texto oculto e sem glossário. */
  questions: { id: string; promptPt: string; options: string[] }[]
  result: Fraction | null
}

/** Opções da leitura extra (docs/INGLES-REAL.md). known: % das palavras do texto que o aluno já conhece. */
export type ReadingChoice = {
  id: string
  origin: 'app' | 'news' | 'own' | 'casual'
  title: string
  topic: string | null
  known: number | null
  /** Notícia reescrita pelo Claude em inglês simples. */
  easy: boolean
  sourceLabel: string | null
  publishedAt: string | null
  /** Releitura de um texto do app já lido. */
  again: boolean
}
export type NewsTopic = 'brazil' | 'politics' | 'tech' | 'ai' | 'travel' | 'curiosities'

export type SummaryView = {
  ordinal: number
  title: string
  subtitle: string
  /** exhausted: as atividades do dia acabaram antes do tempo. */
  completionReason: 'budget' | 'complete' | 'reduced' | 'maintained' | 'exhausted'
  activeMinutes: number
  breakMinutes: number
  independent: Fraction
  highlight: string
  /** Palavras vistas pela primeira vez neste treino e acertadas nele. */
  words: { en: string; pt: string }[]
  nextReview: string | null
  pendingCount: number
  /** true enquanto houver parecer pendente. */
  provisional: boolean
  unknownCount: number
}

// ---------- Evolução ----------
export type Rate = Fraction & { label: string; note: string | null }
export type ProgressView = {
  /** Por semana do programa (ordinal do treino): leitura, acerto e escrita, nesta ordem. */
  measures: WeeklyMeasure[]
  /**
   * Erros de inglês nos textos livres: primeira tentativa, sem ajuda nem colagem. Mensagens do treino, medições da semana e provas, nesta ordem. Exercício dirigido fica fora.
   * Descreve; não decide nada no treino.
   */
  errors: { kind: 'free' | 'check' | 'exam'; /** Índice 0 é a semana dos treinos 1 a 7. */ weeks: ErrorRate[]; total: ErrorRate; /** Pedido cumprido, entre os textos corrigidos. */ done: Fraction; /** Textos corrigidos com fato crítico ausente. */ omissions: number; /** Mediana de palavras por texto corrigido. */ length: number | null }[]
  completed: number
  calendarDays: number
  activeMinutes: number
  reducedSessions: number
  pending: { waiting: number; disputed: number; inconclusive: number }
  assessments: { ordinal: number; date: string; modality: Modality; score: number | null; scores: (number | null)[]; judged: number; total: number; /** Sem média agora, mas ela ainda pode sair: há correção pendente e nenhuma questão perdida. */ waiting: boolean }[]
  practice: { modality: Modality; autonomy: Rate; h0: Rate; help: Rate; transfer: Rate; retention: Rate; independentUnits: number }[]
  skills: { group: 'alone' | 'help' | 'next'; skillId: string; label: string; modality: Modality; state: string; example: string | null; dueAt: string | null }[]
  cases: { ordinal: number; caseId: string; title: string; read: number | null; write: number | null; verdict: 'Fez sozinho' | 'Parcial' | 'Ainda em prática' | 'Sem evidência'; criticalDetail: string | null }[]
  /** Tarefa integrada dos dias 30, 60 e 90 e do reteste. Fora da média do núcleo e das situações. */
  tasks: {
    ordinal: number; title: string; version: string
    /** Só o que já foi corrigido. */
    read: Fraction; write: number | null
    /** Pontos críticos do pedido cumpridos na escrita. */ facts: Fraction; /** 0 a 4, do corretor. */ organization: number | null
    words: number; range: [min: number, max: number]; /** Alcançou o mínimo da faixa com texto próprio. */ extended: boolean
    minutes: number; assistance: Assistance; pending: boolean
    /** Leitura e escrita cumpridas sem ajuda. null: falta correção ou parte com problema técnico. */ autonomy: boolean | null
    verdict: 'Fez sozinho' | 'Ainda em prática' | 'Aguardando correção' | 'Sem conclusão'
    reason: string | null; /** Só no reteste, contra o dia 90 na mesma versão. */ comparison: string | null
  }[]
  /** Medições semanais sem ajuda, da mais nova para a mais antiga. pass null = correção pendente. */
  checks: { date: string; ordinal: number; pending: number; right: number; total: number; /** Palavras da maior frase certa. */ longest: number; textWords: number; textScore: number | null; textPass: boolean | null; answers: { pt: string; answer: string; example: string; pass: boolean | null }[] }[]
  weekly: { goal: string; difference: string; before: WeeklyAnswer; after: WeeklyAnswer } | null
  speed: { modality: Modality; median: number | null; unit: string; n: number; note: string }[]
  yields: { modality: Modality; passed: number; observed: number; eligible: number; minutes: number; perHour: number | null; note: string }[]
  days: { ordinal: number; date: string; activeMinutes: number; reason: string; sessionId: string }[]
  adaptive: AdaptiveSummary[]
  followup: { available: boolean; availableOn: string | null; status: 'none' | 'open' | 'done' }
  report: { firstOrdinal: number; lastOrdinal: number; lines: string[] } | null
  vocabulary: { introduced: number; /** Cognatos reconhecidos em duas datas, fora de introduced e consolidated. */ cognates: number; consolidated: number; due: number; readingMinutes: number; textsRead: number; checks: { ordinal: number; date: string; words: number; result: Fraction }[] }
  /** Acerto na primeira revisão 7 dias ou mais depois, por formato. Só com amostra mínima; descritivo. */
  formats: { label: string; later: Fraction }[]
  /** Da mais nova para a mais antiga. targets é descritivo, sem alegar causa. */
  tutor: {
    weeks: { firstOrdinal: number; lastOrdinal: number; date: string; textPt: string }[]
    targets: { modality: Modality; chosen: Fraction; others: Fraction }[]
  }
}
export type WeeklyAnswer = { date: string; prompt: string; answer: string; assistance: Assistance }

export type AdaptiveSummary = {
  modality: Modality
  protocolId: string
  enabled: boolean
  state: 'baseline' | 'trial' | 'personalized' | 'cooldown'
  line: string
  reason: string
  a: Fraction
  b: Fraction
  secondsA: number
  secondsB: number
  coverage: Fraction
  waiting: number
  lost: number
  invalid: number
  gapPoints: number | null
  lift: number | null
  day30: { a: Fraction; b: Fraction }
  decisionId: string | null
  limits: string
}

export type EvidenceDetail = {
  ordinal: number
  date: string
  entries: {
    presentationId: string; attemptId: string; prompt: string; passage: string | null; answer: string
    verdict: Feedback['verdict']; score: number | null; assistance: Assistance; explanation: string | null
    modality: Modality; assessment: boolean; canDispute: boolean; disputed: boolean
  }[]
}
export type DecisionEvidence = { decisionId: string; date: string; state: string; reasons: string[]; situations: { arm: string; prompt: string; answer: string; date: string }[] }

// ---------- Preferências ----------
export type SettingsView = {
  version: string
  name: string
  timezone: string
  interests: string[]
  ai: {
    mode: 'local' | 'subscription'
    status: 'unchecked' | 'ready' | 'missing-cli' | 'logged-out' | 'ambiguous-route' | 'unsupported' | 'limit' | 'suspended'
    statusLine: string
    execPath: string | null
    consentAt: string | null
    /** Sempre "Sonnet 5.6 · Médio": configuração solicitada, não confirmação do servidor. */
    requested: string
    usedToday: number
    dailyLimit: number
    failuresToday: number
    queue: number
    renewsAt: string | null
  }
  adaptive: { enabled: boolean; asked: boolean; revision: number }
  news: { enabled: boolean; topics: NewsTopic[]; /** Assunto pedido em texto livre; '' sem pedido. */ query: string; sources: string[]; statusLine: string }
  tutor: { enabled: boolean; consentAt: string | null; statusLine: string; notes: string; notesAt: string | null }
  storage: { path: string; bytes: number; lastBackupAt: string | null; /** último backup automático que falhou e ainda não foi seguido de um com sucesso */ backupFailedAt: string | null }
}
export type SettingsPatch = Partial<{ name: string; timezone: string; interests: string[]; dailyLimit: number }>
export type AiConfig = { mode: 'local' | 'subscription'; execPath?: string | null; consent?: boolean }
export type RestorePreview = { token: string; createdAt: string; completed: number; attempts: number; cards: number; pending: number; version: string }

// ---------- Comandos ----------
/** Escritas de sessão levam commandId (idempotência) e expectedRevision. */
export type Cmd = { commandId: string; sessionId: string; expectedRevision: number }

export type Commands = {
  getToday: { in: void; out: TodayView }
  startOrResume: { in: { programId: string; ordinal: number; kind?: 'day' | 'maintenance' | 'followup'; short?: boolean }; out: SessionView }
  getSession: { in: { sessionId: string }; out: SessionView }
  saveDraft: { in: { presentationId: string; text: string; draftRevision: number }; out: { draftRevision: number; savedAt: string } }
  requestHint: { in: Cmd & { presentationId: string; grade: 1 | 2 | 3 | 4 }; out: SessionView }
  /** Explicação contextual de palavra da passagem: conta como assistência. */
  lookupWord: { in: Cmd & { presentationId: string; word: string }; out: { word: string; notePt: string; view: SessionView } }
  finishReading: { in: Cmd & { presentationId: string }; out: SessionView }
  reopenPassage: { in: Cmd & { presentationId: string }; out: SessionView }
  submitAnswer: { in: Cmd & { submissionId: string; presentationId: string; text: string; unknown: boolean; pasted: boolean; hesitated: boolean }; out: SessionView }
  /** present usa text ''. Grava a resposta e mostra o retorno; nextItem segue. */
  answerWord: { in: Cmd & { wordId: string; text: string; unknown: boolean }; out: SessionView }
  endGame: { in: Cmd & { gameId: string; solved: number; misses: number; skipped: boolean }; out: SessionView }
  /** Vazio em dia de medição. Nunca espera a rede. */
  readingChoices: { in: void; out: ReadingChoice[] }
  /** Sem choiceId: texto do app, ou a medição do dia. */
  startReading: { in: { choiceId?: string } | void; out: ReadingView }
  addOwnText: { in: { title: string; text: string }; out: ReadingChoice }
  deleteOwnText: { in: { choiceId: string }; out: ReadingChoice[] }
  saveReadingWord: { in: { readingId: string; word: string }; out: { status: 'saved' | 'known' | 'limit' | 'outside' } }
  explainExcerpt: { in: { readingId: string; text: string }; out: { status: 'ready' | 'unavailable'; notePt: string } }
  /** Pergunta sobre a correção ou o exemplo que está na tela. unavailable: answerPt diz por quê. */
  askDoubt: { in: DoubtAbout & { question: string; history: DoubtTurn[] }; out: { status: 'ready' | 'unavailable'; answerPt: string; frames: Frame[] | null } }
  rateReading: { in: { readingId: string; rating: 'liked' | 'hard' | 'boring' }; out: ReadingView }
  setNews: { in: { enabled: boolean; topics: NewsTopic[]; query?: string }; out: SettingsView }
  readingBeat: { in: { readingId: string }; out: { activeMs: number } }
  readingLookup: { in: { readingId: string; word: string }; out: { word: string; notePt: string } }
  /** daily termina aqui; check passa às perguntas. */
  endReading: { in: { readingId: string }; out: ReadingView }
  answerReading: { in: { readingId: string; answers: { id: string; option: number | null }[] }; out: ReadingView }
  /** Durante 'waiting': continuar e corrigir depois. */
  deferGrade: { in: Cmd & { presentationId: string }; out: SessionView }
  answerGroupUnknown: { in: Cmd & { accept: boolean }; out: SessionView }
  /** `fix`: reenviar a resposta aprovada que recebeu ajuste (`Feedback.canFix`). */
  nextItem: { in: Cmd & { fix?: boolean; seen?: Seen[] }; out: SessionView }
  reportItem: { in: Cmd & { presentationId: string; reason: string }; out: SessionView }
  pause: { in: Cmd & { reason: 'user' | 'exit' }; out: SessionView }
  resume: { in: Cmd; out: SessionView }
  confirmActivity: { in: Cmd; out: SessionView }
  answerFatigue: { in: Cmd & { cause: 'tired' | 'hard' | 'interrupted' | 'skip' }; out: SessionView }
  finish: { in: Cmd; out: SessionView }
  /** Sinal de atividade local (tecla, rolagem, clique) com throttle no renderer. */
  heartbeat: { in: { sessionId: string }; out: { activeMs: number } }
  reviewGrade: { in: { attemptId: string }; out: { status: 'queued' | 'disputed'; message: string } }
  getProgress: { in: void; out: ProgressView }
  getEvidence: { in: { sessionId: string }; out: EvidenceDetail }
  getDecisionEvidence: { in: { decisionId: string }; out: DecisionEvidence }
  setAdaptiveEnabled: { in: { value: boolean; revision: number }; out: SettingsView }
  /** Ligar pela primeira vez exige consent: true. Desligar cancela a análise em andamento. */
  setTutor: { in: { enabled: boolean; consent?: boolean }; out: SettingsView }
  /** Apaga notas e prioridades vigentes; análise em andamento é descartada. Backups antigos não mudam. */
  eraseTutorNotes: { in: void; out: SettingsView }
  getSettings: { in: void; out: SettingsView }
  updateSettings: { in: SettingsPatch; out: SettingsView }
  configureAI: { in: AiConfig; out: SettingsView }
  pickExecutable: { in: void; out: SettingsView }
  /** inference=false só roda `claude auth status`; true gera consumo e exige consentimento. */
  testAI: { in: { inference: boolean }; out: SettingsView }
  getPending: { in: void; out: { jobId: string; label: string; status: string; since: string }[] }
  retryPending: { in: { jobId?: string }; out: SettingsView }
  exportReport: { in: { format: 'html' | 'csv' | 'learning' }; out: { path: string } }
  exportBackup: { in: void; out: { path: string } }
  previewRestore: { in: void; out: RestorePreview }
  restoreBackup: { in: { token: string }; out: { restored: true } }
  newProgram: { in: { confirm: 'NOVA JORNADA' }; out: TodayView }
  openExternal: { in: { url: string }; out: { opened: boolean } }
  /** Fala gravada pela voz do Mac, em WAV. `voice` é o nome da voz em inglês; em português, o app escolhe. */
  speak: { in: { text: string; lang: 'pt-BR' | 'en-US'; voice: string | null }; out: Uint8Array<ArrayBuffer> }
  /** Abre o ditado do próprio Mac no campo em foco. O áudio nunca passa pelo Read90. */
  dictate: { in: Record<string, never>; out: { started: true } }
  /** Versão nova na pasta Atualizacao (null sem ela ou com treino aberto) e o aviso da última troca, entregue uma vez. */
  getUpdate: { in: void; out: { version: string | null; notice: string | null } }
  /** Fecha o app, troca e reabre. O processo principal decide tudo: nada vem da tela. */
  applyUpdate: { in: void; out: { started: true } }
}
export type CommandName = keyof Commands

/** Eventos do main para o renderer. */
export type AppEvent =
  | { type: 'session'; view: SessionView }
  | { type: 'settings'; view: SettingsView }
  | { type: 'today-changed' }
  | { type: 'request-flush' }

export type Read90Api = {
  call<K extends CommandName>(name: K, input: Commands[K]['in']): Promise<Result<Commands[K]['out']>>
  on(listener: (event: AppEvent) => void): () => void
}
