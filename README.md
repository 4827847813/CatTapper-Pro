# CatTapper Pro

A phone-first game: tap a cat, dog, or owl, raise pets, merge, build a small empire and a city, and play with friends. Coins, pets, and buildings are a **server save**, not a balance in the browser.

This repository replaces the old single-file prototype. The playable app is the TanStack Start project in this tree.

## What already runs

- Tap with energy, regen, combo, crits, daily turbo and refill.
- One 3D hero (cat, dog, or owl) that reacts to taps. Quality settings: auto, low, medium, high, ultra.
- 150 animals (60 cats, 60 dogs, 30 owls), moods and bonds. Pets are never deleted for absence. Mood does not fall through the floor.
- Merge board, empire cards, city plots, expeditions, arena, clans, mail, chat, tasks, achievements, leagues, battle pass, story.
- 20 mini-games. Rewards are capped on the server.
- 15 languages, including Arabic (right to left).
- Airdrop **points** with a public formula. Points are not money, not a wage, and not a promise that a token will exist or have a price.
- Admin desk at `/admin` (server-checked pin).

## What is not live yet

The Telegram bot is **not** running. Nothing in this repo can invent a BotFather token, and none is stored here. Until you set `TELEGRAM_BOT_TOKEN` and a public `WEBAPP_URL`, these are not true:

- There is no bot username and no `t.me` game link.
- Telegram `initData` is not accepted (the server checks the HMAC only when the token exists).
- Menu button, webhook, and “Play” from the bot are not deployed.
- TON Connect proof is not a live chain check. Saving a wallet checks the address shape (`EQ` / `UQ`). “Record a testnet claim” writes a snapshot row. It does not send a token.

Do not tell players the airdrop is a payout.

## Open it

In the Grok preview the game is the home page. Signed-in play uses the account gate (Google or X). Progress is stored per account. With `DATABASE_URL` the database is Postgres (Neon). Without it, local preview uses an embedded Postgres that **forgets saves when the process restarts**.

`localStorage` is not the save.

## BotFather (your step)

1. In Telegram, open [@BotFather](https://t.me/BotFather).
2. `/newbot` → name `CatTapper Pro` → a unique username ending in `bot`.
3. Copy the token into the host’s secret `TELEGRAM_BOT_TOKEN`. Do not paste it into chat, GitHub, or a file in this repo.
4. Deploy this app on HTTPS. Set `WEBAPP_URL` to that origin (no trailing path).
5. On the host: `node bot/bot.mjs`. It registers commands and a menu button that opens `WEBAPP_URL`. It uses long polling, so do not also set a webhook.
6. `/newapp` (or Bot Settings → Configure Mini App) and use the same HTTPS URL.
7. Send `/start` to the bot and press **Play CatTapper**. The game is not “launched in Telegram” until that opens.

Referral links inside Telegram should use the real bot username once it exists: `https://t.me/<bot>?start=ref_<publicId>`. The in-app copy link is the current site origin plus `?ref=CT-…`. A player can be referred once. Self-referral is ignored.

## Environment names

Set these only in the host’s secret store. Do not commit values.

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection. Injected on deploy. |
| `TELEGRAM_BOT_TOKEN` | BotFather token. Server-only. |
| `WEBAPP_URL` | Public HTTPS origin of the game. |

Auth provider secrets are injected by the host. There is no `.env` file in this repo on purpose.

## Admin

Open `/admin`. The default pin is `hearth-7`. Change it before anyone else can reach the deployment (see `SECURITY.md`). The desk can read live counts, toggle feature flags, and ban or unban. Bans are server-side. Appeals land in the audit log.

## Economy (short)

- Server time is the clock. A rewound device clock grants nothing. Offline income stops at 8 hours and only comes from pets, cards, and buildings you already own.
- Taps: at most 8 per request and 18 per second. Energy is spent on the server. The client may predict one beat, then it reconciles.
- Clients cannot grant themselves items. The `grantItem` action is rejected.
- Gifts move feed, fish, wood, stone, or spark between friends or citizens. They do not add airdrop points.
- Points: `taps×0.02 + earned×0.001 + pets×25 + empire levels×10 + buildings×15 + achievements×20 + referrals×50 + pass×10 + min(income, 100000)×0.01`.
- Codes, once each: `MEOW`, `NIGHT`, `OWL`, `HEARTH`.
- Shop cosmetics cost coins. Real payments are not connected.

## Scripts

```bash
npm run dev
npm run typecheck
npm test
npm run build
```

## Stack

React 19, TanStack Start, Vite, Tailwind 4, three.js for the hero, Postgres. The bot script speaks the Telegram Bot API directly. No Redis. No mainnet contract.
