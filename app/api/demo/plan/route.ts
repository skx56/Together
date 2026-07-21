import { NextResponse } from "next/server";

const plan = {
  mode: "seed",
  space: { id: "moms-week", name: "Mom’s Week", memberCount: 3 },
  summary: "Keep Mom’s week moving gently.",
  continuityScore: 68,
  sources: [
    { id: "source-chat", type: "chat", title: "The family group chat", bodyText: "Tue appointment? I thought it was Wednesday. Also plumber is coming Tuesday afternoon." },
    { id: "source-clinic", type: "note", title: "Appointment details", bodyText: "Please bring Mom's insurance card. Appointment: Tuesday, 10:30 AM." },
    { id: "source-rohan", type: "transcript", title: "Rohan's message", bodyText: "I can pick up the prescription, but I need to know what time works." },
  ],
  events: [
    { id: "event-clinic", title: "Mom’s clinic appointment", detail: "Bring her insurance card", time: "10:30 AM", owner: "Priya", status: "confirmed", sourceIds: ["source-clinic"] },
    { id: "event-plumber", title: "Plumber visit", detail: "Time still needs confirming", time: "Afternoon", owner: null, status: "needs_confirmation", sourceIds: ["source-chat"] },
  ],
  tasks: [
    { id: "task-insurance", title: "Put Mom’s insurance card in her bag", owner: "Priya", status: "ready", sourceIds: ["source-clinic"] },
    { id: "task-rx", title: "Confirm when Rohan can pick up the prescription", owner: "Rohan", status: "blocked", missingInfo: "A pickup time", sourceIds: ["source-rohan"] },
  ],
  conflicts: [
    { id: "conflict-date", title: "Is the appointment Tuesday or Wednesday?", explanation: "Clinic instructions say Tuesday at 10:30. The family chat mentions Wednesday.", severity: "urgent", status: "open", sourceIds: ["source-chat", "source-clinic"] },
  ],
};

export function GET() {
  return NextResponse.json(plan, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
  });
}
