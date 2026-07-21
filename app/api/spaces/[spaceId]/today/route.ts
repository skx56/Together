import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const [tasks, events] = await Promise.all([
      prisma.task.findMany({
        where: {
          spaceId: params.spaceId,
          status: { not: "done" },
          OR: [{ dueAt: { lt: end } }, { dueAt: null }],
        },
        include: {
          assignee: { select: { id: true, displayName: true } },
          _count: { select: { messages: true } },
        },
        orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
        take: 40,
      }),
      prisma.event.findMany({
        where: {
          spaceId: params.spaceId,
          startAt: { gte: start, lt: end },
        },
        include: { createdBy: { select: { id: true, displayName: true } } },
        orderBy: { startAt: "asc" },
      }),
    ]);

    return Response.json({ tasks, events, day: start.toISOString() });
  } catch (error) {
    return jsonError(error);
  }
}
