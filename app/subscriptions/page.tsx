"use client";

import { useEffect, useState } from "react";
import { SkeletonBlock } from "@/components/Skeleton";
import { Repeat, Zap, AlertCircle, CreditCard, Trash2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useRouter } from "next/navigation";

type Transaction = {
  id: string;
  description: string;
  amount: string;
  category: string;
  txn_date: string;
  is_recurring: number;
  recurring_frequency: string;
};

type Subscription = {
  description: string;
  amount: number;
  frequency: string;
  category: string;
  last_paid: string;
};

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const showToast = useToast();
  const router = useRouter();

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/transactions");
      if (res.status === 401) {
        showToast("Session expired — please log in again", "error");
        router.push("/login");
        return;
      }
      if (!res.ok) {
        showToast("Couldn't load subscriptions. Please refresh.", "error");
        setLoading(false);
        return;
      }
      const data: Transaction[] = await res.json();
      
      // Filter only recurring transactions
      const recurring = data.filter(t => t.is_recurring === 1);
      
      // Group by description (case-insensitive) to find unique subscriptions
      const subMap = new Map<string, Subscription>();
      
      recurring.forEach(t => {
        const key = t.description.toLowerCase().trim();
        if (!subMap.has(key)) {
          subMap.set(key, {
            description: t.description,
            amount: parseFloat(t.amount),
            frequency: t.recurring_frequency || 'monthly',
            category: t.category,
            last_paid: t.txn_date
          });
        } else {
          // If we found a newer one, update last_paid
          const existing = subMap.get(key)!;
          if (t.txn_date > existing.last_paid) {
            existing.last_paid = t.txn_date;
            existing.amount = parseFloat(t.amount); // use latest price
          }
        }
      });

      setSubscriptions(Array.from(subMap.values()));
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="animate-fade-up h-full">
        <h2 className="font-display text-3xl mb-6 flex items-center gap-2 text-ink">
          <Repeat className="text-moss" size={28} />
          Smart Subscriptions
        </h2>
        <SkeletonBlock className="h-32 mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SkeletonBlock className="h-48" />
          <SkeletonBlock className="h-48" />
          <SkeletonBlock className="h-48" />
        </div>
      </div>
    );
  }

  // Calculate costs
  let totalMonthly = 0;
  subscriptions.forEach(sub => {
    if (sub.frequency === 'monthly') totalMonthly += sub.amount;
    else if (sub.frequency === 'yearly') totalMonthly += (sub.amount / 12);
    else if (sub.frequency === 'weekly') totalMonthly += (sub.amount * 4);
  });

  const totalYearly = totalMonthly * 12;

  return (
    <div className="animate-fade-up h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-display text-3xl flex items-center gap-2 text-ink">
          <Repeat className="text-moss" size={28} />
          Smart Subscriptions
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="card rounded-2xl p-6 bg-gradient-to-br from-moss/10 to-transparent border-l-4 border-l-moss flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-clay mb-1 uppercase tracking-wider">Total Fixed Monthly</h3>
            <p className="text-4xl font-display font-bold text-ink flex items-baseline gap-1">
              ₹{totalMonthly.toFixed(0)} <span className="text-sm text-clay font-normal">/mo</span>
            </p>
          </div>
          <div className="h-12 w-12 rounded-full bg-paper flex items-center justify-center text-moss shadow-sm border border-mint">
            <CreditCard size={24} />
          </div>
        </div>

        <div className="card rounded-2xl p-6 bg-gradient-to-br from-orange-500/10 to-transparent border-l-4 border-l-orange-500 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-clay mb-1 uppercase tracking-wider">Projected Yearly Impact</h3>
            <p className="text-4xl font-display font-bold text-orange-600 dark:text-orange-400 flex items-baseline gap-1">
              ₹{totalYearly.toFixed(0)} <span className="text-sm text-clay font-normal">/yr</span>
            </p>
          </div>
          <div className="h-12 w-12 rounded-full bg-paper flex items-center justify-center text-orange-500 shadow-sm border border-orange-500/20">
            <AlertCircle size={24} />
          </div>
        </div>
      </div>

      <h3 className="font-display text-xl text-ink mb-4 flex items-center gap-2">
        <Zap size={20} className="text-moss" />
        Active Subscriptions
      </h3>

      {subscriptions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-paper border border-sand rounded-2xl shadow-sm">
          <Repeat size={48} className="text-clay mb-4 opacity-50" />
          <h3 className="text-lg font-bold text-ink mb-1">No Subscriptions Found</h3>
          <p className="text-sm text-clay text-center max-w-sm">
            You don't have any recurring transactions. When you mark a transaction as "Recurring" in the Transactions tab, it will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subscriptions.map((sub, idx) => (
            <div key={idx} className="card rounded-2xl p-6 bg-paper border border-sand hover:border-moss/50 transition-colors group relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-moss/20"></div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-bold text-lg text-ink capitalize">{sub.description}</h4>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-sand text-clay capitalize border border-sand/50">
                    {sub.category}
                  </span>
                </div>
                <div className="text-right">
                  <p className="font-bold text-xl text-ink">₹{sub.amount}</p>
                  <p className="text-xs text-clay capitalize">{sub.frequency}</p>
                </div>
              </div>
              
              <div className="bg-sand/30 rounded-lg p-3 mt-4 border border-sand flex items-center justify-between">
                <span className="text-xs text-clay">Last Paid:</span>
                <span className="text-xs font-semibold text-ink">{new Date(sub.last_paid).toLocaleDateString()}</span>
              </div>
              
              <div className="mt-4 pt-4 border-t border-sand flex justify-between items-center">
                <span className="text-xs font-medium text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity">Yearly: ₹{(sub.frequency === 'monthly' ? sub.amount * 12 : sub.frequency === 'weekly' ? sub.amount * 52 : sub.amount).toFixed(0)}</span>
                <button 
                  className="text-xs text-clay hover:text-red-500 transition-colors flex items-center gap-1"
                  title="Cancel this subscription"
                >
                  <Trash2 size={14} />
                  Cancel
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
