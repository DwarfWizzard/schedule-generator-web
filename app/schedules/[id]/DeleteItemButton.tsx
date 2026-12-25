"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { ScheduleItem, weekdayLables } from "../types";
import { apiFetchClient, formatApiError } from "@/app/lib/apiFetch";
import DeleteConfirmationModal from "./DeleteConfirmationModal";

export default function DeleteItemButton({ scheduleId, item }: { scheduleId: string, item: ScheduleItem }) {
  const [showModal, setShowModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    setIsDeleting(true);

    const payload = [
      {
        weekday: weekdayLables.findIndex(x => item.weekday === x),
        lesson_number: item.lesson_number,
        subgroup: item.subgroup,
        weektype: item.weektype
      }
    ]

    try {
      const response = await apiFetchClient(`/v1/schedules/${scheduleId}/items`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      window.location.reload();
    } catch (error) {
      alert("Ошибка: " + formatApiError(error));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="
            absolute top-1 right-1 
            hidden group-hover:flex
            items-center justify-center
            p-0.5 rounded-md bg-white shadow
            hover:bg-red-100 transition
        "
      >
        <Trash2 className="w-3 h-3 text-red-500" />
      </button>

      <DeleteConfirmationModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={handleDelete}
        discipline={item.discipline}
      />
    </>
  );
}
