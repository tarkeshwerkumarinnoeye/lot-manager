import { format, parseISO, subDays } from "date-fns";

export interface ParsedDateRange {
  startDate: string;
  endDateInclusive: string;
}

/**
 * Parses a PostgreSQL daterange string such as "[2026-12-20,2026-12-23)"
 * into inclusive ISO date strings for UI display.
 */
export function parsePgDateRange(raw: unknown): ParsedDateRange | null {
  if (typeof raw !== "string") {
    return null;
  }

  const match = raw.match(/^([[(])(\d{4}-\d{2}-\d{2}),(\d{4}-\d{2}-\d{2})([\])])$/);
  if (!match) {
    return null;
  }

  const lowerBound = match[1];
  const lowerDateStr = match[2];
  const upperDateStr = match[3];
  const upperBound = match[4];

  if (!lowerDateStr || !upperDateStr) {
    return null;
  }

  const startDate =
    lowerBound === "("
      ? format(subDays(parseISO(lowerDateStr), -1), "yyyy-MM-dd")
      : lowerDateStr;

  const endDateInclusive =
    upperBound === ")"
      ? format(subDays(parseISO(upperDateStr), 1), "yyyy-MM-dd")
      : upperDateStr;

  return { startDate, endDateInclusive };
}

export function formatInclusiveDateRange(
  startDate: string,
  endDateInclusive: string
): string {
  const start = parseISO(startDate);
  const end = parseISO(endDateInclusive);
  if (startDate === endDateInclusive) {
    return format(start, "dd MMM yyyy");
  }
  return `${format(start, "dd MMM yyyy")} – ${format(end, "dd MMM yyyy")}`;
}
