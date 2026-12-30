import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestContext } from 'node:test'
import { createClaudeProvider, type ClaudeOptions } from '../../src/ai/claude-cli.ts'
import { createAiService, type QueueOptions } from '../../src/ai/queue.ts'
import { createTutor } from '../../src/ai/tutor.ts'
import { createContent } from '../../src/content/index.ts'
import { gradeVerdict } from '../../src/domain/grading.ts'
import type { AiProvider, ContentStore, GradeRequest, Item, PracticeRequest, TutorProvider, Verdict } from '../../src/domain/types.ts'
import { migrate, openDb } from '../../src/main/db/open.ts'
import type { Ctx, Engine } from '../../src/main/ports.ts'
import { installFake } from '../../scripts/fake-claude.mjs'
import example from '../../exemplos/item-dia17.json' with { type: 'json' }

export const went = example as Item
export type Call = { kind: string; argv: string[]; env: string[]; cwd: string; pid: number; stdin?: string }

export function item(patch: Partial<Omit<Item, 'public' | 'private'>> & { public?: Partial<Item['public']>; private?: Partial<Item['private']> } = {}): Item {
  return { ...went, ...patch, public: { ...went.public, ...patch.public }, private: { ...went.private, ...patch.private } }
}
export const request = (text: string, it: Item = went, attemptId = 'a-01'): GradeRequest => ({ item: it, attemptId, text, passageEn: null })
export function verdict(req: GradeRequest, patch: Partial<Verdict> = {}): Verdict {
  return {
    version: '1', itemId: req.item.id, attemptId: req.attemptId, status: 'judged', targetObserved: true, meaningPreserved: true,
    factResults: req.item.private.facts.map((f) => ({ id: f.id, result: 'met' })), criticalError: null,
    levels: req.item.private.rubric === 'writing' ? { task: 4, clarity: 4, grammar: 4, vocabulary: 4, register: 4 } : null,
    issues: [], feedbackPt: 'Certo.', suggestionEn: null, ...patch,
  }
}

/** Processo falso real em pasta própria, com espaço no caminho. */
export function fake(script: object = {}, o: Partial<ClaudeOptions> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ia falsa '))
  const bin = installFake(dir, script)
  const calls = (kind = 'inference'): Call[] => {
    try { return readFileSync(join(dir, 'calls.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Call).filter((c) => c.kind === kind) } catch { return [] }
  }
  const workDir = join(dir, 'vazia')
  const provider = createClaudeProvider({ execPath: () => bin, workDir, env: { HOME: dir, PATH: '/usr/bin:/bin' }, ...o })
  return { dir, bin, calls, workDir, provider, script: (s: object) => writeFileSync(join(dir, 'script.json'), JSON.stringify(s)) }
}

export async function until(test: () => unknown, what = 'condição'): Promise<void> {
  const end = Date.now() + 8000
  while (!test()) {
    if (Date.now() > end) throw new Error(`Tempo esgotado: ${what}`)
    await new Promise((r) => setTimeout(r, 10))
  }
}
export const quiet = (ms = 250) => new Promise((r) => setTimeout(r, ms))

/** Banco real e engine mínimo que registra efeitos em `grades`, com a mesma idempotência prometida pelo contrato. */
export function world(t: TestContext, provider: AiProvider & Partial<TutorProvider>, o: { /** Conteúdo real e professor ligado à fila. */ tutor?: boolean; limit?: number; consent?: boolean; queue?: QueueOptions; file?: string; near?: (s: string) => boolean } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ia-db-'))
  mkdirSync(dir, { recursive: true })
  const file = o.file ?? join(dir, 'read90.sqlite')
  const db = openDb(file)
  migrate(db)
  const clock = { offset: 0, now: () => Date.now() + clock.offset, mono: () => performance.now() }
  let n = 0
  const ctx: Ctx = {
    db, clock, random: () => 0.5, newId: () => `id-${process.pid}-${++n}-${Math.random().toString(36).slice(2, 8)}`, dataDir: dir, emit() {},
    content: o.tutor ? createContent() : { skills: [{ id: 'past.go.went', goal: 'Relatar uma ida no passado', pattern: 'went' }], nearReserved: o.near ?? (() => false) } as unknown as ContentStore,
  }
  if (!o.file) {
    const at = new Date().toISOString()
    db.exec(`INSERT INTO profiles(id,aiMode,aiConsentAt,aiDailyLimit,createdAt) VALUES('p','${o.consent === false ? 'local' : 'subscription'}',${o.consent === false ? 'NULL' : `'${at}'`},${o.limit ?? 60},'${at}');
      INSERT INTO programs(id,profileId,status,seed,curriculumVersion,policyVersion,createdAt) VALUES('j','p','OPEN','s','1','1','${at}');
      INSERT INTO plans VALUES('plano','j',17,'s','normal','x','x','x','[]','{}','1','h','${at}'), ('plano2','j',17,'s','normal','x','x','x','[]','{}','1','h2','${at}');
      INSERT INTO sessions(id,programId,kind,ordinal,planId,track,status,budgetMs,timezone,startedAt,startLocalDate) VALUES('s','j','day',17,'plano','normal','ACTIVE',1000,'America/Sao_Paulo','${at}','2026-01-01')`)
  }
  const log: string[] = []
  const live = (id: string) => db.prepare('SELECT * FROM grades WHERE attemptId=? AND current=1').get(id) as { status: string; revision: number; pass: number | null; source: string } | undefined
  const itemOf = (id: string) => (JSON.parse((db.prepare('SELECT p.content c FROM presentations p JOIN attempts a ON a.presentationId=p.id WHERE a.id=?').get(id) as { c: string }).c) as { item: Item }).item
  function add(id: string, status: string, source: string, pass: boolean | null, result: unknown) {
    const old = live(id)
    db.prepare('UPDATE grades SET current=0 WHERE attemptId=?').run(id)
    db.prepare("INSERT INTO grades(id,attemptId,revision,status,source,pass,rubricVersion,result,createdAt) VALUES(?,?,?,?,?,?,'r',?,?)")
      .run(ctx.newId(), id, (old?.revision ?? 0) + 1, status, source, pass === null ? null : Number(pass), JSON.stringify(result), new Date().toISOString())
  }
  const engine = {
    applyVerdict(id: string, v: Verdict, source: string) {
      if (source !== 'dispute' && live(id)!.status !== 'pending') return
      add(id, 'judged', source, gradeVerdict(itemOf(id), v).pass, v)
      log.push(`nota:${id}:${source}`)
    },
    markPending(id: string, code: string) { log.push(`pendente:${id}:${code}`) },
    markInconclusive(id: string) { add(id, 'inconclusive', 'ai', null, {}); log.push(`inconclusivo:${id}`) },
  } as unknown as Engine
  const tutor = createTutor(ctx)
  const ai = createAiService(ctx, provider, () => engine, { retryDelaysMs: [30, 60], ...(o.tutor ? { tutor } : {}), ...o.queue })
  t.after(() => { if (db.isOpen) { ai.cancelAll(); db.close() } })

  /** Grava resposta pendente e a enfileira, como o engine faz. */
  function answer(id: string, text: string, priority: 'current' | 'pending' = 'pending', content: object = { item: went }) {
    const at = new Date().toISOString()
    const seq = (db.prepare('SELECT count(*) n FROM presentations').get() as { n: number }).n + 1
    const it = (content as { item: Item }).item
    db.prepare(`INSERT INTO presentations(id,sessionId,seq,itemId,itemVersion,content,contentHash,origin,slot,skillId,modality,familyId,difficulty,usage,state,presentedAt)
      VALUES(?,'s',?,?,'1',?,'h','local','new',?,?,?,2,?,'PENDING',?)`).run(`p-${id}`, seq, it.id, JSON.stringify(content), it.skillId, it.modality, it.familyId, it.usage, at)
    db.prepare("INSERT INTO attempts(id,presentationId,attemptNo,submissionId,text,kind,assistanceAtSubmit,submittedAt,payloadHash) VALUES(?,?,1,?,?,'answer','H0',?,'h')").run(id, `p-${id}`, `sub-${id}`, text, at)
    add(id, 'pending', 'local', null, {})
    ai.enqueueGrade(id, priority)
  }
  const rows = (sql: string) => db.prepare(sql).all() as Record<string, unknown>[]
  const settled = () => until(() => !rows("SELECT 1 FROM jobs WHERE status IN ('queued','running')").length, 'fila vazia')
  return { ai, tutor, settled, db, ctx, file, clock, log, live, answer, rows, engine }
}

export const target = { sessionId: 's', planId: 'plano', day: 17, skillId: 'past.go.went', modality: 'WRITE' as const, difficulty: 2, priorSignal: null }
export const practice: PracticeRequest = {
  version: 'practice-request.1', usage: 'practice', day: 17, skillId: 'past.go.went', modality: 'WRITE', difficulty: 2, intentPt: 'Relatar uma ida.', priorSignal: null, firstHintPt: 'Vaga.',
  slots: [{ id: 'd17-write-01', familyId: 'office-yesterday', kind: 'translate', contextPt: 'Trabalho', targetSeconds: 60 }],
}
