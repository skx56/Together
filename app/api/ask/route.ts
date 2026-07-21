import { NextRequest } from "next/server";
import { ensureUser, jsonError, requireSpaceMember } from "@/lib/auth";
import { matchMember, matchSpace, parseAsk } from "@/lib/ask";
import { notifyAssigneeOfTask } from "@/lib/email";
import { formatWhen } from "@/lib/time";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const user = await ensureUser();
    const body = await req.json();
    const text = String(body.text || "").trim();
    const currentSpaceId = String(body.spaceId || "").trim();
    const timeZone = String(body.timeZone || "UTC").trim() || "UTC";
    if (!text) return Response.json({ error: "Say what you want Together to add." }, { status: 400 });
    if (!currentSpaceId) return Response.json({ error: "spaceId required" }, { status: 400 });

    await requireSpaceMember(currentSpaceId);

    const memberships = await prisma.spaceMember.findMany({
      where: { userId: user.id },
      include: {
        space: {
          include: {
            memberships: { include: { user: { select: { id: true, displayName: true } } } },
          },
        },
      },
    });

    const spaces = memberships.map((m) => ({ id: m.space.id, name: m.space.name }));
    const members = memberships.flatMap((m) =>
      m.space.memberships.map((mm) => ({
        id: mm.user.id,
        displayName: mm.user.displayName,
        spaceId: m.space.id,
      })),
    );

    const intent = await parseAsk(text, {
      spaces,
      members,
      currentSpaceId,
      nowIso: new Date().toISOString(),
      timeZone,
    });

    const named = matchSpace(intent.spaceHint, spaces);
    const space = named || spaces.find((s) => s.id === currentSpaceId);
    if (!space) return Response.json({ error: "No space found for that." }, { status: 404 });

    await requireSpaceMember(space.id);

    const spaceMembers = members
      .filter((m) => m.spaceId === space.id)
      .map((m) => ({ id: m.id, displayName: m.displayName }));
    const assignee = matchMember(intent.assigneeHint, spaceMembers);
    const when = intent.dueAt || null;

    const task = await prisma.task.create({
      data: {
        spaceId: space.id,
        title: intent.title,
        detail: intent.detail,
        dueAt: when,
        assigneeId: assignee?.id || null,
        createdById: user.id,
        tags: intent.kind === "event" ? ["trip"] : ["home"],
      },
      include: {
        assignee: { select: { id: true, displayName: true } },
        createdBy: { select: { id: true, displayName: true } },
        _count: { select: { messages: true } },
      },
    });

    let event = null;
    if (intent.kind === "event") {
      event = await prisma.event.create({
        data: {
          spaceId: space.id,
          title: intent.title,
          detail: intent.detail,
          startAt: when || new Date(Date.now() + 1000 * 60 * 60),
          createdById: user.id,
        },
      });
    }

    await notifyAssigneeOfTask({
      assigneeId: task.assigneeId,
      assignerId: user.id,
      assignerName: user.displayName,
      taskTitle: task.title,
      dueAt: task.dueAt,
      spaceId: space.id,
      getUser: (id) => prisma.user.findUnique({ where: { id }, select: { email: true, displayName: true } }),
      getSpaceName: async () => space.name,
    });

    const who = task.assignee ? ` for ${task.assignee.displayName}` : "";
    const whenLabel = task.dueAt
      ? ` · ${event ? "at" : "due"} ${formatWhen(task.dueAt, timeZone)}`
      : "";
    const kindLabel = event ? "event" : "task";
    return Response.json({
      ok: true,
      kind: event ? "event" : "task",
      space: { id: space.id, name: space.name },
      intent,
      task,
      event,
      reply: `Added ${kindLabel} “${task.title}” in ${space.name}${who}${whenLabel}. It’s on Home for this space.`,
    });
  } catch (error) {
    return jsonError(error);
  }
}
