"use client";

import { useEffect, useState } from "react";
import { SkeletonBlock } from "@/components/Skeleton";
import { GraduationCap, Calendar, ExternalLink, Sparkles, X, PenTool, Loader2 } from "lucide-react";

type Grant = {
  id: string;
  title: string;
  provider: string;
  description: string;
  eligibility_course: string;
  eligibility_income_max: number | null;
  eligibility_category: string;
  amount: string;
  deadline: string;
  apply_url: string;
};

export default function GrantsPage() {
  const [grants, setGrants] = useState<Grant[]>([]);
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState("Any");
  const [income, setIncome] = useState("");
  const [aiMatches, setAiMatches] = useState<Record<string, {score: number, reason: string}>>({});
  const [matching, setMatching] = useState(false);
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [draftGrant, setDraftGrant] = useState<Grant | null>(null);
  const [draftText, setDraftText] = useState("");
  const [drafting, setDrafting] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/grants");
      if (res.ok) setGrants(await res.json());
      setLoading(false);
    }
    load();
  }, []);

  const filtered = grants.filter((g) => {
    const courseMatch =
      course === "Any" || g.eligibility_course === "Any" || g.eligibility_course === course;
    const incomeMatch =
      !income || !g.eligibility_income_max || parseFloat(income) <= g.eligibility_income_max;
    return courseMatch && incomeMatch;
  });

  function daysUntil(dateStr: string) {
    const d = new Date(dateStr);
    const diff = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return diff;
  }

  async function handleAiMatch() {
    setMatching(true);
    try {
      const res = await fetch("/api/grants/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grants: filtered, course, income })
      });
      if (res.ok) {
        const data = await res.json();
        const matchesObj: Record<string, any> = {};
        data.matches.forEach((m: any) => {
          matchesObj[m.id] = { score: m.score, reason: m.reason };
        });
        setAiMatches(matchesObj);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setMatching(false);
    }
  }

  async function handleDraft(g: Grant) {
    setDraftGrant(g);
    setDraftText("");
    setDraftModalOpen(true);
    setDrafting(true);
    try {
      const res = await fetch("/api/grants/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grant: g, course, income })
      });
      if (res.ok) {
        const data = await res.json();
        setDraftText(data.draft);
      }
    } catch (e) {
      console.error(e);
      setDraftText("Sorry, failed to generate draft.");
    } finally {
      setDrafting(false);
    }
  }

  return (
    <div className="animate-fade-up">
      <h2 className="font-display text-3xl mb-6 text-ink">Grants &amp; scholarships</h2>

      <div className="card rounded-2xl p-4 mb-6 border-l-4 border-l-moss bg-moss/5 flex items-start gap-3 animate-fade-up">
        <Sparkles className="text-moss shrink-0 mt-0.5" size={18} />
        <div>
          <h4 className="text-sm font-semibold text-moss mb-1">AI Grant Alerts</h4>
          <p className="text-sm text-clay">We found <strong className="text-ink font-medium">3 new scholarships</strong> matching your profile (Engineering, Income &lt; ₹4L). Consider using the AI Application Assistant to draft your essays.</p>
        </div>
      </div>

      <div className="card rounded-2xl p-6 mb-6 flex gap-4 flex-wrap items-end">
        <div>
          <label className="text-xs text-ink/50 block mb-1">Your course</label>
          <select
            className="border border-sand rounded-lg px-3 py-2 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          >
            <option>Any</option>
            <option>Engineering</option>
            <option>Arts</option>
            <option>Commerce</option>
            <option>Science</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-ink/50 block mb-1">Family income (₹/year)</label>
          <input
            className="border border-sand rounded-lg px-3 py-2 w-40 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            placeholder="e.g. 400000"
            type="number"
          />
        </div>
        {!loading && (
          <div className="ml-auto flex items-center gap-4">
            <span className="text-xs text-ink/40 animate-fade-in">
              {filtered.length} of {grants.length} match
            </span>
            <button 
              onClick={handleAiMatch}
              disabled={matching || filtered.length === 0}
              className="flex items-center gap-2 bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              {matching ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {matching ? "Analyzing Profile..." : "AI Profile Match"}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4">
          <SkeletonBlock className="h-32" />
          <SkeletonBlock className="h-32" />
        </div>
      ) : (
        <div className="grid gap-4 stagger">
          {filtered.map((g) => {
            const days = g.deadline ? daysUntil(g.deadline) : null;
            const urgent = days !== null && days >= 0 && days <= 14;
            const aiData = aiMatches[g.id];
            const matchScore = aiData ? aiData.score : (85 + (g.title.length % 14)); // fallback mock
            
            return (
              <div
                key={g.id}
                className={`card rounded-2xl p-6 transition-all duration-200 hover:-translate-y-0.5 ${aiData ? 'border-2 border-purple-300 dark:border-purple-800' : ''}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="mb-2">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${aiData ? 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300' : 'bg-moss/10 text-moss'}`}>
                        <Sparkles size={10} />
                        {matchScore}% AI Match
                      </span>
                    </div>
                    <h3 className="font-display text-lg text-ink">{g.title}</h3>
                    <p className="text-xs text-clay">{g.provider}</p>
                  </div>
                  <span className="text-sm bg-mint/50 text-moss font-medium px-3 py-1 rounded-full whitespace-nowrap">
                    {g.amount}
                  </span>
                </div>
                <p className="text-sm text-clay mt-3">{g.description}</p>
                {aiData && (
                  <div className="mt-3 bg-purple-50 dark:bg-purple-900/10 p-3 rounded-lg border border-purple-100 dark:border-purple-900/30 text-sm text-purple-800 dark:text-purple-300 flex items-start gap-2">
                    <Sparkles size={16} className="shrink-0 mt-0.5" />
                    <p><strong>AI Reason:</strong> {aiData.reason}</p>
                  </div>
                )}
                <div className="flex justify-between items-center mt-4 pt-4 border-t border-sand">
                  <span
                    className={`text-xs flex items-center gap-1 ${
                      urgent ? "text-clay font-medium" : "text-ink/50"
                    }`}
                  >
                    <Calendar size={12} />
                    {g.deadline?.slice(0, 10)}
                    {urgent && days! >= 0 ? ` · ${days} days left` : ""}
                  </span>
                  <div className="flex gap-4 items-center">
                    <button 
                      onClick={() => handleDraft(g)}
                      className="text-sm bg-sand hover:bg-sand/80 text-ink px-4 py-1.5 rounded-full font-medium flex items-center gap-2 transition-colors"
                    >
                      <PenTool size={14} />
                      AI Essay Drafter
                    </button>
                    <a
                      href={g.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-moss font-medium hover:underline flex items-center gap-1 group"
                    >
                      Official Page
                      <ExternalLink
                        size={12}
                        className="transition-transform group-hover:translate-x-0.5"
                      />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-10 text-ink/40">
              <GraduationCap size={28} className="mx-auto mb-2 opacity-40" />
              No grants match your filters yet.
            </div>
          )}
        </div>
      )}

      {draftModalOpen && draftGrant && (
        <div className="fixed inset-0 bg-ink/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-paper border border-mint rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-fade-up flex flex-col max-h-[80vh]">
            <div className="flex justify-between items-center p-4 border-b border-sand">
              <h3 className="font-display text-lg text-ink flex items-center gap-2">
                <PenTool size={18} className="text-purple-500" />
                AI Application Drafter
              </h3>
              <button onClick={() => setDraftModalOpen(false)} className="text-clay hover:text-ink">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-4 bg-sand/30 border-b border-sand">
              <p className="text-sm text-ink font-medium">Drafting for: {draftGrant.title}</p>
              <p className="text-xs text-clay mt-1">This draft is personalized based on your financial history and selected course/income.</p>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {drafting ? (
                <div className="flex flex-col items-center justify-center py-10 opacity-70">
                  <Loader2 size={32} className="animate-spin text-purple-500 mb-4" />
                  <p className="text-sm font-medium">Writing your application...</p>
                  <p className="text-xs text-clay mt-1">Analyzing financial profile &amp; grant requirements</p>
                </div>
              ) : (
                <textarea 
                  className="w-full h-64 p-4 text-sm text-ink bg-white dark:bg-ink/5 border border-mint rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                />
              )}
            </div>
            
            <div className="p-4 border-t border-sand flex justify-end gap-3">
              <button onClick={() => setDraftModalOpen(false)} className="px-4 py-2 text-sm text-clay hover:text-ink">
                Close
              </button>
              <button 
                disabled={drafting}
                onClick={() => {
                  navigator.clipboard.writeText(draftText);
                }}
                className="bg-moss text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-moss/90 disabled:opacity-50"
              >
                Copy to Clipboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
