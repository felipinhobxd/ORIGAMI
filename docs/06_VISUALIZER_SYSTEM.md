# 06 — Visualizer System

## Princípio

Um visualizador é um consumidor puro de estado/eventos serializados. Não executa Python, não altera o trace original e não inventa eventos.

## Interface conceitual

Cada visualizador declara:
- `id` e nome;
- tipos de eventos suportados;
- requisitos mínimos de payload;
- função de redução/reconstrução de estado;
- componente de apresentação;
- modo de acessibilidade textual.

A interface exata deve ser implementada com tipos TypeScript discriminados.

## Visualizadores do MVP

### 1. Variables Inspector

Mostra valores de variáveis locais em snapshots. Deve distinguir valor observado, valor não suportado e valor truncado. Mostrar escopo e origem quando houver.

### 2. Array / List Visualizer

Mostra índices, valores e alterações. `algorithm.compare` destaca os elementos comparados. `algorithm.swap` anima a troca e atualiza o array. Se só houver snapshot genérico, mostrar diff de estado sem rotular como comparação/troca algorítmica.

### 3. Call Stack

Representa chamadas e retornos. Cada frame tem função, origem e argumentos/locais serializáveis quando disponíveis. Não deve fingir conhecer frames que o runtime não registrou.

### 4. Stack / Queue

Consome `stack.push`, `stack.pop`, `queue.enqueue` e `queue.dequeue`. Deve explicar que ações visuais vêm da API semântica `origami`.

## Próximos visualizadores

- Busca linear e binária.
- Árvores e heaps.
- Grafos BFS/DFS/Dijkstra.
- Recursão como árvore de chamadas.
- Referências entre objetos simples.
- Memória conceitual de stack/heap, com rótulos claros de que é uma abstração do runtime Python, não visualização física da RAM.

## Exemplo de API semântica

A API final precisa ser documentada e testada. Uma forma inicial:

```python
import origami

origami.compare("values", i, j, values[i], values[j])
origami.swap("values", i, j, values[i], values[j])
```

Para facilitar a experiência, `origami` pode oferecer helpers para mutação instrumentada, mas o contrato deve evitar divergência entre o evento e o estado real. Preferir helpers que recebam estado antes/depois ou encapsulem a operação.

## Timeline

- O índice atual seleciona um evento/estado.
- Play avança no tempo visual.
- Pause interrompe playback, não necessariamente uma execução Python que já terminou.
- Step anterior/próximo muda o índice em uma unidade de evento.
- Scrub seleciona diretamente índice/tempo.
- Velocidades afetam apenas o relógio de playback.
- Ao selecionar evento, atualizar código, inspector e visualizador de maneira coordenada.

## Performance

- Usar checkpoints para reconstruir estado sem reaplicar todos os eventos desde zero.
- Evitar animações React complexas para milhares de elementos.
- Virtualizar listas grandes.
- Para arrays extensos, usar janela e zoom.
- Respeitar reduced motion.

## Visual Grammar — visão futura

Uma camada declarativa que permite associar eventos e campos do payload a representações visuais. Não executar JavaScript/Python fornecido pelo usuário. Considerar JSON com operadores permitidos e validadores. O MVP usa adaptadores escritos em TypeScript; DSL configurável fica para fase futura.
