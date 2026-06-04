import { useEffect, useState, useRef } from "react";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/context/AuthContext";
import { Send } from "lucide-react";

export default function ChatPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    api.get("/subjects").then(({ data }) => {
      setSubjects(data);
      if (data[0]) setActive(data[0]);
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const load = () => api.get(`/chat?subject_id=${active.id}`).then(({ data }) => setMessages(data)).catch(() => {});
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [active]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    await api.post("/chat", { subject_id: active.id, text });
    setText("");
    const { data } = await api.get(`/chat?subject_id=${active.id}`);
    setMessages(data);
  };

  return (
    <div data-testid="chat-page" className="grid grid-cols-12 gap-6 h-[calc(100vh-180px)]">
      <aside className="col-span-12 md:col-span-4 lg:col-span-3 border border-slate-200">
        <div className="px-4 py-3 border-b border-slate-200 overline">Channels</div>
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
        </div>
      </aside>

      <section className="col-span-12 md:col-span-8 lg:col-span-9 border border-slate-200 flex flex-col">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <div className="overline">Subject channel</div>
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
          {messages.length === 0 && active && (
            <div className="text-center text-slate-400 text-sm py-12">No messages yet. Be the first to say hi 👋</div>
          )}
        </div>
        <form onSubmit={send} className="border-t border-slate-200 p-3 flex gap-2 bg-white" data-testid="chat-form">
          <input
            data-testid="chat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={active ? `Message #${active.code}` : "Select a channel"}
            disabled={!active}
            className="flex-1 px-3 py-2 border border-slate-200 text-sm focus:outline-none focus:border-[#002FA7]"
          />
          <button
            data-testid="chat-send-btn"
            type="submit"
            disabled={!active || !text.trim()}
            className="px-4 bg-[#002FA7] text-white hover:bg-[#002480] disabled:opacity-50"
          >
            <Send size={16} />
          </button>
        </form>
      </section>
    </div>
  );
}
