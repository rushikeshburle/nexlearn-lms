import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/context/AuthContext";
import { Send } from "lucide-react";

export default function ChatPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    api.get("/subjects").then(({ data }) => {
      setSubjects(data);
      if (data[0]) setActive(data[0]);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!active) return;
    // Close any existing connection
    if (wsRef.current) { try { wsRef.current.close(); } catch {} }
    setMessages([]);
    setConnected(false);

    const backend = process.env.REACT_APP_BACKEND_URL;
    const proto = backend.startsWith("https") ? "wss" : "ws";
    const url = `${proto}://${backend.replace(/^https?:\/\//, "")}/api/ws/chat/${active.id}?token=${encodeURIComponent(localStorage.getItem("nl_token") || "")}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (data.type === "history") setMessages(data.messages || []);
        else if (data.type === "message") setMessages((prev) => [...prev, data.message]);
      } catch {}
    };
    return () => { try { ws.close(); } catch {} };
  }, [active]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text }));
    setText("");
  };

  return (
    <div data-testid="chat-page" className="grid grid-cols-12 gap-6 h-[calc(100vh-180px)]">
      <aside className="col-span-12 md:col-span-4 lg:col-span-3 border border-slate-200">
        <div className="px-4 py-3 border-b border-slate-200 overline flex items-center justify-between">
          <span>Channels</span>
          <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-slate-300"}`} title={connected ? "Live" : "Offline"} />
        </div>
        <div className="overflow-y-auto">
          {subjects.map((s) => (
            <button
              key={s.id}
              data-testid={`chat-channel-${s.code}`}
              onClick={() => setActive(s)}
              className={`w-full text-left px-4 py-3 border-b border-slate-200 last:border-0 hover:bg-slate-50 transition-colors duration-200 ${active?.id === s.id ? "bg-slate-50 border-l-2 border-l-[#002FA7]" : ""}`}
            >
              <div className="font-medium text-sm">{s.name}</div>
              <div className="overline mt-0.5">Trainer · {s.trainer_name}</div>
            </button>
          ))}
          {subjects.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-slate-500">No channels available.</div>
          )}
        </div>
      </aside>

      <section className="col-span-12 md:col-span-8 lg:col-span-9 border border-slate-200 flex flex-col">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="overline">Subject channel · {connected ? "Live" : "Connecting…"}</div>
            <div className="font-display font-semibold">{active?.name || "Select a channel"}</div>
          </div>
          <div className="overline">{user?.role}</div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]" data-testid="chat-messages">
          {messages.map((m) => {
            const mine = m.user_id === user.id;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[70%] px-3 py-2 text-sm ${mine ? "bg-[#002FA7] text-white" : "bg-white border border-slate-200"}`}>
                  {!mine && (
                    <div className="overline mb-1 text-slate-500">
                      {m.user_name} · {m.user_role}
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{m.text}</div>
                  <div className={`text-[10px] mt-1 ${mine ? "text-white/70" : "text-slate-400"}`}>
                    {new Date(m.created_at).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
          {messages.length === 0 && active && connected && (
            <div className="text-center text-slate-400 text-sm py-12">No messages yet. Be the first to say hi 👋</div>
          )}
        </div>
        <form onSubmit={send} className="border-t border-slate-200 p-3 flex gap-2 bg-white" data-testid="chat-form">
          <input
            data-testid="chat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={active ? `Message #${active.code}` : "Select a channel"}
            disabled={!active || !connected}
            className="flex-1 px-3 py-2 border border-slate-200 text-sm focus:outline-none focus:border-[#002FA7]"
          />
          <button
            data-testid="chat-send-btn"
            type="submit"
            disabled={!active || !connected || !text.trim()}
            className="px-4 bg-[#002FA7] text-white hover:bg-[#002480] disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </form>
      </section>
    </div>
  );
}
