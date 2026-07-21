import { formatWhen } from "./time";

type AssignmentMail = {
  to: string;
  assigneeName: string;
  assignerName: string;
  taskTitle: string;
  dueAt?: Date | string | null;
  spaceName: string;
  appUrl?: string;
};

/**
 * Free-tier email via Resend (3,000/mo, 100/day).
 * Set RESEND_API_KEY. Optional EMAIL_FROM (defaults to onboarding@resend.dev for testing).
 */
export async function sendTaskAssignmentEmail(mail: AssignmentMail): Promise<{ ok: boolean; skipped?: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, skipped: "RESEND_API_KEY not set" };
  if (!mail.to) return { ok: false, skipped: "No recipient email" };

  const from = process.env.EMAIL_FROM || "Together <onboarding@resend.dev>";
  const when = mail.dueAt ? formatWhen(mail.dueAt) : "No time set";
  const link = mail.appUrl || process.env.NEXT_PUBLIC_APP_URL || "https://together.app";
  const subject = `Assigned: ${mail.taskTitle} · ${mail.spaceName}`;
  const text = [
    `Hi ${mail.assigneeName},`,
    ``,
    `${mail.assignerName} assigned you a task in Together.`,
    ``,
    `Task: ${mail.taskTitle}`,
    `When: ${when}`,
    `Space: ${mail.spaceName}`,
    ``,
    `Open Together: ${link}`,
    ``,
    `— Together`,
  ].join("\n");

  const html = `
    <div style="font-family:Georgia,serif;line-height:1.5;color:#1c1b19;max-width:520px">
      <p style="margin:0 0 12px">Hi ${escapeHtml(mail.assigneeName)},</p>
      <p style="margin:0 0 16px"><strong>${escapeHtml(mail.assignerName)}</strong> assigned you a task in Together.</p>
      <div style="background:#f5faf6;border:1px solid #d5e5d8;border-radius:14px;padding:16px 18px;margin:0 0 18px">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#6f6a63">Task</p>
        <p style="margin:0 0 14px;font-size:22px;font-weight:700">${escapeHtml(mail.taskTitle)}</p>
        <p style="margin:0 0 4px"><strong>When:</strong> ${escapeHtml(when)}</p>
        <p style="margin:0"><strong>Space:</strong> ${escapeHtml(mail.spaceName)}</p>
      </div>
      <p style="margin:0"><a href="${escapeHtml(link)}" style="color:#2f5d50;font-weight:700">Open in Together</a></p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [mail.to],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      const err = await res.text();
      console.error("[email] Resend failed", res.status, err);
      return { ok: false, skipped: `Resend ${res.status}` };
    }
    return { ok: true };
  } catch (e) {
    console.error("[email] send failed", e);
    return { ok: false, skipped: "network" };
  }
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function notifyAssigneeOfTask(opts: {
  assigneeId: string | null | undefined;
  previousAssigneeId?: string | null;
  assignerId?: string | null;
  assignerName: string;
  taskTitle: string;
  dueAt?: Date | string | null;
  spaceId: string;
  getUser: (id: string) => Promise<{ email: string | null; displayName: string } | null>;
  getSpaceName: (id: string) => Promise<string>;
}) {
  if (!opts.assigneeId) return;
  if (opts.previousAssigneeId && opts.previousAssigneeId === opts.assigneeId) return;
  if (opts.assignerId && opts.assignerId === opts.assigneeId) return;

  const [assignee, spaceName] = await Promise.all([
    opts.getUser(opts.assigneeId),
    opts.getSpaceName(opts.spaceId),
  ]);
  if (!assignee?.email) return;

  await sendTaskAssignmentEmail({
    to: assignee.email,
    assigneeName: assignee.displayName,
    assignerName: opts.assignerName,
    taskTitle: opts.taskTitle,
    dueAt: opts.dueAt,
    spaceName,
  });
}
