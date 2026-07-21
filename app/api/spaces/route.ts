import { NextRequest } from "next/server";
import { ensureUser, jsonError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { defaultSpaceColor, isSpaceColor, pickDistinctColor } from "@/lib/space-colors";

export async function GET() {
  try {
    const user = await ensureUser();
    const memberships = await prisma.spaceMember.findMany({
      where: { userId: user.id },
      include: {
        space: {
          include: {
            memberships: { include: { user: true } },
            _count: { select: { tasks: true, events: true, messages: true } },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    });
    return Response.json({
      user,
      spaces: memberships.map((m) => ({
        ...m.space,
        role: m.role,
        members: m.space.memberships.map((mm) => ({
          id: mm.user.id,
          displayName: mm.user.displayName,
          avatarUrl: mm.user.avatarUrl,
          role: mm.role,
        })),
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await ensureUser();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim() || null;
    const kind = ["family", "friends", "work", "clubs"].includes(body.kind) ? body.kind : "family";
    if (!name) return Response.json({ error: "Name required" }, { status: 400 });

    const existing = await prisma.spaceMember.findMany({
      where: { userId: user.id },
      include: { space: { select: { color: true } } },
    });
    const usedColors = existing.map((m) => m.space.color);
    const color = isSpaceColor(body.color) ? body.color : pickDistinctColor(usedColors, kind) || defaultSpaceColor(kind);

    const token = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const include = {
      invites: true as const,
      memberships: { include: { user: true } },
    };
    const memberships = { create: { userId: user.id, role: "owner" as const } };
    const invites = {
      create: {
        token,
        createdById: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      },
    };

    let space;
    try {
      space = await prisma.space.create({
        data: {
          name,
          description,
          kind,
          color,
          createdById: user.id,
          memberships,
          invites,
        },
        include,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const kindMissing = /Unknown argument [`']?kind[`']?/i.test(message) || /column .*kind/i.test(message);
      const colorMissing = /Unknown argument [`']?color[`']?/i.test(message) || /column .*color/i.test(message);
      if (!kindMissing && !colorMissing) throw err;

      const data: {
        name: string;
        description: string | null;
        createdById: string;
        memberships: typeof memberships;
        invites: typeof invites;
        kind?: string;
        color?: string;
      } = {
        name,
        description,
        createdById: user.id,
        memberships,
        invites,
      };
      if (!kindMissing) data.kind = kind;
      if (!colorMissing) data.color = color;

      space = await prisma.space.create({ data, include });
      try {
        if (kindMissing) {
          await prisma.$executeRawUnsafe(`UPDATE "Space" SET kind = $1 WHERE id = $2`, kind, space.id);
          space = { ...space, kind };
        }
        if (colorMissing) {
          await prisma.$executeRawUnsafe(`UPDATE "Space" SET color = $1 WHERE id = $2`, color, space.id);
          space = { ...space, color };
        }
      } catch {
        /* columns may not exist yet; space still created */
      }
    }

    return Response.json({
      space: {
        ...space,
        role: "owner",
        members: space.memberships.map((m) => ({
          id: m.user.id,
          displayName: m.user.displayName,
          avatarUrl: m.user.avatarUrl,
          role: m.role,
        })),
        inviteToken: space.invites[0]?.token,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
