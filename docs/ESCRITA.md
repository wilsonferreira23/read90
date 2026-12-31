# Escrita e texto corrido no treino

Como a seleção do treino (`src/main/session/pick.ts`) reserva espaço para escrever e ler textos inteiros. O tempo do dia, as provas, as medições, o currículo, a cota de 15% e o critério de evidência não mudam.

## Parte mínima do tempo

| Dias | Escrita livre, no tempo de escrita | Texto corrido, no tempo de leitura |
|---|---|---|
| 1 a 30 | 20% | 25%, textos de 40 palavras ou mais |
| 31 a 60 | 35% | 50%, textos de 80 palavras ou mais |
| 61 a 90 | 50% | 70%, textos de 80 palavras ou mais |

Escrita livre é compor ou transferir. Enquanto o treino do dia está abaixo da parte mínima, a próxima tarefa é inteira: primeiro a do dia, depois as que ficaram por fazer em dias anteriores. Sem material inédito, o treino segue com os exercícios soltos.

**Quem ainda não tem base fica uma faixa atrás.** Isso acontece quando menos de 40% das últimas dez tarefas inteiras foram bem, com pelo menos cinco corrigidas. Na escrita, a mensagem chega com duas pistas abertas. Na leitura, entra a versão fácil do texto.

## Ordem no bloco de escrita
1. Mensagem do dia, uma por treino.
2. Situação parecida com a de uma mensagem de sete dias antes ou mais, uma por treino, sem pista.
3. Outra escrita livre, se o dia ainda está abaixo da parte mínima.
4. Reparo, foco e transferência, como antes.

No bloco de leitura, o texto corrido do dia vem primeiro. Um texto só começa se todas as perguntas couberem no tempo, e um texto começado vai até o fim.

## Tempo do treino
- Revisão e leitura usam todos os seus minutos. A escrita vem por último e segue até a parte dela no plano.
- Passados os 75% do dia, o treino segue até o orçamento enquanto houver tarefa inteira que caiba: primeiro escrita, até a parte dela no plano do dia, e depois leitura. A saída por cansaço, o teto do treino e o botão de concluir continuam iguais.

- Texto previsto para 400 segundos ou mais é medido no ritmo da própria pessoa, pelas últimas escritas dela. Se não couber no dia, entra uma tarefa mais curta. Ele recebe uma correção só, com o modelo à vista, e o erro volta em frase curta.
- Nenhuma escrita livre começa se, no ritmo da pessoa, passar dos 110 min da data; entra uma menor. Nova tentativa, reconstrução e reescrita só começam se couberem no tempo que a pessoa levou na anterior, com 1 min de folga. Se não couberem, aparece o modelo e o treino segue; a reescrita da mensagem fica para o treino seguinte.
- O ritmo vem da primeira tentativa das últimas 20 escritas livres. "Ainda não sei" antes do tempo previsto fica fora da conta; depois dele, conta como demora.

## Alvo de dia anterior
O banco do dia só oferece um alvo na data dele. Quem perdeu a vaga naquele dia volta depois, até ter sido pedido em dois treinos em cada modalidade: primeiro o nunca pedido, no máximo dois por treino e modalidade. A segunda vez espera uma semana, salvo a partir do dia 80. Com o limite de alvos novos em zero, entra no máximo um nunca pedido por treino.

Passados os 75% do dia, a escrita também atende essa fila, depois da mensagem do dia. Limitação conhecida: na simulação com dez pessoas, restam em média 2 alvos de escrita, de 224, pedidos em um treino só (até 10 na pessoa mais lenta). Nenhum fica sem pedido.

## Menos repetição
- Reparo: no máximo dois por alvo e modalidade em um treino. O resto espera.
- Molde: a mesma frase-base aparece no máximo duas vezes por treino, enquanto houver outro material.
- Depois do segundo acerto com opções, o alvo é digitado. Dois erros seguidos digitando devolvem as opções. Se a resposta digitada não bate com o gabarito, vai para a correção; não vira erro sozinha.
- Alvo já independente na escrita: a revisão pede a frase inteira, não uma lacuna.

## O que a regra não faz
- Não dá nota sem o Claude. A mensagem fica pendente e a pessoa confere três perguntas.
- Não conta a reescrita como acerto independente. Ela é prática assistida.
- Não garante a parte mínima quando falta material inédito. `scripts/cerebro/conta90.py --pasta <pasta> <pessoa>` mostra o que foi alcançado.
