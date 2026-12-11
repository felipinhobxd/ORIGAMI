# 11 — AI Model Workflow

## Objetivo

Usar modelos de IA para acelerar o desenvolvimento sem deixar dois agentes alterarem o mesmo código simultaneamente ou criar decisões contraditórias.

## Modelo principal: GPT-6.2 Sol — Medium

Usar como agente principal no Codex (ou no agente de codificação escolhido) para:
- seguir a documentação;
- implementar tarefas pequenas e médias;
- construir componentes React;
- integrar o protocolo do worker;
- escrever testes;
- corrigir typecheck/build;
- atualizar documentação.

Medium é apropriado para execução cotidiana e tarefas delimitadas. Para tarefas complexas, pedir análise explícita e dividir em entregas pequenas.

## Modelo especialista/revisor: Kimi K3.1 Pro — Max

Usar seletivamente para:
- revisar arquitetura de instrumentação;
- investigar bugs difíceis no runtime Python/Pyodide;
- avaliar contrato do event trace;
- revisar segurança e limites;
- procurar inconsistências entre docs, implementação e testes;
- sugerir simplificações técnicas.

Usar Max em etapas críticas, não em toda alteração trivial. Confirme que o provedor/OpenCode realmente oferece o modelo e o nível Max; nomes e parâmetros podem variar por provedor.

## Regra de não concorrência

Não executar Sol e Kimi editando a mesma working tree/branch ao mesmo tempo.

Fluxo recomendado:
1. GPT-6.2 Sol implementa uma tarefa em uma branch/worktree.
2. Testes e diff ficam prontos.
3. Kimi recebe o diff e os documentos, em modo review-only; não deve editar arquivos.
4. Sol corrige os apontamentos aceitos.
5. Testes são executados novamente.

Se quiser que ambos implementem, usar branches ou worktrees separadas e comparar os resultados antes de integrar.

## Prompt de revisão para Kimi

```text
Atue somente como revisor técnico. Não edite arquivos, não faça commits e não execute alterações destrutivas.
Leia AGENTS.md e os documentos relacionados. Revise o diff fornecido procurando bugs, inconsistências de contrato, falhas de segurança, limitações não documentadas, acessibilidade e testes ausentes. Classifique os achados por severidade (blocker, high, medium, low), indique arquivo/linha, explique impacto e sugira correção mínima. Não invente problemas nem exija refatorações cosméticas. Diferencie fatos observados de hipóteses. Ao final, diga quais testes adicionais seriam necessários.
```

## Regra sobre IA dentro do produto

A IA não faz parte do núcleo do ORIGAMI. Não é necessária para executar ou visualizar código. Integrações futuras com IA devem ser opcionais, consentidas e nunca receber código automaticamente.


Para a divisão detalhada por fase, consulte [`14_AI_TASK_MATRIX.md`](14_AI_TASK_MATRIX.md). Para prompts prontos de implementação e auditoria, consulte [`16_MODEL_HANDOFF_PROMPTS.md`](16_MODEL_HANDOFF_PROMPTS.md).
