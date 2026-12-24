"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";

const successAnimations = `
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  
  @keyframes scaleIn {
    0% { 
      transform: scale(0.8);
      opacity: 0;
    }
    100% { 
      transform: scale(1);
      opacity: 1;
    }
  }
  
  @keyframes checkmark {
    0% { 
      stroke-dasharray: 100;
      stroke-dashoffset: 100;
    }
    100% { 
      stroke-dashoffset: 0;
    }
  }
  
  @keyframes slideUp {
    from { 
      transform: translateY(15px);
      opacity: 0;
    }
    to { 
      transform: translateY(0);
      opacity: 1;
    }
  }
  
  @keyframes progress {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
  }
  
  @keyframes pulse-ring {
    0% {
      transform: scale(1);
      opacity: 0.6;
    }
    100% {
      transform: scale(1.8);
      opacity: 0;
    }
  }
  
  .animate-fadeIn {
    animation: fadeIn 0.3s ease-out forwards;
  }
  
  .animate-scaleIn {
    animation: scaleIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  }
  
  .animate-checkmark {
    animation: checkmark 0.5s ease-out 0.2s forwards;
    stroke-dasharray: 100;
    stroke-dashoffset: 100;
  }
  
  .animate-slideUp {
    animation: slideUp 0.4s ease-out 0.3s forwards;
    opacity: 0;
  }
  
  .animate-progress {
    animation: progress 2.5s ease-out forwards;
    transform-origin: left;
  }
  
  .animate-pulse-ring {
    animation: pulse-ring 1.5s ease-out infinite;
  }
`;

// const successAnimations = `
//   @keyframes fadeIn {
//   from { opacity: 0; }
//   to { opacity: 1; }
// }

// @keyframes scaleIn {
//   0% {
//     transform: scale(0.9);
//     opacity: 0;
//   }
//   70% {
//     transform: scale(1.03);
//     opacity: 1;
//   }
//   100% {
//     transform: scale(1);
//     opacity: 1;
//   }
// }

// @keyframes checkmark {
//   0% {
//     stroke-dashoffset: 100;
//     opacity: 0;
//   }
//   100% {
//     stroke-dashoffset: 0;
//     opacity: 1;
//   }
// }

// @keyframes slideUp {
//   from {
//     transform: translateY(15px);
//     opacity: 0;
//   }
//   to {
//     transform: translateY(0);
//     opacity: 1;
//   }
// }

// @keyframes progress {
//   from { transform: scaleX(0); }
//   to { transform: scaleX(1); }
// }

// @keyframes ping {
//   0% {
//     transform: scale(1);
//     opacity: 0.6;
//   }
//   100% {
//     transform: scale(1.6);
//     opacity: 0;
//   }
// }

// .animate-fadeIn {
//   animation: fadeIn 0.25s ease-out forwards;
// }

// .animate-scaleIn {
//   animation: scaleIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
// }

// .animate-checkmark {
//   stroke-dasharray: 100;
//   stroke-dashoffset: 100;
//   animation: checkmark 0.4s ease-out 0.2s forwards;
// }

// .animate-slideUp {
//   opacity: 0;
//   animation: slideUp 0.35s ease-out 0.25s forwards;
// }

// .animate-progress {
//   transform-origin: left;
//   animation: progress 2.5s linear forwards;
// }

// .animate-ping-slow {
//   animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
// }
// `;


if (typeof document !== "undefined") {
  const styleId = "success-animations-style";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = successAnimations;
    document.head.appendChild(style);
  }
}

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
  id?: number;
  schedule_id: string;
  discipline: string;
  teacher_id: string;
  weekday: number;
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
  start_date?: string;
  end_date?: string;
  items?: ScheduleItem[];
}

const LESSON_TYPES = [
  { value: 1, label: "Лекция" },
  { value: 2, label: "Практика (семинар)" },
  { value: 3, label: "Лабораторная работа" },
  { value: 4, label: "Консультация" },
  { value: 5, label: "Экзамен / Зачет" },
];

const SUBGROUPS = [
  { value: 0, label: "Вся группа (без подгруппы)" },
  { value: 1, label: "1 подгруппа" },
  { value: 2, label: "2 подгруппа" },
];

const LESSON_SLOTS = [
  { number: 1, time: "09:00 – 10:30" },
  { number: 2, time: "10:40 – 12:10" },
  { number: 3, time: "12:50 – 14:20" },
  { number: 4, time: "14:30 – 16:00" },
  { number: 5, time: "16:10 – 17:40" },
  { number: 6, time: "17:50 – 19:20" },
  { number: 7, time: "19:30 – 21:00" },
];

interface SelectedLesson {
  date: string;
  lessonNumber: number;
  auditorium: string;
}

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

export default function AddMultipleLessonsPage() {
  const params = useParams();
  const router = useRouter();
  const scheduleId = params?.id as string;

  const [allSchedules, setAllSchedules] = useState<Schedule[]>([]);
  const [disciplines, setDisciplines] = useState<string[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [cabinets, setCabinets] = useState<Cabinet[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Параметры занятия
  const [discipline, setDiscipline] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [lessonType, setLessonType] = useState("");
  const [subgroup, setSubgroup] = useState("0");
  const [building, setBuilding] = useState("");

  // Календарь
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Выбранные даты и занятия
  const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [selectedAuditoriums, setSelectedAuditoriums] = useState<Record<string, string>>({});
  const [selectedLessons, setSelectedLessons] = useState<Record<string, Set<number>>>({});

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

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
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
          if (Array.isArray(data)) {
            rawSchedules = data;
          } else if (data && typeof data === "object") {
            if (Array.isArray(data.response)) {
              rawSchedules = data.response;
            } else if (data.response && typeof data.response === "object") {
              rawSchedules = [data.response];
            }
          }

          const detailedSchedules = await Promise.all(
            rawSchedules.map(async (sched: any) => {
              if (Array.isArray(sched.items) && sched.items.length > 0) return sched;
              const detailRes = await authFetch(`/v1/schedules/${sched.id}`);
              if (!detailRes.ok) return sched;
              const detailJson = await detailRes.json();
              let detailItems = [];
              if (detailJson.response && Array.isArray(detailJson.response.items)) {
                detailItems = detailJson.response.items;
              } else if (Array.isArray(detailJson.items)) {
                detailItems = detailJson.items;
              }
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

  const getWeekTypeForDate = (dateStr: string): number => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const target = new Date(Date.UTC(y, m - 1, d));
    const septYear = m >= 9 ? y : y - 1;
    const sept1 = new Date(Date.UTC(septYear, 8, 1));
    const diffDays = Math.floor((target.getTime() - sept1.getTime()) / 86400000);
    const weekIndex = Math.floor((diffDays + (sept1.getUTCDay() || 7) - 1) / 7);
    return weekIndex % 2 === 0 ? 1 : 2;
  };

  const getBusyLessons = (date: string, auditorium: string): Map<number, string> => {
    const busyMap = new Map<number, string>();
    if (!building || !auditorium || !date) return busyMap;

    const isoWeekday = getISOWeekday(date);
    const targetGoWeekday = isoWeekday === 7 ? 0 : isoWeekday;
    const targetWeektype = getWeekTypeForDate(date);

    const weekdayMap: Record<string, number> = {
      Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3,
      Thursday: 4, Friday: 5, Saturday: 6,
    };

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
          if (itemDateStr === date) {
            busyMap.set(Number(item.lesson_number), `Занято: ${item.discipline}`);
          }
          continue;
        }

        let itemWeekdayNum = Number(item.weekday);
        if (isNaN(itemWeekdayNum) && typeof item.weekday === "string") {
          itemWeekdayNum = weekdayMap[item.weekday.trim()] ?? -1;
        }

        const normalizedItemWeekday = itemWeekdayNum === 7 ? 0 : itemWeekdayNum;
        const sameWeekday = normalizedItemWeekday === targetGoWeekday;

        const itemWeektype = Number(item.weektype);
        const sameWeektype =
          !item.weektype || itemWeektype === 0 || itemWeektype === targetWeektype;

        if (sameWeekday && sameWeektype) {
          busyMap.set(Number(item.lesson_number), `По расписанию: ${item.discipline}`);
        }
      }
    }

    return busyMap;
  };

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

  const handleDateClick = (date: string) => {
    if (!building) return;

    const newSelected = new Set(selectedDates);
    if (newSelected.has(date)) {
      newSelected.delete(date);
      setSelectedDates(newSelected);
      if (expandedDate === date) setExpandedDate(null);
    } else {
      newSelected.add(date);
      setSelectedDates(newSelected);
      setExpandedDate(date);
    }
  };

  const handleAuditoriumSelect = (date: string, auditorium: string) => {
    setSelectedAuditoriums((prev) => ({ ...prev, [date]: auditorium }));
    setSelectedLessons((prev) => {
      const newLessons = { ...prev };
      delete newLessons[date];
      return newLessons;
    });
  };

  const handleLessonToggle = (date: string, lessonNumber: number) => {
    setSelectedLessons((prev) => {
      const current = prev[date] || new Set<number>();
      const newSet = new Set(current);
      if (newSet.has(lessonNumber)) {
        newSet.delete(lessonNumber);
      } else {
        newSet.add(lessonNumber);
      }
      return { ...prev, [date]: newSet };
    });
  };

  const totalSelectedLessons = useMemo(() => {
    let count = 0;
    Object.values(selectedLessons).forEach((lessons) => {
      count += lessons.size;
    });
    return count;
  }, [selectedLessons]);

  const handleSaveAll = async () => {
    if (totalSelectedLessons === 0) return;
    setSubmitting(true);

    try {
      const payloads = [];

      for (const [date, lessons] of Object.entries(selectedLessons)) {
        const auditorium = selectedAuditoriums[date];
        if (!auditorium) continue;

        for (const lessonNumber of lessons) {
          const matchedCabinet = cabinets.find(
            (c) => c.building === building && c.auditorium === auditorium
          );

          if (!matchedCabinet) {
            throw new Error(`Не найден ID для аудитории ${building}-${auditorium}`);
          }

          const slot = LESSON_SLOTS.find((s) => s.number === lessonNumber);
          const startTime = slot ? slot.time.slice(0, 5) : "00:00";
          const isoDateTime = `${date}T${startTime}:00+03:00`;
          const isoDay = getISOWeekday(date);
          const goWeekday = isoDay === 7 ? 0 : isoDay;

          payloads.push({
            discipline,
            teacher_id: teacherId,
            weekday: goWeekday,
            date: isoDateTime,
            students_count: 0,
            lesson_number: lessonNumber,
            subgroup: Number(subgroup),
            weektype: null,
            lesson_type: Number(lessonType),
            cabinet_id: matchedCabinet.id,
            is_unscheduled: true,
          });
        }
      }

      const res = await authFetch(`/v1/schedules/${scheduleId}/items`, {
        method: "POST",
        body: JSON.stringify(payloads),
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
      alert(error.message || "Ошибка при сохранении занятий");
    } finally {
      setSubmitting(false);
    }
  };

  const isFormComplete = discipline && teacherId && lessonType && building;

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
            <svg className="w-7 h-7 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            Массовое добавление занятий
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Расписание ID: <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">{scheduleId}</span> • Выберите параметры и добавьте занятие на несколько дат
          </p>
        </div>
        <button
          onClick={() => router.push(`/schedules/${scheduleId}`)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Вернуться к расписанию
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Левая колонка: Параметры */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <h2 className="text-base font-semibold text-gray-800">1. Параметры занятия</h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Предмет (дисциплина)</label>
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

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Тип занятия</label>
                <select
                  value={lessonType}
                  onChange={(e) => setLessonType(e.target.value)}
                  className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                >
                  <option value="" className="text-gray-500">— Выберите —</option>
                  {LESSON_TYPES.map((lt) => (
                    <option key={lt.value} value={lt.value}>{lt.label}</option>
                  ))}
                </select>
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
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Корпус</label>
              <SearchableSelect
                value={building}
                onChange={setBuilding}
                placeholder="— Корпус —"
                options={buildings.map((b) => ({ value: b, label: `Корпус ${b}` }))}
              />
            </div>

            {/* Индикатор готовности */}
            <div className={`p-4 rounded-lg border-2 ${isFormComplete ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex items-center gap-2">
                {isFormComplete ? (
                  <>
                    <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium text-green-900">Готово к выбору дат</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span className="text-sm font-medium text-amber-900">Заполните все параметры</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Правая колонка: Календарь */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
              <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <h2 className="text-base font-semibold text-gray-800">2. Выбор дат и пар</h2>
            </div>

            {!isFormComplete ? (
              <div className="flex flex-col items-center justify-center p-12 bg-gray-50/50 border-2 border-dashed border-gray-200 rounded-xl text-center">
                <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <p className="text-sm text-gray-500 max-w-md">
                  Сначала заполните все параметры занятия слева, чтобы получить доступ к календарю
                </p>
              </div>
            ) : (
              <>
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
                      const isSelected = selectedDates.has(dateStr);
                      const isExpanded = expandedDate === dateStr;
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
                          onClick={() => handleDateClick(dateStr)}
                          className={`h-9 w-full text-xs rounded-lg font-medium transition-all duration-200 flex items-center justify-center relative ${
                            isSelected
                              ? isExpanded
                                ? "bg-purple-600 text-white shadow-md shadow-purple-200 scale-110"
                                : "bg-purple-500 text-white shadow-sm"
                              : isDisabled
                              ? "text-gray-300 cursor-not-allowed"
                              : isToday
                              ? "bg-purple-50 text-purple-700 font-bold ring-1 ring-purple-200 hover:bg-purple-100"
                              : "text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {dayNum}
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Выбранные даты с панелями */}
                {selectedDates.size > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                      <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Выбранные даты ({selectedDates.size})
                    </h3>

                    {Array.from(selectedDates).sort().map((date) => {
                      const isExpanded = expandedDate === date;
                      const auditorium = selectedAuditoriums[date] || "";
                      const lessons = selectedLessons[date] || new Set<number>();
                      const busyMap = getBusyLessons(date, auditorium);

                      return (
                        <details
                          key={date}
                          open={isExpanded}
                          className="group/date border border-gray-200 rounded-xl bg-white transition-all duration-200 hover:border-purple-200"
                        >
                          <summary
                            className="flex items-center gap-4 p-4 cursor-pointer list-none hover:bg-gray-50 transition-colors"
                            onClick={(e) => {
                              e.preventDefault();
                              setExpandedDate(isExpanded ? null : date);
                            }}
                          >
                            <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 shadow-sm shrink-0 ${
                              isExpanded ? 'bg-purple-600 border-purple-600 text-white' : 'bg-white border-purple-300 text-purple-600'
                            }`}>
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>

                            <div className="flex-1 min-w-0">
                              <h4 className="text-base font-semibold capitalize truncate text-gray-900">
                                {new Date(date).toLocaleDateString("ru-RU", {
                                  weekday: "long",
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                })}
                              </h4>
                              <p className="text-xs text-gray-500">
                                {lessons.size > 0
                                  ? `Выбрано пар: ${lessons.size}`
                                  : "Нажмите, чтобы выбрать аудиторию и пары"}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {lessons.size > 0 && (
                                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded-full">
                                  {lessons.size} пар
                                </span>
                              )}
                              <svg
                                className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </div>
                          </summary>

                          <div className="px-4 pb-4 pt-2 border-t border-gray-100 space-y-4">
                            {/* Выбор аудитории */}
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1.5">Аудитория</label>
                              <SearchableSelect
                                value={auditorium}
                                onChange={(val) => handleAuditoriumSelect(date, val)}
                                placeholder="— Выберите аудиторию —"
                                options={auditoriumsForBuilding.map((aud) => ({
                                  value: aud,
                                  label: aud,
                                }))}
                              />
                            </div>

                            {/* Сетка пар */}
                            {auditorium && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {LESSON_SLOTS.map((slot) => {
                                  const busyReason = busyMap.get(slot.number);
                                  const isBusy = Boolean(busyReason);
                                  const isSelected = lessons.has(slot.number);

                                  return (
                                    <button
                                      key={slot.number}
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleLessonToggle(date, slot.number)}
                                      className={`group relative flex flex-col p-3 rounded-xl border text-left transition-all duration-200 ${
                                        isBusy
                                          ? "bg-gray-50 border-gray-200 cursor-not-allowed opacity-75"
                                          : isSelected
                                          ? "bg-purple-600 border-purple-600 text-white shadow-lg shadow-purple-200 scale-[1.02]"
                                          : "bg-white border-gray-200 hover:border-purple-300 hover:bg-purple-50/30 hover:shadow-sm"
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className={`flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold shrink-0 ${
                                          isSelected ? "bg-white/20 text-white" : isBusy ? "bg-gray-200 text-gray-500" : "bg-purple-100 text-purple-700"
                                        }`}>
                                          {slot.number}
                                        </span>
                                        <span className={`font-semibold text-sm ${
                                          isSelected ? "text-white" : isBusy ? "text-gray-500" : "text-gray-900"
                                        }`}>
                                          пара
                                        </span>
                                        <span className={`text-xs font-medium ml-auto ${
                                          isSelected ? "text-purple-100" : isBusy ? "text-gray-400" : "text-gray-500"
                                        }`}>
                                          {slot.time}
                                        </span>
                                      </div>

                                      {isBusy ? (
                                        <span className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700 px-2 py-1 rounded-md w-full">
                                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                          </svg>
                                          Занято
                                        </span>
                                      ) : isSelected ? (
                                        <span className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white px-2 py-1 rounded-md w-full">
                                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                          </svg>
                                          Выбрано
                                        </span>
                                      ) : (
                                        <span className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 px-2 py-1 rounded-md w-full">
                                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                          </svg>
                                          Свободно
                                        </span>
                                      )}

                                      {isBusy && (
                                        <div className="text-[11px] text-red-600 mt-1.5 pt-1.5 border-t border-red-100 leading-tight break-words">
                                          {busyReason}
                                        </div>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </details>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Кнопка сохранения */}
        <div className="pt-6 mt-6 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-xs text-gray-500 flex items-center gap-1.5">
            {totalSelectedLessons > 0 ? (
              <>
                <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Готово к отправке: {totalSelectedLessons} занятий
              </>
            ) : (
              <>
                <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Выберите хотя бы одну пару
              </>
            )}
          </span>
          <button
            type="button"
            disabled={totalSelectedLessons === 0 || submitting}
            onClick={handleSaveAll}
            className="w-full sm:w-auto px-6 py-2.5 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center gap-2"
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                Добавить {totalSelectedLessons} занятий
              </>
            )}
          </button>
        </div>
      </div>
      {/* Overlay с анимацией успешного создания */}
            {/* Overlay — оптимизированная версия для Linux/Chrome */}
      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fadeIn">
          {/* Затемнение фона — БЕЗ blur для производительности */}
          <div className="absolute inset-0 bg-black/50"></div>
          
          {/* Основная карточка */}
          <div className="relative bg-white rounded-2xl shadow-xl p-8 flex flex-col items-center gap-5 animate-scaleIn">
            
            {/* Галочка с одним пульсирующим кругом */}
            <div className="relative">
              {/* Один пульсирующий круг вместо трёх */}
              <div className="absolute inset-0 rounded-full bg-green-400 animate-pulse-ring"></div>
              
              {/* Основной круг */}
              <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center shadow-lg">
                <svg
                  className="w-12 h-12 text-white animate-checkmark"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={3}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>

            {/* Текст */}
            <div className="text-center space-y-1">
              <h3 className="text-xl font-bold text-gray-900 animate-slideUp">
                Занятия успешно добавлены!
              </h3>
              <p className="text-sm text-gray-500 animate-slideUp" style={{ animationDelay: '0.4s' }}>
                Возврат к расписанию...
              </p>
            </div>

            {/* Прогресс-бар — БЕЗ shimmer */}
            <div className="w-48 h-1 bg-gray-200 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-gradient-to-r from-green-400 to-emerald-600 animate-progress"></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}