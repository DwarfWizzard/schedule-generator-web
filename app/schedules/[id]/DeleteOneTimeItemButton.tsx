"use client";

import { Trash2 } from "lucide-react";
import { ScheduleItem } from "../types";
import { apiFetchClient, formatApiError } from "@/app/lib/apiFetch";

export default function DeleteOneTimeItemButton({ 
  scheduleId, 
  item 
}: { 
  scheduleId: string; 
  item: ScheduleItem;
}) {
  async function handleDelete() {
    if (!confirm("Вы уверены, что хотите удалить это разовое занятие?")) {
      return;
    }

    // Конвертируем weekday из строки в число (0=Вс, 1=Пн, ..., 6=Сб)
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
        date: item.date, // ← Передаём дату для разовых занятий
      }
    ];


    try {
        await apiFetchClient(`/v1/schedules/${scheduleId}/items`, {
            method: "DELETE",
            headers: {
            "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        // Если дошли сюда без выброса исключения — запрос прошел успешно
        window.location.reload();
    } catch (error) {
        alert("Ошибка: " + formatApiError(error));
    }

    // try {
    //   const response = await apiFetchClient(`/v1/schedules/${scheduleId}/items`, {
    //     method: "DELETE",
    //     headers: {
    //       "Content-Type": "application/json"
    //     },
    //     body: JSON.stringify(payload)
    //   });

    //   if (!response.ok) {
    //     throw new Error("Ошибка при удалении");
    //   }

    //   // Перезагружаем страницу после успешного удаления
    //   window.location.reload();
    // } catch (error) {
    //   alert("Ошибка: " + formatApiError(error));
    // }
  }

  return (
    <button
      onClick={handleDelete}
      className="
        absolute top-2 right-2
        flex items-center justify-center
        p-1.5 rounded-lg bg-white shadow-md
        hover:bg-red-50 hover:shadow-lg
        transition-all duration-200
        opacity-0 group-hover:opacity-100
        border border-gray-200 hover:border-red-200
      "
      title="Удалить занятие"
    >
      <Trash2 className="w-3.5 h-3.5 text-red-500" />
    </button>
  );
}