import { useEffect, useRef, useState } from "react";
import { MINIGAMES } from "@/lib/game/catalog";

const QUIZ_A = [
  ["What do points record?", ["Play", "A salary", "A token price"], 0],
  ["Who leans toward income?", ["Owls", "Cats", "Nobody"], 1],
  ["A long absence does what to a pet?", ["Deletes it", "Lowers mood, never below a floor", "Resets the city"], 1],
  ["Where do coins live?", ["The browser only", "The server save", "A seed phrase"], 1],
  ["Gifts of fish change airdrop points?", ["Yes, always", "No", "Only on Sunday"], 1],
] as const;

const QUIZ_B = [
  ["Dogs in a bout lean toward", ["Research", "The strike", "The market stall"], 1],
  ["Merge needs", ["Two matching animals", "A wallet", "A clan"], 0],
  ["Offline income is capped at", ["Eight hours", "A year", "One tap"], 0],
  ["Safer chat hides", ["The tap", "World chat", "Your own coins"], 1],
  ["The first building in the story is", ["A star dock", "A den", "A reactor"], 1],
] as const;

export function MiniGame({
  id,
  onFinish,
  onClose,
}: {
  id: string;
  onFinish: (score: number, ms: number) => void;
  onClose: () => void;
}) {
  const def = MINIGAMES.find((g) => g.id === id) ?? MINIGAMES[0];
  const started = useRef(performance.now());
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const finish = (n: number) => {
    if (done) return;
    setDone(true);
    setScore(n);
    onFinish(n, performance.now() - started.current);
  };

  return (
    <div className="scroll" style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{def.name}</h2>
          <p style={{ color: "var(--color-muted)", fontSize: 14 }}>{def.how}</p>
        </div>
        <button type="button" className="btn" onClick={onClose}>
          Close
        </button>
      </div>
      {id === "runner" && <Runner onEnd={finish} />}
      {id === "racing" && <Gate onEnd={finish} />}
      {id === "flight" && <Flight onEnd={finish} />}
      {id === "minimerge" && <MiniMerge onEnd={finish} />}
      {id === "fishing" && <Cast onEnd={finish} />}
      {id === "memory" && <Memory onEnd={finish} />}
      {id === "puzzle" && <Slide onEnd={finish} />}
      {id === "adventure" && <Forks onEnd={finish} />}
      {id === "academy" && <Quiz bank={QUIZ_A} onEnd={finish} />}
      {id === "quiz" && <Quiz bank={QUIZ_B} onEnd={finish} />}
      {id === "football" && <Bar goal={0.62} onEnd={finish} />}
      {id === "basketball" && <Bar goal={0.48} onEnd={finish} />}
      {id === "space" && <Drift onEnd={finish} />}
      {id === "defense" && <Defense onEnd={finish} />}
      {id === "treasure" && <Hunt onEnd={finish} />}
      {id === "farm" && <Farm onEnd={finish} />}
      {id === "jump" && <Hop onEnd={finish} />}
      {id === "detective" && <Case onEnd={finish} />}
      {id === "tower" && <Stack onEnd={finish} />}
      {id === "boss" && <Boss onEnd={finish} />}
      {done && <p className="num">Score {score}. Reward is settled on the server.</p>}
    </div>
  );
}

function Runner({ onEnd }: { onEnd: (n: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const jump = useRef(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let y = 120;
    let vy = 0;
    let x = 0;
    let dead = false;
    const blocks = [420, 680, 940];
    let raf = 0;
    const step = () => {
      x += 4;
      if (jump.current && y >= 120) vy = -8.5;
      jump.current = false;
      vy += 0.35;
      y = Math.min(120, y + vy);
      for (const b of blocks) {
        const bx = b - (x % 900);
        if (bx < 70 && bx > 30 && y > 90) dead = true;
      }
      ctx.clearRect(0, 0, 320, 180);
      ctx.fillStyle = "#1a201c";
      ctx.fillRect(0, 150, 320, 8);
      ctx.fillStyle = "#d7e0cf";
      ctx.beginPath();
      ctx.ellipse(48, y, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c4a484";
      for (const b of blocks) {
        const bx = ((b - x) % 900 + 900) % 900;
        ctx.fillRect(bx, 128, 18, 22);
      }
      if (dead || x > 2400) {
        onEnd(Math.floor(x / 10));
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onEnd]);
  return (
    <button type="button" className="panel" style={{ padding: 8 }} onPointerDown={() => (jump.current = true)}>
      <canvas ref={ref} width={320} height={180} style={{ width: "100%" }} />
    </button>
  );
}

function Gate({ onEnd }: { onEnd: (n: number) => void }) {
  const [t, setT] = useState(0);
  const [hits, setHits] = useState(0);
  const [left, setLeft] = useState(8);
  useEffect(() => {
    const id = window.setInterval(() => setT((n) => n + 1), 40);
    return () => window.clearInterval(id);
  }, []);
  const pos = (Math.sin(t / 10) + 1) / 2;
  const tap = () => {
    const next = left - 1;
    const good = pos > 0.42 && pos < 0.58;
    const h = hits + (good ? 1 : 0);
    setHits(h);
    setLeft(next);
    if (next <= 0) onEnd(h * 25);
  };
  return (
    <button type="button" className="panel" onClick={tap} style={{ height: 120, position: "relative" }}>
      <span style={{ position: "absolute", left: `${pos * 80 + 8}%`, top: 48, width: 12, height: 24, background: "var(--color-accent)" }} />
      <span style={{ position: "absolute", left: "42%", top: 40, bottom: 40, width: "16%", border: "1px solid var(--color-clay)" }} />
    </button>
  );
}

function Flight({ onEnd }: { onEnd: (n: number) => void }) {
  const y = useRef(80);
  const vy = useRef(0);
  const [pos, setPos] = useState(80);
  const [dist, setDist] = useState(0);
  const hold = useRef(false);
  useEffect(() => {
    const id = window.setInterval(() => {
      vy.current += hold.current ? -0.45 : 0.28;
      y.current = Math.max(10, Math.min(150, y.current + vy.current));
      setPos(y.current);
      setDist((d) => {
        const n = d + 1;
        if (y.current < 16 || y.current > 146 || n > 200) onEnd(n);
        return n;
      });
    }, 40);
    return () => window.clearInterval(id);
  }, [onEnd]);
  return (
    <button
      type="button"
      className="panel"
      style={{ height: 200, position: "relative" }}
      onPointerDown={() => (hold.current = true)}
      onPointerUp={() => (hold.current = false)}
      onPointerLeave={() => (hold.current = false)}
    >
      <span style={{ position: "absolute", left: 40, top: pos, width: 28, height: 12, borderRadius: 8, background: "var(--color-accent)" }} />
    </button>
  );
}

function MiniMerge({ onEnd }: { onEnd: (n: number) => void }) {
  const [tiles, setTiles] = useState(() => shuffle([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]));
  const [sel, setSel] = useState<number | null>(null);
  const [merges, setMerges] = useState(0);
  const tap = (i: number) => {
    if (tiles[i] === 0) return;
    if (sel === null) {
      setSel(i);
      return;
    }
    if (sel !== i && tiles[sel] === tiles[i]) {
      const next = tiles.slice();
      next[sel] = 0;
      next[i] = 0;
      const m = merges + 1;
      setMerges(m);
      setTiles(next);
      if (m >= 6) onEnd(120);
    }
    setSel(null);
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
      {tiles.map((n, i) => (
        <button key={i} type="button" className="btn" style={{ height: 56, background: sel === i ? "var(--color-accent)" : undefined, color: sel === i ? "var(--color-accent-ink)" : undefined }} onClick={() => tap(i)}>
          {n || ""}
        </button>
      ))}
    </div>
  );
}

function Cast({ onEnd }: { onEnd: (n: number) => void }) {
  const [t, setT] = useState(0);
  const [casts, setCasts] = useState(0);
  const [hits, setHits] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setT((n) => n + 1), 30);
    return () => window.clearInterval(id);
  }, []);
  const pos = (Math.sin(t / 6) + 1) / 2;
  return (
    <button
      type="button"
      className="panel"
      style={{ height: 90, position: "relative" }}
      onClick={() => {
        const good = pos > 0.45 && pos < 0.62;
        const h = hits + (good ? 1 : 0);
        const c = casts + 1;
        setHits(h);
        setCasts(c);
        if (c >= 5) onEnd(h * 30);
      }}
    >
      <span style={{ position: "absolute", left: `${pos * 84}%`, top: 32, width: 14, height: 14, borderRadius: 99, background: "var(--color-clay)" }} />
      <span style={{ position: "absolute", left: "45%", width: "17%", top: 24, bottom: 24, border: "1px solid var(--color-good)" }} />
    </button>
  );
}

function Memory({ onEnd }: { onEnd: (n: number) => void }) {
  const deck = useRef(shuffle([1, 1, 2, 2, 3, 3, 4, 4]));
  const [up, setUp] = useState<number[]>([]);
  const [gone, setGone] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const flip = (i: number) => {
    if (gone.includes(i) || up.includes(i) || up.length === 2) return;
    const next = [...up, i];
    setUp(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      window.setTimeout(() => {
        if (deck.current[next[0]] === deck.current[next[1]]) {
          const g = [...gone, ...next];
          setGone(g);
          if (g.length === 8) onEnd(Math.max(20, 160 - moves * 8));
        }
        setUp([]);
      }, 350);
    }
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
      {deck.current.map((_, i) => (
        <button key={i} type="button" className="btn" style={{ height: 56 }} onClick={() => flip(i)}>
          {gone.includes(i) || up.includes(i) ? deck.current[i] : "·"}
        </button>
      ))}
    </div>
  );
}

function Slide({ onEnd }: { onEnd: (n: number) => void }) {
  const [tiles, setTiles] = useState([1, 2, 3, 4, 5, 6, 0, 7, 8]);
  const [moves, setMoves] = useState(0);
  const tap = (i: number) => {
    const gap = tiles.indexOf(0);
    const near = [i - 1, i + 1, i - 3, i + 3].includes(gap) && !(i % 3 === 0 && gap === i - 1) && !(gap % 3 === 0 && i === gap - 1);
    if (!near) return;
    const next = tiles.slice();
    [next[i], next[gap]] = [next[gap], next[i]];
    setTiles(next);
    const m = moves + 1;
    setMoves(m);
    if (next.slice(0, 8).every((n, idx) => n === idx + 1)) onEnd(Math.max(30, 180 - m));
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, maxWidth: 240 }}>
      {tiles.map((n, i) => (
        <button key={i} type="button" className="btn" style={{ height: 56 }} onClick={() => tap(i)}>
          {n || ""}
        </button>
      ))}
    </div>
  );
}

function Forks({ onEnd }: { onEnd: (n: number) => void }) {
  const steps = [
    ["The harbor road is flooded. You", ["Take the chalk path", "Swim the crates", "Wait in the stall"], 0],
    ["A citizen drops a parcel. You", ["Return it", "Sell the string", "Ignore it"], 0],
    ["The owl says the short door is wrong. You", ["Take the long stair", "Force the door", "Go home without looking"], 0],
  ] as const;
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  if (i >= steps.length) return <p>Path closed.</p>;
  const step = steps[i];
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <p>{step[0]}</p>
      {step[1].map((label, idx) => (
        <button
          key={label}
          type="button"
          className="btn"
          onClick={() => {
            const s = score + (idx === step[2] ? 40 : 5);
            if (i === steps.length - 1) onEnd(s);
            else {
              setScore(s);
              setI(i + 1);
            }
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Quiz({ bank, onEnd }: { bank: readonly (readonly [string, readonly string[], number])[]; onEnd: (n: number) => void }) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const row = bank[i];
  if (!row) return null;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <p>{row[0]}</p>
      {row[1].map((label, idx) => (
        <button
          key={label}
          type="button"
          className="btn"
          onClick={() => {
            const s = score + (idx === row[2] ? 30 : 0);
            if (i === bank.length - 1) onEnd(s);
            else {
              setScore(s);
              setI(i + 1);
            }
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Bar({ goal, onEnd }: { goal: number; onEnd: (n: number) => void }) {
  const [t, setT] = useState(0);
  const [shots, setShots] = useState(0);
  const [hits, setHits] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setT((n) => n + 1), 25);
    return () => window.clearInterval(id);
  }, []);
  const pos = (Math.sin(t / 7) + 1) / 2;
  return (
    <button
      type="button"
      className="panel"
      style={{ height: 80, position: "relative" }}
      onClick={() => {
        const good = Math.abs(pos - goal) < 0.08;
        const h = hits + (good ? 1 : 0);
        const s = shots + 1;
        setHits(h);
        setShots(s);
        if (s >= 5) onEnd(h * 28);
      }}
    >
      <span style={{ position: "absolute", left: `${pos * 86}%`, top: 28, width: 10, height: 24, background: "var(--color-ink)" }} />
      <span style={{ position: "absolute", left: `${goal * 86}%`, top: 20, width: 4, height: 40, background: "var(--color-clay)" }} />
    </button>
  );
}

function Drift({ onEnd }: { onEnd: (n: number) => void }) {
  const pos = useRef({ x: 140, y: 90 });
  const [p, setP] = useState(pos.current);
  const rocks = useRef([{ x: 40, y: 0 }, { x: 200, y: -40 }, { x: 100, y: -80 }]);
  const life = useRef(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      life.current += 1;
      rocks.current = rocks.current.map((r) => ({ x: r.x, y: r.y + 6 }));
      if (rocks.current.some((r) => Math.abs(r.x - pos.current.x) < 22 && Math.abs(r.y - pos.current.y) < 18)) {
        onEnd(life.current);
        return;
      }
      rocks.current = rocks.current.map((r) => (r.y > 180 ? { x: 20 + Math.random() * 240, y: -20 } : r));
      if (life.current > 180) onEnd(180);
      setP({ ...pos.current });
    }, 40);
    return () => window.clearInterval(id);
  }, [onEnd]);
  return (
    <div
      className="panel"
      style={{ height: 200, position: "relative", touchAction: "none" }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pos.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
    >
      <span style={{ position: "absolute", left: p.x, top: p.y, width: 16, height: 16, borderRadius: 99, background: "var(--color-accent)" }} />
      {rocks.current.map((r, i) => (
        <span key={i} style={{ position: "absolute", left: r.x, top: r.y, width: 14, height: 14, background: "var(--color-clay)" }} />
      ))}
    </div>
  );
}

function Defense({ onEnd }: { onEnd: (n: number) => void }) {
  const [marks, setMarks] = useState<{ id: number; x: number }[]>([{ id: 1, x: 30 }]);
  const [score, setScore] = useState(0);
  const [miss, setMiss] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setMarks((list) => {
        const fallen = list.filter((m) => m.x > 90);
        if (fallen.length) setMiss((n) => n + fallen.length);
        const kept = list.filter((m) => m.x <= 90).map((m) => ({ ...m, x: m.x + 8 }));
        if (kept.length < 3) kept.push({ id: Date.now(), x: 0 });
        return kept;
      });
    }, 200);
    const stop = window.setTimeout(() => onEnd(score), 12000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [onEnd, score]);
  return (
    <div className="panel" style={{ height: 160, position: "relative" }}>
      {marks.map((m) => (
        <button
          key={m.id}
          type="button"
          className="btn primary"
          style={{ position: "absolute", left: `${m.x}%`, top: 40 + (m.id % 5) * 16, height: 36 }}
          onClick={() => {
            setMarks((list) => list.filter((item) => item.id !== m.id));
            setScore((s) => s + 8);
          }}
        >
          ·
        </button>
      ))}
      <p style={{ position: "absolute", bottom: 8 }} className="num">
        {score} / missed {miss}
      </p>
    </div>
  );
}

function Hunt({ onEnd }: { onEnd: (n: number) => void }) {
  const treasure = useRef(new Set([2, 7, 13]));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState(0);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
      {Array.from({ length: 16 }, (_, i) => (
        <button
          key={i}
          type="button"
          className="btn"
          style={{ height: 48 }}
          onClick={() => {
            if (open.includes(i)) return;
            const next = [...open, i];
            setOpen(next);
            const hit = treasure.current.has(i);
            const f = found + (hit ? 1 : 0);
            setFound(f);
            if (f === 3 || next.length >= 10) onEnd(Math.max(10, 140 - (next.length - f) * 10));
          }}
        >
          {open.includes(i) ? (treasure.current.has(i) ? "●" : "·") : ""}
        </button>
      ))}
    </div>
  );
}

function Farm({ onEnd }: { onEnd: (n: number) => void }) {
  const [plots, setPlots] = useState([0, 20, 40, 10, 30, 50]);
  const [score, setScore] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setPlots((p) => p.map((n) => n + 4)), 200);
    const stop = window.setTimeout(() => onEnd(score), 12000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [onEnd, score]);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
      {plots.map((n, i) => (
        <button
          key={i}
          type="button"
          className="btn"
          style={{ height: 64, background: n > 40 && n < 80 ? "var(--color-accent)" : undefined, color: n > 40 && n < 80 ? "var(--color-accent-ink)" : undefined }}
          onClick={() => {
            if (n > 40 && n < 80) setScore((s) => s + 15);
            setPlots((p) => p.map((v, idx) => (idx === i ? 0 : v)));
          }}
        >
          {n > 80 ? "late" : n > 40 ? "ready" : "grow"}
        </button>
      ))}
    </div>
  );
}

function Hop({ onEnd }: { onEnd: (n: number) => void }) {
  const [step, setStep] = useState(0);
  const [x, setX] = useState(40);
  useEffect(() => {
    const id = window.setInterval(() => setX((n) => (n > 240 ? 20 : n + 6)), 40);
    return () => window.clearInterval(id);
  }, []);
  return (
    <button
      type="button"
      className="panel"
      style={{ height: 140, position: "relative" }}
      onClick={() => {
        if (x > 90 && x < 150) {
          const s = step + 1;
          setStep(s);
          if (s >= 6) onEnd(120);
        } else onEnd(step * 15);
      }}
    >
      <span style={{ position: "absolute", left: x, bottom: 24, width: 36, height: 8, background: "var(--color-line)" }} />
      <span style={{ position: "absolute", left: 48, bottom: 48, width: 16, height: 16, borderRadius: 99, background: "var(--color-accent)" }} />
    </button>
  );
}

function Case({ onEnd }: { onEnd: (n: number) => void }) {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <p>The parcel string is kiln-red. Only the harbor scout carries that twine. The cafe was closed. The archive lamp was lit all night.</p>
      {["Harbor scout", "Cafe keeper", "Archivist"].map((name, idx) => (
        <button key={name} type="button" className="btn" onClick={() => onEnd(idx === 0 ? 100 : 20)}>
          {name}
        </button>
      ))}
    </div>
  );
}

function Stack({ onEnd }: { onEnd: (n: number) => void }) {
  const [t, setT] = useState(0);
  const [blocks, setBlocks] = useState<number[]>([]);
  useEffect(() => {
    const id = window.setInterval(() => setT((n) => n + 1), 30);
    return () => window.clearInterval(id);
  }, []);
  const pos = (Math.sin(t / 8) + 1) / 2;
  return (
    <button
      type="button"
      className="panel"
      style={{ height: 180, position: "relative" }}
      onClick={() => {
        const next = [...blocks, pos];
        setBlocks(next);
        if (next.length >= 6) {
          const align = next.reduce((s, n, i) => s + (i === 0 ? 20 : Math.max(0, 20 - Math.abs(n - next[i - 1]) * 40)), 0);
          onEnd(Math.round(align));
        }
      }}
    >
      <span style={{ position: "absolute", left: `${pos * 70}%`, top: 16, width: 48, height: 12, background: "var(--color-clay)" }} />
      {blocks.map((n, i) => (
        <span key={i} style={{ position: "absolute", left: `${n * 70}%`, bottom: 16 + i * 14, width: 48, height: 12, background: "var(--color-accent)" }} />
      ))}
    </button>
  );
}

function Boss({ onEnd }: { onEnd: (n: number) => void }) {
  const [t, setT] = useState(0);
  const [hits, setHits] = useState(0);
  const [miss, setMiss] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setT((n) => n + 1), 50);
    return () => window.clearInterval(id);
  }, []);
  const open = Math.sin(t / 8) > 0.45;
  return (
    <button
      type="button"
      className="panel"
      style={{ height: 160, background: open ? "var(--color-accent)" : "var(--color-elev)", color: open ? "var(--color-accent-ink)" : undefined }}
      onClick={() => {
        if (open) {
          const h = hits + 1;
          setHits(h);
          if (h >= 5) onEnd(100 + h * 8 - miss * 6);
        } else {
          const m = miss + 1;
          setMiss(m);
          if (m >= 4) onEnd(Math.max(0, hits * 10));
        }
      }}
    >
      {open ? "Now" : "Wait"} · {hits}
    </button>
  );
}

function shuffle<T>(list: T[]): T[] {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
