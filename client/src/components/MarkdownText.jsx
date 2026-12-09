// Lightweight, safe Markdown-lite renderer for AI responses (code blocks, inline code, bold, lists, headings).
import { useState } from 'react';
import { CheckIcon, CopyIcon } from './Icons.jsx';

function CodeBlock({ lang, code }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="md-code-block">
      <div className="md-code-header">
        <span>{lang || 'code'}</span>
        <button type="button" className="copy-pill" onClick={copy}>
          {copied ? <CheckIcon /> : <CopyIcon />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}

function renderInline(line) {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx} className="md-inline-code">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function renderTextSegment(text, keyPrefix) {
  const lines = text.split('\n');
  const blocks = [];
  let listItems = [];
  let listOrdered = false;

  const flushList = (idx) => {
    if (!listItems.length) return;
    const Tag = listOrdered ? 'ol' : 'ul';
    blocks.push(
      <Tag key={`${keyPrefix}-list-${idx}`}>
        {listItems.map((item, i) => <li key={i}>{renderInline(item)}</li>)}
      </Tag>
    );
    listItems = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const bulletMatch = line.match(/^\s*[-*]\s+(.+)/);
    const numMatch = line.match(/^\s*\d+\.\s+(.+)/);
    const headingMatch = line.match(/^(#{1,3})\s+(.+)/);

    if (bulletMatch) {
      if (listItems.length && listOrdered) flushList(idx);
      listOrdered = false;
      listItems.push(bulletMatch[1]);
      return;
    }
    if (numMatch) {
      if (listItems.length && !listOrdered) flushList(idx);
      listOrdered = true;
      listItems.push(numMatch[1]);
      return;
    }

    flushList(idx);

    if (!line.trim()) return;
    if (headingMatch) {
      const level = headingMatch[1].length;
      const Tag = level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3';
      blocks.push(<Tag key={`${keyPrefix}-h-${idx}`}>{renderInline(headingMatch[2])}</Tag>);
    } else {
      blocks.push(<p key={`${keyPrefix}-p-${idx}`}>{renderInline(line)}</p>);
    }
  });

  flushList('end');
  return blocks;
}

export default function MarkdownText({ text = '' }) {
  const segments = String(text).split(/(```[\s\S]*?```)/g);
  return (
    <div className="md-body">
      {segments.map((seg, i) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3);
          const firstNl = inner.indexOf('\n');
          const lang = firstNl > -1 ? inner.slice(0, firstNl).trim() : '';
          const code = firstNl > -1 ? inner.slice(firstNl + 1) : inner;
          return <CodeBlock key={i} lang={lang} code={code.trimEnd()} />;
        }
        return <div key={i}>{renderTextSegment(seg, i)}</div>;
      })}
    </div>
  );
}
