import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_: NextRequest, { params }: { params: { spaceId: string; eventId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const event = await prisma.event.findFirst({ where: { id: params.eventId, spaceId: params.spaceId } });
    if (!event) throw new Error("NOT_FOUND");
    await prisma.event.delete({ where: { id: params.eventId } });
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
