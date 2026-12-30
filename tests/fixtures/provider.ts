import type { AiMeta, AiProvider, AiResult, GradeRequest, Item, PracticeRequest, TutorProvider, Verdict } from '../../src/domain/types.ts'

/** Marca de resposta errada nas respostas sintéticas. */
export const WRONG = 'zzz'
const meta: AiMeta = { durationMs: 1, requestedModel: 'claude-sonnet-5-6', requestedEffort: 'medium', effectiveModel: null, requestId: null }

export function verdictFor({ item, attemptId, text }: Pick<GradeRequest, 'item' | 'attemptId' | 'text'>, pass = !text.includes(WRONG)): Verdict {
  const n = pass ? 4 : 1
  return {
    version: '1', itemId: item.id, attemptId, status: 'judged', targetObserved: pass, meaningPreserved: pass,
    factResults: item.private.facts.map(f => ({ id: f.id, result: pass ? 'met' as const : 'missing' as const })), criticalError: null,
    levels: item.private.rubric === 'writing' ? { task: n, clarity: n, grammar: n, vocabulary: n, register: n } : null,
    issues: pass ? [] : [{ code: 'TENSE_PAST', quote: text.trim().split(/\s+/)[0]!, advicePt: 'Confira o tempo do verbo.' }],
    languageErrors: item.modality === 'READ' ? { coverage: 'unavailable', items: [] } : { coverage: 'complete', items: pass ? [] : [{ category: 'verb', quote: text.trim().split(/\s+/)[0]!, occurrence: 1 }] },
    feedbackPt: pass ? 'A ideia está clara.' : 'Falta uma parte do pedido.', suggestionEn: null,
  }
}

/** Provedor determinístico, só para teste. `hold()` segura as correções até `release()`. */
export type FakeProvider = AiProvider & Pick<TutorProvider, 'solveItem'> & { calls: { type: string; req: unknown }[]; hold(): void; release(): void; judge: (req: GradeRequest) => Verdict; practice: (req: PracticeRequest) => Item[] }
export function fakeProvider(): FakeProvider {
  let gate: Promise<void> | null = null, open = () => {}
  const made = new Map<string, Item>()
  const ok = <T>(value: T): AiResult<T> => ({ ok: true, value, meta })
  const p: FakeProvider = {
    calls: [], judge: req => verdictFor(req), practice: () => [],
    hold() { gate ??= new Promise(r => { open = r }) },
    release() { gate = null; open() },
    checkRoute: async () => ({ status: 'ready', detail: '', execPath: '/teste/claude', version: '0' }),
    async generatePractice(req) { p.calls.push({ type: 'generate', req }); const items = p.practice(req); for (const i of items) made.set(JSON.stringify(i.public), i); return ok(items) },
    async solveItem(pub) { return ok({ answer: made.get(JSON.stringify(pub))!.private.examples[0]!, ambiguous: false, reasonPt: '' }) },
    async gradeOpenAnswer(req) { p.calls.push({ type: 'grade', req }); await gate; return ok(p.judge(req)) },
    async reviewDispute(req) { p.calls.push({ type: 'dispute', req }); await gate; return ok(p.judge(req)) },
    testConnection: async () => ok({ ok: true as const }),
  }
  return p
}

/** Lotes válidos de exercícios gerados. */
export function scenePractice(): (req: PracticeRequest) => Item[] {
  // Situações sem palavras em comum: o validador recusa variações do mesmo texto.
  const scenes = [
    ['nurse', 'enfermeira', 'keys', 'chaves', 'garage', 'garagem'], ['plumber', 'encanador', 'ladder', 'escada', 'basement', 'porão'], ['teacher', 'professora', 'maps', 'mapas', 'library', 'biblioteca'],
    ['driver', 'motorista', 'umbrella', 'guarda-chuva', 'station', 'estação'], ['baker', 'padeiro', 'flour', 'farinha', 'kitchen', 'cozinha'], ['farmer', 'fazendeiro', 'boots', 'botas', 'barn', 'celeiro'],
    ['pilot', 'piloto', 'jacket', 'jaqueta', 'airport', 'aeroporto'], ['lawyer', 'advogada', 'folder', 'pasta', 'office', 'escritório'], ['singer', 'cantora', 'guitar', 'violão', 'studio', 'estúdio'],
    ['doctor', 'médico', 'glasses', 'óculos', 'hospital', 'hospital'], ['waiter', 'garçom', 'plates', 'pratos', 'restaurant', 'restaurante'], ['painter', 'pintora', 'brushes', 'pincéis', 'balcony', 'varanda'],
    ['student', 'estudante', 'laptop', 'computador', 'cafeteria', 'cantina'], ['gardener', 'jardineiro', 'seeds', 'sementes', 'yard', 'quintal'], ['tailor', 'alfaiate', 'scissors', 'tesoura', 'shop', 'loja'],
    ['guard', 'vigia', 'flashlight', 'lanterna', 'warehouse', 'depósito'], ['fisherman', 'pescador', 'nets', 'redes', 'harbor', 'porto'], ['dentist', 'dentista', 'gloves', 'luvas', 'clinic', 'clínica'],
  ] as const
  let n = 0
  return req => req.slots.map((s): Item => {
    const [who, quem, what, oque, where, onde] = scenes[n++ % scenes.length]!, read = req.modality === 'READ'
    return {
      version: '1', id: s.id, day: req.day, usage: 'practice', familyId: s.familyId, skillId: req.skillId, modality: req.modality, difficulty: req.difficulty, kind: s.kind,
      public: {
        instructionPt: read ? 'Leia o texto e diga em português onde a pessoa deixou o objeto.' : 'Escreva esta frase em inglês para um colega.', passageEn: read ? `The ${who} left the ${what} near the ${where}.` : null,
        stimulus: read ? null : `${quem} deixou ${oque}: não está em outro lugar, está em ${onde}.`, responseLocale: read ? 'pt-BR' : 'en-US', options: [],
      },
      private: {
        rubric: read ? 'facts' : s.kind === 'compose' ? 'writing' : 'directed', target: 'Cumprir o pedido.', examples: [read ? `Perto de: ${onde}.` : `The ${who} left the ${what} in the ${where}.`], facts: [{ id: 'f1', meaningPt: 'O lugar do objeto', critical: true }],
        exhaustive: false, hints: ['Procure a informação principal.'], criticalErrors: [],
      },
    }
  })
}
