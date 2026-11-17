import { format, parseISO } from "date-fns";

// Event dates are local calendar days (YYYY-MM-DD)
export function formatEventDate(date: string): string {
  try {
    return format(parseISO(date), "EEEE, d MMMM yyyy");
  } catch {
    return date;
  }
}

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString("en-KE")}`;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    typeof error.data === "object" &&
    error.data !== null &&
    "message" in error.data &&
    typeof error.data.message === "string"
  ) {
    return error.data.message;
  }
  return fallback;
}
