import { runUserCode, type RunResult } from "@/lib/runner/core";
import type { CodeTest } from "@/content/types";

export type Graded = { label: string; passed: boolean; detail: string };

export function groupTests(tests: CodeTest[], defaultSetup = ""): { setup: string; tests: CodeTest[] }[] {
  const order: string[] = [];
  const map = new Map<string, CodeTest[]>();
  for (const test of tests) {
    if (test.type === "codeIncludes") continue;
    const setup = test.setup ?? defaultSetup;
    if (!map.has(setup)) {
      map.set(setup, []);
      order.push(setup);
    }
    map.get(setup)?.push(test);
  }
  return order.map((setup) => ({ setup, tests: map.get(setup) ?? [] }));
}

function trimLine(line: string) {
  return line.replace(/[ \t]+$/g, "");
}

export function friendlyError(err: string): string {
  if (err === "timeout" || /timed out|time limit/i.test(err)) {
    return "Check for a loop that never stops.";
  }
  const missing = err.match(/([A-Za-z_$][\w$]*) is not defined/);
  if (missing) {
    return `JavaScript doesn't know what \`${missing[1]}\` is. Check the spelling (capital letters matter!) or create it first with \`let\`.`;
  }
  if (/Assignment to constant variable|invalid assignment to const/i.test(err)) {
    return "That name was created with `const`, so it cannot change. Use `let` if you need to update it.";
  }
  if (/Unexpected token|Unexpected end of input|Invalid or unexpected token|missing \) after|Unterminated string/i.test(err)) {
    return "Check the punctuation. A quote, bracket, or brace may be missing.";
  }
  return err;
}

export function gradeTest(test: CodeTest, code: string, run: RunResult | undefined): Graded {
  if (test.type === "codeIncludes") {
    let passed = false;
    try {
      passed = new RegExp(test.pattern).test(code);
    } catch {
      passed = false;
    }
    return {
      label: test.label,
      passed,
      detail: passed ? "Found in your code." : (test.hint ?? "Your code is missing something this task needs."),
    };
  }

  if (!run) return { label: test.label, passed: false, detail: "Could not run your code." };
  if (run.error) return { label: test.label, passed: false, detail: friendlyError(run.error) };

  if (test.type === "output") {
    for (let index = 0; index < test.lines.length; index += 1) {
      const got = run.logs[index];
      const expected = test.lines[index] ?? "";
      if (got === undefined || trimLine(got) !== trimLine(expected)) {
        return {
          label: test.label,
          passed: false,
          detail: `Line ${index + 1}: expected "${expected}" but got "${got ?? ""}"`,
        };
      }
    }
    if (run.logs.length > test.lines.length) {
      const extra = test.lines.length;
      return {
        label: test.label,
        passed: false,
        detail: `Line ${extra + 1}: expected "" but got "${run.logs[extra] ?? ""}"`,
      };
    }
    return { label: test.label, passed: true, detail: "Output matches." };
  }

  if (test.type === "outputIncludes") {
    const blob = run.logs.join("\n");
    const passed = blob.includes(test.text);
    return {
      label: test.label,
      passed,
      detail: passed ? "Output includes the expected text." : `Output should include "${test.text}".`,
    };
  }

  if (test.type === "logCount") {
    const passed = run.logs.length >= test.min;
    return {
      label: test.label,
      passed,
      detail: passed ? "Enough lines were printed." : `Print at least ${test.min} lines. You printed ${run.logs.length}.`,
    };
  }

  const check = run.checks.find((item) => item.id === test.label);
  return {
    label: test.label,
    passed: Boolean(check?.ok),
    detail: check?.ok ? "Check passed." : (check?.error ?? "That check did not pass."),
  };
}

export function gradeAll(code: string, tests: CodeTest[], defaultSetup = ""): Graded[] {
  const groups = groupTests(tests, defaultSetup);
  const runs = new Map<string, RunResult>();
  for (const group of groups) {
    const checks: { id: string; expr: string }[] = [];
    for (const test of group.tests) {
      if (test.type === "check") checks.push({ id: test.label, expr: test.expr });
    }
    runs.set(group.setup, runUserCode(`${group.setup}\n${code}`, checks));
  }

  return tests.map((test) => {
    if (test.type === "codeIncludes") return gradeTest(test, code, undefined);
    return gradeTest(test, code, runs.get(test.setup ?? defaultSetup));
  });
}
