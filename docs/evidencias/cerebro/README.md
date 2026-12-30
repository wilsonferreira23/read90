# Alunos sintéticos · resultado parcial (2 de 10)

Os números estão em `dez-pessoas.json`. Conteúdo read90-content.2.2.2, uma semente por pessoa.

## Como funciona
- Cada aluno faz os 90 treinos no app de verdade, sem janela. Um modelo de memória (`scripts/cerebro/cerebro.ts`) decide o que ele lembra.
- No fim, o que ele lembra vira um caderno numa língua inventada. Um agente Haiku de esforço baixo, sem contexto, responde só com esse caderno.
- A leitura é corrigida por script. A escrita foi corrigida por um só agente, o mesmo que cuidou do conteúdo.
- Palavra fora da lista ou formato quebrado: refaz uma vez, com agente novo. Nota baixa não é refeita.

## Limites
- Os perfis e a curva de compreensão são suposições. Os números servem para comparar versões do app, não para prever uma pessoa.
- As perguntas dão pistas: sem conhecer palavra alguma e obrigado a escolher, o agente acertou de 11 a 14 de 24. Leia as notas de leitura contra esse piso, não contra zero.
- O agente deduz melhor que um iniciante, então a leitura sai otimista.
- "Texto comum reconhecido" é a cobertura da lista de palavras frequentes vezes 0,92, a parte de um texto comum que a lista alcança.
- `treinosEm90DiasDeCalendario` conta os treinos feitos em 90 dias corridos. A prova é depois do 90º treino.

## Arquivos antigos
`rapido.json`, `lento.json` e `lento-6.json` são de antes da régua e do conteúdo atuais. Não compare com os demais.
