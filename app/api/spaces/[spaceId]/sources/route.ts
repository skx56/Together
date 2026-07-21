import { NextRequest } from "next/server";
import { jsonError, requireSpaceMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const sources = await prisma.source.findMany({
      where: { spaceId: params.spaceId },
      include: { createdBy: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
    });
    return Response.json({ sources });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    const { user } = await requireSpaceMember(params.spaceId);
    const body = await req.json();
    const title = String(body.title || "").trim();
    const bodyText = String(body.bodyText || body.detail || "").trim();
    if (!title || !bodyText) return Response.json({ error: "Title and body required" }, { status: 400 });

    const source = await prisma.source.create({
      data: {
        spaceId: params.spaceId,
        title,
        bodyText,
        type: "note",
        createdById: user.id,
      },
      include: { createdBy: { select: { id: true, displayName: true } } },
    });
    return Response.json({ source });
  } catch (error) {
    return jsonError(error);
  }
}
