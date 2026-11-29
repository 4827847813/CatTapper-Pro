import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Bird, Building2, Cat, Layers, PawPrint, Users } from "lucide-react";
import { GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import {
  ACHIEVEMENTS,
  ANIMALS,
  BUILDINGS,
  CITIZENS,
  COSMETICS,
  EMPIRE,
  LEAGUES,
  LOCATIONS,
  MINIGAMES,
  RARITY_COST,
  STORY,
  type Species,
} from "@/lib/game/catalog";
import {
  animalOf,
  applyAction,
  boardTasks,
  buildingDef,
  dailyCombo,
  empireLevelCost,
  formatNum,
  leagueFor,
  passLevel,
  RESOURCE_PRICE,
  teamPower,
  upgradeCost,
  type Action,
  type Quality,
  type Save,
} from "@/lib/game/economy";
import { LANGS, resolveLang, translate, type Key } from "@/lib/game/i18n";
import { setMusic, sfx, unlockAudio } from "@/lib/game/audio";
import { loadGame, loadSocial, sendAction, socialAction, type BoardRow, type FriendRow, type MailRow, type MsgRow, type PublicProfile } from "@/lib/game/api";
import { Hero } from "./Hero";
import { MiniGame } from "./minis";

type Screen =
  | "tap" | "pets" | "merge" | "empire" | "friends" | "more"
  | "city" | "arena" | "games" | "clans" | "expedition" | "market" | "shop"
  | "collection" | "messages" | "mail" | "achievements" | "leaderboard"
  | "earn" | "airdrop" | "pass" | "profile" | "settings" | "support" | "story" | "play";

type Snap = {
  save: Save;
  profile: PublicProfile;
  points: number;
  flags: Record<string, boolean>;
  leaderboard: BoardRow[];
  offline: number;
};

type SocialSnap = {
  friends: FriendRow[];
  requests: FriendRow[];
  mail: MailRow[];
  messages: MsgRow[];
  clan: { id: string; name: string; emblem: string; role: string } | null;
};

const MORE: Screen[] = ["city", "arena", "games", "clans", "expedition", "market", "shop", "collection", "messages", "mail", "achievements", "leaderboard", "earn", "airdrop", "pass", "story", "profile", "settings", "support"];

export function Gate() {
  const { user, isPending } = useCurrentUserState();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready || isPending) return <Splash />;
  if (!user) return <Enter />;
  return <GameApp />;
}

function Splash() {
  return (
    <main className="shell" style={{ justifyContent: "center", padding: 28 }}>
      <p style={{ fontFamily: "var(--font-display)", fontSize: 42, letterSpacing: "-0.03em" }}>CatTapper</p>
      <p style={{ color: "var(--color-muted)" }}>Opening the hearth</p>
    </main>
  );
}

function Enter() {
  return (
    <main className="shell" style={{ justifyContent: "flex-end", padding: 24, gap: 14 }}>
      <div style={{ flex: 1 }} />
      <p style={{ fontFamily: "var(--font-display)", fontSize: 48, letterSpacing: "-0.04em", lineHeight: 0.95 }}>CatTapper</p>
      <p style={{ color: "var(--color-muted)", maxWidth: "36ch" }}>A hearth, a city, and a tap. Coins stay on the server with this account.</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {["Cat", "Dog", "Owl"].map((name) => (
          <div key={name} className="panel" style={{ padding: 12 }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>{name}</div>
            <div style={{ color: "var(--color-muted)", fontSize: 13 }}>{name === "Cat" ? "Income" : name === "Dog" ? "Team" : "Research"}</div>
          </div>
        ))}
      </div>
      {GROK_PROVIDERS.map((p) => (
        <button key={p.providerId} type="button" className="btn primary" onClick={() => signIn(p.providerId, { callbackURL: "/" })}>
          Continue with {p.label}
        </button>
      ))}
    </main>
  );
}

function GameApp() {
  const [snap, setSnap] = useState<Snap | null>(null);
  const [social, setSocial] = useState<SocialSnap | null>(null);
  const [screen, setScreen] = useState<Screen>("tap");
  const [notice, setNotice] = useState("");
  const [fx, setFx] = useState<{ id: number; text: string } | null>(null);
  const [tapToken, setTapToken] = useState(0);
  const [gameId, setGameId] = useState("runner");
  const [petId, setPetId] = useState<string | null>(null);
  const [buildId, setBuildId] = useState(BUILDINGS[0].id);
  const [speciesFilter, setSpeciesFilter] = useState<Species | "all">("all");
  const [battle, setBattle] = useState<Array<"strike" | "guard" | "skill">>([]);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<BoardRow[]>([]);
  const [draft, setDraft] = useState("");
  const [mailKind, setMailKind] = useState("feed");
  const [mailTo, setMailTo] = useState("c-mira");
  const [code, setCode] = useState("");
  const [wallet, setWallet] = useState("");
  const [appeal, setAppeal] = useState("");
  const [clanName, setClanName] = useState("");
  const [clanId, setClanId] = useState("");
  const queue = useRef(0);
  const flushing = useRef(false);
  const saveRef = useRef<Save | null>(null);

  const save = snap?.save ?? null;
  saveRef.current = save;

  const lang = resolveLang(save?.settings.lang ?? "auto", typeof navigator === "undefined" ? "en" : navigator.language);
  const t = (key: Key) => translate(lang, key);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const quality = useMemo(() => resolveQuality(save?.settings.quality ?? "auto"), [save?.settings.quality]);

  async function refreshSocial() {
    const data = await loadSocial();
    setSocial({ friends: data.friends, requests: data.requests, mail: data.mail, messages: data.messages, clan: data.clan });
  }

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref") ?? undefined;
    void loadGame({ data: { ref } })
      .then((data) => {
        setSnap({
          save: data.save,
          profile: data.profile,
          points: data.points,
          flags: data.flags,
          leaderboard: data.leaderboard,
          offline: data.offline,
        });
        if (data.offline > 1) setNotice(`${translate(resolveLang(data.save.settings.lang, navigator.language), "passive")} +${formatNum(data.offline)}`);
      })
      .catch((err: unknown) => setNotice(err instanceof Error ? err.message : "Could not open the save."));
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
      void sendAction({ data: { action: { type: "tick" } } })
        .then((res) => {
          const row = res as { save?: Save; points?: number };
          if (row.save && queue.current === 0) setSnap((prev) => (prev ? { ...prev, save: row.save as Save, points: row.points ?? prev.points } : prev));
        })
        .catch(() => setNotice("Reconnecting"));
    }, 20000);
    const onVis = () => {
      if (document.visibilityState === "visible") {
        void loadGame({ data: {} }).then((data) =>
          setSnap({ save: data.save, profile: data.profile, points: data.points, flags: data.flags, leaderboard: data.leaderboard, offline: data.offline }),
        );
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(pulse);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    if (!save) return;
    setMusic(save.settings.sound && !reduced);
  }, [save, reduced]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);

  async function flush() {
    if (flushing.current) return;
    const n = queue.current;
    if (!n) return;
    queue.current = 0;
    flushing.current = true;
    try {
      const res = (await sendAction({ data: { action: { type: "tap", count: n } } })) as {
        save?: Save;
        points?: number;
        error?: string;
        fx?: { text?: string };
      };
      if (res.save) {
        let next = res.save as Save;
        if (queue.current) next = applyAction(next, { type: "tap", count: queue.current }, Date.now(), () => 0.99).save;
        setSnap((prev) => (prev ? { ...prev, save: next, points: res.points ?? prev.points } : prev));
      }
      if (res.error) setNotice(res.error);
    } catch {
      setNotice("Reconnecting");
    } finally {
      flushing.current = false;
      if (queue.current) void flush();
    }
  }

  function tap(count = 1) {
    const current = saveRef.current;
    if (!current || !snap?.flags.tap) return;
    unlockAudio();
    const predicted = applyAction(current, { type: "tap", count }, Date.now(), () => 0.99);
    if (predicted.error && predicted.fx === undefined && current.energy < 1) {
      setNotice(t("energyEmpty"));
      sfx.deny();
      return;
    }
    queue.current += count;
    setSnap((prev) => (prev ? { ...prev, save: predicted.save } : prev));
    setTapToken((n) => n + 1);
    setFx({ id: Date.now(), text: predicted.fx?.text ?? "+1" });
    if (current.settings.sound) sfx.tap(Boolean(predicted.fx?.crit));
    if (current.settings.haptics && navigator.vibrate) navigator.vibrate(predicted.fx?.crit ? 18 : 8);
    window.setTimeout(() => void flush(), 280);
  }

  async function act(action: Action) {
    unlockAudio();
    const res = (await sendAction({ data: { action } })) as {
      save?: Save;
      points?: number;
      error?: string;
      fx?: { text?: string };
    };
    if (res.save) setSnap((prev) => (prev ? { ...prev, save: res.save as Save, points: res.points ?? prev.points } : prev));
    if (res.error) {
      setNotice(res.error);
      sfx.deny();
    } else if (res.fx?.text && action.type !== "choose") {
      setNotice(res.fx.text);
      if (action.type === "merge") sfx.merge();
      else sfx.coin();
    }
  }

  if (!snap || !save) return <Splash />;

  const hour = new Date().getHours();
  const night = save.clock === "night" || (save.clock === "auto" && (hour < 7 || hour >= 19));
  const rain = new Date().getMinutes() % 4 === 0;
  const league = leagueFor(save.profitPerHour);
  const leagueIndex = LEAGUES.findIndex((item) => item.id === league.id);
  const nextLeague = LEAGUES[leagueIndex + 1];
  const dir = lang === "ar" ? "rtl" : "ltr";

  const go = (next: Screen) => {
    setScreen(next);
    if (["friends", "messages", "mail", "clans"].includes(next)) void refreshSocial().catch(() => setNotice("Reconnecting"));
  };

  return (
    <main className={`shell ${night ? "" : "day"}`} dir={dir}>
      {rain && <div className="rain" />}
      <header style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 16px 0" }}>
        <div>
          <div className="num" style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{formatNum(save.coins)}</div>
          <div style={{ color: "var(--color-muted)", fontSize: 13 }}>{formatNum(save.profitPerHour)} {t("hourShort")}</div>
        </div>
        <div style={{ textAlign: dir === "rtl" ? "left" : "right", fontSize: 13 }}>
          <div>{league.name}</div>
          <div style={{ color: "var(--color-muted)" }}>{t("level")} {save.level}</div>
          <div className="num" style={{ color: "var(--color-muted)" }}>{Math.floor(save.energy)}/{save.energyMax}</div>
        </div>
      </header>
      <div style={{ margin: "8px 16px 0", height: 4, borderRadius: 99, background: "var(--color-line)" }}>
        <div style={{ width: `${Math.min(100, (save.energy / save.energyMax) * 100)}%`, height: "100%", borderRadius: 99, background: "var(--color-clay)" }} />
      </div>
      {notice && (
        <button type="button" onClick={() => setNotice("")} style={{ margin: "8px 16px 0", textAlign: "left", color: "var(--color-muted)", background: "transparent", border: 0 }}>
          {notice}
        </button>
      )}
      <section className="scroll">
        {snap.profile.banned ? (
          <Appeal t={t} appeal={appeal} setAppeal={setAppeal} />
        ) : (
          <Body
            screen={screen}
            save={save}
            snap={snap}
            social={social}
            t={t}
            quality={quality}
            reduced={reduced}
            tapToken={tapToken}
            fx={fx}
            petId={petId}
            setPetId={setPetId}
            buildId={buildId}
            setBuildId={setBuildId}
            speciesFilter={speciesFilter}
            setSpeciesFilter={setSpeciesFilter}
            battle={battle}
            setBattle={setBattle}
            q={q}
            setQ={setQ}
            results={results}
            setResults={setResults}
            draft={draft}
            setDraft={setDraft}
            mailKind={mailKind}
            setMailKind={setMailKind}
            mailTo={mailTo}
            setMailTo={setMailTo}
            code={code}
            setCode={setCode}
            wallet={wallet}
            setWallet={setWallet}
            clanName={clanName}
            setClanName={setClanName}
            clanId={clanId}
            setClanId={setClanId}
            appeal={appeal}
            setAppeal={setAppeal}
            gameId={gameId}
            setGameId={setGameId}
            nextLeague={nextLeague?.name}
            onTap={tap}
            act={act}
            go={go}
            refreshSocial={refreshSocial}
            setNotice={setNotice}
            setSnap={setSnap}
          />
        )}
      </section>
      <nav style={{ display: "flex", borderTop: "1px solid var(--color-line)", paddingBottom: "env(safe-area-inset-bottom)" }}>
        <Nav icon={<PawPrint size={18} />} label={t("navTap")} on={screen === "tap"} onClick={() => go("tap")} />
        <Nav icon={<Cat size={18} />} label={t("navPets")} on={screen === "pets"} onClick={() => go("pets")} />
        <Nav icon={<Layers size={18} />} label={t("navMerge")} on={screen === "merge"} onClick={() => go("merge")} />
        <Nav icon={<Building2 size={18} />} label={t("navEmpire")} on={screen === "empire"} onClick={() => go("empire")} />
        <Nav icon={<Users size={18} />} label={t("navFriends")} on={screen === "friends"} onClick={() => go("friends")} />
        <Nav icon={<Bird size={18} />} label={t("navMore")} on={screen === "more" || MORE.includes(screen)} onClick={() => go("more")} />
      </nav>
    </main>
  );
}

function Nav({ icon, label, on, onClick }: { icon: ReactNode; label: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="nav-btn" data-on={on} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}

function resolveQuality(pref: Quality | "auto"): Quality {
  if (pref !== "auto") return pref;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (mem <= 2 || cores <= 2) return "low";
  if (mem <= 4) return "medium";
  if (mem >= 8 && cores >= 8) return "ultra";
  return "high";
}

function Appeal({ t, appeal, setAppeal }: { t: (k: Key) => string; appeal: string; setAppeal: (v: string) => void }) {
  return (
    <div className="panel" style={{ display: "grid", gap: 10 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("banned")}</h2>
      <textarea value={appeal} onChange={(e) => setAppeal(e.target.value)} style={{ minHeight: 80, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: 8 }} />
      <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: { type: "appeal", text: appeal } } })}>
        {t("appeal")}
      </button>
    </div>
  );
}

function Body(props: {
  screen: Screen;
  save: Save;
  snap: Snap;
  social: SocialSnap | null;
  t: (k: Key) => string;
  quality: Quality;
  reduced: boolean;
  tapToken: number;
  fx: { id: number; text: string } | null;
  petId: string | null;
  setPetId: (id: string | null) => void;
  buildId: string;
  setBuildId: (id: string) => void;
  speciesFilter: Species | "all";
  setSpeciesFilter: (v: Species | "all") => void;
  battle: Array<"strike" | "guard" | "skill">;
  setBattle: (v: Array<"strike" | "guard" | "skill">) => void;
  q: string;
  setQ: (v: string) => void;
  results: BoardRow[];
  setResults: (v: BoardRow[]) => void;
  draft: string;
  setDraft: (v: string) => void;
  mailKind: string;
  setMailKind: (v: string) => void;
  mailTo: string;
  setMailTo: (v: string) => void;
  code: string;
  setCode: (v: string) => void;
  wallet: string;
  setWallet: (v: string) => void;
  clanName: string;
  setClanName: (v: string) => void;
  clanId: string;
  setClanId: (v: string) => void;
  appeal: string;
  setAppeal: (v: string) => void;
  gameId: string;
  setGameId: (v: string) => void;
  nextLeague?: string;
  onTap: (n?: number) => void;
  act: (a: Action) => Promise<void>;
  go: (s: Screen) => void;
  refreshSocial: () => Promise<void>;
  setNotice: (v: string) => void;
  setSnap: (fn: (prev: Snap | null) => Snap | null) => void;
}) {
  const { screen, save, snap, t, act, go } = props;
  if (snap.profile.banned && screen !== "support") return <Appeal t={t} appeal={props.appeal} setAppeal={props.setAppeal} />;
  if (!save.chosen) {
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 32 }}>{t("chooseTitle")}</h2>
        <p style={{ color: "var(--color-muted)" }}>{t("chooseBody")}</p>
        {(["cat", "dog", "owl"] as Species[]).map((species) => (
          <button key={species} type="button" className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }} onClick={() => void act({ type: "choose", species })}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: 24 }}>{t(species)}</span>
            <span style={{ color: "var(--color-muted)" }}>{species === "cat" ? t("income") : species === "dog" ? t("team") : t("research")}</span>
          </button>
        ))}
      </div>
    );
  }

  if (screen === "tap") return <TapView {...props} />;
  if (screen === "pets") return <PetsView {...props} />;
  if (screen === "merge") return <MergeView {...props} />;
  if (screen === "empire") return <EmpireView {...props} />;
  if (screen === "friends") return <FriendsView {...props} />;
  if (screen === "more") return <MoreView {...props} />;
  if (screen === "city") return <CityView {...props} />;
  if (screen === "collection") return <CollectionView {...props} />;
  if (screen === "games" || screen === "play") return <GamesView {...props} />;
  if (screen === "arena") return <ArenaView {...props} />;
  if (screen === "expedition") return <ExpeditionView {...props} />;
  if (screen === "market" || screen === "shop") return <MarketView shop={screen === "shop"} {...props} />;
  if (screen === "earn") return <TasksView {...props} />;
  if (screen === "achievements") return <AchieveView {...props} />;
  if (screen === "leaderboard") return <BoardView {...props} />;
  if (screen === "story") return <StoryView {...props} />;
  if (screen === "airdrop") return <AirdropView {...props} />;
  if (screen === "pass") return <PassView {...props} />;
  if (screen === "settings" || screen === "profile") return <SettingsView profile={screen === "profile"} {...props} />;
  if (screen === "support") return <SupportView {...props} />;
  if (screen === "mail") return <MailView {...props} />;
  if (screen === "messages") return <ChatView {...props} />;
  if (screen === "clans") return <ClanView {...props} />;
  return <MoreView {...props} />;
}

function TapView(p: Parameters<typeof Body>[0]) {
  const { save, t, quality, reduced, tapToken, fx, onTap, act, snap } = p;
  if (!snap.flags.tap) return <p>{t("closed")}</p>;
  return (
    <div>
      {save.tutorial < 2 && (
        <div className="panel" style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", gap: 8 }}>
          <p>{t("tutorial")}</p>
          <button type="button" className="btn" onClick={() => void act({ type: "tutorial" })}>{t("skip")}</button>
        </div>
      )}
      <div style={{ position: "relative" }}>
        <button type="button" onPointerDown={(e) => onTap(e.shiftKey ? 3 : 1)} style={{ width: "100%", background: "transparent", border: 0, padding: 0 }}>
          <Hero species={save.species} quality={quality} tapToken={tapToken} cosmetic={save.equipped} reduced={reduced || !save.settings.shake} />
        </button>
        {fx && <span key={fx.id} className="float-coin">{fx.text}</span>}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className="btn primary" style={{ flex: 1 }} onClick={() => void act({ type: "turbo" })}>{t("turbo")} {save.dailyBoosts.turbo}</button>
        <button type="button" className="btn" style={{ flex: 1 }} onClick={() => void act({ type: "refill" })}>{t("refill")} {save.dailyBoosts.refill}</button>
      </div>
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {(["power", "energy", "regen", "crit"] as const).map((kind) => (
          <button key={kind} type="button" className="panel" style={{ display: "flex", justifyContent: "space-between" }} onClick={() => void act({ type: "upgrade", kind })}>
            <span>{t(kind === "power" ? "upPower" : kind === "energy" ? "upEnergy" : kind === "regen" ? "upRegen" : "upCrit")}</span>
            <span className="num">{formatNum(upgradeCost(kind, save.upgrades[kind]))}</span>
          </button>
        ))}
      </div>
      <p style={{ marginTop: 8, color: "var(--color-muted)", fontSize: 13 }}>{t("synergy")}</p>
    </div>
  );
}

function PetsView(p: Parameters<typeof Body>[0]) {
  const { save, t, act, petId, setPetId } = p;
  const pet = save.pets.find((item) => item.uid === petId) ?? save.pets[0];
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("navPets")}</h2>
      {pet && (
        <article className="panel" style={{ display: "grid", gap: 6 }}>
          <strong>{animalOf(pet.animalId)?.name}</strong>
          <p style={{ color: "var(--color-muted)" }}>{animalOf(pet.animalId)?.lore}</p>
          <p className="num">{t("mood")} {Math.round(pet.mood)} · {t("bond")} {Math.round(pet.bond)} · {t("level")} {pet.level} · {t("rest")} {Math.round(pet.energy)}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn" onClick={() => void act({ type: "feed", uid: pet.uid })}>{t("feed")}</button>
            <button type="button" className="btn" onClick={() => void act({ type: "play", uid: pet.uid })}>{t("play")}</button>
            <button type="button" className="btn" onClick={() => void act({ type: "train", uid: pet.uid })}>{t("train")}</button>
          </div>
        </article>
      )}
      {save.pets.map((item) => (
        <button key={item.uid} type="button" className="btn" onClick={() => setPetId(item.uid)} style={{ justifyContent: "space-between", display: "flex" }}>
          <span>{animalOf(item.animalId)?.name}</span>
          <span className="num">{formatNum(animalOf(item.animalId)?.income ?? 0)}{p.t("hourShort")}</span>
        </button>
      ))}
    </div>
  );
}

function MergeView(p: Parameters<typeof Body>[0]) {
  const { save, t, act, snap } = p;
  const drag = useRef<number | null>(null);
  if (!snap.flags.merge) return <p>{t("closed")}</p>;
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("navMerge")}</h2>
      <p style={{ color: "var(--color-muted)" }}>{t("mergeHint")}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
        {save.merge.slice(0, save.mergeSlots).map((cell, index) => (
          <button
            key={index}
            type="button"
            data-cell={index}
            className="btn"
            style={{ height: 72 }}
            onPointerDown={() => (drag.current = index)}
            onPointerUp={(e) => {
              const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-cell]");
              const target = el?.getAttribute("data-cell");
              if (drag.current !== null && target !== null) void act({ type: "merge", a: drag.current, b: Number(target) });
              drag.current = null;
            }}
          >
            {cell ? `${cell.species} ${cell.level}` : ""}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className="btn primary" onClick={() => void act({ type: "spawn" })}>{t("spawn")}</button>
        <button type="button" className="btn" onClick={() => void act({ type: "buySlot" })}>{t("expand")}</button>
        <button type="button" className="btn" onClick={() => void act(save.autoMerge ? { type: "autoMerge" } : { type: "buyAuto" })}>{save.autoMerge ? t("auto") : t("buy")}</button>
      </div>
    </div>
  );
}

function EmpireView(p: Parameters<typeof Body>[0]) {
  const { save, t, act, snap } = p;
  const [cat, setCat] = useState(EMPIRE[0].category);
  if (!snap.flags.empire) return <p>{t("closed")}</p>;
  const cards = EMPIRE.filter((card) => card.category === cat);
  const combo = dailyCombo(Date.now());
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("navEmpire")}</h2>
      <div style={{ display: "flex", gap: 6, overflow: "auto" }}>
        {[...new Set(EMPIRE.map((card) => card.category))].map((name) => (
          <button key={name} type="button" className="btn" onClick={() => setCat(name)} style={{ background: cat === name ? "var(--color-accent)" : undefined, color: cat === name ? "var(--color-accent-ink)" : undefined }}>{name}</button>
        ))}
      </div>
      <p style={{ color: "var(--color-muted)" }}>{t("combo")}: {combo.map((id) => EMPIRE.find((c) => c.id === id)?.name).join(" · ")}</p>
      {cards.map((card) => {
        const level = save.empire[card.id] ?? 0;
        const locked = card.requires && (save.empire[card.requires] ?? 0) < 1;
        return (
          <button key={card.id} type="button" className="panel" style={{ textAlign: "left" }} disabled={Boolean(locked) || level >= 10} onClick={() => void act({ type: "buyEmpire", id: card.id })}>
            <strong>{card.name}</strong>
            <span style={{ float: "right" }} className="num">{level}/10</span>
            <p style={{ color: "var(--color-muted)", fontSize: 13 }}>{card.desc}</p>
            <p className="num">{locked ? t("locked") : formatNum(empireLevelCost(card.id, level + 1))} · +{formatNum(card.basePph)}{t("hourShort")}</p>
            {combo.includes(card.id) && level > 0 && !save.comboMarks.includes(card.id) && (
              <span className="btn" style={{ display: "inline-flex", alignItems: "center", marginTop: 6 }} onClick={(e) => { e.stopPropagation(); void act({ type: "markCombo", id: card.id }); }}>{t("mark")}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function FriendsView(p: Parameters<typeof Body>[0]) {
  const { t, social, q, setQ, results, setResults, act, save } = p;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("navFriends")}</h2>
      <div style={{ display: "flex", gap: 8 }}>
        <input value={q} placeholder={t("searchPh")} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
        <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "search", q } } }).then((res) => setResults((res as { results?: BoardRow[] }).results ?? []))}>{t("search")}</button>
      </div>
      {results.map((row) => (
        <button key={row.publicId} type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "request", publicId: row.publicId } } }).then(() => p.setNotice(t("add")))}>
          {row.name} · {row.publicId}
        </button>
      ))}
      <h3>{t("citizen")}</h3>
      {CITIZENS.map((c) => (
        <article key={c.id} className="panel">
          <strong>{c.name}</strong> · {c.role}
          <p style={{ color: "var(--color-muted)" }}>{c.line}</p>
          <button type="button" className="btn" disabled={save.npcFriends.includes(c.id)} onClick={() => void act({ type: "npcFriend", id: c.id })}>{save.npcFriends.includes(c.id) ? t("owned") : t("add")}</button>
        </article>
      ))}
      <h3>{t("accept")}</h3>
      {(social?.requests ?? []).map((row) => (
        <button key={row.publicId} type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "accept", publicId: row.publicId } } }).then(() => p.refreshSocial())}>{row.name}</button>
      ))}
      {(social?.friends ?? []).map((row) => (
        <div key={row.publicId} className="panel" style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{row.name} · {row.league}</span>
          <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "remove", publicId: row.publicId } } }).then(() => p.refreshSocial())}>{t("leave")}</button>
        </div>
      ))}
    </div>
  );
}

function MoreView(p: Parameters<typeof Body>[0]) {
  const { t, go } = p;
  const labels: Record<string, Key> = {
    city: "city", arena: "arena", games: "games", clans: "clans", expedition: "expedition", market: "market", shop: "shop", collection: "collection", messages: "messages", mail: "mail", achievements: "achievements", leaderboard: "board", earn: "earn", airdrop: "airdrop", pass: "pass", story: "story", profile: "profile", settings: "settings", support: "support",
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      <h2 style={{ gridColumn: "1 / -1", fontFamily: "var(--font-display)", fontSize: 28 }}>{t("menu")}</h2>
      {MORE.map((id) => (
        <button key={id} type="button" className="panel" onClick={() => go(id)}>{t(labels[id])}</button>
      ))}
    </div>
  );
}

function CityView(p: Parameters<typeof Body>[0]) {
  const { save, t, act, buildId, setBuildId, snap } = p;
  if (!snap.flags.city) return <p>{t("closed")}</p>;
  const night = save.clock !== "day";
  return (
    <div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("city")}</h2>
      <p style={{ color: "var(--color-muted)" }}>{t("plot")} {save.citySize}×{save.citySize} · {t("population")} {save.city.length} · {t("weather")} {new Date().getMinutes() % 4 === 0 ? t("rain") : t("clear")}</p>
      <div style={{ display: "flex", gap: 8, margin: "8px 0" }}>
        <button type="button" className="btn" onClick={() => void act({ type: "setClock", clock: night ? "day" : "night" })}>{night ? t("day") : t("night")}</button>
        <button type="button" className="btn" onClick={() => void act({ type: "expandCity" })}>{t("expand")}</button>
      </div>
      <div style={{ display: "flex", gap: 6, overflow: "auto", marginBottom: 8 }}>
        {BUILDINGS.map((b) => (
          <button key={b.id} type="button" className="btn" style={{ background: buildId === b.id ? "var(--color-accent)" : undefined, color: buildId === b.id ? "var(--color-accent-ink)" : undefined }} onClick={() => setBuildId(b.id)}>{b.name}</button>
        ))}
      </div>
      <div className="iso">
        {Array.from({ length: save.citySize * save.citySize }, (_, i) => {
          const x = i % save.citySize;
          const y = Math.floor(i / save.citySize);
          const placed = save.city.find((b) => b.x === x && b.y === y);
          const def = placed ? buildingDef(placed.id) : undefined;
          const left = 180 + (x - y) * 36;
          const top = 40 + (x + y) * 22;
          return (
            <button key={i} type="button" className="plot" style={{ left, top }} onClick={() => void act(placed ? { type: "upgradeBuilding", x, y } : { type: "place", id: buildId, x, y })}>
              {def && <span className="block" style={{ height: 16 + (placed?.level ?? 1) * 10, bottom: 20 }}>{def.name}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CollectionView(p: Parameters<typeof Body>[0]) {
  const { save, t, act, speciesFilter, setSpeciesFilter } = p;
  const owned = new Set(save.pets.map((pet) => pet.animalId));
  const list = ANIMALS.filter((a) => speciesFilter === "all" || a.species === speciesFilter);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("collection")} {owned.size}/150</h2>
      <div style={{ display: "flex", gap: 6 }}>
        {(["all", "cat", "dog", "owl"] as const).map((id) => (
          <button key={id} type="button" className="btn" onClick={() => setSpeciesFilter(id === "all" ? "all" : id)}>{id === "all" ? t("auto") : t(id)}</button>
        ))}
      </div>
      {list.map((animal) => {
        const secret = animal.rarity === "secret" && !owned.has(animal.id);
        return (
          <article key={animal.id} className="panel">
            <strong>{secret ? "—" : animal.name}</strong>
            <p style={{ color: "var(--color-muted)", fontSize: 13 }}>{animal.rarity} · {animal.trait} · {animal.specialty} · {animal.pattern} · {animal.accessory}</p>
            {!secret && !owned.has(animal.id) && animal.rarity !== "secret" && (
              <button type="button" className="btn" onClick={() => void act({ type: "buyAnimal", id: animal.id })}>{t("buy")} {formatNum(RARITY_COST[animal.rarity])}</button>
            )}
            {owned.has(animal.id) && <span>{t("owned")}</span>}
          </article>
        );
      })}
    </div>
  );
}

function GamesView(p: Parameters<typeof Body>[0]) {
  const { t, screen, gameId, setGameId, go, act, snap, save } = p;
  if (!snap.flags.games) return <p>{t("closed")}</p>;
  if (screen === "play") {
    return (
      <MiniGame
        id={gameId}
        onClose={() => go("games")}
        onFinish={(score, ms) => void act({ type: "finishMini", id: gameId, score, ms })}
      />
    );
  }
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("games")}</h2>
      {MINIGAMES.map((game) => {
        const cool = (save.miniCooldown[game.id] ?? 0) > Date.now();
        return (
          <button key={game.id} type="button" className="panel" style={{ textAlign: "left" }} disabled={cool} onClick={() => { setGameId(game.id); go("play"); }}>
            <strong>{game.name}</strong>
            <p style={{ color: "var(--color-muted)" }}>{game.blurb}</p>
            {cool && <span>{t("cooldown")}</span>}
          </button>
        );
      })}
    </div>
  );
}

function ArenaView(p: Parameters<typeof Body>[0]) {
  const { save, t, act, battle, setBattle, snap } = p;
  if (!snap.flags.arena) return <p>{t("closed")}</p>;
  const add = (c: "strike" | "guard" | "skill") => setBattle([...battle, c].slice(-5));
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("arena")}</h2>
      <p>{t("synergy")}</p>
      <p className="num">{t("team")} {Math.round(teamPower(save))}</p>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className="btn" onClick={() => add("strike")}>{t("strike")}</button>
        <button type="button" className="btn" onClick={() => add("guard")}>{t("guard")}</button>
        <button type="button" className="btn" onClick={() => add("skill")}>{t("skill")}</button>
      </div>
      <p>{battle.join(" · ") || t("empty")}</p>
      <button type="button" className="btn primary" onClick={() => void act({ type: "battle", choices: battle.length ? battle : ["strike", "guard", "skill"], foe: "hearth-boss" }).then(() => setBattle([]))}>{t("battle")}</button>
    </div>
  );
}

function ExpeditionView(p: Parameters<typeof Body>[0]) {
  const { save, t, act, petId, snap } = p;
  if (!snap.flags.expedition) return <p>{t("closed")}</p>;
  const uid = petId && save.pets.some((pet) => pet.uid === petId) ? petId : save.pets[0]?.uid;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("expedition")}</h2>
      {save.expeditions.filter((trip) => !trip.claimed).map((trip) => (
        <button key={trip.id} type="button" className="panel" onClick={() => void act({ type: "claimExpedition", id: trip.id })}>
          {LOCATIONS.find((l) => l.id === trip.locationId)?.name} · {Date.now() >= trip.endsAt ? t("collect") : t("out")}
        </button>
      ))}
      {LOCATIONS.map((loc) => (
        <article key={loc.id} className="panel">
          <strong>{loc.name}</strong>
          <p style={{ color: "var(--color-muted)", fontSize: 13 }}>{loc.lore}</p>
          <button type="button" className="btn" disabled={!uid || save.story < loc.story} onClick={() => uid && void act({ type: "startExpedition", uid, locationId: loc.id })}>
            {save.story < loc.story ? t("locked") : `${t("scout")} · ${loc.seconds}s`}
          </button>
        </article>
      ))}
    </div>
  );
}

function MarketView({ shop, ...p }: Parameters<typeof Body>[0] & { shop: boolean }) {
  const { save, t, act } = p;
  if (!shop) {
    return (
      <div style={{ display: "grid", gap: 8 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("market")}</h2>
        {Object.entries(RESOURCE_PRICE).map(([kind, price]) => (
          <div key={kind} className="panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{t(kind === "feed" ? "feedItem" : (kind as Key))} · {save.inventory[kind] ?? 0}</span>
            <span style={{ display: "flex", gap: 6 }}>
              <button type="button" className="btn" onClick={() => void act({ type: "buyResource", kind, n: 1 })}>{t("buy")} {price}</button>
              <button type="button" className="btn" onClick={() => void act({ type: "sellResource", kind, n: 1 })}>{t("sell")}</button>
            </span>
          </div>
        ))}
        <p style={{ color: "var(--color-muted)" }}>{t("danger")}</p>
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("shop")}</h2>
      <p style={{ color: "var(--color-muted)" }}>{t("danger")}</p>
      {COSMETICS.map((item) => (
        <button key={item.id} type="button" className="panel" style={{ textAlign: "left" }} onClick={() => void act({ type: "equip", id: item.id })}>
          <strong>{item.name}</strong>
          <p>{item.desc}</p>
          <span className="num">{save.cosmetics.includes(item.id) ? t("equip") : formatNum(item.cost)}</span>
        </button>
      ))}
    </div>
  );
}

function TasksView(p: Parameters<typeof Body>[0]) {
  const { save, t, act } = p;
  const board = boardTasks(Date.now());
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("earn")}</h2>
      <button type="button" className="btn primary" onClick={() => void act({ type: "claimDaily" })}>{t("daily")}</button>
      {board.map((task) => {
        const have = task.cadence === "daily" ? (save.counters.dayN[task.metric] ?? 0) : (save.counters.weekN[task.metric] ?? 0);
        const stamp = task.cadence === "daily" ? save.counters.day : save.counters.week;
        const claimed = save.tasksClaimed[task.id] === stamp;
        return (
          <button key={task.id} type="button" className="panel" disabled={claimed || have < task.target} onClick={() => void act({ type: "claimTask", id: task.id })}>
            {task.title} · {Math.min(have, task.target)}/{task.target} {claimed ? t("claimAllDone") : t("claim")}
          </button>
        );
      })}
    </div>
  );
}

function AchieveView(p: Parameters<typeof Body>[0]) {
  const { save, t, act } = p;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("achievements")}</h2>
      {ACHIEVEMENTS.slice(0, 80).map((item) => (
        <button key={item.id} type="button" className="btn" disabled={Boolean(save.achievements[item.id])} onClick={() => void act({ type: "claimAchievement", id: item.id })}>
          {item.name} · {item.desc}
        </button>
      ))}
      <p style={{ color: "var(--color-muted)" }}>{ACHIEVEMENTS.length} records. The rest claim the same way from the journal as you reach them.</p>
      {ACHIEVEMENTS.slice(80).filter((item) => !save.achievements[item.id]).slice(0, 40).map((item) => (
        <button key={item.id} type="button" className="btn" onClick={() => void act({ type: "claimAchievement", id: item.id })}>{item.name}</button>
      ))}
    </div>
  );
}

function BoardView(p: Parameters<typeof Body>[0]) {
  const { snap, t } = p;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("board")}</h2>
      {snap.leaderboard.map((row, i) => (
        <div key={row.publicId} className="panel" style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{i + 1}. {row.name}</span>
          <span className="num">{formatNum(row.perHour)}{t("hourShort")} · {row.league}</span>
        </div>
      ))}
      {snap.leaderboard.length <= 1 && <p style={{ color: "var(--color-muted)" }}>{t("firstKeeper")}</p>}
    </div>
  );
}

function StoryView(p: Parameters<typeof Body>[0]) {
  const { save, t } = p;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("story")}</h2>
      {STORY.map((chapter, index) => (
        <article key={chapter.title} className="panel" style={{ opacity: index < save.story ? 1 : index === save.story ? 1 : 0.45 }}>
          <p style={{ color: "var(--color-muted)" }}>{t("chapter")} {index + 1}</p>
          <strong>{chapter.title}</strong>
          <p>{chapter.body}</p>
          <p>{chapter.need}</p>
          <span>{index < save.story ? t("claimAllDone") : index === save.story ? t("resume") : t("locked")}</span>
        </article>
      ))}
    </div>
  );
}

function AirdropView(p: Parameters<typeof Body>[0]) {
  const { save, snap, t, wallet, setWallet, setNotice } = p;
  const checks = [
    save.totalTaps >= 30,
    Boolean(snap.profile.wallet),
    save.suspicious < 25,
    !snap.profile.banned,
  ];
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("airdrop")}</h2>
      <p className="num" style={{ fontFamily: "var(--font-display)", fontSize: 36 }}>{formatNum(snap.points)}</p>
      <p>{t("airdropNote")}</p>
      <p style={{ color: "var(--color-muted)" }}>{t("formula")}: taps×0.02 + earned×0.001 + pets×25 + empire levels×10 + buildings×15 + achievements×20 + referrals×50 + pass×10 + income×0.01. Gifts are not in the formula.</p>
      <p>{t("eligible")}: {checks.every(Boolean) ? t("open") : t("locked")}</p>
      <p>{t("proof")}: {snap.profile.wallet ? t("unverified") : t("off")} · {snap.profile.telegram}</p>
      <input value={wallet} placeholder="EQ… / UQ…" onChange={(e) => setWallet(e.target.value)} style={{ height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
      <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "wallet", address: wallet } } }).then((res) => setNotice((res as { error?: string }).error ?? t("connect")))}>{t("connect")}</button>
      <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: { type: "testnet" } } }).then((res) => setNotice((res as { error?: string }).error ?? t("testnet")))}>{t("testnet")}</button>
      <p>{t("noToken")}</p>
    </div>
  );
}

function PassView(p: Parameters<typeof Body>[0]) {
  const { save, t, act } = p;
  const level = passLevel(save);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("pass")} {level}/30</h2>
      <button type="button" className="btn primary" onClick={() => void act({ type: "claimPass" })}>{t("claim")}</button>
      <p style={{ color: "var(--color-muted)" }}>{t("danger")}</p>
    </div>
  );
}

function SettingsView({ profile, ...p }: Parameters<typeof Body>[0] & { profile: boolean }) {
  const { save, snap, t, act, code, setCode, setNotice } = p;
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/?ref=${snap.profile.publicId}`;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{profile ? t("profile") : t("settings")}</h2>
      <p>{t("yourId")}: {snap.profile.publicId}</p>
      <p>{snap.profile.name} · {t("referral")} {snap.profile.referrals}</p>
      <button type="button" className="btn" onClick={() => void navigator.clipboard.writeText(link).then(() => setNotice(t("copyDone")))}>{t("copy")}</button>
      <a className="btn" style={{ display: "inline-flex", alignItems: "center" }} href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("CatTapper Pro")}`}>{t("invite")}</a>
      <label>{t("language")}</label>
      <select value={save.settings.lang} onChange={(e) => void act({ type: "settings", patch: { lang: e.target.value as Save["settings"]["lang"] } })} style={{ height: 44, borderRadius: 12, background: "transparent", border: "1px solid var(--color-line)" }}>
        {LANGS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <label>{t("quality")}</label>
      <select value={save.settings.quality} onChange={(e) => void act({ type: "settings", patch: { quality: e.target.value as Save["settings"]["quality"] } })} style={{ height: 44, borderRadius: 12, background: "transparent", border: "1px solid var(--color-line)" }}>
        {(["auto", "low", "medium", "high", "ultra"] as const).map((id) => <option key={id} value={id}>{t(id === "auto" ? "auto" : id)}</option>)}
      </select>
      <button type="button" className="btn" onClick={() => void act({ type: "settings", patch: { sound: !save.settings.sound } })}>{t("sound")} {save.settings.sound ? t("on") : t("off")}</button>
      <button type="button" className="btn" onClick={() => void act({ type: "settings", patch: { haptics: !save.settings.haptics } })}>{t("haptics")} {save.settings.haptics ? t("on") : t("off")}</button>
      <button type="button" className="btn" onClick={() => void act({ type: "settings", patch: { shake: !save.settings.shake } })}>{t("shake")} {save.settings.shake ? t("on") : t("off")}</button>
      <button type="button" className="btn" onClick={() => void act({ type: "settings", patch: { saferChat: !save.settings.saferChat } })}>{t("safer")} {save.settings.saferChat ? t("on") : t("off")}</button>
      <p style={{ color: "var(--color-muted)" }}>{t("minor")}</p>
      <div style={{ display: "flex", gap: 8 }}>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("code")} style={{ flex: 1, height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
        <button type="button" className="btn" onClick={() => void act({ type: "redeemCode", code })}>{t("claim")}</button>
      </div>
    </div>
  );
}

function SupportView(p: Parameters<typeof Body>[0]) {
  const { t, appeal, setAppeal } = p;
  return (
    <div className="panel" style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("support")}</h2>
      <p>{t("supportBody")}</p>
      <p>{t("botNote")}</p>
      <textarea value={appeal} onChange={(e) => setAppeal(e.target.value)} style={{ minHeight: 80, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: 8 }} />
      <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: { type: "appeal", text: appeal } } })}>{t("appeal")}</button>
      <a href="/admin">{t("admin")}</a>
    </div>
  );
}

function MailView(p: Parameters<typeof Body>[0]) {
  const { t, social, mailKind, setMailKind, mailTo, setMailTo, act, save, refreshSocial } = p;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("mail")}</h2>
      <p>{t("blockedLinks")}</p>
      <select value={mailTo} onChange={(e) => setMailTo(e.target.value)} style={{ height: 44, borderRadius: 12, background: "transparent", border: "1px solid var(--color-line)" }}>
        {CITIZENS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        {(social?.friends ?? []).filter((f) => f.status === "accepted").map((f) => <option key={f.publicId} value={f.publicId}>{f.name}</option>)}
      </select>
      <select value={mailKind} onChange={(e) => setMailKind(e.target.value)} style={{ height: 44, borderRadius: 12, background: "transparent", border: "1px solid var(--color-line)" }}>
        {["feed", "fish", "wood", "stone", "spark"].map((kind) => <option key={kind} value={kind}>{kind} ({save.inventory[kind] ?? 0})</option>)}
      </select>
      <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: { type: "mail", publicId: mailTo, kind: mailKind, amount: 1, note: "For the hearth" } } }).then(() => refreshSocial())}>{t("send")}</button>
      {(social?.mail ?? []).map((row) => (
        <button key={row.id} type="button" className="panel" disabled={row.claimed} onClick={() => void socialAction({ data: { action: { type: "claimMail", id: row.id } } }).then((res) => {
          const saveNext = (res as { save?: Save }).save;
          if (saveNext) p.setSnap((prev) => (prev ? { ...prev, save: saveNext } : prev));
          return refreshSocial();
        })}>
          {row.fromName} · {row.kind} × {row.amount} {row.claimed ? t("claimAllDone") : t("collect")}
        </button>
      ))}
      {(social?.mail ?? []).length === 0 && <p>{t("empty")}</p>}
    </div>
  );
}

function ChatView(p: Parameters<typeof Body>[0]) {
  const { t, social, draft, setDraft, save, refreshSocial } = p;
  const channel = save.settings.saferChat ? "clan" : "world";
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("messages")}</h2>
      <p style={{ color: "var(--color-muted)" }}>{t("blockedLinks")}</p>
      {(social?.messages ?? []).map((msg) => (
        <p key={msg.id}><strong>{msg.fromName}</strong> {msg.body}</p>
      ))}
      <div style={{ display: "flex", gap: 8 }}>
        <input value={draft} placeholder={t("chatPlaceholder")} onChange={(e) => setDraft(e.target.value)} style={{ flex: 1, height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
        <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: { type: "message", channel, body: draft } } }).then(() => { setDraft(""); return refreshSocial(); })}>{t("send")}</button>
      </div>
    </div>
  );
}

function ClanView(p: Parameters<typeof Body>[0]) {
  const { t, social, clanName, setClanName, clanId, setClanId, refreshSocial, snap } = p;
  if (!snap.flags.clans) return <p>{t("closed")}</p>;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28 }}>{t("clans")}</h2>
      {social?.clan ? (
        <article className="panel">
          <strong>{social.clan.name}</strong> · {social.clan.emblem} · {social.clan.role}
          <p>{social.clan.id}</p>
          <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "clanLeave" } } }).then(() => refreshSocial())}>{t("leave")}</button>
        </article>
      ) : (
        <>
          <input value={clanName} placeholder={t("clans")} onChange={(e) => setClanName(e.target.value)} style={{ height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
          <button type="button" className="btn primary" onClick={() => void socialAction({ data: { action: { type: "clanCreate", name: clanName || "Hearth", emblem: "Hearth" } } }).then(() => refreshSocial())}>{t("create")}</button>
          <input value={clanId} placeholder="clan-…" onChange={(e) => setClanId(e.target.value)} style={{ height: 44, borderRadius: 12, border: "1px solid var(--color-line)", background: "transparent", padding: "0 10px" }} />
          <button type="button" className="btn" onClick={() => void socialAction({ data: { action: { type: "clanJoin", id: clanId } } }).then(() => refreshSocial())}>{t("join")}</button>
        </>
      )}
    </div>
  );
}
