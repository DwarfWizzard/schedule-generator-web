"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  discipline?: string;
  date?: string;
  teacherName?: string;
  timeSlot?: string;
}

export default function DeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  discipline,
  date,
  teacherName,
  timeSlot,
}: DeleteConfirmationModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Рендерим модалку через портал в document.body — это решает проблему мерцания и обрезания
  return createPortal(
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      {/* Затемнение фона */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
        }}
      />

      {/* Модальное окно */}
      <div
        ref={modalRef}
        style={{
          position: "relative",
          backgroundColor: "white",
          borderRadius: "0.75rem",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          maxWidth: "24rem",
          width: "100%",
        }}
      >
        {/* Кнопка закрытия */}
        <button
          onClick={onClose}
          style={{
            position: "absolute",
            top: "0.75rem",
            right: "0.75rem",
            padding: "0.375rem",
            borderRadius: "0.5rem",
            color: "#9ca3af",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "#f3f4f6";
            e.currentTarget.style.color = "#4b5563";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "#9ca3af";
          }}
          title="Закрыть"
        >
          <X style={{ width: "1rem", height: "1rem" }} />
        </button>

        {/* Содержимое */}
        <div style={{ padding: "1.5rem" }}>
          {/* Иконка предупреждения */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "1rem" }}>
            <div
              style={{
                width: "3.5rem",
                height: "3.5rem",
                borderRadius: "9999px",
                backgroundColor: "#fef2f2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AlertTriangle style={{ width: "1.75rem", height: "1.75rem", color: "#dc2626" }} />
            </div>
          </div>

          {/* Заголовок */}
          <h3
            style={{
              fontSize: "1.125rem",
              fontWeight: 700,
              color: "#111827",
              textAlign: "center",
              marginBottom: "0.75rem",
              margin: "0 0 0.75rem 0",
            }}
          >
            Удалить занятие?
          </h3>

          {/* Карточка занятия */}
          {(discipline || date || teacherName || timeSlot) && (
            <div
              style={{
                backgroundColor: "#f9fafb",
                borderRadius: "0.5rem",
                padding: "0.75rem",
                marginBottom: "1rem",
                border: "1px solid #e5e7eb",
              }}
            >
              {discipline && (
                <p
                  style={{
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    color: "#111827",
                    marginBottom: "0.25rem",
                    margin: "0 0 0.25rem 0",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {discipline}
                </p>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                {date && (
                  <p
                    style={{
                      fontSize: "0.75rem",
                      color: "#6b7280",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.375rem",
                      margin: 0,
                    }}
                  >
                    <svg
                      style={{ width: "0.75rem", height: "0.75rem", color: "#9ca3af", flexShrink: 0 }}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {date}
                  </p>
                )}
                {timeSlot && (
                  <p
                    style={{
                      fontSize: "0.75rem",
                      color: "#6b7280",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.375rem",
                      margin: 0,
                    }}
                  >
                    <svg
                      style={{ width: "0.75rem", height: "0.75rem", color: "#9ca3af", flexShrink: 0 }}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {timeSlot}
                  </p>
                )}
                {teacherName && (
                  <p
                    style={{
                      fontSize: "0.75rem",
                      color: "#6b7280",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.375rem",
                      margin: 0,
                      overflow: "hidden",
                    }}
                  >
                    <svg
                      style={{ width: "0.75rem", height: "0.75rem", color: "#9ca3af", flexShrink: 0 }}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {teacherName}
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Описание */}
          <p
            style={{
              fontSize: "0.875rem",
              color: "#6b7280",
              textAlign: "center",
              marginBottom: "1.25rem",
              margin: "0 0 1.25rem 0",
            }}
          >
            Это действие нельзя отменить. Занятие будет удалено из расписания.
          </p>

          {/* Кнопки */}
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={onClose}
              style={{
                flex: 1,
                padding: "0.625rem 1rem",
                backgroundColor: "#f3f4f6",
                color: "#374151",
                borderRadius: "0.5rem",
                border: "none",
                fontWeight: 500,
                fontSize: "0.875rem",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#e5e7eb")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#f3f4f6")}
            >
              Отмена
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              style={{
                flex: 1,
                padding: "0.625rem 1rem",
                backgroundColor: "#dc2626",
                color: "white",
                borderRadius: "0.5rem",
                border: "none",
                fontWeight: 500,
                fontSize: "0.875rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.375rem",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#b91c1c")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#dc2626")}
            >
              <svg
                style={{ width: "1rem", height: "1rem" }}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
              Удалить
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
