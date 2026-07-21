import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { parseCapture } from "@/lib/capture";
import { prisma } from "@/lib/prisma";

function combineDateTime(date: string, time: string | null, allDay: boolean) {
  const [y, m, d] = date.split("-").map(Number);
  if (allDay || !time) return new Date(y, m - 1, d, 9, 0, 0, 0);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0);
}

export async function POST(req: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    const { user } = await requireSpaceMember(params.spaceId);
    const body = await req.json();
    const text = String(body.text || body.title || "").trim();
    if (!text) return Response.json({ error: "Title required" }, { status: 400 });

    // Structured Google-Calendar-style capture
    if (body.kind === "task" || body.kind === "event") {
      const allDay = Boolean(body.allDay);
      const date = String(body.date || "").trim();
      const time = body.time ? String(body.time) : null;
      if (!date) return Response.json({ error: "Date required" }, { status: 400 });
      const when = combineDateTime(date, time, allDay);

      if (body.kind === "event") {
        const event = await prisma.event.create({
          data: {
            spaceId: params.spaceId,
            title: text,
            detail: allDay ? "All day" : null,
            startAt: when,
            createdById: user.id,
          },
        });
        return Response.json({ kind: "event", event });
      }

      const task = await prisma.task.create({
        data: {
          spaceId: params.spaceId,
          title: text,
          dueAt: when,
          createdById: user.id,
        },
        include: { _count: { select: { messages: true } } },
      });
      return Response.json({ kind: "task", task });
    }

    // Fallback: free-text heuristics
    const parsed = parseCapture(text);
    if (parsed.kind === "event") {
      const event = await prisma.event.create({
        data: {
          spaceId: params.spaceId,
          title: parsed.title,
          startAt: parsed.startAt,
          createdById: user.id,
        },
      });
      return Response.json({ kind: "event", event });
    }

    const task = await prisma.task.create({
      data: {
        spaceId: params.spaceId,
        title: parsed.title,
        dueAt: parsed.dueAt,
        createdById: user.id,
      },
      include: { _count: { select: { messages: true } } },
    });
    return Response.json({ kind: "task", task });
  } catch (error) {
    return jsonError(error);
  }
}
