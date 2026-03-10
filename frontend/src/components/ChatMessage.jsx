import React, { useState, useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import ChartRenderer from './ChartRenderer';
import './ChatMessage.css';

// KQL/Kusto has no Prism grammar — SQL is the closest match
const LANGUAGE_MAP = { kql: 'sql', kusto: 'sql' };
const LANGUAGE_LABELS = { kql: 'KQL', kusto: 'KQL', sql: 'SQL' };
const CHART_LANGUAGES = new Set(['chart', 'chart-data', 'chart-json']);
const CHART_BLOCK_RE = /```(?:chart|chart-data|chart-json)\n([\s\S]*?)```/g;

// Memoized chart — only re-renders when spec data actually changes
const StableChart = React.memo(
  ({ spec }) => <ChartRenderer spec={spec} />,
  (prev, next) => prev.specKey === next.specKey,
);

function CodeBlock({ language, children }) {
  const [copied, setCopied] = useState(false);
  const code = String(children).replace(/\n$/, '');

  // Render as an interactive chart if the AI tagged it as chart data
  if (CHART_LANGUAGES.has(language)) {
    try {
      const spec = JSON.parse(code);
      return <StableChart spec={spec} specKey={code} />;
    } catch {
      // Fall through to normal code block if JSON is invalid
    }
  }

  const prismLang = LANGUAGE_MAP[language] || language || 'text';
  const label = LANGUAGE_LABELS[language] || language?.toUpperCase() || 'CODE';

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="code-block">
      <div className="code-block__header">
        <span className="code-block__lang">{label}</span>
        <button className="code-block__copy" onClick={handleCopy}>
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={prismLang}
        PreTag="div"
        customStyle={{ margin: 0, borderRadius: '0 0 8px 8px', fontSize: '0.85rem' }}
        wrapLongLines
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// Markdown renderer with code block support (no chart handling — charts
// are extracted and rendered separately to avoid re-render during streaming)
const markdownComponents = {
  code({ node, inline, className, children, ...props }) {
    // Detect block vs inline: block code is always wrapped in <pre><code>
    // The `inline` prop is unreliable in some react-markdown versions,
    // so also check for className (set only on fenced blocks) and parent node.
    const isBlock = !inline && (className || node?.position?.start?.line !== node?.position?.end?.line);
    const language = (className || '').replace('language-', '');
    return isBlock ? (
      <CodeBlock language={language}>{children}</CodeBlock>
    ) : (
      <code className="chat-inline-code" {...props}>{children}</code>
    );
  },
  // Intercept <pre> to avoid double-wrapping — CodeBlock already provides its own container
  pre({ children }) {
    return <>{children}</>;
  },
};
const remarkPlugins = [remarkGfm];

/**
 * Renders a single chat message bubble.
 *
 * For assistant messages, completed ```chart blocks are extracted and rendered
 * as stable, memoized components OUTSIDE ReactMarkdown. This prevents charts
 * from re-rendering on every streaming text_delta that appends to the tail.
 */
function ChatMessage({ role, content, isStreaming }) {
  const isUser = role === 'user';

  // Cache chart specs so the same chart object reference is reused across renders
  const chartCacheRef = useRef(new Map());

  // Split content into segments: [markdown, chart, markdown, chart, markdown(tail)]
  // Charts are rendered as stable memoized components; only the tail re-renders.
  const segments = useMemo(() => {
    if (isUser) return [{ type: 'md', text: content }];

    const result = [];
    let lastIndex = 0;
    CHART_BLOCK_RE.lastIndex = 0;
    let match;

    while ((match = CHART_BLOCK_RE.exec(content)) !== null) {
      // Markdown before this chart
      if (match.index > lastIndex) {
        result.push({ type: 'md', text: content.slice(lastIndex, match.index) });
      }
      // The chart block
      const jsonStr = match[1].trim();
      try {
        // Reuse cached spec object if JSON hasn't changed (stable reference)
        const cache = chartCacheRef.current;
        if (!cache.has(jsonStr)) {
          cache.set(jsonStr, JSON.parse(jsonStr));
        }
        result.push({ type: 'chart', spec: cache.get(jsonStr), key: jsonStr });
      } catch {
        // Invalid JSON — render as plain code block
        result.push({ type: 'md', text: match[0] });
      }
      lastIndex = match.index + match[0].length;
    }

    // Remaining text (the streaming tail — only this part changes)
    if (lastIndex < content.length) {
      result.push({ type: 'md', text: content.slice(lastIndex) });
    }

    if (result.length === 0) {
      result.push({ type: 'md', text: content });
    }

    return result;
  }, [content, isUser]);

  return (
    <div className={`chat-message ${isUser ? 'chat-message--user' : 'chat-message--assistant'}`}>
      <div className="chat-message__avatar">{isUser ? '👤' : <img src="/github-copilot.svg" alt="AI" className="chat-message__avatar-icon" />}</div>
      <div className="chat-message__bubble">
        {isUser ? (
          <p>{content}</p>
        ) : (
          segments.map((seg, i) =>
            seg.type === 'chart' ? (
              <StableChart key={`chart-${i}`} spec={seg.spec} specKey={seg.key} />
            ) : (
              <ReactMarkdown
                key={`md-${i}`}
                remarkPlugins={remarkPlugins}
                components={markdownComponents}
              >
                {seg.text}
              </ReactMarkdown>
            ),
          )
        )}
        {isStreaming && <span className="chat-message__cursor">▍</span>}
      </div>
    </div>
  );
}

export default React.memo(ChatMessage);

