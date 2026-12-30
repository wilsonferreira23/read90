import { createHash } from 'node:crypto'
import type { CatalogItem, Outcome } from '../../src/domain/types.ts'
import type { Rig } from './app.ts'

let n = 0
/** Copia uma prática já julgada para outro item, com cartão vencido. */
export function seenBefore(r: Rig, cat: CatalogItem, at: number, o: { outcome?: Outcome; sessionId?: string } = {}): void {
  const { db } = r.app.ctx, row = (sql: string) => ({ ...db.prepare(sql).get() }) as Record<string, string | number | null>
  const put = (table: string, x: Record<string, string | number | null>) => db.prepare(`INSERT INTO ${table}(${Object.keys(x).join(',')}) VALUES(${Object.keys(x).map(() => '?').join(',')})`).run(...Object.values(x))
  const e = row("SELECT e.* FROM evidence e JOIN presentations p ON p.id=e.presentationId WHERE p.usage='practice' AND e.current=1 AND e.firstTry=1 LIMIT 1")
  const g = row(`SELECT * FROM grades WHERE id='${e.gradeId}'`), a = row(`SELECT * FROM attempts WHERE id='${g.attemptId}'`), p = row(`SELECT * FROM presentations WHERE id='${a.presentationId}'`)
  const when = new Date(at).toISOString(), { item } = cat, k = `x${++n}`
  put('presentations', { ...p, id: `p${k}`, sessionId: o.sessionId ?? p.sessionId!, seq: 1000 + n, itemId: item.id, content: JSON.stringify(cat), contentHash: createHash('sha256').update(JSON.stringify(item.public)).digest('hex'), slot: 'review', skillId: item.skillId, modality: item.modality, familyId: item.familyId, assignmentId: null, presentedAt: when })
  put('attempts', { ...a, id: `a${k}`, presentationId: `p${k}`, submissionId: `s${k}`, submittedAt: when })
  put('grades', { ...g, id: `g${k}`, attemptId: `a${k}` })
  put('evidence', { ...e, id: `e${k}`, gradeId: `g${k}`, presentationId: `p${k}`, skillId: item.skillId, modality: item.modality, familyId: item.familyId, outcome: o.outcome ?? 'pass', guided: 0, aboutSkill: 1, occurredAt: when })
  db.prepare("INSERT OR REPLACE INTO cards(programId,skillId,modality,state,dueAt,schedulerVersion) SELECT programId,?,?,state,?,schedulerVersion FROM cards LIMIT 1").run(item.skillId, item.modality, when)
}
