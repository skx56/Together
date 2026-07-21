import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { notifyAssigneeOfTask } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: { spaceId: string; taskId: string } }) {
  try {
    const { user } = await requireSpaceMember(params.spaceId);
    const existing = await prisma.task.findFirst({
      where: { id: params.taskId, spaceId: params.spaceId },
      select: { assigneeId: true, title: true, dueAt: true },
    });
    if (!existing) throw new Error("NOT_FOUND");

    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (typeof body.title === "string") data.title = body.title.trim();
    if (typeof body.detail === "string") data.detail = body.detail.trim() || null;
    if (Array.isArray(body.tags)) data.tags = body.tags.slice(0, 6);
    if (body.status === "ready" || body.status === "blocked" || body.status === "done") data.status = body.status;
    if (body.dueAt === null) data.dueAt = null;
    else if (body.dueAt) data.dueAt = new Date(body.dueAt);
    if (body.assigneeId !== undefined) data.assigneeId = body.assigneeId || null;

    const task = await prisma.task.update({
      where: { id: params.taskId },
      data,
      include: {
        assignee: { select: { id: true, displayName: true } },
        createdBy: { select: { id: true, displayName: true } },
        _count: { select: { messages: true } },
      },
    });
    if (task.spaceId !== params.spaceId) throw new Error("NOT_FOUND");

    if (body.assigneeId !== undefined) {
      await notifyAssigneeOfTask({
        assigneeId: task.assigneeId,
        previousAssigneeId: existing.assigneeId,
        assignerId: user.id,
        assignerName: user.displayName,
        taskTitle: task.title,
        dueAt: task.dueAt,
        spaceId: params.spaceId,
        getUser: (id) => prisma.user.findUnique({ where: { id }, select: { email: true, displayName: true } }),
        getSpaceName: async (id) => {
          const space = await prisma.space.findUnique({ where: { id }, select: { name: true } });
          return space?.name || "Space";
        },
      });
    }

    return Response.json({ task });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { spaceId: string; taskId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const task = await prisma.task.findFirst({ where: { id: params.taskId, spaceId: params.spaceId } });
    if (!task) throw new Error("NOT_FOUND");
    await prisma.task.delete({ where: { id: params.taskId } });
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
