import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { adminCall } from "@/lib/game/api";

export const Route = createFileRoute("/admin")({ component: Admin });

type Stats = {
  users: number;
  taps: number;
  coins: number;
  claims: number;
  flags: { key: string; enabled: boolean }[];
  recent: { action: string; detail: string; created_at: string }[];
  error?: string;
};

function Admin() {
  const [pin, setPin] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [who, setWho] = useState("");
  const [note, setNote] = useState("");

  async function call(op: string, extra?: { key?: string; enabled?: boolean; publicId?: string }) {
    const res = (await adminCall({ data: { pin, op, ...extra } })) as Stats;
    if (res.error) setNote(res.error);
    else {
      setStats(res);
      setNote("Saved");
    }
  }

  return (
    <main className="shell" style={{ overflow: "auto" }}>
      <div className="scroll" style={{ display: "grid", gap: 10 }}>
        <Link to="/">Back to the hearth</Link>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 36 }}>Keepers</h1>
        <p style={{ color: "var(--color-muted)" }}>Live counts from the database. The pin is checked on the server.</p>
        <input value={pin} type="password" onChange={(e) => setPin(e.target.value)} placeholder="Pin" style={{ height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
        <button type="button" className="btn primary" onClick={() => void call("stats")}>Open the desk</button>
        {note && <p>{note}</p>}
        {stats && (
          <>
            <div className="panel">
              <p className="num">Keepers {stats.users}</p>
              <p className="num">Taps {Math.round(stats.taps)}</p>
              <p className="num">Coins {Math.round(stats.coins)}</p>
              <p className="num">Testnet snapshots {stats.claims}</p>
            </div>
            {stats.flags.map((flag) => (
              <button key={flag.key} type="button" className="btn" onClick={() => void call("flag", { key: flag.key, enabled: !flag.enabled })}>
                {flag.key}: {flag.enabled ? "on" : "off"}
              </button>
            ))}
            <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="CT-id" style={{ height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn" onClick={() => void call("ban", { publicId: who })}>Close hearth</button>
              <button type="button" className="btn" onClick={() => void call("unban", { publicId: who })}>Reopen</button>
            </div>
            {stats.recent.map((row, i) => (
              <p key={`${row.created_at}-${i}`} style={{ color: "var(--color-muted)" }}>{row.action} · {row.detail}</p>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
