import hebrew from "./he.json";

export const languageCookie = "hew-language";
export type Locale = "en" | "he";
export function resolveLocale(value?: string | null): Locale {
  return value === "he" ? "he" : "en";
}
export function localeDirection(locale: Locale) {
  return locale === "he" ? "rtl" : "ltr";
}
const dictionary: Readonly<Record<string, string>> = hebrew;
const months: Record<string, string> = {
  Jan: "ינו׳",
  Feb: "פבר׳",
  Mar: "מרץ",
  Apr: "אפר׳",
  May: "מאי",
  Jun: "יוני",
  Jul: "יולי",
  Aug: "אוג׳",
  Sep: "ספט׳",
  Oct: "אוק׳",
  Nov: "נוב׳",
  Dec: "דצמ׳",
  January: "ינואר",
  February: "פברואר",
  March: "מרץ",
  April: "אפריל",
  June: "יוני",
  July: "יולי",
  August: "אוגוסט",
  September: "ספטמבר",
  October: "אוקטובר",
  November: "נובמבר",
  December: "דצמבר",
};
export function translate(text: string, locale: Locale): string {
  if (locale === "en" || !text.trim()) return text;
  const normalized = text.replace(/\s+/g, " ").trim();
  // Only translate known UI copy; unrecognized names, credits and source text remain intact.
  let result: string | undefined;
  if (Object.prototype.hasOwnProperty.call(dictionary, normalized))
    result = dictionary[normalized];
  else if (/^Winner: .+/.test(normalized)) {
    result = "מנצח: " + normalized.slice("Winner: ".length);
  } else if (/^Round \d+$/.test(normalized)) {
    result = "סבב " + normalized.slice("Round ".length);
  } else if (/^Archive race photograph · \d{4}$/.test(normalized)) {
    result = "צילום מרוץ מהארכיון · " + normalized.slice(-4);
  } else if (/^\d{1,2}[–-]\d{1,2} [A-Za-z]+ \d{4}$/.test(normalized)) {
    const [days, month, year] = normalized.split(" ");
    if (months[month]) result = days + " " + months[month] + " " + year;
  } else if (
    /^[A-Za-z]{3,9} \d{1,2}, \d{4}( - [A-Za-z]{3,9} \d{1,2}, \d{4})?$/.test(normalized)
  ) {
    result = normalized.replace(
      /([A-Za-z]+) (\d{1,2}), (\d{4})/g,
      (match, month, day, year) =>
        months[month] ? day + " " + months[month] + " " + year : match,
    );
  }
  if (result === undefined) return text;
  return (text.match(/^\s*/)?.[0] ?? "") + result + (text.match(/\s*$/)?.[0] ?? "");
}
