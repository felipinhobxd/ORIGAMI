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

### 4. Stack, Queue e Linked List

As representações vêm das classes instrumentadas do módulo `origami`. A pilha aparece na vertical com TOP no último elemento inserido. A fila mostra FRONT e REAR em ordem FIFO. A lista mostra HEAD, nós identificados por ID, setas obtidas dos ponteiros capturados e NULL ao final.

No replay, o visualizador usa o snapshot da operação mais recente selecionada pela timeline. A inserção destaca o novo elemento, a remoção mostra o elemento retirado e as consultas destacam os IDs examinados. A lista também exibe cada ligação alterada. Valores duplicados continuam como elementos distintos. Eventos genéricos conservam o último estado observado e atualizam os locais quando há um novo snapshot.

```python
from origami import Stack, Queue, LinkedList

stack = Stack("history")
stack.push("Home")
assert stack.peek() == "Home"
assert stack.size() == 1
assert stack.pop() == "Home"
assert stack.is_empty()

queue = Queue("tickets")
queue.enqueue("A")
assert queue.peek() == "A"
assert queue.size() == 1
assert queue.dequeue() == "A"
assert queue.is_empty()

chain = LinkedList("playlist")
chain.append("B")
chain.prepend("A")
chain.insert(1, "B")
assert chain.search("B") == 1
assert chain.delete("B")
assert chain.traverse() == ["A", "B"]
```

`insert(index, value)` aceita índices de zero até o tamanho, inclusive. `delete(value)` remove a primeira ocorrência e retorna um booleano. `search(value)` retorna o índice da primeira ocorrência ou `-1`. `traverse()` retorna uma nova lista Python. `pop`, `dequeue` e `peek` em uma estrutura vazia geram `IndexError`, assim como um índice inválido. Todas as estruturas suportam até 24 elementos. Valores aceitos são `None`, booleanos, números finitos representáveis e strings de até 192 bytes na codificação JSON usada pelo trace.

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
- A reprodução padrão mantém cada evento visível por um intervalo mínimo de leitura e dá mais tempo às operações semânticas e às chamadas e retornos. A velocidade escolhida se aplica a esse ritmo. A opção **Tempo gravado** usa diretamente a diferença entre timestamps. A execução Python e os timestamps do trace são independentes desse ritmo. A navegação manual escolhe um evento imediatamente.
- Ao selecionar evento, atualizar código, inspector e visualizador de maneira coordenada.
- O replay apresenta uma cópia de leitura do código executado ao lado do visualizador em desktop. A cópia acompanha o trecho ativo com rolagem interna. O editor principal e a página preservam sua posição. No celular, os painéis aparecem em sequência.

## Biblioteca

O botão **Visualizer Library** no painel Arquivos reúne os visualizadores que já existem no aplicativo. Escolher um abre o exemplo correspondente ou seu rascunho salvo. O código executa ao acionar **Run**.

## Performance

- Usar checkpoints para reconstruir estado sem reaplicar todos os eventos desde zero.
- Evitar animações React complexas para milhares de elementos.
- Virtualizar listas grandes.
- Para arrays extensos, usar janela e zoom.
- Respeitar reduced motion.

## Visual Grammar — visão futura

Uma camada declarativa que permite associar eventos e campos do payload a representações visuais. Não executar JavaScript/Python fornecido pelo usuário. Considerar JSON com operadores permitidos e validadores. O MVP usa adaptadores escritos em TypeScript; DSL configurável fica para fase futura.
