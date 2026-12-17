"use client";

import { useState } from "react";
import { Plus, X, TrendingDown, TrendingUp } from "lucide-react";

interface QuickAddProps {
  onAddExpense: (amount: number, description: string) => void;
  onAddIncome: (amount: number, description: string) => void;
}

export default function QuickAddFloatingButton({
  onAddExpense,
  onAddIncome,
}: QuickAddProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showForm, setShowForm] = useState<"expense" | "income" | null>(null);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  async function handleSubmit(type: "expense" | "income") {
    if (!amount || !description) return;

    setIsProcessing(true);
    const numAmount = parseFloat(amount);

    try {
      if (type === "expense") {
        onAddExpense(numAmount, description);
      } else {
        onAddIncome(numAmount, description);
      }

      setAmount("");
      setDescription("");
      setShowForm(null);
      setIsOpen(false);
    } finally {
      setIsProcessing(false);
    }
  }

  if (showForm) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <div className="bg-white dark:bg-ink/10 rounded-lg shadow-lg border border-mint/30 p-6 w-80 md:w-96">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-ink">
              Add {showForm === "expense" ? "Expense" : "Income"}
            </h3>
            <button
              onClick={() => setShowForm(null)}
              className="p-1 hover:bg-sand rounded transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="space-y-4">
            <input
              type="text"
              placeholder="Description (e.g., Coffee, Grocery)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-mint/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30"
              maxLength={100}
            />

            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-clay">
                ₹
              </span>
              <input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-8 pr-3 py-2 border border-mint/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30"
                step="0.01"
                min="0"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowForm(null);
                  setAmount("");
                  setDescription("");
                }}
                className="flex-1 px-4 py-2 bg-sand text-ink rounded-lg hover:bg-sand/80 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSubmit(showForm)}
                disabled={!amount || !description || isProcessing}
                className="flex-1 px-4 py-2 bg-moss text-sand rounded-lg hover:bg-moss/90 transition-colors font-medium disabled:opacity-50"
              >
                {isProcessing ? "Adding..." : "Add"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-moss to-moss/80 text-sand shadow-lg hover:shadow-xl transform hover:scale-110 transition-all flex items-center justify-center group"
        title="Quick add transaction"
      >
        <Plus size={24} className="group-hover:rotate-90 transition-transform" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Menu */}
      <div className="absolute bottom-20 right-0 flex flex-col gap-2">
        {/* Add Expense */}
        <button
          onClick={() => setShowForm("expense")}
          className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-ink/10 rounded-lg shadow-lg border border-error/30 hover:bg-error/5 transition-colors group"
        >
          <div className="p-2 bg-error/10 rounded-lg group-hover:bg-error/20 transition-colors">
            <TrendingDown size={18} className="text-error" />
          </div>
          <span className="font-medium text-ink whitespace-nowrap">Expense</span>
        </button>

        {/* Add Income */}
        <button
          onClick={() => setShowForm("income")}
          className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-ink/10 rounded-lg shadow-lg border border-moss/30 hover:bg-moss/5 transition-colors group"
        >
          <div className="p-2 bg-moss/10 rounded-lg group-hover:bg-moss/20 transition-colors">
            <TrendingUp size={18} className="text-moss" />
          </div>
          <span className="font-medium text-ink whitespace-nowrap">Income</span>
        </button>
      </div>

      {/* Main Button */}
      <button
        onClick={() => setIsOpen(false)}
        className="w-14 h-14 rounded-full bg-gradient-to-br from-moss to-moss/80 text-sand shadow-lg hover:shadow-xl transform hover:scale-110 transition-all flex items-center justify-center"
        title="Close menu"
      >
        <X size={24} />
      </button>
    </div>
  );
}
