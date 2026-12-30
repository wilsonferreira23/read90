# Produtos, projetos e dados reais · para a versão 3.0 (2026-12-30)

Marcas: **[li]** li o arquivo ou o artigo, ao menos as partes usadas. **[li parte]** li trechos ou só o resumo. **[vi só na busca]** vi apenas o resultado da busca. "Minha leitura" é opinião. Nada foi instalado, clonado ou rodado. Nenhum conjunto de dados foi baixado.

## Resposta curta

- Nenhum dos projetos abertos que abri mostra medida de aprendizado. Servem como ideia de exercício, não como prova.
- Os dados reais vêm do Duolingo (artigos). Eles ensinam mais sobre **prever erro** do que sobre **ensinar melhor**.
- Para a 3.0, o que mais vale: anotar erro palavra por palavra, montar a frase longa aos poucos e consertar só o pedaço errado.

Minutos abaixo usam a coluna "Proposta" do PLANO-APRENDIZADO (mês 2): textos 31, perguntas soltas de leitura 5, mensagens 26, perguntas soltas de escrita 11, palavras/prova/resto 21.

## As 5 ideias que mais merecem entrar, em ordem

A ordem é minha estimativa. Nenhum estudo compara as cinco.

| # | Ideia | Evidência | Minutos | Risco |
|---|---|---|---|---|
| 1 | **Toda palavra digitada vira evidência.** Guardar, por palavra e estrutura, uma média do erro recente e antigo, e o formato em que foi (montar, traduzir, livre). Usar isso para escolher as frases de revisão. Acerto montando não conta como domínio. | Dados reais: identidade do aluno e da palavra concentram a previsão do erro; montar acerta muito mais que traduzir (seção 3). Prova previsão, não ganho de aprendizado. | Zero. | A correção precisa dizer qual palavra falhou. Erro da IA contamina o perfil. Poucos dados por palavra: não ajustar pesos (lição do HLR). |
| 2 | **Frase em escada** (Earthworm): pedaço, pedaço maior, frase inteira de 12 a 20 palavras, sempre digitando a partir do português. | Sem medida no projeto. A favor: a resposta escrita típica do app tinha 5 palavras (METODO.md). | 5 min, das perguntas soltas de escrita. | Vira cópia: copiar ensina menos que lembrar (METODOS.md, rodada 2, [vi só na busca]). Os degraus anteriores saem da tela. |
| 3 | **Consertar só a palavra errada** (Earthworm): o certo fica, o errado é apagado e redigitado; a resposta aparece depois de 3 tentativas. Só em frase dirigida de matéria já vista. | Sem medida. Parecida com a "pista primeiro" do METODOS.md, que tem evidência fraca. | Zero: troca a forma de corrigir. | Tentativa e erro até acertar. Frase com várias respostas certas confunde a marcação. |
| 4 | **Ditado digitado** de 3 a 5 frases do texto que a pessoa já leu (Earthworm, TypeWords). | No Duolingo, ouvir e escrever está entre os formatos com mais erro (seção 3): pede grafia e palavra inteira. Ganho em leitura/escrita: não medido. | 3 min, da releitura com áudio (`reread`), que hoje não gera evidência. | Treina ouvido, que não é o alvo. Voz do Mac pode falhar. Não pode mover cartão de leitura. |
| 5 | **Texto do dia carregado com as palavras que estão vencendo** (SRS-Stories; textos densos gerados por IA). | Um estudo com adultos relata ganho de vocabulário com 10% de palavras-alvo contra 2% ([ACM](https://dl.acm.org/doi/10.1145/3756580.3756642), [vi só na busca]; a página deu 403). SRS-Stories não testou alunos. | 5 min de revisão de palavras viram leitura. | 10% de palavra nova derruba a cobertura (o app mira 95%). Usar só palavra já vista e em revisão, o que é diferente do estudo. |

As ideias 2 e o ditado disputam tempo com as ideias 2, 3 e 5 do METODOS.md. Testar uma por vez. Antes de construir, conferir no código o que já existe: o app já tem montar frase, blocos prontos, releitura, erro próprio e recontar.

---

## 1. Earthworm

[github.com/cuixueshe/earthworm](https://github.com/cuixueshe/earthworm) [li: README, código de digitação e correção, ditado, um trecho do material]

**Método no código**
- O curso é uma lista de cartões `{chinês, inglês, fonética}` em ordem de crescimento: `It` → `It is` → `It is good` → … → `I want to know if I am important`. A escada está no **material**, não no código.
- Dois modos: ler em chinês e digitar o inglês; ou ouvir e digitar (ditado, com opções de repetições, velocidade e intervalo). No primeiro, o áudio em inglês pode tocar junto, o que entrega a resposta.
- A tela mostra um traço por palavra, com a largura da palavra (dá para desligar). A comparação é palavra por palavra, sem diferenciar maiúscula.
- Errou: só as palavras erradas são apagadas uma a uma para redigitar. Depois de 3 erros a resposta aparece (configurável).
- Acertou: som, resposta com fonética e áudio; dá para clicar em cada palavra para ouvir.
- Repetição: fazer de novo, ou marcar como "dominado" para sumir. Não vi repetição espaçada no repositório aberto (o README cita FSRS no produto pago).

**Medição:** nenhuma.
**Serve:** ideias 2, 3 e 4.
**Não serve:** traço do tamanho da palavra (entrega a resposta); uma única resposta aceita; jogo, ranking e confete.
**Licença:** AGPL-3.0. **Usar só a ideia.** Não copiar código nem os cartões: são em chinês, vêm de PDFs de um curso e não vi licença própria para eles.

## 2. FreeLingo

[github.com/artcc/freelingo](https://github.com/artcc/freelingo) [li parte: README, especificações de plano, jogos e gramática, trechos do código de avaliação e do A1]

**O que faz**
- Plano de A1 a C2 em unidades: lista de gramática, conjuntos de vocabulário, tipos de aula, "o que você já sabe fazer" e unidade anterior. A grade do plano é montada sem IA; o conteúdo de cada aula é gerado por IA quando chega o dia.
- Pré-requisito libera a unidade seguinte; pular um dia também libera. A nota de competência é só informativa.
- **Teste de fim de nível:** 20 questões geradas por IA sobre a gramática e o vocabulário estudados. Só abre sem aula pendente.
- **Nivelamento:** o nível é o mais alto com pelo menos 2 questões e 60% de acerto.
- **Jogos:** *Error Detective* (achar o trecho errado entre 5 frases, depois escolher a correção entre 3), *Sentence Order* (ordenar de 3 a 12 pedaços) e pares de vocabulário. Os jogos usam erros recentes e não mexem no progresso.
- **Gramática:** biblioteca pessoal de tópicos, treinos de 5 questões com histórico.
- Um detalhe bom: uma segunda revisão por IA confere se há só uma correção certa e se todas as ordens aceitas foram listadas.

**Medição:** XP, sequência e notas por habilidade. Nenhuma de aprendizado.
**Serve:** a segunda revisão para achar "duas certas" no nosso acervo (problema listado no METODO.md). Zero minutos do aluno.
**Não serve:** os jogos são de escolher ou ordenar, o contrário do que o app precisa; nivelar com 2 questões é frágil; plano de 4 a 16 semanas não é um curso de 90 dias.
**Licença:** AGPL-3.0, só a ideia.

## 3. Dados reais do Duolingo

### A tarefa SLAM (2018)
[Artigo geral](https://aclanthology.org/W18-0506.pdf) [li]. Mais de 6,4 mil alunos, mais de 7 milhões de palavras, os **primeiros 30 dias**. Três formatos em que a pessoa produz a resposta: traduzir para a língua estudada, montar com banco de palavras e ouvir e escrever. Prever, palavra por palavra, se vai errar.

- Erro por palavra: cerca de 13% a 16% entre os três cursos. Os aprendizes de inglês falavam espanhol: 13% no treino.
- **Quem entrou na amostra:** só quem chegou à 10ª fileira do curso no mês, sem teste de nivelamento. Quem desistiu cedo ficou de fora.
- Nas 15 equipes, o tipo de modelo pesou mais que as variáveis criadas. Entre as variáveis, só **tempo de resposta** (claro) e **dias de curso** (marginal) mostraram efeito. Classe gramatical e sintaxe tiveram efeito levemente negativo (talvez por erro do analisador).
- Uma equipe previu melhor **ignorando o primeiro dia** de cada aluno: ali a pessoa ainda está aprendendo o app.

### Equipe NYU
[Artigo](https://aclanthology.org/W18-0526.pdf) [li] · [código](https://github.com/NYUCCL/duolingoSLAM) [li o README] · pré-publicação [psyarxiv.com/r93wc](https://psyarxiv.com/r93wc/) (não abri; li a versão publicada).

- Ao tirar grupos de variáveis: sem os dados **do exercício** (formato, sessão, aparelho, duração) a área sob a curva caiu para 0,787, muito abaixo das outras remoções. **Como se pergunta muda o que se mede.**
- A identidade do aluno e a identidade da palavra carregam a maior parte da previsão.
- Palavras vizinhas importam: o erro depende do contexto na frase.
- Frequência, idade de aquisição e semelhança com a língua materna ajudaram um pouco.
- Passado de acertos e espaçamento ajudaram menos do que esperavam. Os autores lembram que o app já escolhia o espaçamento, o que mascara o efeito.
- O erro por palavra foi resumido em quatro médias móveis, das que reagem rápido às lentas. É barato de copiar (ideia 1).

### Outras duas equipes
**Delft** ([Chen, Hauff e Houben](https://aclanthology.org/W18-0543.pdf)) [li parte]. Acerto médio por palavra, aprendizes de inglês que falam espanhol:

| Formato | Acerto |
|---|---|
| Montar com banco de palavras | 95,5% |
| Traduzir digitando | 85,4% |
| Ouvir e escrever | 82,8% |

Nos outros dois cursos a ordem entre montar e produzir é a mesma. Aula: 88,8%; prática: 84,2%. Mais tentativas anteriores ligam-se a um pouco menos de erro e mais tempo parado a um pouco mais, com correlação muito fraca (0,07). Comparar quem estudou em mais sessões com quem estudou em menos não mostrou diferença consistente. Quem gastou mais tempo aprendeu mais palavras (0,61 nos aprendizes de inglês), e isso é correlação.

**Princeton** ([Tomoschuk e Lovelett](https://aclanthology.org/W18-0527.pdf)) [li parte]. Pesaram: média e variação do erro do aluno e da palavra (cerca de um quarto da importância), país, dias de curso, tempo por palavra, número da lição, o intervalo entre as primeiras vezes que a palavra apareceu e a **troca de formato** entre um exercício e o seguinte.

### Half-Life Regression
[Settles e Meeder, 2016](https://aclanthology.org/P16-1174.pdf) [li]. Modelo que estima em quanto tempo a chance de lembrar cai à metade.
- Errou a previsão 45% ou mais menos que os métodos comparados. Mas para **ordenar** o que revisar, o Leitner (caixas simples) ficou um pouco acima.
- Palavras mais fáceis: cognatas, comuns, curtas, de flexão simples. Mais difíceis: irregulares, raras, particípios e o imperfeito.
- Um peso próprio para cada palavra gerou superajuste e reclamação. Ao tirar, a atividade diária subiu 12% num teste de duas semanas com 3,3 milhões de alunos. Isso é **retorno ao app**, não aprendizado.

### Lições para o Read90
1. Montar e escolher inflam o resultado. Domínio só com a palavra digitada sem banco.
2. O perfil da pessoa e o histórico de cada palavra valem mais que regras elaboradas.
3. Não dar peso próprio a cada item com pouco dado. Temos um aluno, não milhões.
4. Descontar o primeiro dia nas medidas.
5. Vigiar irregulares, particípios e palavras raras.

Limites: falantes de espanhol (não de português), 30 dias, frases curtas (cerca de 3 palavras por exercício), dados de 2015.
**Licença:** ideias dos artigos, livres para aplicar. Os dados ficam no [Harvard Dataverse](https://doi.org/10.7910/DVN/8SWHNO); **não confirmei a licença** (a página veio vazia). O código da NYU não declara licença: não copiar.

## 4. Write & Improve (Cambridge)

**Conjunto no Hugging Face** ([Feedback-Prompts](https://huggingface.co/datasets/ALTACambridge/Write-and-Improve-Feedback-Prompts)) [li o cartão e a lista de arquivos]. Um arquivo TSV de 40 KB, menos de mil linhas, licença **MIT**. O cartão só traz os nomes de quem preparou: não diz o que há nem o que mede. **Não abri o TSV** (baixar dados estava fora da tarefa). Quem for usar precisa abrir e conferir a origem dos textos.

**O sistema de Cambridge** ([Andersen e outros, 2013](https://aclanthology.org/W13-1704.pdf)) [li parte]
- Retorno em três camadas: nota e nível do texto inteiro; cor em cada frase mostrando as mais fracas; marcas em palavras, com explicação.
- A pessoa revisa e envia de novo quantas vezes quiser. Média de 3,2 envios por texto.
- Quando houve revisão, a última teve nota maior que a primeira em mais de 80% dos casos. É a **nota do próprio sistema**, no mesmo texto: não prova que a pessoa aprendeu.
- Público: mais de 450 usuários, esperados em B2 ou acima.
- Satisfação: a cor por frase teve 4,15 de 5 no segundo teste. Houve queixa de que a cor não dizia o que estava errado.

**Estudo recente** ([JELTAL](https://al-kindipublisher.com/index.php/jeltal/article/view/13119)) [li o resumo]: 28 aprendizes, melhora do primeiro ao último rascunho, mais em ortografia e pontuação; o retorno trata mais de correção do que de ideias. Sem grupo de comparação informado no resumo.

**Serve:** marcar primeiro a **frase** mais fraca da mensagem, antes de mostrar a correção, dentro dos mesmos minutos de reescrita. A medida do app continua sendo erro no rascunho **novo** (já está no METODO.md).
**Não serve:** nota em nível do quadro europeu para texto de 2 frases; público B2.
**Licença:** sistema fechado, só a ideia.

## 5. Outros projetos

| Projeto | De diferente | Medida | No Read90 | Não serve | Licença e uso |
|---|---|---|---|---|---|
| [Diglota](https://github.com/duzui300/diglota) [li o README] | Mistura gradual: palavras da língua nova dentro de texto na língua que a pessoa lê; a ajuda some conforme a palavra firma; revisão FSRS em reconhecer ou produzir. | Nenhuma no projeto. Um estudo ([Christensen e outros, 2007](https://doi.org/10.1080/09588220601118511), [vi só na busca]) achou o mesmo ganho de vocabulário que exercício repetido, com mais agrado. | No máximo nos primeiros 7 dias, no lugar de parte das palavras. Não recomendo. | Não treina ler frase em inglês; a ordem das palavras fica em português. | AGPL-3.0, só a ideia. |
| [SRS-Stories](https://arxiv.org/html/2512.18362v1) [li parte] | A IA escreve histórias só com palavras conhecidas mais as que vencem na revisão; reescreve quando sai do vocabulário. | 20 anotadores julgaram o texto. **Nenhum aluno testado.** | Ideia 5. | Texto gerado precisa de conferência. | Artigo CC BY 4.0; o código não tem licença informada na página. |
| [TypeWords](https://github.com/zyronon/TypeWords) [li o README] | Palavra e artigo digitados: acompanhar, ditado, testar-se e escrever de memória, frase por frase. | Nenhuma. | Escada de ajuda para uma frase do texto: copiar, ditar, escrever de memória (3 a 4 min da releitura). | Decorar texto; copiar ocupa minuto e ensina pouco. | GPL-3.0, só a ideia. Não usar os livros embutidos. |
| [Lute v3](https://github.com/LuteOrg/lute-v3) [li o começo do README] | Aprender lendo os próprios textos, marcando cada palavra (termos-pai juntam formas, [vi só na busca]). | Nenhuma. | Juntar formas de uma família ao contar palavra conhecida. Zero minutos. | É um leitor, não um curso. | MIT: código e ideia podem ser usados, com o aviso de licença. |
| Recontar e ordenar (FreeLingo, Duolingo) | Banco de palavras. | SLAM: formato mais fácil. | Manter `reconstruct` só como degrau inicial. | Como prova de domínio. | Só a ideia. |

Também vi, sem abrir: [qwerty-learner](https://github.com/RealKai42/qwerty-learner) (digitar palavras, GPL-3.0) e [LinguaCafe](https://github.com/simjanos-dev/LinguaCafe) (leitor, GPL-3.0); só li licença e descrição. [UniversalCEFR](https://huggingface.co/UniversalCEFR) [vi só na busca] reúne textos com nível do quadro europeu; pode ajudar a dizer o nível das provas do laboratório (pedido do METODO.md), mas parte é **só para uso não comercial** e cada conjunto tem sua licença.

## O que não foi feito
- Não testei nenhum produto em uso nem li o código dos jogos do FreeLingo ou do resto do Earthworm.
- Não li o artigo da equipe vencedora (SanaLabs); o que há sobre ela vem do artigo geral.
- Não abri o TSV do Write & Improve nem o estudo de 2022 sobre retorno direto e indireto (bloqueio antirrobô, não contornado).
- Não achei estudo que compare essas ideias por minuto de estudo.
