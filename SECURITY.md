# Security

## Secrets

Never commit BotFather tokens, database URLs, auth secrets, wallet seeds, or a real `.env`. This repo does not contain them. If a token is pasted into a commit, revoke it in BotFather and issue a new one. History is not a safe place to hide a secret.

## Accounts and saves

Every balance-changing action is a server function. The user id comes from the session, not from the browser payload. Telegram user ids are stored only when `initData` passes HMAC-SHA256 with `TELEGRAM_BOT_TOKEN`, and they are not shown to other players. Profiles expose a public `CT-` id and a display name. Phone numbers are not collected.

`initData` older than a day is rejected. Without the bot token, the Telegram link is skipped rather than trusted.

## Cheating

- Tap rate, energy, prices, merge rules, mail, and rewards are checked on the server.
- Optimistic concurrency on the save row avoids double-writes. A conflicting write is retried against the latest row.
- Negative time deltas pay nothing. Offline accrual is capped at eight hours.
- Gift items do not change airdrop points.
- Chat strips URLs. Block and report exist. Safer chat hides world chat.
- One suspicious signal does not ban by itself. Bans are an admin action. Appeals are stored.

## Admin pin

The default pin `hearth-7` is in the server source so the desk can be opened once. Anyone who can read this repository can read that default. Change the comparison value before a public deployment, and do not post the new pin.

## Airdrop

Points are a game statistic. Wallet save checks the address format only. Testnet claim inserts a row so a snapshot can be taken later. There is no token contract, no TON proof, and no mainnet transfer in this codebase. Do not add one without a separate review.

## Bot

`bot/bot.mjs` exits immediately when its environment variables are missing. It does not log the token. Prefer a secret store on the host. Polling and a webhook must not run at the same time.
