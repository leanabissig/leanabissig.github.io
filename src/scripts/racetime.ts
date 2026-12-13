// Race times as text ("4:15:56", "26:16") and as seconds, for the season rewind.

/** "4:15:56" or "26:16" → seconds. */
export function seconds(time: string): number {
  return time.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

/** Seconds → "4:15:56", or "26:16" under an hour. */
export function clock(total: number): string {
  const whole = Math.round(total);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/** 1130 → "1’130" in German (Swiss), "1,130" in English. */
export function grouped(value: number, lang: "de" | "en", digits = 0): string {
  const [whole, fraction] = Math.abs(value).toFixed(digits).split(".");
  const text = whole!.replace(/\B(?=(\d{3})+$)/g, lang === "de" ? "’" : ",");
  const sign = value < 0 ? "−" : "";
  return fraction ? `${sign}${text}${lang === "de" ? "," : "."}${fraction}` : `${sign}${text}`;
}
