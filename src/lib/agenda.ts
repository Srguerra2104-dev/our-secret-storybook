import { addDays, addMonths, format, startOfMonth, startOfWeek } from "date-fns";

export type AgendaPeriod = "day" | "week" | "month";

export function agendaRange(date: Date, period: AgendaPeriod) {
  const start = period === "month" ? startOfMonth(date) : period === "week" ? startOfWeek(date, { weekStartsOn: 1 }) : date;
  const end = period === "month" ? addMonths(start, 1) : addDays(start, period === "week" ? 7 : 1);
  return { start: format(start, "yyyy-MM-dd"), end: format(end, "yyyy-MM-dd") };
}

export function moveAgenda(date: Date, period: AgendaPeriod, direction: number) {
  return period === "month" ? addMonths(date, direction) : addDays(date, direction * (period === "week" ? 7 : 1));
}