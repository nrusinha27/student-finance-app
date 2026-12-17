"use client";

import { AlertCircle, CheckCircle, TrendingUp } from "lucide-react";
import {
  calculateFinancialHealthScore,
  getScoreColor,
  getScoreBgColor,
} from "@/lib/financialHealth";

interface FinancialHealthCardProps {
  totalBudget: number;
  totalSpent: number;
  budgetRemaining: number;
  dailyBurnRate: number;
  daysLeftInMonth: number;
  savingsGoalProgress: number;
  recurringExpenses: number;
  totalIncome: number;
  hasEmergencyFund: boolean;
}

export default function FinancialHealthCard(props: FinancialHealthCardProps) {
  const { score, grade, factors } = calculateFinancialHealthScore(props);

  const getStatusIcon = () => {
    if (score >= 80) return <CheckCircle className="text-moss" size={24} />;
    if (score >= 60) return <TrendingUp className="text-clay" size={24} />;
    return <AlertCircle className="text-error" size={24} />;
  };

  return (
    <div
      className={`rounded-lg border border-mint/30 p-6 ${getScoreBgColor(score)}`}
    >
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-moss mb-1">
            Financial Health Score
          </h3>
          <p className="text-sm text-clay">
            Your overall financial wellbeing rating
          </p>
        </div>
        {getStatusIcon()}
      </div>

      {/* Score Display */}
      <div className="mb-6 p-4 bg-white/50 dark:bg-ink/10 rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-clay font-medium">Score</span>
          <span className={`text-4xl font-bold ${getScoreColor(score)}`}>
            {score}
          </span>
        </div>
        <div className="w-full bg-sand/50 rounded-full h-2 mb-2">
          <div
            className={`h-full rounded-full transition-all ${
              score >= 80 ? "bg-moss" : score >= 60 ? "bg-clay" : "bg-error"
            }`}
            style={{ width: `${score}%` }}
          />
        </div>
        <p className={`text-sm font-semibold ${getScoreColor(score)}`}>
          {grade}
        </p>
      </div>

      {/* Factors */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-clay/70 uppercase tracking-wide mb-3">
          Key Factors
        </p>
        {factors.slice(0, 5).map((factor, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between p-2 bg-white/30 dark:bg-ink/5 rounded"
          >
            <div>
              <p className="text-sm font-medium text-ink">{factor.name}</p>
              <p className="text-xs text-clay/70">{factor.description}</p>
            </div>
            <span
              className={`text-sm font-bold ${
                factor.score > 0 ? "text-moss" : "text-error"
              }`}
            >
              {factor.score > 0 ? "+" : ""}
              {factor.score}
            </span>
          </div>
        ))}
      </div>

      {/* Tips */}
      <div className="mt-6 p-3 bg-mint/10 border border-mint/30 rounded-lg">
        <p className="text-xs font-semibold text-moss mb-1">💡 Quick Tip</p>
        {score < 50 && (
          <p className="text-xs text-clay">
            Focus on reducing daily spending to improve your score quickly.
          </p>
        )}
        {score >= 50 && score < 70 && (
          <p className="text-xs text-clay">
            Try setting savings goals to reach that A grade!
          </p>
        )}
        {score >= 70 && score < 85 && (
          <p className="text-xs text-clay">
            You're doing great! Keep this momentum and build your emergency fund.
          </p>
        )}
        {score >= 85 && (
          <p className="text-xs text-clay">
            Excellent work! You're on track to achieve your financial goals.
          </p>
        )}
      </div>
    </div>
  );
}
