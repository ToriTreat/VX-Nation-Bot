# VX Bot v2 — VX Nation (Roblox Ink Game Clan)

Discord bot for **VX Nation**, an official competitive clan for Roblox Ink Game.

## 🚀 Key Features
- **Clan Application & Tryout System:** Gate access to the server with an in-depth ticket system. Prospective members submit an interactive modal application checking **Level 35+** and **50+ Wins**, with mandatory screenshot or video proof verification.
- **Staff Control Buttons:** One-click `ACCEPT CLAN MEMBER` and `REJECT APPLICATION` directly inside applicant ticket channels, with automatic clan role assignment.
- **Configurable Welcome System:** Automatic styled Ink Game embed sent when new members join, displaying account creation age, clan requirements, and application instructions.
- **Branded Embeds & Banners:** Custom-tailored dark neon Ink Game banners with the official VX slashed-cut logo (`vx_welcome.jpg`, `vx_rules.jpg`, `vx_application.jpg`, `vx_moderation.jpg`).
- **Complete Clan Moderation Suite:** Full set of staff moderation tools (`!ban`, `!kick`, `!timeout`, `!warn`, `!warnings`, `!purge`, `!lock`, `!unlock`, `!slowmode`).

## ⚙️ Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill in your token, channel IDs and role IDs.
3. `npm start`

In the Discord Developer Portal, turn on the **Server Members** and **Message Content** intents.

## 🖼️ Banners
Banners live in `assets/banners/` and are attached automatically, no hosting needed.
- Punishment commands (ban, unban, kick, timeout, warn, warnings) use `vx_moderation.jpg`
- Info commands (avatar, botinfo, serverinfo, userinfo, info) use `vx_info.jpg`
- Staff tools (lock, unlock, purge, slowmode, role, say, embed, dm, support) use `vx_staff.jpg`
- Everything else, like help, uses `vx_command.jpg`
- Welcome, rules and application messages use their own banners

To swap which banner a command uses, edit `COMMAND_BANNERS` in `utils/banners.js`.

## 🎮 How to Deploy Application Panel
Run `!ticket` in `#clan-applications` to post the application panel, and `!rules` in `#clan-rules` to post the rules (edit them in `commands/rules.js`).


## Emojis and embed style

All embeds are built in `utils/vx.js` (colours, divider, footer) so the whole bot shares one look.

Run `/setup-emojis` once (admin) and the bot uploads its VX emoji set from `assets/emojis` to your server.
To use your own emoji for any slot, upload it with the same name (e.g. `vx_yes`, `vx_circle`) and the bot uses yours instead.
The full list of slots is in `config/emojis.js`.
