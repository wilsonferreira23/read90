# Escada de Frases e medição da semana (2.9)

Partes 1 e 2 do [plano 3.0](PLANO-3.0.md), aprovadas pelo proprietário em 2026-12-30.

## Medição da semana

- Seis respostas sem ajuda: cinco frases de 5, 7, 9, 11 e 14 palavras e um texto curto. São 13 formas com o mesmo desenho; nenhuma frase aparece no treino (`validate:content` acusa).
- A primeira entra no próximo treino comum, antes da primeira escada. As outras, sete dias depois da anterior. Não entra em dia de prova.
- Não mostra correção na hora, não gera evidência de habilidade, reparo nem cartão. O resultado fica em Evolução: frases certas, maior frase certa, tamanho e nota do texto.
- Limite: a dificuldade das 13 formas foi igualada por tamanho, estrutura e duas revisões, não por medida com pessoas. Diferença de uma frase entre semanas pode ser acaso.

## Escada

- Uma frase cresce em três degraus. A pessoa vê só o português e escreve a frase inteira de novo, sem o degrau anterior na tela. Palavra ainda não ensinada aparece traduzida na primeira vez.
- Erro certo e pequeno é marcado na hora, e só a parte errada abre para reescrever. O que pode ser outra forma correta vai para o Claude. Na terceira tentativa a resposta aparece e a escada segue.
- A frase volta inteira no dia seguinte e, uma semana depois, com uma parte trocada. Só essas duas voltas contam como evidência; os degraus são prática guiada.
- Até 10 minutos por treino, contando as voltas, e 5 no dia da medição. A segunda escada só começa se couber pelo ritmo da própria pessoa. Em troca, saem as traduções soltas do dia.
- Nos treinos 2 a 18, menos as provas, são 30 escadas de tradução. Do 19 ao 89, uma por treino comum, como descrito abaixo.

## Do treino 19 ao 89

Uma escada original por treino comum (66), com o tema e a gramática do dia em situação diferente da mensagem. O validador lista os dias elegíveis, os cobertos, as exceções (provas) e as voltas.

| Treinos | Degraus | Último degrau |
|---|---|---|
| 19 a 29 | Duas traduções que crescem e um pedido aberto, com um detalhe | 12 a 22 palavras |
| 31 a 44 | Uma tradução e dois pedidos abertos, com fatos e destinatário | 28 a 38 |
| 46 a 59 | Dois pedidos abertos: a frase principal e a resposta completa | 34 a 42 |
| 61 a 74 | O mesmo, com escolha, motivo e ressalva | 38 a 43 |
| 76 a 89 | O mesmo, só com a situação e o propósito | 41 a 50 |

- O texto de 60 a 100 palavras da progressão é a mensagem do dia, que já tem esse tamanho. A escada não pede uma segunda redação igual.
- **Pedido aberto:** o Claude julga pelo sentido e pelas partes do pedido. O aplicativo não compara com o modelo. Se não passou, há uma nova tentativa, e a escada segue. O modelo do degrau anterior não fica na tela.
- **Lugar no treino:** as voltas e a escada nova só entram depois da mensagem do dia e da situação irmã, e antes da segunda redação livre do dia, que é o que sai quando falta tempo. A escada nova começa se couber inteira nos 10 minutos (5 em dia de medição), no ritmo da pessoa. A que não couber fica de fora e aparece no registro.
- **Voltas:** no treino seguinte, uma frase com a estrutura do dia e outro detalhe. A partir de 8 dias, um pedido aberto em situação nova; um dia depois da situação irmã da mensagem, para as duas não caírem juntas. A volta não aparece no dia em que a mesma habilidade já teve a irmã ou um erro próprio.
- **Domínio:** degrau é prática guiada e não promove nada. A volta em situação nova conta só para a habilidade do dia.
- **Apoio** (`src/domain/ladder.ts`): três níveis. Palavras novas na pista; palavras na tela; palavras na tela com a primeira pista aberta. Começa no segundo e, do treino 76 em diante, no primeiro. Duas voltas certas sem ajuda, em famílias e datas diferentes, tiram um nível. Duas erradas seguidas devolvem um. Resposta sem parecer não muda nada. As voltas nunca recebem apoio extra, porque são elas que medem.
- **Registro:** cada treino grava em `change_log`, tipo `ladder`, a escada oferecida, completa, incompleta ou de fora, as voltas servidas e as que ainda esperam. No treino 89, o que não teve volta sai como “Ainda sem janela de retenção”.

Medido com um aluno que acerta tudo e escreve uma palavra a cada 4 segundos, 89 treinos, antes e depois:

- Textos, mensagens e palavras novas por treino: iguais em todas as faixas. A segunda redação do dia caiu de 10,2 para 3,5 minutos nos treinos 46 a 59, e as duas situações curtas de transferência caíram de 2,4 para 0,7 minuto nos 61 a 74.
- A escada do dia foi completada em 33 dos 38 treinos elegíveis do 19 ao 59 e em 6 dos 28 do 61 ao 89. O dia com mais escada somou 9,5 minutos. Dia de medição quase sempre fica sem escada nova.
- **Limite:** do treino 61 em diante, a mensagem, a situação irmã, os textos recontados e a comparação de formatos já ocupam quase todo o tempo de escrita. A maioria das escadas desses treinos fica de fora nesse ritmo. Para caber mais, algo do dia precisa sair.

## O que decide marcar na hora

`src/domain/words-diff.ts` compara com a frase aceita mais parecida. Marca sozinho quando falta ou sobra uma palavra pequena (`is`, `the`, `to`), quando a palavra está em outra forma (`live` por `lives`) ou quando não existe e está a até duas letras da esperada. Troca de preposição, de `his` por `her` e sinônimo vão para o Claude.
