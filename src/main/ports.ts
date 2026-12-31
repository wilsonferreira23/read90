// Costuras entre módulos do processo principal. Cada módulo exporta uma fábrica; src/main/app.ts as liga.
import type { DatabaseSync } from 'node:sqlite'
import type { Tutor } from '../ai/tutor.ts'
import type {
  AppEvent, Commands, DecisionEvidence, EvidenceDetail, Fraction, ProgressView, Result, SettingsView, AdaptiveSummary, AiConfig, NewsTopic,
} from '../shared/api.ts'
import type { AiProvider, CatalogItem, Clock, ContentStore, DoubtNote, DoubtRequest, Item, Modality, Outcome, PracticeRequest, Track, Verdict, FoundArticle, NewsSearch } from '../domain/types.ts'

export type Ctx = {
  db: DatabaseSync
  clock: Clock
  content: ContentStore
  /** Semente de sorteios. Em produção é aleatória e persistida em programs.seed. */
  random(): number
  newId(): string
  dataDir: string
  emit(event: AppEvent): void
}

/** src/main/session/engine.ts — createEngine(ctx, deps) */
export type Engine = Pick<
  { [K in keyof Commands]: (input: Commands[K]['in']) => Result<Commands[K]['out']> },
  | 'getToday' | 'startOrResume' | 'getSession' | 'saveDraft' | 'requestHint' | 'lookupWord' | 'finishReading' | 'reopenPassage'
  | 'submitAnswer' | 'deferGrade' | 'answerGroupUnknown' | 'nextItem' | 'reportItem' | 'pause' | 'resume' | 'confirmActivity'
  | 'answerFatigue' | 'finish' | 'heartbeat' | 'newProgram' | 'reviewGrade'
> & {
  /** Chamar a cada 5 s e em eventos do ciclo de vida. */
  tick(): void
  lifecycle(event: 'blur' | 'focus' | 'minimize' | 'restore' | 'suspend' | 'resume' | 'quit'): void
  /** Transação idempotente: parecer + evidência + revisão FSRS + resumo. Mesma nota duas vezes = um efeito. */
  applyVerdict(attemptId: string, verdict: Verdict, source: 'local' | 'ai' | 'dispute', meta: { model: string | null; promptVersion: string | null }): void
  /** Falha definitiva da correção: item segue pendente, sem nota. */
  markPending(attemptId: string, code: string): void
  /** Divergência entre pareceres que muda a classificação: inconclusivo, fora do domínio. */
  markInconclusive(attemptId: string): void
}

/** src/ai/queue.ts — createAiService(ctx, provider) */
export type AiService = {
  /** Dentro da transação do chamador: grava o trabalho com chave única por tentativa e tipo. */
  enqueueGrade(attemptId: string, priority: 'current' | 'pending'): void
  enqueueDispute(attemptId: string): void
  /** Depois do commit. Uma execução por vez; correção atual, pendentes, geração. */
  kick(): void
  /** Aquecer a fila de prática (§14.2.1). Nunca bloqueia. */
  prefetch(req: { sessionId: string; planId: string; day: number; skillId: string; modality: Modality; difficulty: number; priorSignal: PracticeRequest['priorSignal'] }): void
  /** Item gerado, validado, elegível para esta sessão/plano/alvo; null = use o banco local. */
  takeGenerated(req: { sessionId: string; planId: string; skillId: string; modality: Modality }): Item | null
  sessionEnded(sessionId: string): void
  /** Com a tentativa: só se a correção dela ainda está na fila ou em curso. */
  canGrade(attemptId?: string): boolean
  settings(): SettingsView['ai']
  configure(input: AiConfig): Promise<void>
  test(inference: boolean): Promise<void>
  pending(): Commands['getPending']['out']
  /** Só o trecho pedido e a frase em volta. Nunca lança: falha, limite ou modo local viram 'unavailable'. */
  explain(req: { text: string; context: string }): Promise<Commands['explainExcerpt']['out']>
  /** Dúvida sobre o que está na tela; as mesmas garantias de explain. */
  doubt(req: DoubtRequest): Promise<{ status: 'unavailable'; notePt: string } | { status: 'ready' } & DoubtNote>
  /** Versão fácil de uma notícia guardada, abaixo das correções na fila. */
  /** Notícias atuais sobre o que o aluno pediu, escritas em inglês no nível dele. */
  search(req: NewsSearch, signal: AbortSignal): Promise<FoundArticle[] | null>
  easy(textId: string, words: { min: number; max: number }): void
  retry(jobId?: string): void
  cancelAll(): void
}

export type ExperimentSlot = {
  /** practice-a|b conta na cota; probe é verificação reservada; favored é escolha 80/20. */
  kind: 'pair' | 'probe' | 'probe30' | 'favored'
  assignmentId: string
  catalog: CatalogItem
  /** Exposição do modelo antes da resposta (método B em WRITE). */
  expose: boolean
}
/** src/main/adaptive/service.ts — createAdaptive(ctx) */
export type Adaptive = {
  /** Antes do primeiro item: atualiza janelas e política, persiste decisão e sorteios (idempotente por sessão). */
  onSessionStart(input: { sessionId: string; programId: string; ordinal: number; track: Track; activeMinutes: number }): void
  /** Próxima atividade experimental que cabe na cota de 15% e no saldo; null = plano normal. */
  next(input: { sessionId: string; modality: Modality; leftSeconds: number }): ExperimentSlot | null
  /** Chamar ao apresentar e ao avaliar qualquer item (inclusive não experimental, para detectar contaminação). */
  onPresented(presentationId: string, assignmentId: string | null): void
  onOutcome(input: { presentationId: string; gradeRevision: number; outcome: Outcome; targetObserved: boolean | null; respondedAt: number; aboutSkill?: boolean }): void
  /** A resposta, de versão anterior, não prova nada sobre a habilidade: sai da estimativa. */
  onUnrelated(presentationId: string): void
  addCost(input: { segmentId: string; assignmentId: string; activeMs: number; category: 'practice' | 'attempt' | 'correction' | 'probe' }): void
  /** Vagas de novidade a trocar por revisão vencida (§8.5): 0 ou 1. */
  extraReview(programId: string, modality: Modality): 0 | 1
  knowledgeSignal(programId: string, skillId: string, modality: Modality): 'unknown' | 'repair' | 'ordinary' | 'probe'
  onDispute(attemptId: string): void
  summary(programId: string): AdaptiveSummary[]
  decisionEvidence(decisionId: string): DecisionEvidence | null
  setEnabled(value: boolean, revision: number): Result<{ revision: number }>
}

/** src/main/news/service.ts — createNews(ctx, deps) */
export type News = {
  settings(): SettingsView['news']
  configure(input: { enabled: boolean; topics: NewsTopic[]; query?: string }): void
  /** Em segundo plano, no máximo uma busca por data e fonte. Nunca lança. */
  refresh(): void
  /** % das palavras do texto que o aluno já conhece. */
  known(programId: string, paragraphs: string[]): number | null
  cancel(): void
}

/** src/main/data/progress.ts — createProgress(ctx, adaptive) */
export type Progress = { getProgress(): ProgressView; getEvidence(sessionId: string): EvidenceDetail | null; getExplained(): Explained[] }
/** O que aconteceu depois de cada explicação vista. Descreve; não prova que a explicação ensinou. */
export type Explained = {
  concept: string; version: string; kind: string; shown: number; seconds: number; replays: number; more: number; asked: number; cut: number
  /** Resposta seguinte na mesma ideia, sem ajuda; em outra situação; e a primeira depois de sete dias. */
  next: Fraction; other: Fraction; week: Fraction
}

export type Deps = { engine: Engine; ai: AiService; adaptive: Adaptive; progress: Progress; provider: AiProvider }

/** src/main/app.ts — createApp(options). Sem electron. O shell despacha os comandos IPC sobre estas peças. */
export type AppOptions = {
  dbPath: string; dataDir: string; clock: Clock; random(): number
  provider: AiProvider; emit(event: AppEvent): void
  /** Busca de notícias. Ausente = nenhuma rede. */
  fetch?: typeof fetch
}
/** close(): cancela a IA, grava o checkpoint e fecha o banco. Restaurar = close(), trocar arquivo, createApp de novo. */
export type App = Deps & { ctx: Ctx; tutor: Tutor; news: News; close(): void }
