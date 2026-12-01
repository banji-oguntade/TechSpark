export type TestBase = { label: string; setup?: string };

export type CodeTest =
  | (TestBase & { type: "output"; lines: string[] })
  | (TestBase & { type: "outputIncludes"; text: string })
  | (TestBase & { type: "logCount"; min: number })
  | (TestBase & { type: "check"; expr: string })
  | { type: "codeIncludes"; label: string; pattern: string; hint?: string };

export type ExplainStep = { kind: "explain"; id: string; title: string; body: string };
export type PredictStep = {
  kind: "predict";
  id: string;
  title: string;
  prompt: string;
  code: string;
  options: string[];
  answer: number;
  explanation: string;
};
export type CodeStep = {
  kind: "code";
  id: string;
  title: string;
  prompt: string;
  setup?: string;
  starter: string;
  tests: CodeTest[];
  hints: string[];
  solution: string;
};

export type Step = ExplainStep | PredictStep | CodeStep;

export type Lesson = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  xp: number;
  boss?: boolean;
  steps: Step[];
};

export type Unit = {
  id: string;
  number: number;
  title: string;
  concept: string;
  description: string;
  lessons: Lesson[];
};
