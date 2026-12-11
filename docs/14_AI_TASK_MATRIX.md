# 14 — AI Task Matrix

## Regra geral

Codex é o ambiente/agente que executa o trabalho no repositório. GPT-6.2 Sol Medium é o modelo principal de implementação. Kimi K3.1 Pro Max é um especialista convocado para análise crítica e revisão de partes difíceis. Os nomes de modelos e modos dependem do provedor disponível no momento; confirme que o seletor realmente oferece a variante escolhida.

**Nunca deixe dois agentes editar a mesma working tree ao mesmo tempo.** O fluxo padrão é implementação → testes/diff → revisão sem escrita → correções → testes novamente.

## Matriz de responsabilidades

| Área / etapa | GPT-6.2 Sol Medium no Codex | Kimi K3.1 Pro Max | Por quê |
|---|---|---|---|
| Inspeção inicial e inventário | Executa | Não necessário | Trabalho de leitura e planejamento delimitado. |
| Scaffold Vite/React/TypeScript | Implementa | Não necessário | Implementação convencional. |
| Design system e interface | Implementa e valida responsividade | Revisão visual opcional | Sol mantém consistência e integração do frontend. |
| Editor CodeMirror e exemplos | Implementa | Não necessário | Funcionalidade de produto delimitada. |
| Protocolo UI ↔ Web Worker | Implementa contrato e testes | Revisa consistência, cancelamento e estados de erro | Contrato atravessa várias camadas. |
| Pyodide em Web Worker | Primeira implementação | Diagnostica bugs difíceis e revisa limites do runtime | Área tecnicamente sensível. |
| Instrumentação Python (AST / tracing / helpers) | Implementa em fatias pequenas | Revisão obrigatória da semântica e dos casos-limite | Alto risco de observar eventos incorretos. |
| Event schema e snapshots | Implementa conforme contrato | Revisa versionamento, serialização, truncamento e replay | Base de confiabilidade do produto. |
| Bubble Sort instrumentado | Implementa | Confere que compare/swap representam fatos reais | Primeiro exemplo de ponta a ponta. |
| Timeline e replay reversível | Implementa e cria testes de reducer | Revisa determinismo e divergências de estado | Requer consistência entre eventos e estado. |
| Variables Inspector / Call Stack | Implementa | Revisa precisão do que é observado versus inferido | Evitar exibir inferências como fatos. |
| Visualizadores de arrays, pilhas e filas | Implementa | Revisão pontual de contrato de eventos | Trabalho incremental e visual. |
| Grafos, recursão e visualizadores futuros | Implementa um por vez | Ajuda a desenhar contrato e audita correção | Evita expansão prematura do escopo. |
| Segurança do runtime | Implementa salvaguardas documentadas | Auditoria obrigatória antes de declarar pronto | Não chamar Pyodide/Web Worker de sandbox inviolável. |
| IndexedDB e import/export | Implementa | Revisão opcional de integridade/migração | Persistência local delimitada. |
| Testes, typecheck, build e acessibilidade | Escreve e executa | Procura lacunas e falsos positivos | Codex fecha o ciclo de implementação. |
| Revisão final de arquitetura | Corrige e atualiza docs | Faz review-only do diff e dos testes | Separação entre autor e revisor. |

## Fluxo recomendado por fase

### Fase 0 — Fundação

1. GPT/Codex inspeciona o repositório, cria ou adapta o scaffold, configura lint, typecheck, testes e tokens visuais.
2. GPT/Codex entrega o diff e os comandos executados.
3. Kimi não é necessário, a menos que apareça uma decisão arquitetural controversa.

### Fase 1 — Primeira fatia vertical

1. GPT/Codex define e implementa o contrato mínimo do worker e do trace.
2. GPT/Codex cria execução de Bubble Sort instrumentado, reducer, visualizador e timeline.
3. Kimi revisa `docs/04`, `docs/05`, o código do runtime, o protocolo, os reducers e os testes. Kimi não edita.
4. GPT/Codex corrige achados confirmados e executa novamente a suíte.

### Fase 2 — Instrumentação genérica Python

1. GPT/Codex implementa eventos genéricos de linha, chamada, retorno e exceção em escopo limitado.
2. Kimi audita se o produto distingue observação real de inferência e se snapshots são seguros/limitados.
3. GPT/Codex adiciona os testes de regressão e atualiza documentação.

### Fases 3 e 4 — Estruturas de dados, grafos e recursão

1. GPT/Codex implementa um visualizador por vez, incluindo exemplos e testes.
2. Kimi revisa algoritmos e semântica dos eventos quando a visualização depende de eventos específicos.
3. Não iniciar o próximo visualizador até os critérios de aceite do atual passarem.

### Fases 5 a 7 — Persistência, Visual Grammar, outras linguagens e 3D

GPT/Codex implementa por demanda e de forma incremental. Kimi é usado para avaliar contratos e riscos antes de introduzir DSL configurável, novas linguagens ou 3D. Não construir essas fases apenas porque aparecem no roadmap.

## Quando NÃO chamar Kimi

- Alterar espaçamento, tipografia ou cores.
- Criar um botão ou componente React simples.
- Corrigir texto ou tradução.
- Ajustar um teste unitário direto.
- Fazer refatoração local sem impacto arquitetural.

Use Kimi quando o custo de um erro for alto: execução, instrumentação, serialização, replay, concorrência, segurança ou decisões que cruzam módulos.

## Entrega obrigatória de cada implementação

GPT/Codex deve fornecer:
- resumo da tarefa concluída;
- arquivos alterados;
- comandos executados;
- resultados reais dos testes;
- limitações e riscos conhecidos;
- diff pronto para revisão.

Kimi deve fornecer achados classificados como `blocker`, `high`, `medium` ou `low`, com arquivo/linha, evidência, impacto e correção mínima. Não deve inventar defeitos nem exigir refatorações cosméticas.
