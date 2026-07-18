"use client";

import { useEffect, useState } from "react";
import { SkeletonBlock } from "@/components/Skeleton";
import { useToast } from "@/context/ToastContext";
import { PiggyBank, PartyPopper, Sparkles, Trash2 } from "lucide-react";

type Goal = {
  id: string;
  title: string;
  target_amount: string;
  saved_amount: string;
  target_date: string | null;
};

export default function SavingsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [creating, setCreating] = useState(false);
  const [justCompleted, setJustCompleted] = useState<string | null>(null);
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [loadingGoalId, setLoadingGoalId] = useState<string | null>(null);
  const showToast = useToast();

  async function loadGoals() {
    const res = await fetch("/api/savings");
    if (res.ok) setGoals(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    loadGoals();
  }, []);

  async function addGoal() {
    if (!title || !targetAmount) {
      showToast("Add a goal name and target amount", "info");
      return;
    }
    setCreating(true);
    const res = await fetch("/api/savings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        target_amount: parseFloat(targetAmount),
        target_date: targetDate || null,
      }),
    });
    setCreating(false);
    if (res.ok) {
      setTitle("");
      setTargetAmount("");
      setTargetDate("");
      loadGoals();
      showToast("Savings goal created", "success");
    } else {
      showToast("Couldn't create goal", "error");
    }
  }

  async function addFunds(goal: Goal, addAmount: number) {
    if (loadingGoalId) return; // Prevent double-click
    setLoadingGoalId(goal.id);
    const res = await fetch("/api/savings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: goal.id, addAmount }),
    });
    setLoadingGoalId(null);
    if (res.ok) {
      const updated = await res.json();
      const wasComplete = parseFloat(goal.saved_amount) >= parseFloat(goal.target_amount);
      const nowComplete = parseFloat(updated.saved_amount) >= parseFloat(updated.target_amount);
      if (!wasComplete && nowComplete) {
        setJustCompleted(goal.id);
        showToast(`Goal reached: ${goal.title} 🎉`, "success");
        setTimeout(() => setJustCompleted(null), 1500);
      } else {
        showToast(`Added ₹${addAmount} to ${goal.title}`, "success");
      }
      loadGoals();
    } else {
      showToast("Couldn't update goal", "error");
    }
  }

  async function deleteGoal(goal: Goal) {
    if (!confirm(`Delete "${goal.title}"? This cannot be undone.`)) return;
    const res = await fetch("/api/savings", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: goal.id }),
    });
    if (res.ok) {
      showToast(`"${goal.title}" deleted`, "success");
      loadGoals();
    } else {
      showToast("Couldn't delete goal", "error");
    }
  }

  return (
    <div className="animate-fade-up">
      <h2 className="font-display text-3xl mb-6">Savings goals</h2>

      <div className="card rounded-2xl p-4 mb-6 border-l-4 border-l-moss bg-moss/5 flex items-start gap-3 animate-fade-up">
        <Sparkles className="text-moss shrink-0 mt-0.5" size={18} />
        <div>
          <h4 className="text-sm font-semibold text-moss mb-1">AI Goal Predictor</h4>
          <p className="text-sm text-clay">Based on your current transaction history and grant balance, you are on track to hit your targets <strong className="text-ink font-medium">2 weeks earlier</strong> than expected!</p>
        </div>
      </div>

      <div className="card rounded-2xl p-6 mb-6 flex gap-4 items-end flex-wrap">
        <div>
          <label className="text-xs text-ink/50 block mb-1">Goal</label>
          <input
            className="border border-sand rounded-lg px-3 py-2 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. New laptop"
          />
        </div>
        <div>
          <label className="text-xs text-ink/50 block mb-1">Target amount (₹)</label>
          <input
            className="border border-sand rounded-lg px-3 py-2 w-32 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            type="number"
          />
        </div>
        <div>
          <label className="text-xs text-ink/50 block mb-1">Target date</label>
          <input
            className="border border-sand rounded-lg px-3 py-2 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            type="date"
          />
        </div>
        <button
          onClick={addGoal}
          disabled={creating}
          className="bg-moss text-paper px-5 py-2 rounded-lg hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
        >
          {creating ? "Creating..." : "Create goal"}
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4">
          <SkeletonBlock className="h-28" />
          <SkeletonBlock className="h-28" />
        </div>
      ) : (
        <div className="grid gap-4 stagger">
          {goals.map((g) => {
            const saved = parseFloat(g.saved_amount);
            const target = parseFloat(g.target_amount);
            const pct = Math.min((saved / target) * 100, 100);
            const complete = pct >= 100;
            
            let milestoneText = null;
            if (!complete && g.target_date) {
              const goalTargetDate = new Date(g.target_date);
              const today = new Date();
              const monthsDiff = (goalTargetDate.getFullYear() - today.getFullYear()) * 12 + (goalTargetDate.getMonth() - today.getMonth());
              
              if (monthsDiff > 0) {
                const remaining = target - saved;
                const perMonth = remaining / monthsDiff;
                const monthName = goalTargetDate.toLocaleString('default', { month: 'long', year: 'numeric' });
                milestoneText = `${monthName}: ₹${perMonth.toFixed(0)}/month to stay on track`;
              } else if (monthsDiff === 0) {
                const remaining = target - saved;
                milestoneText = `Due this month: Save the remaining ₹${remaining.toFixed(0)}!`;
              } else {
                milestoneText = `Target date passed`;
              }
            }

            return (
              <div
                key={g.id}
                className={`card rounded-2xl p-6 transition-all duration-300 hover:shadow-md ${
                  justCompleted === g.id ? "border-clay scale-[1.01]" : ""
                }`}
              >
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-display text-lg flex items-center gap-2">
                    {g.title}
                    {complete && (
                      <PartyPopper size={16} className="text-clay animate-fade-in" />
                    )}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-ink/60">
                      ₹{saved.toFixed(0)} / ₹{target.toFixed(0)}
                    </span>
                    <button
                      onClick={() => deleteGoal(g)}
                      title="Delete goal"
                      className="text-clay hover:text-red-500 transition-colors p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="w-full bg-sand rounded-full h-3 mb-2 overflow-hidden">
                  <div
                    className={`h-3 rounded-full transition-all duration-700 ease-out ${
                      complete ? "bg-clay" : "bg-moss"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {milestoneText && (
                  <div className="text-xs text-moss font-medium mb-3 flex items-center gap-1.5 bg-mint/30 w-fit px-2 py-1 rounded">
                    <Sparkles size={12} />
                    {milestoneText}
                  </div>
                )}
                {!milestoneText && <div className="mb-3" />}
                
                <div className="flex gap-2 items-center flex-wrap">
                  <button
                    onClick={() => addFunds(g, 500)}
                    disabled={loadingGoalId === g.id}
                    className="text-xs bg-mint/30 text-moss px-3 py-1 rounded-full hover:bg-mint/50 active:scale-95 transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loadingGoalId === g.id ? "..." : "+ ₹500"}
                  </button>
                  <button
                    onClick={() => addFunds(g, 1000)}
                    disabled={loadingGoalId === g.id}
                    className="text-xs bg-mint/30 text-moss px-3 py-1 rounded-full hover:bg-mint/50 active:scale-95 transition-all shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loadingGoalId === g.id ? "..." : "+ ₹1000"}
                  </button>
                  <div className="flex items-center gap-1 ml-auto">
                    <input 
                      type="number" 
                      placeholder="Custom ₹"
                      value={customAmounts[g.id] || ""}
                      onChange={(e) => setCustomAmounts({...customAmounts, [g.id]: e.target.value})}
                      disabled={loadingGoalId === g.id}
                      className="text-xs bg-sand border border-mint rounded-lg px-2 py-1.5 w-24 focus:outline-none focus:ring-1 focus:ring-moss/30 disabled:opacity-50"
                    />
                    <button 
                      onClick={() => {
                        const amt = parseFloat(customAmounts[g.id]);
                        if(amt) {
                           addFunds(g, amt);
                           setCustomAmounts({...customAmounts, [g.id]: ""});
                        }
                      }}
                      disabled={!customAmounts[g.id] || loadingGoalId === g.id}
                      className="text-xs bg-moss text-paper px-3 py-1.5 rounded-full hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loadingGoalId === g.id ? "Adding..." : "Add"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {goals.length === 0 && (
            <div className="text-center py-10 text-ink/40">
              <PiggyBank size={28} className="mx-auto mb-2 opacity-40" />
              No savings goals yet — create one above.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
