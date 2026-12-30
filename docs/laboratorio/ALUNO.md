# O aluno simulado e o benchmark (2026-12-30)

## Para que serve

Toda mudança de método passa pelos mesmos alunos, contra a versão anterior:

```bash
node scripts/benchmark.ts <pasta da versão de referência>
```

São 8 alunos, 2 vezes cada, 90 dias no motor real do app. O resultado é SUBIU, EMPATOU ou PIOROU em três medidas (frases que passam sem ajuda, palavras certas ao escrever, palavras entendidas ao ler), nos dias 30 e 90 e 30 dias depois do fim. Só vale como mudança o que passa da margem de 95% entre alunos e de 0,5 ponto. Treino acima de 110 min barra a versão.

**O que ele não diz:** se a mudança funciona numa pessoa de verdade. Isso é da medição da semana, dentro do app.

## O que mudou no aluno

Fonte: Duolingo SLAM 2018, falantes de espanhol aprendendo inglês, 2.593 pessoas, 824 mil exercícios. O ajuste usou 1.796 pessoas; 797 ficaram fora e foram usadas uma vez, no fim.

| | Aluno de antes | Aluno novo |
|---|---|---|
| Prevê o erro de cada palavra digitada, nas 797 pessoas (0,50 = chute, 1 = tudo) | 0,617 | 0,773 |
| Perda da previsão (menor é melhor) | 0,400 | 0,346 |

Erro por tipo nas 797 pessoas, em %:

| Tipo | Pessoas | Antes | Novo |
|---|---|---|---|
| verbo com -s | 38,1 | 15,0 | 39,7 |
| verbo com -ing | 30,5 | 17,8 | 28,7 |
| auxiliar (do, can...) | 28,7 | 13,0 | 26,6 |
| preposição | 20,7 | 15,1 | 20,3 |
| plural | 19,5 | 16,6 | 19,2 |
| conteúdo | 16,8 | 16,5 | 17,3 |
| the | 5,3 | 10,7 | 5,1 |

Vivendo o mesmo calendário e sorteando os próprios erros, a turma simulada fica perto da real: a pessoa do meio erra 12,5% das palavras (real 13,4% e 12,8%) e as frases de 4 palavras saem erradas 39% a 40% das vezes (real 37% a 39%). Ela erra um pouco demais em frases de 7 palavras ou mais, e menos do que devia no verbo com -s (29% a 32%, real 37% a 39%).

## De onde vem cada parte

- **Medido no Duolingo:** dificuldade de cada tipo e de 1.313 palavras, quanto praticar a forma ajuda, erro que se repete, diferença entre pessoas, ponto fraco de cada uma, dia ruim na frase, montar é mais fácil que digitar, cansaço ao escrever, lembrar da palavra logo depois da correção (62% no minuto seguinte).
- **Dos estudos com pessoas, como antes:** aprender e esquecer uma palavra, aprender lendo, entender um texto pela parte conhecida. O Duolingo não serviu para medir a duração da memória: mudar esse número quase não altera a previsão, porque o app deles dá dica e escolhe quando revisar.
- **Suposição minha:** quanto lembrar a regra ajuda (`REGRA=0` desliga), quanto a segunda tentativa ajuda, até 15% de palavras erradas passa, metade do tempo na segunda tentativa, e os oito perfis.

## Limites

Falantes de espanhol, não de português. Só quem persistiu no Duolingo. Frases curtas. O nível absoluto não é previsão de nota: use só a diferença entre versões. O aluno não desiste, não se entedia e escreve sempre a frase-modelo, nunca uma ideia própria.

Os dados são CC BY-NC 4.0, só para laboratório. `scripts/cerebro/gente.json` guarda os números ajustados, sem respostas de ninguém, e não vai no app.
