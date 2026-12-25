"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { ScheduleItem } from "../types";
import { apiFetchClient, formatApiError } from "@/app/lib/apiFetch";
import DeleteConfirmationModal from "./DeleteConfirmationModal";

const LESSON_TIMES: Record<number, string> = {
  1: '09:00 – 10:30', 2: '10:40 – 12:10', 3: '12:50 – 14:20',
  4: '14:30 – 16:00', 5: '16:10 – 17:40', 6: '17:50 – 19:20', 7: '19:30 – 21:00',
};

export default function DeleteOneTimeItemButton({ 
  scheduleId, 
  item 
}: { 
  scheduleId: string; 
  item: ScheduleItem;
}) {
  const [showModal, setShowModal] = useState(false);

  async function handleDelete() {
    const weekdayMap: Record<string, number> = {
      "Sunday": 0, "Monday": 1, "Tuesday": 2, "Wednesday": 3,
      "Thursday": 4, "Friday": 5, "Saturday": 6,
      "Воскресенье": 0, "Понедельник": 1, "Вторник": 2, "Среда": 3,
      "Четверг": 4, "Пятница": 5, "Суббота": 6,
    };
    
    const weekdayNum = typeof item.weekday === 'string' 
      ? weekdayMap[item.weekday] ?? null 
      : item.weekday;

    const payload = [
      {
        weekday: weekdayNum,
        lesson_number: item.lesson_number,
        subgroup: item.subgroup,
        weektype: item.weektype,
        date: item.date,
      }
    ];

    try {
      const response = await apiFetchClient(`/v1/schedules/${scheduleId}/items`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

    //   if (!response.ok) {
    //     throw new Error("Ошибка при удалении");
    //   }

      window.location.reload();
    } catch (error) {
      alert("Ошибка: " + formatApiError(error));
    }
  }

  const dateStr = item.date 
    ? new Date(item.date).toLocaleDateString("ru-RU", { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      })
    : undefined;

  const timeSlot = LESSON_TIMES[item.lesson_number] || undefined;

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="absolute top-2 right-2 flex items-center justify-center p-1.5 rounded-lg bg-white shadow-md hover:bg-red-50 hover:shadow-lg transition-all duration-200 opacity-0 group-hover:opacity-100 border border-gray-200 hover:border-red-200 z-10"
        title="Удалить занятие"
      >
        <Trash2 className="w-3.5 h-3.5 text-red-500" />
      </button>

      <DeleteConfirmationModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={handleDelete}
        discipline={item.discipline}
        date={dateStr}
        teacherName={item.teacher_name}
        timeSlot={timeSlot}
      />
    </>
  );
}