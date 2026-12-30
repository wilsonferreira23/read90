# Laboratório · alunos simulados

Serve para comparar duas versões do app com as mesmas pessoas e sementes. Não prevê o resultado de uma pessoa.

**Este laboratório não diz se alguém chega a B1 ou B2.** A prova por nível foi feita para isso e não serve: um controle que recebeu todas as palavras e regras do curso também não alcançou A2 em escrita, e o mesmo caderno rendeu 14 e 9 pontos em leitura B1. O limite é do agente que responde. Ela fica só para comparar leitura entre versões, com três respostas por pessoa. Detalhes em "Prova por nível".

## O que o simulador não mede
- Motivação, cansaço de verdade e vontade de voltar no dia seguinte. As faltas são sorteadas.
- Clareza de uma explicação, qualidade de um texto ou graça de um tema. O aluno acerta ou erra por um modelo de memória: trocar só a redação não muda nada aqui.
- A correção do Claude. O corretor é falso e responde sempre certo.
- Organizar um texto. O modelo sabe se a pessoa lembra a palavra e a regra, não se ela junta as ideias. A prova de escrita, feita por um agente, dá só um sinal fraco disso.
- Velocidade real de aprendizado. Os perfis, a curva de compreensão e os tempos são suposições.

Nenhuma conclusão sobre esses pontos sai deste laboratório.

## Simulador congelado
Congelado em 28/12/2026 às 04:04, antes de qualquer comparação. É o segundo congelamento: o primeiro caiu quando se viu que a leitura não custava pelo tamanho (abaixo), e as duas jornadas da base que tinham começado foram apagadas sem ser lidas. Não muda durante as comparações.

```
b625d1e104c2d19f62d3f7c4672739fbe00197994900a8976953e8da0a93c975  simular.ts
72f4b0b30bdcd8aec08bfa4571c6f53c5dcd2e40132133b81c8692b0b621d73d  cerebro.ts
6768ed4e7dfb8f7ecfa7356072aa1294959d547ee2ec67123ea524919320d560  lingua.ts
671e1720d069c4a65b9d44f2e5014f47a9ee937f101d2ad05424acffc9b719c9  ngsl.ts
7e10b50453652da348772f6dd4a97b58513cc2fffd1d7235172f5d0cb8191483  pessoas.ts
02f7c8ac541ef545e82f9270b2ad1d2a6df1bc9240ed71a9571d8d6c25ef7bf6  prova.ts
bd4583f5aa3dc07e5a280d2195be7f1432e625cb2fc1bb9ab11278c96b0813bb  medir.ts
c9d5f1f2d322dad4667d54b7b03d95584c22218c6a4345086df35a6209bbe761  provas.json
```

Três ajustes entraram antes do congelamento e valem para a base e para as mudanças:
- **Tempo de escrita.** Texto livre custa 6 s por palavra pedida, com mínimo de 55 s, vezes o ritmo da pessoa. Antes, 6 ou 80 palavras custavam os mesmos 55 s.
- **Tempo de leitura.** Veja a seção seguinte.
- **Crédito do texto com erro.** A palavra que a pessoa lembrou e escreveu conta como treino mesmo se o texto teve erro. É uma suposição que favorece mudanças com mais escrita livre. `SEM_CREDITO=1` a desliga. A decisão final repete a comparação assim em `medio` e `memoria-fraca-dedicado`, e o relatório diz se o ganho depende dela.

As jornadas feitas antes disso (pasta `cerebro/dez`) não entram na comparação.

### Terceiro congelamento, para medir a 2.3
28/12/2026 às 04:58. A base e a correção pequena continuam no segundo; as versões 2.3 usam este.

```
d31cd868507e66093e868d77ab08deab9f4d0317bbeb893d16e07fec54fbd17b  simular.ts
267ba0c2787219f11f89bcdc25c49147d101ee07bb49f75756081faf8d953262  cerebro.ts
6768ed4e7dfb8f7ecfa7356072aa1294959d547ee2ec67123ea524919320d560  lingua.ts
671e1720d069c4a65b9d44f2e5014f47a9ee937f101d2ad05424acffc9b719c9  ngsl.ts
7e10b50453652da348772f6dd4a97b58513cc2fffd1d7235172f5d0cb8191483  pessoas.ts
482edc0078ce65551042a3121ec85e4c55ec8913154835b8d394ec76a0e50af1  prova.ts
62358470dd9a384e2539d77637c30e1b107ab7b844fe836938a119f0bcf6801f  nivel.ts
d7272c56b04b43197062de19fcad2af9f165f0a441afc9af3d70dba1adaf42d7  medir.ts
a1a193faae1cde5945d0df1c40bdb60cec338c0ddbbfed67ff293579aed61459  transparentes.json
```

- **Blocos prontos e falsos cognatos** ficam fora da lista de palavras, que é a mesma em todas as versões. Um bloco é uma lembrança só, contada à parte. Acertar um bloco também reforça a escrita das palavras dele, com peso 0,6 (suposição).
- **Palavras parecidas com o português** vêm de uma lista única, tirada da base (`transparentes.json`). Sem isso, a 2.3 ganharia 215 palavras "conhecidas" no dia 0 só por explicar mais palavras no glossário.
- **Sentidos que faltavam:** às 05:03, `prova.ts` e `nivel.ts` ganharam o sentido em português de três palavras (swell, vegetable, fabric), aqui e na base. Sem isso o caderno mostraria inglês. Não muda jornada nenhuma. Na base, os sha256 passam a `55a9f197…` e `9757b8b8…`.
- **Conferência:** no conteúdo antigo, 30 dias de `medio` com a semente 7 e os 90 dias com a semente 0 deram resultado idêntico ao do segundo congelamento. Por isso a base não foi repetida. A base repetida com a mesma semente também dá sempre o mesmo resultado.
- A primeira tentativa deu diferente, porque faltavam 27 formas na lista ("controls", "presented"). A lista foi refeita antes de qualquer jornada da 2.3.

### O tempo e o ganho da leitura dependem do tamanho do texto?
- **Ganho de palavras: sim, sempre dependeu.** Cada palavra diferente do texto tem uma chance por dia de ser fixada, e a conhecida fica um pouco mais forte. Texto curto ensina menos.
- **Tempo: não dependia, e era erro.** A leitura extra custava 8 min e 20 s com qualquer texto. No treino, um texto custava 80 s com 20 ou 300 palavras, e a leitura cronometrada, 30 s. Uma versão com textos longos ganharia leitura quase de graça.
- **Agora:** 50 palavras por minuto vezes o ritmo da pessoa (suposição). Cada pergunta soma 35 s, e nas perguntas seguintes a pessoa volta a um terço do texto. Consulta soma 5 s. Se o tempo da leitura extra acaba, a pessoa lê só até ali.
- **Mais de um texto por dia:** se a versão oferecer, cada texto é uma nova decisão de ler. Reler no mesmo dia não rende palavra nova no modelo, então o simulador não mede o valor da releitura.

### Troca da versão medida, em 28/12/2026

A primeira 2.3 congelada (`src` fdfd1ce5…ced6c2, pasta `lab/m3`) saiu da decisão antes de completar as dez pessoas. O motivo foi dia partido: nas duas primeiras jornadas, três treinos passaram para a data seguinte porque o app abriu uma reescrita que não cabia no tempo. Ao corrigir, o dono 1 achou outra falha: quem errava ou deixava em branco contava como rápido no ritmo de escrita, o que muda a escolha de atividades de todos.

A troca não foi pelos números de aprendizado. Eles já tinham sido vistos em mais-velho e memoria-fraca-dedicado, na semente 0, quando a decisão foi tomada. As jornadas de `m3`, `m3-sc` e `m3k` ficam guardadas como parcial e não entram na regra de adoção. A versão corrigida (`candidata-2.3`, `src` 9ddad63e…83d46b, pasta `lab/c3`) roda do início, com dez pessoas e sementes 0 e 1. Medidas, margens e regra continuam as mesmas.

## Medidas, fixadas antes dos resultados
Ao fixá-las, só os resultados antigos de `medio` e `dedicado` eram conhecidos. Conferir o script mostrou também as médias de quatro jornadas antigas, antes do congelamento; nenhuma medida mudou por isso. O cálculo está em `scripts/cerebro/medir.ts`.
- Palavras reconhecidas e escritas de memória nos dias 30, 60, 90 e um mês depois.
- Texto comum reconhecido no dia 90 e um mês depois.
- Escrita livre por mês: tarefas, minutos e palavras do modelo de resposta. Livre é compor ou transferir, em inglês, sem opções. O tamanho é o pedido, não o que a pessoa escreveu.
- Tamanho médio dos textos lidos no treino, por mês.
- Fáceis demais no terceiro mês: itens de uma habilidade já acertada nas três últimas primeiras tentativas.
- Acerto após 7 e 30 dias, em habilidades (sondas do app) e em palavras (intervalo real entre revisões).
- Pontos de escrita e acertos de leitura na prova.
- Minutos por dia de leitura, de escrita, de leitura extra e no total. Entraram depois do congelamento, a pedido do dono 1 e antes de qualquer resultado; só o `medir.ts` mudou, não o simulador.
- Ganho por hora de treino, até o treino 90: palavras reconhecidas a mais do que no dia 0 e palavras escritas, divididas pelas horas do programa. Entrou depois de ver a base e a mudança 1, a pedido do coordenador. Separa método de tempo a mais.
- Habilidades de escrita lembradas no dia 90 e um mês depois, no total e nas 19, e quantas foram pedidas em escrita nos treinos. Entraram em 28/12/2026, antes da 2.3.
  - Das 19, 15 nunca foram pedidas em escrita a nenhum dos quatro alunos. A falha principal ali é o plano não chegar nelas, não a memória: das que treinaram em escrita, eles lembram de 84% a 90%.

"Dia 90" nas medidas é o fim do treino 90, não o nonagésimo dia do calendário. Quem parte dias chega lá mais tarde.

## Provas
- `A` e `B` acompanham as mudanças. `C` e `D` ficam guardadas para a conferência final.
- `C` e `D` já foram usadas uma vez, na versão antiga, com os alunos rápido e lento. Não são inéditas, mas nenhum conteúdo foi escolhido por elas.
- Ninguém ajusta conteúdo às provas.

## Prova por nível (alvo B1 a B2)
Definida em 28/12/2026, antes de qualquer aluno respondê-la. É igual para o antes e o depois e fica fora do repositório: quem escreve conteúdo não pode lê-la. sha256 `7d2953e8dd928e94959c33798a79f9ea0a01c52409fbf7165e323a039c3c2d9e`.
- **Autoria:** um agente que não viu nada do app. Seis textos (A2, B1 e B2), 24 perguntas abertas de 2 pontos e seis tarefas de escrita.
- **Leitura:** a pessoa dá conta do nível com 11 dos 16 pontos dele.
- **Escrita:** dá conta com as duas tarefas do nível em "atinge", pela rubrica.
- **Nível final:** o mais alto em que ela dá conta, com todos os anteriores também cumpridos. Leitura e escrita saem separadas.
- **Avaliador:** recebe folhas sem o nome da pessoa e sem a versão.
- **Palpite:** as perguntas foram respondidas também sem os textos. Esse resultado aparece ao lado.

Limites:
- Os descritores do CEFR foram parafraseados de memória, porque o site do Conselho da Europa recusou o acesso. A dificuldade de cada nível é julgamento do autor, sem piloto com pessoas. O corte de 11 em 16 é escolha nossa.
- Quem responde é um agente com as palavras e regras que o modelo de memória guardou. Ele já sabe organizar um texto e deduzir em português, o que a pessoa precisa aprender. A leitura tende a sair otimista.
- Na escrita, ele não tem intuição de inglês, só listas. Isso pode puxar a nota para baixo.
- O resultado serve para comparar versões. Não é certificado e não diz que o proprietário chegará ao nível.

### Resultado na base, semente 0, dia 90 (28/12/2026)
Uma resposta por pessoa, agente Haiku de esforço baixo, avaliador cego. Leitura em pontos de 16; escrita em tarefas que atingem, de 2.

| Pessoa | A2 leitura / escrita | B1 leitura / escrita | B2 leitura / escrita |
|---|---|---|---|
| medio | 10 / 0 | 10 / 0 | 4 / 0 |
| memoria-fraca-dedicado | 10 / 1 | 7 / 0 | 7 / 0 |
| mais-velho | 10 / 0 | 15 / 0 | 12 / 0 |
| apressado | 14 / 0 | 7 / 0 | 8 / 0 |
| controle que sabe tudo, 1 | 14 / 1 | 14 / 2 | 12 / 0 |
| controle que sabe tudo, 2 | 15 / 1 | 9 / 0 | 12 / 0 |
| palpite, sem os textos | 3 | 1 | 2 |

**Assim, a prova não serve para dizer o nível de ninguém.**
- O controle recebeu todas as palavras e regras do curso e nem assim passou do A2 em escrita. O limite é de quem responde, não do curso.
- Com o mesmo caderno, os dois controles fizeram 14 e 9 pontos em leitura B1. Uma resposta só varia demais.
- `mais-velho` conhece menos palavras que os outros e fez mais pontos em B1 e B2. É outro sinal de sorte.
- Um dos quatro (`apressado`) conferiu as palavras com um script, contra a instrução.

Provas A e B, mesmas pessoas: leitura 21, 22, 22 e 22 de 24. Está perto do máximo: mostra piora, quase não mostra melhora. Na escrita, os textos passam 7 a 9 dos 9 pontos pedidos, mas só 10 de 59 frases estão corretas.

### Controle que sabe tudo nas provas A e B
Três respostas do controle (duas na A, uma na B) e as dos quatro alunos, misturadas e corrigidas pelo mesmo avaliador, sem saber quem era quem. Esta correção, mais rígida, substitui a contagem de 10 em 59.

| | Leitura de 24 | Frases corretas |
|---|---|---|
| quatro alunos da base | 21, 22, 22, 22 | 2 de 46 |
| controle | 22, 21, 21 | 2 de 33 |

- **Frases corretas não serve como medida.** O controle erra quase tudo também. Na escrita ficam só palavras escritas de memória e regras lembradas.
- **A leitura das provas A e B também não serve.** Quem sabe tudo faz a mesma nota dos alunos. O item 3 da regra de adoção só pegaria uma queda grande.
- Nenhuma categoria de erro comum dos alunos ficou ausente no controle. Cinco são mais frequentes neles, por frase: preposição, passado ausente, verbo be, complemento do verbo e pergunta. É indício fraco: sete provas, um avaliador.

## Regra para adotar uma mudança
Uma por vez, dez pessoas, sementes 0 e 1. Entra só se cumprir tudo:
1. A medida que a mudança quer melhorar sobe na média, nas duas sementes.
2. Entre os três mais fracos (memória fraca, mais velho, apressado), palavras reconhecidas, palavras escritas e texto comum, no dia 90 e um mês depois, não caem além da margem de sorte. A margem é a diferença entre as sementes 0 e 1 na base.
   `apressado` responde rápido, faz mais itens e termina a base com mais palavras que o `medio`. Continua na regra porque ela já estava fixada, mas os fracos de fato são os outros dois.
   **Margem com uma semente só: cerca de 35 palavras.** Veio de desligar o crédito na base: isso não deveria ajudar ninguém, e mesmo assim as contagens do dia 90 subiram de 11 a 35 palavras, porque qualquer mudança desloca os sorteios seguintes. Duas pessoas, então é um mínimo. Diferença menor que isso não conta como ganho nem como piora.
3. Habilidades de escrita lembradas no dia 90 e um mês depois não caem na média das dez pessoas, no total e nas 19 que nenhum dos quatro primeiros alunos da base lembrou. Para os três mais fracos vale a mesma margem do item 2, a diferença entre as sementes 0 e 1 na base. Com uma semente só, até 10 habilidades são sorte: foi o que mudou ao desligar o crédito na base.

**Margem medida, 28/12/2026 às 06:30, antes de qualquer número da 2.3.** Base completa, dez pessoas, sementes 0 e 1. O texto da regra não dizia de quem era a diferença; fica fixado: por pessoa vale a maior diferença entre as dez. A margem provisória de 35 palavras sai.

| Medida | Média s0 / s1 | Maior diferença numa pessoa |
|---|---|---|
| palavras reconhecidas d90 | 1.122,8 / 1.124,2 | 62 |
| palavras reconhecidas um mês depois | 1.059,9 / 1.065,2 | 36 |
| palavras escritas d90 | 516,0 / 508,9 | 30 |
| palavras escritas um mês depois | 479,5 / 473,7 | 28 |
| texto comum d90, % | 79,8 / 79,8 | 0,4 |
| texto comum um mês depois, % | 76,4 / 76,5 | 1,3 |
| habilidades de escrita d90 | 67,2 / 64,4 | 12 |
| habilidades de escrita um mês depois | 54,4 / 55,0 | 11 |
| das 19, d90 | 0,9 / 2,3 | 4 |
| das 19, um mês depois | 1,4 / 1,5 | 2 |

**Cognatos, fixado em 28/12/2026 às 06:35, antes de qualquer número da 2.3.** A 2.3 treina 581 palavras parecidas com o português. O modelo acha que 507 delas ninguém percebe sozinho, porque a base não tinha o sentido delas. Um brasileiro já entende boa parte ("importance", "sector", "global") sem treino, então contá-las daria à 2.3 um ganho falso.
- A decisão usa palavras reconhecidas **sem essas 507** (`cognatos-novos.json`), nas duas versões, no total e por hora. A contagem com elas aparece ao lado, só para descrever. Base, d90: 1.103 e 1.108; maior diferença numa pessoa, 58. Um mês depois: 1.041 e 1.051; maior, 35.
- Texto comum continua com elas, porque não dá para separar bem. Elas pesam até 2,3 pontos: ganho menor que isso não prova nada.
- O simulador não sabe quantas dessas 507 a pessoa já entende. Então ele não mede se treinar cognato vale o tempo; mede só o que esse treino tira do resto.

**Mudança na regra, em 28/12/2026, antes de qualquer número da 2.3.** O item 3 antigo dizia que as provas A e B não podiam cair mais de 1 ponto. Saiu porque o controle que sabe tudo tira a mesma nota dos alunos: a prova não separa ninguém.

**Nada mais muda.** As medidas, a lista das 19 e esta regra estão fixadas. Depois de ver a 2.3, nenhuma entra, sai ou muda de cálculo.

## Resultado da candidata 2.3, 28/12/2026
`candidata-2.3` (`src` 9ddad63e…83d46b) contra a base, dez pessoas, sementes 0 e 1. **Cumpre os três itens da regra.** Nenhuma pessoa, em nenhuma semente, caiu em palavras reconhecidas, palavras escritas, texto comum ou habilidades de escrita, no dia 90 e um mês depois.

| Média das dez | Semente 0 | Semente 1 |
|---|---|---|
| horas de treino até o treino 90 | 114,7 → 136,9 | 114,3 → 137,0 |
| palavras reconhecidas d90, sem os cognatos novos | 1.103 → 1.231 | 1.108 → 1.230 |
| o mesmo, um mês depois | 1.041 → 1.167 | 1.051 → 1.162 |
| palavras escritas d90 | 516 → 595 | 509 → 601 |
| o mesmo, um mês depois | 480 → 554 | 474 → 567 |
| habilidades de escrita d90 | 67,2 → 95,2 | 64,4 → 97,2 |
| o mesmo, um mês depois | 54,4 → 82,4 | 55,0 → 81,7 |
| das 19, d90 | 0,9 → 15,2 | 2,3 → 15,6 |
| texto comum d90, % | 79,8 → 80,7 | 79,8 → 80,7 |
| reconhecidas novas por hora, sem os cognatos novos | 6,9 → 6,8 | 7,0 → 6,8 |
| palavras escritas por hora | 4,5 → 4,4 | 4,5 → 4,4 |

- **Total e por hora:** em palavras, o ganho total acompanha as 22 horas a mais. Por hora fica igual ou um pouco menor. Em habilidades de escrita o ganho passa do tempo a mais, mas a candidata também pede em escrita 112 das 113 habilidades, contra 75 na base. O efeito do tempo e o do método não foram separados.
- **Texto comum:** sobe 0,9 ponto, menos que os 2,3 que os cognatos podem pesar. Não prova melhora na leitura.
- **Dias partidos:** nenhum nas 20 jornadas; nenhum treino acima de 110 min. Maior: 109,0.
- **Piorou:** revisões vencidas no mês 3, de 73 para 138 e de 73 para 137; consolidadas, de 396 para 379 e de 391 para 376; acerto real de palavra revista depois de 30 dias, de 97,5 para 93,2% e de 96,4 para 95,1%.
- **Vencidas e lembrança:** no fim do treino 90 o modelo ainda lembra 75 de 173 e 77 de 171 vencidas (44% e 45%), contra 44 de 99 e 46 de 105 na base (44% e 44%). A fila cresceu, mas a parte lembrada não caiu. Só descritivo (`vencidas.ts`).
- **Crédito do texto com erro e cognatos:** medidos só em mais-velho e memoria-fraca-dedicado, semente 0. As diferenças cabem na margem.

### Leitura por nível, base contra candidata
Quatro pessoas, semente 0, dia 90, três respostas do Haiku por pessoa e versão, sem a parte de escrita. Um avaliador cego corrigiu as 23 respostas pergunta por pergunta. Falta uma da base em memoria-fraca-dedicado: uma proteção do modelo barrou o agente e ela não foi refeita. Pontos de 16.

| Pessoa | A2 | B1 | B2 |
|---|---|---|---|
| medio | 11,3 → 10,3 | 9,0 → 8,7 | 7,0 → 10,0 |
| memoria-fraca-dedicado | 10,0 → 13,3 | 10,5 → 10,3 | 7,5 → 10,0 |
| mais-velho | 10,3 → 12,3 | 9,7 → 9,3 | 7,3 → 10,3 |
| apressado | 13,3 → 13,3 | 9,3 → 12,0 | 12,0 → 9,3 |
| média | 11,2 → 12,3 | 9,6 → 10,1 | 8,5 → 9,9 |

O mesmo caderno varia de 2 a 3 pontos entre respostas, mais que a diferença das médias. É indício fraco de melhora, não prova, e não diz o nível de ninguém. Palavras dos textos da prova que o modelo diz conhecer, média das dez pessoas: A2 91,5 → 93,5%; B1 90,1 → 91,1%; B2 81,5 → 83,7%.

## risco-2.4 contra a candidata, 28/12/2026
**Não cumpre a regra.** `src` 9e752063…a9682, dez pessoas, sementes 0 e 1. Habilidades de escrita caem nas dez pessoas, nas duas sementes: d90 de 95,2 para 77,6 e de 97,2 para 76,0; um mês depois de 82,4 para 70,4 e de 81,7 para 70,1. As demais medidas ficam iguais. Vencidas com menos de 50% de chance no fim do treino 90: de 26 para 135 e de 26 para 137.

## alvos-2.3 contra a candidata, 28/12/2026
`alvos-2.3` (`src` 78b43129…c50ba04), dez pessoas, sementes 0 e 1. Passados 75% do treino, a escrita também atende os alvos pedidos em menos de dois treinos.

**Regra, fixada antes dos números:** entra se nenhuma medida da regra de adoção cair além da margem na média das dez, sem dia partido, sem treino acima de 110 min, e com a leitura do mês 1 caindo no máximo 1 min por dia. Senão, sai a candidata. **Cumpre todos os itens.**

| Média das dez (candidata → alvos-2.3) | Semente 0 | Semente 1 | Margem |
|---|---|---|---|
| palavras reconhecidas d90, sem os cognatos novos | 1.230,5 → 1.228,8 | 1.229,8 → 1.238,7 | 58 |
| o mesmo, um mês depois | 1.166,8 → 1.162,3 | 1.161,5 → 1.168,9 | 35 |
| palavras escritas d90 | 594,8 → 587,5 | 600,5 → 588,3 | 30 |
| o mesmo, um mês depois | 553,8 → 548,2 | 567,1 → 547,5 | 28 |
| habilidades de escrita d90 | 95,2 → 96,0 | 97,2 → 97,7 | 12 |
| o mesmo, um mês depois | 82,4 → 84,4 | 81,7 → 84,9 | 11 |
| das 19, d90 | 15,2 → 16,1 | 15,6 → 15,4 | 4 |
| das 19, um mês depois | 12,2 → 13,8 | 12,7 → 13,9 | 2 |
| texto comum d90, % | 80,7 → 80,6 | 80,7 → 80,8 | 0,4 |
| texto comum um mês depois, % | 77,4 → 77,4 | 77,4 → 77,6 | 1,3 |
| alvos com menos de dois pedidos, de 224 | 6,6 → 2,0 | 6,5 → 2,2 | |
| alvos nunca pedidos | 0,3 → 0 | 0,7 → 0 | |
| minutos de escrita livre no curso | 1.922 → 1.866 | 1.926 → 1.876 | |

- **Custo:** palavras escritas caem nas duas sementes, e um mês depois caem nas dez pessoas da semente 1. A margem foi medida por pessoa; a média de dez varia menos, então a queda pequena (1 a 3%) pode ser real. memoria-fraca-dedicado perde 42 no d90 da semente 0, acima da margem por pessoa.
- **mais-velho:** situações parecidas de 39 para 27 e de 41 para 33. Ainda tem 10 e 8 alvos com um pedido só.
- **Regularidade:** nenhum dia partido, maior treino 107,9 min, 90 treinos em todas. Leitura do mês 1 igual: 37,2 e 37,7 min por dia. Consolidadas: de 379 para 380 e de 376 para 374. Só a verificação "alvos pedidos" acusa, nas pessoas com alvo pedido uma vez.
- **Acertos da revisão:** a cópia de 10:21 da `read90-2.3`, antes desta mudança, deu jornada idêntica à da candidata (mais-velho, semente 0).
