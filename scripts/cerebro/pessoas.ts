// Perfis dos alunos sintéticos. Todos começam sem inglês, só com as cognatas que perceberem.
// "Média" = encode 0,60 e lasting 1, dos estudos citados em cerebro.ts. Os desvios de cada perfil são suposições, não medidas.
import type { Person } from './cerebro.ts'

export type Profile = {
  person: Person
  /** Chance de fazer a leitura extra no dia. */ reads: number
  /** Chance de faltar em cada dia do calendário. */ misses: number
  /** Tempo por tarefa em relação ao previsto. */ pace: number
  /** Palavras que consulta por texto extra. */ lookups: number
  /** Parte dos dias na versão curta. */ short?: number
  /** Dias do calendário, contados do primeiro treino, em que some. */ away?: [from: number, to: number]
  /** Sempre chuta em vez de marcar "Ainda não sei". */ guesses?: true
}
const AVERAGE: Person = { encode: 0.6, lasting: 1, pickup: 0.045, cognate: 0.8 }
export const PEOPLE: Record<string, Profile> = {
  rapido: { person: { encode: 0.72, lasting: 1.25, pickup: 0.06, cognate: 0.9 }, reads: 0.9, misses: 0, pace: 0.8, lookups: 12 },
  lento: { person: { encode: 0.5, lasting: 0.65, pickup: 0.03, cognate: 0.7 }, reads: 0.4, misses: 0.15, pace: 1.3, lookups: 5 },
  // O lento sem faltas e lendo quase todo dia: separa o que é do app do que é do hábito.
  'lento-assiduo': { person: { encode: 0.5, lasting: 0.65, pickup: 0.03, cognate: 0.7 }, reads: 0.9, misses: 0, pace: 1.3, lookups: 5 },

  medio: { person: AVERAGE, reads: 0.6, misses: 0.05, pace: 1, lookups: 8 },
  dedicado: { person: AVERAGE, reads: 1, misses: 0, pace: 1, lookups: 8 },
  'memoria-fraca-dedicado': { person: { ...AVERAGE, encode: 0.45, lasting: 0.55 }, reads: 1, misses: 0, pace: 1, lookups: 8 },
  'talentoso-relaxado': { person: { ...AVERAGE, encode: 0.78, lasting: 1.4 }, reads: 0.1, misses: 0.35, pace: 1, lookups: 8 },
  'sem-tempo': { person: AVERAGE, reads: 0.05, misses: 0.1, pace: 1, lookups: 8, short: 0.5 },
  'mais-velho': { person: { ...AVERAGE, encode: 0.48, lasting: 0.65 }, reads: 0.7, misses: 0.02, pace: 1.5, lookups: 8 },
  gamer: { person: { ...AVERAGE, pickup: 0.08, cognate: 0.95 }, reads: 0, misses: 0.1, pace: 1, lookups: 8 },
  'sumiu-duas-semanas': { person: AVERAGE, reads: 0.6, misses: 0.05, pace: 1, lookups: 8, away: [40, 54] },
  apressado: { person: { ...AVERAGE, encode: 0.45 }, reads: 0.6, misses: 0.05, pace: 0.5, lookups: 8, guesses: true },
  'cansado-a-noite': { person: { ...AVERAGE, tires: 2 }, reads: 0.6, misses: 0.15, pace: 1, lookups: 8 },
}
/** As dez pessoas, com a prova de cada uma no dia 90. C e D ficam guardadas para a conferência final (LABORATORIO.md). */
export const TEN: [name: string, exam: string][] = [
  ['medio', 'A'], ['dedicado', 'B'], ['memoria-fraca-dedicado', 'A'], ['talentoso-relaxado', 'B'], ['sem-tempo', 'A'],
  ['mais-velho', 'B'], ['gamer', 'A'], ['sumiu-duas-semanas', 'B'], ['apressado', 'A'], ['cansado-a-noite', 'B'],
]
/** Aprendem menos por exposição que a média: mudança que os piora não entra. */
export const WEAK = ['memoria-fraca-dedicado', 'mais-velho', 'apressado']
