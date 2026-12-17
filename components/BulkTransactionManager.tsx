"use client";

import { useState } from "react";
import { Trash2, Copy, CheckSquare, Square } from "lucide-react";

interface BulkTransactionsProps {
  transactions: any[];
  onBulkDelete: (ids: string[]) => void;
  onBulkCategorize?: (ids: string[], category: string) => void;
}

const CATEGORIES = [
  "Food",
  "Transport",
  "Rent",
  "Utilities",
  "Entertainment",
  "Education",
  "Shopping",
  "Health",
  "Other",
];

export default function BulkTransactionManager({
  transactions,
  onBulkDelete,
  onBulkCategorize,
}: BulkTransactionsProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [bulkCategory, setBulkCategory] = useState("Other");

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === transactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(transactions.map((t) => t.id)));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    if (
      confirm(
        `Delete ${selectedIds.size} transaction${selectedIds.size > 1 ? "s" : ""}?`
      )
    ) {
      onBulkDelete(Array.from(selectedIds));
      setSelectedIds(new Set());
      setShowBulkActions(false);
    }
  };

  const handleBulkCategorize = () => {
    if (selectedIds.size === 0) return;
    onBulkCategorize?.(Array.from(selectedIds), bulkCategory);
    setSelectedIds(new Set());
    setShowBulkActions(false);
  };

  if (transactions.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Bulk Action Toolbar */}
      {showBulkActions && selectedIds.size > 0 && (
        <div className="bg-moss/10 border border-moss/30 rounded-lg p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-moss">
              {selectedIds.size} selected
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Bulk Categorize */}
            {onBulkCategorize && (
              <>
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="px-3 py-2 border border-moss/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30 bg-white text-sm"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleBulkCategorize}
                  className="px-4 py-2 bg-moss/20 text-moss rounded-lg hover:bg-moss/30 transition-colors font-medium text-sm"
                >
                  <Copy size={16} className="inline mr-2" />
                  Apply Category
                </button>
              </>
            )}

            {/* Bulk Delete */}
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-error/20 text-error rounded-lg hover:bg-error/30 transition-colors font-medium text-sm"
            >
              <Trash2 size={16} className="inline mr-2" />
              Delete
            </button>

            {/* Close */}
            <button
              onClick={() => {
                setShowBulkActions(false);
                setSelectedIds(new Set());
              }}
              className="px-4 py-2 bg-sand text-ink rounded-lg hover:bg-sand/80 transition-colors font-medium text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Selection Mode Toggle */}
      {!showBulkActions && (
        <button
          onClick={() => setShowBulkActions(true)}
          className="text-sm text-clay hover:text-ink transition-colors flex items-center gap-2"
        >
          <CheckSquare size={16} />
          Select Multiple
        </button>
      )}

      {/* Transactions Table with Selection */}
      {showBulkActions && (
        <div className="bg-white dark:bg-ink/5 rounded-lg border border-mint/20 overflow-hidden">
          {/* Header with Select All */}
          <div className="p-4 border-b border-mint/20 flex items-center gap-3 bg-sand/30">
            <button
              onClick={toggleSelectAll}
              className="p-2 hover:bg-sand rounded transition-colors"
              title={
                selectedIds.size === transactions.length
                  ? "Deselect all"
                  : "Select all"
              }
            >
              {selectedIds.size === transactions.length ? (
                <CheckSquare className="text-moss" size={20} />
              ) : (
                <Square className="text-clay" size={20} />
              )}
            </button>
            <span className="text-sm font-semibold text-clay">
              {selectedIds.size === transactions.length
                ? "All selected"
                : "Select transactions"}
            </span>
          </div>

          {/* Transaction Rows */}
          <div className="divide-y divide-mint/20 max-h-96 overflow-y-auto">
            {transactions.map((txn) => (
              <div
                key={txn.id}
                className={`p-3 flex items-center gap-3 hover:bg-sand/20 transition-colors cursor-pointer ${
                  selectedIds.has(txn.id) ? "bg-moss/10" : ""
                }`}
                onClick={() => toggleSelect(txn.id)}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSelect(txn.id);
                  }}
                  className="p-2 hover:bg-sand rounded transition-colors flex-shrink-0"
                >
                  {selectedIds.has(txn.id) ? (
                    <CheckSquare className="text-moss" size={18} />
                  ) : (
                    <Square className="text-clay/50" size={18} />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-ink truncate">
                    {txn.description}
                  </p>
                  <p className="text-xs text-clay">{txn.txn_date}</p>
                </div>

                <div className="text-right flex-shrink-0">
                  <p
                    className={`font-medium ${
                      txn.type === "income" ? "text-moss" : "text-error"
                    }`}
                  >
                    {txn.type === "income" ? "+" : "-"}₹{parseFloat(
                      txn.amount
                    ).toFixed(2)}
                  </p>
                  <p className="text-xs text-clay">{txn.category}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
