import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { notifyAssigneeOfTask } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const tasks = await prisma.task.findMany({
      where: { spaceId: params.spaceId },
      include: {
        assignee: { select: { id: true, displayName: true } },
        createdBy: { select: { id: true, displayName: true } },
        _count: { select: { messages: true } },
      },
      orderBy: [{ status: "asc" }, { dueAt: "asc" }, { createdAt: "desc" }],
    });
    return Response.json({ tasks });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    const { user } = await requireSpaceMember(params.spaceId);
    const body = await req.json();
    const title = String(body.title || "").trim();
    if (!title) return Response.json({ error: "Title required" }, { status: 400 });

    const task = await prisma.task.create({
      data: {
        spaceId: params.spaceId,
        title,
        detail: body.detail ? String(body.detail) : null,
        tags: Array.isArray(body.tags) ? body.tags.slice(0, 6) : undefined,
        dueAt: body.dueAt ? new Date(body.dueAt) : null,
        assigneeId: body.assigneeId || null,
        priority: body.priority || "medium",
        createdById: user.id,
      },
      include: {
        assignee: { select: { id: true, displayName: true } },
        createdBy: { select: { id: true, displayName: true } },
        _count: { select: { messages: true } },
      },
    });

    await notifyAssigneeOfTask({
      assigneeId: task.assigneeId,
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

    return Response.json({ task });
  } catch (error) {
    return jsonError(error);
  }
}
