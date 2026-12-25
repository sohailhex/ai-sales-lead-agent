'use client';

import { useChat } from '@ai-sdk/react';
import { useEffect, useRef, useState } from 'react';

export function Chat() {
  const { messages, sendMessage, status, error } = useChat();
  const [input, setInput] = useState('');
  const busy = status === 'submitted' || status === 'streaming';
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, busy]);

  return (
    <section className="card">
      <div className="log" ref={log} aria-live="polite">
        <div className="bubble">Hi! Ask me about our services, or tell me what you want to improve.</div>
        {messages.map((message) => {
          const text = message.parts.map((p) => (p.type === 'text' ? p.text : '')).join('');
          return text ? (
            <div key={message.id} className={`bubble ${message.role}`}>
              {text}
            </div>
          ) : null;
        })}
        {busy && <div className="muted">Working…</div>}
      </div>
      {error && <p className="error">Sorry, something went wrong. Please try again.</p>}
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          if (!input.trim() || busy) return;
          sendMessage({ text: input });
          setInput('');
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message"
          aria-label="Your message"
          maxLength={1000}
        />
        <button disabled={busy || !input.trim()}>Send</button>
      </form>
    </section>
  );
}
