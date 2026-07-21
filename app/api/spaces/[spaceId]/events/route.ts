import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const events = await prisma.event.findMany({
      where: { spaceId: params.spaceId },
      include: {
        createdBy: { select: { id: true, displayName: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { startAt: "asc" },
    });
    return Response.json({ events });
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
    if (!body.startAt) return Response.json({ error: "startAt required" }, { status: 400 });

    const event = await prisma.event.create({
      data: {
        spaceId: params.spaceId,
        title,
        detail: body.detail ? String(body.detail) : null,
        startAt: new Date(body.startAt),
        endAt: body.endAt ? new Date(body.endAt) : null,
        createdById: user.id,
      },
      include: {
        createdBy: { select: { id: true, displayName: true } },
        _count: { select: { messages: true } },
      },
    });
    return Response.json({ event });
  } catch (error) {
    return jsonError(error);
  }
}
