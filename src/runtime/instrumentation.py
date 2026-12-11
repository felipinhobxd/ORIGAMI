import io
import itertools
import json
import math
import sys
import time
from functools import lru_cache
from types import ModuleType

_config = json.loads(origami_config)
_file = _config["file"]
_limits = _config["limits"]
_started = time.perf_counter()
_seq = 0
_output_bytes = 0
_stop_reason = None


class CaptureLimit(BaseException):
    pass


def stop(reason):
    global _stop_reason
    _stop_reason = _stop_reason or reason
    raise CaptureLimit()


def encode(value):
    return json.dumps(value, ensure_ascii=True, separators=(",", ":"), allow_nan=False)


def describe(value, budget, depth=0, seen=()):
    budget[0] -= 16
    if budget[0] <= 0:
        return {"kind": "truncated"}
    kind = type(value)
    if value is None or kind is bool:
        return value
    if kind is int:
        return value if value.bit_length() <= 53 else {"kind": "unsupported"}
    if kind is float:
        return value if math.isfinite(value) else {"kind": "unsupported"}
    if kind is str:
        if len(value) <= 512:
            cost = len(encode(value))
            if cost <= budget[0]:
                budget[0] -= cost
                return value
        return {"kind": "truncated"}
    captured = structured_values(value)
    if captured is not None:
        value, kind = captured, list
    if kind not in (list, tuple, dict):
        return {"kind": "unsupported"}
    if id(value) in seen:
        return {"kind": "reference"}
    if depth >= _limits["depth"] or len(value) > _limits["items"]:
        return {"kind": "truncated"}
    seen = (*seen, id(value))
    if kind is dict:
        if any(not (type(k) in (str, int, float, bool) or k is None) for k in value):
            return {"kind": "unsupported"}
        return {"kind": "dict", "entries": [
            [describe(k, budget, depth + 1, seen), describe(v, budget, depth + 1, seen)]
            for k, v in value.items()
        ]}
    return [describe(item, budget, depth + 1, seen) for item in value]


def snapshot(frame):
    values = {}
    budget = [_limits["snapshotBytes"]]
    omitted = False
    for index, (key, value) in enumerate(itertools.islice(frame.f_locals.items(), _limits["items"] + 1)):
        if index == _limits["items"] or budget[0] <= 0:
            omitted = True
            break
        if key.startswith("__") or type(value) is ModuleType:
            continue
        if len(key) > 120:
            omitted = True
            continue
        budget[0] -= len(encode(key)) + 8
        values[key] = describe(value, budget)
    return {"locals": values, "omitted": omitted}


def user_frame(frame):
    for _ in range(24):
        if frame is None or frame.f_code.co_filename == _file:
            return frame
        frame = frame.f_back
    return None


@lru_cache(maxsize=64)
def source_positions(code):
    return tuple(code.co_positions())


def source_at(frame):
    line = frame.f_lineno
    location = {"file": _file, "line": line}
    # Pyodide's CPython uses two-byte code units. f_lasti is a byte offset,
    # while co_positions includes one entry per code unit, including caches.
    offset = frame.f_lasti // 2
    positions = source_positions(frame.f_code)
    if 0 <= offset < len(positions):
        start, end, column, end_column = positions[offset]
        if start == line and None not in (end, column, end_column) and (
            end > line or (end == line and end_column > column)
        ):
            location["range"] = {"column": column, "endLine": end, "endColumn": end_column}
    return location


def emit(kind, payload, frame=None, location=None, terminal=False):
    global _seq
    if not terminal and (_stop_reason or _seq >= _config["maxEvents"]):
        stop("events")
    event = {
        "schemaVersion": 1, "runId": _config["requestId"], "seq": _seq,
        "timeMs": (time.perf_counter() - _started) * 1000,
        "type": kind, "scope": [], "payload": payload,
    }
    if frame is not None:
        if frame.f_lineno > 0:
            event["source"] = source_at(frame)
        names = []
        for _ in range(_limits["scopes"]):
            if frame is None or frame.f_code.co_filename != _file:
                break
            names.append(frame.f_code.co_name[:120])
            frame = frame.f_back
        event["scope"] = names[::-1]
    if location:
        event["source"] = location
    raw = encode(event)
    if len(raw) > _limits["eventBytes"]:
        stop("payload")
    origami_record(raw)
    _seq += 1


def error_details(error, tb):
    locations = []
    for _ in range(64):
        if tb is None:
            break
        if tb.tb_frame.f_code.co_filename == _file:
            locations.append({"file": _file, "line": tb.tb_lineno})
        tb = tb.tb_next
    name = type.__getattribute__(type(error), "__name__")[:120]
    args = BaseException.args.__get__(error)
    message = args[0][:480] if args and type(args[0]) is str else ""
    if type(error) in (SyntaxError, IndentationError, TabError) and error.lineno:
        locations.append({"file": _file, "line": error.lineno})
    return {"name": name, "message": message, "traceback": locations[-_limits["scopes"]:]}


def trace(frame, kind, arg):
    if frame.f_code.co_filename != _file:
        return None
    if kind in ("call", "line", "return", "exception"):
        payload = snapshot(frame)
        if kind == "exception":
            payload["exception"] = error_details(arg[1], arg[2])
        emit("execution." + kind, payload, frame)
    return trace


def operation(collection_id, values, left, right):
    if type(collection_id) is not str or not 1 <= len(collection_id) <= 120:
        raise ValueError("The collection name must have between 1 and 120 characters.")
    if type(values) is not list or len(values) > _limits["items"] or any(
        not ((type(x) is int and x.bit_length() <= 53) or (type(x) is float and math.isfinite(x)))
        for x in values
    ):
        raise ValueError("Use a list of up to 24 representable finite numbers.")
    if type(left) is not int or type(right) is not int or left == right or not (
        0 <= left < len(values) and 0 <= right < len(values)
    ):
        raise IndexError("The operation requires two distinct, valid indices.")
    return {
        "collectionId": collection_id, "leftIndex": left, "rightIndex": right,
        "values": values,
    }


def compare(collection_id, values, left, right):
    payload = operation(collection_id, values, left, right)
    a, b = values[left], values[right]
    greater = a > b
    frame = user_frame(sys._getframe(1))
    observed = snapshot(frame) if frame else {"locals": {}, "omitted": False}
    emit("algorithm.compare", {**payload, **observed, "operands": [a, b], "greater": greater}, frame)
    return greater


def swap(collection_id, values, left, right):
    payload = operation(collection_id, values, left, right)
    a, b = values[left], values[right]
    values[left], values[right] = b, a
    frame = user_frame(sys._getframe(1))
    observed = snapshot(frame) if frame else {"locals": {}, "omitted": False}
    emit("algorithm.swap", {**payload, **observed, "before": [a, b], "after": [b, a]}, frame)


class Output(io.TextIOBase):
    def __init__(self, kind):
        self.kind = kind

    def write(self, text):
        global _output_bytes
        if not isinstance(text, str):
            raise TypeError("Output must be text.")
        if _stop_reason:
            stop(_stop_reason)
        frame = user_frame(sys._getframe(1))
        offset = 0
        while offset < len(text):
            available = _config["maxOutputBytes"] - _output_bytes
            if not available:
                stop("output")
            # Keep each JSON event small even when every character needs escaping.
            raw = text[offset:offset + min(480, available)].encode("utf-8", "replace")
            chunk = raw[:available].decode("utf-8", "ignore")
            if chunk:
                emit(self.kind, {"text": chunk}, frame)
                _output_bytes += len(chunk.encode("utf-8"))
                offset += len(chunk)
            if len(raw) > available:
                stop("output")
        return len(text)


exec(compile(origami_structures, "<origami structures>", "exec"))
api = ModuleType("origami")
api.compare = compare
api.swap = swap
api.Stack = Stack
api.Queue = Queue
api.LinkedList = LinkedList
sys.modules["origami"] = api
old_stdout, old_stderr = sys.stdout, sys.stderr
status, details, location = "completed", {}, None
try:
    emit("execution.started", {})
    sys.stdout, sys.stderr = Output("output.stdout"), Output("output.stderr")
    program = compile(origami_code, _file, "exec")
    sys.settrace(trace)
    exec(program, {"__name__": "__main__", "__file__": _file})
except CaptureLimit:
    pass
except BaseException as error:
    sys.settrace(None)
    status, details = "failed", error_details(error, error.__traceback__)
    location = details["traceback"][-1] if details["traceback"] else None
finally:
    sys.settrace(None)
    sys.stdout, sys.stderr = old_stdout, old_stderr

if _stop_reason:
    status, details, location = "truncated", {"reason": _stop_reason}, None
emit("execution." + status, details, location=location, terminal=True)
