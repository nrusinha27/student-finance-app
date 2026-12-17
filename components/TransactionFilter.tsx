"use client";

import { useState } from "react";
import { Search, Filter, X } from "lucide-react";

interface TransactionFilterProps {
  onSearchChange: (query: string) => void;
  onCategoryChange: (category: string) => void;
  onTypeChange: (type: string) => void;
  onDateRangeChange: (startDate: string, endDate: string) => void;
  searchQuery: string;
  selectedCategory: string;
  selectedType: string;
}

const CATEGORIES = [
  "All",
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

export default function TransactionFilter({
  onSearchChange,
  onCategoryChange,
  onTypeChange,
  onDateRangeChange,
  searchQuery,
  selectedCategory,
  selectedType,
}: TransactionFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const handleDateChange = () => {
    onDateRangeChange(startDate, endDate);
  };

  const resetFilters = () => {
    onSearchChange("");
    onCategoryChange("All");
    onTypeChange("All");
    onDateRangeChange("", "");
    setStartDate("");
    setEndDate("");
  };

  const hasActiveFilters =
    searchQuery ||
    selectedCategory !== "All" ||
    selectedType !== "All" ||
    startDate ||
    endDate;

  return (
    <div className="bg-white dark:bg-ink/5 rounded-lg border border-mint/30 p-4 mb-6">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
        {/* Search Input */}
        <div className="flex-1 min-w-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-clay/50" size={18} />
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-mint/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30 bg-sand/50 text-ink placeholder-clay/50"
            />
          </div>
        </div>

        {/* Filter Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-4 py-2 bg-sand border border-mint/30 rounded-lg hover:bg-mint/10 transition-colors md:w-auto"
        >
          <Filter size={18} />
          Filters
        </button>

        {/* Reset Button (visible when filters active) */}
        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-2 px-4 py-2 bg-error/10 text-error rounded-lg hover:bg-error/20 transition-colors"
          >
            <X size={18} />
            Reset
          </button>
        )}
      </div>

      {/* Filter Panel */}
      {isOpen && (
        <div className="mt-4 pt-4 border-t border-mint/20 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Category Filter */}
          <div>
            <label className="block text-sm font-semibold text-moss mb-2">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full px-3 py-2 border border-mint/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30 bg-white"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div>
            <label className="block text-sm font-semibold text-moss mb-2">Type</label>
            <select
              value={selectedType}
              onChange={(e) => onTypeChange(e.target.value)}
              className="w-full px-3 py-2 border border-mint/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30 bg-white"
            >
              <option value="All">All</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-sm font-semibold text-moss mb-2">Date Range</label>
            <div className="flex gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  handleDateChange();
                }}
                className="flex-1 px-2 py-2 border border-mint/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30 bg-white text-sm"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  handleDateChange();
                }}
                className="flex-1 px-2 py-2 border border-mint/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-moss/30 bg-white text-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
