"use client";

import { SignedIn, SignedOut } from "@clerk/nextjs";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import WorkspaceApp from "../../workspace";
import { BrandMark } from "../../brand-mark";

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [spaceName, setSpaceName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/invites/${token}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Invite not found");
        setSpaceName(data.invite.spaceName);
      })
      .catch((e) => setError(e.message));
  }, [token]);

  return (
    <>
      <SignedIn>
        <WorkspaceApp initialInvite={token} />
      </SignedIn>
      <SignedOut>
        <main className="invite-page">
          <div className="invite-card">
            <div className="wordmark">
              <BrandMark className="wordmark-mark" size={22} />Together
            </div>
            <p className="eyebrow">SPACE INVITE</p>
            <h1>{spaceName ? `Join ${spaceName}` : "You’ve been invited to join a shared space."}</h1>
            <p>Sign in or create your Together account to accept this invite and coordinate with the group.</p>
            {error && <p style={{ color: "#a14b2d" }}>{error}</p>}
            <div className="invite-card-actions">
              <Link className="primary-button large" href={`/sign-up?redirect_url=/invite/${token}`}>
                Create account
              </Link>
              <Link className="quiet-button large-quiet" href={`/sign-in?redirect_url=/invite/${token}`}>
                Sign in
              </Link>
            </div>
            <small>Invite code: {token}</small>
          </div>
        </main>
      </SignedOut>
    </>
  );
}
