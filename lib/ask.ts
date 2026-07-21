/** Tell Together — local intent parser (+ optional free Groq / Gemini). */

import { partsInZone, wallTimeToUtc } from "./time";

export type AskIntent = {
  kind: "task" | "event";
  title: string;
  dueAt: Date | null;
  spaceHint: string | null;
  assigneeHint: string | null;
  detail: string | null;
  confidence: "high" | "medium" | "low";
  source: "local" | "groq" | "gemini";
};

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

const MONTHS: Record<string, number> = {
  january: 0,
  jan: 0,
  february: 1,
  feb: 1,
  march: 2,
  mar: 2,
  april: 3,
  apr: 3,
  may: 4,
  june: 5,
  jun: 5,
  july: 6,
  jul: 6,
  august: 7,
  aug: 7,
  september: 8,
  sep: 8,
  sept: 8,
  october: 9,
  oct: 9,
  november: 10,
  nov: 10,
  december: 11,
  dec: 11,
};

const EVENT_WORDS =
  /\b(meeting|appointment|party|birthday|flight|interview|standup|sync|tennis|golf|soccer|football|cricket|match|game|practice|class|lesson|dinner|lunch|brunch|breakfast|coffee|drinks|movie|concert|show|workout|gym|yoga|call|meetup|session|rehearsal)\b/i;

function nextWeekdayWall(target: number, timeZone: string, from: Date, hour = 9, minute = 0) {
  const now = partsInZone(from.getTime(), timeZone);
  // JS: 0=Sun … find next occurrence of target weekday in that zone
  const asUtcNoon = wallTimeToUtc(now.year, now.month - 1, now.day, 12, 0, timeZone);
  const dow = new Date(asUtcNoon).getUTCDay();
  const diff = (target + 7 - dow) % 7 || 7;
  const day = now.day + diff;
  // month rollover via Date.UTC then re-read — use iterative day add
  let y = now.year;
  let m = now.month - 1;
  let d = now.day;
  for (let i = 0; i < diff; i++) {
    const probe = wallTimeToUtc(y, m, d + 1, 12, 0, timeZone);
    const p = partsInZone(probe.getTime(), timeZone);
    y = p.year;
    m = p.month - 1;
    d = p.day;
  }
  return wallTimeToUtc(y, m, d, hour, minute, timeZone);
}

/** Accepts 4pm, 4 pm, 4 p.m., 4:30pm, 16:00 */
function parseTime(text: string): { hours: number; minutes: number; match: string } | null {
  // Trailing \.? eats the final period in "p.m." so titles don't keep a stray "."
  const m1 = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*((?:a|p)\.?m\.?)\.?/i);
  if (m1) {
    let hours = Number(m1[1]);
    const minutes = m1[2] ? Number(m1[2]) : 0;
    const mer = m1[3].replace(/\./g, "").toLowerCase();
    if (mer === "pm" && hours < 12) hours += 12;
    if (mer === "am" && hours === 12) hours = 0;
    return { hours, minutes, match: m1[0] };
  }
  const m2 = text.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (m2) {
    return { hours: Number(m2[1]), minutes: Number(m2[2]), match: m2[0] };
  }
  return null;
}

function parseAbsoluteDate(
  text: string,
  now: Date,
  timeZone: string,
): { year: number; monthIndex: number; day: number; match: string } | null {
  const monthNames = Object.keys(MONTHS).join("|");
  const re1 = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})(?:\\s+(\\d{4}))?\\b`, "i");
  const re2 = new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?\\b`, "i");
  const re3 = /\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/;
  const nowP = partsInZone(now.getTime(), timeZone);

  const finalize = (year: number, monthIndex: number, day: number, match: string, yearExplicit: boolean) => {
    let y = year;
    let candidate = wallTimeToUtc(y, monthIndex, day, 23, 59, timeZone);
    if (candidate < now && !yearExplicit) {
      y += 1;
    }
    return { year: y, monthIndex, day, match };
  };

  let m = text.match(re1);
  if (m) {
    const day = Number(m[1]);
    const monthIndex = MONTHS[m[2].toLowerCase()];
    const year = m[3] ? Number(m[3]) : nowP.year;
    return finalize(year, monthIndex, day, m[0], Boolean(m[3]));
  }

  m = text.match(re2);
  if (m) {
    const monthIndex = MONTHS[m[1].toLowerCase()];
    const day = Number(m[2]);
    const year = m[3] ? Number(m[3]) : nowP.year;
    return finalize(year, monthIndex, day, m[0], Boolean(m[3]));
  }

  m = text.match(re3);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    let year = m[3] ? Number(m[3]) : nowP.year;
    if (year < 100) year += 2000;
    let day = a;
    let monthIndex = b - 1;
    if (a <= 12 && b > 12) {
      monthIndex = a - 1;
      day = b;
    }
    return finalize(year, monthIndex, day, m[0], Boolean(m[3]));
  }

  return null;
}

function stripNoise(text: string) {
  return text
    .replace(/\s{2,}/g, " ")
    .replace(/^[-–—,:.]+|[-–—,:.]+$/g, "")
    .replace(/^(please\s+)?(can you\s+)?(add|create|schedule|set|make|put|tell)\s+(an?\s+)?/i, "")
    .replace(/\b(as\s+an?\s+)?(task|event)\b/gi, "")
    .replace(/\b\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\.?\b/gi, " ")
    .replace(
      /\b(?:today|tomorrow|monday|mon|tuesday|tue|tues|wednesday|wed|thursday|thu|thur|thurs|friday|fri|saturday|sat|sunday|sun)\b/gi,
      " ",
    )
    .replace(/\b(on|at|the)\b/gi, " ")
    .replace(/\s*[.]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[-–—,:.]+|[-–—,:.]+$/g, "")
    .trim();
}

export function parseAskLocal(
  raw: string,
  context: { spaceNames: string[]; memberNames: string[]; timeZone?: string },
  now = new Date(),
): AskIntent {
  let text = raw.trim();
  if (!text) throw new Error("Empty ask");
  const timeZone = context.timeZone || "UTC";

  let spaceHint: string | null = null;
  let assigneeHint: string | null = null;

  const spaces = [...context.spaceNames].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const name of spaces) {
    const re = new RegExp(`\\b(?:in|to|into)\\s+(?:the\\s+)?(${escapeRe(name)})\\b`, "i");
    const m = text.match(re);
    if (m) {
      spaceHint = name;
      text = text.replace(m[0], " ").trim();
      break;
    }
  }

  const members = [...context.memberNames].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const name of members) {
    const first = name.split(/\s+/)[0];
    const candidates = [name, first].filter((x, i, arr) => arr.indexOf(x) === i && x.length > 1);
    for (const cand of candidates) {
      const re = new RegExp(
        `\\b(?:assign(?:ed)?\\s+to|for|@)\\s+(${escapeRe(cand)})\\b|\\b(${escapeRe(cand)})\\s+(?:to\\s+)?(?:owns?|does|handles?)\\b`,
        "i",
      );
      const m = text.match(re);
      if (m) {
        assigneeHint = name;
        text = text.replace(m[0], " ").trim();
        break;
      }
    }
    if (assigneeHint) break;
  }

  if (!assigneeHint) {
    for (const name of members) {
      const first = name.split(/\s+/)[0];
      const re = new RegExp(`\\bfor\\s+(${escapeRe(first)})\\b`, "i");
      const m = text.match(re);
      if (m) {
        assigneeHint = name;
        text = text.replace(m[0], " ").trim();
        break;
      }
    }
  }

  const time = parseTime(raw);
  const defaultHour = time ? time.hours : 17;
  const defaultMinute = time ? time.minutes : 0;

  let dueAt: Date | null = null;
  const abs = parseAbsoluteDate(text, now, timeZone);
  if (abs) {
    dueAt = wallTimeToUtc(abs.year, abs.monthIndex, abs.day, defaultHour, defaultMinute, timeZone);
    text = text.replace(abs.match, " ").replace(/\bon\b/gi, " ").trim();
  } else if (/\btomorrow\b/i.test(text)) {
    const p = partsInZone(now.getTime(), timeZone);
    const noon = wallTimeToUtc(p.year, p.month - 1, p.day, 12, 0, timeZone);
    const tp = partsInZone(noon.getTime() + 36 * 3600 * 1000, timeZone); // land firmly on next calendar day
    dueAt = wallTimeToUtc(tp.year, tp.month - 1, tp.day, defaultHour, defaultMinute, timeZone);
    text = text.replace(/\btomorrow\b/gi, " ").trim();
  } else if (/\btoday\b/i.test(text)) {
    const p = partsInZone(now.getTime(), timeZone);
    dueAt = wallTimeToUtc(p.year, p.month - 1, p.day, defaultHour, defaultMinute, timeZone);
    text = text.replace(/\btoday\b/gi, " ").trim();
  } else {
    for (const [name, day] of Object.entries(WEEKDAYS)) {
      const re = new RegExp(`\\b(?:next\\s+)?${name}\\b`, "i");
      const hit = text.match(re);
      if (hit) {
        dueAt = nextWeekdayWall(day, timeZone, now, defaultHour, defaultMinute);
        text = text.replace(hit[0], " ").trim();
        break;
      }
    }
  }

  if (time) {
    if (!dueAt) {
      const p = partsInZone(now.getTime(), timeZone);
      dueAt = wallTimeToUtc(p.year, p.month - 1, p.day, time.hours, time.minutes, timeZone);
      if (dueAt < now) {
        // roll to tomorrow in that zone
        const next = wallTimeToUtc(p.year, p.month - 1, p.day, 12, 0, timeZone);
        next.setUTCDate(next.getUTCDate() + 1);
        const tp = partsInZone(next.getTime(), timeZone);
        dueAt = wallTimeToUtc(tp.year, tp.month - 1, tp.day, time.hours, time.minutes, timeZone);
      }
    } else {
      const p = partsInZone(dueAt.getTime(), timeZone);
      dueAt = wallTimeToUtc(p.year, p.month - 1, p.day, time.hours, time.minutes, timeZone);
    }
    text = text.replace(new RegExp(escapeRe(time.match), "i"), " ").trim();
    text = text.replace(/\bat\b/gi, " ").trim();
  }

  // Timed activities / calendar language → event at that time (not a vague “due”).
  let forcedKind: "task" | "event" = "task";
  if (
    /\bas\s+an?\s+event\b/i.test(raw) ||
    EVENT_WORDS.test(raw) ||
    (/\bschedule\b/i.test(raw) && Boolean(time || abs)) ||
    (Boolean(time) && Boolean(abs || /\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(raw)))
  ) {
    forcedKind = "event";
  }
  if (/\bas\s+an?\s+task\b/i.test(raw) || /\b(todo|to-do|remind me to|buy|pick up|call to)\b/i.test(raw)) {
    forcedKind = "task";
  }

  const title = stripNoise(text) || raw.trim();
  const confidence: AskIntent["confidence"] =
    dueAt || spaceHint || assigneeHint || time ? "high" : title.length > 3 ? "medium" : "low";

  return {
    kind: forcedKind,
    title,
    dueAt,
    spaceHint,
    assigneeHint,
    detail: null,
    confidence,
    source: "local",
  };
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type LlmContext = {
  spaces: { id: string; name: string }[];
  members: { id: string; displayName: string; spaceId: string }[];
  currentSpaceId: string;
  nowIso: string;
  timeZone?: string;
};

async function callGroq(prompt: string, system: string): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.choices?.[0]?.message?.content || null;
}

async function callGemini(prompt: string, system: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
      }),
    },
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

function intentFromJson(raw: string, source: "groq" | "gemini"): AskIntent | null {
  try {
    const data = JSON.parse(raw);
    const title = String(data.title || "").trim();
    if (!title) return null;
    const kind = data.kind === "event" ? "event" : "task";
    let dueAt: Date | null = null;
    if (data.dueAt || data.startAt) {
      const d = new Date(data.dueAt || data.startAt);
      if (!Number.isNaN(d.getTime())) dueAt = d;
    }
    return {
      kind,
      title,
      dueAt,
      spaceHint: data.spaceName ? String(data.spaceName) : data.spaceHint ? String(data.spaceHint) : null,
      assigneeHint: data.assigneeName
        ? String(data.assigneeName)
        : data.assigneeHint
          ? String(data.assigneeHint)
          : null,
      detail: data.detail ? String(data.detail) : null,
      confidence: "high",
      source,
    };
  } catch {
    return null;
  }
}

export async function parseAsk(raw: string, context: LlmContext, now = new Date()): Promise<AskIntent> {
  const timeZone = context.timeZone || "UTC";
  const local = parseAskLocal(
    raw,
    {
      spaceNames: context.spaces.map((s) => s.name),
      memberNames: [...new Set(context.members.map((m) => m.displayName))],
      timeZone,
    },
    now,
  );

  // Trust local date/time parsing — LLMs often emit naive UTC and shift the clock.
  if (local.dueAt && local.title.length > 1 && !process.env.ASK_FORCE_LLM) {
    return local;
  }
  if (local.confidence === "high" && local.title.length > 2 && !process.env.ASK_FORCE_LLM) {
    return local;
  }

  const system = `You extract commands for the Together app.
Return ONLY JSON with keys: kind ("task"|"event"), title (string), dueAt (ISO 8601 WITH timezone offset for ${timeZone}, or null), spaceName (exact space name from the list or null), assigneeName (exact person name from the list or null), detail (string or null).
Today is ${context.nowIso} in timezone ${timeZone}.
Spaces (EXACT name only): ${context.spaces.map((s) => JSON.stringify(s.name)).join(", ") || "(none)"}
People: ${[...new Set(context.members.map((m) => m.displayName))].join(" | ") || "(none)"}
If the user names a clock time (e.g. 4pm) and a date, kind MUST be "event" and dueAt MUST be that exact local time in ${timeZone}.
Activities like tennis, dinner, meetings are events. Errands like buy milk are tasks.
If the user does not clearly name another space, set spaceName to null.`;

  const prompt = raw.trim();
  const groq = await callGroq(prompt, system);
  if (groq) {
    const intent = intentFromJson(groq, "groq");
    if (intent) {
      if (local.dueAt) intent.dueAt = local.dueAt;
      if (local.kind === "event") intent.kind = "event";
      return intent;
    }
  }
  const gemini = await callGemini(prompt, system);
  if (gemini) {
    const intent = intentFromJson(gemini, "gemini");
    if (intent) {
      if (local.dueAt) intent.dueAt = local.dueAt;
      if (local.kind === "event") intent.kind = "event";
      return intent;
    }
  }

  return local;
}

/** Exact space name only — never fuzzy-match "abc" into "abcdefgh". */
export function matchSpace(hint: string | null, spaces: { id: string; name: string }[]) {
  if (!hint) return null;
  const q = hint.toLowerCase().trim();
  return spaces.find((s) => s.name.toLowerCase() === q) || null;
}

export function matchMember(hint: string | null, members: { id: string; displayName: string }[]) {
  if (!hint) return null;
  const q = hint.toLowerCase().trim();
  const exact = members.find((m) => m.displayName.toLowerCase() === q);
  if (exact) return exact;
  const firsts = members.filter((m) => m.displayName.split(/\s+/)[0]?.toLowerCase() === q);
  return firsts.length === 1 ? firsts[0] : null;
}
