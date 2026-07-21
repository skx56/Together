import { NextRequest } from "next/server";
import { ensureUser, jsonError, requireSpaceMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    await requireSpaceMember(params.spaceId);
    const space = await prisma.space.findUnique({
      where: { id: params.spaceId },
      include: {
        memberships: { include: { user: true } },
        invites: { where: { revokedAt: null }, orderBy: { expiresAt: "desc" }, take: 1 },
      },
    });
    if (!space) throw new Error("NOT_FOUND");
    return Response.json({
      space: {
        ...space,
        members: space.memberships.map((m) => ({
          id: m.user.id,
          displayName: m.user.displayName,
          avatarUrl: m.user.avatarUrl,
          role: m.role,
        })),
        inviteToken: space.invites[0]?.token ?? null,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    const { membership } = await requireSpaceMember(params.spaceId);
    if (membership.role !== "owner") throw new Error("FORBIDDEN");
    const body = await req.json();
    const data: { name?: string; description?: string | null } = {};
    if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
    if (typeof body.description === "string") data.description = body.description.trim() || null;
    const space = await prisma.space.update({ where: { id: params.spaceId }, data });
    return Response.json({ space });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest, { params }: { params: { spaceId: string } }) {
  // create invite
  try {
    const { user, membership } = await requireSpaceMember(params.spaceId);
    if (membership.role !== "owner") throw new Error("FORBIDDEN");
    const token = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const invite = await prisma.invite.create({
      data: {
        spaceId: params.spaceId,
        token,
        createdById: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      },
    });
    return Response.json({ invite });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { spaceId: string } }) {
  try {
    const { membership } = await requireSpaceMember(params.spaceId);
    if (membership.role !== "owner") throw new Error("FORBIDDEN");
    const space = await prisma.space.findUnique({ where: { id: params.spaceId } });
    if (!space) throw new Error("NOT_FOUND");
    await prisma.space.delete({ where: { id: params.spaceId } });
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
