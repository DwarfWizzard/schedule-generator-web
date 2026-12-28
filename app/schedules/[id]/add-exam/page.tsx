"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface Cabinet {
  id: string;
  building: string;
  auditorium: string;
  type: number;
}

interface Teacher {
  id: string;
  name: string;
}

interface ScheduleItem {
  discipline: string;
  teacher_id: string;
  weekday: number | string;
  date: string | null;
  lesson_number: number;
  subgroup: number;
  weektype: number | null;
  lesson_type: number;
  cabinet_building: string;
  cabinet_auditorium: string;
}

interface Schedule {
  id: string;
  edu_group_id: string;
  semester: number;
  items?: ScheduleItem[];
}

const EXAM_TYPES = [
  { value: 3, label: "Экзамен", icon: "📝" },
  { value: 4, label: "Зачёт", icon: "✅" },
  { value: 5, label: "Зачёт с оценкой", icon: "⭐" },
];

const SUBGROUPS = [
  { value: 0, label: "Вся группа" },
  { value: 1, label: "1 подгруппа" },
  { value: 2, label: "2 подгруппа" },
];

// Слоты по 1 часу с 09:00 до 21:00
const TIME_SLOTS = Array.from({ length: 12 }, (_, i) => ({
  number: i + 1,
  start: `${String(9 + i).padStart(2, "0")}:00`,
  end: `${String(10 + i).padStart(2, "0")}:00`,
  label: `${String(9 + i).padStart(2, "0")}:00 – ${String(10 + i).padStart(2, "0")}:00`,
}));

// TODO прикрутить проверку в будущем и для расписания сессии
// // Слоты экзаменов (по 1 часу)
// const EXAM_SLOTS = Array.from({ length: 12 }, (_, i) => ({
//   number: i + 1,
//   startMinutes: (9 + i) * 60,
//   endMinutes: (10 + i) * 60,
//   label: `${String(9 + i).padStart(2, "0")}:00 – ${String(10 + i).padStart(2, "0")}:00`,
// }));

// // Интервалы обычных пар (по 1:30 с перерывами)
// const LESSON_INTERVALS: Record<number, { start: number; end: number }> = {
//   1: { start: 9 * 60, end: 10 * 60 + 30 },
//   2: { start: 10 * 60 + 40, end: 12 * 60 + 10 },
//   3: { start: 12 * 60 + 50, end: 14 * 60 + 20 },
//   4: { start: 14 * 60 + 30, end: 16 * 60 },
//   5: { start: 16 * 60 + 10, end: 17 * 60 + 40 },
//   6: { start: 17 * 60 + 50, end: 19 * 60 + 20 },
//   7: { start: 19 * 60 + 30, end: 21 * 60 },
// };

interface SearchableSelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "— Выберите —",
  disabled = false,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearch("");
        }}
        className="w-full flex items-center justify-between bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-left focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:bg-gray-50 disabled:text-gray-400 transition-all duration-200"
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="ml-2 text-gray-400 text-xs">▼</span>
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-gray-200 rounded-lg shadow-xl">
          <div className="p-2 border-b border-gray-100">
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск..."
              className="w-full bg-gray-50 text-gray-900 border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>
          <ul className="max-h-60 overflow-y-auto py-1 text-sm text-gray-900">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-3 text-gray-400 text-center text-sm">Ничего не найдено</li>
            ) : (
              filteredOptions.map((opt) => (
                <li
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`px-3 py-2.5 cursor-pointer transition-colors ${
                    opt.value === value
                      ? "bg-indigo-50 font-medium text-indigo-700"
                      : "hover:bg-gray-50 text-gray-700"
                  }`}
                >
                  {opt.label}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AddExamPage() {
  const params = useParams();
  const router = useRouter();
  const scheduleId = params?.id as string;

  const [allSchedules, setAllSchedules] = useState<Schedule[]>([]);
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [cabinets, setCabinets] = useState<Cabinet[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Параметры
  const [discipline, setDiscipline] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [examType, setExamType] = useState("3");
  const [subgroup, setSubgroup] = useState("0");
  const [building, setBuilding] = useState("");
  const [auditorium, setAuditorium] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  // Календарь
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [showSuccess, setShowSuccess] = useState(false);

  const authFetch = async (endpoint: string, options: RequestInit = {}) => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("access_token") ||
          localStorage.getItem("token") ||
          localStorage.getItem("accessToken")
        : null;

    const headers = new Headers(options.headers);
    headers.set("Content-Type", "application/json");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  };

  useEffect(() => {
    async function loadInitialData() {
      setLoading(true);
      try {
        const [schedRes, subjRes, teachRes, cabRes] = await Promise.all([
          authFetch(`/v1/schedules`),
          authFetch(`/v1/schedules/disciplines`),
          authFetch(`/v1/teachers`),
          authFetch(`/v1/cabinets`),
        ]);

        if (schedRes.ok) {
          const data = await schedRes.json();
          let rawSchedules: any[] = [];
          if (Array.isArray(data)) rawSchedules = data;
          else if (data?.response) {
            rawSchedules = Array.isArray(data.response) ? data.response : [data.response];
          }

          const detailedSchedules = await Promise.all(
            rawSchedules.map(async (sched: any) => {
              if (Array.isArray(sched.items) && sched.items.length > 0) return sched;
              const detailRes = await authFetch(`/v1/schedules/${sched.id}`);
              if (!detailRes.ok) return sched;
              const detailJson = await detailRes.json();
              let detailItems = [];
              if (detailJson.response?.items) detailItems = detailJson.response.items;
              else if (Array.isArray(detailJson.items)) detailItems = detailJson.items;
              return { ...sched, items: detailItems };
            })
          );
          setAllSchedules(detailedSchedules);
        }

        if (subjRes.ok) {
          const data = await subjRes.json();
          setDisciplines(Array.isArray(data) ? data : data.response || []);
        }
        if (teachRes.ok) {
          const data = await teachRes.json();
          setTeachers(Array.isArray(data) ? data : data.response || []);
        }
        if (cabRes.ok) {
          const data = await cabRes.json();
          setCabinets(Array.isArray(data) ? data : data.response || []);
        }
      } catch (err) {
        console.error("Ошибка при загрузке данных:", err);
      } finally {
        setLoading(false);
      }
    }

    if (scheduleId) loadInitialData();
  }, [scheduleId]);

  const buildings = useMemo(() => {
    const set = new Set(cabinets.map((c) => c.building));
    return Array.from(set).sort();
  }, [cabinets]);

  const auditoriumsForBuilding = useMemo(() => {
    if (!building) return [];
    return cabinets
      .filter((c) => c.building === building)
      .map((c) => c.auditorium)
      .sort();
  }, [cabinets, building]);

  const getISOWeekday = (dateStr: string): number => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    const day = date.getUTCDay();
    return day === 0 ? 7 : day;
  };

  // Проверка занятости каждого слота
  const slotStatuses = useMemo(() => {
    const statuses = new Map<number, "free" | "busy">();
    
    if (!building || !auditorium || !selectedDate) {
      TIME_SLOTS.forEach((s) => statuses.set(s.number, "free"));
      return statuses;
    }

    TIME_SLOTS.forEach((slot) => {
      const slotStart = slot.number + 8; // 9:00 = slot 1, 10:00 = slot 2, ...
      const slotEnd = slotStart + 1;

      let isBusy = false;

      for (const sched of allSchedules) {
        if (!sched.items || !Array.isArray(sched.items)) continue;

        for (const rawItem of sched.items) {
          const item = rawItem as any;

          const isSameByName =
            String(item.cabinet_building)?.trim() === building.trim() &&
            String(item.cabinet_auditorium)?.trim() === auditorium.trim();

          if (!isSameByName) continue;

          if (item.date) {
            const itemDateStr = String(item.date).slice(0, 10);
            if (itemDateStr !== selectedDate) continue;

            const itemDateTime = new Date(item.date);
            const itemStart = itemDateTime.getHours();
            const itemEnd = itemStart + 1;

            // Проверка пересечения
            if (slotStart < itemEnd && slotEnd > itemStart) {
              isBusy = true;
              break;
            }
          }
        }

        if (isBusy) break;
      }

      statuses.set(slot.number, isBusy ? "busy" : "free");
    });

    return statuses;
  }, [allSchedules, building, auditorium, selectedDate]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const days: (string | null)[] = Array(startOffset).fill(null);

    for (let d = 1; d <= daysInMonth; d++) {
      const yyyy = year;
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      days.push(`${yyyy}-${mm}-${dd}`);
    }
    return days;
  }, [currentMonth]);

  const isFormValid =
    discipline && teacherId && examType && building && auditorium && selectedDate && selectedSlot !== null;

  const handleSave = async () => {
    if (!isFormValid || selectedSlot === null) return;
    setSubmitting(true);

    try {
      const matchedCabinet = cabinets.find(
        (c) => c.building === building && c.auditorium === auditorium
      );
      if (!matchedCabinet) throw new Error("Аудитория не найдена");

      const slot = TIME_SLOTS.find((s) => s.number === selectedSlot);
      if (!slot) throw new Error("Слот не найден");

      const startHour = slot.number + 8; // 1 -> 9, 2 -> 10, ...
      const isoDateTime = `${selectedDate}T${String(startHour).padStart(2, "0")}:00:00+03:00`;

      const isoDay = getISOWeekday(selectedDate);
      const goWeekday = isoDay === 7 ? 0 : isoDay;

      const payload = [
        {
          discipline,
          teacher_id: teacherId,
          weekday: goWeekday,
          date: isoDateTime,
          students_count: 0,
          lesson_number: selectedSlot, // Номер пары = номер слота
          subgroup: Number(subgroup),
          weektype: null,
          lesson_type: Number(examType),
          cabinet_id: matchedCabinet.id,
          is_unscheduled: true,
        },
      ];

      const res = await authFetch(`/v1/schedules/${scheduleId}/items`, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Ошибка сервера (${res.status}): ${errText}`);
      }

      setShowSuccess(true);
      setTimeout(() => {
        router.push(`/schedules/${scheduleId}`);
      }, 2500);
    } catch (error: any) {
      alert(error.message || "Ошибка при сохранении");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-500">
        <svg className="animate-spin h-8 w-8 text-indigo-600 mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span className="text-sm font-medium">Загрузка...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 pb-64">
      {/* Шапка */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <svg className="w-7 h-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Добавление экзамена / зачёта
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Расписание ID: <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">{scheduleId}</span>
          </p>
        </div>
        <button
          onClick={() => router.push(`/schedules/${scheduleId}`)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm"
        >
          ← Вернуться к расписанию
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Левая колонка: Параметры */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
              <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <h2 className="text-base font-semibold text-gray-800">1. Параметры</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Предмет</label>
              <SearchableSelect
                value={discipline}
                onChange={setDiscipline}
                placeholder="— Выберите предмет —"
                options={disciplines.map((d) => ({ value: d, label: d }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Преподаватель</label>
              <SearchableSelect
                value={teacherId}
                onChange={setTeacherId}
                placeholder="— Выберите преподавателя —"
                options={teachers.map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Тип</label>
              <div className="grid grid-cols-3 gap-2">
                {EXAM_TYPES.map((et) => (
                  <button
                    key={et.value}
                    type="button"
                    onClick={() => setExamType(String(et.value))}
                    className={`flex flex-col items-center p-3 rounded-lg border-2 transition-all ${
                      examType === String(et.value)
                        ? "border-red-500 bg-red-50 shadow-sm"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <span className="text-2xl mb-1">{et.icon}</span>
                    <span className="text-xs font-medium text-gray-700 text-center">{et.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Подгруппа</label>
              <select
                value={subgroup}
                onChange={(e) => setSubgroup(e.target.value)}
                className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              >
                {SUBGROUPS.map((sg) => (
                  <option key={sg.value} value={sg.value}>{sg.label}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Корпус</label>
                <SearchableSelect
                  value={building}
                  onChange={(val) => {
                    setBuilding(val);
                    setAuditorium("");
                    setSelectedSlot(null);
                  }}
                  placeholder="— Корпус —"
                  options={buildings.map((b) => ({ value: b, label: `Корпус ${b}` }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Аудитория</label>
                <SearchableSelect
                  value={auditorium}
                  disabled={!building}
                  onChange={(val) => {
                    setAuditorium(val);
                    setSelectedSlot(null);
                  }}
                  placeholder={building ? "— Аудитория —" : "Сначала корпус"}
                  options={auditoriumsForBuilding.map((aud) => ({ value: aud, label: aud }))}
                />
              </div>
            </div>

            {/* Индикатор готовности */}
            <div className={`p-4 rounded-lg border-2 ${isFormValid ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
              <div className="flex items-center gap-2">
                {isFormValid ? (
                  <>
                    <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium text-emerald-900">Готово к сохранению</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span className="text-sm font-medium text-amber-900">Заполните все поля</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Правая колонка: Календарь + Слоты времени */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
              <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h2 className="text-base font-semibold text-gray-800">2. Дата и время</h2>
            </div>

            {/* Календарь */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <button
                  type="button"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                  className="p-1.5 hover:bg-gray-100 rounded-full text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <span className="text-sm font-bold text-gray-900 capitalize">
                  {currentMonth.toLocaleString("ru-RU", { month: "long", year: "numeric" })}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                  className="p-1.5 hover:bg-gray-100 rounded-full text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-gray-400 mb-2">
                {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((day) => (
                  <div key={day}>{day}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((dateStr, i) => {
                  if (!dateStr) return <div key={`empty-${i}`} className="h-9" />;
                  const dayNum = Number(dateStr.slice(8, 10));
                  const isSelected = selectedDate === dateStr;
                  const isSunday = getISOWeekday(dateStr) === 7;

                  const now = new Date();
                  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
                  const isToday = dateStr === todayStr;
                  const isPast = dateStr < todayStr;
                  const isDisabled = isSunday || isPast;

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        setSelectedDate(dateStr);
                        setSelectedSlot(null);
                      }}
                      className={`h-9 w-full text-xs rounded-lg font-medium transition-all duration-200 flex items-center justify-center relative ${
                        isSelected
                          ? "bg-red-600 text-white shadow-md shadow-red-200 scale-105"
                          : isDisabled
                          ? "text-gray-300 cursor-not-allowed"
                          : isToday
                          ? "bg-red-50 text-red-700 font-bold ring-1 ring-red-200 hover:bg-red-100"
                          : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Слоты времени */}
            {!selectedDate || !building || !auditorium ? (
              <div className="flex flex-col items-center justify-center p-12 bg-gray-50/50 border-2 border-dashed border-gray-200 rounded-xl text-center">
                <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-gray-500 max-w-md">
                  Выберите дату, корпус и аудиторию, чтобы увидеть доступные слоты
                </p>
              </div>
            ) : (
              <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-700">Выберите время (1 час на пару)</h3>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      Свободно
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-500"></span>
                      Занято
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TIME_SLOTS.map((slot) => {
                    const status = slotStatuses.get(slot.number) || "free";
                    const isSelected = selectedSlot === slot.number;
                    const isBusy = status === "busy";

                    return (
                      <button
                        key={slot.number}
                        type="button"
                        disabled={isBusy}
                        onClick={() => setSelectedSlot(slot.number)}
                        className={`relative flex flex-col p-3 rounded-xl border-2 text-left transition-all duration-200 ${
                          isBusy
                            ? "bg-gray-50 border-gray-200 cursor-not-allowed opacity-60"
                            : isSelected
                            ? "bg-red-600 border-red-600 text-white shadow-lg shadow-red-200 scale-[1.02]"
                            : "bg-white border-gray-200 hover:border-red-300 hover:bg-red-50/30 hover:shadow-sm"
                        }`}
                      >
                        {/* Номер пары */}
                        <div className="flex items-center justify-between mb-1">
                          <span className={`flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold ${
                            isSelected ? "bg-white/20 text-white" : isBusy ? "bg-gray-200 text-gray-500" : "bg-red-100 text-red-700"
                          }`}>
                            {slot.number}
                          </span>
                          {isBusy ? (
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                              Занято
                            </span>
                          ) : isSelected ? (
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white px-1.5 py-0.5 rounded">
                              Выбрано
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">
                              Свободно
                            </span>
                          )}
                        </div>

                        {/* Время */}
                        <div className={`text-sm font-mono font-semibold ${
                          isSelected ? "text-white" : isBusy ? "text-gray-400" : "text-gray-900"
                        }`}>
                          {slot.label}
                        </div>

                        {/* Подпись "пара" */}
                        <div className={`text-xs mt-0.5 ${
                          isSelected ? "text-red-100" : isBusy ? "text-gray-400" : "text-gray-500"
                        }`}>
                          пара
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Информация о выбранном слоте */}
                {selectedSlot !== null && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
                    <svg className="w-5 h-5 text-red-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="text-sm">
                      <span className="font-semibold text-red-900">
                        {selectedSlot} пара
                      </span>
                      <span className="text-red-700">
                        {" "}— {TIME_SLOTS.find((s) => s.number === selectedSlot)?.label}
                      </span>
                      <span className="text-red-600 text-xs ml-2">
                        (ауд. {auditorium}, корпус {building})
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Кнопка сохранения */}
        <div className="pt-6 mt-6 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-xs text-gray-500 flex items-center gap-1.5">
            {isFormValid ? (
              <>
                <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Готово к сохранению
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Заполните все поля и выберите время
              </>
            )}
          </span>
          <button
            type="button"
            disabled={!isFormValid || submitting}
            onClick={handleSave}
            className="w-full sm:w-auto px-6 py-2.5 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Сохранение...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Добавить экзамен / зачёт
              </>
            )}
          </button>
        </div>
      </div>

      {/* Overlay успеха */}
      {showSuccess && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center shadow-lg">
                <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-gray-900 mb-1">Занятие успешно добавлено!</h3>
              <p className="text-sm text-gray-500">Возврат к расписанию...</p>
            </div>
            <div className="w-48 h-1 bg-gray-200 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-gradient-to-r from-green-400 to-emerald-600" style={{ animation: "progress 2.5s ease-out forwards", transformOrigin: "left" }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}