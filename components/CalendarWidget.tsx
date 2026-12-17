"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";

type Transaction = {
  id: string;
  description: string;
  amount: string;
  type: string;
  txn_date: string; // YYYY-MM-DD
};

export default function CalendarWidget() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(new Date().toISOString().slice(0, 10));
  const router = useRouter();

  useEffect(() => {
    async function fetchTxns() {
      try {
        const res = await fetch("/api/transactions");
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (res.ok) setTransactions(await res.json());
      } catch (e) {
        console.error("Failed to fetch transactions for calendar", e);
      }
    }
    fetchTxns();
  }, []);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null); // empty padding
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Get selected day data
  const selectedTxns = transactions.filter(t => t.txn_date?.slice(0, 10) === selectedDate);
  const selectedSpent = selectedTxns.filter(t => t.type !== 'income').reduce((sum, t) => sum + parseFloat(t.amount), 0);

  return (
    <div className="mt-4 rounded-2xl border border-mint bg-paper/75 p-3 shadow-sm backdrop-blur-sm">
      <div className="flex justify-between items-center mb-3">
        <h4 className="text-xs font-semibold text-moss">
          {currentDate.toLocaleString('default', { month: 'short' })} {year}
        </h4>
        <div className="flex gap-1">
          <button onClick={prevMonth} className="text-clay hover:text-ink"><ChevronLeft size={14} /></button>
          <button onClick={nextMonth} className="text-clay hover:text-ink"><ChevronRight size={14} /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="text-[10px] text-clay/70 font-medium">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {days.map((day, idx) => {
          if (!day) return <div key={idx} />;
          
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isSelected = selectedDate === dateStr;
          const isToday = new Date().toISOString().slice(0, 10) === dateStr;
          
          const dayTxns = transactions.filter(t => t.txn_date?.slice(0, 10) === dateStr);
          const hasTxns = dayTxns.length > 0;

          return (
            <button
              key={idx}
              onClick={() => setSelectedDate(dateStr)}
              className={`
                text-[10px] w-6 h-6 mx-auto rounded-full flex items-center justify-center transition-colors
                ${isSelected ? 'bg-moss text-paper font-bold' : 
                  isToday ? 'border border-moss text-moss font-bold' : 
                  hasTxns ? 'bg-mint/50 text-ink font-medium' : 'text-clay hover:bg-sand'}
              `}
            >
              {day}
            </button>
          );
        })}
      </div>

      {selectedDate && (
        <div className="mt-3 pt-3 border-t border-mint text-xs text-ink">
          <div className="flex justify-between items-end">
            <span className="font-medium text-moss">{selectedDate === new Date().toISOString().slice(0, 10) ? 'Today' : selectedDate.slice(5)}</span>
          </div>
          {selectedTxns.length > 0 ? (
            <div className="mt-1 text-clay leading-tight">
              {selectedTxns.length} transaction{selectedTxns.length > 1 ? 's' : ''}, <strong className="text-ink">₹{selectedSpent.toFixed(0)}</strong> spent
            </div>
          ) : (
            <div className="mt-1 text-clay/70 italic leading-tight">No transactions</div>
          )}
        </div>
      )}
    </div>
  );
}
