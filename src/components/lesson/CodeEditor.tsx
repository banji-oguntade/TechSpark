"use client";

import { javascript } from "@codemirror/lang-javascript";
import { Prec } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";
import { useMemo, useRef } from "react";

const theme = EditorView.theme({
  "&": {
    fontSize: "15px",
    backgroundColor: "#1e1e2e",
    color: "#fafaf9",
  },
  ".cm-content": {
    fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
    caretColor: "#fafaf9",
  },
  ".cm-gutters": {
    backgroundColor: "#1e1e2e",
    color: "#a8a29e",
    border: "none",
  },
  ".cm-activeLine": { backgroundColor: "rgba(255,255,255,0.04)" },
});

export function CodeEditor({ value, onChange, onRun }: { value: string; onChange: (value: string) => void; onRun: () => void }) {
  const onRunRef = useRef(onRun);
  onRunRef.current = onRun;

  const extensions = useMemo(
    () => [
      javascript(),
      theme,
      EditorView.lineWrapping,
      Prec.highest(
        keymap.of([
          {
            key: "Mod-Enter",
            preventDefault: true,
            run: () => {
              onRunRef.current();
              return true;
            },
          },
        ]),
      ),
    ],
    [],
  );

  return (
    <div aria-label="Code editor" data-testid="code-editor">
      <CodeMirror
        value={value}
        height="280px"
        theme="dark"
        basicSetup={{ autocompletion: false }}
        extensions={extensions}
        onChange={onChange}
      />
    </div>
  );
}
