import { useEffect, useState, type ReactNode } from "react";
import { Award, Calendar, Ellipsis, Flag, Home, ListChecks, Map, PawPrint, Settings, ShoppingBag, Sparkles, Swords, Trophy, User, Users } from "lucide-react";
import { UserButton } from "@/lib/auth/gates";
import { GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { CATS, DOGS, JOBS, NPCS, PLACES, RARITY_COST, SHOP, speciesOf } from "@/lib/game/catalog";
import {
  applyAction,
  breedPreview,
  formFor,
  formatNum,
  hourly,
  levelCap,
  rankFor,
  type Action,
  type Save,
} from "@/lib/game/economy";
import { resolveLang, translate, type Key } from "@/lib/game/i18n";
import { setMusic, sfx, unlockAudio } from "@/lib/game/audio";
import {
  loadGame,
  loadSocial,
  sendAction,
  socialAction,
  type BoardRow,
  type FriendRow,
  type MailRow,
  type MsgRow,
  type PublicProfile,
} from "@/lib/game/api";
import { Hero } from "./Hero";
import { Fishing } from "./minis";

type Screen =
  | "home" | "pets" | "breed" | "arena" | "world" | "shop" | "friends"
  | "clans" | "seasons" | "tasks" | "achievements" | "board" | "profile" | "settings" | "menu";

type Snap = {
  save: Save;
  profile: PublicProfile;
  flags: Record<string, boolean>;
  leaderboard: BoardRow[];
  offline: number;
  queued: boolean;
};

type Social = {
  friends: FriendRow[];
  requests: FriendRow[];
  mail: MailRow[];
  messages: MsgRow[];
  clan: { id: string; name: string; score: number; role: string } | null;
  challenges: { id: string; name: string }[];
};

const MORE = ["world", "shop", "friends", "clans", "seasons", "tasks", "achievements", "board", "profile", "settings"] as const satisfies readonly Key[];
const GROUPS = [
  ["home", "pets", "breed", "arena"],
  ["world", "shop", "friends", "clans"],
  ["seasons", "tasks", "achievements", "board", "profile", "settings"],
] as const;
const ICONS = {
  home: Home, pets: PawPrint, breed: Sparkles, arena: Swords, world: Map, shop: ShoppingBag,
  friends: Users, clans: Flag, seasons: Calendar, tasks: ListChecks, achievements: Award,
  board: Trophy, profile: User, settings: Settings,
} as const;
const ACH = ["first", "kennel8", "level10", "level40", "level100", "breed", "breeds10", "hybrid", "win", "wins10", "house", "fisher", "garden", "travel", "friendbond", "season2", "season3"];

export function Gate() {
  const { user, isPending } = useCurrentUserState();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready || isPending) return <Splash />;
  if (!user) return <Enter />;
  return <GameApp />;
}

function Splash() {
  const ru = typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("ru");
  return (
    <main className="shell" style={{ display: "grid", placeItems: "center" }}>
      <div>
        <p className="brand">PawFriends</p>
        <p className="muted">{ru ? "Открываем дом" : "Opening the house"}</p>
      </div>
    </main>
  );
}

function Enter() {
  const ru = typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("ru");
  return (
    <main className="shell" style={{ display: "block" }}>
      <div className="scroll stack page">
        <p className="brand">PawFriends</p>
        <h1>{ru ? "Дом для кота и собаки" : "A house for a cat and a dog"}</h1>
        <p className="muted">{ru ? "Прогресс хранится на сервере, вместе с аккаунтом." : "Progress stays on the server, with this account."}</p>
        {GROK_PROVIDERS.map((p) => (
          <button key={p.providerId} type="button" className="btn primary" onClick={() => signIn(p.providerId, { callbackURL: "/" })}>
            {ru ? "Войти через" : "Continue with"} {p.label}
          </button>
        ))}
      </div>
    </main>
  );
}

function GameApp() {
  const [snap, setSnap] = useState<Snap | null>(null);
  const [social, setSocial] = useState<Social | null>(null);
  const [screen, setScreen] = useState<Screen>("home");
  const [notice, setNotice] = useState("");
  const [tap, setTap] = useState(0);
  const [petId, setPetId] = useState("");
  const [breedA, setBreedA] = useState("");
  const [breedB, setBreedB] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<BoardRow[]>([]);
  const [draft, setDraft] = useState("");
  const [code, setCode] = useState("");
  const [foe, setFoe] = useState("");
  const [nick, setNick] = useState("");
  const [kindFilter, setKindFilter] = useState<"cat" | "dog">("cat");
  const [show, setShow] = useState(12);
  const [mailTo, setMailTo] = useState("npc-lark");
  const [clanName, setClanName] = useState("");
  const [clanId, setClanId] = useState("");

  async function refreshSocial() {
    const row = (await loadSocial()) as Social;
    setSocial(row);
  }

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref") ?? "";
    void loadGame({ data: { ref } }).then((res) => {
      const row = res as Snap;
      setSnap(row);
      setPetId(row.save.activeUid);
    }).catch(() => setNotice("Could not open the house."));
    const sdk = document.createElement("script");
    sdk.src = "https://telegram.org/js/telegram-web-app.js";
    sdk.async = true;
    sdk.onload = () => {
      const tg = (window as unknown as { Telegram?: { WebApp?: { ready: () => void; expand: () => void; initData?: string } } }).Telegram?.WebApp;
      tg?.ready();
      tg?.expand();
      if (tg?.initData) void socialAction({ data: { action: { type: "telegram", initData: tg.initData } } }).catch(() => undefined);
    };
    document.head.appendChild(sdk);
    const pulse = window.setInterval(() => {
      void sendAction({ data: { action: { type: "tick" } } }).then((res) => {
        const row = res as { save?: Save };
        if (row.save) setSnap((prev) => (prev ? { ...prev, save: row.save as Save } : prev));
      }).catch(() => undefined);
    }, 20000);
    return () => window.clearInterval(pulse);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 2400);
    return () => window.clearTimeout(id);
  }, [notice]);

  const save = snap?.save;
  useEffect(() => {
    if (save) setMusic(save.settings.sound);
  }, [save]);

  async function act(action: Action) {
    unlockAudio();
    const res = (await sendAction({ data: { action } })) as { save?: Save; error?: string; fx?: { text?: string } };
    if (res.save) setSnap((prev) => (prev ? { ...prev, save: res.save as Save } : prev));
    if (res.error) {
      setNotice(res.error);
      sfx.deny();
    } else if (res.fx?.text) {
      setNotice(res.fx.text);
      sfx.coin();
    }
  }

  function care(uid: string, kind: "cat" | "dog" | "hybrid") {
    if (!save) return;
    unlockAudio();
    const predicted = applyAction(save, { type: "care", uid }, Date.now(), () => 0.5);
    if (predicted.error) {
      setNotice(predicted.error);
      sfx.deny();
      return;
    }
    setSnap((prev) => (prev ? { ...prev, save: predicted.save } : prev));
    setTap((n) => n + 1);
    if (save.settings.sound) sfx.care(kind);
    void sendAction({ data: { action: { type: "care", uid } } }).then((res) => {
      const row = res as { save?: Save; error?: string };
      if (row.save) setSnap((prev) => (prev ? { ...prev, save: row.save as Save } : prev));
      if (row.error) setNotice(row.error);
    });
  }

  if (!snap || !save) return <Splash />;
  const active = save.pets.find((p) => p.uid === (petId || save.activeUid)) ?? save.pets[0];
  const species = active ? speciesOf(active.speciesId) : undefined;
  const lang = resolveLang(save.settings.lang, typeof navigator === "undefined" ? "en" : navigator.language);
  const t = (key: Key) => translate(lang, key);
  const dark = save.settings.theme === "dark" || (save.settings.theme === "auto" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const go = (next: Screen) => {
    setScreen(next);
    if (next === "friends" || next === "clans" || next === "arena") void refreshSocial().catch(() => setNotice("Reconnecting"));
  };

  if (!save.pets.length) {
    return (
      <main className="shell" data-theme={dark ? "dark" : "light"} style={{ display: "block" }}>
        <div className="scroll stack page">
          <p className="kicker">PawFriends</p>
          <h1>{t("chooseTitle")}</h1>
          <p className="muted">{t("chooseBody")}</p>
          {(["cat", "dog"] as const).map((kind) => (
            <button key={kind} type="button" className="card choice" onClick={() => void act({ type: "choose", kind })}>
              <strong>{t(kind)}</strong>
              <p className="muted">{kind === "cat" ? "1809" : "1500"}</p>
            </button>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="shell" data-theme={dark ? "dark" : "light"}>
      <aside className="side">
        <div className="brand">PawFriends</div>
        {GROUPS.map((group) => (
          <div key={group[0]}>
            {group.map((id) => {
              const Icon = ICONS[id];
              return (
                <button key={id} type="button" className="nav-btn" data-on={screen === id} onClick={() => go(id)}>
                  <Icon size={16} />
                  {t(id)}
                </button>
              );
            })}
            <div className="nav-gap" />
          </div>
        ))}
      </aside>
      <section className="stage">
        <header className="hud">
          <div className="stat">
            <span className="kicker">{lang === "ru" ? "Монеты" : lang === "uk" ? "Монети" : "Coins"}</span>
            <b className="coins">{formatNum(save.coins)}</b>
            <span className="muted">{formatNum(hourly(save))} {t("hour")}</span>
          </div>
          <div className="stat">
            <span className="kicker">{t("rank")}</span>
            <b>{rankFor(save.rating)}</b>
            <span className="muted">{Math.round(save.rating)}</span>
          </div>
          <div className="stat">
            <span className="kicker">{t("level")}</span>
            <b>{active?.level ?? 1}</b>
            <span className="muted">{species ? `${active?.level ?? 1} / ${levelCap(species.kind)}` : ""}</span>
          </div>
        </header>
        {notice && <button type="button" className="toast" onClick={() => setNotice("")}>{notice}</button>}
        <div className="scroll">
          {screen === "home" && species && active && (
            <div className="stack">
              {save.tutorial < 1 && (
                <div className="card row">
                  <p className="grow">{t("tutorial")}</p>
                  <button type="button" className="btn" onClick={() => void act({ type: "tutorial" })}>{t("skip")}</button>
                </div>
              )}
              <button type="button" className="stage-hit" aria-label={t("care")} onClick={() => care(active.uid, species.kind)}>
                <Hero kind={species.kind} family={species.family} color={species.color} form={formFor(active.level)} tapToken={tap} />
              </button>
              <div className="card stack">
                <div>
                  <h2>{active.nickname || species.name}</h2>
                  <p className="muted">{species.temperament} · {species.family} · {species.rarity}</p>
                </div>
                <div className="meters">
                  <div className="meter">
                    <span className="muted">{t("mood")} {Math.round(active.mood)}</span>
                    <div className="bar"><span style={{ width: `${active.mood}%` }} /></div>
                  </div>
                  <div className="meter">
                    <span className="muted">{t("energy")} {Math.round(active.energy)}</span>
                    <div className="bar energy"><span style={{ width: `${active.energy}%` }} /></div>
                  </div>
                </div>
              </div>
              <div className="row">
                <button type="button" className="btn primary grow" onClick={() => care(active.uid, species.kind)}>{t("care")}</button>
                <button type="button" className="btn" onClick={() => void act({ type: "daily" })}>{t("daily")}</button>
              </div>
            </div>
          )}
          {screen === "pets" && (
            <div className="stack">
              <h2>{t("pets")}</h2>
              {active && species && (
                <article className="card stack">
                  <strong>{active.nickname || species.name}</strong>
                  <p className="muted">{species.story}</p>
                  <p>{species.ability}</p>
                  <div className="row">
                    <button type="button" className="btn" onClick={() => void act({ type: "feed", uid: active.uid })}>{t("feed")}</button>
                    <button type="button" className="btn" onClick={() => void act({ type: "train", uid: active.uid })}>{t("train")}</button>
                  </div>
                  <select className="field" value={active.job} onChange={(e) => void act({ type: "job", uid: active.uid, job: e.target.value as (typeof JOBS)[number] })}>
                    {JOBS.map((job) => <option key={job} value={job}>{job}</option>)}
                  </select>
                  <div className="row">
                    <input className="field" value={nick} placeholder={t("nickname")} onChange={(e) => setNick(e.target.value)} />
                    <button type="button" className="btn" onClick={() => void act({ type: "nickname", uid: active.uid, name: nick })}>{t("save")}</button>
                  </div>
                  {save.cosmetics.map((item) => (
                    <button key={item} type="button" className="btn" onClick={() => void act({ type: "equip", uid: active.uid, item })}>{item}</button>
                  ))}
                </article>
              )}
              {save.pets.map((item) => {
                const spec = speciesOf(item.speciesId);
                return (
                  <button key={item.uid} type="button" className="btn pet-row" data-on={item.uid === active?.uid} onClick={() => { setPetId(item.uid); setSnap((prev) => prev ? { ...prev, save: { ...prev.save, activeUid: item.uid } } : prev); }}>
                    <span className="row"><span className="swatch" style={{ background: spec ? `#${spec.color.toString(16).padStart(6, "0")}` : "transparent" }} />{item.nickname || spec?.name}</span>
                    <span className="muted">{item.level}</span>
                  </button>
                );
              })}
              {save.pets.length >= 2 && (
                <button type="button" className="btn" onClick={() => void act({ type: "bond", a: save.pets[0].uid, b: save.pets[1].uid })}>{t("friendsOfPets")}</button>
              )}
            </div>
          )}
          {screen === "breed" && (
            <Breed t={t} save={save} a={breedA} b={breedB} setA={setBreedA} setB={setBreedB} confirm={confirm} setConfirm={setConfirm} act={act} open={snap.flags.breed !== false} />
          )}
          {screen === "arena" && (
            <div className="stack">
              <h2>{t("arena")}</h2>
              <p>{t("rank")} {rankFor(save.rating)} · {Math.round(save.rating)}</p>
              <p className="muted">{save.wins} / {save.losses}</p>
              <p className="muted">{t("teamNote")}</p>
              <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: snap.queued ? { type: "unqueue" } : { type: "queue" } } }).then((res) => {
                const row = res as { waiting?: boolean; won?: boolean; foe?: string; error?: string; save?: Save };
                if (row.error) setNotice(row.error);
                else if (row.waiting) setNotice(t("waiting"));
                else if (row.foe) setNotice(`${row.won ? "Win" : "Loss"} · ${row.foe}`);
                if (row.save) setSnap((prev) => prev ? { ...prev, save: row.save as Save, queued: Boolean(row.waiting) } : prev);
              })}>{snap.queued ? t("leaveQueue") : t("queue")}</button>
              <article className="card">
                <strong>{t("practice")}</strong>
                <p className="muted">{t("practiceNote")}</p>
                <button type="button" className="btn" onClick={() => void act({ type: "practice", picks: ["strike", "guard", "skill"] })}>{t("practice")}</button>
              </article>
              <div className="row">
                <input className="field" value={foe} placeholder="PF-" onChange={(e) => setFoe(e.target.value)} />
                <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "challenge", publicId: foe } } }).then((res) => setNotice((res as { error?: string }).error ?? t("challenge")))}>{t("challenge")}</button>
              </div>
              {(social?.challenges ?? []).map((row) => (
                <button key={row.id} type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "acceptChallenge", id: row.id } } }).then((res) => {
                  const data = res as { error?: string; foe?: string; won?: boolean; save?: Save };
                  if (data.save) setSnap((prev) => prev ? { ...prev, save: data.save as Save } : prev);
                  setNotice(data.error ?? `${data.won ? "Win" : "Loss"} · ${data.foe ?? row.name}`);
                })}>{t("accept")} {row.name}</button>
              ))}
            </div>
          )}
          {screen === "world" && (
            <div className="stack">
              <h2>{t("world")}</h2>
              <article className="card row">
                <strong className="grow">{t("house")} {save.house}/12</strong>
                <button type="button" className="btn" onClick={() => void act({ type: "house" })}>{t("house")}</button>
              </article>
              <div className="row">
                <button type="button" className="btn" onClick={() => void act({ type: "water" })}>{t("water")}</button>
                <button type="button" className="btn" onClick={() => void act({ type: "harvest" })}>{t("harvest")}</button>
              </div>
              <Fishing onFinish={(score) => void act({ type: "fish", score })} />
              {PLACES.map((place) => (
                <button key={place.id} type="button" className="btn" onClick={() => active && void act({ type: "travel", uid: active.uid, place: place.id })}>
                  {t("travel")} · {place.name} · {place.seconds}s
                </button>
              ))}
              {save.travels.filter((trip) => !trip.claimed).map((trip) => (
                <button key={trip.id} type="button" className="card" onClick={() => void act({ type: "claimTravel", id: trip.id })}>
                  {PLACES.find((place) => place.id === trip.place)?.name} · {Date.now() >= trip.endsAt ? t("collect") : t("out")}
                </button>
              ))}
            </div>
          )}
          {screen === "shop" && (
            <Shop t={t} save={save} kind={kindFilter} setKind={setKindFilter} show={show} setShow={setShow} act={act} />
          )}
          {screen === "friends" && (
            <div className="stack">
              <h2>{t("friends")}</h2>
              <div className="row">
                <input className="field" value={q} placeholder={t("searchPh")} onChange={(e) => setQ(e.target.value)} />
                <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "search", q } } }).then((res) => setResults((res as { results?: BoardRow[] }).results ?? []))}>{t("search")}</button>
              </div>
              {results.map((row) => (
                <button key={row.publicId} type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "request", publicId: row.publicId } } }).then(() => setNotice(t("add")))}>{row.name} · {row.publicId}</button>
              ))}
              <h2>{t("neighbor")}</h2>
              <p className="muted">{t("neighborNote")}</p>
              {NPCS.map((npc) => (
                <article key={npc.id} className="card">
                  <strong>{npc.name}</strong> · {npc.role}
                  <p className="muted">{npc.line}</p>
                  <button type="button" className="btn" disabled={save.npc.includes(npc.id)} onClick={() => void act({ type: "npc", id: npc.id })}>{save.npc.includes(npc.id) ? t("owned") : t("add")}</button>
                </article>
              ))}
              {(social?.requests ?? []).map((row) => (
                <button key={row.publicId} type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "accept", publicId: row.publicId } } }).then(() => refreshSocial())}>{t("accept")} {row.name}</button>
              ))}
              {(social?.friends ?? []).map((row) => (
                <div key={row.publicId} className="card row">
                  <span className="grow">{row.name} · {row.rank}</span>
                  <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "remove", publicId: row.publicId } } }).then(() => refreshSocial())}>{t("leave")}</button>
                </div>
              ))}
              <h2>{t("mail")}</h2>
              <select className="field" value={mailTo} onChange={(e) => setMailTo(e.target.value)}>
                {NPCS.map((npc) => <option key={npc.id} value={npc.id}>{npc.name}</option>)}
                {(social?.friends ?? []).filter((f) => f.status === "accepted").map((f) => <option key={f.publicId} value={f.publicId}>{f.name}</option>)}
              </select>
              <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "mail", publicId: mailTo, amount: 1, note: "For the house" } } }).then((res) => {
                const row = res as { error?: string; save?: Save };
                if (row.save) setSnap((prev) => prev ? { ...prev, save: row.save as Save } : prev);
                setNotice(row.error ?? t("send"));
              })}>{t("send")} · {save.kibble}</button>
              {(social?.mail ?? []).map((row) => (
                <button key={row.id} type="button" className="btn" disabled={row.claimed} onClick={() => void socialAction({ data: { action: { type: "claimMail", id: row.id } } }).then((res) => {
                  const data = res as { save?: Save };
                  if (data.save) setSnap((prev) => prev ? { ...prev, save: data.save as Save } : prev);
                  return refreshSocial();
                })}>{row.fromName} · {row.kind} {row.amount}</button>
              ))}
              <h2>{t("chat")}</h2>
              {(social?.messages ?? []).map((row) => <p key={row.id}><strong>{row.fromName}</strong> {row.body}</p>)}
              <div className="row">
                <input className="field" value={draft} onChange={(e) => setDraft(e.target.value)} />
                <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "chat", body: draft, channel: "world" } } }).then(() => { setDraft(""); return refreshSocial(); })}>{t("write")}</button>
              </div>
            </div>
          )}
          {screen === "clans" && (
            <div className="stack">
              <h2>{t("clans")}</h2>
              {social?.clan ? (
                <article className="card">
                  <strong>{social.clan.name}</strong>
                  <p className="muted">{social.clan.id} · {social.clan.score}</p>
                  <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "clanLeave" } } }).then(() => refreshSocial())}>{t("leave")}</button>
                </article>
              ) : (
                <>
                  <div className="row">
                    <input className="field" value={clanName} onChange={(e) => setClanName(e.target.value)} />
                    <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: { type: "clanCreate", name: clanName } } }).then(() => refreshSocial())}>{t("clan")}</button>
                  </div>
                  <div className="row">
                    <input className="field" value={clanId} placeholder="clan-" onChange={(e) => setClanId(e.target.value)} />
                    <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "clanJoin", id: clanId } } }).then((res) => { setNotice((res as { error?: string }).error ?? t("join")); return refreshSocial(); })}>{t("join")}</button>
                  </div>
                </>
              )}
            </div>
          )}
          {screen === "seasons" && (
            <div className="stack">
              <h2>{t("seasons")}</h2>
              <p className="muted">{t("seasonNote")}</p>
              {([1, 2, 3] as const).map((n) => (
                <article key={n} className="card">
                  <strong>{t(n === 1 ? "season1" : n === 2 ? "season2" : "season3")}</strong>
                  <p className="muted">{save.season === n ? t("live") : save.season > n ? t("owned") : t("locked")}</p>
                </article>
              ))}
            </div>
          )}
          {screen === "tasks" && (
            <div className="stack">
              <h2>{t("tasks")}</h2>
              {(["care10", "feed3", "train2", "fish1", "breed1"] as const).map((id) => (
                <button key={id} type="button" className="btn pet-row" onClick={() => void act({ type: "claimTask", id })}>
                  <span>{id === "care10" ? t("care") : id === "feed3" ? t("feed") : id === "train2" ? t("train") : id === "breed1" ? t("breed") : "Fish"}</span>
                  <span className="muted">{t("claim")}</span>
                </button>
              ))}
            </div>
          )}
          {screen === "achievements" && (
            <div className="stack">
              <h2>{t("achievements")}</h2>
              <div className="grid-2">
                {ACH.map((id) => (
                  <article key={id} className="card" style={{ opacity: save.achievements[id] ? 1 : 0.55 }}>
                    <strong>{id}</strong>
                    <p className="muted">{save.achievements[id] ? t("owned") : t("locked")}</p>
                  </article>
                ))}
              </div>
            </div>
          )}
          {screen === "board" && (
            <div className="stack">
              <h2>{t("board")}</h2>
              {snap.leaderboard.length === 0 && <p className="muted">{t("empty")}</p>}
              {snap.leaderboard.map((row) => (
                <article key={row.publicId} className="card row">
                  <span className="grow">{row.name}</span>
                  <span>{row.rank} · {row.rating}</span>
                </article>
              ))}
            </div>
          )}
          {screen === "profile" && (
            <div className="stack">
              <h2>{t("profile")}</h2>
              <p>{t("yourId")}: {snap.profile.publicId}</p>
              <p>{snap.profile.name}</p>
              <button type="button" className="btn" onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/?ref=${snap.profile.publicId}`).then(() => setNotice(t("copied")))}>{t("copy")}</button>
              <UserButton />
            </div>
          )}
          {screen === "settings" && (
            <div className="stack">
              <h2>{t("settings")}</h2>
              <label className="muted">{t("language")}</label>
              <select className="field" value={save.settings.lang} onChange={(e) => void act({ type: "settings", lang: e.target.value as Save["settings"]["lang"] })}>
                <option value="auto">{t("auto")}</option>
                <option value="en">English</option>
                <option value="ru">Русский</option>
                <option value="uk">Українська</option>
              </select>
              <label className="muted">{t("theme")}</label>
              <select className="field" value={save.settings.theme} onChange={(e) => void act({ type: "settings", theme: e.target.value as Save["settings"]["theme"] })}>
                <option value="auto">{t("auto")}</option>
                <option value="light">{t("light")}</option>
                <option value="dark">{t("dark")}</option>
              </select>
              <button type="button" className="btn" onClick={() => void act({ type: "settings", sound: !save.settings.sound })}>{t("sound")} {save.settings.sound ? t("on") : t("off")}</button>
              <div className="row">
                <input className="field" value={code} placeholder={t("code")} onChange={(e) => setCode(e.target.value)} />
                <button type="button" className="btn" onClick={() => void act({ type: "code", code })}>{t("claim")}</button>
              </div>
              <a className="btn" href="/admin">Admin</a>
              <UserButton />
            </div>
          )}
          {screen === "menu" && (
            <div className="grid-2">
              <h2 style={{ gridColumn: "1 / -1" }}>{t("more")}</h2>
              {MORE.map((id) => (
                <button key={id} type="button" className="card" onClick={() => go(id)}>{t(id)}</button>
              ))}
            </div>
          )}
        </div>
        <nav className="tabs">
          <Tab icon={<Home size={18} />} label={t("home")} on={screen === "home"} onClick={() => go("home")} />
          <Tab icon={<PawPrint size={18} />} label={t("pets")} on={screen === "pets"} onClick={() => go("pets")} />
          <Tab icon={<Sparkles size={18} />} label={t("breed")} on={screen === "breed"} onClick={() => go("breed")} />
          <Tab icon={<Swords size={18} />} label={t("arena")} on={screen === "arena"} onClick={() => go("arena")} />
          <Tab icon={<Ellipsis size={18} />} label={t("more")} on={screen === "menu" || (MORE as readonly string[]).includes(screen)} onClick={() => go("menu")} />
        </nav>
      </section>
    </main>
  );
}

function Tab({ icon, label, on, onClick }: { icon: ReactNode; label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="tab-btn" data-on={on} onClick={onClick}>
      <span style={{ display: "grid", justifyItems: "center" }}>{icon}{label}</span>
    </button>
  );
}

function Breed(p: {
  t: (k: Key) => string;
  save: Save;
  a: string;
  b: string;
  setA: (v: string) => void;
  setB: (v: string) => void;
  confirm: boolean;
  setConfirm: (v: boolean) => void;
  act: (a: Action) => Promise<void>;
  open: boolean;
}) {
  if (!p.open) return <p>{p.t("closed")}</p>;
  const preview = p.a && p.b ? breedPreview(p.save, p.a, p.b) : null;
  return (
    <div className="stack">
      <h2>{p.t("breed")}</h2>
      <p className="muted">{p.t("cat") === "Кот" ? "Одинаковый уровень. Кот и собака — только с 1200. Пара расходуется." : "Same level. A cat with a dog opens at 1200. The pair is spent."}</p>
      <PetSelect pets={p.save.pets} value={p.a} onChange={p.setA} />
      <PetSelect pets={p.save.pets} value={p.b} onChange={p.setB} />
      {preview && <p>{preview.ok ? `${p.t("preview")}: ${preview.child}` : preview.reason}</p>}
      <label className="row">
        <input type="checkbox" checked={p.confirm} onChange={(e) => p.setConfirm(e.target.checked)} />
        {p.t("confirm")}
      </label>
      <button type="button" className="btn primary" disabled={!preview?.ok || !p.confirm} onClick={() => void p.act({ type: "breed", a: p.a, b: p.b, confirm: true })}>{p.t("pair")}</button>
    </div>
  );
}

function PetSelect({ pets, value, onChange }: { pets: Save["pets"]; value: string; onChange: (v: string) => void }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">—</option>
      {pets.map((pet) => (
        <option key={pet.uid} value={pet.uid}>{(pet.nickname || speciesOf(pet.speciesId)?.name) ?? pet.uid} · {pet.level}</option>
      ))}
    </select>
  );
}

function Shop(p: {
  t: (k: Key) => string;
  save: Save;
  kind: "cat" | "dog";
  setKind: (k: "cat" | "dog") => void;
  show: number;
  setShow: (n: number) => void;
  act: (a: Action) => Promise<void>;
}) {
  const owned = new Set(p.save.pets.map((pet) => pet.speciesId));
  const list = (p.kind === "cat" ? CATS : DOGS).filter((s) => s.rarity !== "genesis").slice(0, p.show);
  return (
    <div className="stack">
      <h2>{p.t("shop")}</h2>
      <div className="grid-2">
        {SHOP.map((item) => (
          <button key={item.id} type="button" className="card choice" onClick={() => void p.act({ type: "buy", id: item.id })}>
            <strong>{item.name}</strong>
            <p className="muted">{item.cost}</p>
          </button>
        ))}
      </div>
      <div className="row">
        <button type="button" className="btn" onClick={() => p.setKind("cat")}>{p.t("cat")}</button>
        <button type="button" className="btn" onClick={() => p.setKind("dog")}>{p.t("dog")}</button>
      </div>
      {list.map((species) => (
        <article key={species.id} className="card">
          <strong>{species.name}</strong>
          <p className="muted">{species.rarity} · {species.family} · {species.ability}</p>
          {owned.has(species.id) ? <span>{p.t("owned")}</span> : (
            <button type="button" className="btn" onClick={() => void p.act({ type: "buySpecies", id: species.id })}>{p.t("buy")} {formatNum(RARITY_COST[species.rarity])}</button>
          )}
        </article>
      ))}
      {p.show < 99 && <button type="button" className="btn" onClick={() => p.setShow(p.show + 12)}>{p.t("more")}</button>}
    </div>
  );
}
