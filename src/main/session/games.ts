// Jogos do treino: quando entram, qual vem e o que fica registrado. Não geram nota, evidência nem revisão.
import { makeCafe } from '../../content/games/cafe.ts'
import { makeDetective } from '../../content/games/detective.ts'
import { missionById, missionFor, type Mission } from '../../content/games/robot.ts'
import type { PublicGame } from '../../shared/api.ts'
import type { Picker } from './pick.ts'
import { type GameRecord, MIN, type Session, sha, type Store } from './store.ts'

const PER_DAY = 3
/** Do começo da prática ou do último jogo: antes disto não entra; a partir do sorteio entra na primeira brecha. */
const SOONEST = 10 * MIN
const DRAW = [12, 34]
/** O fim do treino, ou do que resta na data, fica para a escrita sem modelo e a transferência. */
const TAIL = 14 * MIN

export function createGames(st: Store, picker: Picker) {
  const seedOf = (s: Session, n: number) => sha([st.get<{ seed: string }>('SELECT seed FROM programs WHERE id=?', s.programId)!.seed, s.ordinal, n])
  const played = (s: Session): GameRecord[] => st.all<{ list: string }>(
    "SELECT json_extract(state,'$.games.list') list FROM sessions WHERE programId=? AND id<>? AND json_extract(state,'$.games') IS NOT NULL ORDER BY startedAt", s.programId, s.id)
    .flatMap(r => JSON.parse(r.list) as GameRecord[]).concat(s.state.games?.list ?? [])

  /** Hora de variar: dois erros seguidos, ou uma escrita livre acabou de sair. */
  function worthIt(s: Session): boolean {
    const last = st.all<{ slot: string; pass: number | null }>(
      `SELECT p.slot, (SELECT g.pass FROM grades g JOIN attempts a ON a.id=g.attemptId WHERE a.presentationId=p.id AND g.current=1 ORDER BY a.attemptNo DESC LIMIT 1) pass
       FROM presentations p WHERE p.sessionId=? AND p.usage='practice' ORDER BY p.seq DESC LIMIT 2`, s.id)
    return ['message', 'write', 'transfer'].includes(last[0]?.slot ?? '') || (last.length === 2 && last.every(x => x.pass === 0))
  }

  return {
    /** Abre um jogo quando é hora; false deixa o treino seguir. */
    next(s: Session): boolean {
      const x = s.state
      if (s.kind !== 'day' || (s.track !== 'normal' && s.track !== 'intensive') || x.phase !== 'practice' || x.games === undefined) return false
      if (x.overtime || x.held || x.softStopMs !== null || x.fatigue.stage === 'controls') return false
      const { list } = x.games, last = list.at(-1)
      if (list.length >= PER_DAY || Math.min(s.budgetMs - s.activeMs, picker.capLeft(s)) < TAIL) return false
      const since = s.activeMs - (last ? last.at + last.ms : x.practiceStartMs), seed = seedOf(s, list.length)
      const drawn = (DRAW[0]! + parseInt(seed.slice(0, 6), 16) % (DRAW[1]! - DRAW[0]!)) * MIN
      if (since < SOONEST || (since < drawn && !worthIt(s)) || picker.midway(s)) return false

      // Depois de escrever, um jogo de ler; depois de ler, em geral o de escrever. O mesmo jogo nunca vem duas vezes seguidas.
      const before = played(s), previous = before.at(-1)?.kind
      const count = (k: GameRecord['kind']) => before.filter(g => g.kind === k).length
      const wrote = st.get<{ modality: string }>("SELECT modality FROM presentations WHERE sessionId=? AND usage='practice' ORDER BY seq DESC LIMIT 1", s.id)?.modality === 'WRITE'
      const reading = (['cafe', 'detective'] as const).filter(k => k !== previous).sort((a, b) => count(a) - count(b))[0]!
      const surprise = parseInt(seed.slice(6, 8), 16) % 3 === 0
      const kind = previous !== 'robot' && wrote === surprise ? 'robot' : reading
      const missions: Mission[] = []
      if (kind === 'robot') {
        const done = before.flatMap(g => g.missions)
        for (let i = 0; i < (s.ordinal! < 8 ? 3 : 2); i++) missions.push(missionFor(`${seed}/${i}`, s.ordinal!, [...done, ...missions.map(m => m.id)]))
      }
      x.games.open = { id: seed.slice(0, 16), kind, missions: missions.map(m => m.id), at: s.activeMs, ms: 0, solved: 0, misses: 0, skipped: false }
      Object.assign(x, { screen: 'game', pid: null, aid: null })
      return true
    },
    view(s: Session): PublicGame {
      const g = s.state.games!.open!, day = s.ordinal!, seed = seedOf(s, s.state.games!.list.length)
      if (g.kind === 'cafe') return { gameId: g.id, kind: 'cafe', ...makeCafe(seed, day) }
      if (g.kind === 'detective') return { gameId: g.id, kind: 'detective', ...makeDetective(seed, day) }
      return { gameId: g.id, kind: 'robot', missions: g.missions.map((id, i) => missionById(id, `${seed}/${i}`, day)) }
    },
    end(s: Session, r: { solved: number; misses: number; skipped: boolean }): void {
      const x = s.state.games!
      x.list.push({ ...x.open!, ms: s.activeMs - x.open!.at, ...r })
      x.open = null
    },
  }
}

export type Games = ReturnType<typeof createGames>
