"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import Tesseract from "tesseract.js";
import { SkeletonRow } from "@/components/Skeleton";
import { useToast } from "@/context/ToastContext";
import { Upload, Plus, Receipt, Sparkles, Camera } from "lucide-react";

type Transaction = {
  id: string;
  description: string;
  amount: string;
  type: string;
  category: string;
  is_recurring: number;
  recurring_frequency: string | null;
  txn_date: string;
  tags: string | null;
  is_split: number;
  split_with: string | null;
  split_amount: number | null;
  split_settled: number;
  items: string | null;
};

const CATEGORY_COLORS: Record<string, string> = {
  Food: "bg-mint/30 text-moss",
  Transport: "bg-sand text-ink/70",
  Rent: "bg-clay/15 text-clay",
  Utilities: "bg-sand text-ink/70",
  Entertainment: "bg-mint/30 text-moss",
  Education: "bg-clay/15 text-clay",
  Shopping: "bg-sand text-ink/70",
  Health: "bg-mint/30 text-moss",
  Other: "bg-sand text-ink/50",
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [isIncome, setIsIncome] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState("monthly");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [tags, setTags] = useState("");
  const [isSplit, setIsSplit] = useState(false);
  const [splitWith, setSplitWith] = useState("");
  const [splitAmount, setSplitAmount] = useState("");
  const [llmScanning, setLlmScanning] = useState(false);
  const [detectedSubscriptions, setDetectedSubscriptions] = useState<any[]>([]);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [scannedItems, setScannedItems] = useState<any[]>([]);
  const showToast = useToast();
  const router = useRouter();

  async function loadTransactions() {
    try {
      const res = await fetch("/api/transactions");
      if (res.status === 401) {
        showToast("Session expired — please log in again", "error");
        router.push("/login");
        return;
      }
      if (!res.ok) {
        showToast("Couldn't load transactions. Please refresh.", "error");
        setLoading(false);
        return;
      }
      setTransactions(await res.json());
    } catch {
      showToast("Network error — check your connection", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  async function addTransaction() {
    if (!description || !amount) {
      showToast("Add a description and amount first", "info");
      return;
    }
    setAdding(true);
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        description, 
        amount: parseFloat(amount),
        type: isIncome ? "income" : "expense",
        is_recurring: isRecurring,
        recurring_frequency: isRecurring ? frequency : null,
        tags: tags.trim() || null,
        is_split: isSplit,
        split_with: isSplit ? splitWith : null,
        split_amount: isSplit ? parseFloat(splitAmount) : null,
        items: scannedItems.length > 0 ? scannedItems : null
      }),
    });
    setAdding(false);
    
    if (res.status === 401) {
      showToast("Please sign up or log in first!", "error");
      return;
    }

    if (res.ok) {
      setDescription("");
      setAmount("");
      setTags("");
      setIsSplit(false);
      setSplitWith("");
      setSplitAmount("");
      setScannedItems([]);
      loadTransactions();
      showToast("Transaction added and categorized!", "success");
    } else {
      showToast("Couldn't add transaction", "error");
    }
  }

  async function settleSplit(id: string) {
    const res = await fetch("/api/transactions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "settle_split" }),
    });
    if (res.ok) {
      showToast("Split marked as settled!", "success");
      loadTransactions();
    } else {
      showToast("Failed to settle split", "error");
    }
  }

  async function scanForSubscriptions() {
    setLlmScanning(true);
    try {
      const res = await fetch("/api/subscriptions/llm-scan");
      if (res.ok) {
        const data = await res.json();
        setDetectedSubscriptions(data.subscriptions || []);
        if (data.subscriptions?.length > 0) {
          showToast(`AI detected ${data.subscriptions.length} potential subscriptions!`, "success");
        } else {
          showToast("AI couldn't find any hidden subscriptions.", "info");
        }
      }
    } catch {
      showToast("Error running AI scan.", "error");
    } finally {
      setLlmScanning(false);
    }
  }

  async function confirmSubscription(sub: any) {
    const res = await fetch("/api/transactions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        action: "confirm_subscription", 
        merchant: sub.merchant,
        frequency: sub.frequency
      })
    });
    if (res.ok) {
      showToast(`Confirmed ${sub.merchant} as a subscription!`, "success");
      setDetectedSubscriptions(prev => prev.filter(s => s.merchant !== sub.merchant));
      loadTransactions();
    }
  }

  const filteredTransactions = transactions.filter((t) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      (t.tags && t.tags.toLowerCase().includes(q))
    );
  });

  function processCsvFile(file: File) {
    Papa.parse(file, {
      header: true,
      transformHeader: (header: string) => header.toLowerCase().trim(),
      complete: async (results) => {
        const rows = (results.data as any[])
          .filter((r) => r.description && r.amount)
          .map((r) => ({
            description: r.description,
            amount: parseFloat(r.amount),
            date: r.date || null,
          }));

        if (rows.length > 0) {
          const res = await fetch("/api/transactions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rows }),
          });
          if (res.ok) {
            loadTransactions();
            showToast(`Imported ${rows.length} transactions`, "success");
          } else {
            showToast("CSV import failed", "error");
          }
        } else {
          showToast("No valid rows found. CSV must have 'description' and 'amount' columns.", "error");
        }
      },
    });
  }

  function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processCsvFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.endsWith(".csv")) processCsvFile(file);
  }

  async function handleReceiptScan(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    showToast("Reading image text...", "info");

    try {
      const worker = await Tesseract.createWorker("eng");
      const ret = await worker.recognize(file);
      const text = ret.data.text;
      await worker.terminate();

      if (!text || text.trim().length === 0) {
        showToast("Couldn't read any text from the image.", "error");
        setOcrLoading(false);
        return;
      }

      showToast("AI analyzing receipt...", "info");

      const res = await fetch("/api/receipt-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });

      if (!res.ok) throw new Error("Failed to parse receipt");
      
      const data = await res.json();
      
      setDescription(data.merchant && data.merchant !== "Unknown Merchant" ? data.merchant : "Receipt Purchase");
      setAmount(data.amount > 0 ? data.amount.toString() : "");
      if (data.items && data.items.length > 0) {
        setScannedItems(data.items);
      }
      
      showToast(`Scanned: ${data.merchant} (₹${data.amount})`, "success");

    } catch (err) {
      console.error(err);
      showToast("Error scanning receipt.", "error");
    } finally {
      setOcrLoading(false);
      e.target.value = ''; // reset file input
    }
  }

  return (
    <div className="animate-fade-up">
      <h2 className="font-display text-3xl mb-6">Transactions</h2>

      <div className="card rounded-2xl p-6 mb-6 flex gap-4 items-end flex-wrap">
        <div>
          <label className="text-xs text-ink/50 block mb-1">Description</label>
          <input
            className="border border-sand rounded-lg px-3 py-2 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTransaction()}
            placeholder="e.g. Swiggy order"
          />
        </div>
        <div>
          <label className="text-xs text-ink/50 block mb-1">Amount (₹)</label>
          <input
            className="border border-sand rounded-lg px-3 py-2 w-32 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTransaction()}
            placeholder="0"
            type="number"
          />
        </div>

        <div>
          <label className="text-xs text-ink/50 block mb-1">Tags (comma separated)</label>
          <input
            className="border border-sand rounded-lg px-3 py-2 w-48 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none text-sm"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. food, party"
          />
        </div>

        <div className="flex flex-col gap-2 mb-1 border-l border-mint pl-4 ml-2 mr-2">
          <label className="flex items-center gap-2 text-sm text-ink/80 cursor-pointer">
            <input type="checkbox" checked={isIncome} onChange={(e) => setIsIncome(e.target.checked)} className="accent-moss w-4 h-4" />
            This is Income
          </label>
          {!isIncome && (
            <>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-ink/80 cursor-pointer">
                  <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} className="accent-moss w-4 h-4" />
                  Recurring
                </label>
                {isRecurring && (
                  <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className="text-xs border border-mint rounded p-1 bg-paper text-ink outline-none focus:border-moss">
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <label className="flex items-center gap-2 text-sm text-ink/80 cursor-pointer">
                  <input type="checkbox" checked={isSplit} onChange={(e) => setIsSplit(e.target.checked)} className="accent-moss w-4 h-4" />
                  Split Expense
                </label>
                {isSplit && (
                  <div className="flex gap-2">
                    <input 
                      placeholder="Friends (e.g. Rahul, Amit)" 
                      value={splitWith} 
                      onChange={(e) => setSplitWith(e.target.value)} 
                      className="text-xs border border-mint rounded px-2 py-1 bg-paper w-36 outline-none focus:border-moss" 
                    />
                    <input 
                      placeholder="₹ Total Owed" 
                      type="number" 
                      value={splitAmount} 
                      onChange={(e) => setSplitAmount(e.target.value)} 
                      className="text-xs border border-mint rounded px-2 py-1 bg-paper w-16 outline-none focus:border-moss" 
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <button
          onClick={addTransaction}
          disabled={adding}
          className="flex items-center gap-2 bg-moss text-paper px-5 py-2 rounded-lg hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
        >
          <Plus size={16} />
          {adding ? "Adding..." : "Add"}
        </button>

        {scannedItems.length > 0 && (
          <div className="w-full text-xs text-moss bg-mint/20 px-3 py-1.5 rounded-lg border border-mint">
            <strong>AI successfully parsed {scannedItems.length} items from the receipt!</strong> They will be saved when you click Add.
          </div>
        )}

        <div className="ml-auto flex gap-3">
          <div className="relative flex">
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              onChange={handleReceiptScan}
              disabled={ocrLoading}
              title="Take a photo of a receipt"
            />
            <button
              className={`flex items-center gap-2 bg-paper text-moss border border-mint px-4 py-2 rounded-lg transition-colors text-sm font-medium ${ocrLoading ? 'opacity-50' : 'hover:bg-mint/50'}`}
            >
              <Camera size={16} />
              {ocrLoading ? "Scanning..." : "Scan Receipt"} <span className="text-[10px] bg-mint px-1.5 py-0.5 rounded text-moss">AI</span>
            </button>
          </div>
          
          <button
            className="flex items-center gap-2 bg-paper text-moss border border-mint px-4 py-2 rounded-lg hover:bg-mint/50 transition-colors text-sm font-medium cursor-default"
            onClick={() => showToast("AI Auto-Categorization is active! Just add a transaction above.", "success")}
          >
            <Sparkles size={16} />
            Auto-Categorization Active
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex items-center gap-3 border-2 border-dashed rounded-lg px-4 py-2 transition-colors ${
            dragActive ? "border-moss bg-moss/5" : "border-mint"
          }`}
        >
          <Upload size={16} className="text-ink/40" />
          <label className="text-xs text-ink/50 cursor-pointer">
            Drop CSV or{" "}
            <span className="text-moss underline">browse</span>
            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          </label>
        </div>
      </div>

      <div className="card rounded-2xl p-4 mb-6 border-l-4 border-l-moss bg-moss/5 flex items-start gap-3 animate-fade-up">
        <Sparkles className="text-moss shrink-0 mt-0.5" size={18} />
        <div>
          <h4 className="text-sm font-semibold text-moss mb-1">AI Spending Trend</h4>
          <p className="text-sm text-clay">You've spent <strong className="text-ink font-medium">₹1,200 more</strong> on Food this week compared to last week. Consider eating at the dining hall to stay within your monthly budget.</p>
        </div>
      </div>

      <div className="card rounded-2xl p-6 mb-6 border-l-4 border-l-purple-500 bg-purple-50 dark:bg-purple-900/10 animate-fade-up">
        <div className="flex justify-between items-start mb-4">
          <div className="flex gap-3">
            <Sparkles className="text-purple-500 shrink-0 mt-1" size={20} />
            <div>
              <h4 className="text-lg font-semibold text-purple-700 dark:text-purple-400">Zombie Subscription Killer</h4>
              <p className="text-sm text-ink/70 mt-1">Let our AI scan your history to find hidden recurring charges and price hikes.</p>
            </div>
          </div>
          <button 
            onClick={scanForSubscriptions}
            disabled={llmScanning}
            className="bg-purple-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-600 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {llmScanning ? (
              <>
                <Sparkles size={16} className="animate-spin" />
                AI Scanning...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Scan History
              </>
            )}
          </button>
        </div>

        {detectedSubscriptions.length > 0 && (
          <div className="mt-6 space-y-3">
            <h5 className="text-sm font-semibold text-ink mb-2">Detected Subscriptions (Needs Confirmation)</h5>
            {detectedSubscriptions.map((sub, i) => (
              <div key={i} className="flex items-center justify-between bg-paper p-3 rounded-xl border border-purple-100 dark:border-purple-900/30 shadow-sm">
                <div>
                  <div className="font-medium text-ink">{sub.merchant}</div>
                  <div className="text-xs text-clay mt-1">
                    ~₹{sub.estimated_amount} • {sub.frequency} • Next due roughly: {sub.next_due_date}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setDetectedSubscriptions(prev => prev.filter(s => s.merchant !== sub.merchant))}
                    className="text-xs px-3 py-1.5 text-clay hover:text-ink transition-colors"
                  >
                    Ignore
                  </button>
                  <button 
                    onClick={() => confirmSubscription(sub)}
                    className="text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 px-3 py-1.5 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors font-medium"
                  >
                    Confirm Subscription
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display text-xl">Recent Transactions</h3>
        <input 
          type="search"
          placeholder="Search descriptions or tags..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="border border-sand rounded-lg px-3 py-1.5 text-sm w-64 transition-shadow focus:ring-2 focus:ring-moss/30 focus:outline-none"
        />
      </div>

      <div className="card rounded-2xl overflow-hidden animate-fade-up">
        <table className="w-full text-sm">
          <thead className="bg-paper text-left">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Description</th>
              <th className="p-3">Category</th>
              <th className="p-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <>
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </>
            ) : filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-10 text-center text-ink/40">
                  <Receipt size={28} className="mx-auto mb-2 opacity-40" />
                  {searchQuery ? "No matching transactions found." : "No transactions yet — add one above."}
                </td>
              </tr>
            ) : (
              filteredTransactions.map((t, i) => (
                <tr
                  key={t.id}
                  className="border-t border-sand/60 hover:bg-sand/20 transition-colors animate-fade-up"
                  style={{ animationDelay: `${Math.min(i * 0.03, 0.3)}s` }}
                >
                  <td className="p-3 whitespace-nowrap">{t.txn_date?.slice(0, 10)}</td>
                  <td className="p-3">
                    <div className="font-medium text-ink">{t.description}</div>
                    {t.tags && (
                      <div className="flex gap-1 mt-1">
                        {t.tags.split(",").map((tag, idx) => (
                          <span key={idx} className="text-[10px] bg-sand text-ink/60 px-1.5 py-0.5 rounded uppercase tracking-wide border border-sand shadow-sm">
                            #{tag.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                    {t.items && (
                      <div className="mt-2 bg-sand/30 rounded-lg p-2 border border-sand">
                        <div className="text-[10px] font-semibold text-clay uppercase mb-1 flex items-center gap-1">
                          <Receipt size={10} /> Itemized Receipt
                        </div>
                        <ul className="space-y-1">
                          {JSON.parse(t.items).map((item: any, idx: number) => (
                            <li key={idx} className="flex justify-between text-[11px] text-ink/70">
                              <span>{item.name}</span>
                              <span className="font-medium">₹{item.price}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs inline-flex items-center gap-1 ${
                        CATEGORY_COLORS[t.category] || CATEGORY_COLORS.Other
                      }`}
                    >
                      {t.category}
                      <span title="AI Categorized" className="flex items-center">
                        <Sparkles size={10} className="opacity-70" />
                      </span>
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="font-medium">
                      {t.type === 'income' ? (
                        <span className="text-green-600 dark:text-green-400">+₹{parseFloat(t.amount).toFixed(2)}</span>
                      ) : (
                        <span className="text-ink">-₹{parseFloat(t.amount).toFixed(2)}</span>
                      )}
                    </div>
                    {t.is_recurring === 1 && (
                      <span className="text-[10px] text-clay block leading-tight mt-0.5 capitalize">({t.recurring_frequency})</span>
                    )}
                    {t.is_split === 1 && (
                      <div className="mt-1">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                          Group Split (Check Dashboard)
                        </span>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
