"use client";

import { useState, useRef, useEffect } from "react";
import { Download } from "lucide-react";

export default function ExportSessionButton({ scheduleId }: { scheduleId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleExport = async (forMessenger: boolean) => {
    setLoading(true);
    setIsOpen(false);

    try {
      const params = new URLSearchParams({
        format: "csv",
        as_calendar: "true",
        for_messenger: String(forMessenger),
        is_session: "true",
      });

      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
      const token = localStorage.getItem("access_token") || localStorage.getItem("token");

      const response = await fetch(`${API_BASE_URL}/v1/schedules/${scheduleId}/export?${params.toString()}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!response.ok) {
        throw new Error("Ошибка при экспорте");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `session-${scheduleId}-${forMessenger ? "messenger-" : ""}${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert("Ошибка при экспорте сессии");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={loading}
        className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-gradient-to-r from-red-500 to-orange-500 rounded-lg hover:from-red-600 hover:to-orange-600 transition-all duration-200 shadow-sm disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        {loading ? "Экспорт..." : "Экспорт сессии"}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-50 overflow-hidden">
          <div className="p-3 border-b border-gray-100 bg-gray-50">
            <h3 className="text-sm font-semibold text-gray-900">Формат экспорта сессии</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Будут выгружены только экзамены и зачёты
            </p>
          </div>

          <div className="p-2 space-y-1">
            <button
              onClick={() => handleExport(false)}
              disabled={loading}
              className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-indigo-50 transition-colors group text-left disabled:opacity-50"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 text-blue-600 group-hover:bg-blue-200 transition-colors shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-gray-900 group-hover:text-indigo-700">
                  Обычный CSV
                </h4>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                  Стандартный формат для печати и архива
                </p>
              </div>
            </button>

            <button
              onClick={() => handleExport(true)}
              disabled={loading}
              className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-indigo-50 transition-colors group text-left disabled:opacity-50"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-purple-100 text-purple-600 group-hover:bg-purple-200 transition-colors shrink-0">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-gray-900 group-hover:text-indigo-700">
                  CSV для мессенджера
                </h4>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                  Формат с внешними ID для интеграции
                </p>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}