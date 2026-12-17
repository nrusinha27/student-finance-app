"use client";

import { TrendingDown, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";

interface StatCard {
  title: string;
  value: string | number;
  change?: number; // percentage change
  icon: React.ReactNode;
  color: "moss" | "error" | "mint" | "clay";
  trend?: "up" | "down" | "neutral";
}

interface AnalyticsStatsProps {
  stats: StatCard[];
}

const colorStyles = {
  moss: "bg-moss/10 text-moss border-moss/20",
  error: "bg-error/10 text-error border-error/20",
  mint: "bg-mint/10 text-mint border-mint/20",
  clay: "bg-clay/10 text-clay border-clay/20",
};

export default function AnalyticsStats({ stats }: AnalyticsStatsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {stats.map((stat, idx) => (
        <div
          key={idx}
          className={`border rounded-lg p-4 ${colorStyles[stat.color]}`}
        >
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-lg bg-current/10">{stat.icon}</div>
            {stat.change !== undefined && (
              <div
                className={`text-xs font-semibold flex items-center gap-1 ${
                  stat.trend === "up"
                    ? "text-error"
                    : stat.trend === "down"
                    ? "text-moss"
                    : "text-clay"
                }`}
              >
                {stat.trend === "up" ? (
                  <TrendingUp size={14} />
                ) : stat.trend === "down" ? (
                  <TrendingDown size={14} />
                ) : null}
                {Math.abs(stat.change)}%
              </div>
            )}
          </div>

          <h3 className="text-sm font-medium text-ink/70 mb-1">{stat.title}</h3>
          <p className="text-2xl font-bold text-ink">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}
