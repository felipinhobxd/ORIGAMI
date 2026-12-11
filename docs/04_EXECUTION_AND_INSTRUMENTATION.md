# 04 — Execution and Instrumentation

## Objetivo

Executar Python fora do thread principal, coletar eventos com significado definido e produzir um trace que pode ser explorado sem executar o programa novamente.

## Estratégia por níveis

### Nível 1 — Instrumentação genérica

Usar mecanismo de tracing Python, como `sys.settrace`, para observar eventos suportados:
- entrada e saída de chamadas;
- execução de linhas;
- exceções;
- snapshots limitados de variáveis locais.

Limitações: eventos de linha não equivalem a operações semânticas. Uma linha `items[i], items[j] = items[j], items[i]` pode produzir mudança de estado, mas o tracer genérico não deve afirmar automaticamente que viu uma comparação algorítmica ou uma troca sem uma regra confiável.

### Nível 2 — API semântica explícita

Disponibilizar um módulo/objeto `origami` no ambiente de exemplos e programas instrumentados:

```python
origami.compare("values", left_index, right_index, left_value, right_value)
origami.swap("values", left_index, right_index, left_value, right_value)
origami.visit_node("graph", node_id)
origami.push("stack", value)
origami.pop("stack", value)
origami.enqueue("queue", value)
origami.dequeue("queue", value)
```

A assinatura final deve ser definida no código e nos testes. Os eventos devem carregar dados suficientes para reconstruir o estado visual sem depender de objetos Python vivos.

### Nível 3 — Adaptadores AST (futuro)

Instrumentação via AST poderá inserir hooks em construções suportadas. Deve ser implementada apenas após especificar semântica e testes para cada construção. Não prometer cobertura integral da linguagem.

## Execução no navegador

- Pyodide roda dentro de um Web Worker module.
- O worker não manipula DOM.
- UI e worker trocam apenas mensagens estruturadas.
- Execução não ocorre no thread principal.
- Inicialização do runtime deve mostrar progresso.
- Cada execução recebe `requestId` único.
- Worker pode ser terminado em timeout/cancelamento.

## Trace-first playback

O MVP captura um trace limitado durante a execução e depois permite navegação por índice. Não implementar step-debugger cooperativo no primeiro corte.

Vantagens:
- scrub para frente e para trás sem reexecutar;
- estado reproduzível;
- testes determinísticos sobre reducers;
- menor acoplamento entre runtime e UI.

A interface pode receber lotes progressivamente, mas o playback só deve permitir acesso a eventos já recebidos e deve sinalizar que a execução ainda está em andamento.

## Snapshot de valores

Suportar inicialmente valores serializáveis simples:
- `None`, boolean, número e string;
- lista e tupla com limite de profundidade e quantidade de itens;
- dicionário com chaves simples e limite de itens.

Para tipos não suportados, ciclos ou estruturas grandes, emitir marcador como `unsupported`, `truncated` ou `reference`, sem tentar serialização infinita.

Não percorrer atributos arbitrários ou executar propriedades de objetos.

## Limites

Defaults conservadores, configuráveis no código:
- tamanho máximo do código;
- duração máxima de execução;
- quantidade máxima de eventos;
- bytes máximos por lote;
- quantidade máxima de stdout/stderr;
- profundidade e itens máximos de snapshots;
- quantidade máxima de elementos na visualização.

Os valores exatos devem ser definidos após testes no navegador, não escolhidos como promessas sem medição.

## Determinismo e replay

- Registrar entrada inicial e parâmetros do exemplo.
- Não depender de tempo de parede para lógica visual.
- Para exemplos com aleatoriedade, registrar seed.
- Operações externas, rede, relógio e estado do sistema devem ser consideradas não determinísticas e fora do MVP.
- Replay consome eventos capturados; nunca reexecuta código ao arrastar a timeline.
- Checkpoints são snapshots de estado derivado para evitar reconstrução O(n) a cada mudança de índice.

## Exceções

Guardar tipo, mensagem, traceback limitado e localização de origem, quando disponível. Não armazenar segredos do ambiente ou caminhos locais completos sem necessidade.

## Contrato da primeira fatia

- `origami.compare(collection_id, values, left, right)` avalia `values[left] > values[right]`, registra índices, operandos, resultado e lista observada no momento da comparação, e retorna o booleano.
- `origami.swap(collection_id, values, left, right)` troca as posições na mesma lista e registra os pares anterior e posterior e a lista mutada. Os helpers aceitam listas Python de até 24 números finitos. Inteiros precisam caber com precisão em um número JavaScript. Os índices devem ser distintos e válidos.
- Eventos genéricos incluem locais do frame observado. Uma linha mostra o estado antes da instrução indicada. O retorno mostra o frame no momento em que foi observado. Python pode emitir exceções que serão capturadas pelo próprio programa. A falha terminal distingue uma exceção que chegou ao runner.
- Snapshots leem tipos nativos simples e marcam valores não suportados, truncados ou cíclicos. A pilha mostra nomes dos até 12 frames do código do usuário no ponto observado. A origem é o arquivo virtual do exemplo selecionado.
- O worker é novo a cada execução. O frontend recebe lotes validados, monta checkpoints a cada 40 eventos e habilita o replay após o estado terminal.
