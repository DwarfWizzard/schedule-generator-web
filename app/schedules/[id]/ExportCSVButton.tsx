"use client";

import { getAccessToken, getPublicApiBaseUrl } from "@/app/lib/apiFetch";
import { useState, useRef, useEffect } from "react";

export default function ExportCSVButton({ scheduleId }: { scheduleId: string }) {
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [calendarFormat, setCalendarFormat] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleExport(forMessenger: boolean) {
    setLoading(true);
    setIsOpen(false);
    try {
      const response = await fetch(
        `${getPublicApiBaseUrl()}/v1/schedules/${scheduleId}/export?format=csv&as_calendar=${calendarFormat}&for_messenger=${forMessenger}`,
        {
          headers: {
            Authorization: `Bearer ${getAccessToken() || ''}`,
          },
        }
      );
      
      if (!response.ok) {
        throw new Error("Ошибка при выгрузке CSV");
      }

      const contentDisposition = response.headers.get('Content-Disposition') || '';
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      const filename = filenameMatch?.[1]?.replace(/['"]/g, '') || `schedule-${scheduleId}.csv`;

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert("Ошибка: " + (error instanceof Error ? error.message : "Неизвестная ошибка"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center space-x-3">
      {/* Чекбокс календарного формата */}
      <label className="flex items-center cursor-pointer group">
        <input
          type="checkbox"
          checked={calendarFormat}
          onChange={(e) => setCalendarFormat(e.target.checked)}
          className="mr-2 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={true} // TODO: use userRole != UserRole.admin
        />
        <p className="text-sm text-gray-600 group-hover:text-gray-800 transition select-none">Календарный формат</p>
      </label>

      {/* Dropdown кнопка */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          disabled={loading}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Выгрузка...
            </>
          ) : (
            <>
              <span>📥 Экспорт CSV</span>
              <svg className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </>
          )}
        </button>

        {isOpen && !loading && (
          <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
            <div className="py-1">
              <button
                onClick={() => handleExport(false)}
                className="w-full text-left px-4 py-3 hover:bg-blue-50 transition flex items-start gap-3 group"
              >
                <span className="text-xl mt-0.5 group-hover:scale-110 transition-transform">📄</span>
                <div>
                  <div className="font-semibold text-gray-900 text-sm">Обычный CSV</div>
                  <div className="text-xs text-gray-500 mt-0.5">Стандартный формат для Excel / Google Таблиц</div>
                </div>
              </button>
              
              <div className="border-t border-gray-100 my-1"></div>
              
              <button
                onClick={() => handleExport(true)}
                className="w-full text-left px-4 py-3 hover:bg-purple-50 transition flex items-start gap-3 group"
              >
                <span className="text-xl mt-0.5 group-hover:scale-110 transition-transform">💬</span>
                <div>
                  <div className="font-semibold text-gray-900 text-sm">Для мессенджера (MAX)</div>
                  <div className="text-xs text-gray-500 mt-0.5">Выгрузка для использования в мессенджере</div>
                </div>
              </button>
            </div>
            <div className="bg-gray-50 px-4 py-2 text-xs text-gray-500 border-t border-gray-100">
              Календарный формат: {calendarFormat ? 'Включен' : 'Выключен'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

