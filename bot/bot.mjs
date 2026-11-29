// CatTapper Pro bot. Runs only when TELEGRAM_BOT_TOKEN and WEBAPP_URL are set.
// Do not commit those values. Start with: node bot/bot.mjs

const token = process.env.TELEGRAM_BOT_TOKEN;
const webapp = process.env.WEBAPP_URL;
if (!token || !webapp) {
  console.error("Set TELEGRAM_BOT_TOKEN and WEBAPP_URL. Nothing was contacted.");
  process.exit(1);
}

const api = `https://api.telegram.org/bot${token}`;
const commands = [
  ["start", "Open CatTapper"],
  ["play", "Play"],
  ["profile", "Your hearth"],
  ["stats", "Where the save lives"],
  ["friends", "Friends and citizens"],
  ["invite", "Your referral link"],
  ["clan", "Clans"],
  ["help", "How to play"],
  ["settings", "Language, sound, privacy"],
  ["support", "Write the keepers"],
];

await fetch(`${api}/setMyCommands`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ commands: commands.map(([command, description]) => ({ command, description })) }),
});

await fetch(`${api}/setChatMenuButton`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ menu_button: { type: "web_app", text: "Play CatTapper", web_app: { url: webapp } } }),
});

const text = {
  start: "CatTapper Pro is a hearth you tap, a city you raise, and animals that do not disappear when you leave. Coins are a game record, not a wage.",
  play: "Open the hearth.",
  profile: "Your progress is stored on the server against your signed-in account. Inside Telegram it can also be tied to your user id once this bot's token is configured.",
  stats: "Energy, hourly income, league, and the collection live in the app.",
  friends: "Search a CT-id, add citizens, and send parcels. Phone numbers are never shown.",
  invite: "Share your CT-id link from Profile. A keeper can only be referred once.",
  clan: "Create a clan in the app and share its id.",
  help: "Tap, feed, merge, invest, build. The story advances when you do the work.",
  settings: "Language, quality, sound, and safer chat are in Settings.",
  support: "Use Support inside the app. Do not send passwords or seed phrases here.",
};

let offset = 0;
console.log("CatTapper bot polling.");
for (;;) {
  const res = await fetch(`${api}/getUpdates?timeout=25&offset=${offset}`);
  const data = await res.json();
  for (const update of data.result ?? []) {
    offset = update.update_id + 1;
    const message = update.message;
    if (!message?.text) continue;
    const command = message.text.split(/[\s@]/)[1] ? message.text.split(/[\s@]/)[0].slice(1) : message.text.slice(1).split(" ")[0];
    const key = text[command] ? command : "start";
    const ref = new URLSearchParams((message.text.split(" ")[1] ?? "").replace("ref_", "ref="));
    const link = ref.get("ref") ? `${webapp}?ref=${ref.get("ref")}` : webapp;
    await fetch(`${api}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: message.chat.id,
        text: text[key],
        reply_markup: {
          inline_keyboard: [[{ text: "Play CatTapper", web_app: { url: link } }]],
        },
      }),
    });
  }
}
