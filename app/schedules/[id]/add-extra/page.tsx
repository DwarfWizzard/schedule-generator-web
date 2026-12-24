"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";

// CSS-анимации для overlay успеха
const successAnimations = `
  @keyframes fadeIn {
    from { 
      opacity: 0;
      backdrop-filter: blur(0px);
    }
    to { 
      opacity: 1;
      backdrop-filter: blur(4px);
    }
  }
  
  @keyframes scaleIn {
    0% { 
      transform: scale(0) rotate(-180deg);
      opacity: 0;
    }
    60% { 
      transform: scale(1.15) rotate(10deg);
    }
    80% { 
      transform: scale(0.95) rotate(-5deg);
    }
    100% { 
      transform: scale(1) rotate(0deg);
      opacity: 1;
    }
  }
  
  @keyframes checkmark {
    0% { 
      stroke-dasharray: 100;
      stroke-dashoffset: 100;
      opacity: 0;
      transform: scale(0.5);
    }
    50% {
      opacity: 1;
    }
    100% { 
      stroke-dashoffset: 0;
      opacity: 1;
      transform: scale(1);
    }
  }
  
  @keyframes slideUp {
    from { 
      transform: translate3d(0, 30px, 0);
      opacity: 0;
    }
    to { 
      transform: translate3d(0, 0, 0);
      opacity: 1;
    }
  }
  
  @keyframes progress {
    from { 
      transform: scaleX(0);
      transform-origin: left;
    }
    to { 
      transform: scaleX(1);
      transform-origin: left;
    }
  }
  
  @keyframes ping {
    0% {
      transform: scale(1);
      opacity: 0.8;
    }
    75%, 100% {
      transform: scale(2);
      opacity: 0;
    }
  }
  
  @keyframes shimmer {
    0% {
      background-position: -200% 0;
    }
    100% {
      background-position: 200% 0;
    }
  }
  
  .animate-fadeIn {
    animation: fadeIn 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  }
  
  .animate-scaleIn {
    animation: scaleIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    will-change: transform, opacity;
  }
  
  .animate-checkmark {
    animation: checkmark 0.5s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards;
    stroke-dasharray: 100;
    stroke-dashoffset: 100;
    will-change: stroke-dashoffset, transform;
  }
  
  .animate-slideUp {
    animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards;
    opacity: 0;
    will-change: transform, opacity;
  }
  
  .animate-progress {
    animation: progress 2.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
    will-change: transform;
  }
  
  .animate-ping-slow {
    animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
    will-change: transform, opacity;
  }
  
  .gpu-accelerated {
    transform: translate3d(0, 0, 0);
    backface-visibility: hidden;
    perspective: 1000px;
  }
`;

if (typeof document !== "undefined") {
  const styleId = "success-animations-style";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = successAnimations;
    document.head.appendChild(style);
  }
}

// Укажите URL вашего Go-сервера (или оставьте пустым, если настроен proxy в next.config)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

// --- Типы данных согласно дампу БД ---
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

interface TabFormState {
  tabId: string;
  title: string;
  discipline: string;
  teacherId: string;
  lessonType: string;
  subgroup: string;
  building: string;
  auditorium: string;
  selectedDate: string;
  lessonNumber: number | null;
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

const createEmptyTab = (index: number): TabFormState => ({
  tabId: crypto.randomUUID(),
  title: `Занятие ${index}`,
  discipline: "",
  teacherId: "",
  lessonType: "",
  subgroup: "0",
  building: "",
  auditorium: "",
  selectedDate: "",
  lessonNumber: null,
});

// Вспомогательная функция для извлечения массива из любого формата ответа Go
function extractArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.response)) return obj.response as T[];
    for (const key of ["data", "items", "disciplines", "schedules", "teachers", "cabinets"]) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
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
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, search]);

    // Закрываем список при клике вне компонента
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Определяем направление открытия списка (вверх или вниз) в зависимости от свободного места
  useEffect(() => {
    if (!isOpen || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    // Приблизительная высота списка: заголовок поиска (~50px) + до 6 элементов (~240px) = ~290px
    const estimatedListHeight = 290;

    // Если снизу места меньше, чем нужно, И сверху места больше — открываем вверх
    if (spaceBelow < estimatedListHeight && spaceAbove > spaceBelow) {
      setOpenUpward(true);
    } else {
      setOpenUpward(false);
    }
  }, [isOpen]);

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
        <div
          ref={listRef}
          className={`absolute z-50 w-full bg-white border border-gray-200 rounded-lg shadow-xl ${
            openUpward
              ? "bottom-full mb-1.5"
              : "top-full mt-1.5"
          }`}
        >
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
          <ul className="max-h-60 overflow-y-auto py-1 text-sm text-gray-900 custom-scrollbar">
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

export default function AddExtraLessonsPage() {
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

  const [tabs, setTabs] = useState<TabFormState[]>([createEmptyTab(1)]);
  const [activeTabId, setActiveTabId] = useState<string>("");

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    if (tabs.length > 0 && !activeTabId) {
      setActiveTabId(tabs[0].tabId);
    }
  }, [tabs, activeTabId]);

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
          
          // 1. ИСПРАВЛЕНИЕ: Нормализуем ответ. Бэкенд может возвращать один объект внутри response, а не массив.
          let rawSchedules: any[] = [];
          if (Array.isArray(data)) {
            rawSchedules = data;
          } else if (data && typeof data === 'object') {
            if (Array.isArray(data.response)) {
              rawSchedules = data.response;
            } else if (data.response && typeof data.response === 'object') {
              rawSchedules = [data.response]; // Оборачиваем одиночный объект в массив
            } else if (Array.isArray(data.data)) {
              rawSchedules = data.data;
            }
          }

          // Догружаем items для каждого расписания
          const detailedSchedules = await Promise.all(
            rawSchedules.map(async (sched: any) => {
              if (Array.isArray(sched.items) && sched.items.length > 0) return sched;
              
              const detailRes = await authFetch(`/v1/schedules/${sched.id}`);
              if (!detailRes.ok) return sched;
              
              const detailJson = await detailRes.json();
              
              // Аналогично нормализуем ответ детального запроса
              let detailItems = [];
              if (detailJson.response && Array.isArray(detailJson.response.items)) {
                detailItems = detailJson.response.items;
              } else if (detailJson.response && Array.isArray(detailJson.response)) {
                detailItems = detailJson.response;
              } else if (Array.isArray(detailJson.items)) {
                detailItems = detailJson.items;
              }

              return {
                ...sched,
                items: detailItems,
              };
            })
          );

          setAllSchedules(detailedSchedules);
        }

        if (subjRes.ok) {
          const data = await subjRes.json();
          setDisciplines(extractArray<string>(data));
        }
        if (teachRes.ok) {
          const data = await teachRes.json();
          setTeachers(extractArray<Teacher>(data));
        }
        if (cabRes.ok) {
          const data = await cabRes.json();
          setCabinets(extractArray<Cabinet>(data));
        }
      } catch (err) {
        console.error("Ошибка при загрузке данных:", err);
      } finally {
        setLoading(false);
      }
    }

    if (scheduleId) loadInitialData();
  }, [scheduleId]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.tabId === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const handleAddTab = () => {
    const newTab = createEmptyTab(tabs.length + 1);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.tabId);
  };

  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) return;
    const filtered = tabs.filter((t) => t.tabId !== tabId);
    setTabs(filtered);
    if (activeTabId === tabId) {
      setActiveTabId(filtered[filtered.length - 1].tabId);
    }
  };

  const updateActiveTab = (patch: Partial<TabFormState>) => {
    setTabs((prev) =>
      prev.map((tab) =>
        tab.tabId === activeTab.tabId ? { ...tab, ...patch } : tab
      )
    );
  };

  const buildings = useMemo(() => {
    const set = new Set(cabinets.map((c) => c.building));
    return Array.from(set).sort();
  }, [cabinets]);

  const auditoriumsForBuilding = useMemo(() => {
    if (!activeTab?.building) return [];
    return cabinets
      .filter((c) => c.building === activeTab.building)
      .map((c) => c.auditorium)
      .sort();
  }, [cabinets, activeTab?.building]);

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

  interface ScheduleItemWithCabId extends ScheduleItem {
    cabinet_id?: string;
  }

  const busyLessonsOnSelectedDate = useMemo(() => {
  const busyMap = new Map<number, string>();

  if (!activeTab?.building || !activeTab?.auditorium || !activeTab?.selectedDate) {
    return busyMap;
  }

  // Находим выбранный кабинет в справочнике
  const selectedCabinet = cabinets.find(
    (c) =>
      String(c.building).trim() === String(activeTab.building).trim() &&
      String(c.auditorium).trim() === String(activeTab.auditorium).trim()
  );

  const isoWeekday = getISOWeekday(activeTab.selectedDate);
  const targetGoWeekday = isoWeekday === 7 ? 0 : isoWeekday;
  const targetWeektype = getWeekTypeForDate(activeTab.selectedDate);

  // Словарь для преобразования строковых дней недели в числа
  const weekdayMap: Record<string, number> = {
    "Sunday": 0, "Monday": 1, "Tuesday": 2, "Wednesday": 3,
    "Thursday": 4, "Friday": 5, "Saturday": 6,
    "Воскресенье": 0, "Понедельник": 1, "Вторник": 2, "Среда": 3,
    "Четверг": 4, "Пятница": 5, "Суббота": 6,
    "Вс": 0, "Пн": 1, "Вт": 2, "Ср": 3, "Чт": 4, "Пт": 5, "Сб": 6
  };

  // Проходимся по каждому расписанию
  for (const sched of allSchedules) {
    if (!sched.items || !Array.isArray(sched.items)) continue;

    for (const rawItem of sched.items) {
      const item = rawItem as any;

      // Проверяем совпадение аудитории
      const isSameById =
        selectedCabinet && item.cabinet_id && String(item.cabinet_id) === String(selectedCabinet.id);
      const isSameByName =
        String(item.cabinet_building)?.trim() === String(activeTab.building).trim() &&
        String(item.cabinet_auditorium)?.trim() === String(activeTab.auditorium).trim();

      if (!isSameById && !isSameByName) continue;

      // Если у занятия указана конкретная дата
      if (item.date) {
        const itemDateStr = String(item.date).slice(0, 10);
        if (itemDateStr === activeTab.selectedDate) {
          const lessonNum = Number(item.lesson_number);
          busyMap.set(lessonNum, `Занято: ${item.discipline}`);
        }
        continue;
      }

      // Если занятие регулярное (по дню недели)
      let itemWeekdayNum = Number(item.weekday);
      if (isNaN(itemWeekdayNum) && typeof item.weekday === "string") {
        itemWeekdayNum = weekdayMap[item.weekday.trim()] ?? -1;
      }
      
      const normalizedItemWeekday = itemWeekdayNum === 7 ? 0 : itemWeekdayNum;
      const sameWeekday = normalizedItemWeekday === targetGoWeekday;
      
      const itemWeektype = Number(item.weektype);
      const sameWeektype =
        !item.weektype ||
        itemWeektype === 0 ||
        itemWeektype === targetWeektype;

      if (sameWeekday && sameWeektype) {
        const lessonNum = Number(item.lesson_number);
        busyMap.set(lessonNum, `По расписанию: ${item.discipline}`);
      }
    }
  }

  // Также блокируем пары, уже выбранные в других открытых вкладках
  for (const tab of tabs) {
    if (tab.tabId === activeTab.tabId) continue;
    if (
      tab.building === activeTab.building &&
      tab.auditorium === activeTab.auditorium &&
      tab.selectedDate === activeTab.selectedDate &&
      tab.lessonNumber !== null
    ) {
      busyMap.set(tab.lessonNumber, `Выбрано во вкладке «${tab.title}»`);
    }
  }

  return busyMap;
  }, [
    allSchedules,
    cabinets,
    tabs,
    activeTab?.tabId,
    activeTab?.building,
    activeTab?.auditorium,
    activeTab?.selectedDate,
  ]);

  useEffect(() => {
    if (
      activeTab &&
      activeTab.lessonNumber !== null &&
      busyLessonsOnSelectedDate instanceof Map &&
      busyLessonsOnSelectedDate.has(activeTab.lessonNumber)
    ) {
      updateActiveTab({ lessonNumber: null });
    }
  }, [busyLessonsOnSelectedDate, activeTab?.lessonNumber]);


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

  const isTabValid = (tab?: TabFormState): boolean => {
    if (!tab) return false;
    return Boolean(
      tab.discipline &&
        tab.teacherId &&
        tab.lessonType &&
        tab.subgroup !== "" &&
        tab.building &&
        tab.auditorium &&
        tab.selectedDate &&
        tab.lessonNumber !== null
    );
  };

  const areAllTabsValid = useMemo(
    () => tabs.length > 0 && tabs.every((t) => isTabValid(t)),
    [tabs]
  );

  const handleSaveAllTabs = async () => {
    if (!areAllTabsValid) return;
    setSubmitting(true);

    try {
      const payloads = tabs.map((tab) => {
        const matchedCabinet = cabinets.find(
          (c) => c.building === tab.building && c.auditorium === tab.auditorium
        );
        if (!matchedCabinet) {
          throw new Error(
            `Не найден ID для аудитории ${tab.building}-${tab.auditorium} (вкладка «${tab.title}»)`
          );
        }
        const slot = LESSON_SLOTS.find((s) => s.number === tab.lessonNumber);
        const startTime = slot ? slot.time.slice(0, 5) : "00:00";
        const isoDateTime = `${tab.selectedDate}T${startTime}:00+03:00`;
        const isoDay = getISOWeekday(tab.selectedDate);
        const goWeekday = isoDay === 7 ? 0 : isoDay;

        return {
          discipline: tab.discipline,
          teacher_id: tab.teacherId,
          weekday: goWeekday,
          date: isoDateTime,
          students_count: 0,
          lesson_number: tab.lessonNumber,
          subgroup: Number(tab.subgroup),
          weektype: null,
          lesson_type: Number(tab.lessonType),
          cabinet_id: matchedCabinet.id,
          is_unscheduled: true,
        };
      });

      const res = await authFetch(`/v1/schedules/${scheduleId}/items`, {
        method: "POST",
        body: JSON.stringify(payloads),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Ошибка сервера (${res.status}): ${errText}`);
      }

      const resJson = await res.json();
      const createdData = resJson.response || resJson;
      const createdItems = Array.isArray(createdData) ? createdData : [createdData];

      setAllSchedules((prev) =>
        prev.map((s) =>
          s.id === scheduleId
            ? { ...s, items: [...(s.items || []), ...createdItems] }
            : s
        )
      );

      setShowSuccess(true);
      
      // Через 2.5 секунды редирект на страницу расписания
      setTimeout(() => {
        router.push(`/schedules/${scheduleId}`);
      }, 2500);
    } catch (error: any) {
      alert(error.message || "Ошибка при сохранении занятий");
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
        <span className="text-sm font-medium">Загрузка расписаний и занятости аудиторий...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 pb-64">
      {/* Шапка */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <svg className="w-7 h-7 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Добавление дополнительных занятий
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Расписание ID: <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">{scheduleId}</span> • Занятия привязываются к конкретным датам
          </p>
        </div>
        <button
          onClick={() => router.push(`/schedules/${scheduleId}`)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 shadow-sm"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Вернуться к расписанию
        </button>
      </div>

      {/* Окно с вкладками */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200">
        {/* Панель вкладок */}
        <div className="flex items-center bg-gray-50/80 border-b border-gray-200 px-4 pt-3 gap-1.5 overflow-x-auto custom-scrollbar">
          {tabs.map((tab, idx) => {
            const isActive = tab.tabId === activeTab?.tabId;
            const tabLabel = tab.discipline
              ? `${tab.discipline.slice(0, 20)}${tab.discipline.length > 20 ? "…" : ""}`
              : `Занятие ${idx + 1}`;

            return (
              <div
                key={tab.tabId}
                onClick={() => setActiveTabId(tab.tabId)}
                className={`group flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-xl cursor-pointer select-none transition-all duration-200 border-t border-l border-r ${
                  isActive
                    ? "bg-white text-indigo-600 border-gray-200 -mb-px z-10 shadow-sm"
                    : "bg-transparent text-gray-500 border-transparent hover:bg-gray-100 hover:text-gray-700"
                }`}
              >
                <span className="truncate max-w-[120px]">{tabLabel}</span>
                {tab.selectedDate && tab.lessonNumber && (
                  <span className="hidden sm:inline-flex text-[10px] font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-md border border-indigo-100">
                    {tab.selectedDate.slice(8, 10)}.{tab.selectedDate.slice(5, 7)} (#{tab.lessonNumber})
                  </span>
                )}
                {tabs.length > 1 && (
                  <button
                    onClick={(e) => handleCloseTab(tab.tabId, e)}
                    className="ml-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full p-0.5 transition-colors"
                    title="Закрыть вкладку"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            );
          })}

          <button
            onClick={handleAddTab}
            className="flex items-center justify-center w-9 h-9 mb-1.5 ml-1 rounded-lg text-gray-500 hover:bg-gray-200 hover:text-gray-900 font-bold transition-all duration-200"
            title="Добавить еще одну вкладку"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {/* Тело активной вкладки */}
        {activeTab && (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Левая колонка: Параметры */}
            <div className="lg:col-span-5 space-y-5">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <h2 className="text-base font-semibold text-gray-800">1. Параметры занятия</h2>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Предмет (дисциплина)</label>
                <SearchableSelect
                  value={activeTab.discipline}
                  onChange={(val) => updateActiveTab({ discipline: val })}
                  placeholder="— Выберите предмет —"
                  options={disciplines.map((d) => ({ value: d, label: d }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Преподаватель</label>
                <SearchableSelect
                  value={activeTab.teacherId}
                  onChange={(val) => updateActiveTab({ teacherId: val })}
                  placeholder="— Выберите преподавателя —"
                  options={teachers.map((t) => ({ value: t.id, label: t.name }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Тип занятия</label>
                  <select
                    value={activeTab.lessonType}
                    onChange={(e) => updateActiveTab({ lessonType: e.target.value })}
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
                    value={activeTab.subgroup}
                    onChange={(e) => updateActiveTab({ subgroup: e.target.value })}
                    className="w-full bg-white text-gray-900 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  >
                    {SUBGROUPS.map((sg) => (
                      <option key={sg.value} value={sg.value}>{sg.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Корпус</label>
                  <SearchableSelect
                    value={activeTab.building}
                    onChange={(val) =>
                      updateActiveTab({
                        building: val,
                        auditorium: "",
                        lessonNumber: null,
                      })
                    }
                    placeholder="— Корпус —"
                    options={buildings.map((b) => ({
                      value: b,
                      label: `Корпус ${b}`,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Аудитория</label>
                  <SearchableSelect
                    value={activeTab.auditorium}
                    disabled={!activeTab.building}
                    onChange={(val) =>
                      updateActiveTab({
                        auditorium: val,
                        lessonNumber: null,
                      })
                    }
                    placeholder={activeTab.building ? "— Аудитория —" : "Сначала выберите корпус"}
                    options={auditoriumsForBuilding.map((aud) => ({
                      value: aud,
                      label: aud,
                    }))}
                  />
                </div>
              </div>
            </div>

            {/* Правая колонка: Календарь и выбор пары */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-2 mb-4">
                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <h2 className="text-base font-semibold text-gray-800">2. Выбор даты и времени занятия</h2>
              </div>

              {!activeTab.building || !activeTab.auditorium ? (
                <div className="flex flex-col items-center justify-center p-12 bg-gray-50/50 border-2 border-dashed border-gray-200 rounded-xl text-center">
                  <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm text-gray-500 max-w-xs">
                    Сначала выберите <b className="text-gray-700">корпус</b> и <b className="text-gray-700">аудиторию</b> в панели слева, чтобы увидеть расписание доступности.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                  {/* Блок календаря */}
                  <div className="md:col-span-2 bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <button
                        type="button"
                        onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                        className="p-1.5 hover:bg-gray-100 rounded-full text-gray-600 transition-colors"
                        aria-label="Предыдущий месяц"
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
                        aria-label="Следующий месяц"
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
                        const isSelected = activeTab.selectedDate === dateStr;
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
                            onClick={() => updateActiveTab({ selectedDate: dateStr, lessonNumber: null })}
                            className={`h-9 w-full text-xs rounded-lg font-medium transition-all duration-200 flex items-center justify-center relative ${
                              isSelected
                                ? "bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-105"
                                : isDisabled
                                ? "text-gray-300 cursor-not-allowed"
                                : isToday
                                ? "bg-indigo-50 text-indigo-700 font-bold ring-1 ring-indigo-200"
                                : "text-gray-700 hover:bg-gray-100"
                            }`}
                          >
                            {dayNum}
                            {isToday && !isSelected && (
                              <span className="absolute bottom-1 w-1 h-1 bg-indigo-500 rounded-full"></span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Список пар на выбранную дату */}
                  <div className="md:col-span-3 bg-white border border-gray-200 rounded-xl p-5 shadow-sm flex flex-col">
                    {!activeTab.selectedDate ? (
                      <div className="flex flex-col items-center justify-center flex-1 text-center py-8">
                        <svg className="w-10 h-10 text-indigo-100 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-sm text-gray-500">
                          Выберите дату в календаре, чтобы увидеть доступные пары для аудитории{" "}
                          <span className="font-semibold text-gray-800 bg-gray-100 px-1.5 py-0.5 rounded">
                            {activeTab.building}-{activeTab.auditorium}
                          </span>
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col h-full">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                            <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {(() => {
                              const [y, m, d] = activeTab.selectedDate.split("-");
                              return `${Number(d)} ${new Date(Number(y), Number(m) - 1).toLocaleString("ru-RU", { month: "long" })}`;
                            })()}
                          </h3>
                          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                            Ауд. {activeTab.auditorium}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1 max-h-[320px]">
                          {LESSON_SLOTS.map((slot) => {
                            const busyReason = busyLessonsOnSelectedDate.get(slot.number);
                            const isBusy = Boolean(busyReason);
                            const isSelected = activeTab.lessonNumber === slot.number;

                            return (
                                                            <button
                                key={slot.number}
                                type="button"
                                disabled={isBusy}
                                onClick={() => updateActiveTab({ lessonNumber: slot.number })}
                                className={`group relative flex flex-col p-3 rounded-xl border text-left transition-all duration-200 ${
                                  isBusy
                                    ? "bg-gray-50 border-gray-200 cursor-not-allowed opacity-75"
                                    : isSelected
                                    ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200 scale-[1.02]"
                                    : "bg-white border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 hover:shadow-sm"
                                }`}
                              >
                                {/* Шапка: номер пары + время в одной строке */}
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`flex items-center justify-center w-6 h-6 rounded-md text-xs font-bold shrink-0 ${
                                    isSelected ? "bg-white/20 text-white" : isBusy ? "bg-gray-200 text-gray-500" : "bg-indigo-100 text-indigo-700"
                                  }`}>
                                    {slot.number}
                                  </span>
                                  <span className={`font-semibold text-sm ${
                                    isSelected ? "text-white" : isBusy ? "text-gray-500" : "text-gray-900"
                                  }`}>
                                    пара
                                  </span>
                                  <span className={`text-xs font-medium ml-auto ${
                                    isSelected ? "text-indigo-100" : isBusy ? "text-gray-400" : "text-gray-500"
                                  }`}>
                                    {slot.time}
                                  </span>
                                </div>

                                {/* Бейдж статуса на отдельной строке — теперь ему хватает ширины */}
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
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Кнопка сохранения */}
              <div className="pt-6 mt-6 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="text-xs text-gray-500 flex items-center gap-1.5">
                  {!areAllTabsValid ? (
                    <>
                      <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Заполните все поля в каждой открытой вкладке
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Готово к отправке вкладок: {tabs.length}
                    </>
                  )}
                </span>
                <button
                  type="button"
                  disabled={!areAllTabsValid || submitting}
                  onClick={handleSaveAllTabs}
                  className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center gap-2"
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
                      {tabs.length > 1 ? `Добавить все занятия (${tabs.length})` : "Добавить занятие"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Overlay с максимально плавной анимацией */}
      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fadeIn gpu-accelerated">
          {/* Затемнение фона с blur */}
          <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-md"></div>
          
          {/* Основная карточка */}
          <div className="relative bg-white rounded-3xl shadow-2xl p-10 flex flex-col items-center gap-6 gpu-accelerated animate-scaleIn">
            {/* Декоративный градиентный фон */}
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-green-50 to-emerald-50 opacity-50"></div>
            
            {/* Анимированная галочка с несколькими пульсирующими кругами */}
            <div className="relative z-10">
              {/* Внешний пульсирующий круг */}
              <div className="absolute inset-0 rounded-full bg-green-400 animate-ping-slow"></div>
              
              {/* Средний пульсирующий круг */}
              <div className="absolute inset-2 rounded-full bg-green-300 animate-ping-slow" style={{ animationDelay: '0.3s' }}></div>
              
              {/* Основной круг с галочкой */}
              <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-green-400 via-emerald-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/50">
                {/* Блик на круге */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/30 to-transparent"></div>
                
                {/* Галочка */}
                <svg
                  className="w-14 h-14 text-white animate-checkmark gpu-accelerated"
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

            {/* Текст с staggered анимацией */}
            <div className="relative z-10 text-center space-y-2">
              <h3 className="text-2xl font-bold text-gray-900 animate-slideUp gpu-accelerated">
                Занятия успешно добавлены!
              </h3>
              <p className="text-sm text-gray-500 animate-slideUp gpu-accelerated" style={{ animationDelay: '0.5s' }}>
                Возврат к расписанию...
              </p>
            </div>

            {/* Прогресс-бар с градиентом и shimmer эффектом */}
            <div className="relative z-10 w-56 h-1.5 bg-gray-200 rounded-full overflow-hidden mt-4">
              <div className="h-full bg-gradient-to-r from-green-400 via-emerald-500 to-green-400 animate-progress gpu-accelerated"
                   style={{
                     backgroundSize: '200% 100%',
                     animation: 'progress 2.5s cubic-bezier(0.4, 0, 0.2, 1) forwards, shimmer 2s linear infinite'
                   }}>
              </div>
            </div>

            {/* Декоративные частицы */}
            <div className="absolute top-4 left-4 w-2 h-2 bg-green-400 rounded-full animate-ping-slow" style={{ animationDelay: '0.2s' }}></div>
            <div className="absolute top-8 right-6 w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping-slow" style={{ animationDelay: '0.4s' }}></div>
            <div className="absolute bottom-6 left-8 w-1 h-1 bg-green-300 rounded-full animate-ping-slow" style={{ animationDelay: '0.6s' }}></div>
          </div>
        </div>
      )}
    </div>
  );
}


// "use client";

// import React, { useState, useEffect, useMemo } from "react";
// import { useParams, useRouter } from "next/navigation";

// // Укажите URL вашего Go-сервера (или оставьте пустым, если настроен proxy в next.config)
// const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

// // --- Типы данных согласно дампу БД ---
// interface Cabinet {
//   id: string;
//   building: string;
//   auditorium: string;
//   type: number;
// }

// interface Teacher {
//   id: string;
//   name: string;
// }

// interface ScheduleItem {
//   id?: number;
//   schedule_id: string;
//   discipline: string;
//   teacher_id: string;
//   weekday: number;
//   date: string | null;
//   lesson_number: number;
//   subgroup: number;
//   weektype: number | null;
//   lesson_type: number;
//   cabinet_building: string;
//   cabinet_auditorium: string;
// }

// interface Schedule {
//   id: string;
//   edu_group_id: string;
//   semester: number;
//   start_date?: string;
//   end_date?: string;
//   items?: ScheduleItem[];
// }

// interface TabFormState {
//   tabId: string;
//   title: string;
//   discipline: string;
//   teacherId: string;
//   lessonType: string;
//   subgroup: string;
//   building: string;
//   auditorium: string;
//   selectedDate: string;
//   lessonNumber: number | null;
// }

// const LESSON_TYPES = [
//   { value: 1, label: "Лекция" },
//   { value: 2, label: "Практика (семинар)" },
//   { value: 3, label: "Лабораторная работа" },
//   { value: 4, label: "Консультация" },
//   { value: 5, label: "Экзамен / Зачет" },
// ];

// const SUBGROUPS = [
//   { value: 0, label: "Вся группа (без подгруппы)" },
//   { value: 1, label: "1 подгруппа" },
//   { value: 2, label: "2 подгруппа" },
// ];

// const LESSON_SLOTS = [
//   { number: 1, time: "09:00 – 10:30" },
//   { number: 2, time: "10:40 – 12:10" },
//   { number: 3, time: "12:50 – 14:20" },
//   { number: 4, time: "14:30 – 16:00" },
//   { number: 5, time: "16:10 – 17:40" },
//   { number: 6, time: "17:50 – 19:20" },
//   { number: 7, time: "19:30 – 21:00" },
// ];

// const createEmptyTab = (index: number): TabFormState => ({
//   tabId: crypto.randomUUID(),
//   title: `Занятие ${index}`,
//   discipline: "",
//   teacherId: "",
//   lessonType: "",
//   subgroup: "0",
//   building: "",
//   auditorium: "",
//   selectedDate: "",
//   lessonNumber: null,
// });

// // Вспомогательная функция для извлечения массива из любого формата ответа Go
// function extractArray<T>(payload: unknown): T[] {
//   if (Array.isArray(payload)) return payload;
//   if (payload && typeof payload === "object") {
//     const obj = payload as Record<string, unknown>;
//     if (Array.isArray(obj.response)) return obj.response as T[];
//     for (const key of ["data", "items", "disciplines", "schedules", "teachers", "cabinets"]) {
//       if (Array.isArray(obj[key])) return obj[key] as T[];
//     }
//   }
//   return [];
// }

// interface SearchableSelectOption {
//   value: string;
//   label: string;
// }

// interface SearchableSelectProps {
//   options: SearchableSelectOption[];
//   value: string;
//   onChange: (value: string) => void;
//   placeholder?: string;
//   disabled?: boolean;
// }

// function SearchableSelect({
//   options,
//   value,
//   onChange,
//   placeholder = "— Выберите —",
//   disabled = false,
// }: SearchableSelectProps) {
//   const [isOpen, setIsOpen] = useState(false);
//   const [search, setSearch] = useState("");
//   const containerRef = React.useRef<HTMLDivElement>(null);

//   const selectedOption = options.find((opt) => opt.value === value);

//   const filteredOptions = useMemo(() => {
//     const q = search.trim().toLowerCase();
//     if (!q) return options;
//     return options.filter((opt) => opt.label.toLowerCase().includes(q));
//   }, [options, search]);

//   // NEW BLOCK OF CODE 
  
  

//   // Закрываем список при клике вне компонента
//   useEffect(() => {
//     const handleClickOutside = (e: MouseEvent) => {
//       if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
//         setIsOpen(false);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   return (
//     <div ref={containerRef} className="relative">
//       <button
//         type="button"
//         disabled={disabled}
//         onClick={() => {
//           setIsOpen((prev) => !prev);
//           setSearch("");
//         }}
//         className="w-full flex items-center justify-between bg-white text-gray-900 border border-gray-300 rounded-md px-3 py-2 text-sm text-left focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
//       >
//         <span className="truncate">
//           {selectedOption ? selectedOption.label : placeholder}
//         </span>
//         <span className="ml-2 text-gray-400 text-xs">▼</span>
//       </button>

//       {isOpen && !disabled && (
//         <div className="absolute z-30 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg">
//           {/* Поле поиска */}
//           <div className="p-2 border-b border-gray-200">
//             <input
//               type="text"
//               autoFocus
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
//               placeholder="Поиск по названию..."
//               className="w-full bg-white text-gray-900 border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:border-indigo-500"
//             />
//           </div>

//           {/* Прокручиваемый список ограниченной высоты (max-h-56 = 224px) */}
//           <ul className="max-h-56 overflow-y-auto py-1 text-sm text-gray-900">
//             {filteredOptions.length === 0 ? (
//               <li className="px-3 py-2 text-gray-400 text-center">Ничего не найдено</li>
//             ) : (
//               filteredOptions.map((opt) => (
//                 <li
//                   key={opt.value}
//                   onClick={() => {
//                     onChange(opt.value);
//                     setIsOpen(false);
//                     setSearch("");
//                   }}
//                   className={`px-3 py-2 cursor-pointer hover:bg-indigo-50 ${
//                     opt.value === value ? "bg-indigo-100 font-medium text-indigo-900" : ""
//                   }`}
//                 >
//                   {opt.label}
//                 </li>
//               ))
//             )}
//           </ul>
//         </div>
//       )}
//     </div>
//   );
// }


// export default function AddExtraLessonsPage() {
//   const params = useParams();
//   const router = useRouter();
//   const scheduleId = params?.id as string;

//   // --- Справочники и данные с бэкенда ---
//   const [allSchedules, setAllSchedules] = useState<Schedule[]>([]);
//   const [disciplines, setDisciplines] = useState<string[]>([]);
//   const [teachers, setTeachers] = useState<Teacher[]>([]);
//   const [cabinets, setCabinets] = useState<Cabinet[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [submitting, setSubmitting] = useState(false);

//   // --- Состояние вкладок ---
//   const [tabs, setTabs] = useState<TabFormState[]>([createEmptyTab(1)]);
//   const [activeTabId, setActiveTabId] = useState<string>("");

//   // Состояние текущего месяца в календаре
//   const [currentMonth, setCurrentMonth] = useState(() => {
//     const now = new Date();
//     return new Date(now.getFullYear(), now.getMonth(), 1);
//   });

//   useEffect(() => {
//     if (tabs.length > 0 && !activeTabId) {
//       setActiveTabId(tabs[0].tabId);
//     }
//   }, [tabs, activeTabId]);

//   // Обертка над fetch с автоматическим добавлением базового URL и токена
//   const authFetch = async (endpoint: string, options: RequestInit = {}) => {
//     const token =
//       typeof window !== "undefined"
//         ? localStorage.getItem("access_token") ||
//           localStorage.getItem("token") ||
//           localStorage.getItem("accessToken")
//         : null;

//     const headers = new Headers(options.headers);
//     headers.set("Content-Type", "application/json");
//     if (token) {
//       headers.set("Authorization", `Bearer ${token}`);
//     }

//     return fetch(`${API_BASE_URL}${endpoint}`, {
//       ...options,
//       headers,
//     });
//   };

//   // Загрузка всех необходимых данных при открытии страницы
//   useEffect(() => {
//     async function loadInitialData() {
//       setLoading(true);
//       try {
//         const [schedRes, subjRes, teachRes, cabRes] = await Promise.all([
//           authFetch(`/v1/schedules`),
//           authFetch(`/v1/schedules/disciplines`),
//           authFetch(`/v1/teachers`),
//           authFetch(`/v1/cabinets`),
//         ]);


//         if (schedRes.ok) {
//           const data = await schedRes.json();
//           const baseSchedules = extractArray<Schedule>(data);

//           // Догружаем items для каждого расписания по одному эндпоинту
//           const detailedSchedules = await Promise.all(
//             baseSchedules.map(async (sched) => {
//               if (Array.isArray(sched.items) && sched.items.length > 0) return sched;
              
//               const detailRes = await authFetch(`/v1/schedules/${sched.id}`);
//               if (!detailRes.ok) return sched;
              
//               const detailJson = await detailRes.json();
//               const fullSchedule = (detailJson.response || detailJson) as Schedule;
              
//               return {
//                 ...sched,
//                 ...fullSchedule,
//                 items: fullSchedule.items || extractArray<ScheduleItem>(fullSchedule),
//               };
//             })
//           );

//           setAllSchedules(detailedSchedules);
//         }

//         // if (schedRes.ok) {
//         //   const data = await schedRes.json();
//         //   const baseSchedules = extractArray<Schedule>(data);

//         //   // Догружаем items для каждого расписания, если в общем списке они null
//         //   const detailedSchedules = await Promise.all(
//         //     baseSchedules.map(async (sched) => {
//         //       if (sched.items) return sched;
//         //       const detailRes = await authFetch(`/v1/schedules/${sched.id}`);
//         //       if (!detailRes.ok) return sched;
//         //       const detailJson = await detailRes.json();
//         //       return (detailJson.response as Schedule) || sched;
//         //     })
//         //   );

//         //   setAllSchedules(detailedSchedules);
//         // }


//         if (subjRes.ok) {
//           const data = await subjRes.json();
//           setDisciplines(extractArray<string>(data));
//         } else {
//           console.error("Ошибка /v1/schedules/disciplines:", subjRes.status);
//         }

//         if (teachRes.ok) {
//           const data = await teachRes.json();
//           setTeachers(extractArray<Teacher>(data));
//         } else {
//           console.error("Ошибка /v1/teachers:", teachRes.status);
//         }

//         if (cabRes.ok) {
//           const data = await cabRes.json();
//           setCabinets(extractArray<Cabinet>(data));
//         } else {
//           console.error("Ошибка /v1/cabinets:", cabRes.status);
//         }
//       } catch (err) {
//         console.error("Ошибка при загрузке данных:", err);
//       } finally {
//         setLoading(false);
//       }
//     }

//     if (scheduleId) loadInitialData();
//   }, [scheduleId]);

//   const activeTab = useMemo(
//     () => tabs.find((t) => t.tabId === activeTabId) || tabs[0],
//     [tabs, activeTabId]
//   );

//   // --- Управление вкладками ---
//   const handleAddTab = () => {
//     const newTab = createEmptyTab(tabs.length + 1);
//     setTabs((prev) => [...prev, newTab]);
//     setActiveTabId(newTab.tabId);
//   };

//   const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
//     e.stopPropagation();
//     if (tabs.length === 1) return;
//     const filtered = tabs.filter((t) => t.tabId !== tabId);
//     setTabs(filtered);
//     if (activeTabId === tabId) {
//       setActiveTabId(filtered[filtered.length - 1].tabId);
//     }
//   };

//   const updateActiveTab = (patch: Partial<TabFormState>) => {
//     setTabs((prev) =>
//       prev.map((tab) =>
//         tab.tabId === activeTab.tabId ? { ...tab, ...patch } : tab
//       )
//     );
//   };

//   // --- Списки корпусов и аудиторий ---
//   const buildings = useMemo(() => {
//     const set = new Set(cabinets.map((c) => c.building));
//     return Array.from(set).sort();
//   }, [cabinets]);

//   const auditoriumsForBuilding = useMemo(() => {
//     if (!activeTab?.building) return [];
//     return cabinets
//       .filter((c) => c.building === activeTab.building)
//       .map((c) => c.auditorium)
//       .sort();
//   }, [cabinets, activeTab?.building]);

//   // --- Вспомогательные функции для дат и четности недели ---
//   const getISOWeekday = (dateStr: string): number => {
//     const [y, m, d] = dateStr.split("-").map(Number);
//     const date = new Date(Date.UTC(y, m - 1, d));
//     const day = date.getUTCDay();
//     return day === 0 ? 7 : day;
//   };

//   const getWeekTypeForDate = (dateStr: string): number => {
//     const [y, m, d] = dateStr.split("-").map(Number);
//     const target = new Date(Date.UTC(y, m - 1, d));
//     const septYear = m >= 9 ? y : y - 1;
//     const sept1 = new Date(Date.UTC(septYear, 8, 1));
//     const diffDays = Math.floor((target.getTime() - sept1.getTime()) / 86400000);
//     const weekIndex = Math.floor((diffDays + (sept1.getUTCDay() || 7) - 1) / 7);
//     return weekIndex % 2 === 0 ? 1 : 2;
//   };

//   // --- Реалтайм расчет занятых пар в выбранной аудитории на выбранную дату ---
//   // Расширяем интерфейс ScheduleItem на случай, если бэкенд возвращает cabinet_id
//   interface ScheduleItemWithCabId extends ScheduleItem {
//     cabinet_id?: string;
//   }

//   const busyLessonsOnSelectedDate = useMemo(() => {
//     const busyMap = new Map<number, string>();

//     if (!activeTab?.building || !activeTab?.auditorium || !activeTab?.selectedDate) {
//       return busyMap;
//     }

//     // Находим выбранный кабинет в справочнике, чтобы знать его ID
//     const selectedCabinet = cabinets.find(
//       (c) =>
//         c.building.trim() === activeTab.building.trim() &&
//         c.auditorium.trim() === activeTab.auditorium.trim()
//     );

//     // Приводим день недели выбранной даты к формату Go (0 = Вс, 1 = Пн, ..., 6 = Сб)
//     const isoWeekday = getISOWeekday(activeTab.selectedDate);
//     const targetGoWeekday = isoWeekday === 7 ? 0 : isoWeekday;
//     const targetWeektype = getWeekTypeForDate(activeTab.selectedDate);

//     // Проходимся по каждому расписанию и его занятиям
//     for (const sched of allSchedules) {
//       if (!sched.items || !Array.isArray(sched.items)) continue;

//       for (const rawItem of sched.items) {
//         const item = rawItem as ScheduleItemWithCabId;

//         // Проверяем совпадение аудитории (по ID или по корпусу+номеру)
//         const isSameById =
//           selectedCabinet && item.cabinet_id && item.cabinet_id === selectedCabinet.id;
//         const isSameByName =
//           item.cabinet_building?.trim() === activeTab.building.trim() &&
//           item.cabinet_auditorium?.trim() === activeTab.auditorium.trim();

//         if (!isSameById && !isSameByName) continue;

//         // 1. Если у занятия указана конкретная дата (разовое / доп. занятие)
//         if (item.date) {
//           const itemDateStr = item.date.slice(0, 10);
//           if (itemDateStr === activeTab.selectedDate) {
//             busyMap.set(item.lesson_number, `Занято (${item.discipline})`);
//           }
//           continue;
//         }

//         // 2. Если занятие регулярное (по дню недели)
//         const itemWeekday = Number(item.weekday);
//         // Поддержка как формата 0..6 (Go), так и 1..7 (ISO, если 7 = Вс)
//         const normalizedItemWeekday = itemWeekday === 7 ? 0 : itemWeekday;

//         const sameWeekday = normalizedItemWeekday === targetGoWeekday;
//         const sameWeektype =
//           !item.weektype ||
//           Number(item.weektype) === 0 ||
//           Number(item.weektype) === targetWeektype;

//         if (sameWeekday && sameWeektype) {
//           busyMap.set(item.lesson_number, `Занято по расписанию (${item.discipline})`);
//         }
//       }
//     }

//     // 3. Также блокируем пары, уже выбранные в других открытых вкладках
//     for (const tab of tabs) {
//       if (tab.tabId === activeTab.tabId) continue;
//       if (
//         tab.building === activeTab.building &&
//         tab.auditorium === activeTab.auditorium &&
//         tab.selectedDate === activeTab.selectedDate &&
//         tab.lessonNumber !== null
//       ) {
//         busyMap.set(tab.lessonNumber, `Выбрано во вкладке «${tab.title}»`);
//       }
//     }

//     return busyMap;
//   }, [
//     allSchedules,
//     cabinets,
//     tabs,
//     activeTab?.tabId,
//     activeTab?.building,
//     activeTab?.auditorium,
//     activeTab?.selectedDate,
//   ]);

//   useEffect(() => {
//     if (
//       activeTab?.lessonNumber !== null &&
//       busyLessonsOnSelectedDate.has(activeTab.lessonNumber)
//     ) {
//       updateActiveTab({ lessonNumber: null });
//     }
//   }, [busyLessonsOnSelectedDate, activeTab?.lessonNumber]);



//   // const busyLessonsOnSelectedDate = useMemo(() => {
//   //   const busyMap = new Map<number, string>();

//   //   if (!activeTab?.building || !activeTab?.auditorium || !activeTab?.selectedDate) {
//   //     return busyMap;
//   //   }

//   //   const targetWeekday = getISOWeekday(activeTab.selectedDate);
//   //   const targetWeektype = getWeekTypeForDate(activeTab.selectedDate);

//   //   for (const sched of allSchedules) {
//   //     if (!sched.items) continue;

//   //     for (const item of sched.items) {
//   //       const sameRoom =
//   //         item.cabinet_building === activeTab.building &&
//   //         item.cabinet_auditorium === activeTab.auditorium;

//   //       if (!sameRoom) continue;

//   //       if (item.date) {
//   //         const itemDateStr = item.date.slice(0, 10);
//   //         if (itemDateStr === activeTab.selectedDate) {
//   //           busyMap.set(item.lesson_number, `Занято (${item.discipline})`);
//   //         }
//   //       } else {
//   //         const sameWeekday = Number(item.weekday) === targetWeekday;
//   //         const sameWeektype =
//   //           !item.weektype ||
//   //           item.weektype === 0 ||
//   //           Number(item.weektype) === targetWeektype;

//   //         if (sameWeekday && sameWeektype) {
//   //           busyMap.set(
//   //             item.lesson_number,
//   //             `Циклическое расписание (${item.discipline})`
//   //           );
//   //         }
//   //       }
//   //     }
//   //   }

//   //   for (const tab of tabs) {
//   //     if (tab.tabId === activeTab.tabId) continue;
//   //     if (
//   //       tab.building === activeTab.building &&
//   //       tab.auditorium === activeTab.auditorium &&
//   //       tab.selectedDate === activeTab.selectedDate &&
//   //       tab.lessonNumber !== null
//   //     ) {
//   //       busyMap.set(tab.lessonNumber, `Выбрано во вкладке «${tab.title}»`);
//   //     }
//   //   }

//   //   return busyMap;
//   // }, [
//   //   allSchedules,
//   //   tabs,
//   //   activeTab?.tabId,
//   //   activeTab?.building,
//   //   activeTab?.auditorium,
//   //   activeTab?.selectedDate,
//   // ]);

//   // --- Генерация сетки календаря ---
//   const calendarDays = useMemo(() => {
//     const year = currentMonth.getFullYear();
//     const month = currentMonth.getMonth();
//     const firstDayOfMonth = new Date(year, month, 1);
//     const daysInMonth = new Date(year, month + 1, 0).getDate();

//     const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
//     const days: (string | null)[] = Array(startOffset).fill(null);

//     for (let d = 1; d <= daysInMonth; d++) {
//       const yyyy = year;
//       const mm = String(month + 1).padStart(2, "0");
//       const dd = String(d).padStart(2, "0");
//       days.push(`${yyyy}-${mm}-${dd}`);
//     }
//     return days;
//   }, [currentMonth]);

//     // Вспомогательная функция проверки валидности любой вкладки
//   const isTabValid = (tab?: TabFormState): boolean => {
//     if (!tab) return false;
//     return Boolean(
//       tab.discipline &&
//         tab.teacherId &&
//         tab.lessonType &&
//         tab.subgroup !== "" &&
//         tab.building &&
//         tab.auditorium &&
//         tab.selectedDate &&
//         tab.lessonNumber !== null
//     );
//   };

//   // Все ли вкладки заполнены корректно
//   const areAllTabsValid = useMemo(
//     () => tabs.length > 0 && tabs.every((t) => isTabValid(t)),
//     [tabs]
//   );

//   // --- Отправка ВСЕХ вкладок одним массивом на бэкенд ---
//   const handleSaveAllTabs = async () => {
//     if (!areAllTabsValid) return;
//     setSubmitting(true);

//     try {
//       // Формируем массив объектов для всех открытых вкладок
//       const payloads = tabs.map((tab) => {
//         const matchedCabinet = cabinets.find(
//           (c) => c.building === tab.building && c.auditorium === tab.auditorium
//         );

//         if (!matchedCabinet) {
//           throw new Error(
//             `Не найден ID для аудитории ${tab.building}-${tab.auditorium} (вкладка «${tab.title}»)`
//           );
//         }

//         const slot = LESSON_SLOTS.find((s) => s.number === tab.lessonNumber);
//         const startTime = slot ? slot.time.slice(0, 5) : "00:00";
//         const isoDateTime = `${tab.selectedDate}T${startTime}:00+03:00`;

//         const isoDay = getISOWeekday(tab.selectedDate);
//         const goWeekday = isoDay === 7 ? 0 : isoDay;

//         return {
//           discipline: tab.discipline,
//           teacher_id: tab.teacherId,
//           weekday: goWeekday,
//           // date: `${tab.selectedDate}T00:00:00Z`,
//           // date: `${tab.selectedDate}`,
//           date: isoDateTime,
//           students_count: 0,
//           lesson_number: tab.lessonNumber,
//           subgroup: Number(tab.subgroup),
//           weektype: null,
//           lesson_type: Number(tab.lessonType),
//           cabinet_id: matchedCabinet.id,
//           is_unscheduled: true,
//         };

//       });

//       // Отправляем массив объектов [ { ... }, { ... } ] в одном запросе
//       const res = await authFetch(`/v1/schedules/${scheduleId}/items`, {
//         method: "POST",
//         body: JSON.stringify(payloads),
//       });

//       if (!res.ok) {
//         const errText = await res.text();
//         throw new Error(`Ошибка сервера (${res.status}): ${errText}`);
//       }

//       const resJson = await res.json();
//       const createdData = resJson.response || resJson;
//       const createdItems = Array.isArray(createdData) ? createdData : [createdData];

//       setAllSchedules((prev) =>
//         prev.map((s) =>
//           s.id === scheduleId
//             ? { ...s, items: [...(s.items || []), ...createdItems] }
//             : s
//         )
//       );

//       alert(`Успешно добавлено занятий: ${payloads.length}!`);

//       const freshTab = createEmptyTab(1);
//       setTabs([freshTab]);
//       setActiveTabId(freshTab.tabId);
//     } catch (error: any) {
//       alert(error.message || "Ошибка при сохранении занятий");
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="p-8 text-center text-gray-600">
//         Загрузка расписаний и занятости аудиторий...
//       </div>
//     );
//   }

//   return (
//     <div className="max-w-5xl mx-auto p-6 pb-64">
//       {/* Шапка */}
//       <div className="flex items-center justify-between mb-6">
//         <div>
//           <h1 className="text-2xl font-bold text-gray-900">
//             Добавление дополнительных занятий
//           </h1>
//           <p className="text-sm text-gray-500">
//             Расписание ID: {scheduleId} • Занятия привязываются к конкретным датам
//           </p>
//         </div>
//         <button
//           onClick={() => router.push(`/schedules/${scheduleId}`)}
//           className="px-4 py-2 text-sm text-gray-900 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
//         >
//           ← Вернуться к расписанию
//         </button>
//       </div>

//       {/* Окно с вкладками как в браузере */}
//       <div className="bg-white rounded-xl shadow-md border border-gray-200">
//         {/* Панель вкладок */}
//         <div className="flex items-center bg-gray-100 border-b border-gray-200 px-2 pt-2 gap-1 overflow-x-auto">
//           {tabs.map((tab, idx) => {
//             const isActive = tab.tabId === activeTab?.tabId;
//             const tabLabel = tab.discipline
//               ? `${tab.discipline.slice(0, 18)}${tab.discipline.length > 18 ? "…" : ""}`
//               : `Занятие ${idx + 1}`;

//             return (
//               <div
//                 key={tab.tabId}
//                 onClick={() => setActiveTabId(tab.tabId)}
//                 className={`group flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-lg cursor-pointer select-none transition border-t border-l border-r ${
//                   isActive
//                     ? "bg-white text-indigo-600 border-gray-200 -mb-px z-10"
//                     : "bg-gray-200/70 text-gray-600 border-transparent hover:bg-gray-200"
//                 }`}
//               >
//                 <span>{tabLabel}</span>
//                 {tab.selectedDate && tab.lessonNumber && (
//                   <span className="text-xs bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
//                     {tab.selectedDate.slice(8, 10)}.{tab.selectedDate.slice(5, 7)} (#{tab.lessonNumber})
//                   </span>
//                 )}
//                 {tabs.length > 1 && (
//                   <button
//                     onClick={(e) => handleCloseTab(tab.tabId, e)}
//                     className="ml-1 text-gray-400 hover:text-red-500 rounded-full p-0.5"
//                     title="Закрыть вкладку"
//                   >
//                     ✕
//                   </button>
//                 )}
//               </div>
//             );
//           })}

//           <button
//             onClick={handleAddTab}
//             className="flex items-center justify-center w-8 h-8 mb-1 ml-1 rounded-md text-gray-600 hover:bg-gray-200 hover:text-gray-900 font-bold text-lg transition"
//             title="Открыть еще одну вкладку"
//           >
//             +
//           </button>
//         </div>

//         {/* Тело активной вкладки */}
//         {activeTab && (
//           <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
//             {/* Левая колонка: Выпадающие списки параметров */}
//             <div className="lg:col-span-5 space-y-4">
//               <h2 className="text-base font-semibold text-gray-800 border-b pb-2">
//                 1. Параметры занятия
//               </h2>

//               {/* Предмет */}
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   Предмет (дисциплина)
//                 </label>
//                 <SearchableSelect
//                   value={activeTab.discipline}
//                   onChange={(val) => updateActiveTab({ discipline: val })}
//                   placeholder="— Выберите предмет —"
//                   options={disciplines.map((d) => ({ value: d, label: d }))}
//                 />
//               </div>

//               {/* Преподаватель */}
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">
//                   Преподаватель
//                 </label>
//                 <SearchableSelect
//                   value={activeTab.teacherId}
//                   onChange={(val) => updateActiveTab({ teacherId: val })}
//                   placeholder="— Выберите преподавателя —"
//                   options={teachers.map((t) => ({ value: t.id, label: t.name }))}
//                 />
//               </div>


//               {/* Тип занятия и Подгруппа */}
//               <div className="grid grid-cols-2 gap-3">
//                 <div>
//                   <label className="block text-sm font-medium text-gray-700 mb-1">
//                     Тип занятия
//                   </label>
//                   <select
//                     value={activeTab.lessonType}
//                     onChange={(e) => updateActiveTab({ lessonType: e.target.value })}
//                     className="w-full bg-white text-gray-900 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-indigo-500 focus:border-indigo-500"
//                   >
//                     <option value="" className="text-gray-900 bg-white">
//                       — Выберите —
//                     </option>
//                     {LESSON_TYPES.map((lt) => (
//                       <option key={lt.value} value={lt.value} className="text-gray-900 bg-white">
//                         {lt.label}
//                       </option>
//                     ))}
//                   </select>
//                 </div>

//                 <div>
//                   <label className="block text-sm font-medium text-gray-700 mb-1">
//                     Подгруппа
//                   </label>
//                   <select
//                     value={activeTab.subgroup}
//                     onChange={(e) => updateActiveTab({ subgroup: e.target.value })}
//                     className="w-full bg-white text-gray-900 border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-indigo-500 focus:border-indigo-500"
//                   >
//                     {SUBGROUPS.map((sg) => (
//                       <option key={sg.value} value={sg.value} className="text-gray-900 bg-white">
//                         {sg.label}
//                       </option>
//                     ))}
//                   </select>
//                 </div>
//               </div>

//               {/* Корпус и Аудитория */}
//               <div className="grid grid-cols-2 gap-3">
//                 <div>
//                   <label className="block text-sm font-medium text-gray-700 mb-1">
//                     Корпус
//                   </label>
//                   <SearchableSelect
//                     value={activeTab.building}
//                     onChange={(val) =>
//                       updateActiveTab({
//                         building: val,
//                         auditorium: "",
//                         lessonNumber: null,
//                       })
//                     }
//                     placeholder="— Корпус —"
//                     options={buildings.map((b) => ({
//                       value: b,
//                       label: `Корпус ${b}`,
//                     }))}
//                   />
//                 </div>

//                 <div>
//                   <label className="block text-sm font-medium text-gray-700 mb-1">
//                     Аудитория
//                   </label>
//                   <SearchableSelect
//                     value={activeTab.auditorium}
//                     disabled={!activeTab.building}
//                     onChange={(val) =>
//                       updateActiveTab({
//                         auditorium: val,
//                         lessonNumber: null,
//                       })
//                     }
//                     placeholder="— Аудитория —"
//                     options={auditoriumsForBuilding.map((aud) => ({
//                       value: aud,
//                       label: aud,
//                     }))}
//                   />
//                 </div>
//               </div>
//             </div>

//             {/* Правая колонка: Календарь и выбор свободной пары */}
//             <div className="lg:col-span-7 space-y-4">
//               <h2 className="text-base font-semibold text-gray-800 border-b pb-2">
//                 2. Выбор даты и свободной пары
//               </h2>

//               {!activeTab.building || !activeTab.auditorium ? (
//                 <div className="p-8 bg-gray-50 border border-dashed border-gray-300 rounded-lg text-center text-sm text-gray-500">
//                   Сначала выберите <b>корпус</b> и <b>аудиторию</b> слева, чтобы увидеть календарь доступности пар.
//                 </div>
//               ) : (
//                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//                   {/* Блок календаря */}
//                   <div className="border border-gray-200 rounded-lg p-4">
//                     <div className="flex items-center justify-between mb-3">
//                       <button
//                         type="button"
//                         onClick={() =>
//                           setCurrentMonth(
//                             new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
//                           )
//                         }
//                         className="p-1 hover:bg-gray-100 rounded text-gray-600"
//                       >
//                         ◀
//                       </button>
//                       <span className="text-sm font-semibold text-gray-900 capitalize">
//                         {currentMonth.toLocaleString("ru-RU", {
//                           month: "long",
//                           year: "numeric",
//                         })}
//                       </span>
//                       <button
//                         type="button"
//                         onClick={() =>
//                           setCurrentMonth(
//                             new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
//                           )
//                         }
//                         className="p-1 hover:bg-gray-100 rounded text-gray-600"
//                       >
//                         ▶
//                       </button>
//                     </div>

//                     <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-400 mb-1">
//                       <div>Пн</div>
//                       <div>Вт</div>
//                       <div>Ср</div>
//                       <div>Чт</div>
//                       <div>Пт</div>
//                       <div>Сб</div>
//                       <div>Вс</div>
//                     </div>

//                     <div className="grid grid-cols-7 gap-1">
//                       {calendarDays.map((dateStr, i) => {
//                         if (!dateStr) return <div key={`empty-${i}`} className="h-8" />;
//                         const dayNum = Number(dateStr.slice(8, 10));
//                         const isSelected = activeTab.selectedDate === dateStr;
//                         const isSunday = getISOWeekday(dateStr) === 7;

//                         const now = new Date();
//                         const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
//                         const isPast = dateStr < todayStr;
//                         const isDisabled = isSunday || isPast;

//                         return (
//                           <button
//                             key={dateStr}
//                             type="button"
//                             disabled={isSunday}
//                             onClick={() =>
//                               updateActiveTab({
//                                 selectedDate: dateStr,
//                                 lessonNumber: null,
//                               })
//                             }
//                             className={`h-8 text-xs rounded-md font-medium transition ${
//                               isSelected
//                                 ? "bg-indigo-600 text-white shadow-sm"
//                                 : isSunday
//                                 ? "text-gray-300 cursor-not-allowed"
//                                 : "hover:bg-indigo-50 text-gray-900"
//                             }`}
//                           >
//                             {dayNum}
//                           </button>
//                         );
//                       })}
//                     </div>
//                   </div>

//                   {/* Список пар на выбранную дату */}
//                   <div className="border border-gray-200 rounded-lg p-4 flex flex-col justify-between">
//                     {!activeTab.selectedDate ? (
//                       <div className="text-sm text-gray-500 my-auto text-center">
//                         Нажмите на нужную дату в календаре, чтобы увидеть свободные пары для ауд.{" "}
//                         <b className="text-gray-900">
//                           {activeTab.building}-{activeTab.auditorium}
//                         </b>
//                       </div>
//                     ) : (
//                       <div className="space-y-2 mt-4">
//                         <h3 className="text-sm font-semibold text-gray-800">
//                           Доступность на {activeTab.selectedDate}
//                         </h3>

//                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
//                           {LESSON_SLOTS.map((slot) => {
//                             const busyReason = busyLessonsOnSelectedDate.get(slot.number);
//                             const isBusy = Boolean(busyReason);
//                             const isSelected = activeTab.lessonNumber === slot.number;

//                             return (
//                               <button
//                                 key={slot.number}
//                                 type="button"
//                                 disabled={isBusy}
//                                 onClick={() => updateActiveTab({ lessonNumber: slot.number })}
//                                 className={`flex flex-col items-start p-3 rounded-lg border text-left transition ${
//                                   isBusy
//                                     ? "bg-red-50 border-red-300 text-red-700 cursor-not-allowed opacity-85"
//                                     : isSelected
//                                     ? "bg-indigo-600 border-indigo-600 text-white shadow-sm"
//                                     : "bg-white border-gray-300 text-gray-900 hover:border-indigo-400 hover:bg-indigo-50/40"
//                                 }`}
//                               >
//                                 <div className="flex items-center justify-between w-full">
//                                   <span className="font-semibold text-sm">
//                                     {slot.number} пара ({slot.time})
//                                   </span>
//                                   {isBusy && (
//                                     <span className="text-xs font-medium bg-red-100 text-red-800 px-2 py-0.5 rounded">
//                                       Занято
//                                     </span>
//                                   )}
//                                 </div>

//                                 <span
//                                   className={`text-xs mt-1 truncate w-full ${
//                                     isBusy
//                                       ? "text-red-600"
//                                       : isSelected
//                                       ? "text-indigo-100"
//                                       : "text-gray-500"
//                                   }`}
//                                 >
//                                   {isBusy ? busyReason : "Свободно"}
//                                 </span>
//                               </button>
//                             );
//                           })}
//                         </div>
//                       </div>
//                     )}
//                   </div>
//                 </div>
//               )}

//               {/* Кнопка Добавить */}
//               <div className="pt-4 border-t flex items-center justify-between">
//                 <span className="text-xs text-gray-500">
//                   {!areAllTabsValid
//                     ? "Заполните все поля в каждой открытой вкладке"
//                     : `Готово к отправке вкладок: ${tabs.length}`}
//                 </span>
//                 <button
//                   type="button"
//                   disabled={!areAllTabsValid || submitting}
//                   onClick={handleSaveAllTabs}
//                   className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
//                 >
//                   {submitting
//                     ? "Сохранение..."
//                     : tabs.length > 1
//                     ? `Добавить все занятия (${tabs.length})`
//                     : "Добавить занятие"}
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }


