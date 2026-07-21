import { NextRequest } from "next/server";
import { ensureUser, jsonError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: { token: string } }) {
  try {
    const invite = await prisma.invite.findUnique({
      where: { token: params.token },
      include: { space: true },
    });
    if (!invite || invite.revokedAt || invite.expiresAt < new Date()) throw new Error("NOT_FOUND");
    return Response.json({
      invite: {
        token: invite.token,
        spaceName: invite.space.name,
        spaceDescription: invite.space.description,
        expiresAt: invite.expiresAt,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(_: NextRequest, { params }: { params: { token: string } }) {
  try {
    const user = await ensureUser();
    const invite = await prisma.invite.findUnique({ where: { token: params.token } });
    if (!invite || invite.revokedAt || invite.expiresAt < new Date()) throw new Error("NOT_FOUND");
    if (invite.useCount >= invite.maxUses) return Response.json({ error: "Invite exhausted" }, { status: 400 });

    const existing = await prisma.spaceMember.findUnique({
      where: { spaceId_userId: { spaceId: invite.spaceId, userId: user.id } },
    });

    if (existing) {
      // Already in the space — idempotent success, do not burn another invite use.
      return Response.json({ spaceId: invite.spaceId, alreadyMember: true });
    }

    try {
      await prisma.$transaction([
        prisma.spaceMember.create({
          data: { spaceId: invite.spaceId, userId: user.id, role: "member" },
        }),
        prisma.invite.update({
          where: { id: invite.id },
          data: { useCount: { increment: 1 } },
        }),
      ]);
    } catch (err) {
      // Race: another request created the membership first.
      const code = typeof err === "object" && err && "code" in err ? String((err as { code: string }).code) : "";
      if (code === "P2002") {
        return Response.json({ spaceId: invite.spaceId, alreadyMember: true });
      }
      throw err;
    }

    return Response.json({ spaceId: invite.spaceId });
  } catch (error) {
    return jsonError(error);
  }
}
