import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { CITIZENS } from "./catalog";
import {
  airdropScore,
  applyAction,
  createSave,
  leagueFor,
  type Action,
  type Save,
} from "./economy";

const ADMIN_PIN = "hearth-7";
const ITEM_KINDS = ["fish", "feed", "wood", "stone", "spark"] as const;

type Sql = Awaited<ReturnType<typeof import("@/lib/db").getSql>>;

export type PublicProfile = {
  publicId: string;
  name: string;
  coins: number;
  perHour: number;
  level: number;
  league: string;
  referrals: number;
  wallet: string | null;
  telegram: "off" | "unverified" | "verified";
  telegramUser: string | null;
  banned: boolean;
  createdAt: string;
};

export type BoardRow = { publicId: string; name: string; perHour: number; league: string; level: number };
export type MailRow = { id: string; fromName: string; kind: string; amount: number; note: string; claimed: boolean; createdAt: string };
export type MsgRow = { id: string; fromName: string; body: string; mine: boolean; createdAt: string };
export type FriendRow = { publicId: string; name: string; league: string; level: number; status: string };

function sanitizeName(name: string): string {
  const clean = name.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 24);
  return clean || "Keeper";
}

function makePublicId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "CT-";
  for (let i = 0; i < 6; i += 1) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

function readSave(state: unknown, now: number): Save {
  const raw = typeof state === "string" ? (JSON.parse(state) as Save) : (state as Save);
  const base = createSave(now);
  if (!raw || raw.v !== 1) return base;
  return {
    ...base,
    ...raw,
    settings: { ...base.settings, ...raw.settings },
    counters: raw.counters ?? base.counters,
    upgrades: { ...base.upgrades, ...raw.upgrades },
    inventory: { ...base.inventory, ...raw.inventory },
    dailyBoosts: raw.dailyBoosts ?? base.dailyBoosts,
    mailSentToday: raw.mailSentToday ?? base.mailSentToday,
  };
}

function stripUrls(text: string): string {
  return text.replace(/https?:\/\/\S+|www\.\S+|t\.me\/\S+/gi, "").replace(/\s+/g, " ").trim();
}

function abusive(text: string): boolean {
  return /\b(kill yourself|nigger|faggot)\b/i.test(text);
}

async function db(): Promise<Sql> {
  const { getSql } = await import("@/lib/db");
  return getSql();
}

async function log(sql: Sql, userId: string, action: string, detail: string) {
  await sql`insert into audit_log (user_id, action, detail) values (${userId}, ${action}, ${detail.slice(0, 240)})`;
}

function toProfile(row: Record<string, unknown>): PublicProfile {
  const verified = Boolean(row.telegram_verified);
  const username = (row.telegram_username as string | null) ?? null;
  return {
    publicId: String(row.public_id),
    name: String(row.display_name),
    coins: Number(row.coins ?? 0),
    perHour: Number(row.profit_per_hour ?? 0),
    level: Number(row.level ?? 1),
    league: String(row.league ?? "stray"),
    referrals: Number(row.referrals ?? 0),
    wallet: (row.wallet as string | null) ?? null,
    telegram: verified ? "verified" : username ? "unverified" : "off",
    telegramUser: verified ? username : null,
    banned: Boolean(row.banned),
    createdAt: String(row.created_at ?? ""),
  };
}

async function ensure(sql: Sql, userId: string): Promise<{ save: Save; revision: number; profile: PublicProfile; referrals: number }> {
  const now = Date.now();
  const found = await sql<Record<string, unknown>>`select * from profiles where user_id = ${userId}`;
  if (!found.length) {
    const names = await sql<{ name: string }>`select "name" from "user" where "id" = ${userId}`;
    const display = sanitizeName(names[0]?.name ?? "Keeper");
    let placed = false;
    for (let i = 0; i < 6 && !placed; i += 1) {
      const publicId = makePublicId();
      try {
        await sql`insert into profiles (user_id, public_id, display_name) values (${userId}, ${publicId}, ${display})`;
        placed = true;
      } catch {
        placed = false;
      }
    }
    if (!placed) throw new Error("Could not open a profile.");
    const fresh = createSave(now);
    await sql`insert into saves (user_id, state, revision) values (${userId}, ${JSON.stringify(fresh)}::jsonb, 1)`;
  }
  const rows = await sql<{ state: unknown; revision: number }>`select state, revision from saves where user_id = ${userId}`;
  const prof = await sql<Record<string, unknown>>`select * from profiles where user_id = ${userId}`;
  return {
    save: readSave(rows[0]?.state, now),
    revision: Number(rows[0]?.revision ?? 1),
    profile: toProfile(prof[0]),
    referrals: Number(prof[0]?.referrals ?? 0),
  };
}

async function commit(sql: Sql, userId: string, prevRev: number, save: Save): Promise<number | null> {
  const updated = await sql<{ revision: number }>`
    update saves
    set state = ${JSON.stringify(save)}::jsonb, revision = revision + 1, updated_at = now()
    where user_id = ${userId} and revision = ${prevRev}
    returning revision
  `;
  if (!updated.length) return null;
  const league = leagueFor(save.profitPerHour);
  await sql`
    update profiles
    set coins = ${save.coins},
        profit_per_hour = ${save.profitPerHour},
        level = ${save.level},
        league = ${league.id},
        taps = ${Math.round(save.totalTaps)},
        updated_at = now()
    where user_id = ${userId}
  `;
  return Number(updated[0].revision);
}

async function mutate(userId: string, change: (save: Save, referrals: number) => { save: Save; error?: string; fx?: { text: string; amount?: number; crit?: boolean } }) {
  const sql = await db();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const current = await ensure(sql, userId);
    if (current.profile.banned && change !== undefined) {
      const probe = change(current.save, current.referrals);
      if (probe.error !== "appeal-ok") {
        return { ...payload(current, current.referrals), error: "This hearth is closed." };
      }
    }
    const result = change(current.save, current.referrals);
    const revision = await commit(sql, userId, current.revision, result.save);
    if (revision === null) continue;
    const next = await ensure(sql, userId);
    return { ...payload({ ...next, save: result.save, revision }, next.referrals), error: result.error, fx: result.fx };
  }
  throw new Error("Save conflict");
}

function payload(
  current: { save: Save; revision: number; profile: PublicProfile },
  referrals: number,
) {
  return {
    save: current.save,
    revision: current.revision,
    profile: current.profile,
    points: airdropScore(current.save, referrals),
    serverNow: Date.now(),
  };
}

export const loadGame = createServerFn({ method: "POST" })
  .validator((data: { ref?: string }) => ({ ref: (data?.ref ?? "").slice(0, 16) }))
  .middleware([authMiddleware])
  .handler(async ({ context, data }) => {
    const sql = await db();
    const current = await ensure(sql, context.userId);
    if (data.ref && !current.save.counters.life.refApplied) {
      const ref = data.ref.toUpperCase();
      if (ref !== current.profile.publicId) {
        const host = await sql<{ user_id: string }>`select user_id from profiles where public_id = ${ref}`;
        if (host.length && host[0].user_id !== context.userId) {
          await sql`update profiles set referred_by = ${ref} where user_id = ${context.userId} and referred_by is null`;
          await sql`update profiles set referrals = referrals + 1 where user_id = ${host[0].user_id}`;
          await mutate(context.userId, (save) => {
            save.coins += 120;
            save.totalEarned += 120;
            save.counters.life.refApplied = 1;
            return { save, fx: { text: "Referral welcome", amount: 120 } };
          });
          const hostSave = await sql<{ state: unknown; revision: number }>`select state, revision from saves where user_id = ${host[0].user_id}`;
          if (hostSave.length) {
            const save = readSave(hostSave[0].state, Date.now());
            save.coins += 120;
            save.totalEarned += 120;
            save.counters.life.referrals = (save.counters.life.referrals ?? 0) + 1;
            await commit(sql, host[0].user_id, Number(hostSave[0].revision), save);
          }
        }
      }
    }
    const fresh = await ensure(sql, context.userId);
    const before = fresh.save.coins;
    const ticked = applyAction(fresh.save, { type: "tick" }, Date.now(), Math.random);
    const revision = await commit(sql, context.userId, fresh.revision, ticked.save);
    const flags = await sql<{ key: string; enabled: boolean }>`select key, enabled from feature_flags`;
    const board = await sql<Record<string, unknown>>`
      select public_id, display_name, profit_per_hour, league, level
      from profiles
      where banned = false
      order by profit_per_hour desc, taps desc
      limit 20
    `;
    const flagMap: Record<string, boolean> = {};
    for (const flag of flags) flagMap[flag.key] = Boolean(flag.enabled);
    const again = await ensure(sql, context.userId);
    return {
      ...payload({ save: ticked.save, revision: revision ?? again.revision, profile: again.profile }, again.referrals),
      flags: flagMap,
      leaderboard: board.map((row) => ({
        publicId: String(row.public_id),
        name: String(row.display_name),
        perHour: Number(row.profit_per_hour ?? 0),
        league: String(row.league),
        level: Number(row.level ?? 1),
      })),
      offline: Math.max(0, ticked.save.coins - before),
    };
  });

export const sendAction = createServerFn({ method: "POST" })
  .validator((data: { action: Action }) => {
    if (!data?.action || typeof data.action.type !== "string") throw new Error("Bad action");
    return { action: data.action };
  })
  .middleware([authMiddleware])
  .handler(async ({ context, data }) => {
    if (data.action.type === "grantItem") return { error: "Rejected." };
    return mutate(context.userId, (save) => applyAction(save, data.action, Date.now(), Math.random));
  });

export const loadSocial = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await db();
    const me = await ensure(sql, context.userId);
    const friends = await sql<Record<string, unknown>>`
      select p.public_id, p.display_name, p.league, p.level, f.status
      from friendships f
      join profiles p on p.user_id = f.friend_user_id
      where f.user_id = ${context.userId}
      order by f.created_at desc
      limit 40
    `;
    const requests = await sql<Record<string, unknown>>`
      select p.public_id, p.display_name, p.league, p.level, f.status
      from friendships f
      join profiles p on p.user_id = f.user_id
      where f.friend_user_id = ${context.userId} and f.status = 'pending'
      limit 20
    `;
    const mail = await sql<Record<string, unknown>>`
      select m.id, m.kind, m.amount, m.note, m.claimed, m.created_at, p.display_name
      from mail m
      join profiles p on p.user_id = m.from_user
      where m.to_user = ${context.userId}
      order by m.created_at desc
      limit 30
    `;
    const clanRows = await sql<Record<string, unknown>>`
      select c.id, c.name, c.emblem, cm.role
      from clan_members cm
      join clans c on c.id = cm.clan_id
      where cm.user_id = ${context.userId}
      limit 1
    `;
    const clan = clanRows[0]
      ? { id: String(clanRows[0].id), name: String(clanRows[0].name), emblem: String(clanRows[0].emblem), role: String(clanRows[0].role) }
      : null;
    const channel = clan ? `clan:${clan.id}` : "world";
    const messages = await sql<Record<string, unknown>>`
      select m.id, m.body, m.created_at, m.from_user, p.display_name
      from messages m
      join profiles p on p.user_id = m.from_user
      where m.channel = ${channel} or m.channel = 'world'
      order by m.created_at desc
      limit 40
    `;
    return {
      me: me.profile.publicId,
      friends: friends.map(mapFriend),
      requests: requests.map(mapFriend),
      mail: mail.map((row) => ({
        id: String(row.id),
        fromName: String(row.display_name),
        kind: String(row.kind),
        amount: Number(row.amount),
        note: String(row.note ?? ""),
        claimed: Boolean(row.claimed),
        createdAt: String(row.created_at),
      })),
      clan,
      messages: messages.reverse().map((row) => ({
        id: String(row.id),
        fromName: String(row.display_name),
        body: String(row.body),
        mine: String(row.from_user) === context.userId,
        createdAt: String(row.created_at),
      })),
      citizens: CITIZENS,
    };
  });

function mapFriend(row: Record<string, unknown>): FriendRow {
  return {
    publicId: String(row.public_id),
    name: String(row.display_name),
    league: String(row.league ?? "stray"),
    level: Number(row.level ?? 1),
    status: String(row.status),
  };
}

type Social =
  | { type: "search"; q: string }
  | { type: "request"; publicId: string }
  | { type: "accept"; publicId: string }
  | { type: "remove"; publicId: string }
  | { type: "message"; channel: "world" | "clan" | "dm"; publicId?: string; body: string }
  | { type: "mail"; publicId: string; kind: string; amount: number; note: string }
  | { type: "claimMail"; id: string }
  | { type: "clanCreate"; name: string; emblem: string }
  | { type: "clanJoin"; id: string }
  | { type: "clanLeave" }
  | { type: "report"; publicId: string; reason: string }
  | { type: "appeal"; text: string }
  | { type: "telegram"; initData: string }
  | { type: "wallet"; address: string }
  | { type: "testnet" };

export const socialAction = createServerFn({ method: "POST" })
  .validator((data: { action: Social }) => data)
  .middleware([authMiddleware])
  .handler(async ({ context, data }) => {
    const sql = await db();
    const me = await ensure(sql, context.userId);
    if (me.profile.banned && data.action.type !== "appeal") return { error: "This hearth is closed." };
    const action = data.action;

    if (action.type === "search") {
      const q = action.q.trim().slice(0, 24);
      if (q.length < 2) return { results: [] as BoardRow[] };
      const like = `%${q.toLowerCase()}%`;
      const rows = await sql<Record<string, unknown>>`
        select public_id, display_name, profit_per_hour, league, level
        from profiles
        where banned = false and user_id <> ${context.userId}
          and (public_id = ${q.toUpperCase()} or lower(display_name) like ${like})
        limit 8
      `;
      return {
        results: rows.map((row) => ({
          publicId: String(row.public_id),
          name: String(row.display_name),
          perHour: Number(row.profit_per_hour ?? 0),
          league: String(row.league),
          level: Number(row.level ?? 1),
        })),
      };
    }

    if (action.type === "request") {
      const other = await sql<{ user_id: string }>`select user_id from profiles where public_id = ${action.publicId}`;
      if (!other.length || other[0].user_id === context.userId) return { error: "Keeper not found." };
      await sql`
        insert into friendships (user_id, friend_user_id, status)
        values (${context.userId}, ${other[0].user_id}, 'pending')
        on conflict (user_id, friend_user_id) do nothing
      `;
      return { ok: true };
    }

    if (action.type === "accept") {
      const other = await sql<{ user_id: string }>`select user_id from profiles where public_id = ${action.publicId}`;
      if (!other.length) return { error: "Keeper not found." };
      await sql`
        update friendships set status = 'accepted'
        where user_id = ${other[0].user_id} and friend_user_id = ${context.userId}
      `;
      await sql`
        insert into friendships (user_id, friend_user_id, status)
        values (${context.userId}, ${other[0].user_id}, 'accepted')
        on conflict (user_id, friend_user_id) do update set status = 'accepted'
      `;
      return { ok: true };
    }

    if (action.type === "remove") {
      const other = await sql<{ user_id: string }>`select user_id from profiles where public_id = ${action.publicId}`;
      if (!other.length) return { error: "Keeper not found." };
      await sql`delete from friendships where user_id = ${context.userId} and friend_user_id = ${other[0].user_id}`;
      await sql`delete from friendships where user_id = ${other[0].user_id} and friend_user_id = ${context.userId}`;
      return { ok: true };
    }

    if (action.type === "message") {
      const body = stripUrls(action.body).slice(0, 240);
      if (!body) return { error: "Empty note." };
      if (abusive(body)) {
        await log(sql, context.userId, "abuse", body);
        return { error: "Message blocked." };
      }
      if (me.save.settings.saferChat && action.channel === "world") return { error: "Safer chat hides the world room." };
      const recent = await sql<{ created_at: string }>`
        select created_at from messages where from_user = ${context.userId} order by created_at desc limit 1
      `;
      if (recent.length && Date.now() - new Date(recent[0].created_at).getTime() < 2000) return { error: "Slow down." };
      let channel = "world";
      if (action.channel === "clan") {
        const clan = await sql<{ clan_id: string }>`select clan_id from clan_members where user_id = ${context.userId}`;
        if (!clan.length) return { error: "No clan." };
        channel = `clan:${clan[0].clan_id}`;
      }
      if (action.channel === "dm") {
        const other = await sql<{ user_id: string }>`select user_id from profiles where public_id = ${action.publicId ?? ""}`;
        if (!other.length) return { error: "Keeper not found." };
        const friend = await sql`select 1 from friendships where user_id = ${context.userId} and friend_user_id = ${other[0].user_id} and status = 'accepted'`;
        if (!friend.length) return { error: "Direct notes are for friends." };
        const pair = [context.userId, other[0].user_id].sort();
        channel = `dm:${pair[0]}:${pair[1]}`;
      }
      const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await sql`insert into messages (id, channel, from_user, body) values (${id}, ${channel}, ${context.userId}, ${body})`;
      return { ok: true };
    }

    if (action.type === "mail") {
      if (!ITEM_KINDS.includes(action.kind as (typeof ITEM_KINDS)[number])) return { error: "That cannot be posted." };
      const amount = Math.max(1, Math.min(3, Math.floor(action.amount) || 1));
      const note = stripUrls(action.note).slice(0, 80);
      let target: string | null = null;
      if (action.publicId.startsWith("c-")) {
        if (!CITIZENS.some((c) => c.id === action.publicId)) return { error: "Unknown citizen." };
      } else {
        const other = await sql<{ user_id: string }>`select user_id from profiles where public_id = ${action.publicId}`;
        if (!other.length) return { error: "Keeper not found." };
        const friend = await sql`select 1 from friendships where user_id = ${context.userId} and friend_user_id = ${other[0].user_id} and status = 'accepted'`;
        if (!friend.length) return { error: "Parcels go to friends." };
        target = other[0].user_id;
      }
      const result = await mutate(context.userId, (save) => {
        if (save.mailSentToday.n >= 8) return { save, error: "Daily parcel limit." };
        if ((save.inventory[action.kind] ?? 0) < amount) return { save, error: "Not enough goods." };
        save.inventory[action.kind] -= amount;
        save.mailSentToday.n += 1;
        save.counters.life.mail = (save.counters.life.mail ?? 0) + 1;
        save.counters.dayN.mail = (save.counters.dayN.mail ?? 0) + 1;
        save.counters.weekN.mail = (save.counters.weekN.mail ?? 0) + 1;
        return { save };
      });
      if (result.error) return { error: result.error };
      if (target) {
        const id = `box-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        await sql`insert into mail (id, from_user, to_user, kind, amount, note) values (${id}, ${context.userId}, ${target}, ${action.kind}, ${amount}, ${note})`;
      }
      return { ok: true, save: result.save, revision: result.revision };
    }

    if (action.type === "claimMail") {
      const rows = await sql<{ kind: string; amount: number }>`
        update mail set claimed = true
        where id = ${action.id} and to_user = ${context.userId} and claimed = false
        returning kind, amount
      `;
      if (!rows.length) return { error: "Nothing to collect." };
      const result = await mutate(context.userId, (save) =>
        applyAction(save, { type: "grantItem", kind: rows[0].kind, n: Number(rows[0].amount) }, Date.now(), Math.random),
      );
      return result;
    }

    if (action.type === "clanCreate") {
      const name = sanitizeName(action.name);
      if (name.length < 3) return { error: "Name is too short." };
      const emblems = ["Hearth", "Paw", "Moon", "Dock", "Pine", "Kiln", "Book", "Star"];
      const emblem = emblems.includes(action.emblem) ? action.emblem : "Hearth";
      const existing = await sql`select 1 from clan_members where user_id = ${context.userId}`;
      if (existing.length) return { error: "Already in a clan." };
      const id = `clan-${makePublicId().slice(3)}`;
      await sql`insert into clans (id, name, emblem, owner_id) values (${id}, ${name}, ${emblem}, ${context.userId})`;
      await sql`insert into clan_members (clan_id, user_id, role) values (${id}, ${context.userId}, 'owner')`;
      await mutate(context.userId, (save) => {
        save.counters.life.clan = 1;
        return { save };
      });
      return { ok: true, id };
    }

    if (action.type === "clanJoin") {
      const clan = await sql`select id from clans where id = ${action.id}`;
      if (!clan.length) return { error: "No such clan." };
      const existing = await sql`select 1 from clan_members where user_id = ${context.userId}`;
      if (existing.length) return { error: "Already in a clan." };
      await sql`insert into clan_members (clan_id, user_id, role) values (${action.id}, ${context.userId}, 'member')`;
      await mutate(context.userId, (save) => {
        save.counters.life.clan = (save.counters.life.clan ?? 0) + 1;
        return { save };
      });
      return { ok: true };
    }

    if (action.type === "clanLeave") {
      await sql`delete from clan_members where user_id = ${context.userId}`;
      return { ok: true };
    }

    if (action.type === "report") {
      await log(sql, context.userId, "report", `${action.publicId}: ${stripUrls(action.reason).slice(0, 160)}`);
      return { ok: true };
    }

    if (action.type === "appeal") {
      await log(sql, context.userId, "appeal", stripUrls(action.text).slice(0, 200));
      return { ok: true };
    }

    if (action.type === "telegram") {
      const token = process.env.TELEGRAM_BOT_TOKEN;
      if (!token) return { error: "Bot token is not configured.", telegram: "off" as const };
      const { createHmac, timingSafeEqual } = await import("node:crypto");
      const params = new URLSearchParams(action.initData);
      const hash = params.get("hash") ?? "";
      params.delete("hash");
      const check = [...params.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([k, v]) => `${k}=${v}`)
        .join("\n");
      const secret = createHmac("sha256", "WebAppData").update(token).digest();
      const calc = createHmac("sha256", secret).update(check).digest("hex");
      const a = Buffer.from(calc);
      const b = Buffer.from(hash);
      if (a.length !== b.length || !timingSafeEqual(a, b)) return { error: "Telegram signature failed." };
      const authDate = Number(params.get("auth_date") ?? 0);
      if (!authDate || Date.now() / 1000 - authDate > 86400) return { error: "Telegram login expired." };
      const user = JSON.parse(params.get("user") || "null") as { id?: number; username?: string } | null;
      if (!user?.id) return { error: "No Telegram user." };
      const tid = String(user.id);
      const username = user.username ? String(user.username).replace(/[^\w]/g, "").slice(0, 32) : null;
      await sql`
        update profiles
        set telegram_id = ${tid}, telegram_username = ${username}, telegram_verified = true
        where user_id = ${context.userId}
      `;
      return { ok: true, telegram: "verified" as const };
    }

    if (action.type === "wallet") {
      const address = action.address.trim();
      if (!/^(EQ|UQ)[A-Za-z0-9_-]{46}$/.test(address)) return { error: "Address format is not TON." };
      await sql`update profiles set wallet = ${address} where user_id = ${context.userId}`;
      return { ok: true, proof: "format" as const };
    }

    if (action.type === "testnet") {
      const score = airdropScore(me.save, me.referrals);
      const taps = me.save.totalTaps;
      if (me.profile.banned || me.save.suspicious >= 25 || taps < 30 || !me.profile.wallet) {
        return { error: "Not eligible yet." };
      }
      const existing = await sql`select user_id from claims where user_id = ${context.userId}`;
      if (existing.length) return { error: "Already recorded." };
      await sql`insert into claims (user_id, points, wallet, network) values (${context.userId}, ${score}, ${me.profile.wallet}, 'testnet')`;
      await log(sql, context.userId, "testnet-claim", String(score));
      return { ok: true, points: score, network: "testnet" };
    }

    return { error: "Unknown." };
  });

export const adminCall = createServerFn({ method: "POST" })
  .validator((data: { pin: string; op: string; key?: string; enabled?: boolean; publicId?: string }) => ({
    pin: String(data?.pin ?? ""),
    op: String(data?.op ?? "stats"),
    key: data?.key,
    enabled: data?.enabled,
    publicId: data?.publicId,
  }))
  .middleware([authMiddleware])
  .handler(async ({ context, data }) => {
    const { timingSafeEqual } = await import("node:crypto");
    const a = Buffer.from(data.pin);
    const b = Buffer.from(ADMIN_PIN);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return { error: "Pin refused." };
    const sql = await db();
    if (data.op === "flag" && data.key) {
      await sql`update feature_flags set enabled = ${Boolean(data.enabled)}, updated_at = now() where key = ${data.key}`;
      await log(sql, context.userId, "flag", `${data.key}=${Boolean(data.enabled)}`);
    }
    if (data.op === "ban" && data.publicId) {
      await sql`update profiles set banned = true where public_id = ${data.publicId}`;
      await log(sql, context.userId, "ban", data.publicId);
    }
    if (data.op === "unban" && data.publicId) {
      await sql`update profiles set banned = false where public_id = ${data.publicId}`;
      await log(sql, context.userId, "unban", data.publicId);
    }
    const users = await sql<{ n: number }>`select count(*)::int as n from profiles`;
    const taps = await sql<{ n: number }>`select coalesce(sum(taps), 0)::float8 as n from profiles`;
    const coins = await sql<{ n: number }>`select coalesce(sum(coins), 0)::float8 as n from profiles`;
    const flags = await sql<{ key: string; enabled: boolean }>`select key, enabled from feature_flags order by key`;
    const recent = await sql<{ action: string; detail: string; created_at: string }>`
      select action, detail, created_at from audit_log order by created_at desc limit 12
    `;
    const claims = await sql<{ n: number }>`select count(*)::int as n from claims`;
    return {
      users: Number(users[0]?.n ?? 0),
      taps: Number(taps[0]?.n ?? 0),
      coins: Number(coins[0]?.n ?? 0),
      claims: Number(claims[0]?.n ?? 0),
      flags,
      recent,
    };
  });
