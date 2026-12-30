// Regras do app numa jornada pronta, com a mesma conferência das trajetórias completas, e minutos por mês.
// Uso, dentro da versão avaliada: node scripts/cerebro/conferir.ts <pasta das jornadas> <pessoa...>   Trabalha numa cópia do banco.
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { consolidatedWords } from '../../src/main/data/progress.ts'
import { audit } from '../../tests/adaptive/audit.ts'
import { World } from '../../tests/adaptive/journeys.ts'

/** Dependem de contagens feitas durante a jornada, que este aluno não registra. */
const LIVE = ['retomada', 'vazamento em tela']
const [dir, ...people] = process.argv.slice(2)
if (!dir || !people.length) throw new Error('uso: node scripts/cerebro/conferir.ts <pasta das jornadas> <pessoa...>')
for (const who of people) {
  const copy = mkdtempSync(join(tmpdir(), 'read90-conferir-'))
  try {
    cpSync(join(dir, who), copy, { recursive: true })
    const w = new World(copy, 1, '2026-12-01T09:00:00-03:00', false), { db } = w.app.ctx
    const months = db.prepare(`SELECT (s.ordinal-1)/30+1 mes, count(DISTINCT s.id) treinos,
      round((SELECT sum(activeMs) FROM sessions x WHERE x.kind='day' AND (x.ordinal-1)/30=(s.ordinal-1)/30)/60000.0/count(DISTINCT s.id),1) total,
      round(sum(p.activeMs*(p.modality='READ'))/60000.0/count(DISTINCT s.id),1) leitura, round(sum(p.activeMs*(p.modality='WRITE'))/60000.0/count(DISTINCT s.id),1) escrita,
      round(sum(p.activeMs*(p.modality='WRITE' AND p.usage='practice' AND json_array_length(json_extract(p.content,'$.item.public.options'))=0 AND json_extract(p.content,'$.item.kind') IN ('compose','transfer')))/60000.0/count(DISTINCT s.id),2) livre
      FROM presentations p JOIN sessions s ON s.id=p.sessionId WHERE s.kind='day' GROUP BY 1`).all()
    const { id } = db.prepare('SELECT id FROM programs LIMIT 1').get() as { id: string }
    const checks = await audit(w, 90)
    console.log(JSON.stringify({ pessoa: who, porMes: months.map(m => ({ ...m })), consolidadas: consolidatedWords(db, id, 'America/Sao_Paulo'), doisDias: db.prepare("SELECT ordinal FROM sessions WHERE kind='day' AND startLocalDate<>localCompletionDate").all().map(x => x.ordinal), concluidos: db.prepare("SELECT count(*) n FROM sessions WHERE kind='day' AND status='COMPLETED'").get()!.n, regras: checks.filter(c => !LIVE.includes(c.name)).map(c => `${c.ok ? 'ok' : 'FALHA'} ${c.name}${c.ok ? '' : `: ${c.problems.slice(0, 2).join(' / ').slice(0, 200)}`}`) }))
    w.app.close()
  } finally { rmSync(copy, { recursive: true, force: true }) }
}
