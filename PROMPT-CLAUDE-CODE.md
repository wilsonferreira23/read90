# Pedido para o Claude Code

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

## Entrega

Implemente o Read90 de ponta a ponta neste projeto. Leia CLAUDE.md e Read90-PRD.md por inteiro, veja design/inicio-aprovado.png e use o currículo, os contratos e a matriz de aceite da pasta. Quero o aplicativo desktop para uso pessoal no Mac Apple Silicon, em português, voltado exclusivamente à leitura e à escrita em inglês. Preserve a tela minimalista aprovada. O dia 17 da imagem é uma fixture de teste. No primeiro uso, comece pelo diagnóstico do dia 1.

Execute os seis marcos do PRD, do código até a distribuição. Registre progresso e decisões, implemente o conteúdo real dos 90 dias, as correções, as avaliações, o modo local, a retomada, os testes e a integração real de IA configurável. Não encerre após o planejamento ou a interface. Valide o percurso completo com as quatro simulações e os 76 critérios, separando o piloto de uso real AC54 dos testes técnicos. Compare capturas reais do aplicativo com a imagem e corrija divergências. Preserve dados e trabalho existentes, não publique nada e não faça chamadas pagas sem autorização. Se faltar o login do Claude, assinatura ou ambiente macOS, faça todo o restante e identifique só as verificações realmente impedidas.

Ao terminar, mostre como abrir o aplicativo, como configurar a IA e recuperar o progresso, onde estão os artefatos e quais testes foram executados. Não declare completo um requisito sem evidência. Comece agora.
