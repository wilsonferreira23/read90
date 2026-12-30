import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { migrate, openDb } from '../../src/main/db/open.ts'

export const NOW = Date.parse('2026-03-02T12:00:00Z')
export const tempDir = () => mkdtempSync(join(tmpdir(), 'read90-data-'))

/** Jornada sintética pequena: um dia concluído, uma resposta julgada, uma pendente, cartão e trabalho na fila. */
export function seed(path: string, version?: number): DatabaseSync {
  const db = openDb(path)
  migrate(db, version)
  const at = '2026-03-01T12:00:00.000Z'
  db.exec(`
INSERT INTO profiles(id,name,aiMode,aiExecPath,aiConsentAt,createdAt) VALUES('u','Wilson','subscription','/tmp/x','${at}','${at}');
INSERT INTO programs VALUES('g','u','${at}',NULL,'OPEN','seed','c1','p1','${at}');
INSERT INTO sessions(id,programId,kind,ordinal,track,status,budgetMs,timezone,startedAt,startLocalDate,completedAt,localCompletionDate,stopReason)
 VALUES('s1','g','day',1,'diagnostic','COMPLETED',100,'America/Sao_Paulo','${at}','2026-03-01','${at}','2026-03-01','budget');
INSERT INTO presentations(id,sessionId,seq,itemId,itemVersion,content,contentHash,origin,slot,skillId,modality,familyId,difficulty,usage,state,draft,presentedAt)
 VALUES('p1','s1',1,'i1','1','{}','h','local','focus','K01','WRITE','f',1,'practice','GRADED','rascunho "vivo"','${at}'),('p2','s1',2,'i2','1','{}','h','local','focus','K01','WRITE','f',1,'practice','PENDING','','${at}');
INSERT INTO attempts(id,presentationId,attemptNo,submissionId,text,kind,assistanceAtSubmit,submittedAt,payloadHash)
 VALUES('a1','p1',1,'x1','I went home, "ok"','answer','H0','${at}','h'),('a2','p2',1,'x2','=1+1','answer','H0','${at}','h');
INSERT INTO grades(id,attemptId,revision,status,source,score,pass,rubricVersion,result,createdAt)
 VALUES('n1','a1',1,'judged','local',100,1,'r','{}','${at}'),('n2','a2',1,'pending','local',NULL,NULL,'r','{}','${at}');
INSERT INTO cards VALUES('g','K01','WRITE','{"d":1}','2026-03-08T12:00:00.000Z','fsrs');
INSERT INTO jobs(id,uniqueKey,type,status,priority,inputRef,createdAt,updatedAt) VALUES('j','a2:grade','grade','running',1,'a2','${at}','${at}');
`)
  if (version !== 1) {
    db.exec(`
INSERT INTO adaptive_settings(programId,enabled,asked,protocolVersion,basePolicyVersion,startedAt,revision) VALUES('g',0,1,'v','b','${at}',4);
INSERT INTO method_pairs(id,programId,sessionId,protocolId,templateId,modality,ordinal,band,targetDraw,orderDraw,createdAt) VALUES('mp','g','s1','pr','t','WRITE',1,'1',0.25,0.75,'${at}');
INSERT INTO method_assignments(id,pairId,programId,sessionId,origin,modality,arm,shownOrder,microTargetId,skillId,familyId,intent,estimatedSeconds,content,draw,probability)
 VALUES('ma','mp','g','s1','pair','WRITE','B',1,'m','K01','f','i',60,'{}',0.25,0.5);`)
  }
  return db
}

export function dump(db: DatabaseSync, tables: string[]): string {
  return JSON.stringify(tables.map(t => db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all()))
}

/** Volume pequeno de verdade, fora do Finder, que pode ser enchido e esvaziado. */
export async function smallDisk(run: (disk: { dir: string; fill(): void; free(): void }) => Promise<void>): Promise<void> {
  const image = join(tempDir(), 'cheio.dmg')
  execFileSync('/usr/bin/hdiutil', ['create', '-size', '6m', '-fs', 'HFS+', '-volname', `read90cheio${process.pid}`, image], { stdio: 'ignore' })
  const attached = execFileSync('/usr/bin/hdiutil', ['attach', image, '-nobrowse'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  const dir = /\/Volumes\/.+/.exec(attached)![0].trim()
  const fill = () => {
    for (let size = 1 << 20; size >= 512; size >>= 1) for (let i = 0; ; i++) {
      const file = join(dir, `lastro-${size}-${i}`)
      try { writeFileSync(file, Buffer.alloc(size), { flag: 'wx' }) } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'EEXIST') continue
        rmSync(file, { force: true })
        break
      }
    }
  }
  const free = () => { for (const f of readdirSync(dir).filter(x => x.startsWith('lastro'))) rmSync(join(dir, f)) }
  try { await run({ dir, fill, free }) } finally { execFileSync('/usr/bin/hdiutil', ['detach', dir, '-force'], { stdio: 'ignore' }) }
}
