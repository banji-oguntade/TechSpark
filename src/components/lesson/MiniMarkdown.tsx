import type { ReactNode } from "react";

function inline(text: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("`")) {
      nodes.push(
        <code key={`${key}-${index}`} className="rounded bg-line px-1 font-mono text-[0.92em]">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**")) {
      nodes.push(<strong key={`${key}-${index}`}>{token.slice(2, -2)}</strong>);
    } else {
      nodes.push(<em key={`${key}-${index}`}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function MiniMarkdown({ text }: { text: string }) {
  const chunks = text.split("```");
  const blocks: ReactNode[] = [];

  chunks.forEach((chunk, chunkIndex) => {
    if (chunkIndex % 2 === 1) {
      const code = chunk.replace(/^(js|javascript)\n/, "").replace(/\n$/, "");
      blocks.push(
        <pre key={`code-${chunkIndex}`} className="overflow-x-auto rounded-lg bg-code p-3 font-mono text-sm text-paper">
          <code>{code}</code>
        </pre>,
      );
      return;
    }

    const lines = chunk.split("\n");
    let paragraph: string[] = [];
    let list: string[] = [];

    const flushParagraph = () => {
      if (paragraph.length === 0) return;
      const value = paragraph.join(" ").trim();
      paragraph = [];
      if (!value) return;
      blocks.push(
        <p key={`p-${chunkIndex}-${blocks.length}`} className="text-sm leading-6">
          {inline(value, `p-${chunkIndex}-${blocks.length}`)}
        </p>,
      );
    };

    const flushList = () => {
      if (list.length === 0) return;
      const items = list;
      list = [];
      blocks.push(
        <ul key={`ul-${chunkIndex}-${blocks.length}`} className="list-disc space-y-1 pl-5 text-sm leading-6">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{inline(item, `li-${chunkIndex}-${itemIndex}`)}</li>
          ))}
        </ul>,
      );
    };

    for (const line of lines) {
      if (line.startsWith("- ")) {
        flushParagraph();
        list.push(line.slice(2));
        continue;
      }
      flushList();
      if (line.trim() === "") flushParagraph();
      else paragraph.push(line.trim());
    }
    flushList();
    flushParagraph();
  });

  return <div className="grid gap-3">{blocks}</div>;
}
