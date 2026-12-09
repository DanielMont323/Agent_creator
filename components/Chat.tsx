'use client';

import { useEffect, useRef, useState } from 'react';

type Msg = { role: 'user' | 'assistant'; content: string };

export type ChatProps = {
  slug: string;
  agentName: string;
  businessName: string;
  welcomeMessage: string;
  suggestedQuestions: string[];
  color: string;
  logoUrl?: string;
  onClose?: () => void; // muestra un botón para cerrar (panel en celular)
};

/** Otros componentes pueden mandar una pregunta al chat con este evento. */
export const ASK_EVENT = 'agente:preguntar';
export function askChat(text: string) {
  window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: text }));
}

export default function Chat({ slug, agentName, businessName, welcomeMessage, suggestedQuestions, color, logoUrl, onClose }: ChatProps) {
  const storageKey = `agente:${slug}`;
  const [messages, setMessages] = useState<Msg[]>([{ role: 'assistant', content: welcomeMessage }]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<(text: string) => void>(() => {});

  // Recupera la conversación si la persona recarga la página
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (saved?.conversationId && Array.isArray(saved.messages)) {
        setConversationId(saved.conversationId);
        setMessages(saved.messages);
      }
    } catch {
      /* sin almacenamiento disponible */
    }
  }, [storageKey]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
    if (!conversationId) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ conversationId, messages }));
    } catch {
      /* ignorar */
    }
  }, [messages, conversationId, storageKey]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading || locked) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, message, conversationId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      setConversationId(data.conversationId);
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }]);
      if (data.limitReached) setLocked(true);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: `Ups, hubo un problema de conexión. Intenta de nuevo. (${(e as Error).message})` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  sendRef.current = send;
  useEffect(() => {
    const onAsk = (e: Event) => sendRef.current(String((e as CustomEvent).detail || ''));
    window.addEventListener(ASK_EVENT, onAsk);
    return () => window.removeEventListener(ASK_EVENT, onAsk);
  }, []);

  function reset() {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignorar */
    }
    setConversationId(null);
    setLocked(false);
    setMessages([{ role: 'assistant', content: welcomeMessage }]);
  }

  const showSuggestions = messages.length === 1 && suggestedQuestions.length > 0;

  return (
    <div className="chat">
      <div className="chat-header" style={{ background: color }}>
        <div className="chat-avatar">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" referrerPolicy="no-referrer" />
          ) : (
            agentName.charAt(0).toUpperCase()
          )}
        </div>
        <div style={{ flex: 1 }}>
          <div className="chat-title">{agentName}</div>
          <div className="chat-sub">{businessName} · en línea</div>
        </div>
        <button
          onClick={reset}
          title="Nueva conversación"
          style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.1rem' }}
        >
          ↻
        </button>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Cerrar chat"
            style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.4rem', lineHeight: 1 }}
          >
            ×
          </button>
        )}
      </div>

      <div className="chat-body" ref={bodyRef}>
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`} style={m.role === 'user' ? { background: color } : undefined}>
            {m.content}
          </div>
        ))}
        {showSuggestions && (
          <div className="suggestions">
            {suggestedQuestions.map((q) => (
              <button key={q} className="suggestion" onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        {loading && <div className="typing">{agentName} está escribiendo…</div>}
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={locked ? 'Demo finalizada' : 'Escribe tu mensaje…'}
          disabled={locked}
          maxLength={1500}
        />
        <button type="submit" disabled={loading || locked || !input.trim()} style={{ background: color }}>
          Enviar
        </button>
      </form>
      <div className="chat-foot">Asistente virtual con IA</div>
    </div>
  );
}
