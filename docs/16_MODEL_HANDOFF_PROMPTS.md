# 16 — Model Handoff Prompts

Este documento contém prompts reutilizáveis para coordenar Codex/GPT e Kimi sem concorrência de escrita.

## A. Prompt de implementação para Codex (GPT-6.2 Sol Medium)

```text
Leia AGENTS.md, docs/START_HERE.md e os documentos diretamente relacionados à tarefa.
Você é o agente principal de implementação do ORIGAMI.

Implemente somente a próxima fatia vertical descrita no roadmap. Antes de editar, inspecione o estado do repositório, liste arquivos afetados e riscos. Preserve alterações existentes. Respeite contratos, limites, segurança e acessibilidade.

Não invente eventos semânticos. Não afirme que código arbitrário está seguro por rodar em Pyodide/Web Worker. Não envie código ou traces para APIs externas. Não adicione backend ou dependências pagas ao MVP.

Implemente, adicione/atualize testes, rode typecheck, lint e build conforme scripts existentes, revise o diff e atualize docs se algum contrato mudar. Não faça push, publicação ou commit automático.

Ao final, informe arquivos alterados, comportamento verificável, comandos executados, resultados exatos, limitações e pontos que precisam de revisão especializada.
```

## B. Prompt de auditoria para Kimi K3.1 Pro Max (review-only)

```text
Atue como revisor técnico independente do ORIGAMI. Você está em modo REVIEW-ONLY: não edite arquivos, não faça commits e não altere a working tree.

Leia AGENTS.md e os documentos relevantes. Analise o diff, os testes e a implementação real. Priorize:
1. Correção da instrumentação Python e fidelidade dos eventos.
2. Coerência entre event schema, worker protocol, reducers e timeline.
3. Possibilidade de o replay produzir estado diferente do trace original.
4. Limites de serialização, profundidade, bytes e quantidade de eventos.
5. Timeout, cancelamento, worker travado e descarte de mensagens antigas.
6. Segurança: acesso a rede/ambiente, imports, memória, saída e alegações incorretas de sandbox.
7. Acessibilidade, responsividade e testes ausentes.

Classifique cada achado como blocker/high/medium/low. Para cada um, forneça arquivo/linha, evidência observável, cenário de reprodução, impacto e correção mínima. Diferencie fatos de hipóteses. Não exija refatoração cosmética. Se não encontrar problemas em uma área, diga que não encontrou evidência de problema no escopo analisado; não declare segurança absoluta.
```

## C. Prompt de correção pós-review para Codex

```text
Leia os apontamentos da revisão do Kimi e verifique cada um contra o código e os testes atuais.
Não aceite automaticamente todas as sugestões. Para cada achado, classifique como confirmado, parcialmente confirmado, não reproduzido ou incorreto, justificando com evidências.
Implemente as correções mínimas para os achados confirmados de severidade blocker/high e os medium que afetam requisitos. Adicione testes de regressão. Não faça mudanças cosméticas fora do escopo.
Execute novamente testes, typecheck, lint e build; apresente os resultados reais e o diff final.
```

## D. Regra de passagem de contexto

Quando chamar Kimi, forneça:
- documentos ORIGAMI pertinentes;
- diff completo ou arquivos exatos;
- saída dos testes;
- logs mínimos e reproduzíveis;
- pergunta específica que a revisão deve responder.

Não envie apenas “revise meu projeto”. Uma pergunta concreta melhora a qualidade da auditoria.

## E. Se os modelos estiverem disponíveis em ferramentas diferentes

Codex pode ser usado para editar e executar no repositório. Kimi pode ser usado em outra sessão/ferramenta para análise do diff. Se Kimi não tiver acesso direto ao repositório, forneça os diffs e arquivos necessários. Nunca suponha que o Kimi consegue acessar a mesma pasta local automaticamente.
