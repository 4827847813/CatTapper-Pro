import { createFileRoute } from "@tanstack/react-router";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  return (
    <main className="shell" style={{ minHeight: "100dvh" }}>
      <div className="scroll" style={{ display: "grid", alignContent: "center", gap: 16 }}>
        <p className="font-display text-3xl" style={{ fontFamily: "var(--font-display)" }}>
          CatTapper
        </p>
        <p style={{ color: "var(--color-muted)" }}>Sign in to keep the hearth.</p>
        {authEnabled ? (
          GROK_PROVIDERS.map((p) => (
            <button key={p.providerId} type="button" className="btn primary" onClick={() => signIn(p.providerId, { callbackURL: "/" })}>
              Continue with {p.label}
            </button>
          ))
        ) : (
          <p>Sign-in is disabled.</p>
        )}
      </div>
    </main>
  );
}
