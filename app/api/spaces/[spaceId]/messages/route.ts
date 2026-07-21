import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");
    const eventId = searchParams.get("eventId");
    const scope = searchParams.get("scope"); // "space" = general chat only

    const where: {
      spaceId: string;
      taskId?: string | null;
      eventId?: string | null;
    } = { spaceId: params.spaceId };

    if (taskId) where.taskId = taskId;
    else if (eventId) where.eventId = eventId;
    else if (scope === "space") {
      where.taskId = null;
      where.eventId = null;
    }

    const messages = await prisma.message.findMany({
      where,
      include: { author: { select: { id: true, displayName: true, avatarUrl: true } } },
      orderBy: { createdAt: "asc" },
      take: 200,
    });
    return Response.json({ messages });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    const { user } = await requireSpaceMember(params.spaceId);
    const body = await req.json();
    const text = String(body.body || "").trim();
    if (!text) return Response.json({ error: "Message required" }, { status: 400 });

    if (body.taskId) {
      const task = await prisma.task.findFirst({ where: { id: body.taskId, spaceId: params.spaceId } });
      if (!task) throw new Error("NOT_FOUND");
    }
    if (body.eventId) {
      const event = await prisma.event.findFirst({ where: { id: body.eventId, spaceId: params.spaceId } });
      if (!event) throw new Error("NOT_FOUND");
    }

    const message = await prisma.message.create({
      data: {
        spaceId: params.spaceId,
        authorId: user.id,
        body: text,
        taskId: body.taskId || null,
        eventId: body.eventId || null,
      },
      include: { author: { select: { id: true, displayName: true, avatarUrl: true } } },
    });
    return Response.json({ message });
  } catch (error) {
    return jsonError(error);
  }
}
