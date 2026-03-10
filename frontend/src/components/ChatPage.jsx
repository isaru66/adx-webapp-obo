import React, { useState, useRef, useEffect } from "react";
import { useMsal } from "@azure/msal-react";
import ChatMessage from "./ChatMessage";
import { sendMessage } from "../services/chatService";
import "./ChatPage.css";

function ChatPage() {
  const { instance, accounts } = useMsal();
  const account = accounts[0] || null;

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [toolStatus, setToolStatus] = useState("");
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to the bottom on new content
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, toolStatus]);

  const handleSend = async (overrideText) => {
    const text = (overrideText || input).trim();
    if (!text || isStreaming) return;

    setError("");
    setToolStatus("");

    const userMessage = { role: "user", content: text };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsStreaming(true);

    // Placeholder for the AI reply that we'll stream into
    const assistantIndex = updatedMessages.length;
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    const onChunk = (event) => {
      if (event.type === "text_delta") {
        setMessages((prev) => {
          const updated = [...prev];
          updated[assistantIndex] = {
            ...updated[assistantIndex],
            content: updated[assistantIndex].content + event.text,
          };
          return updated;
        });
        setToolStatus("");
      } else if (event.type === "tool_status") {
        setToolStatus(event.message);
      } else if (event.type === "error") {
        setError(event.message);
      }
    };

    const onDone = () => {
      setIsStreaming(false);
      setToolStatus("");
      inputRef.current?.focus();
    };

    const onError = (msg) => {
      setError(msg);
      setIsStreaming(false);
      setToolStatus("");
      // Remove the empty assistant placeholder on error
      setMessages((prev) =>
        prev.filter((_, i) => i !== assistantIndex || prev[i].content),
      );
    };

    await sendMessage(
      updatedMessages,
      onChunk,
      onDone,
      onError,
      instance,
      account,
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    if (!isStreaming) {
      setMessages([]);
      setError("");
      setToolStatus("");
    }
  };

  const handleSampleClick = (text) => {
    if (isStreaming) return;
    handleSend(text);
  };

  return (
    <div className="chat-page">
      <div className="chat-page__header">
        <h1>AI Chat — ADX Assistant</h1>
        <p>
          Ask questions about your Azure Data Explorer data in natural language.
        </p>
        {messages.length > 0 && (
          <button
            className="chat-page__clear-btn"
            onClick={handleClear}
            disabled={isStreaming}
          >
            Clear conversation
          </button>
        )}
      </div>

      <div className="chat-page__messages">
        {messages.length === 0 && (
          <div className="chat-page__empty">
            <img
              src="/Azure-Data-Explorer.svg"
              alt="Azure Data Explorer"
              className="chat-page__icon"
            />
            <p>Start a conversation! Try:</p>
            <div className="chat-page__suggestions">
              {[
                "What are the top resource groups by cost last month?",
                "Find any unusual cost spikes or anomalies in the last 30 days",
                "Show monthly billed and effective cost trends for the last 12 months",
                "What are the top resource types by cost last month?",
                "Give me top spending resources and why it increased and how to reduce cost",
              ].map((prompt) => (
                <button
                  key={prompt}
                  className="chat-page__suggestion-btn"
                  onClick={() => handleSampleClick(prompt)}
                  disabled={isStreaming}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatMessage
            key={i}
            role={msg.role}
            content={msg.content}
            isStreaming={
              isStreaming &&
              i === messages.length - 1 &&
              msg.role === "assistant"
            }
          />
        ))}

        {toolStatus && (
          <div className="chat-page__tool-status">
            <span className="chat-page__spinner" /> {toolStatus}
          </div>
        )}

        {error && <div className="chat-page__error">⚠️ {error}</div>}

        <div ref={bottomRef} />
      </div>

      <div className="chat-page__input-area">
        <textarea
          ref={inputRef}
          className="chat-page__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your data... (Enter to send, Shift+Enter for newline)"
          rows={2}
          disabled={isStreaming}
        />
        <button
          className="chat-page__send-btn"
          onClick={handleSend}
          disabled={!input.trim() || isStreaming}
        >
          {isStreaming ? "…" : "➤"}
        </button>
      </div>
    </div>
  );
}

export default ChatPage;
