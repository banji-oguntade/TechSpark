export type CheckRequest = { id: string; expr: string };

export type RunResult = {
  logs: string[];
  checks: { id: string; ok: boolean; error?: string }[];
  error?: string;
};

export function runUserCode(code: string, checks: CheckRequest[]): RunResult {
  const logs: string[] = [];

  function formatValue(value: unknown, nested: boolean): string {
    if (typeof value === "string") {
      if (!nested) return value;
      return "'" + value.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
    }
    if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
      return String(value);
    }
    if (value === null) return "null";
    if (value === undefined) return "undefined";
    if (typeof value === "function") return "[Function]";
    if (Object.prototype.toString.call(value) === "[object Array]") {
      const list = value as unknown[];
      const items: string[] = [];
      for (let i = 0; i < list.length; i++) items.push(formatValue(list[i], true));
      return "[" + items.join(", ") + "]";
    }
    if (typeof value === "object") {
      const record = value as Record<string, unknown>;
      const keys = Object.keys(record);
      const parts: string[] = [];
      for (let k = 0; k < keys.length; k++) parts.push(keys[k] + ": " + formatValue(record[keys[k]], true));
      return "{ " + parts.join(", ") + " }";
    }
    return String(value);
  }

  function write(args: ArrayLike<unknown>) {
    if (logs.length >= 300) return;
    const pieces: string[] = [];
    for (let i = 0; i < args.length; i++) pieces.push(formatValue(args[i], false));
    logs.push(pieces.join(" "));
  }

  const fakeConsole = {
    log: (...args: unknown[]) => write(args),
    info: (...args: unknown[]) => write(args),
    warn: (...args: unknown[]) => write(args),
    error: (...args: unknown[]) => write(args),
    debug: (...args: unknown[]) => write(args),
  };

  let snippets = "";
  for (let c = 0; c < checks.length; c++) {
    const id = JSON.stringify(checks[c]?.id ?? "");
    const expr = checks[c]?.expr ?? "false";
    snippets +=
      "try { __checkResults.push({ id: " +
      id +
      ", ok: !!(" +
      expr +
      ") }); } catch (e) { __checkResults.push({ id: " +
      id +
      ", ok: false, error: e && e.message ? String(e.message) : String(e) }); }\n";
  }

  const body = '"use strict";\n' + code + "\nvar __checkResults = [];\n" + snippets + "return __checkResults;";

  try {
    const fn = new Function(
      "console",
      "__logs",
      "fetch",
      "XMLHttpRequest",
      "importScripts",
      "WebSocket",
      "postMessage",
      "self",
      "globalThis",
      "indexedDB",
      "caches",
      body,
    );
    const checkResults = fn(
      fakeConsole,
      logs,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ) as RunResult["checks"];
    return { logs, checks: checkResults };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { logs, checks: [], error: message };
  }
}
