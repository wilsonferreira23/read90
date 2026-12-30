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
- Conteúdo para os treinos 2 a 18, menos as provas (30 escadas). Depois disso o treino segue como na 2.8.

## O que decide marcar na hora

`src/domain/words-diff.ts` compara com a frase aceita mais parecida. Marca sozinho quando falta ou sobra uma palavra pequena (`is`, `the`, `to`), quando a palavra está em outra forma (`live` por `lives`) ou quando não existe e está a até duas letras da esperada. Troca de preposição, de `his` por `her` e sinônimo vão para o Claude.
