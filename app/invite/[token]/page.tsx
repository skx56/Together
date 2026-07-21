import Link from "next/link";

export default function InvitePage({ params }: { params: { token: string } }) {
  return <main className="invite-page"><div className="invite-card"><div className="wordmark"><span className="wordmark-mark">+</span>Together</div><p className="eyebrow">SPACE INVITE</p><h1>You’ve been invited to join a shared space.</h1><p>Sign in or create your Together account to accept this invite and coordinate with the group.</p><div className="invite-card-actions"><Link className="primary-button large" href={`/sign-up?invite=${params.token}`}>Create account</Link><Link className="quiet-button large-quiet" href={`/sign-in?invite=${params.token}`}>Sign in</Link></div><small>Invite code: {params.token}</small></div></main>;
}
