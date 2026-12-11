# 10 — Roadmap

## Fase 0 — Fundação

- Criar app Vite/React/TypeScript.
- Definir design tokens e layout principal.
- Configurar lint, typecheck, testes e build.
- Definir contratos de estado e worker protocol.

**Saída:** aplicação executa e compila; layout principal estável.

## Fase 1 — Primeira fatia vertical

- Pyodide em Web Worker.
- Um exemplo Bubble Sort instrumentado.
- Eventos `algorithm.compare` e `algorithm.swap`.
- Event trace validado.
- Array visualizer.
- Timeline com replay.
- Inspector e console.

**Saída:** usuário executa, visualiza e navega por uma execução real.

## Fase 2 — Instrumentação genérica Python

- Eventos de line/call/return/exception.
- Snapshots de valores suportados.
- Call stack.
- Variable inspector.
- Limites e erros robustos.

**Saída:** código Python curto pode ser explorado mesmo sem helpers semânticos, dentro das limitações documentadas.

## Fase 3 — Estruturas de dados

- Pilha, fila e lista encadeada via classes instrumentadas da API `origami`.
- Exemplos didáticos, testes de replay e sincronização com as instruções executadas.
- Busca linear/binária como famílias de exemplos adicionais.

**Saída:** visualizadores semânticos reutilizáveis.

## Fase 4 — Grafos e recursão

- BFS/DFS/Dijkstra instrumentados.
- Árvore de chamadas recursivas.
- Controles para grafos maiores.

**Saída:** exploração de grafos e recursão.

## Fase 5 — Persistência e experiência

- IndexedDB.
- Export/import JSON.
- Exemplos pesquisáveis.
- Tradução EN/PT-BR completa.
- Tema claro/escuro.

**Saída:** sessões locais e experiência refinada.

## Fase 6 — Visual Grammar

- Avaliar DSL declarativa JSON.
- Especificar operadores permitidos.
- Schema e validação.
- Criar visualizador configurável sem executar código arbitrário.

**Saída:** usuários avançados podem mapear eventos para formas visuais dentro de limites explícitos.

## Fase 7 — Novas linguagens e 3D

Somente após o núcleo Python ficar estável:
- avaliar JavaScript/TypeScript;
- avaliar C/C++ por WebAssembly ou execução instrumentada específica;
- avaliar Rust;
- avaliar renderer 3D se houver caso de uso claro.

## Política de escopo

Não iniciar várias fases ao mesmo tempo. Cada fase precisa ter definição de pronto, testes e revisão do diff. O MVP termina ao concluir a Fase 1 com qualidade; as fases seguintes são evolução, não pré-requisitos para demonstrar o valor central.
