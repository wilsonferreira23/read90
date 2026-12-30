// Resumo do dia (§2.4) e par semanal (§11.2), sempre derivados do histórico.
import type { Assistance, ProgressView, SummaryView } from '../../shared/api.ts'
import type { Item, Modality, Outcome, VocabStore } from '../../domain/types.ts'
import { localDate } from '../../domain/calendar.ts'
import { weeklyPair, type WeeklyCandidate } from '../../domain/metrics.ts'
import type { Grades } from './grades.ts'
import { DAY, iso, MIN, type Session, type Store } from './store.ts'

const short = (s: string) => { const t = s.trim().replace(/\s+/g, ' '); return t.length > 90 ? t.slice(0, 89) + '…' : t }

export function createSummaries(st: Store, grades: Grades, vocab: VocabStore | null) {
  const label = (skillId: string) => st.ctx.content.skills.find(s => s.id === skillId)?.label ?? 'o que você treinou'

  function highlight(s: Session): string {
    type Row = { skillId: string; modality: Modality; familyId: string; outcome: Outcome; firstTry: number; pass: number | null; text: string; at: string; target: number | null; about: number }
    const rows = st.all<Row>(
      `SELECT e.skillId, e.modality, e.familyId, e.outcome, e.firstTry, e.communicationPass pass, a.text, a.submittedAt at, e.targetObserved target, e.aboutSkill about FROM evidence e JOIN grades g ON g.id=e.gradeId
       JOIN attempts a ON a.id=g.attemptId JOIN presentations p ON p.id=e.presentationId WHERE p.sessionId=? AND e.current=1 AND a.kind IN ('answer','reconstruct') ORDER BY a.submittedAt, a.id`, s.id)
    const wins = rows.filter(r => r.modality === 'WRITE' && r.outcome === 'pass' && r.target !== 0)
    for (const win of wins.toReversed()) {
      const miss = win.about && rows.find(r => r.about && r.modality === 'WRITE' && r.skillId === win.skillId && r.familyId !== win.familyId && r.firstTry && r.pass === 0 && r.at < win.at)
      if (miss) return `Você corrigiu “${short(miss.text)}” e depois escreveu “${short(win.text)}” sem pista.`
    }
    const win = wins.findLast(w => w.text.trim().split(/\s+/).length >= 3) ?? wins.at(-1)
    if (win) return `Você escreveu sozinho: “${short(win.text)}”`
    const reads = rows.filter(r => r.modality === 'READ' && r.outcome === 'pass').length
    if (reads) return `Você entendeu ${reads} ${reads === 1 ? 'questão' : 'questões'} de leitura sem ajuda.`
    if (s.ordinal === 1) return 'Vamos começar com frases curtas.'
    const last = rows.findLast(r => r.modality === 'WRITE')
    return last ? `Você praticou ${label(last.skillId)}. Uma das suas frases: “${short(last.text)}”` : 'Você registrou seu ponto de hoje.'
  }

  /** Cognata fica de fora: o português já entrega. */
  const newWords = (s: Session): SummaryView['words'] => st.all<{ wordId: string }>(
    `SELECT wordId FROM vocab_events e WHERE sessionId=? AND wordId NOT LIKE 'k-%' AND NOT EXISTS(SELECT 1 FROM vocab_events b WHERE b.programId=e.programId AND b.wordId=e.wordId AND b.rowid<e.rowid AND b.sessionId<>e.sessionId)
     GROUP BY wordId HAVING MAX(correct)=1 ORDER BY MIN(rowid)`, s.id).flatMap(({ wordId }) => { const w = vocab?.word(wordId); return w ? [{ en: w.lemma, pt: w.meaningPt }] : [] })

  function nextReview(s: Session): string | null {
    const card = st.get<{ skillId: string; dueAt: string }>('SELECT skillId, dueAt FROM cards WHERE programId=? ORDER BY dueAt, skillId LIMIT 1', s.programId)
    if (!card) return null
    const [, m, d] = localDate(Math.max(Date.parse(card.dueAt), st.now()), s.timezone).split('-')
    return `Revisão prevista: ${label(card.skillId)}, a partir de ${d}/${m}.`
  }

  /** Questões da prova anuladas sem substituta: a reserva técnica tem uma troca por questão. */
  function lostNote(s: Session): string {
    const lost = st.get<{ n: number }>("SELECT COUNT(*) n FROM presentations WHERE sessionId=? AND usage='assessment' AND state='INVALID'", s.id)!.n
    if (!lost) return ''
    const form = st.ctx.content.assessment(s.kind === 'followup' ? 'followup' : s.ordinal!)!
    const valid = st.get<{ n: number }>("SELECT COUNT(*) n FROM presentations WHERE sessionId=? AND usage='assessment' AND state<>'INVALID' AND slot NOT LIKE 'task-%'", s.id)!.n
    // A tarefa integrada tem uma troca só, e da forma inteira.
    const task = st.get<{ n: number }>("SELECT COUNT(*) n FROM presentations WHERE sessionId=? AND slot LIKE 'task-%' AND state='INVALID'", s.id)!.n - Number(s.state.swapped.some(id => id.startsWith('INT')))
    const n = form.core.length + form.extended.length - valid + task
    return n < 1 ? '' : ` ${n === 1 ? 'Uma questão da avaliação teve problema e ficou' : `${n} questões da avaliação tiveram problema e ficaram`} sem nota. Isso não conta como erro.`
  }

  function build(s: Session): SummaryView {
    const tries = st.all<{ outcome: Outcome }>(
      `SELECT e.outcome FROM evidence e JOIN presentations p ON p.id=e.presentationId WHERE p.sessionId=? AND e.current=1 AND e.firstTry=1 AND e.guided=0`, s.id)
      .filter(e => e.outcome !== 'pending' && e.outcome !== 'invalid')
    const pendingCount = grades.pendingIn(s.id)
    const reason = s.stopReason!
    const next = st.get<{ n: number }>("SELECT COUNT(*) n FROM sessions WHERE programId=? AND kind='day' AND status='COMPLETED' AND completedAt<=?", s.programId, s.completedAt)!.n + 1
    const name = st.profile()!.name
    return {
      ordinal: s.ordinal ?? 0, title: `Treino feito, ${name}.`,
      subtitle: (s.kind === 'maintenance' ? `Hoje você revisou. O treino ${next} continua disponível.`
        : s.kind === 'followup' ? 'Verificação concluída. A comparação está em Evolução.'
        : s.ordinal === 90 ? `Programa concluído${pendingCount ? ' · correção pendente' : ''}.`
        : `Treino ${s.ordinal} de 90 concluído. ${reason === 'budget' ? 'O tempo deste treino acabou. As revisões restantes passam para a próxima sessão.' : reason === 'exhausted' ? 'As atividades de hoje acabaram. As revisões restantes passam para a próxima sessão.' : reason === 'reduced' ? 'A carga foi reduzida hoje.' : ''}`) + lostNote(s),
      completionReason: reason, activeMinutes: Math.round(s.activeMs / MIN), breakMinutes: Math.round(s.breakMs / MIN),
      independent: { hit: tries.filter(e => e.outcome === 'pass').length, n: tries.length }, highlight: highlight(s), words: [], nextReview: null,
      pendingCount, provisional: pendingCount > 0,
      unknownCount: st.get<{ n: number }>("SELECT COUNT(*) n FROM attempts a JOIN presentations p ON p.id=a.presentationId WHERE p.sessionId=? AND a.kind IN ('unknown','group-unknown')", s.id)!.n,
    }
  }

  return {
    /** Refaz o resumo de sessão concluída; na primeira vez, cria. */
    refresh(s: Session): void {
      const facts = build(s)
      st.run(`INSERT INTO summaries(sessionId,revision,facts,pendingCount,completionReason,updatedAt) VALUES(?,1,?,?,?,?)
        ON CONFLICT(sessionId) DO UPDATE SET revision=revision+1, facts=excluded.facts, pendingCount=excluded.pendingCount, updatedAt=excluded.updatedAt`,
        s.id, JSON.stringify(facts), facts.pendingCount, facts.completionReason, iso(st.now()))
    },
    read(sessionId: string): SummaryView | null {
      const r = st.get<{ facts: string }>('SELECT facts FROM summaries WHERE sessionId=?', sessionId)
      if (!r) return null
      const s = st.session(sessionId)!
      // Os cartões mudam com pareceres de outros treinos: gravada, a revisão envelheceria. As palavras vêm do histórico, para valer também em treino antigo.
      return { ...JSON.parse(r.facts) as SummaryView, words: newWords(s), nextReview: s.ordinal === 90 || s.kind === 'followup' ? null : nextReview(s) }
    },
    /** Duas respostas reais e equivalentes das últimas cinco semanas; sem par, nada é gravado. */
    weekly(s: Session): void {
      const rows = st.all<{ attemptId: string; at: string; modality: Modality; skillId: string; content: string; difficulty: number; familyId: string; assistance: Assistance; answer: string; pass: number }>(
        `SELECT a.id attemptId, a.submittedAt at, p.modality, p.skillId, p.content, p.difficulty, p.familyId, a.assistanceAtSubmit assistance, a.text answer, g.pass
         FROM attempts a JOIN presentations p ON p.id=a.presentationId JOIN sessions s ON s.id=p.sessionId JOIN grades g ON g.attemptId=a.id AND g.current=1
           JOIN evidence e ON e.gradeId=g.id AND e.current=1 AND e.aboutSkill=1
         WHERE s.programId=? AND p.usage='practice' AND p.guided=0 AND p.slot<>'rewrite' AND a.attemptNo=1 AND a.kind='answer' AND a.pasted=0 AND g.status='judged' AND a.submittedAt>=?`,
        s.programId, iso(st.now() - 35 * DAY))
      const pair = weeklyPair(rows.flatMap((r): WeeklyCandidate[] => {
        const item = (JSON.parse(r.content) as { item: Item }).item
        if (item.public.options.length) return []
        return [{
          ...r, at: Date.parse(r.at), date: localDate(Date.parse(r.at), s.timezone), pass: r.pass === 1, kind: item.kind,
          goal: st.ctx.content.skills.find(k => k.id === r.skillId)?.goal ?? label(r.skillId),
          prompt: [item.public.instructionPt, item.public.stimulus].filter(Boolean).join(' '),
        }]
      }))
      if (!pair) return
      const side = (c: WeeklyCandidate) => ({ date: c.date, prompt: c.prompt, answer: c.answer, assistance: c.assistance })
      const facts: ProgressView['weekly'] = { goal: pair.goal, difference: pair.difference, before: side(pair.before), after: side(pair.after) }
      st.run('INSERT OR IGNORE INTO weekly_pairs(id,programId,ordinal,facts,createdAt) VALUES(?,?,?,?,?)', st.ctx.newId(), s.programId, s.ordinal, JSON.stringify(facts), iso(st.now()))
    },
  }
}
export type Summaries = ReturnType<typeof createSummaries>
