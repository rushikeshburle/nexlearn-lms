import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/apiClient";
import { Button } from "@/components/ui/button";
import { Timer, Award } from "lucide-react";
import { toast } from "sonner";

export default function TakeExam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [remaining, setRemaining] = useState(0);
  const [submitted, setSubmitted] = useState(null);
  const tickRef = useRef(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    api.get(`/exams/${id}`).then(({ data }) => {
      setExam(data);
      setAnswers(new Array(data.questions.length).fill(-1));
      setRemaining(data.duration_min * 60);
    });
  }, [id]);

  useEffect(() => {
    if (!exam || submitted) return;
    tickRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(tickRef.current);
          handleSubmit(true);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(tickRef.current);
  }, [exam, submitted]);

  const handleSubmit = async (auto = false) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      const { data } = await api.post(`/exams/${id}/submit`, { answers });
      setSubmitted(data);
      toast.success(auto ? "Time up — auto submitted" : "Submitted!");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Submit failed");
      submittingRef.current = false;
    }
  };

  if (!exam) return <div className="text-slate-400">Loading exam…</div>;

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto" data-testid="exam-result">
        <div className="card-flat p-8 text-center">
          <Award size={48} className="text-[#002FA7] mx-auto" />
          <h1 className="font-display text-3xl font-bold mt-4">Exam submitted</h1>
          <div className="font-display text-6xl font-bold mt-6 text-[#002FA7]">{submitted.score}%</div>
          <div className="overline mt-2">{submitted.correct} / {submitted.total} correct</div>
          <Button onClick={() => navigate("/student/exams")} className="mt-8 bg-[#002FA7] hover:bg-[#002480] text-white">Back to exams</Button>
        </div>
        <div className="mt-8 space-y-3">
          <h2 className="font-display text-lg font-semibold">Review</h2>
          {submitted.detail.map((d, i) => (
            <div key={i} className="card-flat p-4" data-testid={`review-${i}`}>
              <div className="overline">Q{i + 1} {d.is_correct ? "✓ correct" : "✗ incorrect"}</div>
              <div className="font-medium mt-1">{d.question}</div>
              <div className="text-sm mt-2 text-slate-600">
                Your answer: <span className={d.is_correct ? "text-green-600" : "text-red-600"}>option {d.selected + 1}</span> · correct: option {d.correct_index + 1}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");

  return (
    <div className="max-w-3xl mx-auto" data-testid="take-exam-page">
      <div className="sticky top-[65px] -mx-6 md:-mx-8 px-6 md:px-8 py-3 bg-white border-b border-slate-200 z-40 flex items-center justify-between">
        <div>
          <div className="overline">Exam</div>
          <div className="font-display font-bold text-lg">{exam.title}</div>
        </div>
        <div className="flex items-center gap-2 text-[#FF2400] font-mono font-semibold" data-testid="exam-timer">
          <Timer size={16} /> {mm}:{ss}
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {exam.questions.map((q, i) => (
          <div key={i} className="card-flat p-5" data-testid={`question-${i}`}>
            <div className="overline">Q{i + 1}</div>
            <div className="font-medium mt-1">{q.q}</div>
            <div className="mt-3 space-y-2">
              {q.options.map((opt, oi) => (
                <button
                  key={oi}
                  data-testid={`q${i}-opt${oi}`}
                  onClick={() => {
                    const next = [...answers];
                    next[i] = oi;
                    setAnswers(next);
                  }}
                  className={`w-full text-left px-3 py-2 border text-sm ${answers[i] === oi ? "bg-[#002FA7] text-white border-[#002FA7]" : "bg-white border-slate-200 hover:border-slate-400"}`}
                >
                  {String.fromCharCode(65 + oi)}. {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <div className="text-sm text-slate-500">
          Answered: {answers.filter((a) => a !== -1).length} / {exam.questions.length}
        </div>
        <Button onClick={() => handleSubmit(false)} className="bg-[#002FA7] hover:bg-[#002480] text-white" data-testid="submit-exam-btn">
          Submit exam
        </Button>
      </div>
    </div>
  );
}
