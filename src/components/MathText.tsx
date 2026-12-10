import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { type: 'text'; content: string }
  | { type: 'inline-math'; content: string }
  | { type: 'block-math'; content: string };

/**
 * Splits a string into plain text, inline math ($...$), and block math ($$...$$).
 */
function parseMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  // Match $$...$$ first, then $...$ (non-greedy, allowing multiline inside $$...$$)
  const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: input.slice(lastIndex, match.index),
      });
    }
    if (match[1] !== undefined) {
      segments.push({ type: 'block-math', content: match[1].trim() });
    } else if (match[2] !== undefined) {
      segments.push({ type: 'inline-math', content: match[2].trim() });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: 'text',
      content: input.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Renders lightweight inline formatting (**bold**, *italic*, and newlines) inside plain text segments.
 */
function renderFormattedText(text: string, keyPrefix: string): React.ReactNode[] {
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) {
      nodes.push(<br key={`${keyPrefix}-br-${lineIdx}`} />);
    }
    // Parse **bold** and *italic*
    const tokenRegex = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
    let lastIdx = 0;
    let tokenMatch: RegExpExecArray | null;
    let partIdx = 0;

    while ((tokenMatch = tokenRegex.exec(line)) !== null) {
      if (tokenMatch.index > lastIdx) {
        nodes.push(line.slice(lastIdx, tokenMatch.index));
      }
      if (tokenMatch[1] !== undefined) {
        nodes.push(
          <strong key={`${keyPrefix}-b-${lineIdx}-${partIdx++}`} className="font-semibold text-slate-950 dark:text-white">
            {tokenMatch[1]}
          </strong>
        );
      } else if (tokenMatch[2] !== undefined) {
        nodes.push(
          <em key={`${keyPrefix}-i-${lineIdx}-${partIdx++}`} className="italic">
            {tokenMatch[2]}
          </em>
        );
      }
      lastIdx = tokenRegex.lastIndex;
    }

    if (lastIdx < line.length) {
      nodes.push(line.slice(lastIdx));
    }
  });

  return nodes;
}

export const MathText: React.FC<MathTextProps> = React.memo(({ text, className = '' }) => {
  const segments = useMemo(() => parseMathSegments(text), [text]);

  return (
    <span className={`math-text leading-relaxed break-words ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <React.Fragment key={idx}>{renderFormattedText(seg.content, `t-${idx}`)}</React.Fragment>;
        }

        if (seg.type === 'block-math') {
          const html = katex.renderToString(seg.content, {
            displayMode: true,
            throwOnError: false,
            strict: false,
          });
          return (
            <span
              key={idx}
              className="block my-2.5 w-full overflow-x-auto overflow-y-hidden py-1 text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const html = katex.renderToString(seg.content, {
          displayMode: false,
          throwOnError: false,
          strict: false,
        });
        return (
          <span
            key={idx}
            className="katex-inline align-baseline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
});

MathText.displayName = 'MathText';
