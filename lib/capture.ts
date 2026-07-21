/** Rule-based quick capture — no LLM. */

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
};

function nextWeekday(target: number, from = new Date()) {
  const d = new Date(from);
  d.setHours(9, 0, 0, 0);
  const diff = (target + 7 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + diff);
  return d;
}

function parseTime(text: string): { hours: number; minutes: number } | null {
  const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (!m) return null;
  let hours = Number(m[1]);
  const minutes = m[2] ? Number(m[2]) : 0;
  const mer = m[3].toLowerCase();
  if (mer === "pm" && hours < 12) hours += 12;
  if (mer === "am" && hours === 12) hours = 0;
  return { hours, minutes };
}

function applyDateHints(title: string, base: Date) {
  let due = new Date(base);
  let cleaned = title;

  if (/\btomorrow\b/i.test(cleaned)) {
    due.setDate(due.getDate() + 1);
    cleaned = cleaned.replace(/\btomorrow\b/gi, "").trim();
  } else if (/\btoday\b/i.test(cleaned)) {
    cleaned = cleaned.replace(/\btoday\b/gi, "").trim();
  } else {
    for (const [name, day] of Object.entries(WEEKDAYS)) {
      const re = new RegExp(`\\b${name}\\b`, "i");
      if (re.test(cleaned)) {
        due = nextWeekday(day, base);
        cleaned = cleaned.replace(re, "").trim();
        break;
      }
    }
  }

  const time = parseTime(title);
  if (time) {
    due.setHours(time.hours, time.minutes, 0, 0);
    cleaned = cleaned
      .replace(/\b\d{1,2}(?::\d{2})?\s*(am|pm)\b/gi, "")
      .replace(/\bat\b/gi, "")
      .trim();
  } else {
    due.setHours(17, 0, 0, 0);
  }

  cleaned = cleaned.replace(/\s{2,}/g, " ").replace(/^[-–—,:]+|[-–—,:]+$/g, "").trim();
  return { title: cleaned || title.trim(), dueAt: due };
}

export type CaptureResult =
  | { kind: "task"; title: string; dueAt: Date }
  | { kind: "event"; title: string; startAt: Date };

export function parseCapture(raw: string, now = new Date()): CaptureResult {
  const text = raw.trim();
  if (!text) throw new Error("Empty capture");

  const eventHints = /\b(meeting|appointment|dentist|doctor|call|party|birthday|flight|interview)\b/i;
  const { title, dueAt } = applyDateHints(text, now);
  const timePresent = Boolean(parseTime(text));

  if (eventHints.test(text) || timePresent) {
    return { kind: "event", title, startAt: dueAt };
  }

  return { kind: "task", title, dueAt };
}
