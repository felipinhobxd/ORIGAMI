# 01 — Requirements

## Requisitos funcionais

### Workspace

- **FR-001:** apresentar editor de código Python.
- **FR-002:** oferecer exemplos carregáveis sem rede após os assets necessários estarem disponíveis.
- **FR-003:** permitir editar o código e restaurar o exemplo original.
- **FR-004:** mostrar estado de execução: idle, loading, running, completed, failed, timed_out, cancelled ou truncated.
- **FR-005:** mostrar stdout e stderr separadamente.

### Execução e trace

- **FR-010:** executar Python em Web Worker, nunca no thread principal.
- **FR-011:** iniciar Pyodide uma única vez por worker quando viável, com política clara de reset entre execuções; se a integridade do estado não puder ser garantida, criar novo worker por execução.
- **FR-012:** registrar eventos genéricos de linha, chamada, retorno e exceção para o código do usuário, dentro dos limites de suporte.
- **FR-013:** disponibilizar API semântica `origami` para algoritmos instrumentados.
- **FR-014:** atribuir sequência crescente a cada evento.
- **FR-015:** limitar quantidade e tamanho de eventos.
- **FR-016:** registrar que o trace foi truncado quando um limite for atingido.
- **FR-017:** permitir cancelar a execução terminando o worker quando necessário.
- **FR-018:** não enviar código ou trace para serviços externos.

### Timeline e visualização

- **FR-020:** permitir play, pause, início, fim, passo anterior, próximo passo e scrub.
- **FR-021:** permitir velocidade de reprodução configurável.
- **FR-022:** renderizar uma posição do trace sem reexecutar Python.
- **FR-023:** sincronizar linha-fonte, inspector, saída e visualizador com o mesmo índice do trace.
- **FR-024:** mostrar o evento atual e sua origem no código quando existir.
- **FR-025:** oferecer visualizador genérico de variáveis suportadas.
- **FR-026:** oferecer visualizador de arrays/listas.
- **FR-027:** oferecer visualizador da pilha de chamadas.
- **FR-028:** oferecer visualizador de pilha e fila alimentado por eventos semânticos.

### Sessões locais

- **FR-030:** salvar projetos e sessões no IndexedDB.
- **FR-031:** exportar uma sessão em JSON versionado.
- **FR-032:** importar arquivo de sessão validando schema e tamanho.
- **FR-033:** permitir apagar sessões locais com confirmação.

### Experiência

- **FR-040:** interface responsiva.
- **FR-041:** tema escuro padrão e tema claro alternativo.
- **FR-042:** interface em Português (Brasil) e Inglês.
- **FR-043:** atalhos de teclado documentados.
- **FR-044:** suportar `prefers-reduced-motion`.
- **FR-045:** navegação acessível por teclado e foco visível.

## Requisitos não funcionais

- **NFR-001 — Fidelidade:** nenhuma operação semântica deve ser inventada.
- **NFR-002 — Responsividade:** execução Python não pode bloquear interações da UI.
- **NFR-003 — Limites:** timeouts e limites de evento/saída devem ser configuráveis e ter defaults conservadores.
- **NFR-004 — Privacidade:** código e traces não são enviados a backend no MVP.
- **NFR-005 — Compatibilidade:** suportar versões atuais dos principais navegadores modernos com WebAssembly e Web Workers; a matriz exata deve ser testada e documentada.
- **NFR-006 — Manutenibilidade:** visualizadores desacoplados do runtime e cobertos por testes.
- **NFR-007 — Acessibilidade:** foco, labels, contraste, controles sem depender apenas de cor.
- **NFR-008 — Performance:** renderizar traces grandes por janela/paginação ou checkpoint, sem desenhar milhares de elementos desnecessários.
- **NFR-009 — Transparência:** exibir quando um trace estiver incompleto, truncado ou parcialmente suportado.

## Critérios de aceitação da primeira fatia vertical

1. O exemplo de Bubble Sort é executado no worker.
2. Cada comparação registrada é real e tem índices/valores coerentes.
3. Cada troca registrada corresponde a uma troca real.
4. O resultado final é ordenado e igual ao esperado.
5. Timeline percorre todos os eventos para frente e para trás.
6. Ao selecionar um evento, o array visual corresponde ao estado naquele evento.
7. Código com erro mostra localização e mensagem, sem travar a UI.
8. Um loop infinito pode ser interrompido por timeout/terminação do worker.
9. Limite de eventos resulta em status `truncated`, não em conclusão falsa.
10. Testes e build passam.
