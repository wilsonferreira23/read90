# Read90 · instruções do projeto

**Entrada obrigatória.** Leia material/GUIA.md em conjunto com o PRD. Porte os casos de referência para o domínio da aplicação. Siga §§5.3, 11.2 e 14.2.1. Faça o primeiro ciclo funcional antes de ampliar o acervo. Complete a cobertura local dos 90 dias e a prática personalizada em lotes, incluindo todos os testes. Isole as provas da geração de treino. Não use rótulos da validação para ajustar o corretor. Entregue uma primeira sessão funcional e avance até concluir os demais marcos. Validação pedagógica em uso é separada da entrega técnica.

## Personalização da versão 2.2

Leia os §§8.4–8.7, 11.3, 13.5 e 17.4 e os critérios AC61–AC76. No Node 24, rode os três comandos antes de portar as funções para o aplicativo.

```sh
node referencia/verificar.mjs
node referencia/testar-adaptacao.mjs
node referencia/simular-politica.mjs
```

Implemente primeiro a observação local por habilidade e modalidade, depois o pareamento com avaliações em novas situações e, por último, a escolha reversível de formato. Preserve o currículo, a tela aprovada, o tempo total e as provas. A cota experimental de 15% é compartilhada entre leitura e escrita. Conserve o plano original quando houver dúvida, indisponibilidade ou amostra insuficiente. Use as funções de referencia/motor.ts e referencia/adaptacao.ts para comparar resultados do domínio. Os exemplos sintéticos nunca entram no perfil do aluno.

Execute os testes do aplicativo com persistência e retomada reais. As cinco simulações do controlador complementam as quatro trajetórias completas da aplicação. Trate a meta de ganho por hora como hipótese sujeita a medição. Não use dados pessoais para ajustar pesos do modelo, não insira notas fictícias e não condicione o aceite técnico à obtenção de um ganho pedagógico.

## Configuração de IA

**Modelo único para o Read90.** Toda inferência deve solicitar Claude Sonnet 5.6 com esforço médio usando `--model claude-sonnet-5-6 --effort medium`. Aplicar a geração, explicações, correções, diagnóstico, avaliações, revisão de contestações, simulação com provedor real, teste de conexão com inferência e reenvios. Não usar alias flutuante, roteamento por complexidade ou modelo alternativo. Preservar o login da assinatura no Claude Code e as preferências globais do Mac. Regras, notas, FSRS e calendário continuam locais.

**Requisito de execução v2.2.** O Read90 deve usar minha assinatura pessoal do Claude também durante os treinos, pelo Claude Code oficial instalado no Mac e autenticado em claude.ai, via claude -p. Siga o §14.1. Não solicite chave de API, não capture tokens e não habilite cobrança adicional. Se a rota estiver incerta ou o limite for atingido, mantenha o treino local com correções pendentes.

Desenvolva o aplicativo descrito em Read90-PRD.md. A referência visual é design/inicio-aprovado.png. A pasta com estes dois arquivos é a raiz da especificação. Use esta pasta como raiz do projeto quando estiver vazia de código. Em um repositório existente, respeite a organização, preserve alterações e não sobrescreva instruções ou segredos. Não faça deploy nem publique código ou artefatos.

## Sequência de trabalho

1. Leia o PRD inteiro em blocos usando os títulos numerados. Abra a referência visual. Inspecione os arquivos reais. Localize o CSV curricular, os contratos, as fixtures e a matriz de aceite. Registre decisões em docs/DECISOES.md e andamento em docs/STATUS.md. Se o contexto for compactado, retome pelo status e pelas seções pertinentes do PRD.
2. Trabalhe pelos seis marcos do §19. Após cada um, teste o que mudou, atualize STATUS e prossiga sem esperar nova autorização para decisões técnicas rotineiras. Faça primeiro um fluxo persistente completo. Conclua também o currículo, IA real, dados, avaliação final e empacotamento. Não substitua o software por uma página de marketing ou uma demonstração.
3. Use relógio, seed e provedor de testes injetáveis. O perfil de produção inicia no dia 1. As imagens e fixtures do dia 17 são referências de comparação. Não incorporar histórico ou desempenho fictícios em produção.
4. Crie cópia de qa/aceite.csv em docs/aceite-resultados.csv e preencha cada linha com evidência. Mantenha originais da especificação. Corrija falhas e repita verificações. Não publique nem use credenciais encontradas em outros projetos. Testes remotos que gerem consumo exigem configuração e autorização explícitas. Sem login Claude elegível, continue todo o trabalho local, inclusive a implementação do adaptador real.
5. Ao concluir, forneça comandos exatos, evidências, caminhos dos artefatos e o que ainda falta verificar. Diferencie implementação, simulação, teste real e assinatura. Se faltar macOS, entregue o caminho de build reproduzível para Mac e execute tudo que o ambiente permitir.

## Referências rápidas

- PRD §§1–6 para produto e UX. §§7–11 para regras de aprendizagem. §12 e curriculo-90-dias.csv para o mapa de conteúdo. §§13–16 para arquitetura. §§17–19 para aceite e entrega.
- contratos/LEIA-ME.md, contratos/*.schema.json e exemplos/*.json definem os contratos e exemplos das fronteiras pedagógicas.
- O CSV tem UTF-8 com BOM. Ler com parser CSV, remover BOM e respeitar aspas. Os tipos D, A, T e F indicam diagnóstico, avaliação, treino e final.
- A imagem determina a composição visual de Hoje. O PRD determina o comportamento. O mapa CSV espelha o §12. Em conflito real, documentar e preservar a intenção observável e os dados do aluno.
