"use client";

import { AlertTriangle, Bell, X } from "lucide-react";
import { useState, useEffect } from "react";

interface BudgetAlert {
  id: string;
  type: "warning" | "danger" | "info";
  title: string;
  message: string;
  action?: string;
}

interface BudgetAlertsProps {
  totalBudget: number;
  totalSpent: number;
  dailyBurnRate: number;
  daysLeftInMonth: number;
  savingsGoals: any[];
}

export default function BudgetAlerts({
  totalBudget,
  totalSpent,
  dailyBurnRate,
  daysLeftInMonth,
  savingsGoals,
}: BudgetAlertsProps) {
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    const newAlerts: BudgetAlert[] = [];

    // Budget utilization check
    if (totalBudget > 0) {
      const utilization = (totalSpent / totalBudget) * 100;

      if (utilization >= 90) {
        newAlerts.push({
          id: "budget-critical",
          type: "danger",
          title: "Budget Critical ⚠️",
          message: `You've spent ${utilization.toFixed(1)}% of your monthly budget. Only ₹${(
            totalBudget - totalSpent
          ).toFixed(2)} left.`,
          action: "Review spending",
        });
      } else if (utilization >= 75) {
        newAlerts.push({
          id: "budget-warning",
          type: "warning",
          title: "Budget Warning",
          message: `You've spent ${utilization.toFixed(1)}% of your monthly budget.`,
          action: "Check spending",
        });
      }

      // Burn rate projection
      if (daysLeftInMonth > 0) {
        const projectedTotal = totalSpent + dailyBurnRate * daysLeftInMonth;
        if (projectedTotal > totalBudget) {
          const overage = projectedTotal - totalBudget;
          newAlerts.push({
            id: "burn-rate",
            type: "warning",
            title: "Overspend Projection",
            message: `At your current pace, you'll overspend by ₹${overage.toFixed(
              2
            )} by month end.`,
            action: "Reduce spending",
          });
        }
      }
    }

    // Savings goals check
    if (savingsGoals && savingsGoals.length > 0) {
      const totalGoalTarget = savingsGoals.reduce(
        (sum, goal) => sum + goal.target_amount,
        0
      );
      const totalSaved = savingsGoals.reduce(
        (sum, goal) => sum + goal.saved_amount,
        0
      );

      if (totalSaved === 0 && totalGoalTarget > 0) {
        newAlerts.push({
          id: "no-savings",
          type: "info",
          title: "Start Saving",
          message: `You have ${savingsGoals.length} savings goal${
            savingsGoals.length > 1 ? "s" : ""
          } but haven't saved anything yet.`,
          action: "Add to savings",
        });
      }
    }

    // Daily burn rate check
    if (dailyBurnRate > 500) {
      newAlerts.push({
        id: "high-burn-rate",
        type: "warning",
        title: "High Daily Spending",
        message: `Your average daily spending is ₹${dailyBurnRate.toFixed(
          2
        )}, which is quite high.`,
        action: "Budget tips",
      });
    }

    setAlerts(newAlerts);
  }, [totalBudget, totalSpent, dailyBurnRate, daysLeftInMonth, savingsGoals]);

  const visibleAlerts = alerts.filter((a) => !dismissed.has(a.id));

  if (visibleAlerts.length === 0) {
    return null;
  }

  const dismissAlert = (id: string) => {
    setDismissed((prev) => new Set([...prev, id]));
  };

  const alertColors = {
    danger: "bg-error/10 border-error/30 text-error",
    warning: "bg-clay/10 border-clay/30 text-clay",
    info: "bg-mint/10 border-mint/30 text-mint",
  };

  return (
    <div className="space-y-2 mb-6">
      {visibleAlerts.map((alert) => (
        <div
          key={alert.id}
          className={`border rounded-lg p-4 flex items-start justify-between gap-3 ${
            alertColors[alert.type]
          }`}
        >
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <AlertTriangle size={20} className="flex-shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-semibold">{alert.title}</p>
              <p className="text-sm opacity-90 mt-1">{alert.message}</p>
              {alert.action && (
                <p className="text-xs opacity-75 mt-2 font-medium">
                  → {alert.action}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() => dismissAlert(alert.id)}
            className="p-1 hover:bg-current/20 rounded transition-colors flex-shrink-0"
            title="Dismiss"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
