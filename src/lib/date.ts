import type { MoodEntry, MoodScore } from "../types";

export function toDateISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getMonthGrid(
  year: number,
  month: number,
  weekStart: "sun" | "mon" = "sun"
): string[][] {
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() - (weekStart === "sun" ? 0 : 1) + 7) % 7;
  const start = new Date(year, month, 1 - offset);
  const grid: string[][] = [];

  for (let w = 0; w < 6; w++) {
    const row: string[] = [];
    for (let d = 0; d < 7; d++) {
      row.push(toDateISO(start));
      start.setDate(start.getDate() + 1);
    }
    grid.push(row);
  }

  return grid;
}

function addDaysISO(dateISO: string, days: number): string {
  const date = new Date(dateISO);
  date.setDate(date.getDate() + days);
  return toDateISO(date);
}

export function calcStreak(
  entries: Pick<MoodEntry, "dateISO" | "mood">[],
  type: "positive" | "negative"
): number {
  const sorted = [...entries].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  const match =
    type === "positive"
      ? (m: MoodScore) => m >= 4
      : (m: MoodScore) => m <= 2;

  let streak = 0;
  let prev: string | null = null;

  for (const entry of sorted) {
    if (!match(entry.mood)) break;

    if (!prev) {
      streak++;
      prev = entry.dateISO;
      continue;
    }

    const expected = addDaysISO(prev, -1);
    if (entry.dateISO === expected) {
      streak++;
      prev = entry.dateISO;
    } else {
      break;
    }
  }

  return streak;
}
