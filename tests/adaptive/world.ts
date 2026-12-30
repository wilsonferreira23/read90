// Banco SQLite real em arquivo, relógio falso e conteúdo dublê. Faz o papel do motor de sessão junto ao serviço adaptativo.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import { createAdaptive } from '../../src/main/adaptive/service.ts'
import { migrate, openDb } from '../../src/main/db/open.ts'
import type { Adaptive, Ctx, ExperimentSlot } from '../../src/main/ports.ts'
import type { CatalogItem, ContentStore, MethodPairTemplate, MethodTarget, Modality, Outcome, Track } from '../../src/domain/types.ts'
import { seeded } from '../domain/random.ts'

export const DAY = 86_400_000
export const T0 = Date.parse('2026-01-01T12:00:00.000Z')
export const EXAMS = [1, 7, 14, 21, 30, 45, 60, 75, 90]
const iso = (ms: number) => new Date(ms).toISOString()

export function catalogItem(id: string, over: { modality?: Modality; family?: string; skillId?: string; micro?: string; seconds?: number; model?: boolean; options?: string[] } = {}): CatalogItem {
  const modality = over.modality ?? 'WRITE'
  return {
    item: {
      version: '1', id, day: 10, usage: 'practice', familyId: over.family ?? 'fam-' + id, skillId: over.skillId ?? 'past.negative', modality, difficulty: 2, kind: modality === 'WRITE' ? 'translate' : 'read_fact',
      public: { instructionPt: `Tarefa ${id}`, passageEn: modality === 'READ' ? 'The call is at 9 am.' : null, stimulus: null, responseLocale: modality === 'WRITE' ? 'en-US' : 'pt-BR', options: over.options ?? [] },
      private: { rubric: modality === 'WRITE' ? 'directed' : 'facts', target: 'alvo', examples: [`SOLUCAO ${id}`], facts: [{ id: 'f1', meaningPt: 'fato', critical: true }], exhaustive: false, hints: [], criticalErrors: [] },
    },
    role: 'write', seconds: over.seconds ?? 60, microTarget: over.micro ?? 'micro-' + id, model: over.model ? { en: 'Model.', notePt: 'nota' } : null, explanationPt: 'explicação', passageGroup: null, context: 'geral', source: null,
  }
}
export function target(id: string, modality: Modality, seconds = 75): MethodTarget {
  const make = (x: string, s: number, model = false) => catalogItem(`${id}.${x}`, { modality, micro: id, family: `${id}.${x}`, seconds: s, model })
  return { microTarget: id, skillId: 'past.negative', familyId: id, difficulty: 2, seconds, a: make('a', seconds), b: make('b', seconds, modality === 'WRITE'), probe: make('probe', 60), probe30: make('probe30', 60) }
}
export const template = (id: string, modality: Modality, band = 'f1', seconds = 75): MethodPairTemplate =>
  ({ id, modality, band, first: target(id + '.1', modality, seconds), second: target(id + '.2', modality, seconds) })

export class World {
  dir = mkdtempSync(join(tmpdir(), 'read90-adaptive-'))
  path = join(this.dir, 'read90.db')
  now = T0
  draws = 0
  asked = 0
  db!: DatabaseSync
  adaptive!: Adaptive
  random = seeded(42).next
  methodPairs: ContentStore['methodPairs'] = (day, modality) => [0, 1, 2].map(i => template(`${modality}-d${day}-${i}`, modality))
  private ids = 0

  constructor() {
    this.open()
    this.insert('profiles', { id: 'u', createdAt: iso(T0) })
    this.insert('programs', { id: 'prog', profileId: 'u', status: 'OPEN', seed: 'semente', curriculumVersion: 'c', policyVersion: 'p', createdAt: iso(T0) })
  }
  ctx(): Ctx {
    return {
      db: this.db, clock: { now: () => this.now, mono: () => this.now }, random: () => { this.draws++; return this.random() }, newId: () => 'id' + String(++this.ids).padStart(7, '0'), dataDir: this.dir, emit() {},
      content: { version: 't', curriculum: [], skills: [], practice: () => [], extra: () => [], review: () => null, assessment: () => null, gloss: () => null, nearReserved: () => false,
        methodPairs: (...a) => { this.asked++; return this.methodPairs(...a) } },
    }
  }
  private open() {
    this.db = openDb(this.path)
    migrate(this.db)
    this.adaptive = createAdaptive(this.ctx())
  }
  /** Fecha e reabre o arquivo, como se o aplicativo tivesse sido encerrado. */
  reopen() { this.db.close(); this.open() }
  dispose() { this.db.close(); rmSync(this.dir, { recursive: true }) }

  insert(table: string, row: Record<string, SQLInputValue>) {
    this.db.prepare(`INSERT INTO ${table}(${Object.keys(row).join(',')}) VALUES (${Object.keys(row).map(() => '?').join(',')})`).run(...Object.values(row))
  }
  all<T = Record<string, unknown>>(sql: string, ...p: SQLInputValue[]) { return this.db.prepare(sql).all(...p).map(r => ({ ...r })) as T[] }
  get<T = Record<string, unknown>>(sql: string, ...p: SQLInputValue[]) { return this.all<T>(sql, ...p)[0] }

  track(ordinal: number): Track { return ordinal === 1 ? 'diagnostic' : ordinal === 90 ? 'final' : EXAMS.includes(ordinal) ? 'intermediate' : 'normal' }
  start(ordinal: number, at = T0 + ordinal * DAY, track = this.track(ordinal), minutes = 70): string {
    this.now = at
    const id = 's' + ordinal
    this.insert('sessions', { id, programId: 'prog', kind: 'day', ordinal, track, status: 'ACTIVE', budgetMs: minutes * 60_000, timezone: 'UTC', startedAt: iso(at), startLocalDate: iso(at).slice(0, 10) })
    this.adaptive.onSessionStart({ sessionId: id, programId: 'prog', ordinal, track, activeMinutes: minutes })
    return id
  }
  finish(ordinal: number) {
    this.db.prepare("UPDATE sessions SET status='COMPLETED', completedAt=?, localCompletionDate=? WHERE id=?").run(iso(this.now), iso(this.now).slice(0, 10), 's' + ordinal)
  }
  present(sessionId: string, c: CatalogItem, o: { slot?: string; assignmentId?: string; guided?: boolean; preRecall?: number; usage?: 'practice' | 'assessment' } = {}): string {
    const id = `p${++this.ids}`
    const seq = this.get<{ n: number }>('SELECT COUNT(*) n FROM presentations WHERE sessionId=?', sessionId)!.n + 1
    this.insert('presentations', {
      id, sessionId, seq, itemId: c.item.id, itemVersion: '1', content: JSON.stringify(c), contentHash: 'h', origin: 'local', slot: o.slot ?? 'focus', skillId: c.item.skillId, modality: c.item.modality,
      familyId: c.item.familyId, difficulty: 2, usage: o.usage ?? 'practice', guided: Number(!!o.guided), state: 'OPEN', assignmentId: o.assignmentId ?? null, preRecall: o.preRecall ?? null, presentedAt: iso(this.now),
    })
    this.adaptive.onPresented(id, o.assignmentId ?? null)
    return id
  }
  show(sessionId: string, slot: ExperimentSlot) { return this.present(sessionId, slot.catalog, { slot: slot.kind, assignmentId: slot.assignmentId, guided: slot.expose }) }
  answer(pid: string, outcome: Outcome, o: { seconds?: number; pasted?: boolean; kind?: string; target?: boolean | null; assistance?: string; revision?: number; respondedAt?: number } = {}) {
    const seconds = o.seconds ?? 60
    this.now += seconds * 1000
    const p = this.get<{ sessionId: string; assignmentId: string | null; skillId: string; modality: Modality; familyId: string; slot: string }>('SELECT * FROM presentations WHERE id=?', pid)!
    const respondedAt = o.respondedAt ?? this.now, revision = o.revision ?? 1
    if (!this.get('SELECT 1 FROM attempts WHERE presentationId=?', pid)) {
      this.insert('attempts', { id: 'a-' + pid, presentationId: pid, attemptNo: 1, submissionId: 's-' + pid, text: `resposta ${pid}`, kind: o.kind ?? 'answer', assistanceAtSubmit: o.assistance ?? 'H0', pasted: Number(!!o.pasted), submittedAt: iso(respondedAt), payloadHash: 'h' })
      this.db.prepare("UPDATE presentations SET state='DONE', activeMs=? WHERE id=?").run(seconds * 1000, pid)
      if (p.assignmentId) {
        this.insert('activity_segments', { id: 'seg-' + pid, sessionId: p.sessionId, seq: ++this.ids, presentationId: pid, type: 'practice', startedAt: iso(this.now), localDate: '2026-01-01', activeMs: seconds * 1000 })
        // Checkpoint parcial e valor final do mesmo segmento.
        this.adaptive.addCost({ segmentId: 'seg-' + pid, assignmentId: p.assignmentId, activeMs: 1000, category: 'practice' })
        this.adaptive.addCost({ segmentId: 'seg-' + pid, assignmentId: p.assignmentId, activeMs: seconds * 1000, category: 'practice' })
      }
    }
    this.db.prepare('UPDATE grades SET current=0 WHERE attemptId=?').run('a-' + pid)
    this.db.prepare('UPDATE evidence SET current=0 WHERE presentationId=?').run(pid)
    const gid = `g-${pid}-${revision}`, judged = outcome !== 'pending' && outcome !== 'invalid'
    this.insert('grades', { id: gid, attemptId: 'a-' + pid, revision, status: outcome === 'pending' ? 'pending' : judged ? 'judged' : 'invalid', source: 'local', score: judged ? Number(outcome === 'pass') * 100 : null, pass: judged ? Number(outcome === 'pass') : null, rubricVersion: 'r', result: '{}', createdAt: iso(this.now) })
    this.insert('evidence', { id: 'e-' + gid, gradeId: gid, programId: 'prog', presentationId: pid, skillId: p.skillId, modality: p.modality, familyId: p.familyId, outcome, firstTry: 1, independent: 1, guided: 0, valid: Number(judged), revision, occurredAt: iso(respondedAt) })
    this.adaptive.onOutcome({ presentationId: pid, gradeRevision: revision, outcome, targetObserved: o.target === undefined ? outcome === 'pass' : o.target, respondedAt })
  }
  /** Serve tudo o que a camada pedir na sessão. */
  serve(sessionId: string, modalities: Modality[], outcome: (slot: ExperimentSlot, arm: 'A' | 'B', pairIndex: number) => Outcome): ExperimentSlot[] {
    const out: ExperimentSlot[] = []
    for (const modality of modalities) {
      for (let slot; (slot = this.adaptive.next({ sessionId, modality, leftSeconds: 3000 }));) {
        const a = this.get<{ arm: 'A' | 'B'; n: number }>('SELECT arm, (SELECT COUNT(*) FROM method_pairs m WHERE m.modality=a.modality AND m.ordinal < (SELECT ordinal FROM method_pairs WHERE id=a.pairId)) n FROM method_assignments a WHERE id=?', slot.assignmentId)!
        this.answer(this.show(sessionId, slot), outcome(slot, a.arm, a.n), { seconds: slot.catalog.seconds })
        out.push(slot)
        if (out.length > 30) throw new Error('a camada não para de oferecer itens')
      }
    }
    return out
  }
  errors() { return this.all("SELECT reason, detail FROM change_log WHERE type='adaptive-error'") }
}
