#!/usr/bin/env python3
"""Print realtime visit lines from the backend slog output, one line each."""

import json
import re
import sys
import time

FIELD = re.compile(r'([A-Za-z0-9_.-]+)=("(?:[^"\\]|\\.)*"|\S+)')


def clean(value):
    if not value:
        return "-"
    if value.startswith('"') and value.endswith('"'):
        try:
            value = json.loads(value)
        except ValueError:
            value = value[1:-1]
    return value or "-"


def main():
    for line in sys.stdin:
        if "msg=visit" not in line:
            continue

        fields = dict(FIELD.findall(line))
        clock = time.strftime("%H:%M:%S")
        ip = clean(fields.get("ip"))
        page = clean(fields.get("page"))
        device = clean(fields.get("device"))
        os_name = clean(fields.get("os"))
        browser = clean(fields.get("browser"))
        model = clean(fields.get("model"))
        location = clean(fields.get("location"))

        label = f"{device}/{os_name}/{browser}"
        if model != "-":
            label += f" ({model})"

        print(f"{clock}  {ip}  {page}  {label}  {location}")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
