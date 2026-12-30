# Laboratório do método

Objetivo: o Read90 ensinar a ler e escrever em inglês, do zero, o máximo possível em 90 dias e até 110 minutos ativos por dia. Só leitura e escrita.

## Quem faz o quê

| Papel | Faz | Não faz |
|---|---|---|
| Pesquisador | Procura métodos e estudos, com fonte e evidência contra (`docs/pesquisa/`) | Não mexe no app |
| Testadores | Cada um muda **uma** coisa em uma cópia e compara com a 2.8 | Não mudam a régua nem o aluno simulado |
| Auditor | Tenta derrubar os resultados e a própria régua | Não cria ideia nem corrige código |
| Coordenador | Escolhe as ideias, roda a confirmação e leva ao proprietário | Não põe nada no app sem o OK dele |

## O ciclo

Pesquisa → uma mudança por cópia → alunos de ensaio → auditoria → alunos novos (confirmação) → proprietário decide → vira a nova referência.

## Régua (fixada em 2026-12-29, antes de qualquer resultado)

Ensaio: medio, dedicado, memoria-fraca-dedicado, mais-velho e apressado, sementes 1 e 2. Confirmação: os 10 alunos, sementes 11 e 12, rodada só pelo coordenador e uma vez por ideia.

Uma mudança só passa se, contra a 2.8 com os mesmos alunos e sementes:
1. **A escrita não cai:** escrita sem ajuda nos dias 90 e 120 e provas de escrita iguais ou maiores. Queda nas provas só é tratada como sorte se for menor que o erro, e nunca se a escrita sem ajuda também cair.
2. **A leitura não cai:** cobertura do dia 90 e provas de leitura, mesma tolerância.
3. **Algo sobe mais que duas vezes o erro.** Sem isso, é empate, e empate não entra.
4. **O maior dia fica em até 110 minutos.**
5. Na confirmação, memoria-fraca-dedicado, mais-velho e apressado não pioram na escrita sem ajuda.

## Proibido

- Mudar `scripts/cerebro`, provas, corretor ou currículo de avaliação para melhorar um número.
- Abrir provas reservadas ou ajustar algo olhando as respostas delas.
- Usar dados do aluno real, chamar o Claude de verdade ou mexer no app instalado.
- Repetir sementes até dar certo. Toda tentativa é registrada, inclusive as que falharam.

## O que o aluno simulado não mede

Cansaço real, tédio, vontade, velocidade de leitura, confusão entre palavras parecidas e o efeito de comparar o próprio texto com um modelo. Ideia que depende disso não é aprovada aqui: fica marcada como "só com gente".

## Registro

### 2026-12-30 · Auditoria da régua, antes de qualquer resultado das ideias
- A nota sorteada das provas escondia ganhos de até uns 6 pontos, e a "escrita sem ajuda" usava frases do próprio treino (19% já praticadas com resposta idêntica).
- **Régua nova:** `regua.ts`, na pasta do laboratório. Nota esperada, sem sorteio, em 55 respostas de escrita e 55 textos de leitura das provas, iguais para todos. Curva de leitura fixada em Schmitt e outros (2011). Erro calculado entre alunos, e não entre sementes.
- `comparar.py` continua servindo para tempo por dia e contagens.
- Cada ideia tem **uma** medida principal, registrada antes: textos, leitura d90; escrever, escrita d90; dias seguidos, escrita d120.
- "Textos" e "dias seguidos" não podem ser aprovadas só pelo simulado: ele não enxerga a primeira e supõe parte do efeito da segunda.
- 2.7.4 contra 2.8 na régua nova: empate em escrita e leitura no dia 90; escrita no dia 120 de 47,6 para 44,7, a investigar.
- A régua passou a mostrar também a escrita com as 7 regras valendo igual e com a regra dada como sabida. Nessa última, a 2.8 ganha 2,0 no dia 90 (erro 0,6) e empata no dia 120. A queda do dia 120 vem toda das regras (−3,7, erro 1,3, com pesos iguais).
- Escrever todos os cognatos já tinha sido testado na 2.8 (cópia `28/c20`): cerca de 80 palavras escritas a mais, 90 reconhecidas a menos, escrita igual.
- O plano da 3.0 foi auditado e corrigido no mesmo dia.

## 2026-12-30 · Escrever as cognatas mais úteis: rejeitada

61 palavras parecidas com o português passaram a ser escritas na revisão. Em 10 pares de alunos simulados, a escrita sem ajuda empatou (dia 90: 60,5 → 61,2, erro 0,5; dia 120: 49,2 → 49,6, erro 0,5) e o reconhecimento caiu de 1.476 para 1.461 palavras no dia 90 (erro 5,5). Não entra. O aluno simulado não erra a grafia por influência do português, que seria o possível ganho com gente.

## 2026-12-30 · Repetir a estrutura nova em dias seguidos: promissora, não entra como está

A estrutura sem dois dias limpos ocupa o lugar de uma revisão solta de escrita. Em 10 pares simulados, a escrita sem ajuda subiu nos três cortes: dia 30, 40,7 → 41,9 (erro 0,5); dia 90, 60,5 → 62,2 (0,5); dia 120, 49,2 → 50,2 (0,4). A cobertura de leitura empatou, mas a nota de leitura nas provas caiu de 50,5 para 44,9 (erro 2,9), e textos e leituras perderam 83 minutos em 90 dias. Reprovada pela leitura. Próxima variante: trocar escrita por escrita em minutos, sem tirar leitura. O aluno simulado já supõe que repetir reforça a memória.

## 2026-12-30 · Escolher o texto pela parte conhecida: rejeitada

Entre os textos do dia, vinha primeiro o de parte conhecida mais perto de 95%. Em 10 pares simulados, leitura e escrita sem ajuda empataram (dia 90: 60,5 → 61,0; cobertura 89,9 → 90,0) e a prova de escrita do dia 45 em diante caiu 3,9 (erro 3,5). A mensagem do dia passou a usar expressões de texto ainda não lido em 45% das vezes. Não entra.

## 2026-12-30 · A régua de regras por sorteio engana

`regua.ts` sorteia uma vez se cada regra foi lembrada, e cada uma das 7 regras vale até 13 das 55 frases. Três alunos da 2.9 apareceram com −7,9 no dia 30 enquanto a chance sem sorteio (`writing`, no simulador) deu −0,6. Para escrita, usar `writing` como medida principal.
