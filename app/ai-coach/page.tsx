"use client";

import { useState } from "react";
import { Sparkles, Send, User, Bot, Lightbulb } from "lucide-react";

export default function AICoachPage() {
  const [query, setQuery] = useState("");
  const [chat, setChat] = useState([
    { role: "ai", text: "Hi! I'm your AI Financial Coach. How can I help you stretch your grants or budget today?" }
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const suggestions = [
    "Can I afford a trip next month?",
    "How long will my grant last?",
    "Find me unused subscriptions",
  ];

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!query.trim() || isLoading) return;
    
    const userQuery = query;
    // Optimistic UI update
    setChat((prev) => [...prev, { role: "user", text: userQuery }]);
    setQuery("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userQuery }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        setChat((prev) => [...prev, { role: "ai", text: `Error: ${data.error || "Failed to fetch AI response."}` }]);
        return;
      }
      
      setChat((prev) => [...prev, { role: "ai", text: data.response }]);
    } catch (err) {
      setChat((prev) => [...prev, { role: "ai", text: "Network error occurred." }]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="animate-fade-up max-w-4xl mx-auto flex flex-col h-[calc(100vh-6rem)]">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-moss text-paper rounded-lg shadow-sm">
          <Sparkles size={24} />
        </div>
        <div>
          <h2 className="font-display text-3xl text-ink">AI Financial Coach</h2>
          <p className="text-sm text-clay mt-1">Smart insights tailored to your student lifecycle.</p>
        </div>
      </div>

      <div className="card flex-1 flex flex-col rounded-2xl overflow-hidden shadow-sm">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-paper/30">
          {chat.map((msg, idx) => (
            <div key={idx} className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === "user" ? "bg-mint text-moss" : "bg-moss text-paper"}`}>
                {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`max-w-[75%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm border ${msg.role === "user" ? "bg-moss text-paper border-moss rounded-tr-sm" : "bg-sand text-ink border-mint rounded-tl-sm"}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {/* Typing indicator shown while waiting for AI response */}
          {isLoading && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-moss text-paper">
                <Bot size={16} />
              </div>
              <div className="p-4 rounded-2xl bg-sand border border-mint rounded-tl-sm flex items-center gap-1.5">
                <span className="w-2 h-2 bg-moss/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-moss/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-moss/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-sand border-t border-mint">
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
            {suggestions.map((s, i) => (
              <button 
                key={i}
                onClick={() => setQuery(s)}
                className="flex items-center gap-2 whitespace-nowrap text-xs font-medium bg-paper border border-mint text-clay px-3 py-1.5 rounded-full hover:bg-mint/30 hover:text-ink transition-colors"
              >
                <Lightbulb size={12} className="text-moss" />
                {s}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-end gap-3">
            <textarea
              className="flex-1 border border-mint rounded-xl px-4 py-3 text-ink bg-paper/50 focus:bg-sand transition-colors focus:ring-2 focus:ring-moss/20 focus:border-moss/50 focus:outline-none resize-none"
              rows={2}
              placeholder="Ask anything about your budget, grants, or spending habits..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            />
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              className="h-12 w-12 flex items-center justify-center rounded-xl bg-moss text-paper hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shrink-0"
            >
              <Send size={18} className="ml-1" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
