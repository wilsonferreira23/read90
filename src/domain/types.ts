// Tipos internos compartilhados pelas camadas do processo principal.
import type { Frame } from './explain.ts'
import type { Assistance, Modality, NewsTopic, Track } from '../shared/api.ts'

export type { Assistance, Modality, Track }
export type Outcome = 'pass' | 'miss' | 'assisted' | 'pending' | 'invalid'

/** Relógio injetável. `now` = UTC ms; `mono` = monotônico em ms para tempo ativo. */
export type Clock = { now(): number; mono(): number }

// ---------- Item privado: espelho de contratos/item.schema.json ----------
export type ItemKind =
  | 'read_fact' | 'read_meaning' | 'read_infer' | 'cloze' | 'reconstruct' | 'transform'
  | 'correct' | 'translate' | 'compose' | 'summarize' | 'transfer'
export type Fact = { id: string; meaningPt: string; critical: boolean }
export type Item = {
  version: '1'
  id: string
  day: number
  usage: 'practice' | 'assessment'
  familyId: string
  skillId: string
  modality: Modality
  difficulty: number
  kind: ItemKind
  public: {
    instructionPt: string
    passageEn: string | null
    stimulus: string | null
    responseLocale: 'pt-BR' | 'en-US' | 'value'
    options: string[]
  }
  private: {
    rubric: 'facts' | 'writing' | 'directed'
    target: string
    examples: string[]
    facts: Fact[]
    exhaustive: boolean
    hints: string[]
    criticalErrors: string[]
  }
}

/** Espelho de contratos/parecer.schema.json. */
export type Verdict = {
  version: '1'
  itemId: string
  attemptId: string
  status: 'judged' | 'inconclusive'
  targetObserved: boolean | null
  meaningPreserved: boolean | null
  factResults: { id: string; result: 'met' | 'missing' | 'contradicted' | 'uncertain' }[]
  criticalError: string | null
  levels: { task: number; clarity: number; grammar: number; vocabulary: number; register: number } | null
  issues: { code: string; quote: string | null; advicePt: string }[]
  /** Todos os erros de inglês identificados, à parte dos dois conselhos. `occurrence`: qual das vezes em que o trecho aparece. Ausente nos pareceres até `read90-prompts.4`. */
  languageErrors?: {
    coverage: 'complete' | 'partial' | 'unavailable'
    items: { category: 'verb' | 'noun' | 'article' | 'pronoun' | 'preposition' | 'word-order' | 'word-choice' | 'spelling' | 'missing-word' | 'extra-word' | 'other'; quote: string; occurrence: number }[]
  }
  feedbackPt: string
  suggestionEn: string | null
}

/** Resultado local calculado a partir do parecer (§9). Nunca vem da IA. */
export type Score = { score: number | null; pass: boolean; targetObserved: boolean | null; critical: boolean }

// ---------- Catálogo ----------
export type ItemRole = 'demo' | 'guided' | 'read' | 'write' | 'closed' | 'transfer' | 'review' | 'timed-read' | 'timed-write' | 'external'
/** O que a resposta prova sobre a habilidade: sempre, nunca, só quando a forma opcional aparece, ou não dá para saber (não conta). */
export type Evidence = 'specific' | 'general' | 'optional' | 'ambiguous'
export type CatalogItem = {
  item: Item
  role: ItemRole
  /** Custo estimado inicial em segundos. */
  seconds: number
  /** Microalvo estável dentro da habilidade (comparação de métodos). */
  microTarget: string
  /** Exposição: modelo e explicação. Só vai ao renderer pela projeção pública de exposição. */
  model: { en: string; notePt: string } | null
  explanationPt: string
  /** Perguntas que compartilham a mesma passagem. */
  passageGroup: string | null
  /** Contexto não técnico, técnico, etc. — para generalização. */
  context: string
  source: { label: string; url: string } | null
  evidence?: Evidence
  /** Só na Escada de Frases. before: o português do degrau anterior, para mostrar o que cresceu. */
  ladder?: { rung: number; before: string | null; gloss: { en: string; pt: string }[]; /** Depois do treino 18: ver src/domain/ladder.ts. */ support?: 0 | 1 | 2 }
}
/** Uma frase que cresce em dois ou três degraus, volta no dia seguinte e volta mudada na semana seguinte. */
export type Ladder = { family: string; rungs: CatalogItem[]; back: CatalogItem; week: CatalogItem }
export type CurriculumDay = { ordinal: number; type: 'D' | 'A' | 'T' | 'F'; goal: string; context: string; production: string; transfer: string; skillId: string }
export type Skill = {
  id: string; day: number; goal: string; pattern: string; label: string
  family: string; sense: string | null; difficulty: number; prerequisites: string[]
}
export type AssessmentItem = { item: Item; band: 1 | 2 | 3; part: 'core' | 'case-read' | 'case-write' | 'external-read' | 'external-write' | 'task-read' | 'task-write'; caseId: string | null; caseTitle: string | null; seconds: number; source: { label: string; url: string } | null
  /** Só na tarefa integrada (src/content/tasks.ts). */
  task?: { version: string; words: [min: number, max: number] } }
/** `task` fecha a prova nos dias 30, 60 e 90 e no reteste: três leituras e uma escrita sobre o mesmo texto, com resultado próprio. Vazia nos demais. */
export type AssessmentForm = { id: string; ordinal: number | 'followup'; core: AssessmentItem[]; extended: AssessmentItem[]; task: AssessmentItem[] }

/** Par preparado antes do sorteio (§8.6): mesmos alvos, dois formatos e uma verificação comum por alvo. */
export type MethodTarget = {
  microTarget: string; skillId: string; familyId: string; difficulty: number; seconds: number
  /** B pode ter exposição do modelo (model) antes da resposta. */
  a: CatalogItem; b: CatalogItem; probe: CatalogItem; probe30: CatalogItem | null
}
export type MethodPairTemplate = { id: string; modality: Modality; band: string; first: MethodTarget; second: MethodTarget }

export type ContentStore = {
  version: string
  curriculum: CurriculumDay[]
  skills: Skill[]
  /** Prática do dia, já validada. Determinística para (day, seed). */
  practice(day: number, seed: string): CatalogItem[]
  /** Material extra offline (outras combinações) quando a fila do dia esvazia. `n` cresce a cada pedido. */
  extra(day: number, skillId: string, modality: Modality, seed: string, n: number): CatalogItem[]
  /** Mensagem do dia e a situação parecida que volta dois dias ou mais depois. null sem mensagem no dia. */
  message?(day: number): { main: CatalogItem; sister: CatalogItem } | null
  /** Textos corridos do dia; cada lista é um texto com suas perguntas em ordem. easy: para quem ainda não tem base. */
  longReads?(day: number): { main: CatalogItem[][]; easy: CatalogItem[][] } | null
  /** Escadas de Frases do dia; vazio quando ainda não foram escritas. */
  ladders?(day: number): Ladder[]
  /** Medição semanal, forma `n` a partir de 1; vazio quando acabaram. */
  check?(n: number, day: number): CatalogItem[]
  /** Leitura curta e frase para manutenção, revisão etc. */
  review(skillId: string, modality: Modality, seed: string, n: number): CatalogItem | null
  /** Classificação de um item gravado por versão anterior; undefined quando a pergunta não existe mais. */
  evidenceOf?(c: CatalogItem): Evidence | undefined
  assessment(ordinal: number | 'followup', attempt?: number): AssessmentForm | null
  methodPairs(day: number, modality: Modality, seed: string): MethodPairTemplate[]
  /** Glossário contextual PT-BR para lookupWord; null se desconhecida. */
  gloss(word: string, item: Item): string | null
  /** true se o texto está próximo de material reservado. Usado localmente; nunca enviar a reserva à IA. */
  nearReserved(text: string): boolean
}

// ---------- IA ----------
export type AiErrorCode = 'offline' | 'timeout' | 'auth' | 'limit' | 'malformed' | 'refused' | 'substituted' | 'unsupported' | 'cancelled' | 'budget' | 'no-consent' | 'crashed'
export type AiMeta = { durationMs: number; requestedModel: string; requestedEffort: string; effectiveModel: string | null; requestId: string | null }
export type AiResult<T> =
  | { ok: true; value: T; meta: AiMeta }
  | { ok: false; code: AiErrorCode; retryAfterMs: number | null; /** envio pode ter sido consumido */ uncertain: boolean; detail: string; meta: AiMeta | null }
export type GradeRequest = { item: Item; attemptId: string; text: string; /** passagem do caso, quando a escrita depende dela */ passageEn: string | null; /** regra congelada na apresentação; não vai ao Claude */ rubricVersion?: string }
export type PracticeRequest = {
  version: 'practice-request.1'; usage: 'practice'; day: number; skillId: string; modality: Modality; difficulty: number; intentPt: string
  priorSignal: { code: string; occurrences: number; status: 'hypothesis' | 'confirmed' } | null
  firstHintPt: string
  slots: { id: string; familyId: string; kind: ItemKind; contextPt: string; targetSeconds: number }[]
}
export type AiProvider = {
  /** Só administrativo; nunca infere. */
  checkRoute(): Promise<{ status: 'ready' | 'missing-cli' | 'logged-out' | 'ambiguous-route' | 'unsupported'; detail: string; execPath: string | null; version: string | null }>
  generatePractice(req: PracticeRequest, signal: AbortSignal): Promise<AiResult<Item[]>>
  gradeOpenAnswer(req: GradeRequest, signal: AbortSignal): Promise<AiResult<Verdict>>
  reviewDispute(req: GradeRequest, signal: AbortSignal): Promise<AiResult<Verdict>>
  testConnection(signal: AbortSignal): Promise<AiResult<{ ok: true }>>
}

// ---------- Professor (docs/PROFESSOR.md) ----------
export type TutorPriority = { skillId: string; modality: Modality; errorCode: string | null; hypothesisPt: string; strategyPt: string; themePt: string; reasonPt: string }
export type TutorPlan = { notes: string; priorities: TutorPriority[]; messagePt: string; weeklyPt: string | null }
/** Só prática. Nunca nome, provas, casos, gabaritos, sorteios ou resultados A/B. */
export type TutorDossier = {
  version: 'tutor.1'; ordinal: number; weekly: boolean; notes: string
  goals: { day: number; skillId: string; goal: string }[]
  skills: { skillId: string; label: string; modality: Modality; state: string; difficulty: number; autonomy: { hit: number; n: number } }[]
  errors: { skillId: string; code: string; occurrences: number }[]
  samples: { skillId: string; modality: Modality; prompt: string; answer: string; outcome: Outcome; feedbackPt: string }[]
  interests: string[]
  previous: { priority: TutorPriority; hit: number; n: number }[]
  words: { presented: number; consolidated: number }
  /** Acerto na primeira volta, 7 dias ou mais depois, por formato treinado. Mínimo de 20 casos; descritivo. */
  formats: { label: string; hit: number; n: number }[]
  /** Meta do dia 89. gap = acertos que faltam desde a última medição; null antes da primeira. Só o placar. */
  target: { day: 89; hits: 5; total: 6; checks: { day: number; hits: number; total: number }[]; gap: number | null }
}
export type TutorProvider = {
  reviewStudent(dossier: TutorDossier, signal: AbortSignal): Promise<AiResult<TutorPlan>>
  /** Resolve o item sem ver o gabarito; serve para conferir a chave de um item gerado antes de servi-lo. */
  solveItem(item: Item['public'], signal: AbortSignal): Promise<AiResult<{ answer: string; ambiguous: boolean; reasonPt: string }>>
}

// ---------- Textos externos (docs/INGLES-REAL.md) ----------
export type EasyText = { title: string; paragraphs: string[] }
/** O texto externo é dado. Nada do aluno vai junto, só o tamanho pedido. */
export type NewsSearch = { request: string; today: string; words: { min: number; max: number } }
export type FoundArticle = { title: string; paragraphs: string[]; url: string; site: string; date: string }

export type EasyRequest = { title: string; paragraphs: string[]; words: { min: number; max: number } }
/** Só o que está na tela, mais a conversa. canRetry: a pessoa ainda vai refazer, então a resposta pronta não pode aparecer. */
export type DoubtRequest = {
  activity: string; stimulus: string | null; text: string | null; answer: string | null; correction: string[]; example: string | null
  /** Respostas erradas anteriores na mesma ideia, da mais nova para a mais antiga. */
  past: string[]
  canRetry: boolean; history: { question: string; answer: string }[]; question: string
}
/** `frames`: a frase que muda, quando ajuda a explicar. */
export type DoubtNote = { notePt: string; frames: Frame[] | null }
export type ReaderProvider = {
  answerDoubt(req: DoubtRequest, signal: AbortSignal): Promise<AiResult<DoubtNote>>
  rewriteEasy(req: EasyRequest, signal: AbortSignal): Promise<AiResult<EasyText>>
  explainExcerpt(req: { text: string; context: string }, signal: AbortSignal): Promise<AiResult<{ notePt: string }>>
  searchNews(req: NewsSearch, signal: AbortSignal): Promise<AiResult<{ articles: FoundArticle[] }>>
}

// ---------- Palavras e leitura extra (docs/VOCABULARIO.md) ----------
export type VocabWord = {
  id: string; lemma: string; rank: number; day: number; cognate: boolean
  /** Palavra gramatical: apresentada e revista pelo sentido, sem escrita; id começa por g-. */ readOnly?: true
  meaningPt: string; /** três sentidos errados e plausíveis */ distractorsPt: string[]
  sentenceEn: string; sentencePt: string; /** forma usada na frase */ form: string
  /** segunda frase, outro contexto, para recall */ recallEn: string; recallForm: string; recallPt: string
  /** trecho da tradução que corresponde à palavra: go é ir, e na frase é "vou"; null quando não há um só */ formPt?: string | null; recallFormPt?: string | null
  /** Vai à frente da fila do dia, com dia próprio: `added` não estava no acervo, `moved` foi antecipada (docs/VOCABULARIO.md). */ early?: 'added' | 'moved'
  /** terceira frase, para a escrita depois do primeiro acerto */ again?: { en: string; form: string; pt: string; formPt: string | null }
  /** palavras da mesma família, para o cartão da palavra de origem */ family?: { form: string; meaningPt: string }[]
}
export type ReadingText = {
  id: string; day: number; kind: 'daily' | 'check'; title: string; paragraphs: string[]; source: { label: string; url: string } | null
  questions: { id: string; promptPt: string; options: string[]; answer: number; critical: boolean }[]
}
/** Inglês informal: `day` é o primeiro dia em que o texto pode ser oferecido. */
export type CasualText = ReadingText & { topic: NewsTopic }
export type VocabStore = {
  words(day: number): VocabWord[]
  /** Palavras que o português já entrega: só reconhecimento, contadas à parte; ids começam por k-. */
  cognates?(day: number): VocabWord[]
  word(id: string): VocabWord | null
  reading(day: number): ReadingText | null
  /** Textos curtos e fáceis do dia, em ordem de leitura, além de `reading`. */
  easyReads?(day: number): ReadingText[]
  readingById(id: string): ReadingText | null
  casual(): CasualText[]
  /** Palavra do acervo desta forma ou flexão, ou null. */
  find(form: string): VocabWord | null
  gloss(word: string): string | null
}
