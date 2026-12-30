# Read90 3.0: do pedaço ao texto

30 de dezembro de 2026. Plano para aprovação, já corrigido pela auditoria. Nada daqui está no app.

**Alvo:** ler e escrever o máximo possível em 90 dias, saindo do zero, em até 110 minutos ativos por dia. Só leitura e escrita.

**O que esperar:** A2 é o **alvo**, não uma garantia. O teto do app dá 165 horas em 90 dias. A Pearson estima, para quem aprende rápido, 190 h até A2, 380 h até B1 e 760 h até B2, contando também ouvir e falar. Treinar só leitura e escrita e falar português ajudam, mas ninguém mediu quanto. Não achamos nenhum caso de B2 do zero nesse tempo.

## O que descobrimos

| Achado | Número | De onde vem |
|---|---|---|
| A frase não cresce | A tradução típica tem 6 palavras no mês 1 e 6 no mês 3. Depois o app pede textos de 42 (mês 2) e 75 (mês 3). Só 2% a 3% das traduções têm de 12 a 20 | 16 alunos simulados |
| O vocabulário anda devagar | 6 palavras principais novas por dia. Dos 16,5 min de palavras, 15 vão para revisão e menos de 2 para palavra nova | 16 alunos simulados |
| Faltam palavras básicas | Cerca de 400 palavras de A1 sem cartão próprio (bread, breakfast, bathroom, angry). No dia 90 o aluno reconhece 65% da lista A1, 33% da A2 e 13% da B1 | CEFR-J × app |
| Digitar em inglês no começo é lento | No dia 1 real, uma tradução de 5 palavras levou 167 s (mediana de só 3 respostas). No Duolingo, uma frase de 6 palavras leva 22 s, com alunos que já persistiram | App e Duolingo |
| Montar engana | Erro ao montar com palavras prontas: 4,6%. Digitando: 14,2% | Duolingo |
| O esquecimento real estabiliza cedo | Palavra vista de 3 a 5 vezes: erro de 15% depois de 1 dia e de 19% depois de 3 dias, sem subir mais até 17 dias | Duolingo |
| O texto para de crescer | Cerca de 210 palavras a partir do dia 61; nenhum texto do treino chega a 250 | Análise do conteúdo |
| O ganho de escrita da 2.8 fora do treino é incerto | Nota completa no dia 90: 57,1 na 2.7.4 e 58,2 na 2.8, dentro do acaso. Só a parte das palavras sobe: 64,7 para 66,9, acima do acaso. O 59,9 → 63,1 valia para as frases do próprio treino | Régua nova |

**Limites dos dados do Duolingo:** são falantes de espanhol, não de português; só os que persistiram; frases curtas; e o app deles já escolhia quando revisar. Servem de pista, não de prova.

### O que o iniciante real mais erra ao digitar
- `it` 46%, `do` 45%, `her` 45%, `his` 35%, `to` 32%, `me` 31%
- verbo com `-ing` 29%, plural 22%, preposições 21%, verbo na forma base 21%
- `a` e `the` têm taxa baixa, mas aparecem tanto que somam 5,8% de todos os erros, mais que `it`, `do`, `her`, `his`, `to` e `me` juntos.

## As cinco mudanças

### 1. Escada de Frases (a principal, inspirada no Earthworm)
Você parte do português e digita em inglês. A frase cresce a cada degrau, e o degrau anterior sai da tela.

| Degrau | Você vê | Você digita |
|---|---|---|
| 1 | preciso terminar o relatório | I need to finish the report |
| 2 | … antes do almoço | I need to finish the report before lunch |
| 3 | … porque tenho uma reunião | I need to finish the report before lunch because I have a meeting |

- **Errou:** só a palavra errada fica marcada, e você conserta só ela. Na terceira tentativa a resposta aparece.
- **Amanhã:** a frase inteira volta, só com o português. Uma semana depois, volta com uma parte trocada, para não virar decoreba.
- **Três degraus por escada.** O topo cresce: até 8 palavras no mês 1, 12 no mês 2 e 16 no mês 3.
- **De onde vêm as frases:** do texto que você leu e dos erros que você cometeu.
- **Palavras que se confundem**, como *say* e *tell*, aparecem na mesma escada, para você ter de escolher.
- **O que conta como prova de que você sabe:** só a volta no dia seguinte e na semana seguinte. Dentro da escada, um degrau ajuda o outro.

**O que fazemos diferente do Earthworm**
- Ele aceita uma resposta só, e usuários pedem mais variedade de respostas certas. Aqui há várias respostas aceitas, e o Claude decide quando a sua for diferente e puder estar certa.
- Ele mostra um traço do tamanho de cada palavra, o que entrega a resposta. Aqui não.
- Ele deixa você marcar "já sei". Aqui conta acertar em dois dias diferentes.
- Sem ranking e sem confete.
- Usamos só a ideia. O código dele é AGPL e o material não tem licença clara.

**Tempo:** até 10 minutos, já com as voltas do dia seguinte e da semana. Começa com **2 escadas por dia** e só aumenta quando o seu tempo medido permitir. Sai do tempo das traduções curtas. Lacuna e montagem saem depois, se sobrar espaço, porque hoje elas carregam parte da revisão, e a escada precisa assumir essa revisão antes.

**Evidência:** o Earthworm não mede aprendizado. A favor: lembrar vence copiar, e digitar a mesma frase em 3 ou 4 dias rendeu bem mais que em 1 ou 2, em um experimento com 119 pessoas e língua artificial. É a aposta principal, não uma certeza.

### 2. Vocabulário mais rápido
- **Mais palavra nova:** chegar perto de 12 por dia. Esse já é o limite do app; o que segura em 6 é a fila de revisão, que corta as novas quando passa de 40 palavras vencidas.
- **Menos revisão cedo demais:** testar uma meta de lembrança de 85% no lugar de 90%, só nas palavras.
- **Palavra usada conta:** se você lembrou e digitou certo uma palavra na volta da escada ou na mensagem, ela não precisa voltar no cartão no mesmo dia. Repetir a palavra do degrau anterior não conta.
- **O básico primeiro:** entram as palavras de A1 que faltam, cerca de 400 contando variantes como airplane e aeroplane, começando pelas que os textos usam.

### 3. Gramática pelo erro
- A escada carrega o que mais derruba iniciante: `it`, `do`, `his/her`, `to`, `me/him`, `-ing`, plural, preposição e o uso de `a` e `the`.
- Entra também o que não tem lição: `some/any`, `this/that`, passado contínuo e superlativo.
- O mapa dos 90 dias e as provas ficam como estão.

### 4. Texto que continua crescendo
- Depois do dia 60, um texto de 300 palavras por semana. Mais que isso só depois de ver que a leitura não cai.
- Três minutos por dia de frase longa: quem fez o quê, e a que `it` e `they` se referem.
- Tempo tirado de perguntas soltas de leitura.

### 5. Memória por palavra
- Cada palavra digitada fica registrada: certa ou errada, e em que tipo de exercício.
- Acertar montando ou escolhendo não conta como saber escrever.
- Esse registro escolhe as próximas escadas. Não custa nenhum minuto do aluno.

## O que sai
- Traduções soltas de 6 palavras, trocadas pela escada.
- Depois, completar frase com opções e montar com palavras prontas, exceto no primeiro contato com a estrutura.

## Teste separado
- **Texto modelo:** depois de escrever a mensagem, você compara com uma versão boa e acha 2 diferenças. Os estudos são pequenos, então entra em metade das mensagens, para comparar.

## O que não entra
| Ideia | Por quê |
|---|---|
| FSRS-7 | Erra cerca de 2% menos, e só com ajuste por pessoa, que não fazemos |
| Escrever todos os cognatos | Já testado: escreveu mais, reconheceu menos, e a escrita não subiu |
| Dobrar a leitura tirando escrita | Já testado: a escrita caiu |
| Ditado, juntar escadas em parágrafo e textos de 400 palavras | Ficam para depois da 3.0: tomam tempo sem evidência clara |
| Voz nova (Kokoro) e leitura com cronômetro | Não atacam os freios de hoje |
| Chat livre com IA no treino | Em um estudo de matemática, quem usou IA sem limite foi pior na prova sem IA |
| Jogos de ordenar ou escolher | São o formato em que o aluno acerta sem saber |

## Como provar que funcionou

**Com alunos simulados.** Régua nova, que só usa frases e textos que o aluno nunca treinou e não sorteia as respostas:
1. A escrita no dia 90 e no dia 120 não cai em relação à 2.8.
2. A leitura não cai.
3. A medida principal de cada mudança, escolhida antes, sobe mais que o acaso.
4. O maior dia fica em até 110 minutos.

O simulado **não** consegue julgar a escada inteira: ele não sente tédio e não sabe o que é uma frase longa. Ele serve para barrar o que piora.

**Com você.** Uma vez por semana, 5 frases novas e um texto curto, sem ajuda, com o mesmo nível de dificuldade. Cabe no tempo do treino e amplia a medição semanal que o app já prevê. **A primeira medição acontece antes da escada**, senão não há com o que comparar. Se em 3 semanas a frase escrita sem ajuda não ficar maior nem mais certa, a escada muda ou sai.

## A ordem

| Etapa | Entrega | Só avança se |
|---|---|---|
| 1 | Medição semanal, com a primeira feita antes da escada | Funcionar no progresso real, sem apagar nada |
| 2 | Escada de Frases: 2 por dia, com conteúdo para 14 dias de treino | Você usar e achar boa; o dia não passar de 110 min |
| 2b | Vocabulário: lembrança de 85%, fila e palavras básicas | Passar na régua, inclusive no dia 120 |
| 3 | Escadas para os 90 dias, com a gramática pelo erro | Respostas conferidas por dois revisores separados |
| 4 | Textos longos e frase longa | A leitura não cair |
| 5 | Memória por palavra | Progresso real preservado na atualização |
| 6 | Tudo junto: 10 tipos de aluno, testes de tela e troca de versão | Passar tudo |

O progresso atual é mantido. Quem está no dia 2 continua do dia 2.

## Riscos
- **A escada virar cópia.** Por isso o degrau anterior some e a frase volta no dia seguinte.
- **Tempo e cansaço.** Digitar em inglês ainda é lento para você. Duas escadas por dia, em um bloco só, com o tempo medido.
- **Revisar menos e esquecer mais.** A meta de lembrança só muda se a régua aprovar o dia 120.
- **Resposta certa marcada como errada.** O Claude entra quando a resposta não estiver na lista.
- **Escrita depois do fim.** Trinta dias depois do curso, a 2.8 ficou abaixo da 2.7.4 na régua nova (44,7 contra 47,6). A queda vem das regras, não das palavras, e são só 7 regras no formulário. Pode ser acaso, mas precisa ser entendido antes da etapa 2b.

## Ainda sem resposta
- Os três testes do laboratório continuam rodando: textos pelas palavras conhecidas, escrita das palavras úteis e escrita em dias seguidos. O terceiro ajuda a decidir em que dias a escada volta.
- Nada disto foi testado com o Claude de verdade nem com brasileiros.

## Fontes
- `docs/pesquisa/METODOS.md`, `PRODUTOS.md` e `NIVEIS.md`.
- Dados do Duolingo (SLAM 2018), licença CC BY-NC 4.0: uso não comercial. Ficam só no laboratório; nenhum dado entra no app nem no material de venda.
- CEFR-J: uso livre com citação.
