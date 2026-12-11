export const bubbleSort = `import origami

# Change the numbers to explore a different input.
values = [42, 17, 65, 8, 34, 51, 23, 12]

def bubble_sort(items):
    for end in range(len(items) - 1, 0, -1):
        for left in range(end):
            right = left + 1
            if origami.compare("values", items, left, right):
                origami.swap("values", items, left, right)
    return items

print(bubble_sort(values))
`;

export const examples = {
  bubble: { file: 'bubble_sort.py', code: bubbleSort },
  stack: {
    file: 'stack.py',
    code: `from origami import Stack

history = Stack("history")
print(history.is_empty())
history.push("Home")
history.push("Docs")
history.push("Docs")
print(history.peek())
print(history.pop())
print(history.size())
`,
  },
  queue: {
    file: 'queue.py',
    code: `from origami import Queue

tickets = Queue("tickets")
print(tickets.is_empty())
tickets.enqueue("A")
tickets.enqueue("B")
tickets.enqueue("A")
print(tickets.peek())
print(tickets.dequeue())
print(tickets.size())
`,
  },
  linked_list: {
    file: 'linked_list.py',
    code: `from origami import LinkedList

playlist = LinkedList("playlist")
playlist.append("Blue")
playlist.prepend("Intro")
playlist.append("Blue")
playlist.insert(1, "Interlude")
print(playlist.search("Blue"))
playlist.delete("Blue")
print(playlist.search("Missing"))
print(playlist.traverse())
`,
  },
  factorial: {
    file: 'factorial.py',
    code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

number = 5
result = factorial(number)
print(result)
`,
  },
  insertion: {
    file: 'insertion_sort.py',
    code: `import origami

values = [14, -3, 27, 0, 8, -11, 8, 5]

def insertion_sort(items):
    for index in range(1, len(items)):
        position = index
        while position > 0:
            left = position - 1
            if not origami.compare("values", items, left, position):
                break
            origami.swap("values", items, left, position)
            position -= 1
    return items

print(insertion_sort(values))
`,
  },
  quicksort: {
    file: 'quick_sort.py',
    code: `import origami

values = [31, 9, 42, 5, 17, 54, 22, 11, 2]

def partition(items, first, last):
    boundary = first
    for index in range(first, last):
        if not origami.compare("values", items, index, last):
            if index != boundary:
                origami.swap("values", items, index, boundary)
            boundary += 1
    if boundary != last:
        origami.swap("values", items, boundary, last)
    return boundary

def quick_sort(items, first, last):
    if first < last:
        pivot = partition(items, first, last)
        quick_sort(items, first, pivot - 1)
        quick_sort(items, pivot + 1, last)
    return items

print(quick_sort(values, 0, len(values) - 1))
`,
  },
  breadthFirst: {
    file: 'breadth_first_search.py',
    code: `from collections import deque

graph = {
    0: [1, 2],
    1: [0, 3, 4],
    2: [0, 4],
    3: [1, 5],
    4: [1, 2, 5],
    5: [3, 4],
}

def breadth_first(graph, start):
    seen = {start}
    queue = deque([start])
    visited = []
    while queue:
        node = queue.popleft()
        visited.append(node)
        for neighbor in graph[node]:
            if neighbor not in seen:
                seen.add(neighbor)
                queue.append(neighbor)
    return visited

visited = breadth_first(graph, 0)
print(visited)
`,
  },
};

export type Example = keyof typeof examples;
