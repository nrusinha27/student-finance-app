/**
 * Financial Health Score Calculator
 * Generates a 0-100 score based on user's financial metrics
 */

interface FinancialMetrics {
  totalBudget: number;
  totalSpent: number;
  budgetRemaining: number;
  dailyBurnRate: number;
  daysLeftInMonth: number;
  savingsGoalProgress: number; // 0-1
  recurringExpenses: number;
  totalIncome: number;
  hasEmergencyFund: boolean;
}

export function calculateFinancialHealthScore(
  metrics: FinancialMetrics
): { score: number; grade: string; factors: HealthFactor[] } {
  const factors: HealthFactor[] = [];
  let score = 50; // Start at 50 (neutral)

  // Factor 1: Budget Adherence (25 points)
  if (metrics.totalBudget > 0) {
    const budgetUtilization = metrics.totalSpent / metrics.totalBudget;
    if (budgetUtilization <= 0.7) {
      score += 25;
      factors.push({
        name: "Budget Control",
        score: 25,
        description: "Spending well under budget",
      });
    } else if (budgetUtilization <= 0.9) {
      score += 15;
      factors.push({
        name: "Budget Control",
        score: 15,
        description: "On track with budget",
      });
    } else if (budgetUtilization <= 1.0) {
      score += 5;
      factors.push({
        name: "Budget Control",
        score: 5,
        description: "Close to budget limit",
      });
    } else {
      score -= 10;
      factors.push({
        name: "Budget Control",
        score: -10,
        description: "Budget exceeded",
      });
    }
  }

  // Factor 2: Burn Rate Safety (20 points)
  if (metrics.daysLeftInMonth > 0 && metrics.totalBudget > 0) {
    const projectedSpend = metrics.dailyBurnRate * metrics.daysLeftInMonth;
    const safetyMargin = (metrics.totalBudget - projectedSpend) / metrics.totalBudget;

    if (safetyMargin > 0.2) {
      score += 20;
      factors.push({
        name: "Burn Rate Safety",
        score: 20,
        description: "Comfortable spending pace",
      });
    } else if (safetyMargin > 0.05) {
      score += 10;
      factors.push({
        name: "Burn Rate Safety",
        score: 10,
        description: "Moderate spending pace",
      });
    } else if (safetyMargin >= 0) {
      score += 0;
      factors.push({
        name: "Burn Rate Safety",
        score: 0,
        description: "High spending pace",
      });
    } else {
      score -= 15;
      factors.push({
        name: "Burn Rate Safety",
        score: -15,
        description: "Will exceed budget",
      });
    }
  }

  // Factor 3: Savings Goals (15 points)
  if (metrics.savingsGoalProgress > 0.5) {
    score += 15;
    factors.push({
      name: "Savings Progress",
      score: 15,
      description: `${Math.round(metrics.savingsGoalProgress * 100)}% toward goals`,
    });
  } else if (metrics.savingsGoalProgress > 0.2) {
    score += 8;
    factors.push({
      name: "Savings Progress",
      score: 8,
      description: `${Math.round(metrics.savingsGoalProgress * 100)}% toward goals`,
    });
  }

  // Factor 4: Income vs Expenses (20 points)
  if (metrics.totalIncome > 0) {
    const expenseRatio = metrics.totalSpent / metrics.totalIncome;
    if (expenseRatio < 0.7) {
      score += 20;
      factors.push({
        name: "Income Health",
        score: 20,
        description: "Expenses well under income",
      });
    } else if (expenseRatio < 0.9) {
      score += 10;
      factors.push({
        name: "Income Health",
        score: 10,
        description: "Expenses moderate vs income",
      });
    } else if (expenseRatio <= 1.0) {
      score += 0;
      factors.push({
        name: "Income Health",
        score: 0,
        description: "Expenses near income level",
      });
    } else {
      score -= 20;
      factors.push({
        name: "Income Health",
        score: -20,
        description: "Spending exceeds income",
      });
    }
  }

  // Factor 5: Emergency Fund (10 points)
  if (metrics.hasEmergencyFund) {
    score += 10;
    factors.push({
      name: "Emergency Fund",
      score: 10,
      description: "Have emergency savings",
    });
  }

  // Clamp score between 0-100
  const finalScore = Math.max(0, Math.min(100, score));

  return {
    score: Math.round(finalScore),
    grade: getGrade(finalScore),
    factors: factors.sort((a, b) => b.score - a.score),
  };
}

interface HealthFactor {
  name: string;
  score: number;
  description: string;
}

function getGrade(score: number): string {
  if (score >= 90) return "A+ (Excellent)";
  if (score >= 80) return "A (Great)";
  if (score >= 70) return "B (Good)";
  if (score >= 60) return "C (Fair)";
  if (score >= 50) return "D (Poor)";
  return "F (Critical)";
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-moss"; // Green
  if (score >= 60) return "text-clay"; // Orange
  if (score >= 40) return "text-error/70"; // Red-ish
  return "text-error"; // Red
}

export function getScoreBgColor(score: number): string {
  if (score >= 80) return "bg-moss/10";
  if (score >= 60) return "bg-clay/10";
  if (score >= 40) return "bg-error/5";
  return "bg-error/10";
}
