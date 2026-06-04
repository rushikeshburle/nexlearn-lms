import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/apiClient";
import { Sparkles, Send, Bot, User } from "lucide-react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

export default function AIDoubt() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState("none");
  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]); // {role, content}
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { api.get("/subjects").then(({ data }) => setSubjects(data)); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const ask = async (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setMessages((m) => [...m, { role: "user", content: q }]);
    setText("");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/ask", {
        question: q,
        subject_id: subjectId === "none" ? null : subjectId,
      });
      setMessages((m) => [...m, { role: "assistant", content: data.answer }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "assistant", content: "Sorry, the AI tutor is unavailable right now." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-testid="ai-doubt-page" className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="overline flex items-center gap-1.5"><Sparkles size={12} className="text-[#FF2400]" /> AI Tutor</div>
          <h1 className="font-display text-3xl font-bold tracking-tight mt-2">Ask your doubt</h1>
          <p className="text-sm text-slate-500 mt-1 max-w-xl">Powered by Claude Sonnet 4.5. Pick a subject for better context.</p>
        </div>
        <div className="w-56">
          <Select value={subjectId} onValueChange={setSubjectId}>
            <SelectTrigger data-testid="ai-subject-select"><SelectValue placeholder="No subject" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No subject</SelectItem>
              {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="border border-slate-200 h-[calc(100vh-330px)] flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC]" data-testid="ai-conversation">
          {messages.length === 0 && (
            <div className="text-center text-slate-400 text-sm py-16">
              Start by asking something — e.g. <em>"Explain Python decorators with an example."</em>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <div className="w-8 h-8 grid place-items-center bg-[#002FA7] text-white shrink-0"><Bot size={16} /></div>
              )}
              <div className={`max-w-[75%] px-3 py-2 text-sm whitespace-pre-wrap ${m.role === "user" ? "bg-[#002FA7] text-white" : "bg-white border border-slate-200"}`}>
                {m.content}
              </div>
              {m.role === "user" && (
                <div className="w-8 h-8 grid place-items-center bg-slate-900 text-white shrink-0"><User size={16} /></div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex gap-3 justify-start" data-testid="ai-loading">
              <div className="w-8 h-8 grid place-items-center bg-[#002FA7] text-white"><Bot size={16} /></div>
              <div className="px-3 py-2 bg-white border border-slate-200 text-sm">
                <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 bg-slate-400 animate-pulse" />
                  <span className="w-1.5 h-1.5 bg-slate-400 animate-pulse" style={{ animationDelay: "120ms" }} />
                  <span className="w-1.5 h-1.5 bg-slate-400 animate-pulse" style={{ animationDelay: "240ms" }} />
                </span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <form onSubmit={ask} className="border-t border-slate-200 p-3 flex gap-2 bg-white" data-testid="ai-form">
          <input
            data-testid="ai-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type your question…"
            className="flex-1 px-3 py-2 border border-slate-200 text-sm focus:outline-none focus:border-[#002FA7]"
            disabled={loading}
          />
          <button type="submit" disabled={loading || !text.trim()} className="px-4 bg-[#002FA7] text-white hover:bg-[#002480] disabled:opacity-50" data-testid="ai-send-btn">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
