import type { CodeTest } from "@/content/types";
import { runUserCode, type CheckRequest, type RunResult } from "@/lib/runner/core";
import { gradeTest, groupTests, type Graded } from "@/lib/runner/grade";

function runInWorker(code: string, checks: CheckRequest[]): Promise<RunResult> {
  const source = `const runUserCode = ${runUserCode.toString()};
self.onmessage = function (event) {
  try {
    var result = runUserCode(event.data.code, event.data.checks);
    self.postMessage({ ok: true, result: result });
  } catch (error) {
    self.postMessage({ ok: false, message: error && error.message ? String(error.message) : String(error) });
  }
};`;

  const blob = new Blob([source], { type: "text/javascript" });
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url);

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ logs: [], checks: [], error: "timeout" });
    }, 2000);

    worker.onmessage = (event: MessageEvent<{ ok: boolean; result?: RunResult; message?: string }>) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      if (event.data?.ok && event.data.result) resolve(event.data.result);
      else resolve({ logs: [], checks: [], error: event.data?.message || "error" });
    };

    worker.onerror = (event) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ logs: [], checks: [], error: event.message || "error" });
    };

    worker.postMessage({ code, checks });
  });
}

export async function runAndGrade(
  code: string,
  tests: CodeTest[],
  defaultSetup = "",
): Promise<{ results: Graded[]; logs: string[]; error?: string }> {
  const groups = groupTests(tests, defaultSetup);
  if (!groups.some((group) => group.setup === defaultSetup)) {
    groups.unshift({ setup: defaultSetup, tests: [] });
  }

  const runs = new Map<string, RunResult>();
  for (const group of groups) {
    const checks: CheckRequest[] = [];
    for (const test of group.tests) {
      if (test.type === "check") checks.push({ id: test.label, expr: test.expr });
    }
    runs.set(group.setup, await runInWorker(`${group.setup}\n${code}`, checks));
  }

  const shown = runs.get(defaultSetup);
  const results = tests.map((test) => {
    if (test.type === "codeIncludes") return gradeTest(test, code, undefined);
    return gradeTest(test, code, runs.get(test.setup ?? defaultSetup));
  });

  return { results, logs: shown?.logs ?? [], error: shown?.error };
}
