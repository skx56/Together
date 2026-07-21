"use client";

import { UserButton } from "@clerk/nextjs";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  MessageCircle,
  Moon,
  Paperclip,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrandMark } from "./brand-mark";
import { SPACE_COLORS, contrastOn, defaultSpaceColor } from "@/lib/space-colors";
import "./workspace.css";

type View = "home" | "tell" | "calendar" | "chat" | "notes" | "settings";
type CalMode = "month" | "week" | "year";
type Member = { id: string; displayName: string; avatarUrl?: string | null; role: string };
type Space = {
  id: string;
  name: string;
  kind?: string;
  color?: string;
  members: Member[];
  inviteToken?: string | null;
  role?: string;
};
type Task = {
  id: string;
  title: string;
  detail?: string | null;
  tags?: string[] | null;
  dueAt?: string | null;
  status: "ready" | "blocked" | "done";
  assignee?: { id: string; displayName: string } | null;
  _count?: { messages: number };
};
type EventItem = { id: string; title: string; detail?: string | null; startAt: string };
type Message = { id: string; body: string; createdAt: string; author: { id: string; displayName: string } };
type Source = { id: string; title: string; bodyText: string; createdAt: string; createdBy: { displayName: string } };

const PRESET_TAGS = [
  { id: "family", label: "Family" },
  { id: "friends", label: "Friends" },
  { id: "work", label: "Work" },
  { id: "health", label: "Healthcare" },
  { id: "trip", label: "Trip" },
  { id: "home", label: "Home" },
  { id: "urgent", label: "Urgent" },
  { id: "errand", label: "Errand" },
] as const;

const PRESET_TAG_IDS = new Set<string>(PRESET_TAGS.map((t) => t.id));

function tagClass(tag: string) {
  return PRESET_TAG_IDS.has(tag) ? tag : "custom";
}

function tagLabel(tag: string, extra: { id: string; label: string }[] = []) {
  return PRESET_TAGS.find((t) => t.id === tag)?.label || extra.find((t) => t.id === tag)?.label || tag;
}

function slugTag(raw: string) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-_]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 24);
}

const SPACE_KINDS = [
  { id: "family", label: "Family" },
  { id: "friends", label: "Friends" },
  { id: "work", label: "Work groups" },
  { id: "clubs", label: "Clubs" },
] as const;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function toDateInput(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function startOfWeek(d: Date) {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

function formatClock() {
  const d = new Date();
  return d.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function timeLabel(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function dayBucket(iso?: string | null) {
  if (!iso) return "Later";
  const d = startOfDay(new Date(iso));
  const today = startOfDay(new Date());
  const tmr = addDays(today, 1);
  if (d < today) return "Overdue";
  if (sameDay(d, today)) return "Today";
  if (sameDay(d, tmr)) return "Tomorrow";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function taskPulse(task: Task): "now" | "later" {
  const tags = (task.tags as string[] | null | undefined) || [];
  if (tags.includes("urgent")) return "now";
  if (!task.dueAt) return "later";
  const due = new Date(task.dueAt).getTime();
  const soon = Date.now() + 1000 * 60 * 60 * 3;
  if (due <= soon || due < Date.now()) return "now";
  return "later";
}

function pulseLabel(task: Task) {
  if (taskPulse(task) === "now") {
    if (!task.assignee) return "Do now · needs owner";
    return "Do now";
  }
  if (!task.assignee) return "Later · needs owner";
  return "Later";
}

export default function WorkspaceApp({ initialInvite }: { initialInvite?: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [spaceId, setSpaceId] = useState<string | null>(null);
  const [view, setView] = useState<View>("home");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [spacesExpanded, setSpacesExpanded] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createKind, setCreateKind] = useState<(typeof SPACE_KINDS)[number]["id"]>("family");
  const [createColor, setCreateColor] = useState<string>(SPACE_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(formatClock());

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(toDateInput(new Date()));
  const [time, setTime] = useState("10:30");
  const [allDay, setAllDay] = useState(false);
  const [assigneeId, setAssigneeId] = useState("");
  const [pickedTags, setPickedTags] = useState<string[]>(["family"]);
  const [customTagOptions, setCustomTagOptions] = useState<string[]>([]);
  const [tagPick, setTagPick] = useState("");
  const [customTagDraft, setCustomTagDraft] = useState("");
  const [asEvent, setAsEvent] = useState(false);

  const [detailText, setDetailText] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");

  const [calMode, setCalMode] = useState<CalMode>("month");
  const [calCursor, setCalCursor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return startOfDay(d);
  });
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState("");
  const [leavingIds, setLeavingIds] = useState<Record<string, true>>({});
  const leaveTimers = useRef<Record<string, number>>({});
  const [confirmDeleteSpace, setConfirmDeleteSpace] = useState(false);
  const [askText, setAskText] = useState("");
  const [askReply, setAskReply] = useState<string | null>(null);
  const [askBusy, setAskBusy] = useState(false);
  const [askHistory, setAskHistory] = useState<{ q: string; a: string; at: number }[]>([]);
  const [askTargetSpaceId, setAskTargetSpaceId] = useState<string | null>(null);
  const [night, setNight] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("together-night");
    if (saved === "1") setNight(true);
    else if (saved == null && window.matchMedia("(prefers-color-scheme: dark)").matches) setNight(true);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("together-night", night ? "1" : "0");
  }, [night]);

  const space = useMemo(() => spaces.find((s) => s.id === spaceId) || null, [spaces, spaceId]);
  const spaceColor = space?.color || defaultSpaceColor(space?.kind);
  const selected = useMemo(() => tasks.find((t) => t.id === selectedId) || null, [tasks, selectedId]);

  const switchSpace = useCallback((id: string) => {
    if (id === spaceId) {
      setView("home");
      return;
    }
    // Hard isolation: wipe previous space data before the next load.
    setTasks([]);
    setEvents([]);
    setSources([]);
    setMessages([]);
    setSelectedId(null);
    setLeavingIds({});
    setAskReply(null);
    setPickedDate(null);
    setConfirmDeleteSpace(false);
    setSpaceId(id);
    setView("home");
  }, [spaceId]);

  const refreshSpaces = useCallback(async () => {
    const data = await api<{ spaces: Space[] }>("/api/spaces");
    setSpaces(data.spaces);
    return data.spaces;
  }, []);

  const loadSpace = useCallback(async (id: string) => {
    const [spaceRes, taskRes, eventRes, sourceRes] = await Promise.all([
      api<{ space: Space }>(`/api/spaces/${id}`),
      api<{ tasks: Task[] }>(`/api/spaces/${id}/tasks`),
      api<{ events: EventItem[] }>(`/api/spaces/${id}/events`),
      api<{ sources: Source[] }>(`/api/spaces/${id}/sources`),
    ]);
    setInviteToken(spaceRes.space.inviteToken || null);
    setTasks(taskRes.tasks);
    setEvents(eventRes.events);
    setSources(sourceRes.sources);
    const fromTasks = new Set<string>();
    for (const t of taskRes.tasks) {
      for (const tag of (t.tags as string[] | null | undefined) || []) {
        if (tag && !PRESET_TAG_IDS.has(tag)) fromTasks.add(tag);
      }
    }
    if (fromTasks.size) {
      setCustomTagOptions((prev) => Array.from(new Set([...prev, ...fromTasks])));
    }
    setSpaces((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              name: spaceRes.space.name,
              kind: spaceRes.space.kind,
              color: spaceRes.space.color,
              members: spaceRes.space.members,
              inviteToken: spaceRes.space.inviteToken,
            }
          : s,
      ),
    );
  }, []);

  const loadMessages = useCallback(async (id: string, taskId?: string | null) => {
    const q = taskId ? `?taskId=${taskId}` : "?scope=space";
    const data = await api<{ messages: Message[] }>(`/api/spaces/${id}/messages${q}`);
    setMessages(data.messages);
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setClock(formatClock()), 30000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (initialInvite) {
          try {
            await api(`/api/invites/${initialInvite}`, { method: "POST" });
          } catch {
            // Already a member or invite reused — continue into the space.
          }
        }
        const list = await refreshSpaces();
        const first = list[0]?.id || null;
        setSpaceId(first);
        if (first) await loadSpace(first);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [initialInvite, loadSpace, refreshSpaces]);

  useEffect(() => {
    if (!spaceId) return;
    let cancelled = false;
    (async () => {
      try {
        await loadSpace(spaceId);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load space");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [spaceId, loadSpace]);

  useEffect(() => {
    if (!spaceId) return;
    if (view === "chat" || selectedId) {
      loadMessages(spaceId, selectedId).catch(() => {});
      const t = window.setInterval(() => loadMessages(spaceId, selectedId).catch(() => {}), 3000);
      return () => window.clearInterval(t);
    }
  }, [spaceId, view, selectedId, loadMessages]);

  useEffect(() => {
    setConfirmDeleteSpace(false);
    setAskTargetSpaceId(spaceId);
  }, [spaceId]);

  useEffect(() => {
    setDetailText(selected?.detail || "");
  }, [selected?.id, selected?.detail]);

  const grouped = useMemo(() => {
    const open = tasks.filter((t) => t.status !== "done" || leavingIds[t.id]);
    const map = new Map<string, Task[]>();
    for (const t of open) {
      const key = dayBucket(t.dueAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(t);
    }
    const order = ["Overdue", "Today", "Tomorrow"];
    const keys = [...map.keys()].sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return a.localeCompare(b);
    });
    return keys.map((k) => ({ label: k, items: map.get(k)! }));
  }, [tasks, leavingIds]);

  useEffect(() => {
    return () => {
      Object.values(leaveTimers.current).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const createSpace = async (e: FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    setBusy(true);
    try {
      const data = await api<{ space: Space }>("/api/spaces", {
        method: "POST",
        body: JSON.stringify({ name: createName, kind: createKind, color: createColor }),
      });
      setError(null);
      setTasks([]);
      setEvents([]);
      setSources([]);
      setMessages([]);
      setSelectedId(null);
      await refreshSpaces();
      setSpaceId(data.space.id);
      setCreateName("");
      setCreateKind("family");
      setCreateColor(defaultSpaceColor("family"));
      setShowCreate(false);
      setView("home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create space");
    } finally {
      setBusy(false);
    }
  };

  const addItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!spaceId || !title.trim()) return;
    setBusy(true);
    try {
      const when = (() => {
        const [y, m, d] = date.split("-").map(Number);
        if (allDay) return new Date(y, m - 1, d, 9, 0, 0, 0).toISOString();
        const [hh, mm] = time.split(":").map(Number);
        return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0).toISOString();
      })();

      if (asEvent) {
        await api(`/api/spaces/${spaceId}/events`, {
          method: "POST",
          body: JSON.stringify({ title, startAt: when, detail: allDay ? "All day" : null }),
        });
      } else {
        await api(`/api/spaces/${spaceId}/tasks`, {
          method: "POST",
          body: JSON.stringify({
            title,
            dueAt: when,
            assigneeId: assigneeId || null,
            tags: pickedTags,
          }),
        });
      }
      setTitle("");
      await loadSpace(spaceId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add");
    } finally {
      setBusy(false);
    }
  };

  const toggleDone = async (task: Task) => {
    if (!spaceId) return;
    const nextStatus = task.status === "done" ? "ready" : "done";
    const previous = task.status;

    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));

    if (nextStatus === "done") {
      setLeavingIds((prev) => ({ ...prev, [task.id]: true }));
      if (leaveTimers.current[task.id]) window.clearTimeout(leaveTimers.current[task.id]);
      leaveTimers.current[task.id] = window.setTimeout(() => {
        setLeavingIds((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
        delete leaveTimers.current[task.id];
        setSelectedId((cur) => (cur === task.id ? null : cur));
      }, 420);
    } else {
      setLeavingIds((prev) => {
        if (!prev[task.id]) return prev;
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
      if (leaveTimers.current[task.id]) {
        window.clearTimeout(leaveTimers.current[task.id]);
        delete leaveTimers.current[task.id];
      }
    }

    try {
      await api(`/api/spaces/${spaceId}/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: previous } : t)));
      setLeavingIds((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
      if (leaveTimers.current[task.id]) {
        window.clearTimeout(leaveTimers.current[task.id]);
        delete leaveTimers.current[task.id];
      }
      setError(err instanceof Error ? err.message : "Could not update task");
    }
  };

  const deleteSpace = async () => {
    if (!spaceId || space?.role !== "owner") return;
    setBusy(true);
    try {
      await api(`/api/spaces/${spaceId}`, { method: "DELETE" });
      setConfirmDeleteSpace(false);
      setSelectedId(null);
      const list = await refreshSpaces();
      const next = list[0]?.id || null;
      setSpaceId(next);
      if (next) await loadSpace(next);
      else {
        setTasks([]);
        setEvents([]);
        setSources([]);
        setMessages([]);
      }
      setView("home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete space");
    } finally {
      setBusy(false);
    }
  };

  const saveDetail = async () => {
    if (!spaceId || !selected) return;
    await api(`/api/spaces/${spaceId}/tasks/${selected.id}`, {
      method: "PATCH",
      body: JSON.stringify({ detail: detailText }),
    });
    await loadSpace(spaceId);
  };

  const assign = async (memberId: string) => {
    if (!spaceId || !selected) return;
    await api(`/api/spaces/${spaceId}/tasks/${selected.id}`, {
      method: "PATCH",
      body: JSON.stringify({ assigneeId: memberId || null }),
    });
    await loadSpace(spaceId);
  };

  const sendMsg = async (e: FormEvent) => {
    e.preventDefault();
    if (!spaceId || !chatDraft.trim()) return;
    await api(`/api/spaces/${spaceId}/messages`, {
      method: "POST",
      body: JSON.stringify({ body: chatDraft, taskId: selectedId || undefined }),
    });
    setChatDraft("");
    await loadMessages(spaceId, selectedId);
  };

  const tellTogether = async (e: FormEvent) => {
    e.preventDefault();
    if (!spaceId || !askText.trim()) return;
    const command = askText.trim();
    const targetId = askTargetSpaceId || spaceId;
    setAskBusy(true);
    setAskReply(null);
    try {
      const data = await api<{
        reply: string;
        space: { id: string; name: string };
        kind: string;
        task?: Task;
      }>("/api/ask", {
        method: "POST",
        body: JSON.stringify({
          text: command,
          spaceId: targetId,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        }),
      });
      setAskReply(data.reply);
      setAskHistory((prev) => [{ q: command, a: data.reply, at: Date.now() }, ...prev].slice(0, 12));
      setAskText("");
      setView("home");
      if (data.space.id !== spaceId) {
        switchSpace(data.space.id);
      } else if (data.task) {
        setTasks((prev) => (prev.some((t) => t.id === data.task!.id) ? prev : [data.task!, ...prev]));
        await loadSpace(spaceId);
      } else {
        await loadSpace(spaceId);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not do that";
      setAskReply(msg);
      setAskHistory((prev) => [{ q: command, a: msg, at: Date.now() }, ...prev].slice(0, 12));
    } finally {
      setAskBusy(false);
    }
  };

  const copyInvite = async () => {
    if (!spaceId) return;
    try {
      let token = inviteToken;
      if (!token) {
        const data = await api<{ invite: { token: string } }>(`/api/spaces/${spaceId}`, { method: "POST" });
        token = data.invite.token;
        setInviteToken(token);
      }
      await navigator.clipboard.writeText(`${window.location.origin}/invite/${token}`);
      setInviteCopied(true);
      window.setTimeout(() => setInviteCopied(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed");
    }
  };

  const addNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!spaceId || !noteTitle.trim() || !noteBody.trim()) return;
    await api(`/api/spaces/${spaceId}/sources`, { method: "POST", body: JSON.stringify({ title: noteTitle, bodyText: noteBody }) });
    setNoteTitle("");
    setNoteBody("");
    await loadSpace(spaceId);
  };

  const monthCells = useMemo(() => {
    const first = new Date(calCursor.getFullYear(), calCursor.getMonth(), 1);
    const start = startOfWeek(first);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [calCursor]);

  const openTasks = useMemo(() => tasks.filter((t) => t.status !== "done" && !leavingIds[t.id]), [tasks, leavingIds]);
  const dueSoon = useMemo(() => {
    const soon = Date.now() + 1000 * 60 * 60 * 36;
    return openTasks
      .filter((t) => t.dueAt && new Date(t.dueAt).getTime() <= soon)
      .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime())
      .slice(0, 5);
  }, [openTasks]);
  const upcomingEvents = useMemo(() => {
    const now = Date.now();
    return events
      .filter((e) => new Date(e.startAt).getTime() >= now - 1000 * 60 * 60)
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
      .slice(0, 4);
  }, [events]);

  const tagOptions = useMemo(() => {
    const custom = customTagOptions
      .filter((id) => !PRESET_TAG_IDS.has(id))
      .map((id) => ({ id, label: id.replace(/-/g, " ") }));
    return [...PRESET_TAGS.map((t) => ({ id: t.id, label: t.label })), ...custom];
  }, [customTagOptions]);

  const addPickedTag = (id: string) => {
    const tag = id.trim();
    if (!tag) return;
    setPickedTags((prev) => (prev.includes(tag) ? prev : [...prev, tag].slice(0, 5)));
  };

  const addCustomTag = () => {
    const tag = slugTag(customTagDraft);
    if (!tag) return;
    setCustomTagOptions((prev) => (prev.includes(tag) ? prev : [...prev, tag]));
    addPickedTag(tag);
    setCustomTagDraft("");
    setTagPick("");
  };

  if (loading) {
    return (
      <div className={`xq-app${night ? " night" : ""}`} style={{ placeItems: "center", display: "grid" }}>
        <p>Loading Together…</p>
      </div>
    );
  }

  if (!space) {
    return (
      <div className={`xq-app${night ? " night" : ""}`} style={{ placeItems: "center", display: "grid", padding: 24 }}>
        <form className="xq-modal" onSubmit={createSpace}>
          <div className="xq-brand">
            <BrandMark size={24} />
            Together
          </div>
          <h3>Create your space</h3>
          <p style={{ margin: 0, color: "#6f6a63" }}>
            Each space is fully separate. Tasks in one space never appear in another.
          </p>
          <div className="xq-kind-row">
            {SPACE_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                className={`xq-kind${createKind === k.id ? " active" : ""}`}
                onClick={() => {
                  setCreateKind(k.id);
                  setCreateColor(defaultSpaceColor(k.id));
                }}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="xq-color-block">
            <span className="xq-color-label">Space color</span>
            <div className="xq-color-grid">
              {SPACE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`xq-color-swatch${createColor === c ? " active" : ""}`}
                  style={{ background: c }}
                  title={c}
                  aria-label={`Color ${c}`}
                  onClick={() => setCreateColor(c)}
                />
              ))}
            </div>
          </div>
          <input value={createName} onChange={(e) => setCreateName(e.target.value)} placeholder="e.g. Family home, Goa trip, Launch crew" required />
          <button className="xq-primary" type="submit" disabled={busy} style={{ background: createColor }}>
            Create space
          </button>
          <UserButton afterSignOutUrl="/" />
        </form>
      </div>
    );
  }

  return (
    <div className={`xq-app${night ? " night" : ""}`}>
      <header className="xq-top">
        <div className="xq-brand">
          <BrandMark size={24} />
          Together
        </div>
        <div className="xq-space-center" style={{ borderColor: `${spaceColor}33` }}>
          <span className="xq-space-center-label">This space is</span>
          <div className="xq-space-center-name">
            <span
              className="xq-space-center-dot"
              style={{ background: spaceColor }}
              aria-hidden
            />
            <strong style={{ color: spaceColor }}>{space.name}</strong>
          </div>
        </div>
        <div className="xq-top-actions">
          <button
            type="button"
            className="xq-night-toggle"
            title={night ? "Day mode" : "Night / sleep mode"}
            onClick={() => setNight((v) => !v)}
          >
            {night ? <Sun size={16} /> : <Moon size={16} />}
            {night ? "Day" : "Night"}
          </button>
          <UserButton afterSignOutUrl="/" />
        </div>
      </header>

      {error && (
        <div style={{ background: "#ffe8e0", color: "#8a3d28", padding: "10px 18px", fontSize: 13 }}>
          {error}{" "}
          <button type="button" onClick={() => setError(null)}>
            dismiss
          </button>
        </div>
      )}

      <div className="xq-shell">
        <nav className="xq-rail">
          <div className={`xq-rail-spaces${spacesExpanded ? " open" : ""}`}>
            {(spacesExpanded ? spaces : spaces.slice(0, 4)).map((s) => {
              const c = s.color || defaultSpaceColor(s.kind);
              const active = s.id === spaceId;
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`xq-rail-space${active ? " active" : ""}`}
                  title={`${s.name} (separate space)`}
                  style={{
                    background: c,
                    color: contrastOn(c),
                    borderColor: "transparent",
                    outlineColor: active ? c : undefined,
                  }}
                  onClick={() => switchSpace(s.id)}
                >
                  {s.name.slice(0, 1).toUpperCase()}
                </button>
              );
            })}
            {spaces.length > 4 && (
              <button
                type="button"
                className="xq-rail-space-more"
                title={spacesExpanded ? "Collapse spaces" : `Show all ${spaces.length} spaces`}
                onClick={() => setSpacesExpanded((v) => !v)}
              >
                {spacesExpanded ? "▴" : `+${spaces.length - 4}`}
              </button>
            )}
          </div>
          <button
            className="xq-rail-add"
            type="button"
            title="New space"
            onClick={() => {
              setError(null);
              setCreateColor(defaultSpaceColor(createKind));
              setShowCreate(true);
            }}
          >
            +
          </button>
          {(
            [
              ["home", "Home", Home],
              ["tell", "Tell", Sparkles],
              ["calendar", "Calendar", CalendarDays],
              ["chat", "Chat", MessageCircle],
              ["notes", "Notes", FileText],
              ["settings", "Settings", Settings],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={`xq-rail-btn${view === id ? " active" : ""}`}
              onClick={() => {
                setView(id);
                if (id !== "home") setSelectedId(null);
              }}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <section className="xq-feed">
          {view === "home" && (
            <>
              <div className="xq-feed-head">
                <span className="xq-clock">{clock}</span>
              </div>
              <div className="xq-feed-title">
                <div>
                  <p className="xq-space-kicker" style={{ color: spaceColor }}>
                    <span className="xq-space-dot" style={{ background: spaceColor }} />
                    Only this space
                  </p>
                  <h1>{space.name}</h1>
                </div>
                <div className="xq-space-people">
                  <div className="xq-avatars">
                    {space.members.slice(0, 4).map((m) => (
                      <span key={m.id} title={m.displayName}>
                        {initials(m.displayName)}
                      </span>
                    ))}
                    {space.members.length > 4 && (
                      <span className="xq-avatar-more" title={`${space.members.length - 4} more`}>
                        +{space.members.length - 4}
                      </span>
                    )}
                  </div>
                  <button className="xq-invite-space" type="button" onClick={copyInvite}>
                    <Users size={14} />
                    {inviteCopied ? "Link copied" : "Invite people"}
                  </button>
                </div>
              </div>

              <form className="xq-composer" onSubmit={addItem}>
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task or event for the group…" required />
                <div className="xq-tag-block">
                  <div className="xq-tag-label">
                    <span>Tags for this task</span>
                    {pickedTags.length > 0 ? (
                      <strong>{pickedTags.map((id) => tagLabel(id, tagOptions)).join(" · ")}</strong>
                    ) : (
                      <em>Choose or type a tag</em>
                    )}
                  </div>
                  <div className="xq-tag-controls">
                    <label className="xq-tag-field">
                      <span>Choose tag</span>
                      <select
                        value={tagPick}
                        onChange={(e) => {
                          const v = e.target.value;
                          setTagPick(v);
                          if (v) {
                            addPickedTag(v);
                            setTagPick("");
                          }
                        }}
                      >
                        <option value="">Select a tag…</option>
                        {tagOptions.map((t) => (
                          <option key={t.id} value={t.id} disabled={pickedTags.includes(t.id)}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="xq-tag-field xq-tag-custom">
                      <span>Or type your own</span>
                      <div className="xq-tag-custom-row">
                        <input
                          type="text"
                          value={customTagDraft}
                          onChange={(e) => setCustomTagDraft(e.target.value)}
                          placeholder="e.g. groceries, school"
                          maxLength={24}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addCustomTag();
                            }
                          }}
                        />
                        <button type="button" className="xq-tag-add-btn" onClick={addCustomTag} disabled={!slugTag(customTagDraft)}>
                          Add tag
                        </button>
                      </div>
                    </label>
                  </div>
                  {pickedTags.length > 0 && (
                    <div className="xq-tag-selected" aria-label="Selected tags">
                      {pickedTags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className={`xq-tag ${tagClass(tag)} on`}
                          onClick={() => setPickedTags((prev) => prev.filter((x) => x !== tag))}
                          title="Remove tag"
                        >
                          {tagLabel(tag, tagOptions)}
                          <span aria-hidden>×</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="xq-composer-row">
                  <select value={asEvent ? "event" : "task"} onChange={(e) => setAsEvent(e.target.value === "event")}>
                    <option value="task">Task</option>
                    <option value="event">Event</option>
                  </select>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700 }}>
                    <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day
                  </label>
                  {!allDay && <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />}
                  {!asEvent && (
                    <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                      <option value="">Assign to…</option>
                      {space.members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.displayName}
                        </option>
                      ))}
                    </select>
                  )}
                  <button className="xq-primary" type="submit" disabled={busy}>
                    <Plus size={14} /> Add
                  </button>
                </div>
              </form>

              {grouped.map((g) => (
                <div key={g.label}>
                  <div className="xq-day">{g.label}</div>
                  {g.items.map((task) => (
                    <div
                      key={task.id}
                      role="button"
                      tabIndex={0}
                      className={`xq-card${selectedId === task.id ? " active" : ""}${task.status === "done" || leavingIds[task.id] ? " done" : ""}${leavingIds[task.id] ? " leaving" : ""}`}
                      onClick={() => setSelectedId(task.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedId(task.id);
                      }}
                    >
                      <button
                        type="button"
                        className={`xq-card-check${task.status === "done" || leavingIds[task.id] ? " on" : ""}`}
                        aria-label={task.status === "done" ? "Mark incomplete" : "Mark complete"}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDone(task);
                        }}
                      >
                        {(task.status === "done" || leavingIds[task.id]) && <Check size={13} strokeWidth={3} />}
                      </button>
                      <div className="xq-card-tags">
                        {(task.tags as string[] | null | undefined)?.length
                          ? (task.tags as string[]).map((tag) => (
                              <span key={tag} className={`xq-tag ${tagClass(tag)}`}>
                                {tagLabel(tag)}
                              </span>
                            ))
                          : (
                              <span className="xq-tag family">Shared</span>
                            )}
                      </div>
                      <p className="xq-card-title">{task.title}</p>
                      <p className="xq-card-meta">
                        <span className={`status-dot ${taskPulse(task)}`} aria-hidden />
                        {pulseLabel(task)}
                        {" · "}
                        {task.assignee ? `${task.assignee.displayName} owns this` : "Unassigned"}
                        {task._count?.messages ? ` · ${task._count.messages} messages` : ""}
                      </p>
                      <span className="xq-card-time">{timeLabel(task.dueAt)}</span>
                    </div>
                  ))}
                </div>
              ))}
              {!grouped.length && <p style={{ color: "#6f6a63", padding: 20 }}>No open tasks yet. Add one above and assign someone.</p>}
            </>
          )}

          {view === "tell" && (
            <div className="xq-ask-page">
              <div className="xq-ask-page-intro">
                <p className="xq-ask-kicker">
                  <Sparkles size={15} /> Tell Together
                </p>
                <h1>Just say what to add.</h1>
                <p>
                  Tell Together what to put where — it adds the task or event in the space you pick, with the right time. Other spaces stay untouched.
                </p>
              </div>

              <form className="xq-ask xq-ask-panel" onSubmit={tellTogether}>
                <label className="xq-ask-space-pick">
                  <span>Add to space</span>
                  <select
                    value={askTargetSpaceId || spaceId || ""}
                    onChange={(e) => setAskTargetSpaceId(e.target.value)}
                  >
                    {spaces.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="xq-ask-row">
                  <input
                    value={askText}
                    onChange={(e) => setAskText(e.target.value)}
                    placeholder='e.g. Tennis at 4pm on 25th July'
                    disabled={askBusy}
                    autoFocus
                  />
                  <button type="submit" className="xq-primary" disabled={askBusy || !askText.trim()}>
                    {askBusy ? "Adding…" : "Add it"}
                  </button>
                </div>
                <div className="xq-ask-hints">
                  {[
                    "Buy milk tomorrow",
                    "Tennis at 4pm on 25th July",
                    `Meeting Friday 3pm for ${space.members[0]?.displayName?.split(" ")[0] || "Sam"}`,
                  ].map((hint) => (
                    <button key={hint} type="button" onClick={() => setAskText(hint)} disabled={askBusy}>
                      {hint}
                    </button>
                  ))}
                </div>
                {askReply && <p className="xq-ask-reply">{askReply}</p>}
              </form>

              {askHistory.length > 0 && (
                <div className="xq-ask-history">
                  <h3>Recent</h3>
                  {askHistory.map((item) => (
                    <article key={item.at}>
                      <strong>{item.q}</strong>
                      <p>{item.a}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === "calendar" && (
            <div className="xq-cal">
              <div className="xq-cal-toolbar">
                <div className="xq-mode">
                  {(["month", "week", "year"] as const).map((m) => (
                    <button key={m} type="button" className={calMode === m ? "active" : ""} onClick={() => setCalMode(m)}>
                      {m[0].toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                </div>
                <strong style={{ fontFamily: "Fraunces, serif", fontSize: 22 }}>
                  {calMode === "year"
                    ? calCursor.getFullYear()
                    : calCursor.toLocaleString(undefined, { month: "long", year: "numeric" })}
                </strong>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className="xq-rail-btn"
                    onClick={() => {
                      const d = new Date(calCursor);
                      if (calMode === "year") d.setFullYear(d.getFullYear() - 1);
                      else if (calMode === "week") d.setDate(d.getDate() - 7);
                      else d.setMonth(d.getMonth() - 1);
                      setCalCursor(d);
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button type="button" className="xq-rail-btn" onClick={() => setCalCursor(startOfDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1)))}>
                    Today
                  </button>
                  <button
                    type="button"
                    className="xq-rail-btn"
                    onClick={() => {
                      const d = new Date(calCursor);
                      if (calMode === "year") d.setFullYear(d.getFullYear() + 1);
                      else if (calMode === "week") d.setDate(d.getDate() + 7);
                      else d.setMonth(d.getMonth() + 1);
                      setCalCursor(d);
                    }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {pickedDate && (
                <form
                  className="xq-composer"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!spaceId || !eventTitle.trim()) return;
                    const [y, m, d] = pickedDate.split("-").map(Number);
                    await api(`/api/spaces/${spaceId}/events`, {
                      method: "POST",
                      body: JSON.stringify({ title: eventTitle, startAt: new Date(y, m - 1, d, 10, 0).toISOString() }),
                    });
                    setEventTitle("");
                    setPickedDate(null);
                    await loadSpace(spaceId);
                  }}
                >
                  <strong>Add event · {pickedDate}</strong>
                  <input type="text" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="Event title" required />
                  <div className="xq-composer-row">
                    <button className="xq-primary" type="submit">
                      Save
                    </button>
                    <button type="button" className="xq-rail-btn" onClick={() => setPickedDate(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {calMode === "month" && (
                <div className="xq-month">
                  <div className="xq-weekdays">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </div>
                  <div className="xq-grid">
                    {monthCells.map((d) => {
                      const key = toDateInput(d);
                      const inMonth = d.getMonth() === calCursor.getMonth();
                      const dayEvents = events.filter((ev) => sameDay(new Date(ev.startAt), d));
                      return (
                        <button key={key} type="button" className={`xq-cell${inMonth ? "" : " muted"}`} onClick={() => setPickedDate(key)}>
                          <b>{d.getDate()}</b>
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span key={ev.id} className="xq-ev">
                              {ev.title}
                            </span>
                          ))}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {calMode === "week" && (
                <div className="xq-grid" style={{ gridTemplateColumns: "repeat(7,1fr)", gap: 8 }}>
                  {Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(calCursor), i)).map((d) => {
                    const key = toDateInput(d);
                    const dayEvents = events.filter((ev) => sameDay(new Date(ev.startAt), d));
                    return (
                      <button key={key} type="button" className="xq-cell" style={{ minHeight: 160, borderRadius: 14, border: "1px solid rgba(50,45,39,.08)" }} onClick={() => setPickedDate(key)}>
                        <b>
                          {d.toLocaleDateString(undefined, { weekday: "short" })} {d.getDate()}
                        </b>
                        {dayEvents.map((ev) => (
                          <span key={ev.id} className="xq-ev">
                            {ev.title}
                          </span>
                        ))}
                      </button>
                    );
                  })}
                </div>
              )}

              {calMode === "year" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
                  {Array.from({ length: 12 }, (_, month) => (
                    <button
                      key={month}
                      type="button"
                      className="xq-composer"
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        setCalCursor(new Date(calCursor.getFullYear(), month, 1));
                        setCalMode("month");
                      }}
                    >
                      <strong>{new Date(calCursor.getFullYear(), month, 1).toLocaleString(undefined, { month: "long" })}</strong>
                      <span style={{ color: "#6f6a63", fontSize: 12 }}>
                        {events.filter((ev) => {
                          const x = new Date(ev.startAt);
                          return x.getFullYear() === calCursor.getFullYear() && x.getMonth() === month;
                        }).length}{" "}
                        events
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === "chat" && (
            <div className="xq-chat-full">
              <div className="xq-toolbar">
                <MessageCircle size={16} /> Space chat
                <span style={{ marginLeft: "auto", color: "#6f6a63", fontWeight: 600 }}>{space.members.length} members</span>
              </div>
              <div className="xq-chat">
                {messages.map((m) => (
                  <div key={m.id} className="xq-bubble">
                    <strong>{m.author.displayName}</strong>
                    {m.body}
                  </div>
                ))}
                {!messages.length && <div className="xq-bubble system">Invite your people, then coordinate here — tasks stay linked when you open one from Home.</div>}
              </div>
              <form className="xq-compose" onSubmit={sendMsg}>
                <input value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} placeholder="Message the group…" />
                <button className="xq-primary" type="submit">
                  <Send size={14} />
                </button>
              </form>
            </div>
          )}

          {view === "notes" && (
            <div className="xq-notes">
              <form className="xq-composer" onSubmit={addNote}>
                <input type="text" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note title" required />
                <textarea style={{ border: 0, minHeight: 80, font: "inherit" }} value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Shared context for the group…" required />
                <button className="xq-primary" type="submit">
                  Save note
                </button>
              </form>
              <div style={{ display: "grid", gap: 10 }}>
                {sources.map((s) => (
                  <article key={s.id} className="xq-note-block">
                    <span>{s.createdBy.displayName}</span>
                    <strong style={{ display: "block", marginBottom: 6 }}>{s.title}</strong>
                    <p style={{ margin: 0, color: "#2e3f36" }}>{s.bodyText}</p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {view === "settings" && (
            <div className="xq-settings">
              <div className="xq-composer">
                <h2 style={{ margin: 0, fontFamily: "Fraunces, serif" }}>People in {space.name}</h2>
                <p style={{ margin: 0, color: "#6f6a63" }}>Invite family, friends, or teammates. Assign tasks so everyone knows who owns what.</p>
                {space.members.map((m) => (
                  <div key={m.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span className="xq-rail-space" style={{ margin: 0 }}>
                      {initials(m.displayName)}
                    </span>
                    <div>
                      <strong>{m.displayName}</strong>
                      <div style={{ fontSize: 12, color: "#6f6a63" }}>{m.role}</div>
                    </div>
                  </div>
                ))}
                <button className="xq-invite" type="button" onClick={copyInvite} style={{ justifySelf: "start" }}>
                  {inviteCopied ? "Invite link copied" : "Copy invite link"}
                </button>
              </div>
              {space.role === "owner" && (
                <div className="xq-composer xq-danger-zone">
                  <h2 style={{ margin: 0, fontFamily: "Fraunces, serif" }}>Delete space</h2>
                  <p style={{ margin: 0, color: "#6f6a63" }}>
                    Only you as owner can delete <strong>{space.name}</strong>. This permanently removes tasks, events, notes, and chat for everyone in the space.
                  </p>
                  {!confirmDeleteSpace ? (
                    <button type="button" className="xq-danger" onClick={() => setConfirmDeleteSpace(true)}>
                      Delete this space
                    </button>
                  ) : (
                    <div className="xq-danger-confirm">
                      <p style={{ margin: 0, fontWeight: 700, color: "#8a3535" }}>Delete “{space.name}” for good?</p>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button type="button" className="xq-danger" disabled={busy} onClick={deleteSpace}>
                          {busy ? "Deleting…" : "Yes, delete permanently"}
                        </button>
                        <button type="button" className="xq-quiet" disabled={busy} onClick={() => setConfirmDeleteSpace(false)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        <aside className={`xq-detail${selected && view === "home" ? " open-mobile" : ""}`}>
          {selected && view === "home" ? (
            <>
              <div className="xq-toolbar">
                <span>Aa</span>
                <Check size={15} />
                <b>B</b>
                <span>@</span>
                <Paperclip size={15} />
                <Search size={15} style={{ marginLeft: "auto" }} />
              </div>
              <div className="xq-detail-body">
                <div className="xq-card-tags">
                  {(selected.tags as string[] | null | undefined)?.map((tag) => (
                    <span key={tag} className={`xq-tag ${tagClass(tag)}`}>
                      {tagLabel(tag)}
                    </span>
                  )) || <span className="xq-tag family">Shared</span>}
                  <span className="xq-tag work">{dayBucket(selected.dueAt)}</span>
                </div>
                <h2>{selected.title}</h2>
                <p className="xq-card-meta" style={{ marginTop: -8 }}>
                  <span className={`status-dot ${taskPulse(selected)}`} aria-hidden />
                  {pulseLabel(selected)}
                </p>
                <div className="xq-assign">
                  <label>Assigned to</label>
                  <select value={selected.assignee?.id || ""} onChange={(e) => assign(e.target.value)}>
                    <option value="">Unassigned</option>
                    {space.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="xq-note-block">
                  <span>Notes</span>
                  <textarea value={detailText} onChange={(e) => setDetailText(e.target.value)} onBlur={saveDetail} placeholder="Context, links, open questions…" />
                </div>
                <div>
                  <span className="xq-tag trip" style={{ cursor: "default" }}>
                    Task chat
                  </span>
                </div>
                <div className="xq-chat">
                  {messages.map((m) => (
                    <div key={m.id} className="xq-bubble">
                      <strong>{m.author.displayName}</strong>
                      {m.body}
                    </div>
                  ))}
                  {!messages.length && <div className="xq-bubble system">Decisions live on this task so nothing scrolls away.</div>}
                </div>
                <form className="xq-compose" onSubmit={sendMsg} style={{ margin: "0 -22px -28px", borderRadius: 0 }}>
                  <input value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} placeholder="Message on this task…" />
                  <button type="submit" className="xq-primary" aria-label="Send">
                    <Send size={14} />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="xq-digest">
              <div className="xq-digest-head">
                <p className="xq-ask-kicker">{night ? "Tonight in this space" : "Living board"}</p>
                <h2>{space.name}</h2>
                <p>
                  This side is the space pulse — open a task from the list and it becomes notes + chat for that item. Nothing is waiting here empty anymore.
                </p>
              </div>
              <div className="xq-digest-stats">
                <div>
                  <strong>{openTasks.length}</strong>
                  <span>Open tasks</span>
                </div>
                <div>
                  <strong>{upcomingEvents.length}</strong>
                  <span>Upcoming</span>
                </div>
                <div>
                  <strong>{space.members.length}</strong>
                  <span>People</span>
                </div>
              </div>
              <section className="xq-digest-block">
                <h3>Due soon</h3>
                {dueSoon.length ? (
                  dueSoon.map((t) => (
                    <button key={t.id} type="button" className="xq-digest-row" onClick={() => { setView("home"); setSelectedId(t.id); }}>
                      <span className={`status-dot ${taskPulse(t)}`} />
                      <div>
                        <strong>{t.title}</strong>
                        <small>{t.dueAt ? new Date(t.dueAt).toLocaleString() : "No date"} · {t.assignee?.displayName || "Unassigned"}</small>
                      </div>
                    </button>
                  ))
                ) : (
                  <p className="xq-digest-empty">No dated tasks yet — add one on Home or Ask.</p>
                )}
              </section>
              <section className="xq-digest-block">
                <h3>Coming up</h3>
                {upcomingEvents.length ? (
                  upcomingEvents.map((ev) => (
                    <div key={ev.id} className="xq-digest-row static">
                      <span className="status-dot now" />
                      <div>
                        <strong>{ev.title}</strong>
                        <small>{new Date(ev.startAt).toLocaleString()}</small>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="xq-digest-empty">No upcoming events on the calendar.</p>
                )}
              </section>
              <section className="xq-digest-block">
                <h3>People</h3>
                <div className="xq-digest-people">
                  {space.members.map((m) => (
                    <span key={m.id} title={`${m.displayName} · ${m.role}`}>
                      {initials(m.displayName)}
                    </span>
                  ))}
                </div>
                <button type="button" className="xq-invite-space" onClick={copyInvite} style={{ marginTop: 10 }}>
                  <Users size={14} />
                  {inviteCopied ? "Link copied" : "Invite people"}
                </button>
              </section>
              <button type="button" className="xq-digest-ask" onClick={() => setView("tell")}>
                <Sparkles size={15} />
                Tell Together what to add
              </button>
            </div>
          )}
        </aside>
      </div>

      {showCreate && (
        <div
          className="xq-modal-backdrop"
          onClick={() => {
            setShowCreate(false);
            setError(null);
          }}
        >
          <form className="xq-modal" onClick={(e) => e.stopPropagation()} onSubmit={createSpace}>
            <div className="xq-modal-head">
              <h3>New space</h3>
              <button
                type="button"
                className="xq-modal-close"
                aria-label="Close"
                onClick={() => {
                  setShowCreate(false);
                  setError(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="xq-kind-row">
              {SPACE_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  className={`xq-kind${createKind === k.id ? " active" : ""}`}
                  onClick={() => {
                    setCreateKind(k.id);
                    setCreateColor(defaultSpaceColor(k.id));
                  }}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <div className="xq-color-block">
              <span className="xq-color-label">Color</span>
              <div className="xq-color-grid">
                {SPACE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`xq-color-swatch${createColor === c ? " active" : ""}`}
                    style={{ background: c }}
                    title={c}
                    aria-label={`Color ${c}`}
                    onClick={() => setCreateColor(c)}
                  />
                ))}
              </div>
            </div>
            <input value={createName} onChange={(e) => setCreateName(e.target.value)} placeholder="Space name" required autoFocus />
            <p className="xq-modal-hint">Fully separate from your other spaces — nothing carries across.</p>
            <button className="xq-primary" type="submit" disabled={busy} style={{ background: createColor }}>
              Create
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
