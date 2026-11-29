import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../api/api";

type Message = { role: "user" | "assistant"; content: string };
type ModelsResponse = { models: string[]; default_model: string; configured: boolean };
type ChatResponse = { reply: string; model: string };

function readableModel(model: string) {
  return model.replace("gemini-", "Gemini ").replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function ChatBox() {
  const [open, setOpen] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [model, setModel] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get<ModelsResponse>("/api/v1/chat/models")
      .then(({ data }) => {
        setModels(data.models);
        setModel(data.default_model && data.models.includes(data.default_model) ? data.default_model : data.models[0] ?? "");
        setConfigured(data.configured);
      })
      .catch(() => setError("Could not connect to the chat service."));
  }, []);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, busy, open]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy || !model) return;
    const nextMessages: Message[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post<ChatResponse>("/api/v1/chat", { messages: nextMessages, model }, { timeout: 90000 });
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
    } catch (err: unknown) {
      const message = typeof err === "object" && err !== null && "response" in err
        ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
        : undefined;
      setError(message ?? "The reply could not be generated. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button className="chat-launcher" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close Gemini chat" : "Open Gemini chat"}>
        <span aria-hidden="true">{open ? "×" : "✦"}</span>{open ? "Close chat" : "Ask Gemini"}
      </button>
      {open && <section className="chat-panel" aria-label="Gemini chat">
        <header className="chat-header">
          <div><span className="chat-kicker">NexusNotify assistant</span><h2>Chat with Gemini</h2></div>
          <button className="chat-close" type="button" onClick={() => setOpen(false)} aria-label="Close chat">×</button>
        </header>
        <div className="chat-model-row">
          <label htmlFor="chat-model">Model</label>
          <select id="chat-model" value={model} onChange={(event) => setModel(event.target.value)} disabled={!models.length || busy}>
            {models.map((item) => <option key={item} value={item}>{readableModel(item)}</option>)}
          </select>
        </div>
        <div className="chat-messages" aria-live="polite">
          {messages.length === 0 && <div className="chat-empty"><span>✦</span><p>Ask a question or explore how NexusNotify works.</p></div>}
          {messages.map((message, index) => <div className={`chat-message chat-message-${message.role}`} key={`${index}-${message.role}`}>
            <span className="chat-role">{message.role === "user" ? "You" : "Gemini"}</span><p>{message.content}</p>
          </div>)}
          {busy && <div className="chat-typing">Gemini is thinking…</div>}
          {!configured && configured !== null && <p className="chat-hint">Add GEMINI_API_KEY to the backend environment to enable replies.</p>}
          {error && <p className="chat-error" role="alert">{error}</p>}
          <div ref={endRef} />
        </div>
        <form className="chat-compose" onSubmit={submit}>
          <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Message Gemini…" rows={2} maxLength={12000} disabled={busy || !configured} aria-label="Message Gemini" onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
          <button type="submit" disabled={busy || !draft.trim() || !configured} aria-label="Send message">↑</button>
          <span>Enter to send · Shift+Enter for a new line</span>
        </form>
      </section>}
    </>
  );
}
