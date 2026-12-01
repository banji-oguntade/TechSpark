"use client";

import Link from "next/link";
import { useState } from "react";
import { saveProgress, type SaveResult } from "@/app/actions/student";
import { CodeEditor } from "@/components/lesson/CodeEditor";
import { MiniMarkdown } from "@/components/lesson/MiniMarkdown";
import type { CodeStep, Lesson, PredictStep, Step } from "@/content/types";
import { friendlyError } from "@/lib/runner/grade";
import { runAndGrade } from "@/lib/runner/client";

function draftKey(slug: string, stepId: string) {
  return `techspark-draft:${slug}:${stepId}`;
}

function readDraft(slug: string, stepId: string): string | null {
  try {
    return localStorage.getItem(draftKey(slug, stepId));
  } catch {
    return null;
  }
}

function writeDraft(slug: string, stepId: string, value: string) {
  try {
    localStorage.setItem(draftKey(slug, stepId), value);
  } catch {
    // Private browsing can block storage. The editor still works.
  }
}

export function LessonPlayer({ lesson, initialStep }: { lesson: Lesson; initialStep: number }) {
  const start = Math.min(Math.max(initialStep, 0), lesson.steps.length - 1);
  const [stepIndex, setStepIndex] = useState(start);
  const [done, setDone] = useState(lesson.steps[start]?.kind === "explain");
  const [completion, setCompletion] = useState<SaveResult | null>(null);
  const [saving, setSaving] = useState(false);
  const step = lesson.steps[stepIndex];

  function move(nextIndex: number) {
    const next = lesson.steps[nextIndex];
    if (!next) return;
    setDone(next.kind === "explain");
    setStepIndex(nextIndex);
  }

  async function continueStep() {
    if (!step || !done || saving) return;
    const finishing = stepIndex >= lesson.steps.length - 1;
    const payload = {
      lessonSlug: lesson.slug,
      stepIndex: finishing ? lesson.steps.length : stepIndex + 1,
      complete: finishing,
    };
    if (finishing) {
      setSaving(true);
      const result = await saveProgress(payload);
      setSaving(false);
      if (result) setCompletion(result);
      return;
    }
    void saveProgress(payload);
    move(stepIndex + 1);
  }

  if (completion) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-10">
        <section className="card text-center" data-testid="completion">
          <div className="pop-in mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-good-soft text-3xl text-good" aria-hidden="true">
            ✓
          </div>
          <h1 className="mt-4 text-2xl font-semibold">Lesson complete</h1>
          <p className="mt-2 text-lg font-semibold text-spark" data-testid="xp-gained">
            +{completion.xpGained} XP
          </p>
          <p className="mt-1 text-sm text-muted">Level {completion.level}</p>
          <p className="text-sm text-muted">{completion.streak} day streak</p>
          {completion.leveledUp ? (
            <p className="mt-4 rounded-lg bg-spark-soft px-3 py-2 font-semibold">You reached level {completion.level}.</p>
          ) : null}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {completion.nextSlug ? (
              <Link className="btn btn-spark" href={`/learn/${completion.nextSlug}`}>
                Next lesson
              </Link>
            ) : null}
            <Link className="btn btn-ghost" href="/learn">
              Back to map
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!step) return null;

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 pb-24 pt-4">
      <div className="flex items-center gap-3">
        <Link href="/learn" aria-label="Close lesson" className="btn btn-ghost px-3">
          X
        </Link>
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {lesson.steps.map((item, index) => (
            <span
              key={item.id}
              className={`h-2 flex-1 rounded-full ${index < stepIndex ? "bg-good" : index === stepIndex ? "bg-spark" : "bg-line"}`}
            />
          ))}
        </div>
        <p className="text-sm font-semibold text-muted">
          {stepIndex + 1} / {lesson.steps.length}
        </p>
      </div>

      <div className="mt-6 flex-1">
        <StepBody
          key={step.id}
          lessonSlug={lesson.slug}
          step={step}
          stepIndex={stepIndex}
          onDone={() => setDone(true)}
        />
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-paper px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <button className="btn btn-ghost" type="button" onClick={() => move(stepIndex - 1)} disabled={stepIndex === 0}>
            Back
          </button>
          <button className="btn btn-spark" type="button" data-testid="continue" disabled={!done || saving} onClick={() => void continueStep()}>
            {stepIndex === lesson.steps.length - 1 ? "Finish lesson" : "Continue"}
          </button>
        </div>
      </div>
    </main>
  );
}

function StepBody({
  lessonSlug,
  step,
  stepIndex,
  onDone,
}: {
  lessonSlug: string;
  step: Step;
  stepIndex: number;
  onDone: () => void;
}) {
  if (step.kind === "explain") {
    return (
      <section className="card">
        <h1 className="text-2xl font-semibold">{step.title}</h1>
        <div className="mt-4">
          <MiniMarkdown text={step.body} />
        </div>
      </section>
    );
  }
  if (step.kind === "predict") return <PredictStepView step={step} onDone={onDone} />;
  return <CodeStepView lessonSlug={lessonSlug} step={step} stepIndex={stepIndex} onDone={onDone} />;
}

function PredictStepView({ step, onDone }: { step: PredictStep; onDone: () => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [wrong, setWrong] = useState(0);
  const [solved, setSolved] = useState(false);
  const revealed = wrong >= 2;
  const letters = "ABCDEFGH";

  function check() {
    if (selected === null || solved || revealed) return;
    if (selected === step.answer) {
      setSolved(true);
      onDone();
      return;
    }
    const nextWrong = wrong + 1;
    setWrong(nextWrong);
    if (nextWrong >= 2) onDone();
  }

  return (
    <section className="card">
      <h1 className="text-2xl font-semibold">{step.title}</h1>
      <p className="mt-2 text-sm">{step.prompt}</p>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-code p-3 font-mono text-sm whitespace-pre text-paper">{step.code}</pre>
      <div className="mt-4 grid gap-2">
        {step.options.map((option, index) => (
          <button
            key={option}
            type="button"
            data-testid={`predict-option-${index}`}
            className={`rounded-xl border px-3 py-3 text-left font-mono text-sm whitespace-pre ${selected === index ? "border-ink bg-spark-soft" : "border-line bg-card"}`}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            {letters[index] ?? index + 1}. {option}
          </button>
        ))}
      </div>
      <button className="btn btn-primary mt-4" type="button" data-testid="predict-check" onClick={check} disabled={selected === null || solved || revealed}>
        Check
      </button>
      <p className="mt-3 text-sm" data-testid="predict-feedback" role="status">
        {solved ? step.explanation : null}
        {!solved && wrong === 1 ? "Not quite" : null}
        {revealed ? step.explanation : null}
      </p>
    </section>
  );
}

function CodeStepView({
  lessonSlug,
  step,
  stepIndex,
  onDone,
}: {
  lessonSlug: string;
  step: CodeStep;
  stepIndex: number;
  onDone: () => void;
}) {
  const [code, setCode] = useState(() => readDraft(lessonSlug, step.id) ?? step.starter);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{ label: string; passed: boolean; detail: string }[]>([]);
  const [hints, setHints] = useState(0);
  const [failedRuns, setFailedRuns] = useState(0);
  const [running, setRunning] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  function updateCode(value: string) {
    setCode(value);
    writeDraft(lessonSlug, step.id, value);
  }

  async function run() {
    if (running) return;
    setRunning(true);
    const outcome = await runAndGrade(code, step.tests, step.setup ?? "");
    setRunning(false);
    setLogs(outcome.logs);
    setError(outcome.error ? friendlyError(outcome.error) : null);
    setResults(outcome.results);
    const passed = !outcome.error && outcome.results.every((item) => item.passed);
    if (!passed) setFailedRuns((count) => count + 1);
    if (passed) onDone();
    void saveProgress({
      lessonSlug,
      stepIndex,
      attempt: !passed,
      stepId: step.id,
      code,
      passed,
    });
  }

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="card">
        <h1 className="text-2xl font-semibold">{step.title}</h1>
        <p className="mt-2 text-sm leading-6">{step.prompt}</p>
        {step.setup ? (
          <div className="mt-4">
            <p className="eyebrow">Given</p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-line p-3 font-mono text-sm whitespace-pre">{step.setup}</pre>
          </div>
        ) : null}
        <div className="mt-4">
          <button className="btn btn-ghost" type="button" data-testid="hint" onClick={() => setHints((count) => Math.min(step.hints.length, count + 1))}>
            Get a hint
          </button>
          {step.hints.slice(0, hints).map((hint, index) => (
            <p key={hint} className="mt-2 text-sm">
              Hint {index + 1}: {hint}
            </p>
          ))}
          {hints >= step.hints.length && failedRuns >= 2 ? (
            <button className="btn btn-ghost mt-3" type="button" onClick={() => setShowSolution(true)}>
              Show a solution
            </button>
          ) : null}
          {showSolution ? <pre className="mt-3 overflow-x-auto rounded-lg bg-code p-3 font-mono text-sm whitespace-pre text-paper">{step.solution}</pre> : null}
        </div>
      </div>
      <div className="grid gap-3">
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="flex items-center justify-between bg-code px-3 py-2 text-paper">
            <p className="text-sm font-semibold">Your code</p>
            <button
              className="btn btn-ghost border-white/20 text-paper"
              type="button"
              onClick={() => updateCode(step.starter)}
            >
              Reset
            </button>
          </div>
          <CodeEditor value={code} onChange={updateCode} onRun={() => void run()} />
        </div>
        <button className="btn btn-spark" type="button" data-testid="run-check" disabled={running} onClick={() => void run()}>
          {running ? "Running..." : "Run & check"}
        </button>
        <div className="card">
          <h2 className="text-sm font-semibold">Output</h2>
          <pre className="mt-2 min-h-10 overflow-x-auto font-mono text-sm whitespace-pre" data-testid="output">
            {logs.join("\n")}
          </pre>
          {error ? (
            <p className="mt-3 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad" role="alert" data-testid="run-error">
              {error}
            </p>
          ) : null}
          {results.length > 0 ? (
            <ul className="mt-3 grid gap-2 text-sm">
              {results.map((result) => (
                <li key={result.label}>
                  {result.passed ? "Passed" : "Failed"}: {result.label}. {result.detail}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
