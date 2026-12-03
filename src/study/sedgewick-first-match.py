# SPDX-License-Identifier: GPL-3.0-only
# Adapted from Samuel Lair's Ex10.java at revision
# 7ade7f51594a3002124cc71a52b06b52a5837fcc of lair001/sedgewick-algs4.

def first_match(key, values):
    """Return the first matching index in a nonempty ascending list."""
    low = 0
    high = len(values) - 1
    while low < high:
        middle = low + (high - low) // 2
        if key > values[middle]:
            low = middle + 1
        else:
            high = middle
    return low if values[low] == key else -1


def is_java_int(value):
    return type(value) is int and -(2**31) <= value <= 2**31 - 1


def bounded_first_match(record):
    """Validate the lesson's JSON input before entering the binary search."""
    if not isinstance(record, dict) or record.keys() != {"key", "values"}:
        raise ValueError("Provide an object with key and values fields.")
    key, values = record["key"], record["values"]
    if not isinstance(values, list) or not 1 <= len(values) <= 128:
        raise ValueError("Provide a nonempty list of at most 128 values.")
    if not is_java_int(key) or not all(is_java_int(value) for value in values):
        raise ValueError("The key and every value must be signed 32-bit integers.")
    if any(values[index] > values[index + 1] for index in range(len(values) - 1)):
        raise ValueError("Sort the values in ascending order before searching.")
    return first_match(key, values)
