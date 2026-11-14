export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const SHORT_MONTHS = MONTHS.map((month) => month.slice(0, 3));

export const STYLE_LABELS = {
  beach: "Beach",
  city: "City",
  culture: "Culture",
  food: "Food",
  nature: "Nature",
  nightlife: "Nightlife",
  adventure: "Adventure",
};

export const BUDGETS = {
  1: { symbol: "$", label: "Budget-friendly" },
  2: { symbol: "$$", label: "Mid-range" },
  3: { symbol: "$$$", label: "Splurge" },
};

export const SORT_LABELS = {
  popular: "Most popular",
  season: "In season now",
  name: "Name, A to Z",
  "budget-low": "Budget, low to high",
  "budget-high": "Budget, high to low",
};

export function currentMonth() {
  return new Date().getMonth() + 1;
}

export function isInSeason(destination, month = currentMonth()) {
  return destination.bestMonths?.includes(month) ?? false;
}

// [11, 12, 1, 2, 3] -> "Nov–Mar", [4, 5, 9, 10] -> "Apr–May, Sep–Oct"
export function formatMonths(months = []) {
  const set = new Set(months);

  if (set.size === 0) return "Any time";
  if (set.size === 12) return "Year-round";

  const prev = (m) => (m === 1 ? 12 : m - 1);
  const next = (m) => (m === 12 ? 1 : m + 1);

  const runs = [];

  for (let month = 1; month <= 12; month += 1) {
    if (!set.has(month) || set.has(prev(month))) continue;

    let end = month;
    while (set.has(next(end))) end = next(end);

    runs.push(
      end === month
        ? SHORT_MONTHS[month - 1]
        : `${SHORT_MONTHS[month - 1]}–${SHORT_MONTHS[end - 1]}`,
    );
  }

  return runs.join(", ");
}

// Local time from the UTC offset (in seconds) that the weather API returns.
export function formatLocalTime(offsetSeconds) {
  if (typeof offsetSeconds !== "number") return "";

  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const local = new Date(utcMs + offsetSeconds * 1000);

  return local.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
}

export function formatTimeDifference(offsetSeconds) {
  if (typeof offsetSeconds !== "number") return "";

  const yourOffset = -new Date().getTimezoneOffset() * 60;
  const hours = (offsetSeconds - yourOffset) / 3600;

  if (hours === 0) return "Same time as you";

  const amount = Number.isInteger(hours) ? hours : hours.toFixed(1);
  return `${hours > 0 ? "+" : ""}${amount}h from you`;
}
