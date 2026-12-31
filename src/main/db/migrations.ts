// Migrações numeradas. Nunca editar uma migração já distribuída; acrescentar outra.
// 1 = base 2.1 (programa, sessões, evidências, FSRS, IA). 2 = camada adaptativa 2.2.
export const migrations: { version: number; name: string; sql: string }[] = [
  {
    version: 1,
    name: 'base',
    sql: `
CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
CREATE TABLE profiles(
  id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT 'Wilson', locale TEXT NOT NULL DEFAULT 'pt-BR',
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo', interests TEXT NOT NULL DEFAULT '[]',
  aiMode TEXT NOT NULL DEFAULT 'local' CHECK(aiMode IN ('local','subscription')),
  aiExecPath TEXT, aiConsentAt TEXT, aiDailyLimit INTEGER NOT NULL DEFAULT 150 CHECK(aiDailyLimit BETWEEN 0 AND 500),
  createdAt TEXT NOT NULL) STRICT;
CREATE TABLE programs(
  id TEXT PRIMARY KEY, profileId TEXT NOT NULL REFERENCES profiles(id), startedAt TEXT, finishedAt TEXT,
  status TEXT NOT NULL CHECK(status IN ('OPEN','FINISHED','ARCHIVED')), seed TEXT NOT NULL,
  curriculumVersion TEXT NOT NULL, policyVersion TEXT NOT NULL, createdAt TEXT NOT NULL) STRICT;
CREATE UNIQUE INDEX one_open_program ON programs(profileId) WHERE status IN ('OPEN','FINISHED');
CREATE TABLE plans(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 1 AND 90),
  seed TEXT NOT NULL, track TEXT NOT NULL, plannedFocus TEXT NOT NULL, actualFocus TEXT NOT NULL, adaptationReason TEXT NOT NULL,
  blocks TEXT NOT NULL, limits TEXT NOT NULL, policyVersion TEXT NOT NULL, hash TEXT NOT NULL, createdAt TEXT NOT NULL,
  UNIQUE(programId, ordinal, hash)) STRICT;
-- kind day usa ordinal 1..90; maintenance e followup não consomem ordinal.
CREATE TABLE sessions(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id),
  kind TEXT NOT NULL CHECK(kind IN ('day','maintenance','followup')), ordinal INTEGER,
  planId TEXT REFERENCES plans(id), track TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('PLANNED','ACTIVE','BREAK','PAUSED','CLOSING','COMPLETED')),
  budgetMs INTEGER NOT NULL CHECK(budgetMs BETWEEN 0 AND 6600000), activeMs INTEGER NOT NULL DEFAULT 0 CHECK(activeMs >= 0),
  breakMs INTEGER NOT NULL DEFAULT 0, breaksTaken INTEGER NOT NULL DEFAULT 0, timezone TEXT NOT NULL,
  startedAt TEXT NOT NULL, startLocalDate TEXT NOT NULL, completedAt TEXT, localCompletionDate TEXT,
  stopReason TEXT, state TEXT NOT NULL DEFAULT '{}', revision INTEGER NOT NULL DEFAULT 1,
  CHECK((kind='day' AND ordinal BETWEEN 1 AND 90) OR (kind<>'day' AND ordinal IS NULL)),
  CHECK((status='COMPLETED') = (completedAt IS NOT NULL AND localCompletionDate IS NOT NULL))) STRICT;
CREATE UNIQUE INDEX one_session_per_ordinal ON sessions(programId, ordinal) WHERE kind='day';
CREATE UNIQUE INDEX one_completion_per_date ON sessions(programId, localCompletionDate) WHERE kind='day' AND status='COMPLETED';
CREATE UNIQUE INDEX one_open_session ON sessions(programId) WHERE status<>'COMPLETED';
CREATE UNIQUE INDEX one_maintenance_per_date ON sessions(programId, startLocalDate) WHERE kind='maintenance';
CREATE UNIQUE INDEX one_followup ON sessions(programId) WHERE kind='followup';
CREATE TABLE activity_segments(
  id TEXT PRIMARY KEY, sessionId TEXT NOT NULL REFERENCES sessions(id), seq INTEGER NOT NULL, presentationId TEXT,
  type TEXT NOT NULL, startedAt TEXT NOT NULL, endedAt TEXT, localDate TEXT NOT NULL, activeMs INTEGER NOT NULL DEFAULT 0, UNIQUE(sessionId, seq)) STRICT;
CREATE TABLE commands(commandId TEXT PRIMARY KEY, name TEXT NOT NULL, payloadHash TEXT NOT NULL, createdAt TEXT NOT NULL) STRICT;
-- content guarda o CatalogItem/AssessmentItem privado congelado no momento em que foi servido.
CREATE TABLE presentations(
  id TEXT PRIMARY KEY, sessionId TEXT NOT NULL REFERENCES sessions(id), seq INTEGER NOT NULL, itemId TEXT NOT NULL, itemVersion TEXT NOT NULL,
  content TEXT NOT NULL, contentHash TEXT NOT NULL, origin TEXT NOT NULL CHECK(origin IN ('local','ai','assessment','external')),
  slot TEXT NOT NULL, skillId TEXT NOT NULL, modality TEXT NOT NULL CHECK(modality IN ('READ','WRITE')), familyId TEXT NOT NULL,
  difficulty INTEGER NOT NULL, usage TEXT NOT NULL CHECK(usage IN ('practice','assessment')),
  assistance TEXT NOT NULL DEFAULT 'H0' CHECK(assistance IN ('H0','H1','H2','H3','H4')), hintsShown INTEGER NOT NULL DEFAULT 0,
  guided INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL CHECK(state IN ('OPEN','SUBMITTED','GRADED','PENDING','INVALID','DONE')),
  draft TEXT NOT NULL DEFAULT '', draftRevision INTEGER NOT NULL DEFAULT 0, assignmentId TEXT,
  preRecall REAL, readingMs INTEGER, reopened INTEGER NOT NULL DEFAULT 0, invalidReason TEXT,
  selectionReason TEXT NOT NULL DEFAULT '', activeMs INTEGER NOT NULL DEFAULT 0, presentedAt TEXT NOT NULL, UNIQUE(sessionId, seq)) STRICT;
CREATE INDEX presentations_skill ON presentations(skillId, modality);
CREATE TABLE attempts(
  id TEXT PRIMARY KEY, presentationId TEXT NOT NULL REFERENCES presentations(id), attemptNo INTEGER NOT NULL,
  submissionId TEXT NOT NULL UNIQUE, text TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('answer','unknown','group-unknown','reconstruct')),
  assistanceAtSubmit TEXT NOT NULL, pasted INTEGER NOT NULL DEFAULT 0, hesitated INTEGER NOT NULL DEFAULT 0,
  spentMs INTEGER NOT NULL DEFAULT 0, submittedAt TEXT NOT NULL, payloadHash TEXT NOT NULL, UNIQUE(presentationId, attemptNo)) STRICT;
CREATE TABLE grades(
  id TEXT PRIMARY KEY, attemptId TEXT NOT NULL REFERENCES attempts(id), revision INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('judged','pending','inconclusive','disputed','invalid')), source TEXT NOT NULL,
  score REAL, pass INTEGER, rubricVersion TEXT NOT NULL, model TEXT, promptVersion TEXT, result TEXT NOT NULL,
  replacesId TEXT REFERENCES grades(id), current INTEGER NOT NULL DEFAULT 1, createdAt TEXT NOT NULL, UNIQUE(attemptId, revision)) STRICT;
CREATE UNIQUE INDEX one_current_grade ON grades(attemptId) WHERE current=1;
CREATE TABLE evidence(
  id TEXT PRIMARY KEY, gradeId TEXT NOT NULL UNIQUE REFERENCES grades(id), programId TEXT NOT NULL REFERENCES programs(id),
  presentationId TEXT NOT NULL REFERENCES presentations(id), skillId TEXT NOT NULL, modality TEXT NOT NULL, familyId TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK(outcome IN ('pass','miss','assisted','pending','invalid')),
  firstTry INTEGER NOT NULL, independent INTEGER NOT NULL, guided INTEGER NOT NULL, targetObserved INTEGER, communicationPass INTEGER,
  selectionOnly INTEGER NOT NULL DEFAULT 0, valid INTEGER NOT NULL, revision INTEGER NOT NULL, current INTEGER NOT NULL DEFAULT 1, occurredAt TEXT NOT NULL) STRICT;
CREATE INDEX evidence_skill ON evidence(programId, skillId, modality, occurredAt);
CREATE TABLE cards(
  programId TEXT NOT NULL REFERENCES programs(id), skillId TEXT NOT NULL, modality TEXT NOT NULL, state TEXT NOT NULL,
  dueAt TEXT NOT NULL, schedulerVersion TEXT NOT NULL, PRIMARY KEY(programId, skillId, modality)) STRICT;
CREATE INDEX cards_due ON cards(programId, dueAt);
CREATE TABLE review_events(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), presentationId TEXT NOT NULL REFERENCES presentations(id),
  skillId TEXT NOT NULL, modality TEXT NOT NULL, rating TEXT NOT NULL CHECK(rating IN ('Again','Hard','Good','Easy')),
  originalAt TEXT NOT NULL, supersedes TEXT REFERENCES review_events(id), current INTEGER NOT NULL DEFAULT 1, createdAt TEXT NOT NULL) STRICT;
CREATE UNIQUE INDEX one_review_event ON review_events(presentationId, skillId) WHERE current=1;
CREATE TABLE assessments(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), sessionId TEXT NOT NULL REFERENCES sessions(id),
  ordinal INTEGER, formId TEXT NOT NULL, protocolVersion TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('open','collected','graded')), questionOrder TEXT NOT NULL, selfReport TEXT,
  createdAt TEXT NOT NULL, UNIQUE(programId, formId)) STRICT;
CREATE TABLE jobs(
  id TEXT PRIMARY KEY, uniqueKey TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK(type IN ('grade','second','dispute','generate','tutor')),
  status TEXT NOT NULL CHECK(status IN ('queued','running','done','failed','cancelled')), priority INTEGER NOT NULL,
  attemptCount INTEGER NOT NULL DEFAULT 0, inputRef TEXT NOT NULL, retryAt TEXT, lastErrorCode TEXT, providerRequestId TEXT,
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL) STRICT;
CREATE INDEX jobs_open ON jobs(status, priority, createdAt);
CREATE TABLE generated_items(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), sessionId TEXT NOT NULL, planId TEXT NOT NULL, skillId TEXT NOT NULL,
  modality TEXT NOT NULL, difficulty INTEGER NOT NULL, familyId TEXT NOT NULL, promptVersion TEXT NOT NULL, model TEXT NOT NULL,
  contentHash TEXT NOT NULL UNIQUE, item TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('ready','quarantine','rejected','served','discarded')),
  reason TEXT, createdAt TEXT NOT NULL) STRICT;
-- Uma linha por invocação local da CLI. Sem texto do aluno.
CREATE TABLE usage(
  id TEXT PRIMARY KEY, localDate TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL, requestedModel TEXT NOT NULL,
  requestedEffort TEXT NOT NULL, effectiveModel TEXT, durationMs INTEGER, errorCode TEXT, createdAt TEXT NOT NULL) STRICT;
CREATE INDEX usage_day ON usage(localDate);
CREATE TABLE summaries(
  sessionId TEXT PRIMARY KEY REFERENCES sessions(id), revision INTEGER NOT NULL, facts TEXT NOT NULL, pendingCount INTEGER NOT NULL,
  completionReason TEXT NOT NULL, updatedAt TEXT NOT NULL) STRICT;
CREATE TABLE change_log(id TEXT PRIMARY KEY, sessionId TEXT, type TEXT NOT NULL, reason TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '{}', createdAt TEXT NOT NULL) STRICT;
CREATE TABLE diagnostic_probes(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), skillId TEXT NOT NULL, modality TEXT NOT NULL,
  errorClass TEXT NOT NULL, count INTEGER NOT NULL, recognized INTEGER, controlled INTEGER, newContext INTEGER,
  decision TEXT NOT NULL, updatedAt TEXT NOT NULL, UNIQUE(programId, skillId, modality, errorClass)) STRICT;
CREATE TABLE weekly_pairs(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), ordinal INTEGER NOT NULL, facts TEXT NOT NULL, createdAt TEXT NOT NULL, UNIQUE(programId, ordinal)) STRICT;
`,
  },
  {
    version: 2,
    name: 'adaptive-2.2',
    sql: `
CREATE TABLE adaptive_settings(
  programId TEXT PRIMARY KEY REFERENCES programs(id), enabled INTEGER NOT NULL, asked INTEGER NOT NULL DEFAULT 0, protocolVersion TEXT NOT NULL,
  basePolicyVersion TEXT NOT NULL, startedAt TEXT NOT NULL, consentVersion TEXT, pausedAt TEXT, pauseReason TEXT, revision INTEGER NOT NULL DEFAULT 1) STRICT;
CREATE TABLE diagnostic_observations(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), presentationId TEXT NOT NULL REFERENCES presentations(id),
  gradeRevision INTEGER NOT NULL, skillId TEXT NOT NULL, modality TEXT NOT NULL, outcome TEXT NOT NULL, preRecall REAL, bktPrior REAL, bktAfter REAL,
  fsrsVersion TEXT, eventAt TEXT NOT NULL, bktEligible INTEGER NOT NULL, memoryEligible INTEGER NOT NULL, reason TEXT NOT NULL,
  current INTEGER NOT NULL DEFAULT 1, UNIQUE(presentationId, skillId, gradeRevision)) STRICT;
CREATE UNIQUE INDEX one_current_observation ON diagnostic_observations(presentationId, skillId) WHERE current=1;
CREATE TABLE method_pairs(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), sessionId TEXT NOT NULL REFERENCES sessions(id), protocolId TEXT NOT NULL,
  templateId TEXT NOT NULL, modality TEXT NOT NULL, ordinal INTEGER NOT NULL, band TEXT NOT NULL, targetDraw REAL NOT NULL, orderDraw REAL NOT NULL,
  createdAt TEXT NOT NULL, endedAt TEXT, validMatch INTEGER NOT NULL DEFAULT 1, reason TEXT, revision INTEGER NOT NULL DEFAULT 1,
  UNIQUE(programId, ordinal, modality), UNIQUE(programId, protocolId, templateId)) STRICT;
CREATE TABLE method_assignments(
  id TEXT PRIMARY KEY, pairId TEXT REFERENCES method_pairs(id), programId TEXT NOT NULL REFERENCES programs(id), sessionId TEXT NOT NULL REFERENCES sessions(id),
  origin TEXT NOT NULL CHECK(origin IN ('pair','favored')), modality TEXT NOT NULL, arm TEXT NOT NULL CHECK(arm IN ('A','B')), shownOrder INTEGER NOT NULL,
  microTargetId TEXT NOT NULL, skillId TEXT NOT NULL, familyId TEXT NOT NULL, intent TEXT NOT NULL, estimatedSeconds INTEGER NOT NULL,
  exposureAt TEXT, presentationId TEXT, content TEXT NOT NULL, probeContent TEXT, probe30Content TEXT, windowStart TEXT, windowEnd TEXT,
  draw REAL NOT NULL, probability REAL NOT NULL, contamination TEXT, UNIQUE(pairId, arm)) STRICT;
CREATE TABLE method_outcomes(
  id TEXT PRIMARY KEY, assignmentId TEXT NOT NULL REFERENCES method_assignments(id), horizon TEXT NOT NULL CHECK(horizon IN ('main','day30')),
  presentationId TEXT, responseAt TEXT, gradeRevision INTEGER, result TEXT NOT NULL, evidenceId TEXT, contaminationReason TEXT, judgedAt TEXT,
  UNIQUE(assignmentId, horizon)) STRICT;
CREATE TABLE method_decisions(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), sessionId TEXT, type TEXT NOT NULL, modality TEXT NOT NULL, protocolId TEXT NOT NULL,
  policyVersion TEXT NOT NULL, ordinal INTEGER NOT NULL, fromState TEXT NOT NULL, toState TEXT NOT NULL, reasons TEXT NOT NULL, summary TEXT NOT NULL,
  pB REAL NOT NULL, draw REAL, untilOrdinal INTEGER NOT NULL DEFAULT 0, incidentId TEXT, previousPlanId TEXT, sourceRevision TEXT NOT NULL, createdAt TEXT NOT NULL) STRICT;
CREATE TABLE method_costs(
  segmentId TEXT NOT NULL, assignmentId TEXT NOT NULL REFERENCES method_assignments(id), activeMs INTEGER NOT NULL CHECK(activeMs >= 0),
  category TEXT NOT NULL, PRIMARY KEY(segmentId)) STRICT;
`,
  },
  {
    version: 3,
    name: 'tutor',
    sql: `
CREATE TABLE tutor_settings(
  programId TEXT PRIMARY KEY REFERENCES programs(id), enabled INTEGER NOT NULL DEFAULT 0, consentAt TEXT, notes TEXT NOT NULL DEFAULT '', updatedAt TEXT NOT NULL) STRICT;
CREATE TABLE tutor_reviews(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), sessionId TEXT NOT NULL UNIQUE REFERENCES sessions(id), ordinal INTEGER NOT NULL,
  promptVersion TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','ready','failed')), priorities TEXT NOT NULL DEFAULT '[]',
  rejected TEXT NOT NULL DEFAULT '[]', messagePt TEXT, weeklyPt TEXT, createdAt TEXT NOT NULL) STRICT;
`,
  },
  {
    version: 4,
    name: 'vocabulary',
    sql: `
CREATE TABLE vocab_cards(
  programId TEXT NOT NULL REFERENCES programs(id), wordId TEXT NOT NULL, introducedAt TEXT NOT NULL, state TEXT NOT NULL, dueAt TEXT NOT NULL,
  schedulerVersion TEXT NOT NULL, PRIMARY KEY(programId, wordId)) STRICT;
CREATE INDEX vocab_due ON vocab_cards(programId, dueAt);
CREATE TABLE vocab_events(
  id TEXT PRIMARY KEY, commandId TEXT NOT NULL UNIQUE, programId TEXT NOT NULL REFERENCES programs(id), sessionId TEXT NOT NULL REFERENCES sessions(id),
  wordId TEXT NOT NULL, step TEXT NOT NULL CHECK(step IN ('present','meaning','recall')), answer TEXT NOT NULL, correct INTEGER, rating TEXT, at TEXT NOT NULL) STRICT;
CREATE INDEX vocab_events_word ON vocab_events(programId, wordId, at);
CREATE TABLE readings(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), textId TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('daily','check')),
  ordinal INTEGER NOT NULL, localDate TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('reading','questions','done')),
  budgetMs INTEGER NOT NULL, activeMs INTEGER NOT NULL DEFAULT 0, lookups INTEGER NOT NULL DEFAULT 0, answers TEXT, hits INTEGER, total INTEGER,
  startedAt TEXT NOT NULL, finishedAt TEXT, UNIQUE(programId, textId), UNIQUE(programId, localDate)) STRICT;
CREATE INDEX segments_date ON activity_segments(localDate, sessionId, activeMs);
CREATE INDEX review_events_presentation ON review_events(presentationId);
CREATE INDEX presentations_step ON presentations(sessionId, state, slot, activeMs, presentedAt);
`,
  },
  {
    version: 5,
    name: 'real-english',
    // jobs e readings são recriadas porque o SQLite não altera CHECK nem UNIQUE; nenhuma tabela aponta para elas até aqui.
    sql: `
CREATE TABLE library_texts(
  id TEXT PRIMARY KEY, origin TEXT NOT NULL CHECK(origin IN ('news','own')), title TEXT NOT NULL, paragraphs TEXT NOT NULL, topic TEXT,
  sourceId TEXT, sourceLabel TEXT, author TEXT, license TEXT, url TEXT UNIQUE, publishedAt TEXT, excerpt INTEGER NOT NULL DEFAULT 0,
  easyTitle TEXT, easyParagraphs TEXT, easyAt TEXT, addedAt TEXT NOT NULL) STRICT;
CREATE TABLE news_fetches(sourceId TEXT NOT NULL, localDate TEXT NOT NULL, ok INTEGER NOT NULL, at TEXT NOT NULL, PRIMARY KEY(sourceId, localDate)) STRICT;
ALTER TABLE profiles ADD COLUMN newsEnabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN newsTopics TEXT NOT NULL DEFAULT '["tech","ai","travel","curiosities"]';
-- Sem UNIQUE(programId, textId): um texto próprio longo continua noutro dia.
CREATE TABLE readings_5(
  id TEXT PRIMARY KEY, programId TEXT NOT NULL REFERENCES programs(id), textId TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('daily','check')),
  ordinal INTEGER NOT NULL, localDate TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('reading','questions','done')),
  budgetMs INTEGER NOT NULL, activeMs INTEGER NOT NULL DEFAULT 0, lookups INTEGER NOT NULL DEFAULT 0, answers TEXT, hits INTEGER, total INTEGER,
  startedAt TEXT NOT NULL, finishedAt TEXT, origin TEXT NOT NULL DEFAULT 'app' CHECK(origin IN ('app','news','own','casual')),
  easy INTEGER NOT NULL DEFAULT 0, copy TEXT, rating TEXT CHECK(rating IN ('liked','hard','boring'))) STRICT;
INSERT INTO readings_5(id,programId,textId,kind,ordinal,localDate,status,budgetMs,activeMs,lookups,answers,hits,total,startedAt,finishedAt)
  SELECT id,programId,textId,kind,ordinal,localDate,status,budgetMs,activeMs,lookups,answers,hits,total,startedAt,finishedAt FROM readings ORDER BY rowid;
DROP TABLE readings;
ALTER TABLE readings_5 RENAME TO readings;
CREATE INDEX readings_text ON readings(programId, textId);
CREATE INDEX readings_date ON readings(programId, localDate);
CREATE UNIQUE INDEX readings_check ON readings(programId, localDate) WHERE kind='check';
CREATE TABLE vocab_saved(
  programId TEXT NOT NULL REFERENCES programs(id), wordId TEXT NOT NULL, readingId TEXT NOT NULL REFERENCES readings(id), at TEXT NOT NULL, PRIMARY KEY(programId, wordId)) STRICT;
CREATE TABLE jobs_5(
  id TEXT PRIMARY KEY, uniqueKey TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK(type IN ('grade','second','dispute','generate','tutor','easy')),
  status TEXT NOT NULL CHECK(status IN ('queued','running','done','failed','cancelled')), priority INTEGER NOT NULL,
  attemptCount INTEGER NOT NULL DEFAULT 0, inputRef TEXT NOT NULL, retryAt TEXT, lastErrorCode TEXT, providerRequestId TEXT,
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL) STRICT;
INSERT INTO jobs_5 SELECT id,uniqueKey,type,status,priority,attemptCount,inputRef,retryAt,lastErrorCode,providerRequestId,createdAt,updatedAt FROM jobs ORDER BY rowid;
DROP TABLE jobs;
ALTER TABLE jobs_5 RENAME TO jobs;
CREATE INDEX jobs_open ON jobs(status, priority, createdAt);
`,
  },
  {
    version: 6,
    name: 'varios-treinos-por-data',
    sql: 'DROP INDEX one_completion_per_date;',
  },
  {
    version: 7,
    name: 'noticias-por-assunto',
    // Os temas novos entram ligados para quem já tinha notícias.
    sql: `ALTER TABLE profiles ADD COLUMN newsQuery TEXT NOT NULL DEFAULT '';
UPDATE profiles SET newsTopics = json_insert(newsTopics, '$[#]', 'brazil', '$[#]', 'politics');
-- A NASA saiu das fontes: o que não foi lido dela sai junto.
DELETE FROM library_texts WHERE sourceId='nasa' AND id NOT IN (SELECT textId FROM readings);`,
  },
  {
    version: 8,
    name: 'evidencia-da-habilidade',
    // 0 = a resposta não prova nada sobre a habilidade do dia. O histórico é reclassificado ao abrir, por grades.reclassify.
    sql: 'ALTER TABLE evidence ADD COLUMN aboutSkill INTEGER NOT NULL DEFAULT 1;',
  },
  {
    version: 9,
    name: 'explicacoes-vistas',
    // Só registro do que apareceu na tela. Não entra em evidence, cards nem review_events: ver uma explicação não é acertar.
    sql: `CREATE TABLE explanations(
  presentationId TEXT NOT NULL REFERENCES presentations(id), conceptId TEXT NOT NULL, version TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('transform','compare','static')), level INTEGER NOT NULL CHECK(level BETWEEN 0 AND 3),
  exposureMs INTEGER NOT NULL, replays INTEGER NOT NULL, another INTEGER NOT NULL, asked INTEGER NOT NULL, interrupted INTEGER NOT NULL,
  shownAt TEXT NOT NULL, PRIMARY KEY(presentationId, conceptId)) STRICT;
CREATE INDEX explanations_concept ON explanations(conceptId, shownAt);`,
  },
]
