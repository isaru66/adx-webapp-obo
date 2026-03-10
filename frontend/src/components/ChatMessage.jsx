import React, { useState } from 'react';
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

function CodeBlock({ language, children }) {
  const [copied, setCopied] = useState(false);
  const code = String(children).replace(/\n$/, '');

  // Render as an interactive chart if the AI tagged it as chart data
  if (CHART_LANGUAGES.has(language)) {
    try {
      const spec = JSON.parse(code);
      return <ChartRenderer spec={spec} />;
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

/**
 * Renders a single chat message bubble for either user or AI.
 * AI messages use react-markdown (GFM) with syntax-highlighted code blocks.
 */
function ChatMessage({ role, content, isStreaming }) {
  const isUser = role === 'user';

  return (
    <div className={`chat-message ${isUser ? 'chat-message--user' : 'chat-message--assistant'}`}>
      <div className="chat-message__avatar">{isUser ? '👤' : '🤖'}</div>
      <div className="chat-message__bubble">
        {isUser ? (
          <p>{content}</p>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ node, inline, className, children, ...props }) {
                const language = (className || '').replace('language-', '');
                return inline ? (
                  <code className="chat-inline-code" {...props}>{children}</code>
                ) : (
                  <CodeBlock language={language}>{children}</CodeBlock>
                );
              },
            }}
          >
            {content}
          </ReactMarkdown>
        )}
        {isStreaming && <span className="chat-message__cursor">▍</span>}
      </div>
    </div>
  );
}

export default ChatMessage;
