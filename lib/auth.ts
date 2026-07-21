import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "./prisma";

export async function requireClerkId() {
  const { userId } = await auth();
  if (!userId) throw new Error("UNAUTHORIZED");
  return userId;
}

export async function ensureUser() {
  const clerkId = await requireClerkId();
  const clerkUser = await currentUser();
  const displayName =
    clerkUser?.fullName ||
    clerkUser?.firstName ||
    clerkUser?.username ||
    clerkUser?.primaryEmailAddress?.emailAddress ||
    "Member";
  const email = clerkUser?.primaryEmailAddress?.emailAddress ?? null;
  const avatarUrl = clerkUser?.imageUrl ?? null;

  return prisma.user.upsert({
    where: { clerkId },
    update: { displayName, email, avatarUrl },
    create: { clerkId, displayName, email, avatarUrl },
  });
}

export async function requireSpaceMember(spaceId: string) {
  const user = await ensureUser();
  const membership = await prisma.spaceMember.findUnique({
    where: { spaceId_userId: { spaceId, userId: user.id } },
  });
  if (!membership) throw new Error("FORBIDDEN");
  return { user, membership };
}

export function jsonError(error: unknown, fallback = "Something went wrong") {
  const message = error instanceof Error ? error.message : fallback;
  if (message === "UNAUTHORIZED") return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (message === "FORBIDDEN") return Response.json({ error: "Forbidden" }, { status: 403 });
  if (message === "NOT_FOUND") return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ error: message || fallback }, { status: 400 });
}
