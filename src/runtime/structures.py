from collections import deque

_structure_ids = itertools.count(1)
_item_ids = itertools.count(1)
_CAPACITY = _limits["structureCapacity"]


def _valid_element(value):
    kind = type(value)
    return (
        value is None or kind is bool
        or (kind is int and value.bit_length() <= 53)
        or (kind is float and math.isfinite(value))
        or (kind is str and len(value) <= _limits["structureValueBytes"]
            and len(encode(value)) <= _limits["structureValueBytes"])
    )


class _Item:
    __slots__ = ("id", "value", "next")

    def __init__(self, value):
        self.id = next(_item_ids)
        self.value = value
        self.next = None


class _Structure:
    _linked = False

    def __init__(self, name):
        name = self._kind if name is None else name
        if type(name) is not str or not 1 <= len(name) <= 48:
            raise ValueError("Use a structure name of 1 to 48 characters.")
        self._id = next(_structure_ids)
        self._name = name
        self._record("create")

    def _item_data(self, item):
        data = {"id": item.id, "value": item.value}
        if self._linked:
            data["next"] = item.next.id if item.next else None
        return data

    def _record(self, operation, *, status="ok", affected=(), changes=(), **details):
        frame = user_frame(sys._getframe(1))
        variables = snapshot(frame) if frame else {"locals": {}, "omitted": False}
        emit(self._kind + "." + operation, {
            **variables, "collectionId": self._id, "label": self._name, "status": status,
            "items": [self._item_data(item) for item in self._items()],
            "affected": list(affected), "changes": list(changes), **details,
        }, frame)

    def _check_element(self, operation, value):
        if not _valid_element(value):
            self._record(operation, status="invalidValue")
            raise ValueError("Use None, a boolean, a finite safe number, or a short string.")

    def _check_capacity(self, operation, value):
        if len(self._items()) >= _CAPACITY:
            self._record(operation, status="capacity", argument=value)
            raise OverflowError("The structure has reached its capacity.")


class _Linear(_Structure):
    def _add(self, operation, value):
        self._check_element(operation, value)
        self._check_capacity(operation, value)
        item = _Item(value)
        self._items().append(item)
        self._record(operation, affected=(item.id,), argument=value)

    def _read_end(self, operation, remove):
        nodes = self._items()
        if not nodes:
            self._record(operation, status="empty")
            raise IndexError(operation + " on an empty " + self._kind)
        index = len(nodes) - 1 if self._kind == "stack" else 0
        item = nodes[index]
        details = {"result": item.value}
        if remove:
            self._remove_end()
            details["removed"] = {**self._item_data(item), "index": index}
        self._record(operation, affected=(item.id,), **details)
        return item.value

    def peek(self):
        return self._read_end("peek", False)

    def size(self):
        result = len(self._items())
        self._record("size", result=result)
        return result

    def is_empty(self):
        result = not self._items()
        self._record("is_empty", result=result)
        return result


class Stack(_Linear):
    _kind = "stack"

    def __init__(self, name=None):
        self._data = []
        super().__init__(name)

    def _items(self):
        return self._data

    def _remove_end(self):
        self._data.pop()

    def push(self, value):
        self._add("push", value)

    def pop(self):
        return self._read_end("pop", True)


class Queue(_Linear):
    _kind = "queue"

    def __init__(self, name=None):
        self._data = deque()
        super().__init__(name)

    def _items(self):
        return self._data

    def _remove_end(self):
        self._data.popleft()

    def enqueue(self, value):
        self._add("enqueue", value)

    def dequeue(self):
        return self._read_end("dequeue", True)


class LinkedList(_Structure):
    _kind = "linked_list"
    _linked = True

    def __init__(self, name=None):
        self._head = None
        super().__init__(name)

    def _items(self):
        items = []
        node = self._head
        while node is not None and len(items) < _CAPACITY:
            items.append(node)
            node = node.next
        return items

    def _links(self):
        return {
            None: self._head.id if self._head else None,
            **{item.id: item.next.id if item.next else None for item in self._items()},
        }

    def _changes(self, before):
        return [
            {"from": source, "before": before.get(source), "after": target}
            for source, target in self._links().items() if before.get(source) != target
        ]

    def _insert(self, operation, index, value):
        items = self._items()
        if type(index) is not int or not 0 <= index <= len(items):
            details = {"index": index} if type(index) is int and index.bit_length() <= 53 else {}
            self._record(operation, status="invalidIndex", **details)
            raise IndexError("Insert index out of range.")
        self._check_element(operation, value)
        self._check_capacity(operation, value)
        before = self._links()
        item = _Item(value)
        item.next = items[index] if index < len(items) else None
        if index == 0:
            self._head = item
        else:
            items[index - 1].next = item
        self._record(operation, affected=(item.id,), index=index, argument=value, changes=self._changes(before))

    def append(self, value):
        self._insert("append", len(self._items()), value)

    def prepend(self, value):
        self._insert("prepend", 0, value)

    def insert(self, index, value):
        self._insert("insert", index, value)

    def _find(self, value):
        visited = []
        node = self._head
        while node is not None and len(visited) < _CAPACITY:
            index = len(visited)
            visited.append(node.id)
            if node.value == value:
                return index, visited
            node = node.next
        return -1, visited

    def delete(self, value):
        self._check_element("delete", value)
        index, visited = self._find(value)
        if index < 0:
            self._record("delete", status="notFound", affected=visited, argument=value, result=False)
            return False
        before = self._links()
        items = self._items()
        item = items[index]
        if index == 0:
            self._head = item.next
        else:
            items[index - 1].next = item.next
        self._record("delete", affected=visited, index=index, argument=value, result=True,
                     removed={**self._item_data(item), "index": index}, changes=self._changes(before))
        return True

    def search(self, value):
        self._check_element("search", value)
        index, visited = self._find(value)
        self._record("search", status="ok" if index >= 0 else "notFound", affected=visited,
                     argument=value, result=index)
        return index

    def traverse(self):
        items = self._items()
        self._record("traverse", affected=[item.id for item in items])
        return [item.value for item in items]


def structured_values(value):
    kind = type(value)
    if kind is Stack or kind is Queue or kind is LinkedList:
        return [item.value for item in kind._items(value)]
    return None
