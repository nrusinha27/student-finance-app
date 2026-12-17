"use client";

import { useEffect, useState } from "react";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from "chart.js";
import { Bar } from "react-chartjs-2";
import { SkeletonBlock } from "@/components/Skeleton";
import { TrendingDown, TrendingUp, Sparkles, Users, Award, AlertTriangle } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/ToastContext";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

type Transaction = {
  id: string;
  description: string;
  amount: string;
  type: string;
  category: string;
  txn_date: string;
};

const PEER_BASELINES: Record<string, number> = {
  "Food": 6000,
  "Transport": 2000,
  "Shopping": 3000,
  "Entertainment": 2500,
  "Utilities": 3000,
  "Rent": 15000,
  "Health": 1500,
};

export default function AnalyticsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [compareMonthOffset, setCompareMonthOffset] = useState<number>(1);
  const { theme } = useTheme();
  const router = useRouter();
  const showToast = useToast();

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/transactions");
      if (res.status === 401) {
        showToast("Session expired — please log in again", "error");
        router.push("/login");
        return;
      }
      if (!res.ok) {
        showToast("Couldn't load analytics. Please refresh.", "error");
        setLoading(false);
        return;
      }
      setTransactions(await res.json());
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div>
        <h2 className="font-display text-3xl mb-6">Analytics</h2>
        <SkeletonBlock className="h-40 mb-8" />
        <SkeletonBlock className="h-80" />
      </div>
    );
  }

  const expenses = transactions.filter(t => t.type !== 'income');
  
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  
  // Calculate dynamic comparison month based on user selection
  const comparisonDate = new Date(now.getFullYear(), now.getMonth() - compareMonthOffset, 1);
  const comparisonMonthName = comparisonDate.toLocaleString('default', { month: 'short', year: 'numeric' });
  
  const comparisonMonthStart = comparisonDate.toISOString();
  const comparisonMonthEnd = new Date(now.getFullYear(), now.getMonth() - compareMonthOffset + 1, 0, 23, 59, 59).toISOString();

  const currentMonthSpend = expenses.filter(t => t.txn_date >= currentMonthStart).reduce((s, t) => s + parseFloat(t.amount), 0);
  const comparisonMonthSpend = expenses.filter(t => t.txn_date >= comparisonMonthStart && t.txn_date <= comparisonMonthEnd).reduce((s, t) => s + parseFloat(t.amount), 0);

  const byCatCurrent = expenses.filter(t => t.txn_date >= currentMonthStart).reduce((acc: any, t) => {
    acc[t.category] = (acc[t.category] || 0) + parseFloat(t.amount);
    return acc;
  }, {});
  
  const topCategories = Object.entries(byCatCurrent).sort((a: any, b: any) => b[1] - a[1]).slice(0, 5).map(e => e[0]);

  // Generate options for the last 12 months
  const monthOptions = [];
  for (let i = 1; i <= 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthOptions.push({
      value: i,
      label: d.toLocaleString('default', { month: 'long', year: 'numeric' })
    });
  }

  const chartData = {
    labels: topCategories,
    datasets: [
      {
        label: "This Month",
        data: topCategories.map(c => byCatCurrent[c as string] || 0),
        backgroundColor: "#10B981", // moss/emerald
      },
      {
        label: comparisonMonthName,
        data: topCategories.map(c => {
           const spent = expenses.filter(t => t.category === c && t.txn_date >= comparisonMonthStart && t.txn_date <= comparisonMonthEnd).reduce((s, t) => s + parseFloat(t.amount), 0);
           return spent;
        }),
        backgroundColor: "#64748B", // clay
      }
    ],
  };

  // Gamification: Peer Comparisons
  const topCategoryThisMonth = topCategories.length > 0 ? (topCategories[0] as string) : null;
  let peerMsg = null;
  let isWinning = true;

  if (topCategoryThisMonth && PEER_BASELINES[topCategoryThisMonth]) {
    const userSpent = byCatCurrent[topCategoryThisMonth];
    const peerAvg = PEER_BASELINES[topCategoryThisMonth];
    
    if (userSpent > peerAvg) {
      const pct = (((userSpent - peerAvg) / peerAvg) * 100).toFixed(0);
      peerMsg = `You spent ${pct}% more on ${topCategoryThisMonth} than the average student (₹${peerAvg}).`;
      isWinning = false;
    } else {
      const pct = (((peerAvg - userSpent) / peerAvg) * 100).toFixed(0);
      peerMsg = `You spent ${pct}% less on ${topCategoryThisMonth} than the average student (₹${peerAvg}).`;
      isWinning = true;
    }
  }

  const textColor = theme === 'dark' ? '#F1F5F9' : '#0F172A';
  const gridColor = theme === 'dark' ? 'rgba(241, 245, 249, 0.1)' : 'rgba(15, 23, 42, 0.1)';

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top" as const, labels: { color: textColor } },
      title: { display: false },
    },
    scales: {
      y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor } },
      x: { grid: { display: false }, ticks: { color: textColor } }
    }
  };

  const pctChange = comparisonMonthSpend > 0 ? ((currentMonthSpend - comparisonMonthSpend) / comparisonMonthSpend) * 100 : 0;
  
  return (
    <div className="animate-fade-up h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-display text-3xl">Spending Analytics</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-clay">Compare to:</span>
          <select 
            value={compareMonthOffset}
            onChange={(e) => setCompareMonthOffset(Number(e.target.value))}
            className="bg-paper border border-mint rounded-lg px-3 py-1.5 text-sm text-ink focus:outline-none focus:border-moss"
          >
            {monthOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card rounded-2xl p-6 mb-8 flex items-center gap-4 border-l-4 border-l-moss bg-moss/5 shrink-0">
        <Sparkles className="text-moss shrink-0" size={24} />
        <div>
          <h4 className="text-sm font-semibold text-moss mb-1">Current Month vs {comparisonMonthName}</h4>
          <p className="text-sm text-ink flex items-center gap-2 flex-wrap">
            You've spent <strong className="font-semibold text-lg">₹{currentMonthSpend.toFixed(0)}</strong> so far this month.
            {comparisonMonthSpend > 0 && (
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${pctChange > 0 ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"}`}>
                {pctChange > 0 ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
                {Math.abs(pctChange).toFixed(1)}% vs {comparisonMonthName} (₹{comparisonMonthSpend.toFixed(0)})
              </span>
            )}
          </p>
        </div>
      </div>

      {peerMsg && (
        <div className={`card rounded-2xl p-6 mb-8 flex items-center gap-4 border-l-4 shrink-0 animate-fade-up ${isWinning ? 'border-l-mint bg-mint/5' : 'border-l-orange-500 bg-orange-500/5'}`}>
          {isWinning ? <Award className="text-moss shrink-0" size={28} /> : <AlertTriangle className="text-orange-500 shrink-0" size={28} />}
          <div>
            <h4 className={`text-sm font-semibold mb-1 flex items-center gap-2 ${isWinning ? 'text-moss' : 'text-orange-600'}`}>
              <Users size={14} /> Social Insight
            </h4>
            <p className="text-sm text-ink font-medium">
              {isWinning ? "🏆 Great job! " : "⚠️ Watch out! "}
              {peerMsg}
            </p>
          </div>
        </div>
      )}

      <div className="card rounded-2xl p-6 mb-8 flex-1 min-h-[400px] flex flex-col">
        <h3 className="font-display text-xl text-ink mb-6 shrink-0">Top Categories (This Month vs {comparisonMonthName})</h3>
        {topCategories.length > 0 ? (
          <div className="flex-1 w-full relative">
            <Bar data={chartData} options={chartOptions} />
          </div>
        ) : (
          <p className="text-clay/80 text-sm">No expenses this month yet.</p>
        )}
      </div>
    </div>
  );
}
