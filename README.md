<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/capa-escuro.png">
  <img src="docs/imagens/capa-claro.png" alt="Read90. Do zero à sua primeira conversa escrita em inglês. A frase cresce em três linhas: She is my friend, from work, not my sister.">
</picture>

**Você não é ruim de inglês. Só passou tempo demais marcando a resposta certa e tempo de menos escrevendo a sua.**

O Read90 é um app para Mac que ensina brasileiros a ler e escrever em inglês, em 90 treinos. Dá para começar do zero.

Por dentro, ele trata o estudo como um problema de engenharia, com três perguntas. O que você já sabe, e qual é a prova disso? Quando você vai esquecer? O que cabe no treino de hoje? Cada resposta sai de uma regra escrita, testada e gravada junto com a decisão. Este texto mostra as regras, os números e o que ainda não foi provado.

[Números](#o-projeto-em-números) · [Memória](#quando-você-vai-esquecer) · [Evidência](#acertar-não-basta-para-provar-que-sabe) · [Escolha](#como-o-próximo-exercício-é-escolhido) · [Correção por IA](#a-ia-corrige-mas-não-dá-a-nota) · [Testes](#o-método-é-testado-antes-de-chegar-a-alguém) · [Limites](#o-que-ainda-não-foi-provado) · [Instalar](#instalar)

## O projeto em números

Contados no código e no conteúdo da versão 2.14.0.

| O que | Quanto |
|---|---|
| Habilidades acompanhadas (113 em leitura, 113 em escrita) | 114 |
| Exercícios distintos conferidos pelo validador, com variações de molde | 36.913 |
| Textos corridos para ler / perguntas sobre eles | 291 / 1.150 |
| Cartões de vocabulário: palavras, expressões e cognatos | 1.948 |
| Escadas de frases / medições semanais sem ajuda | 96 / 13 |
| Conceitos explicados em até 15 palavras / com cena animada própria | 215 / 166 |
| Dias de prova / itens feitos só para prova | 9 / 356 |
| Linhas de programa / de conteúdo / de teste | 15,3 mil / 32,1 mil / 14,2 mil |

Há quase uma linha de teste para cada linha de programa. Na 2.14, os 451 testes sem tela passaram, assim como os testes com a tela aberta.

Uma escada é uma frase que cresce. Você vê só o português e escreve a frase inteira de novo a cada degrau: "She is my friend", depois "from work", depois "not my sister". No treino 18, a frase já é "I didn't see your message yesterday because I worked late." Como elas são montadas está em [ESCADA.md](docs/ESCADA.md).

## Quando você vai esquecer

Cada palavra e cada habilidade tem uma curva de esquecimento. O app usa o FSRS-6, um modelo de memória de código aberto, pela biblioteca [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 6.0.1. A chance de você lembrar depois de $t$ dias é:

```math
R(t) = \left(1 + F \frac{t}{S}\right)^{-w_{20}} \qquad F = \text{0,9}^{-1/w_{20}} - 1
```

- $R$ é a chance de lembrar, de 0 a 1.
- $t$ é o número de dias desde a última revisão.
- $S$ é a estabilidade: quantos dias leva para a chance cair a 90%.
- $w_{20}$ é o quanto a curva achata com o tempo. O valor padrão é 0,1542, o que dá $F \approx 0{,}980$.

Uma palavra nova que você acertou sem ajuda começa com $S$ de 2,31 dias. Se você nunca mais a visse:

| Dias sem ver | 1 | 3 | 7 | 30 | 90 |
|---|---|---|---|---|---|
| Chance de lembrar | 95% | 88% | 81% | 67% | 57% |

O app marca a volta para perto dos 90%. Se você acerta sempre no dia marcado, os intervalos crescem: **3, 14, 57 e 196 dias**. Se erra na terceira vez, a estabilidade cai de 13,8 para 1,7 dia, e a palavra volta em 2 dias.

<details>
<summary>Como a estabilidade muda a cada resposta</summary>

Quando você acerta sem ajuda, com dificuldade $D$ de 1 a 10:

```math
S' = S\left(1 + e^{w_8} (11-D) S^{-w_9}\left(e^{w_{10}(1-R)}-1\right)\right)
```

Quanto mais perto de esquecer você estava (menor $R$), mais a lembrança fortalece a memória. Quando você erra:

```math
S' = w_{11} D^{-w_{12}}\left((S+1)^{w_{13}}-1\right)e^{w_{14}(1-R)}
```

Com os valores do exemplo, a primeira fórmula leva $S$ de 2,31 para 13,83. A segunda leva de 13,83 para 1,73.

A primeira volta cai no dia 3, com 88%, e não no dia 2. A biblioteca separa as notas "errei", "difícil" e "acertei" por pelo menos um dia cada.

Decisões do app em [scheduler.ts](src/domain/scheduler.ts):

- Só a primeira resposta de cada dia move a curva. Repetir dez vezes seguidas não conta como dez lembranças.
- Acerto com pista ou hesitação vale "difícil". Ninguém escolhe a própria nota.
- O cartão é recalculado a partir de todo o histórico. Uma correção que chega atrasada dá o mesmo resultado que daria na hora.

</details>

Os 21 parâmetros são os padrão da biblioteca. O app não os ajusta a cada pessoa.

A ideia de revisão personalizada tem apoio fora daqui. Num curso escolar de língua estrangeira de um semestre, ela rendeu 16,5% mais retenção que o estudo concentrado e 10% mais que um espaçamento igual para todos, com o mesmo tempo [[1]](#referências). Aquele sistema usava outro modelo. O resultado não é uma medida do Read90.

## Acertar não basta para provar que sabe

Dá para acertar uma pergunta sobre o passado sem saber o passado. Por isso cada pergunta declara o que ela mede, e só conta para uma habilidade se depender dela.

```mermaid
flowchart TD
  A["Resposta"] --> B{"A pergunta depende<br/>desta habilidade?"}
  B -- "não" --> C["Vale como treino.<br/>Não conta para a habilidade"]
  B -- "sim" --> D{"Certa, de primeira<br/>e sem ajuda?"}
  D -- "não" --> E["Em prática<br/>ou em revisão"]
  D -- "sim" --> F{"2 acertos em situações diferentes,<br/>com 24 h ou mais entre eles?"}
  F -- "ainda não" --> E
  F -- "sim" --> G["Independente"]
  G --> H{"Mais 1 acerto em situação nova,<br/>7 dias ou mais depois?"}
  H -- "sim" --> I["Retida"]
  H -- "erro ou ajuda" --> E
```

- **Marcar opção não fecha a conta.** Dois acertos escolhendo alternativas não tornam ninguém independente. O acerto que vale "retida" também precisa ser sem opções.
- **Ler não prova escrever.** As duas são contadas em separado.
- **Colar tira a independência.** Texto colado não conta como feito sem ajuda.
- **Nada é para sempre.** Um erro devolve a habilidade à revisão.

O validador classificou 4.547 pontos de medição. Só 2.080 são específicos, os que podem provar ou derrubar uma habilidade. Regras em [evidence.ts](src/domain/evidence.ts) e [mastery.ts](src/domain/mastery.ts).

## Como o próximo exercício é escolhido

Um treino comum tem 70 minutos de estudo, ou 95 na versão intensa, com teto de 110 por treino. Provas têm tempo próprio. A cada passo, o app desce por uma ordem fixa e para no primeiro exercício que couber. Em resumo:

```mermaid
flowchart TD
  P{"Dia de prova?"} -- "sim" --> Q["Prova, em ordem fixa"]
  P -- "não" --> W["Palavras, até 18 min"]
  W --> O["Terminar o que ficou aberto"]
  O --> T{"Já usou 75% do tempo?"}
  T -- "sim" --> S["O que falta do dia,<br/>escrita primeiro"]
  T -- "não" --> R["Revisões vencidas:<br/>a mais perto de ser esquecida vem antes"]
  R --> E["Exemplo e primeiro uso<br/>da habilidade do dia"]
  E --> L["Medição da semana<br/>e escada de frases"]
  L --> M["Texto e mensagem do dia,<br/>releituras, erro seu que volta"]
  M --> C["Ciclo: consertar, praticar,<br/>situação nova, conteúdo novo"]
```

Cada escolha fica gravada com o motivo e com o que foi descartado. O sorteio é reproduzível, então dá para refazer um treino e conferir por que ele saiu daquele jeito. Código em [pick.ts](src/main/session/pick.ts), [select.ts](src/domain/select.ts) e [budget.ts](src/domain/budget.ts).

<details>
<summary>O experimento que roda dentro do app, com regra para voltar atrás</summary>

O app compara dois formatos de exercício na mesma pessoa. Na escrita, por exemplo, escrever a partir da ideia em português contra remontar uma frase escondida com uma mudança. O sorteio é gravado antes de mostrar o exercício, e a prova vem de 7 a 14 dias depois, em outra situação.

Isso ocupa no máximo **15% do tempo**, somando leitura e escrita. O formato novo só ganha preferência se passar em tudo:

- pelo menos 20 pares completos, em 2 semanas ou mais, com 80% das provas respondidas;
- pelo menos 8 pares em que os dois formatos deram resultados diferentes;
- vantagem de 10 pontos ou mais, que continua positiva mesmo contando cada par perdido como derrota;
- acertos por hora iguais ou melhores.

Mesmo ganhando, ele fica com 80% da cota, e o formato original segue em 20% para comparação. Se ficar 20 pontos atrás nos últimos 10 pares, perde a preferência por 7 treinos. Se essa camada falhar, o treino padrão continua. Código em [adaptive.ts](src/domain/adaptive.ts).

Um segundo modelo, o rastreamento bayesiano de conhecimento [[2]](#referências), estima a chance de você já dominar algo. Aqui ele só desempata.

</details>

## A IA corrige, mas não dá a nota

Questão fechada é corrigida no Mac. Texto livre vai para o Claude, se você autorizar. O modelo é tratado como uma peça que pode errar:

1. **Vê pouco.** Recebe a questão, os critérios e a resposta. Não recebe seu histórico nem se você teve ajuda.
2. **Responde em formato fixo.** O app confere o formato e a coerência. O trecho citado como erro precisa existir no seu texto. Resposta contraditória pede uma segunda análise.
3. **A regra local decide.** A nota é uma soma com pesos: tarefa 35, clareza 25, gramática 20, vocabulário 10, tom 10. Passa com 75 ou mais, desde que tarefa e clareza estejam boas e nada obrigatório falte.
4. **Falha não vira zero.** Sem internet, sem conta ou com resposta duvidosa, o texto fica pendente e o treino continua.

Antes de confiar nele, o corretor foi testado com 104 respostas inventadas, sem saber quais eram as certas:

| Respostas | Total | Aceitas | O ideal |
|---|---|---|---|
| Erradas | 52 | **0** | 0 |
| Certas | 52 | **50** | 52 |

São números bons para uma amostra pequena, e têm três ressalvas. O gabarito não passou por um revisor independente. Zero em 52 não quer dizer zero para sempre. E as mensagens livres, o caso mais difícil, foram só 24. Os dados estão na [auditoria](docs/AUDITORIA-2.11.md#calibração-com-o-claude-real) e o código em [grading.ts](src/domain/grading.ts) e [src/ai](src/ai).

<details>
<summary>Como as provas ficam fora do treino</summary>

Se uma frase da prova aparece no treino, a prova mede memória, não inglês. Por isso:

- o seletor de treino recusa qualquer item de prova;
- todo o acervo é comparado com os trechos reservados, e exercício criado por IA passa pelo mesmo filtro. Ele barra 7 palavras seguidas iguais, frase curta idêntica ou 70% de semelhança por pares de palavras;
- a tela nunca recebe o gabarito, e a prova não mostra resultado antes do fim;
- os dados das provas não entram no que é enviado ao professor por IA.

Código em [near.ts](src/content/near.ts) e [validate-content.ts](scripts/validate-content.ts).

</details>

## O método é testado antes de chegar a alguém

Mudança de método não sai por parecer boa. Oito perfis de aluno simulado fazem os 90 dias no motor real do app, duas vezes cada, na versão nova e na anterior. **Se a nova piorar, não sai.**

A diferença só conta se passar da margem de erro e de meio ponto. A 2.11 contra a 2.9:

| Média de 16 jornadas simuladas | 2.9 | 2.11 | Diferença |
|---|---|---|---|
| Frases que passam sem ajuda, dia 30 | 15,7 | 17,8 | **+2,1 ± 1,0** |
| Frases que passam, dia 90 | 25,8 | 26,9 | +1,1 ± 1,4 |
| Palavras entendidas ao ler (%), dia 90 | 89,5 | 89,2 | −0,3 ± 0,2 |

Leitura do quadro: a escrita subiu no dia 30. No dia 90, a diferença cabe na margem e não dá para afirmar ganho. A leitura caiu menos de meio ponto e conta como empate.

A 2.14 contra a 2.12, com quatro jornadas por perfil em vez de duas, empatou: −0,2 ± 0,5 nas frases do dia 30 e +0,3 ± 0,5 no dia 90. As explicações animadas dela não pioram o resultado simulado, e ainda não há prova de que melhorem o de uma pessoa.

Duas versões foram barradas por essa regra. A 2.10 trazia uma aula sobre o próprio erro e derrubou a escrita simulada. A 2.13 dava o começo da frase em inglês já na primeira pista e perdeu 0,6 ± 0,4 nas frases do dia 30. Outras ideias descartadas estão no [laboratório](docs/laboratorio/LABORATORIO.md).

<details>
<summary>De onde vem o aluno simulado</summary>

Os erros de escrita foram ajustados com dados públicos do Duolingo, o SLAM 2018 [[3]](#referências): 2.593 falantes de espanhol aprendendo inglês e 824 mil exercícios. O ajuste usou 1.796 pessoas. As outras 797 ficaram fora e foram usadas uma vez, no fim. Nelas, a medida de acerto da previsão foi de 0,617 para 0,773, onde 0,5 é chute e 1 é perfeito.

A compreensão de texto segue a relação medida em 661 leitores: 50,5% de compreensão com 90% das palavras conhecidas, e 75,3% com todas [[4]](#referências).

Os dados do Duolingo têm licença CC BY-NC 4.0 e servem só ao laboratório. O app não os inclui.

O aluno simulado não se cansa do app, não desiste e escreve sempre a frase-modelo. Ele compara versões. Não prevê a nota de ninguém. Detalhes em [ALUNO.md](docs/laboratorio/ALUNO.md).

</details>

O programa também é testado quando dá errado: [encerrado à força no meio do treino](tests/e2e/app.test.ts), [disco cheio durante uma migração, banco corrompido ou vazio](tests/main/data-recovery.test.ts) e [queda durante uma chamada à IA](tests/ai/queue.test.ts).

## Tudo roda no Mac

```mermaid
flowchart LR
  subgraph MAC["No seu Mac"]
    UI["Tela<br/>React"] <--> PRE["Ponte<br/>interface restrita"]
    PRE <--> MAIN["Processo principal<br/>treino, dados, backup"]
    MAIN --> DOM["Regras<br/>funções puras"]
    MAIN --> CON["Conteúdo<br/>e provas"]
    MAIN <--> DB[("SQLite<br/>e cópias")]
    MAIN <--> CC["Claude Code<br/>processo separado"]
  end
  CC <-. "só se você autorizar" .-> AN["Claude"]
  MAIN -. "só se você ligar" .-> NEWS["Sites de notícias"]
```

Sem telemetria e sem servidor do projeto. As regras de aprendizagem não dependem da tela, do banco nem da IA. Por isso dá para simular 90 dias sem abrir o app.

| Pasta | O que tem |
|---|---|
| [src/domain](src/domain) | Memória, evidência, escolha, tempo e nota |
| [src/content](src/content) | Currículo, textos, vocabulário, escadas e provas |
| [src/main](src/main) | Sessão, banco, backup e experimento |
| [src/ai](src/ai) | Chamada ao Claude, validação e fila |
| [src/renderer](src/renderer) | Telas |
| [tests](tests) | Testes de regra, de sessão e com o app aberto |

Mais em [ARQUITETURA.md](docs/ARQUITETURA.md). O porquê de cada decisão está em [DECISOES.md](docs/DECISOES.md).

## O que ainda não foi provado

- **Não foi medido com alunos de verdade.** Os testes mostram que o programa segue as regras. Não mostram que a pessoa aprende.
- **O conteúdo foi escrito e conferido por IA.** Nenhuma pessoa fluente o revisou, como registra a [auditoria de conteúdo](docs/auditoria-conteudo.md).
- **O corretor precisa de um gabarito independente** e de mais mensagens livres.
- **A memória não é ajustada a você.** Os parâmetros são médios.
- **O app não ensina a falar nem a ouvir.** Não dá certificado e não promete nível.

## As telas

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/hoje.png" alt="Tela Hoje, com as partes do treino do dia e um botão para começar"><br><b>Um botão.</b> O treino do dia já está montado.</td>
    <td width="50%"><img src="docs/imagens/conserto.png" alt="Frase She my friend, com um espaço aberto onde falta o verbo"><br><b>Errou? Conserta só o pedaço errado.</b> O resto já é seu.</td>
  </tr>
  <tr>
    <td><img src="docs/imagens/leitura.png" alt="Texto curto em inglês com uma pergunta em português"><br><b>Histórias com graça.</b> O Tank é enorme e tem medo de chapéu.</td>
    <td><img src="docs/imagens/jogo.png" alt="Jogo em pixel art em que um robô cumpre ordens escritas em inglês"><br><b>Joguinho no meio do treino.</b> Você escreve a ordem em inglês e o robô cumpre.</td>
  </tr>
</table>

## Instalar

Você precisa de:

- Mac com chip Apple (M1 ou mais novo) e macOS 13 ou mais novo.
- Opcional: uma assinatura do Claude e o [Claude Code](https://code.claude.com/docs/en/setup). É o que corrige os textos livres. Sem isso, os treinos e as questões de marcar funcionam, e os textos livres esperam correção, sem nota.

1. [Baixe o Read90 2.14.0](https://github.com/wilsonferreira23/read90/releases/download/v2.14.0/Read90-2.14.0-arm64.dmg) (128 MB).
2. Abra o arquivo e arraste o Read90 para Aplicativos.
3. Abra o Read90. O macOS vai avisar que não conseguiu verificar o app. Feche o aviso.
4. Vá em Ajustes do Sistema › Privacidade e Segurança, desça até o aviso sobre o Read90 e clique em **Abrir Mesmo Assim**. Isso só acontece na primeira vez.
5. Aperte **Começar diagnóstico**.

**O aviso aparece porque o app não é assinado nem verificado pela Apple.** Baixe só por este link. As versões novas não chegam sozinhas: para atualizar, baixe o instalador novo e substitua o app. Seu progresso fica guardado.

Para ligar a correção, entre no Claude Code com a sua conta e autorize em Preferências. O [manual](docs/MANUAL.md#configurar-o-claude) mostra como. O app não pede senha nem chave de API.

<details>
<summary>Montar a partir do código</summary>

Precisa do [Node.js 24](https://nodejs.org) ou mais novo. O `.dmg` aparece na pasta `release`.

```sh
git clone https://github.com/wilsonferreira23/read90.git
cd read90
npm ci
npm run package:mac
```

</details>

## Perguntas rápidas

**Quanto tempo por dia?**
De 1h15 a 2h, já com as pausas. Só tem meia hora? Faça meia hora e continue depois.

**Sumi uns dias. E agora?**
O app continua do treino em que você parou.

**Meus textos ficam onde?**
No seu Mac, sem criptografia. Se você autorizar o Claude, o que precisa de correção ou explicação é enviado a ele. O professor é uma opção separada e envia também um resumo do seu histórico.

## Referências

1. Lindsey, Shroyer, Pashler e Mozer (2014). [Improving students' long-term knowledge retention through personalized review](https://doi.org/10.1177/0956797613504302). *Psychological Science*.
2. Corbett e Anderson (1995). [Knowledge tracing: Modeling the acquisition of procedural knowledge](https://doi.org/10.1007/BF01099821). *User Modeling and User-Adapted Interaction*.
3. Settles e colaboradores (2018). [Second Language Acquisition Modeling](https://doi.org/10.18653/v1/W18-0506). Dados na [página do desafio](https://sharedtask.duolingo.com/2018.html).
4. Schmitt, Jiang e Grabe (2011). [The Percentage of Words Known in a Text and Reading Comprehension](https://doi.org/10.1111/j.1540-4781.2011.01146.x). *The Modern Language Journal*.

## Licença

O código está aberto para leitura, mas é de uso pessoal (UNLICENSED). Bibliotecas, lista de palavras e gravações têm licenças próprias, em [LICENCAS.md](docs/LICENCAS.md).
