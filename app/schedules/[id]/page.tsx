import { apiFetchServer } from "../../lib/fetchServer";
import Link from "next/link";
import ExportCSVButton from "./ExportCSVButton";
import { Schedule, ScheduleItem, ScheduleItemWeektype, schedulePracticeTypeLables, ScheduleType, scheduleTypeLabels } from "../types";
import { EduGroup } from "@/app/edu-groups/types";
import { ScheduleCell } from "./ScheduleCell";
import DeletePracticeButton from "./DeletePracticeButton";
import DeleteOneTimeItemButton from "./DeleteOneTimeItemButton";
import ExportSessionButton from "./ExportSessionButton";
import AddLessonsButton from "./AddLessonsButton";

const weekdayLabels: Record<string, string> = {
  "Monday": "Понедельник",
  "Tuesday": "Вторник",
  "Wednesday": "Среда",
  "Thursday": "Четверг",
  "Friday": "Пятница",
  "Saturday": "Суббота",
};

const maxSubgroups = 2

export default async function SchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let schedule: Schedule | null = null;
  let group: EduGroup | null = null;

  try {
    const data = await apiFetchServer<Schedule>(`/v1/schedules/${id}`);
    schedule = data.response ?? null;
  } catch (error) {
    console.error("Error fetching schedule:", error);
  }

  if (schedule) {
    try {
      const data = await apiFetchServer<EduGroup>(`/v1/edu-groups/${schedule.edu_group_id}`);
      group = data.response ?? null;
    } catch (error) {
      console.error("Error fetching groups:", error);
    }
  }

  if (!schedule) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p className="text-red-500">Расписание не найдено</p>
        <Link href="/schedules" className="text-blue-600 hover:underline mt-4 inline-block">
          Вернуться к списку
        </Link>
      </div>
    );
  }

  const itemsPerWeekdayAndLessonNumber: Record<string, Record<number, ScheduleItem[]>> = {};
  // Отдельно собираем разовые занятия (с конкретной датой) — они не попадают в циклическую сетку
  const oneTimeItems: ScheduleItem[] = [];

  // ВРЕМЕННЫЙ ОТЛАДОЧНЫЙ ЛОГ — удалите после проверки
  if (schedule.items) {
    console.log('=== ОТЛАДКА: первые 3 занятия ===');
    schedule.items.slice(0, 3).forEach((item, idx) => {
      console.log(`[${idx}] date=${JSON.stringify(item.date)} | weekday=${JSON.stringify(item.weekday)} | discipline=${item.discipline}`);
    });
    console.log('=================================');
  }
  
  // Вспомогательная функция: проверяет, является ли дата "настоящей" (не нулевой Go-датой)
  const isValidDate = (date: any): boolean => {
    if (!date) return false;
    if (typeof date === 'string') {
      // Отсекаем нулевые даты Go: "0001-01-01...", "0000-...", пустые строки
      if (date.startsWith('0001-') || date.startsWith('0000-') || date.trim() === '') return false;
      // Проверяем, что строка парсится как валидная дата
      const parsed = new Date(date);
      return !isNaN(parsed.getTime()) && parsed.getFullYear() > 2000;
    }
    if (date instanceof Date) {
      return !isNaN(date.getTime()) && date.getFullYear() > 2000;
    }
    return false;
  };

  if (schedule.type === ScheduleType.cycled && schedule.items) {
    schedule.items.forEach((item: ScheduleItem) => {
      // Если у занятия есть ВАЛИДНАЯ конкретная дата — это разовое занятие
      if (isValidDate(item.date)) {
        oneTimeItems.push(item);
        return;
      }

      const weekday = item.weekday;
      if (!weekday) return; // Пропускаем занятия без дня недели

      if (!itemsPerWeekdayAndLessonNumber[weekday]) {
        itemsPerWeekdayAndLessonNumber[weekday] = {};
      }

      if (!itemsPerWeekdayAndLessonNumber[weekday][item.lesson_number]) {
        itemsPerWeekdayAndLessonNumber[weekday][item.lesson_number] = [];
      }

      itemsPerWeekdayAndLessonNumber[weekday][item.lesson_number].push(item);
    });
  }

  const columns = ["Номер пары", ...Object.keys(weekdayLabels)];

  const table = Array.from({ length: 7 }, (_, index) => {
      const row: Record<string, ScheduleItem[][]> = {};

      columns.slice(1).forEach((weekday) => {
        if (!row[weekday]) {
          // заполняем тремя пустыми массивами
          row[weekday] = Array.from({ length: 3 }, () => [] as ScheduleItem[]);
        }

        const lessonNumber = index

        const items = itemsPerWeekdayAndLessonNumber[weekday]?.[lessonNumber]
        if (row[weekday] && items) {
          items.forEach((item) => {
            // Безопасно приводим weektype к валидному индексу (0, 1 или 2)
            const weektypeIndex = item.weektype ?? 2;
            if (weektypeIndex >= 0 && weektypeIndex < 3 && row[weekday][weektypeIndex]) {
              row[weekday][weektypeIndex].push(item);
            } else {
              // Если weektype невалидный, кладём в слот "both" (индекс 0) как fallback
              console.warn(`Невалидный weektype ${weektypeIndex} для занятия ${item.discipline}, используем fallback`);
              row[weekday][0].push(item);
            }
          })
        }
      });
      return row;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        {/* Хлебные крошки */}
        <Link 
          href="/schedules" 
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors mb-4"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Назад к списку расписаний
        </Link>

        {/* Основная карточка */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-start justify-between gap-6">
            {/* Левая часть: Заголовок и информация */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Расписание</h1>
                  <p className="text-sm text-gray-500 font-mono mt-0.5">{id}</p>
                </div>
              </div>
            </div>

            {/* Правая часть: Кнопки действий */}
            <div className="flex flex-col gap-3">
              {/* Основные действия */}
              <div className="flex items-center gap-2">
                <ExportCSVButton scheduleId={id} />
                <Link
                  href={`/schedules/${id}/edit`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-all shadow-sm hover:shadow-md"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Редактировать расписание
                </Link>
              </div>

              {/* Добавление занятий */}
              <div className="flex items-center gap-2">
                <Link
                  href={`/schedules/${id}/add-practice`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-lg transition-all shadow-sm hover:shadow-md"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Создать практику
                </Link>
                <Link
                  href={`/schedules/${id}/add-item`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-lg transition-all shadow-sm hover:shadow-md"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Добавить регулярное занятие
                </Link>
                <div className="relative">
                  <AddLessonsButton scheduleId={schedule.id} />
                </div>
                <Link
                  href={`/schedules/${schedule.id}/add-exam`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-all shadow-sm hover:shadow-md"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Создать экзамен / зачёт
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* ОСНОВНОЙ БЕЛЫЙ БЛОК: информация о расписании + практики + разовые */}
      {/* ================================================================ */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-gray-500">ID</dt>
            <dd className="mt-1 text-sm text-gray-900">{schedule.id}</dd>
          </div>
          {schedule.type && (
            <div>
              <dt className="text-sm font-medium text-gray-500">Тип</dt>
              <dd className="mt-1 text-sm text-gray-900">{scheduleTypeLabels[schedule.type]}</dd>
            </div>
          )}
          {schedule.start_date && (
            <div>
              <dt className="text-sm font-medium text-gray-500">Начало</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(schedule.start_date).toLocaleDateString("ru-RU")}
              </dd>
            </div>
          )}
          {schedule.end_date && (
            <div>
              <dt className="text-sm font-medium text-gray-500">Окончание</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(schedule.end_date).toLocaleDateString("ru-RU")}
              </dd>
            </div>
          )}
          {group && (
            <div>
              <dt className="text-sm font-medium text-gray-500">Номер группы / ID</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {group.number} / {group.id}
              </dd>
            </div>
          )}
        </dl>

        {/* Блок практик */}
        {schedule.practices && schedule.practices.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Практики
            </h3>

            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
                      Вид практики
                    </th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
                      Начало
                    </th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
                      Окончание
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {schedule.practices.map((practice, idx) => (
                    <tr key={idx} className="bg-white group">
                      <td className="px-4 py-2 text-sm text-gray-900 relative">
                        {schedulePracticeTypeLables[practice.practice_type]}
                      </td>

                      <td className="px-4 py-2 text-sm text-gray-900 relative">
                        {new Date(practice.start_date + "T00:00:00").toLocaleDateString("ru-RU")}
                      </td>

                      <td className="px-4 py-2 text-sm text-gray-900 relative">
                        {new Date(practice.end_date + "T00:00:00").toLocaleDateString("ru-RU")}

                        <DeletePracticeButton
                          scheduleId={schedule.id}
                          practice={practice}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {schedule.practices.length > 3 && (
              <div className="mt-2 text-sm text-gray-500">
                Показаны первые 3 практики из {schedule.practices.length}
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* ОБЫЧНЫЕ РАЗОВЫЕ ЗАНЯТИЯ — сворачиваемый блок                */}
        {/* ============================================================ */}
        {(() => {
          // Фильтруем только обычные занятия (не экзамены)
          const regularOneTimeItems = oneTimeItems.filter(item => {
            const lessonType = (item as any).lesson_type ?? 0;
            return lessonType !== 3; // 3 = exam
          });

          if (regularOneTimeItems.length === 0) return null;

          const groupedByDate = regularOneTimeItems.reduce((acc, item) => {
            let dateKey = 'unknown';
            const dateVal = (item as any).date;
            if (dateVal) {
              if (typeof dateVal === 'string') {
                dateKey = dateVal.slice(0, 10);
              } else if (dateVal instanceof Date) {
                const y = dateVal.getFullYear();
                const m = String(dateVal.getMonth() + 1).padStart(2, '0');
                const d = String(dateVal.getDate()).padStart(2, '0');
                dateKey = `${y}-${m}-${d}`;
              }
            }
            if (dateKey === 'unknown' && (item as any).weekday) {
              dateKey = `weekday:${(item as any).weekday}`;
            }
            if (!acc[dateKey]) acc[dateKey] = [];
            acc[dateKey].push(item);
            return acc;
          }, {} as Record<string, ScheduleItem[]>);

          const sortedDates = Object.keys(groupedByDate).sort();

          const typeColors: Record<number, { bg: string; border: string; text: string; icon: string; label: string }> = {
            0: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', icon: '🎓', label: 'Лекция' },
            1: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', icon: '✏️', label: 'Практика' },
            2: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', icon: '📖', label: 'Семинар' },
            6: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', icon: '🔬', label: 'Лабораторная' },
          };

          const getTypeStyle = (type: number) => typeColors[type] ?? typeColors[0];

          const lessonTimes: Record<number, string> = {
            1: '09:00 – 10:30', 2: '10:40 – 12:10', 3: '12:50 – 14:20',
            4: '14:30 – 16:00', 5: '16:10 – 17:40', 6: '17:50 – 19:20', 7: '19:30 – 21:00',
          };

          const formatDate = (dateStr: string) => {
            if (!dateStr || dateStr === 'unknown') return 'Дата не указана';
            if (dateStr.startsWith('weekday:')) {
              const wd = dateStr.replace('weekday:', '');
              return weekdayLabels[wd] ?? wd;
            }
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return dateStr;
            return date.toLocaleDateString('ru-RU', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            });
          };

          return (
            <details className="mt-8 pt-6 border-t border-gray-100 group">
              <summary className="flex items-center gap-3 mb-6 cursor-pointer list-none hover:bg-gray-50 p-3 rounded-lg transition-colors">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900">Сессия: экзамены и зачёты</h3>
                  <p className="text-sm text-gray-500">Экзамены, зачёты и зачёты с оценкой</p>
                </div>
                <span className="px-3 py-1 bg-indigo-100 text-indigo-700 text-sm font-semibold rounded-full">
                  {regularOneTimeItems.length}
                </span>
                <svg className="w-5 h-5 text-gray-400 transition-transform duration-200 group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </summary>

              <div className="space-y-3 mt-6">
                {sortedDates.map((dateKey) => {
                  const itemsOnDate = groupedByDate[dateKey];
                  const todayISO = new Date().toISOString().slice(0, 10);
                  const isToday = dateKey === todayISO;
                  const isPast = !dateKey.startsWith('weekday:') && dateKey < todayISO;

                  return (
                    <details key={dateKey} className="group/date border border-gray-200 rounded-xl overflow-hidden bg-white transition-all duration-200 hover:border-indigo-200">
                      <summary className="flex items-center gap-4 p-4 cursor-pointer list-none hover:bg-gray-50 transition-colors">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 shadow-sm shrink-0 ${
                          isToday ? 'bg-indigo-600 border-indigo-600 text-white'
                          : isPast ? 'bg-gray-100 border-gray-300 text-gray-500'
                          : 'bg-white border-indigo-300 text-indigo-600'
                        }`}>
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className={`text-base font-semibold capitalize truncate ${
                            isToday ? 'text-indigo-600' : isPast ? 'text-gray-500' : 'text-gray-900'
                          }`}>
                            {formatDate(dateKey)}
                          </h4>
                          <p className="text-xs text-gray-500">
                            {itemsOnDate.length} {itemsOnDate.length === 1 ? 'занятие' : itemsOnDate.length < 5 ? 'занятия' : 'занятий'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isToday && (
                            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full animate-pulse">СЕГОДНЯ</span>
                          )}
                          {isPast && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs font-medium rounded-full">ПРОШЛО</span>
                          )}
                          <svg className="w-5 h-5 text-gray-400 transition-transform duration-200 group-open/date:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </summary>

                      <div className="px-4 pb-4 pt-2 border-t border-gray-100">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {itemsOnDate.map((item, idx) => {
                            const typeStyle = getTypeStyle((item as any).lesson_type ?? 0);
                            const timeSlot = lessonTimes[item.lesson_number] ?? 'Время не указано';

                            return (
                              <div
                                key={idx}
                                className={`group/card relative p-4 rounded-xl border-2 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${typeStyle.bg} ${typeStyle.border}`}
                              >
                                {/* Кнопка удаления */}
                                <DeleteOneTimeItemButton
                                  scheduleId={schedule.id}
                                  item={item}
                                />

                                <div className="flex items-center justify-between mb-3">
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${typeStyle.text} bg-white/60`}>
                                    <span className="text-base">{typeStyle.icon}</span>
                                    {typeStyle.label}
                                  </span>
                                  <span className={`text-xs font-semibold ${typeStyle.text}`}>
                                    #{item.lesson_number} пара
                                  </span>
                                </div>

                                <h5 className="text-sm font-bold text-gray-900 mb-2 line-clamp-2 leading-tight">
                                  {item.discipline ?? 'Без названия'}
                                </h5>

                                <div className="space-y-1.5 text-xs">
                                  <div className="flex items-center gap-2 text-gray-600">
                                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="font-medium">{timeSlot}</span>
                                  </div>
                                  {item.teacher_name && (
                                    <div className="flex items-center gap-2 text-gray-600">
                                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                      </svg>
                                      <span className="truncate">{item.teacher_name}</span>
                                    </div>
                                  )}
                                  {(item.cabinet_building || item.cabinet_auditorium) && (
                                    <div className="flex items-center gap-2 text-gray-600">
                                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                      </svg>
                                      <span>ауд. {item.cabinet_building ?? '?'}-{item.cabinet_auditorium ?? '?'}</span>
                                    </div>
                                  )}
                                  {item.subgroup !== undefined && item.subgroup !== 0 && (
                                    <div className="flex items-center gap-2 text-gray-600">
                                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                      </svg>
                                      <span>{item.subgroup} подгруппа</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            </details>
          );
        })()}

        {/* ============================================================ */}
        {/* ЭКЗАМЕНЫ И ЗАЧЁТЫ — сворачиваемый блок                      */}
        {/* ============================================================ */}
        {(() => {
          // Фильтруем только экзамены и зачёты
          // Сессия: экзамен (3), зачёт (4), зачёт с оценкой (5)
          const sessionTypes = [3, 4, 5];
          const examOneTimeItems = oneTimeItems.filter(item => {
            const lessonType = (item as any).lesson_type ?? 0;
            return sessionTypes.includes(lessonType);
          });

          if (examOneTimeItems.length === 0) return null;

          const groupedByDate = examOneTimeItems.reduce((acc, item) => {
            let dateKey = 'unknown';
            const dateVal = (item as any).date;
            if (dateVal) {
              if (typeof dateVal === 'string') {
                dateKey = dateVal.slice(0, 10);
              } else if (dateVal instanceof Date) {
                const y = dateVal.getFullYear();
                const m = String(dateVal.getMonth() + 1).padStart(2, '0');
                const d = String(dateVal.getDate()).padStart(2, '0');
                dateKey = `${y}-${m}-${d}`;
              }
            }
            if (dateKey === 'unknown' && (item as any).weekday) {
              dateKey = `weekday:${(item as any).weekday}`;
            }
            if (!acc[dateKey]) acc[dateKey] = [];
            acc[dateKey].push(item);
            return acc;
          }, {} as Record<string, ScheduleItem[]>);

          const sortedDates = Object.keys(groupedByDate).sort();

          const typeColors: Record<number, { bg: string; border: string; text: string; icon: string; label: string }> = {
            3: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', icon: '📝', label: 'Экзамен' },
            4: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', icon: '✅', label: 'Зачёт' },
            5: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', icon: '⭐', label: 'Зачёт с оценкой' },
          };

          const getTypeStyle = (type: number) => typeColors[type] ?? typeColors[3];

          // Для экзаменов/зачётов используются часовые слоты (1 пара = 1 час)
          const lessonTimes: Record<number, string> = {
            1: '09:00 – 10:00', 2: '10:00 – 11:00', 3: '11:00 – 12:00',
            4: '12:00 – 13:00', 5: '13:00 – 14:00', 6: '14:00 – 15:00',
            7: '15:00 – 16:00', 8: '16:00 – 17:00', 9: '17:00 – 18:00',
            10: '18:00 – 19:00', 11: '19:00 – 20:00', 12: '20:00 – 21:00',
          };

          const formatDate = (dateStr: string) => {
            if (!dateStr || dateStr === 'unknown') return 'Дата не указана';
            if (dateStr.startsWith('weekday:')) {
              const wd = dateStr.replace('weekday:', '');
              return weekdayLabels[wd] ?? wd;
            }
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return dateStr;
            return date.toLocaleDateString('ru-RU', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            });
          };

          return (
            <details className="mt-8 pt-6 border-t border-gray-100 group">
              <summary className="flex items-center gap-3 mb-6 cursor-pointer list-none hover:bg-gray-50 p-3 rounded-lg transition-colors">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-orange-600 text-white shadow-lg">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900">Экзамены и зачёты</h3>
                  <p className="text-sm text-gray-500">Занятия сессии с привязкой к конкретной дате</p>
                </div>
                <div className="flex items-center gap-2">
                  {examOneTimeItems.length > 0 && (
                    <ExportSessionButton scheduleId={schedule.id} />
                  )}
                  <span className="px-3 py-1 bg-red-100 text-red-700 text-sm font-semibold rounded-full">
                    {examOneTimeItems.length}
                  </span>
                </div>
                <svg className="w-5 h-5 text-gray-400 transition-transform duration-200 group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </summary>

              <div className="space-y-3 mt-6">
                {sortedDates.map((dateKey) => {
                  const itemsOnDate = groupedByDate[dateKey];
                  const todayISO = new Date().toISOString().slice(0, 10);
                  const isToday = dateKey === todayISO;
                  const isPast = !dateKey.startsWith('weekday:') && dateKey < todayISO;

                  return (
                    <details key={dateKey} className="group/date border border-gray-200 rounded-xl overflow-hidden bg-white transition-all duration-200 hover:border-red-200">
                      <summary className="flex items-center gap-4 p-4 cursor-pointer list-none hover:bg-gray-50 transition-colors">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 shadow-sm shrink-0 ${
                          isToday ? 'bg-red-600 border-red-600 text-white'
                          : isPast ? 'bg-gray-100 border-gray-300 text-gray-500'
                          : 'bg-white border-red-300 text-red-600'
                        }`}>
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className={`text-base font-semibold capitalize truncate ${
                            isToday ? 'text-red-600' : isPast ? 'text-gray-500' : 'text-gray-900'
                          }`}>
                            {formatDate(dateKey)}
                          </h4>
                          <p className="text-xs text-gray-500">
                            {itemsOnDate.length} {itemsOnDate.length === 1 ? 'экзамен' : itemsOnDate.length < 5 ? 'экзамена' : 'экзаменов'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isToday && (
                            <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-bold rounded-full animate-pulse">СЕГОДНЯ</span>
                          )}
                          {isPast && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs font-medium rounded-full">ПРОШЛО</span>
                          )}
                          <svg className="w-5 h-5 text-gray-400 transition-transform duration-200 group-open/date:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </summary>

                      <div className="px-4 pb-4 pt-2 border-t border-gray-100">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {itemsOnDate.map((item, idx) => {
                            const typeStyle = getTypeStyle((item as any).lesson_type ?? 0);
                            const timeSlot = lessonTimes[item.lesson_number] ?? 'Время не указано';

                            return (
                              <div
                                key={idx}
                                className={`group/card relative p-4 rounded-xl border-2 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${typeStyle.bg} ${typeStyle.border}`}
                              >
                                {/* Кнопка удаления */}
                                <DeleteOneTimeItemButton
                                  scheduleId={schedule.id}
                                  item={item}
                                />

                                <div className="flex items-center justify-between mb-3">
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${typeStyle.text} bg-white/60`}>
                                    <span className="text-base">{typeStyle.icon}</span>
                                    {typeStyle.label}
                                  </span>
                                  <span className={`text-xs font-semibold ${typeStyle.text}`}>
                                    #{item.lesson_number} пара
                                  </span>
                                </div>

                                <h5 className="text-sm font-bold text-gray-900 mb-2 line-clamp-2 leading-tight">
                                  {item.discipline ?? 'Без названия'}
                                </h5>

                                <div className="space-y-1.5 text-xs">
                                  <div className="flex items-center gap-2 text-gray-600">
                                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="font-medium">{timeSlot}</span>
                                  </div>
                                  {item.teacher_name && (
                                    <div className="flex items-center gap-2 text-gray-600">
                                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                      </svg>
                                      <span className="truncate">{item.teacher_name}</span>
                                    </div>
                                  )}
                                  {(item.cabinet_building || item.cabinet_auditorium) && (
                                    <div className="flex items-center gap-2 text-gray-600">
                                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                      </svg>
                                      <span>ауд. {item.cabinet_building ?? '?'}-{item.cabinet_auditorium ?? '?'}</span>
                                    </div>
                                  )}
                                  {item.subgroup !== undefined && item.subgroup !== 0 && (
                                    <div className="flex items-center gap-2 text-gray-600">
                                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                      </svg>
                                      <span>{item.subgroup} подгруппа</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            </details>
          );
        })()}
      </div>
      {/* ================================================================ */}
      {/* КОНЕЦ ОСНОВНОГО БЕЛОГО БЛОКА */}
      {/* ================================================================ */}

      <h2 className="text-xl font-semibold mb-4 text-gray-500">Список занятий</h2>

      {schedule.type === ScheduleType.calendar ? (
        <p className="text-gray-500">Календарные расписания временно не поддерживаются</p>
      ) : !schedule.items || schedule.items?.length === 0 ? (
        <p className="text-gray-500">Занятия не добавлены</p>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-max w-full border-collapse">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border border-gray-300">
                    {weekdayLabels[col] ?? col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((row, rowIndex) => {
                const lessonNumber = rowIndex + 1;
                const itemsExistInRow = Object.values(row).some(
                  col => Object.values(col).some(
                    weektypeItems => Array.isArray(weektypeItems) && weektypeItems.length > 0
                  )
                );

                return (
                  <tr key={lessonNumber} className={itemsExistInRow ? "align-top" : "h-15"}>
                    {/* первая колонка: номер пары */}
                    <td className="px-0 py-0 text-center align-middle text-gray-500 border border-gray-300">
                      {lessonNumber}
                    </td>
                    
                    {columns.slice(1).map((col) => {
                        const items = row[col];

                        let printAddWeek = false

                        if (!items) {
                           if (typeof row[col] === 'string') {
                            return (
                              <td
                                key={col}
                                className="px-0 py-0 text-center align-middle text-gray-500 border border-gray-300"
                              >
                              </td>
                            );
                          }
                        }

                        return (
                          <td
                            key={col}
                            className="p-0 border border-gray-300 text-gray-500 align-top"
                          >
                            {items.map((itemList, i) => {
                            
                              let fullSize = false
                              let fullCell = false

                              let subgroups = maxSubgroups

                              if (i == ScheduleItemWeektype.both) {
                                if (itemList.length === 1) {
                                  fullSize = itemList[0].subgroup === 0
                                }

                                fullCell = true

                                printAddWeek = false
                              } else if (itemList.length == 1) {
                                fullSize = itemList[0].subgroup === 0
                                printAddWeek = itemList[0].weektype !== ScheduleItemWeektype.both
                                subgroups = new Set(itemList.filter(d => d.subgroup !== 0).map(d => d.subgroup)).size + 1
                              } else if (itemList.length == 0) {
                                // Безопасная проверка: items[i+1] может не существовать (когда i = 2)
                                if (i !== 1 && items[i + 1]) {
                                  printAddWeek = items[i + 1].length > 0 && (i + 1) !== ScheduleItemWeektype.both;
                                }
                              } else {
                                const sg = new Set(itemList.filter(d => d.subgroup !== 0).map(d => d.subgroup)).size
                                printAddWeek = sg > 0 && i+1 != ScheduleItemWeektype.both
                              }

                              if (itemList.length == 0) {
                                if (printAddWeek) {
                                  return (
                                    <div
                                      key={`0-${i}`}
                                      className="w-full border text-xs grid place-items-center px-1 py-0.5 truncate h-10"
                                    >
                                      <p className="truncate text-[30px]">-</p>
                                    </div>
                                  );
                                }
                                
                                return;
                              }

                              if (fullSize) {
                                // один блок на всю строку
                                const item = itemList[0];

                                return (
                                  <ScheduleCell
                                    key={`full-${i}`}
                                    scheduleId={schedule.id}
                                    item={item}
                                    fullSize={true}
                                    fullCell={fullCell}
                                  />
                                );
                              }

                              // обычный режим: делим строку на подгруппы
                              return (
                                <div
                                  key={i}
                                  className="flex h-full w-full text-xs sm:text-sm"
                                >
                                  {Array.from({ length: subgroups }, (_, subgroup) => {
                                    const item = itemList.find(i => i.subgroup === subgroup+1);

                                    return (
                                      <ScheduleCell
                                        key={`${subgroup}-${i}`}
                                        scheduleId={schedule.id}
                                        item={item ?? null}
                                        fullSize={fullSize}
                                        fullCell={fullCell}
                                      />
                                    );
                                  })}
                                </div>
                              );  
                            })}
                          </td>
                        );
                      }
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


















// import { apiFetchServer } from "../../lib/fetchServer";
// import Link from "next/link";
// import ExportCSVButton from "./ExportCSVButton";

// const weekdayLabels: Record<string, string> = {
//   "Monday": "Понедельник",
//   "Tuesday": "Вторник",
//   "Wednesday": "Среда",
//   "Thursday": "Четверг",
//   "Friday": "Пятница",
//   "Saturday": "Суббота",
// };

// const maxSubgroups = 2

// export default async function SchedulePage({ params }: { params: Promise<{ id: string }> }) {
//   const { id } = await params;
//   let schedule: Schedule | null = null;
//   let group: EduGroup | null = null;

//   try {
//     const data = await apiFetchServer<Schedule>(`/v1/schedules/${id}`);
//     schedule = data.response ?? null;
//   } catch (error) {
//     console.error("Error fetching schedule:", error);
//   }

//   if (schedule) {
//     try {
//       const data = await apiFetchServer<EduGroup>(`/v1/edu-groups/${schedule.edu_group_id}`);
//       group = data.response ?? null;
//     } catch (error) {
//       console.error("Error fetching groups:", error);
//     }
//   }
  

//   if (!schedule) {
//     return (
//       <div className="container mx-auto px-4 py-8">
//         <p className="text-red-500">Расписание не найдено</p>
//         <Link href="/schedules" className="text-blue-600 hover:underline mt-4 inline-block">
//           Вернуться к списку
//         </Link>
//       </div>
//     );
//   }

//   const itemsPerWeekdayAndLessonNumber: Record<string, Record<number, ScheduleItem[]>> = {};
//   // Отдельно собираем разовые занятия (с конкретной датой) — они не попадают в циклическую сетку
//   const oneTimeItems: ScheduleItem[] = [];
  
//   if (schedule.type === ScheduleType.cycled && schedule.items) {
//     schedule.items.forEach((item: ScheduleItem) => {
//       // Если у занятия есть конкретная дата — это разовое занятие, пропускаем его в циклической сетке
//       if (item.date) {
//         oneTimeItems.push(item);
//         return;
//       }

//       const weekday = item.weekday;
//       if (!weekday) return; // Пропускаем занятия без дня недели

//       if (!itemsPerWeekdayAndLessonNumber[weekday]) {
//         itemsPerWeekdayAndLessonNumber[weekday] = {};
//       }

//       if (!itemsPerWeekdayAndLessonNumber[weekday][item.lesson_number]) {
//         itemsPerWeekdayAndLessonNumber[weekday][item.lesson_number] = [];
//       }

//       itemsPerWeekdayAndLessonNumber[weekday][item.lesson_number].push(item);
//     });
//   }

//   console.log(schedule.practices)

//   const columns = ["Номер пары", ...Object.keys(weekdayLabels)];

//   const table = Array.from({ length: 7 }, (_, index) => {
//       const row: Record<string, ScheduleItem[][]> = {};

//       columns.slice(1).forEach((weekday) => {
//         if (!row[weekday]) {
//           // заполняем тремя пустыми массивами
//           row[weekday] = Array.from({ length: 3 }, () => [] as ScheduleItem[]);
//         }

//         const lessonNumber = index

//         const items = itemsPerWeekdayAndLessonNumber[weekday]?.[lessonNumber]
//         if (row[weekday] && items) {
//           items.forEach((item) => {
//             // Безопасно приводим weektype к валидному индексу (0, 1 или 2)
//             const weektypeIndex = item.weektype ?? 2;
//             if (weektypeIndex >= 0 && weektypeIndex < 3 && row[weekday][weektypeIndex]) {
//               row[weekday][weektypeIndex].push(item);
//             } else {
//               // Если weektype невалидный, кладём в слот "both" (индекс 0) как fallback
//               console.warn(`Невалидный weektype ${weektypeIndex} для занятия ${item.discipline}, используем fallback`);
//               row[weekday][0].push(item);
//             }
//           })
//         }
//       });
//       return row;
//   });

//   return (
//     <div className="container mx-auto px-4 py-8">
//       <div className="mb-6">
//         <Link href="/schedules" className="text-blue-600 hover:underline mb-4 inline-block">
//           ← Назад к списку расписаний
//         </Link>
//         <div className="flex justify-between items-center">
//           <h1 className="text-3xl font-bold text-gray-500">Расписание {id}</h1>
//           <div className="flex gap-2">
//             <ExportCSVButton scheduleId={id} />
//             <Link
//               href={`/schedules/${id}/edit`}
//               className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition inline-block"
//             >
//               Редактировать
//             </Link>
//             <Link
//               href={`/schedules/${id}/add-practice`}
//               className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition"
//             >
//               Добавить практику
//             </Link>
//             <Link
//               href={`/schedules/${id}/add-item`}
//               className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition"
//             >
//               Добавить занятие
//             </Link>
//             <Link
//               href={`/schedules/${schedule.id}/add-extra`}
//               className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition font-medium"
//             >
//               Добавить доп. занятия
//             </Link>
//           </div>
//         </div>
//       </div>

//       <div className="bg-white rounded-lg shadow p-6 mb-6">
//         <dl className="grid grid-cols-2 gap-4">
//           <div>
//             <dt className="text-sm font-medium text-gray-500">ID</dt>
//             <dd className="mt-1 text-sm text-gray-900">{schedule.id}</dd>
//           </div>
//           {schedule.type && (
//             <div>
//               <dt className="text-sm font-medium text-gray-500">Тип</dt>
//               <dd className="mt-1 text-sm text-gray-900">{scheduleTypeLabels[schedule.type]}</dd>
//             </div>
//           )}
//           {schedule.start_date && (
//             <div>
//               <dt className="text-sm font-medium text-gray-500">Начало</dt>
//               <dd className="mt-1 text-sm text-gray-900">
//                 {new Date(schedule.start_date).toLocaleDateString("ru-RU")}
//               </dd>
//             </div>
//           )}
//           {schedule.end_date && (
//             <div>
//               <dt className="text-sm font-medium text-gray-500">Окончание</dt>
//               <dd className="mt-1 text-sm text-gray-900">
//                 {new Date(schedule.end_date).toLocaleDateString("ru-RU")}
//               </dd>
//             </div>
//           )}
//           {group && (
//             <div>
//               <dt className="text-sm font-medium text-gray-500">Номер группы / ID</dt>
//               <dd className="mt-1 text-sm text-gray-900">
//                 {group.number} / {group.id}
//               </dd>
//             </div>
//           )}
//         </dl>
//         {schedule.practices && schedule.practices.length > 0 && (
//           <div className="mt-6">
//             <h3 className="text-lg font-semibold text-gray-900 mb-3">
//               Практики
//             </h3>

//             <div className="overflow-x-auto">
//               <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden">
//                 <thead className="bg-gray-50">
//                   <tr>
//                     <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
//                       Вид практики
//                     </th>
//                     <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
//                       Начало
//                     </th>
//                     <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
//                       Окончание
//                     </th>
//                   </tr>
//                 </thead>

//                 <tbody className="divide-y divide-gray-200">
//                   {schedule.practices.map((practice, idx) => (
//                     <tr key={idx} className="bg-white group">
//                       <td className="px-4 py-2 text-sm text-gray-900 relative">
//                         {schedulePracticeTypeLables[practice.practice_type]}
//                       </td>

//                       <td className="px-4 py-2 text-sm text-gray-900 relative">
//                         {new Date(practice.start_date + "T00:00:00").toLocaleDateString("ru-RU")}
//                       </td>

//                       <td className="px-4 py-2 text-sm text-gray-900 relative">
//                         {new Date(practice.end_date + "T00:00:00").toLocaleDateString("ru-RU")}

//                         <DeletePracticeButton
//                           scheduleId={schedule.id}
//                           practice={practice}
//                         />
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>

//             {schedule.practices.length > 3 && (
//               <div className="mt-2 text-sm text-gray-500">
//                 Показаны первые 3 практики из {schedule.practices.length}
//               </div>
//             )}
//           </div>
//         )}

//         {/* ============================================================ */}
//         {/* РАЗОВЫЕ (ДОПОЛНИТЕЛЬНЫЕ) ЗАНЯТИЯ — красивый блок с карточками */}
//         {/* ============================================================ */}
//         {oneTimeItems.length > 0 && (() => {
//           // Группируем занятия по датам для красивого отображения
//           // Группируем занятия по датам для красивого отображения
//           // Группируем занятия по датам для красивого отображения
//           const groupedByDate = oneTimeItems.reduce((acc, item) => {
//             let dateKey = 'unknown';
//             if (item.date) {
//               // Приводим к any, чтобы обойти строгую типизацию из types.ts 
//               // (TypeScript считает тип never, так как не ожидает там string)
//               const dateVal = item.date as any;
              
//               if (typeof dateVal === 'string') {
//                 dateKey = dateVal.slice(0, 10);
//               } else if (dateVal instanceof Date) {
//                 const year = dateVal.getFullYear();
//                 const month = String(dateVal.getMonth() + 1).padStart(2, '0');
//                 const day = String(dateVal.getDate()).padStart(2, '0');
//                 dateKey = `${year}-${month}-${day}`;
//               } else {
//                 // Фолбэк для любых других форматов (например, timestamp или объект)
//                 dateKey = new Date(dateVal).toISOString().slice(0, 10);
//               }
//             }
//             if (!acc[dateKey]) acc[dateKey] = [];
//             acc[dateKey].push(item);
//             return acc;
//           }, {} as Record<string, ScheduleItem[]>);

//           // Сортируем даты по возрастанию
//           const sortedDates = Object.keys(groupedByDate).sort();

//           // Цветовое кодирование по типу занятия
//           const typeColors: Record<number, { bg: string; border: string; text: string; icon: string; label: string }> = {
//             0: { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700', icon: '📚', label: 'Занятие' },
//             1: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', icon: '🎓', label: 'Лекция' },
//             2: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', icon: '✏️', label: 'Практика' },
//             3: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700', icon: '🔬', label: 'Лабораторная' },
//             4: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', icon: '💬', label: 'Консультация' },
//             5: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', icon: '📝', label: 'Экзамен/Зачёт' },
//           };

//           const getTypeStyle = (type: number) => typeColors[type] ?? typeColors[0];

//           // Форматирование даты
//           const formatDate = (dateStr: string) => {
//             if (!dateStr || dateStr === 'unknown') return 'Дата не указана';
//             const date = new Date(dateStr);
//             return date.toLocaleDateString('ru-RU', {
//               weekday: 'long',
//               year: 'numeric',
//               month: 'long',
//               day: 'numeric'
//             });
//           };

//           // Форматирование времени пары
//           const lessonTimes: Record<number, string> = {
//             0: '09:00 – 10:30',
//             1: '10:40 – 12:10',
//             2: '12:50 – 14:20',
//             3: '14:30 – 16:00',
//             4: '16:10 – 17:40',
//             5: '17:50 – 19:20',
//             6: '19:30 – 21:00',
//           };

//           return (
//             <div className="mt-8">
//               {/* Заголовок секции */}
//               <div className="flex items-center gap-3 mb-6">
//                 <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
//                   <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
//                   </svg>
//                 </div>
//                 <div>
//                   <h3 className="text-lg font-bold text-gray-900">
//                     Разовые занятия
//                   </h3>
//                   <p className="text-sm text-gray-500">
//                     Дополнительные занятия с привязкой к конкретной дате
//                   </p>
//                 </div>
//                 <span className="ml-auto px-3 py-1 bg-indigo-100 text-indigo-700 text-sm font-semibold rounded-full">
//                   {oneTimeItems.length}
//                 </span>
//               </div>

//               {/* Список дат с занятиями */}
//               <div className="space-y-6">
//                 {sortedDates.map((dateKey) => {
//                   const itemsOnDate = groupedByDate[dateKey];
//                   const isToday = dateKey === new Date().toISOString().slice(0, 10);
//                   const isPast = dateKey < new Date().toISOString().slice(0, 10);

//                   return (
//                     <div key={dateKey} className="relative">
//                       {/* Вертикальная линия таймлайна */}
//                       <div className="absolute left-5 top-12 bottom-0 w-0.5 bg-gradient-to-b from-indigo-200 to-transparent"></div>

//                       {/* Заголовок даты */}
//                       <div className="flex items-center gap-4 mb-4">
//                         <div className={`relative z-10 flex items-center justify-center w-10 h-10 rounded-full border-2 shadow-md ${
//                           isToday
//                             ? 'bg-indigo-600 border-indigo-600 text-white'
//                             : isPast
//                             ? 'bg-gray-100 border-gray-300 text-gray-500'
//                             : 'bg-white border-indigo-300 text-indigo-600'
//                         }`}>
//                           <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
//                           </svg>
//                         </div>
//                         <div>
//                           <h4 className={`text-base font-semibold capitalize ${
//                             isToday ? 'text-indigo-600' : isPast ? 'text-gray-500' : 'text-gray-900'
//                           }`}>
//                             {formatDate(dateKey)}
//                           </h4>
//                           <p className="text-xs text-gray-500">
//                             {itemsOnDate.length} {itemsOnDate.length === 1 ? 'занятие' : itemsOnDate.length < 5 ? 'занятия' : 'занятий'}
//                           </p>
//                         </div>
//                         {isToday && (
//                           <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full animate-pulse">
//                             СЕГОДНЯ
//                           </span>
//                         )}
//                         {isPast && (
//                           <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs font-medium rounded-full">
//                             ПРОШЛО
//                           </span>
//                         )}
//                       </div>

//                       {/* Сетка карточек занятий на эту дату */}
//                       <div className="ml-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
//                         {itemsOnDate.map((item, idx) => {
//                           const typeStyle = getTypeStyle(item.lesson_type ?? 0);
//                           const timeSlot = lessonTimes[item.lesson_number] ?? 'Время не указано';

//                           return (
//                             <div
//                               key={idx}
//                               className={`group relative p-4 rounded-xl border-2 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${typeStyle.bg} ${typeStyle.border}`}
//                             >
//                               {/* Бейдж типа занятия */}
//                               <div className="flex items-center justify-between mb-3">
//                                 <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${typeStyle.text} bg-white/60`}>
//                                   <span className="text-base">{typeStyle.icon}</span>
//                                   {typeStyle.label}
//                                 </span>
//                                 <span className={`text-xs font-semibold ${typeStyle.text}`}>
//                                   #{item.lesson_number + 1} пара
//                                 </span>
//                               </div>

//                               {/* Название дисциплины */}
//                               <h5 className="text-sm font-bold text-gray-900 mb-2 line-clamp-2 leading-tight">
//                                 {item.discipline ?? 'Без названия'}
//                               </h5>

//                               {/* Информация о занятии */}
//                               <div className="space-y-1.5 text-xs">
//                                 <div className="flex items-center gap-2 text-gray-600">
//                                   <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
//                                   </svg>
//                                   <span className="font-medium">{timeSlot}</span>
//                                 </div>

//                                 {item.teacher_name && (
//                                   <div className="flex items-center gap-2 text-gray-600">
//                                     <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
//                                     </svg>
//                                     <span className="truncate">{item.teacher_name}</span>
//                                   </div>
//                                 )}

//                                 {(item.cabinet_building || item.cabinet_auditorium) && (
//                                   <div className="flex items-center gap-2 text-gray-600">
//                                     <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
//                                     </svg>
//                                     <span>
//                                       ауд. {item.cabinet_building ?? '?'}-{item.cabinet_auditorium ?? '?'}
//                                     </span>
//                                   </div>
//                                 )}

//                                 {item.subgroup !== undefined && item.subgroup !== 0 && (
//                                   <div className="flex items-center gap-2 text-gray-600">
//                                     <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
//                                     </svg>
//                                     <span>{item.subgroup} подгруппа</span>
//                                   </div>
//                                 )}
//                               </div>

//                               {/* Hover-эффект: лёгкое свечение */}
//                               <div className={`absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${typeStyle.bg}`}></div>
//                             </div>
//                           );
//                         })}
//                       </div>
//                     </div>
//                   );
//                 })}
//               </div>
//             </div>
//           );
//         })()}
//       </div>


//       <h2 className="text-xl font-semibold mb-4 text-gray-500">Список занятий</h2>


//       {schedule.type === ScheduleType.calendar ? (
//         <p className="text-gray-500">Календарные расписания временно не поддерживаются</p>
//       ) : !schedule.items || schedule.items?.length === 0 ? (
//         <p className="text-gray-500">Занятия не добавлены</p>
//       ) : (
//         <div className="bg-white rounded-lg shadow overflow-x-auto">
//           <table className="min-w-max w-full border-collapse">
//             <thead>
//               <tr>
//                 {columns.map((col) => (
//                   <th key={col} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border border-gray-300">
//                     {weekdayLabels[col] ?? col}
//                   </th>
//                 ))}
//               </tr>
//             </thead>
//             <tbody>
//               {table.map((row, rowIndex) => {
//                 const lessonNumber = rowIndex + 1;
//                 const itemsExistInRow = Object.values(row).some(
//                   col => Object.values(col).some(
//                     weektypeItems => Array.isArray(weektypeItems) && weektypeItems.length > 0
//                   )
//                 );


//                 return (
//                   <tr key={lessonNumber} className={itemsExistInRow ? "align-top" : "h-15"}>
//                   {/* первая колонка: номер пары */}
//                   <td className="px-0 py-0 text-center align-middle text-gray-500 border border-gray-300">
//                     {lessonNumber}
//                   </td>
                  
//                   {columns.slice(1).map((col) => {
//                       const items = row[col];

//                       let printAddWeek = false

//                       if (!items) {
//                          if (typeof row[col] === 'string') {
//                           return (
//                             <td
//                               key={col}
//                               className="px-0 py-0 text-center align-middle text-gray-500 border border-gray-300"
//                             >
//                             </td>
//                           );
//                         }
//                       }

//                       return (
//                         <td
//                           key={col}
//                           className="p-0 border border-gray-300 text-gray-500 align-top"
//                         >
//                           {items.map((itemList, i) => {
                          
//                             let fullSize = false
//                             let fullCell = false

//                             let subgroups = maxSubgroups

//                             if (i == ScheduleItemWeektype.both) {
//                               if (itemList.length === 1) {
//                                 fullSize = itemList[0].subgroup === 0
//                               }

//                               fullCell = true

//                               printAddWeek = false
//                             } else if (itemList.length == 1) {
//                               fullSize = itemList[0].subgroup === 0
//                               printAddWeek = itemList[0].weektype !== ScheduleItemWeektype.both
//                               subgroups = new Set(itemList.filter(d => d.subgroup !== 0).map(d => d.subgroup)).size + 1
//                             } else if (itemList.length == 0) {
//                               // Безопасная проверка: items[i+1] может не существовать (когда i = 2)
//                               if (i !== 1 && items[i + 1]) {
//                                 printAddWeek = items[i + 1].length > 0 && (i + 1) !== ScheduleItemWeektype.both;
//                               }
//                             } else {
//                               const sg = new Set(itemList.filter(d => d.subgroup !== 0).map(d => d.subgroup)).size
//                               printAddWeek = sg > 0 && i+1 != ScheduleItemWeektype.both
//                             }

//                             if (itemList.length == 0) {
//                               if (printAddWeek) {
//                                 return (
//                                   <div
//                                     key={`0-${i}`}
//                                     className="w-full border text-xs grid place-items-center px-1 py-0.5 truncate h-10"
//                                   >
//                                     <p className="truncate text-[30px]">-</p>
//                                   </div>
//                                 );
//                               }
                              
//                               return;
//                             }

//                             if (fullSize) {
//                               // один блок на всю строку
//                               const item = itemList[0];

//                               return (
//                                 <ScheduleCell
//                                   key={`full-${i}`}
//                                   scheduleId={schedule.id}
//                                   item={item}
//                                   fullSize={true}
//                                   fullCell={fullCell}
//                                 />
//                               );
//                             }

//                             // обычный режим: делим строку на подгруппы
//                             return (
//                               <div
//                                 key={i}
//                                 className="flex h-full w-full text-xs sm:text-sm"
//                               >
//                                 {Array.from({ length: subgroups }, (_, subgroup) => {
//                                   const item = itemList.find(i => i.subgroup === subgroup+1);
//                                   console.log(item)

//                                   return (
//                                     <ScheduleCell
//                                       key={`${subgroup}-${i}`}
//                                       scheduleId={schedule.id}
//                                       item={item ?? null}
//                                       fullSize={fullSize}
//                                       fullCell={fullCell}
//                                     />
//                                   );
//                                 })}
//                               </div>
//                             );  
//                           })}
//                         </td>
//                       );
//                     }
//                   )}
//                 </tr>
//               );
//               })}
//             </tbody>
//           </table>
//         </div>
//       )}
//     </div>
//   );
// }

// import { Schedule, ScheduleItem, ScheduleItemWeektype, schedulePracticeTypeLables, ScheduleType, scheduleTypeLabels } from "../types";import { EduGroup } from "@/app/edu-groups/types";
// import { ScheduleCell } from "./ScheduleCell";
// import DeletePracticeButton from "./DeletePracticeButton";

