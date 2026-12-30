// Reescrita atrasada da mensagem do dia (docs/METODO.md): entra quando a correção chega depois, no mesmo treino ou no seguinte.
import type { CatalogItem } from '../../domain/types.ts'
import type { Picker } from './pick.ts'
import { catalogOf, type Presentation, type Session, type Store } from './store.ts'

/** Tentativa que esta apresentação reescreve; null nas demais. */
export const rewriteOf = (p: Presentation): string | null => p.slot === 'rewrite' ? (catalogOf(p) as CatalogItem & { rewriteOf: string }).rewriteOf : null

export function createRewrite(st: Store, picker: Picker) {
  /** Mensagem corrigida e ainda não reescrita. Uma por treino; dois treinos atrás, porque dia de prova não serve reescrita. */
  function due(s: Session): { attemptId: string; presentationId: string; text: string } | undefined {
    return st.get(
      `SELECT a.id attemptId, a.text, p.id presentationId FROM presentations p JOIN attempts a ON a.presentationId=p.id AND a.attemptNo=1 AND a.kind='answer' JOIN grades g ON g.attemptId=a.id AND g.current=1 AND g.status='judged'
       WHERE p.slot='message' AND p.state<>'INVALID' AND p.sessionId IN (SELECT id FROM sessions WHERE programId=? AND kind='day' ORDER BY ordinal DESC LIMIT 3)
       AND NOT EXISTS(SELECT 1 FROM attempts b WHERE b.presentationId=p.id AND b.attemptNo>1)
       AND NOT EXISTS(SELECT 1 FROM presentations q WHERE q.slot='rewrite' AND (q.sessionId=? OR json_extract(q.content,'$.rewriteOf')=a.id))
       ORDER BY a.submittedAt DESC LIMIT 1`, s.programId, s.id)
  }

  return {
    /** Põe a reescrita na tela; false quando não há ou quando ela cortaria uma sequência. */
    next(s: Session): boolean {
      const x = s.state
      if (s.kind !== 'day' || (s.track !== 'normal' && s.track !== 'intensive') || x.overtime || x.held || x.fatigue.stage === 'controls') return false
      const m = due(s)
      if (!m || picker.openText(s)) return false
      // A primeira aplicação guiada vem colada ao exemplo.
      if (st.get<{ slot: string }>('SELECT slot FROM presentations WHERE sessionId=? ORDER BY seq DESC LIMIT 1', s.id)?.slot === 'demo') return false
      const old = st.presentation(m.presentationId)!, cat = catalogOf(old)
      if (cat.seconds / 2 > picker.secondsLeft(s) || !picker.againFits(s, old)) return false
      const body = { ...cat, rewriteOf: m.attemptId }
      const id = picker.insertPresentation(s, body, { slot: 'rewrite', origin: old.origin, reason: 'reescrita da mensagem, com a correção que chegou depois' })
      st.run("UPDATE presentations SET assistance='H1', draft=?, draftRevision=1 WHERE id=?", m.text, id)
      Object.assign(x, { pid: id, screen: 'item', aid: null, reconstructing: false, exposing: false })
      return true
    },
  }
}
