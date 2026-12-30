# Arquitetura e divisão do trabalho

Fonte de verdade: Read90-PRD.md + material/GUIA.md. Contratos entre módulos: `src/shared/api.ts` (IPC, público), `src/domain/types.ts` (interno), `src/main/ports.ts` (costuras), `src/main/db/migrations.ts` (esquema).

- Node ≥ 24 executa `.ts` direto (`node --test`, `node scripts/x.ts`). Por isso: imports relativos **com extensão `.ts`**, `import type` para tipos, sem `enum`, `namespace` ou parameter properties. JSON: `import x from './x.json' with { type: 'json' }`.
- SQLite é `node:sqlite` (embutido no Electron 45 / Node 24). Sem módulo nativo. Use `tx()` de `src/main/db/open.ts`.
- Só `src/main/shell`, `src/main/index.ts` e `src/preload` importam `electron`. Todo o resto roda em Node puro, para testes e simulação.
- Nenhuma dependência nova sem necessidade real. Testes com `node:test` + `node:assert`. E2E com `playwright` (`_electron`).
- Tempo sempre por `Clock`; IDs por `ctx.newId()`; sorteio por `ctx.random()`. `now()` em ms UTC; no banco, ISO UTC; datas locais `YYYY-MM-DD`.

## Propriedade (cada arquivo tem um dono; só o dono edita)

| # | Dono | Arquivos |
|---|---|---|
| 1 | domínio e adaptação | `src/domain/**` (exceto types.ts), `src/main/adaptive/**`, `src/main/data/progress.ts`, `tests/domain`, `tests/adaptive`, `scripts/simulate-90.ts` |
| 2 | conteúdo | `src/content/**`, `scripts/validate-content.ts`, `tests/content` |
| 3 | sessão | `src/main/session/**`, `src/main/app.ts`, `tests/main/session*`, `tests/fixtures/**` |
| 4 | IA | `src/ai/**`, `scripts/calibrate.ts`, `scripts/fake-claude.mjs`, `tests/ai` |
| 5 | interface | `src/renderer/**`, `tests/e2e/visual*` |
| 6 | plataforma | `src/main/index.ts`, `src/main/shell/**`, `src/preload/**`, `src/main/data/{backup,export,settings}.ts`, `src/main/db/recovery.ts`, `scripts/dev.mjs`, electron-builder, `build/`, `tests/main/{data,ipc}*`, `tests/e2e/app*`, README.md, LICENSES |
| – | orquestrador | `src/shared/api.ts`, `src/domain/types.ts`, `src/main/ports.ts`, `src/main/db/{migrations,open}.ts`, `package.json`, configs, `docs/` |

Precisa mudar um arquivo do orquestrador ou de outro dono? Não edite: peça na resposta final (ou, se bloquear, escreva `docs/pedidos/<n>.md` e siga com a melhor hipótese).

## Assinaturas do domínio (dono 1 publica primeiro; todos consomem)

```ts
// calendar.ts
localDate(utcMs: number, tz: string): string
daysBetween(a: string, b: string): number
// budget.ts — tabela §4.3, regras §4.4
budgetFor(track: Track): { review: number; read: number; write: number; pause: number; active: number }   // minutos
trackFor(ordinal: number, regularStreak: number): Track        // 2 regulares seguidas sem corte → intensive
breakPoints(track: Track): number[]                             // ms ativos em que cabe pausa
finish(state): 'continue'|'resume'|'budget'|'complete'|'reduced'|'maintained'   // paridade com referencia/motor.ts
// grading.ts — §9
normalize(text: string, locale): string
gradeClosed(item: Item, text: string): Score | null             // null = precisa de julgamento semântico
gradeVerdict(item: Item, v: Verdict): Score                     // aplica rubrica; lança se violar invariantes
looksPortuguese(text: string): 'pt'|'mixed'|'en'|'unknown'
// scheduler.ts — ts-fsrs, fuzz desligado, retenção 0.90
SCHEDULER_VERSION; newCard(at); review(state: string, rating, at): { state: string; dueAt: number }; recall(state: string, at): number
replay(events: { id; rating; at }[]): { state: string; dueAt: number } | null
ratingFor(e: { outcome; assisted; hesitated; easy; transfer; priorIndependent }): 'Again'|'Hard'|'Good'|'Easy'|null
// mastery.ts — §7.1
mastery(evidence[], skillId, modality): 'unseen'|'practice'|'independent'|'retained'|'review'
// select.ts — §8.2/8.3
chooseNext(candidates, ctx): { item; reason } | null            // ordem de decisões auditável
nextDifficulty(current, recent): number
diagnose(probe)                                                  // paridade com motor.ts
// plan.ts — §8.1
buildPlan(input): { focus; secondary; blocks; limits; reason; hash }
// metrics.ts — §11
summarize, delayedYield (paridade motor.ts), weeklyPair, speedMedian
// adaptive.ts — port 1:1 de referencia/adaptacao.ts
```

## Fluxo de uma resposta

1. Renderer chama `submitAnswer` com `submissionId` novo e `expectedRevision`.
2. Engine, numa transação: grava tentativa; tenta `gradeClosed`; se `null`, grava pendência e `ai.enqueueGrade`. Commit. Depois `ai.kick()`.
3. Parecer local ou remoto entra por `engine.applyVerdict` (idempotente): nota, evidência, evento FSRS, resumo, `adaptive.onOutcome`, tudo na mesma transação. Emite `{type:'session'}`.
4. Em avaliação nada é revelado até o fim da coleta.

## Invariantes que todo dono protege

- Nada privado (`item.private`, método, sorteio, família reservada) atravessa `src/shared/api.ts`.
- Pendente nunca vira zero. Pista, colagem e reescrita nunca viram acerto independente. READ nunca promove WRITE.
- 90 ordinais, uma conclusão por data local, nunca dia 91.
- Toda inferência usa `--model claude-sonnet-5-6 --effort medium`. **Nenhum teste, script ou agente chama a CLI `claude` real com inferência.**
- Fixtures do dia 17 e dados sintéticos só em `tests/`.
