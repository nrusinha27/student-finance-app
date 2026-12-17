"use client";

import { useState } from "react";
import { Download, FileJson, FileText } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface ExportButtonProps {
  category?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
}

export default function ExportButton({
  category = "All",
  type = "All",
  startDate = "",
  endDate = "",
}: ExportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const showToast = useToast();

  async function handleExport(format: "csv" | "json") {
    setExporting(true);
    try {
      const params = new URLSearchParams({
        format,
        category,
        type,
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
      });

      const response = await fetch(`/api/export?${params.toString()}`);

      if (!response.ok) {
        showToast("Failed to export transactions", "error");
        setExporting(false);
        return;
      }

      if (format === "json") {
        const data = await response.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], {
          type: "application/json",
        });
        downloadBlob(
          blob,
          `transactions_${new Date().toISOString().split("T")[0]}.json`
        );
      } else {
        const blob = await response.blob();
        downloadBlob(
          blob,
          `transactions_${new Date().toISOString().split("T")[0]}.csv`
        );
      }

      showToast(
        `Exported successfully as ${format.toUpperCase()}`,
        "success"
      );
      setIsOpen(false);
    } catch (error) {
      console.error("Export error:", error);
      showToast("Export failed. Please try again.", "error");
    } finally {
      setExporting(false);
    }
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-moss text-sand rounded-lg hover:bg-moss/90 transition-colors font-medium disabled:opacity-50"
        disabled={exporting}
      >
        <Download size={18} />
        Export
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-ink rounded-lg shadow-lg border border-mint/20 z-50 overflow-hidden">
          <button
            onClick={() => handleExport("csv")}
            disabled={exporting}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-sand/30 transition-colors text-left disabled:opacity-50"
          >
            <FileText size={18} className="text-clay" />
            <div>
              <p className="font-medium text-ink">CSV</p>
              <p className="text-xs text-clay">Excel compatible</p>
            </div>
          </button>

          <div className="border-t border-mint/20" />

          <button
            onClick={() => handleExport("json")}
            disabled={exporting}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-sand/30 transition-colors text-left disabled:opacity-50"
          >
            <FileJson size={18} className="text-moss" />
            <div>
              <p className="font-medium text-ink">JSON</p>
              <p className="text-xs text-clay">For data processing</p>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
