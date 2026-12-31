# Status

Atualizado em 2026-12-30.

## Pronto

- [x] Marcos 1 a 5 do PRD: fluxo persistente, currículo de 90 dias, provas, personalização, dados, recuperação e interface.
- [x] Professor, palavras, leitura extra e medições de compreensão.
- [x] E2E do app real com janela invisível e provedor falso (`tests/e2e/`).
- [x] Migrações 1 a 4 congeladas, com teste que acusa qualquer edição.
- [x] README, licenças (EasyUI, NGSL, Electron, Chromium) e cópia delas no pacote.

## Falta

- [x] 2.2.0: conteúdo read90-content.2.2.2, `npm test` com 291 de 291, `.app` e `.dmg` conferidos por `scripts/conferir-pacote.sh`.
- [x] 2.2.0, rodada visível, parte A: teste do pacote 2 de 2; app instalado em Aplicativos, aberto, fechado e reaberto, com o perfil no dia 1. Falta o duplo clique no Finder.
- [x] 2.2.1 (fundo de papel, conteúdo no centro) empacotada e instalada. Com janela invisível: App 5 de 5, visual 45 de 45. As jornadas não foram repetidas; os logs delas são da 2.2.0.
- [x] 2.3.0 (método, notícias, conteúdo read90-content.2.3.1): `npm test` 370 de 370, quatro jornadas simuladas, visual 59 de 59 e E2E do app com janela invisível, em 2026-12-28. A migração 5 foi conferida com um banco da 2.2 e com uma cópia do banco do proprietário.
- [x] 2.3.0 empacotada: `.app` e `.dmg` conferidos, teste do pacote 2 de 2 com perfil temporário.
- [x] AC41 no pacote 2.3.0: 20 de 20 aberturas em menos de 3 s (p95 688 ms) e troca de atividade com p95 de 49 ms (docs/evidencias/desempenho.json).
- [x] 2.3.0 instalada em Aplicativos em 2026-12-28, 12:15, com o app fechado. Assinatura e hash conferidos; o banco real não foi aberto e será migrado na primeira abertura. Backup em `Read90-backup/2026-12-28-antes-da-2.3`.
- [x] Pausa de cerca de 1 s, uma vez por treino, perto do dia 85: corrigida na 2.3.1. A chamada mais lenta do dia 85 foi de 962 para 232 ms, com a mesma ordem de atividades.
- [x] 2.3.1 instalada em Aplicativos em 2026-12-28, 15:41, com o app fechado pelo proprietário. Banco já na versão 5 (a migração da 2.3.0 correu no uso real) e íntegro na cópia; arquivos do perfil iguais antes e depois. Backup do progresso e do app 2.3.0 em `Read90-backup/2026-12-28-antes-da-2.3.1`.
- [x] 2.6.0 (música lo-fi CC0, instrução narrada, resposta em folha de caderno, correção com o texto à vista e "Completar resposta"): `npm test` 384 de 384, visual 79 de 79, app 5 de 5 e jornadas 29 de 29 (extras 9, teclado 2, conta 3, 2.3 5, tempo 3, telas 7), com janela invisível e CLI falsa, em 2026-12-29. Matriz: 71 passou, 5 não executado. `.app` e `.dmg` conferidos por `scripts/conferir-pacote.sh` (dmg 027ec53a…). Não instalada. O teste do pacote (AC35) não foi repetido: o executável empacotado abre janela visível.
- [ ] 2.6.0 em Aplicativos: rodar `Codex-temp/2026-12-28/lofi/instalar.sh` (espera o app fechar e faz backup em `Read90-backup/2026-12-28-antes-da-2.6`).
- [ ] AC35 pelo Finder na 2.3.1.
- [x] Segundo lote com o Claude real, autorizado, 10 de 10 envios usados em 2026-12-28: quatro notícias em versão fácil e seis mensagens do dia, todos como esperado (`scripts/claude-real-2-3.ts`, `docs/evidencias/testes/claude-real-2.3.json`). Direto no provedor, sem abrir o app nem gravar no banco. Novo envio exige nova autorização.
- [x] Lista anunciada por dois-pontos volta a aparecer no texto das notícias (2.3.1).
- [x] 2.3.1 (áudio com a voz do Mac, pausa, listas): `npm test` 371 de 371, E2E do app com janela invisível 29 de 29, pacote conferido por `scripts/conferir-pacote.sh` (dmg 8eef2122…). A voz Samantha falou dentro do app, em janela invisível e sem volume. O teste do pacote com janela visível não foi repetido. O teste visual "professor: Hoje aprovado intacto" oscila por 3 pixels de suavização, também na 2.3.0.
- [x] 2.11.0 (correções da auditoria P1 a P6): 441 de 441 testes sem tela, 132 de 132 de tela, pacote conferido (dmg ada9533d…), comparação com a 2.9 em [AUDITORIA-2.11.md](AUDITORIA-2.11.md). Está no botão Atualizar desde 2026-12-30; backup em `Read90-backup/2026-12-30-antes-da-2.11`.
- [ ] 2.11.0 aplicada pelo proprietário no botão Atualizar.
- [x] 2.12.0: dez correções; Evolução nova; volume da música de 0 ao dobro do arquivo; "Respondi com dúvida" na linha dos botões; saem "Trocar de texto" e "Ver anterior"; o jogo do robô diz que dá para repetir palavras e pede o lugar que falta; teto de 110 min por treino, e a data não impede mais retomar. A leitura extra continua com o que sobra de 110 min na data e avisa quando não sobra. `npm test` 451 de 451; telas no código final: visual 84 de 84, correções 8 de 8, 2.3 7 de 7, extras 10 de 10, tempo 3 de 3, pacote 2 de 2. Pacote conferido (dmg 567e30a4…). Alunos simulados: 2.12 idêntica à 2.11 em 3 perfis de 90 dias, uma semente.
- [ ] 2.12.0 no botão Atualizar e aplicada pelo proprietário.
- [x] 2.13.0: cada questão diz o que fazer na instrução ou no botão ("Ver pista", "Esconder o texto e responder"); a primeira pista de tarefa aberta dá o começo em inglês de cada parte e conta como H2; quatro famílias de lacuna deixam de aceitar duas respostas. `npm test` 449 de 451 com o Mac cheio, e as 2 que falharam por tempo passaram isoladas. Telas: visual 84 de 84, app 6, percurso 7, teclado 2, escada 1, correções 8, 2.3 7, extras 10, tempo 3, atualização 6, pacote 2. Pacote conferido (dmg b00c898d…). Alunos simulados, 3 perfis e 3 sementes contra a 2.12, dia 90: escrita sem ajuda +0,5 ponto, cobertura −0,1; no dia 30, escrita −1,0, dentro da variação entre sementes. Banco de 45 dias da 2.12 aberto na 2.13: nenhuma questão volta como nova por causa do texto.
- [x] 2.13.0 não saiu: na comparação oficial com a 2.12 (8 alunos, 2 sementes) a escrita sem ajuda do dia 30 caiu 0,6 ponto (margem 0,4). O conteúdo dela foi para a 2.14 com a primeira pista em português.
- [x] 2.14.0: explicações visuais. 215 conceitos com até 15 palavras; 89 de 90 dias com cena antes da prática (o 90 é só avaliação); 1.326 de 1.367 questões dirigidas de escrita se corrigem na própria frase; 288 escritas livres montadas por partes. Tabela `explanations` (migração 9), só acréscimo. `npm test` 451 de 451. Telas: visual 84 (3 falhas na primeira rodada, corrigidas e repetidas), explicações 18, app 6, percurso 7, teclado 2, escada 1, correções 8, 2.3 7, extras 10, tempo 3, conta 3, música 3, atualização 6, pacote 2. Comparação com a 2.12, 8 alunos e 4 sementes: escrita sem ajuda -0,2 no dia 30, +0,3 no 90 e +0,4 no 120, tudo dentro da margem (EMPATOU). Com 2 sementes o dia 30 dava -0,7 (margem 1,1), por isso foram 4. Uma pessoa real ainda não mediu se as cenas ensinam melhor.
- [ ] 2.14.0 no botão Atualizar desde 31/12/2026; falta o proprietário aplicar.
- [x] AC47: calibração completa com o Claude real em 2026-12-30, limiares atingidos (`calibracao.md`, `calibracao-livre.md`).
- [ ] Integração com o Claude real pelo app aberto no Finder (AC36) e latência dos outros tipos de chamada (AC51).
- [ ] Explicações visuais: medir com o Claude real a dúvida com histórico (`DOUBT` 2). Depende de autorização. A clareza para pessoas reais também não foi medida: aluno simulado não vê animação.
- [ ] Piloto de uso (AC54), separado do aceite técnico.

## Matriz de aceite

`docs/aceite-resultados.csv` é gerada por `node scripts/aceite.ts` a partir de `docs/evidencias/testes/*.log`. O estado "passou" exige teste rodado e critério inteiro coberto. O que falta em cada "não executado" está na própria linha.

## Rodada com janela visível

Só com o pacote final, os outros Electrons fechados e o horário combinado.

Parte A, cerca de 3 min, sem clicar em "Começar diagnóstico":

1. `node --test tests/e2e/app-empacotado.test.ts`
2. Abrir o `.dmg`, arrastar para Aplicativos e abrir pelo Finder (AC35).
3. Comparar Hoje com a referência aprovada em `docs/evidencias/referencia/`.

Parte B, cerca de 6 min, sem ninguém usando o Mac. Não impede o uso:

4. `node scripts/medir.ts --final` (AC41)
- [x] 2.4.0 e 2.4.1 empacotadas e testadas, nunca instaladas: o conteúdo delas entrou na 2.5.0.
- [x] 2.5.0 (jogos, dúvida na correção, responder falando, correção que não cai por detalhe de formato, dia que podia não concluir): `npm test` 384 de 384, visual 77 de 77 e E2E do app 32 de 32. `npm test` e visual tiveram falhas na rodada com quatro frentes ao mesmo tempo e passaram inteiros com o Mac livre; a rodada com falhas está em `docs/evidencias/testes/carga/`.
- [x] 2.5.0 instalada em 2026-12-28, 23:10, com o app fechado pelo proprietário. Backup do progresso e do app 2.3.1 em `Read90-backup/2026-12-28-antes-da-2.5`.
- [x] 2.7.0 instalada em 2026-12-29, 15:03, com o app fechado. Backup em `Read90-backup/2026-12-29-antes-da-2.7`.
- [x] 2.7.1 (questões revisadas, avisos do Claude visíveis na resposta aprovada, espera só com a resposta): `npm test` 384 de 384, atualização 5 de 5, app, extras, jornadas 2-3 e conta sem falha, cópia do perfil real abre e retoma. Pacote `97bbbf9d…a85d`, posto em `Atualizacao/` às 15:34; a troca é feita pelo botão. Tempo, telas, teclado, música e visual completo rodaram depois da entrega: ver `Codex-temp/2026-12-29/271/logs`.
- [x] 2.7.2 (atualizar a qualquer hora, lua/sol, “Corrigir agora”, mais de um treino na data, explicação sem confirmação): bateria completa rodada; os dois testes que sobraram (marcação que ficava após fechar a explicação e um tempo estourado nas telas) passaram na bateria da 2.7.3. Não chegou a ser instalada: a 2.7.3 a substituiu na pasta de atualização.
- [x] 2.7.3 (NASA fora; Agência Brasil, Global Voices Brasil, The Conversation política; caixa de assunto pesquisada pelo Claude): bateria completa; 2 falhas de teste corrigidas e reexecutadas (data-recovery 6/6, jornada 2-3 5/5). Migração 7 conferida em cópia do banco real. Na pasta de atualização em 2026-12-29, aguardando o clique em “Atualizar”. Backup em `Read90-backup/2026-12-29-antes-da-2.7.3`. 2 de 5 envios reais autorizados usados; a pesquisa dentro do app instalado com o Claude real ainda não foi vista.
- [x] 2.7.4 (palavras por mais tempo, revisão corrigida, dúvida ao Claude na tela das palavras): `test:e2e` e atualização dentro do app conferidos, a última 6 de 6 somando três rodadas, porque a primeira estourou o tempo com a máquina ocupada. No botão Atualizar desde 2026-12-29, 20:18; backup em `Read90-backup/2026-12-29-antes-da-2.7.4`. Pendente: `tests/adaptive/simulate.test.ts` acusa um alvo de leitura pedido em um só treino na jornada com faltas. A resposta do Claude real sobre uma palavra ainda não foi vista. O teste do pacote com janela visível não foi rodado.
- [x] 2.8.0 (plano de aprendizado, etapas 1 a 4; ver `PLANO-APRENDIZADO.md`): no botão Atualizar desde 2026-12-29, 22:11. Motor 337 de 337, telas 82 de 82, jornadas do app sem falha. Pacote `ae38f883…c30e`. Comparada com a 2.7.4 nos 10 tipos de aluno simulado, 16 pares. Cópia do progresso real abre, retoma o treino 2 e segue até o 5. Backup em `Read90-backup/2026-12-29-antes-da-2.8`. Pendências: `tests/adaptive/simulate.test.ts` ainda acusa `client.followup` (dia 88) lido em um só treino na jornada com faltas, igual à 2.7.4; `read90-prompts.4` e o pedido de contar em inglês não foram conferidos com o Claude real; `app-empacotado.test.ts` (janela visível) não rodou.
- [x] 2.9.0 (medição da semana, Escada de Frases nos treinos 2 a 18 e meditações em português; ver `ESCADA.md`): no botão Atualizar desde 2026-12-30, 01:49. Motor 386 de 386 (168 + 169 + 49), atualização dentro do app 6 de 6, jornadas do app sem falha depois de corrigir a busca de um teste. Telas 82 de 82 somando rodadas: a seleção de notícia com o mouse falha às vezes com o Mac cheio, também na 2.8. Pacote `91ff401f…aa3e`. Backup em `Read90-backup/2026-12-30-antes-da-2.9`; cópia do progresso real retoma o treino 2 e segue até o 5. Alunos simulados contra a 2.8, 8 pares: escrita sem ajuda dia 30 −0,5 (erro 0,7), dia 60 +0,8 (0,6), dia 90 +1,4 (0,9), dia 120 +1,1 (0,6); leitura igual; maior dia 108 min. Perfil mais velho repetido em 6 sementes por queda de 6,3 em uma delas: dia 30 −1,0 (1,2), dia 90 +0,9 (0,9). Empate, sem melhora comprovada. Pendências: correção da escada pelo Claude real não vista; meditações conferidas por transcrição, não de ouvido; `app-empacotado.test.ts` não rodou.
- [ ] 2.5.0 no uso real: correção das duas traduções pendentes, dúvida com o Claude e ditado com voz.
