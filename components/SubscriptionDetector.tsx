"use client";

import { useState, useEffect } from "react";
import { AlertCircle, Zap, Trash2, ChevronDown, ChevronUp } from "lucide-react";

interface Subscription {
  id: string;
  name: string;
  amount: number;
  frequency: string;
  merchant: string;
  daysUntilNext: number;
  isProbablyActive: boolean;
  lastOccurrence: string;
}

interface SubscriptionDetectorProps {
  transactions: any[];
  onCancelSubscription?: (subscriptionId: string) => void;
}

export default function SubscriptionDetector({
  transactions,
  onCancelSubscription,
}: SubscriptionDetectorProps) {
  const [detectedSubscriptions, setDetectedSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    detectSubscriptions();
  }, [transactions]);

  function detectSubscriptions() {
    setLoading(true);

    // Group transactions by description/merchant
    const grouped: Record<string, any[]> = {};

    transactions.forEach((txn) => {
      const key = txn.description.toLowerCase();
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(txn);
    });

    const subscriptions: Subscription[] = [];

    // Analyze patterns
    Object.entries(grouped).forEach(([merchant, txns]) => {
      if (txns.length < 2) return; // Need at least 2 occurrences

      // Sort by date
      const sorted = [...txns].sort(
        (a, b) => new Date(b.txn_date).getTime() - new Date(a.txn_date).getTime()
      );

      // Check if amounts are similar (within 10%)
      const amounts = sorted.map((t) => parseFloat(t.amount));
      const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const sameAmount = amounts.every(
        (a) => Math.abs(a - avgAmount) / avgAmount < 0.1
      );

      if (!sameAmount) return; // Different amounts, not a subscription

      // Check frequency
      const dates = sorted.map((t) => new Date(t.txn_date).getTime());
      const intervals: number[] = [];
      for (let i = 1; i < dates.length; i++) {
        intervals.push((dates[i - 1] - dates[i]) / (1000 * 60 * 60 * 24));
      }

      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const avgIntervalRounded = Math.round(avgInterval / 7) * 7; // Round to nearest week

      // Detect frequency
      let frequency = "Unknown";
      if (avgInterval < 2) frequency = "Daily";
      else if (avgInterval < 10) frequency = "Weekly";
      else if (avgInterval < 35) frequency = "Monthly";
      else if (avgInterval < 100) frequency = "Quarterly";
      else frequency = "Yearly";

      // Check if probably active (last occurrence recent - within expected interval + 10 days)
      const daysSinceLastTxn = (new Date().getTime() - dates[0]) / (1000 * 60 * 60 * 24);
      const isProbablyActive = daysSinceLastTxn <= avgInterval * 1.3;

      // Calculate days until next occurrence
      const daysUntilNext = Math.max(
        0,
        Math.round(avgInterval - daysSinceLastTxn)
      );

      subscriptions.push({
        id: `${merchant}-${avgAmount}`,
        name: merchant,
        amount: avgAmount,
        frequency,
        merchant: sorted[0].description,
        daysUntilNext,
        isProbablyActive,
        lastOccurrence: sorted[0].txn_date,
      });
    });

    setDetectedSubscriptions(subscriptions.filter((s) => s.isProbablyActive));
    setLoading(false);
  }

  const visibleSubscriptions = detectedSubscriptions.filter(
    (s) => !dismissedIds.has(s.id)
  );

  if (!detectedSubscriptions.length) {
    return (
      <div className="bg-mint/10 border border-mint/30 rounded-lg p-6 text-center">
        <Zap size={24} className="mx-auto mb-3 text-moss" />
        <p className="text-clay">No subscriptions detected.</p>
        <p className="text-sm text-clay/60 mt-1">
          Subscriptions appear after we see repeated charges from the same merchant.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-ink/5 rounded-lg border border-mint/30 overflow-hidden">
      {/* Header */}
      <div
        className="bg-gradient-to-r from-mint/20 to-mint/10 p-4 flex items-center justify-between cursor-pointer hover:bg-mint/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <AlertCircle className="text-error" size={20} />
          <div>
            <h3 className="font-semibold text-moss">
              {visibleSubscriptions.length} Subscription
              {visibleSubscriptions.length !== 1 ? "s" : ""} Detected
            </h3>
            <p className="text-xs text-clay">
              Review and manage your recurring charges
            </p>
          </div>
        </div>
        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="divide-y divide-mint/20">
          {loading ? (
            <div className="p-6 text-center text-clay">Analyzing transactions...</div>
          ) : visibleSubscriptions.length === 0 ? (
            <div className="p-6 text-center text-clay">
              All subscriptions dismissed
            </div>
          ) : (
            visibleSubscriptions.map((sub) => (
              <div
                key={sub.id}
                className="p-4 flex items-start justify-between hover:bg-sand/30 transition-colors"
              >
                <div className="flex-1">
                  <p className="font-semibold text-ink">{sub.name}</p>
                  <div className="flex items-center gap-4 mt-2 text-sm text-clay">
                    <span>₹{sub.amount.toFixed(2)}</span>
                    <span className="text-clay/60">•</span>
                    <span>{sub.frequency}</span>
                    <span className="text-clay/60">•</span>
                    <span>
                      {sub.daysUntilNext === 0
                        ? "Due soon"
                        : `Due in ${sub.daysUntilNext} days`}
                    </span>
                  </div>
                  <p className="text-xs text-clay/60 mt-1">
                    Last charge: {sub.lastOccurrence}
                  </p>
                </div>

                <button
                  onClick={() => {
                    onCancelSubscription?.(sub.id);
                    setDismissedIds((prev) => new Set([...prev, sub.id]));
                  }}
                  className="ml-4 p-2 text-error hover:bg-error/10 rounded-lg transition-colors flex-shrink-0"
                  title="Dismiss this subscription"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
