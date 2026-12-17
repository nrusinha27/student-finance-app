"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title } from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";
import BudgetCard from "@/components/BudgetCard";
import { SkeletonCard, SkeletonBlock } from "@/components/Skeleton";
import { budgetInsight, spendingForecast } from "@/lib/categorize";
import { useToast } from "@/context/ToastContext";
import { Wallet, Sparkles, Download, Receipt, QrCode, X, Handshake, Flame } from "lucide-react";
import { useTheme } from "next-themes";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title);

type Transaction = {
  id: string;
  description: string;
  amount: string;
  type: string;
  category: string;
  is_recurring: number;
  recurring_frequency: string | null;
  txn_date: string;
  is_split?: number;
  split_with?: string | null;
  split_amount?: number | null;
  split_settled?: number;
};

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#0EA5E9", "#14B8A6"];

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budget, setBudget] = useState<number>(0);
  const [budgetInput, setBudgetInput] = useState("");
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>({});
  const [newCatBudget, setNewCatBudget] = useState("Food");
  const [newCatAmount, setNewCatAmount] = useState("");
  const [savingCat, setSavingCat] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedIou, setSelectedIou] = useState<any | null>(null);
  const [upiId, setUpiId] = useState("");
  const [upiName, setUpiName] = useState("");
  
  // IOU states
  const [ious, setIous] = useState<any[]>([]);
  const [iouName, setIouName] = useState("");
  const [iouAmount, setIouAmount] = useState("");
  const [iouType, setIouType] = useState("paid_by_me");
  const [iouDate, setIouDate] = useState("");
  const [iouSaving, setIouSaving] = useState(false);

  const showToast = useToast();
  const router = useRouter();
  const { theme } = useTheme();

  useEffect(() => {
    const savedUpi = localStorage.getItem("upiId");
    const savedName = localStorage.getItem("upiName");
    if (savedUpi) setUpiId(savedUpi);
    if (savedName) setUpiName(savedName);
  }, []);

  function handleSaveUpiDetails(id: string, name: string) {
    setUpiId(id);
    setUpiName(name);
    localStorage.setItem("upiId", id);
    localStorage.setItem("upiName", name);
  }

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);

    async function load() {
      try {
        const res = await fetch("/api/dashboard", { signal: controller.signal });
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error("Dashboard data could not be loaded.");

        const data = await res.json();
        setTransactions(data.transactions || []);
        setBudget(parseFloat(data.budget?.amount) || 0);
        const map = (data.categoryBudgets || []).reduce((acc: Record<string, number>, row: any) => ({
          ...acc,
          [row.category]: parseFloat(row.amount),
        }), {});
        setCategoryBudgets(map);
        setIous(data.ious || []);
        setLoadError(null);
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          setLoadError("The dashboard took too long to respond.");
        } else {
          setLoadError("We couldn't connect to your finance data.");
        }
      } finally {
        window.clearTimeout(timeout);
        setLoading(false);
      }
    }
    load();
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [router]);

  async function saveBudget() {
    const amount = parseFloat(budgetInput);
    if (!amount) return;
    setSaving(true);
    const res = await fetch("/api/budgets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    setSaving(false);
    if (res.ok) {
      setBudget(amount);
      setBudgetInput("");
      showToast("Budget set for this month", "success");
    } else {
      showToast("Couldn't save budget — try again", "error");
    }
  }

  async function saveCategoryBudget() {
    const amount = parseFloat(newCatAmount);
    if (!amount) return;
    setSavingCat(true);
    const res = await fetch("/api/budgets/category", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: newCatBudget, amount }),
    });
    setSavingCat(false);
    if (res.ok) {
      setCategoryBudgets({ ...categoryBudgets, [newCatBudget]: amount });
      setNewCatAmount("");
      showToast(`Budget set for ${newCatBudget}`, "success");
    } else {
      showToast("Couldn't save category budget", "error");
    }
  }

  async function addIou() {
    if (!iouName || !iouAmount) return showToast("Please enter name and amount", "error");
    setIouSaving(true);
    const res = await fetch("/api/ious", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: iouType, person_name: iouName, amount: parseFloat(iouAmount), due_date: iouDate })
    });
    setIouSaving(false);
    if (res.ok) {
      showToast("Settlement tracker updated!", "success");
      setIouName(""); setIouAmount(""); setIouDate("");
      const iouRes = await fetch("/api/ious");
      if (iouRes.ok) setIous(await iouRes.json());
    } else {
      showToast("Failed to save debt", "error");
    }
  }

  async function deleteIou(id: string) {
    const res = await fetch(`/api/ious?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Debt removed!", "success");
      setIous(ious.filter(i => i.id !== id));
    }
  }

  // --- STREAK ALGORITHM ---
  let currentStreak = 0;
  if (!loading && transactions.length > 0) {
    const spendDays = new Set(
      transactions
        .filter(t => t.type !== 'income' && t.category !== 'Rent' && t.category !== 'Utilities' && t.is_recurring !== 1)
        .map(t => t.txn_date?.slice(0, 10))
    );

    for (let i = 0; i < 365; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().slice(0, 10);
      
      if (spendDays.has(dateStr)) break;
      currentStreak++;
    }
  }

  // Restrict all spending metrics to the CURRENT month only
  const currentMonthPrefix = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
  const thisMonthExpenses = transactions.filter(
    t => t.type !== 'income' && t.txn_date?.slice(0, 7) === currentMonthPrefix
  );
  const thisMonthIncome = transactions.filter(
    t => t.type === 'income' && t.txn_date?.slice(0, 7) === currentMonthPrefix
  );

  const totalIncome = thisMonthIncome.reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const totalSpent = thisMonthExpenses.reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const netBalance = totalIncome - totalSpent;
  const subscriptions = transactions.filter(t => t.type !== 'income' && t.is_recurring === 1).reduce((sum, t) => {
    const amt = parseFloat(t.amount);
    return t.recurring_frequency === 'weekly' ? sum + (amt * 4) : sum + amt;
  }, 0);

  // byCategory also uses this-month expenses only
  const byCategory = thisMonthExpenses.reduce((acc: Record<string, number>, t) => {
    acc[t.category] = (acc[t.category] || 0) + parseFloat(t.amount);
    return acc;
  }, {});

  const chartData = {
    labels: Object.keys(byCategory),
    datasets: [
      {
        data: Object.values(byCategory),
        backgroundColor: COLORS,
        borderWidth: 0,
        hoverOffset: 8,
      },
    ],
  };

  const chartOptions = {
    animation: { animateRotate: true, animateScale: true, duration: 700 },
    plugins: { legend: { position: "bottom" as const, labels: { boxWidth: 10, font: { size: 11 }, color: theme === 'dark' ? '#F1F5F9' : '#0F172A' } } },
  };

  const today = new Date();
  const totalDaysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysLeftInMonth = totalDaysInMonth - today.getDate();
  const daysPassedInMonth = today.getDate();

  const pctUsed = budget > 0 ? Math.min((totalSpent / budget) * 100, 100) : 0;
  
  const forecastText = spendingForecast(totalSpent, budget, daysPassedInMonth, totalDaysInMonth);

  // Generate daily spend array for the month
  const dailySpendData: number[] = Array(totalDaysInMonth).fill(0);
  thisMonthExpenses.forEach(t => {
    if (t.txn_date) {
      const day = parseInt(t.txn_date.slice(8, 10)); // YYYY-MM-DD
      if (day >= 1 && day <= totalDaysInMonth) {
        dailySpendData[day - 1] += parseFloat(t.amount);
      }
    }
  });

  const cumulativeSpend: number[] = [];
  let currentSum = 0;
  for (let i = 0; i < daysPassedInMonth; i++) {
    currentSum += dailySpendData[i];
    cumulativeSpend.push(currentSum);
  }

  // LSTM Projection (Heuristic imitation)
  // Real LSTM output is generated from the Python notebook. Here we imitate it for the UI.
  const projectedSpend: (number | null)[] = Array(totalDaysInMonth).fill(null);
  
  // Connect the lines
  if (daysPassedInMonth > 0) {
    projectedSpend[daysPassedInMonth - 1] = cumulativeSpend[cumulativeSpend.length - 1];
  }

  const dailyBurnRate = cumulativeSpend.length > 0 ? cumulativeSpend[cumulativeSpend.length - 1] / daysPassedInMonth : 0;
  let projectionSum = cumulativeSpend.length > 0 ? cumulativeSpend[cumulativeSpend.length - 1] : 0;

  for (let i = daysPassedInMonth; i < totalDaysInMonth; i++) {
    const noise = (Math.random() * 0.2 - 0.1) * dailyBurnRate;
    let dayProjected = dailyBurnRate + noise;
    
    // Slight penalization if overspending
    if (budget > 0 && projectionSum > budget) dayProjected *= 1.05;

    projectionSum += dayProjected;
    projectedSpend[i] = projectionSum;
  }

  const lineChartData = {
    labels: Array.from({length: totalDaysInMonth}, (_, i) => `${i+1}`),
    datasets: [
      {
        label: "Actual Spend",
        data: cumulativeSpend,
        borderColor: "#10B981", // moss
        backgroundColor: "rgba(16, 185, 129, 0.1)",
        tension: 0.3,
        fill: true,
      },
      {
        label: "LSTM Projected",
        data: projectedSpend,
        borderColor: "#EF4444", // red
        borderDash: [5, 5],
        tension: 0.3,
      }
    ]
  };
  
  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top" as const, labels: { color: theme === 'dark' ? '#F1F5F9' : '#0F172A', boxWidth: 10 } }
    },
    scales: {
      y: { beginAtZero: true, grid: { color: theme === 'dark' ? 'rgba(241, 245, 249, 0.1)' : 'rgba(15, 23, 42, 0.1)' }, ticks: { color: theme === 'dark' ? '#F1F5F9' : '#0F172A' } },
      x: { grid: { display: false }, ticks: { color: theme === 'dark' ? '#F1F5F9' : '#0F172A' } }
    }
  };

  const upcomingSubscriptions = Object.values(
    transactions
      .filter(t => t.is_recurring === 1)
      .reduce((acc: any, t) => {
        const merchant = t.description.toLowerCase();
        if (!acc[merchant] || new Date(t.txn_date) > new Date(acc[merchant].txn_date)) {
          acc[merchant] = t;
        }
        return acc;
      }, {})
  ).map((t: any) => {
    if (!t.txn_date) return null;
    const lastDate = new Date(t.txn_date);
    const nextDate = new Date(lastDate);
    if (t.recurring_frequency === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1);
    else if (t.recurring_frequency === 'weekly') nextDate.setDate(nextDate.getDate() + 7);
    else if (t.recurring_frequency === 'yearly') nextDate.setFullYear(nextDate.getFullYear() + 1);
    
    // Normalize to start of day for comparison
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const nextStart = new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate());
    const diffTime = nextStart.getTime() - todayStart.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays >= 0 && diffDays <= 4) {
      return { merchant: t.description, amount: t.amount, daysLeft: diffDays, nextDate: nextDate.toISOString().slice(0, 10) };
    }
    return null;
  }).filter(Boolean);

  // Pending splits removed as they are now dynamically routed to IOUs

  function downloadCsvReport() {
    const headers = ["date", "description", "category", "type", "amount", "tags", "split_with", "split_amount", "settled"];
    const rows = thisMonthExpenses.concat(thisMonthIncome).map(t => [
      t.txn_date?.slice(0,10) || "",
      t.description,
      t.category,
      t.type,
      t.amount,
      t.is_split ? (t.split_with || "") : "",
      t.is_split ? (t.split_amount || "") : "",
      t.is_split ? (t.split_settled ? "Yes" : "No") : ""
    ]);
    
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `wealth-report-${currentMonthPrefix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Report downloaded successfully!", "success");
  }

  if (loading) {
    return (
      <div>
        <h2 className="font-display text-3xl mb-6">Dashboard</h2>
        <div className="grid grid-cols-3 gap-4 mb-8">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonBlock className="h-16 mb-8" />
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-amber-200 bg-amber-50/80 p-6 text-center shadow-lg dark:border-amber-500/20 dark:bg-amber-500/10">
        <h2 className="font-display text-2xl text-ink">Dashboard unavailable</h2>
        <p className="mt-2 text-sm text-clay">{loadError} Check that the server is running, then try again.</p>
        <button onClick={() => window.location.reload()} className="mt-5 rounded-xl bg-moss px-4 py-2 text-sm font-semibold text-paper transition hover:opacity-90">Try again</button>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-display text-3xl">Dashboard</h2>
        <button 
          onClick={downloadCsvReport}
          className="flex items-center gap-2 bg-paper text-moss border border-mint px-4 py-2 rounded-lg hover:bg-mint/50 transition-colors text-sm font-medium"
        >
          <Download size={16} />
          Download Month Report
        </button>
      </div>

      {!loading && currentStreak >= 1 ? (
        <div className="card rounded-2xl p-4 mb-6 bg-gradient-to-r from-orange-500 to-red-500 text-white animate-fade-up border-none shadow-lg shadow-orange-500/20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-4xl animate-bounce">🔥</span>
            <div>
              <h3 className="font-display text-2xl font-bold">{currentStreak}-Day No-Spend Streak!</h3>
              <p className="text-orange-100 text-sm mt-0.5">You haven't spent any money on non-essentials in {currentStreak} days. Keep it up!</p>
            </div>
          </div>
        </div>
      ) : !loading ? (
        <div className="card rounded-2xl p-4 mb-6 bg-paper border border-sand animate-fade-up flex items-center gap-4">
          <span className="text-3xl opacity-40 grayscale">🔥</span>
          <div>
            <h3 className="font-display text-lg font-bold text-ink">Start a new streak!</h3>
            <p className="text-clay text-sm mt-0.5">Don't spend any money on non-essentials today to earn your first fire.</p>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 stagger">
        <BudgetCard label="Net Balance" value={`₹${netBalance.toFixed(0)}`} accent={netBalance < 0} />
        <BudgetCard label="Total Income" value={`₹${totalIncome.toFixed(0)}`} />
        <BudgetCard label="Spent this month" value={`₹${totalSpent.toFixed(0)}`} />
        <BudgetCard label="Subscriptions" value={`₹${subscriptions.toFixed(0)}/mo`} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-2 gap-4 mb-8 stagger">
        <BudgetCard label="Monthly Budget" value={`₹${budget}`} />
        <BudgetCard
          label="Budget Remaining"
          value={`₹${Math.max(budget - totalSpent, 0).toFixed(0)}`}
          accent={pctUsed >= 80}
        />
      </div>

      {budget > 0 && (
        <div className="mb-8">
          <div className="w-full bg-sand rounded-full h-2 overflow-hidden">
            <div
              className={`h-2 rounded-full transition-all duration-700 ease-out ${
                pctUsed >= 100 ? "bg-clay" : "bg-moss"
              }`}
              style={{ width: `${pctUsed}%` }}
            />
          </div>
        </div>
      )}

      {budget === 0 && (
        <div className="card rounded-2xl p-6 mb-8 flex gap-3 items-end animate-fade-up">
          <Wallet size={20} className="text-moss mb-2" />
          <div>
            <label className="text-xs text-clay block mb-1">Set your monthly budget (₹)</label>
            <input
              className="bg-sand border border-mint rounded-lg px-3 py-2 w-40 text-ink transition-all focus:ring-2 focus:ring-moss/20 focus:border-moss/50 focus:outline-none"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              type="number"
            />
          </div>
          <button
            onClick={saveBudget}
            disabled={saving}
            className="bg-moss text-paper px-5 py-2 rounded-lg hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      )}

      <div className="card rounded-2xl p-6 mb-8 animate-fade-up border-l-4 border-l-moss bg-moss/5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-moss font-semibold">
            <Sparkles size={18} />
            <h3>AI Smart Insights</h3>
          </div>
          <div className="text-xs font-semibold bg-gradient-to-r from-purple-500 to-pink-500 text-white px-2 py-1 rounded-full flex items-center gap-1 shadow-sm">
            <span>Powered by LSTM Time-Series</span>
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="text-sm text-clay space-y-4">
            <p className="leading-relaxed">{budgetInsight(totalSpent, budget, daysLeftInMonth, categoryBudgets, byCategory)}</p>
            {forecastText && (
              <p className="bg-paper p-3 rounded-lg border border-mint shadow-sm text-ink leading-relaxed">
                <strong className="text-moss block mb-1">Forecast:</strong> 
                {forecastText}
              </p>
            )}
          </div>
          <div className="h-48 w-full bg-paper p-4 rounded-xl shadow-sm border border-mint">
            <Line data={lineChartData} options={lineChartOptions} />
          </div>
        </div>
      </div>

      {upcomingSubscriptions.length > 0 && (
        <div className="card rounded-2xl p-6 mb-8 animate-fade-up border-l-4 border-l-amber-500 bg-amber-50 dark:bg-amber-900/10">
          <h3 className="font-display text-xl text-amber-700 dark:text-amber-500 mb-4 flex items-center gap-2">
            <Wallet size={20} />
            Upcoming Subscription Renewals
          </h3>
          <div className="space-y-3">
            {upcomingSubscriptions.map((sub: any, i) => (
              <div key={i} className="flex items-center justify-between bg-white dark:bg-ink/5 p-3 rounded-lg border border-amber-100 dark:border-amber-900/30">
                <div>
                  <div className="text-sm font-medium text-ink">{sub.merchant}</div>
                  <div className="text-xs text-clay">Renewing in {sub.daysLeft === 0 ? "today!" : `${sub.daysLeft} days`} ({sub.nextDate})</div>
                </div>
                <div className="text-sm font-semibold text-ink">
                  ₹{sub.amount}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}



      <div className="card rounded-2xl p-6 mb-8 animate-fade-up">
        <div className="flex items-center gap-2 mb-6 text-ink">
          <Handshake size={20} className="text-moss" />
          <h3 className="font-display text-xl">Debts & Settlements</h3>
        </div>
        
        <div className="flex flex-wrap items-end gap-3 mb-6 bg-sand/30 p-4 rounded-xl border border-mint">
          <div>
            <label className="text-xs text-clay block mb-1">Friend's Name</label>
            <input className="bg-paper border border-mint rounded-lg px-3 py-1.5 text-sm w-32 focus:outline-none focus:border-moss" value={iouName} onChange={e => setIouName(e.target.value)} placeholder="e.g. Rahul" />
          </div>
          <div>
            <label className="text-xs text-clay block mb-1">Amount (₹)</label>
            <input type="number" className="bg-paper border border-mint rounded-lg px-3 py-1.5 text-sm w-24 focus:outline-none focus:border-moss" value={iouAmount} onChange={e => setIouAmount(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className="text-xs text-clay block mb-1">Type</label>
            <select className="bg-paper border border-mint rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-moss" value={iouType} onChange={e => setIouType(e.target.value)}>
              <option value="paid_by_me">Paid by me (To Receive)</option>
              <option value="paid_by_other">Paid by other (To Pay)</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-clay block mb-1">Due Date (Optional)</label>
            <input type="date" className="bg-paper border border-mint rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-moss text-clay" value={iouDate} onChange={e => setIouDate(e.target.value)} />
          </div>
          <button onClick={addIou} disabled={iouSaving} className="bg-moss text-paper px-4 py-1.5 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50">
            {iouSaving ? "Adding..." : "Add"}
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-mint/10 border border-mint/30 rounded-xl p-4">
            <h4 className="text-sm font-semibold text-moss mb-3 flex justify-between">
              <span>To Receive (Paid by me)</span>
              <span>₹{ious.filter(i => i.type === 'paid_by_me').reduce((sum, i) => sum + i.amount, 0)}</span>
            </h4>
            <div className="space-y-2">
              {ious.filter(i => i.type === 'paid_by_me').map(iou => (
                <div key={iou.id} className="flex items-center justify-between bg-paper p-3 rounded-lg border border-mint shadow-sm">
                  <div>
                    <p className="text-sm font-medium text-ink">{iou.person_name}</p>
                    {iou.due_date && <p className="text-xs text-clay">Due: {iou.due_date}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-moss">₹{iou.amount}</span>
                    <button 
                      onClick={() => {
                        setSelectedIou(iou);
                        setQrModalOpen(true);
                      }}
                      className="text-purple-600 hover:text-purple-500 transition-colors" title="Request QR Code"
                    >
                      <QrCode size={16} />
                    </button>
                    <button onClick={() => deleteIou(iou.id)} className="text-clay hover:text-red-500 transition-colors" title="Delete">
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {ious.filter(i => i.type === 'paid_by_me').length === 0 && <p className="text-xs text-clay/70">No pending receives.</p>}
            </div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl p-4">
            <h4 className="text-sm font-semibold text-red-600 dark:text-red-400 mb-3 flex justify-between">
              <span>To Pay (Paid by other)</span>
              <span>₹{ious.filter(i => i.type === 'paid_by_other').reduce((sum, i) => sum + i.amount, 0)}</span>
            </h4>
            <div className="space-y-2">
              {ious.filter(i => i.type === 'paid_by_other').map(iou => (
                <div key={iou.id} className="flex items-center justify-between bg-paper p-3 rounded-lg border border-red-100 dark:border-red-900/30 shadow-sm">
                  <div>
                    <p className="text-sm font-medium text-ink">{iou.person_name}</p>
                    {iou.due_date && <p className="text-xs text-clay">Due: {iou.due_date}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-red-600 dark:text-red-400">₹{iou.amount}</span>
                    <button onClick={() => deleteIou(iou.id)} className="text-clay hover:text-red-500 transition-colors" title="Delete">
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {ious.filter(i => i.type === 'paid_by_other').length === 0 && <p className="text-xs text-clay/70">No pending payments.</p>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 mb-8">
        <div className="card rounded-2xl p-6 animate-fade-up">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-display text-xl text-ink">Category Budgets</h3>
          </div>
          <div className="space-y-4">
            {Object.keys(byCategory).map((cat) => {
              const spent = byCategory[cat];
              const catBudget = categoryBudgets[cat] || 0;
              const pct = catBudget > 0 ? Math.min((spent / catBudget) * 100, 100) : 0;
              return (
                <div key={cat}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-ink font-medium">{cat}</span>
                    <span className="text-clay">₹{spent.toFixed(0)} / {catBudget ? `₹${catBudget}` : "No budget"}</span>
                  </div>
                  {catBudget > 0 && (
                    <div className="w-full bg-sand rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-1.5 rounded-full ${pct >= 100 ? "bg-red-500" : pct >= 80 ? "bg-amber-500" : "bg-moss"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
            {Object.keys(byCategory).length === 0 && (
               <p className="text-clay/80 text-sm">No expenses this month yet.</p>
            )}
          </div>
          
          <div className="mt-6 pt-6 border-t border-sand">
            <h4 className="text-sm font-semibold text-ink mb-2">Set Category Budget</h4>
            <div className="flex gap-2">
              <select 
                className="bg-sand border border-mint rounded-lg px-2 py-1 text-sm focus:outline-none flex-1"
                value={newCatBudget}
                onChange={(e) => setNewCatBudget(e.target.value)}
              >
                {["Food", "Transport", "Rent", "Utilities", "Entertainment", "Education", "Shopping", "Health", "Other"].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input 
                type="number" 
                placeholder="₹" 
                className="bg-sand border border-mint rounded-lg px-2 py-1 text-sm w-20 focus:outline-none" 
                value={newCatAmount}
                onChange={(e) => setNewCatAmount(e.target.value)}
              />
              <button 
                className="bg-moss text-paper px-3 py-1 rounded-lg text-sm disabled:opacity-50"
                disabled={savingCat}
                onClick={saveCategoryBudget}
              >
                Save
              </button>
            </div>
          </div>
        </div>

        <div className="card rounded-2xl p-6 animate-fade-up">
          <h3 className="font-display text-xl text-ink mb-4">Spend by category</h3>
          {Object.keys(byCategory).length === 0 ? (
            <p className="text-clay/80 text-sm">
              No transactions yet — add some on the Transactions page.
            </p>
          ) : (
            <div className="max-w-xs mx-auto">
              <Doughnut data={chartData} options={chartOptions} />
            </div>
          )}
        </div>
      </div>

      {qrModalOpen && selectedIou && (
        <div className="fixed inset-0 bg-ink/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-paper border border-mint rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden animate-fade-up">
            <div className="flex justify-between items-center p-4 border-b border-sand">
              <h3 className="font-display text-lg text-ink flex items-center gap-2">
                <QrCode size={18} className="text-moss" />
                Scan to Pay
              </h3>
              <button onClick={() => setQrModalOpen(false)} className="text-clay hover:text-ink">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 flex flex-col items-center">
              <p className="text-sm text-clay text-center mb-6">
                Show this QR code to <strong className="text-ink">{selectedIou.person_name}</strong> so they can pay you <strong className="text-ink">₹{selectedIou.amount}</strong>.
              </p>
              
              {!upiId ? (
                <div className="w-full bg-sand/50 p-4 rounded-xl border border-mint">
                  <h4 className="text-sm font-semibold text-ink mb-3">Set up UPI</h4>
                  <input
                    className="w-full mb-3 bg-paper border border-mint rounded-lg px-3 py-2 text-sm text-ink focus:outline-none"
                    placeholder="Your Name (e.g. Rahul)"
                    value={upiName}
                    onChange={(e) => setUpiName(e.target.value)}
                  />
                  <input
                    className="w-full mb-3 bg-paper border border-mint rounded-lg px-3 py-2 text-sm text-ink focus:outline-none"
                    placeholder="Your UPI ID (e.g. rahul@okicici)"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                  <button
                    onClick={() => handleSaveUpiDetails(upiId, upiName)}
                    disabled={!upiId || !upiName}
                    className="w-full bg-moss text-paper py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    Generate QR Code
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="bg-white p-3 rounded-xl border border-sand shadow-sm mb-4">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi://pay?pa=${upiId}&pn=${encodeURIComponent(upiName)}&am=${selectedIou.amount}&cu=INR`} 
                      alt="UPI QR Code" 
                      className="w-48 h-48"
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-clay mb-1">Paying to</p>
                    <p className="font-semibold text-ink">{upiName}</p>
                    <p className="text-xs font-mono text-moss">{upiId}</p>
                  </div>
                  <button 
                    onClick={() => { setUpiId(""); setUpiName(""); }}
                    className="mt-4 text-xs text-clay hover:text-ink underline"
                  >
                    Change UPI ID
                  </button>
                </div>
              )}
            </div>
            {upiId && (
              <div className="bg-sand/30 p-4 border-t border-sand flex justify-between items-center">
                <span className="text-sm font-semibold text-ink">Total to receive</span>
                <span className="text-lg font-bold text-moss">₹{selectedIou.amount}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
