# VN Bot v2 — Vexor Nation (Roblox Ink Game Clan)

Discord bot for **Vexor Nation**, an official competitive clan for Roblox Ink Game.

## 🚀 Key Features
- **Clan Application & Tryout System:** Gate access to the server with an in-depth ticket system. Prospective members submit an interactive modal application checking **Level 35+** and **50+ Wins**, with mandatory screenshot or video proof verification.
- **Staff Control Buttons:** One-click `ACCEPT CLAN MEMBER` and `REJECT APPLICATION` directly inside applicant ticket channels, with automatic clan role assignment.
- **Configurable Welcome System:** Automatic styled Ink Game embed sent when new members join, displaying account creation age, clan requirements, and application instructions.
- **Branded Embeds & Banners:** Clean banners with the official VN slashed-cut logo (welcome, rules, applications, moderation, info, staff and general commands).
- **Complete Clan Moderation Suite:** Full set of staff moderation tools (`!ban`, `!kick`, `!timeout`, `!warn`, `!warnings`, `!purge`, `!lock`, `!unlock`, `!slowmode`).

## ⚙️ Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill in your token, channel IDs and role IDs.
3. `npm start`

In the Discord Developer Portal, turn on the **Server Members** and **Message Content** intents.

## 🖼️ Banners
Banners live in `assets/banners/` and are attached automatically, no hosting needed. Every banner uses the same wavy checker background with the VN logo, the Vexor Nation name and a topic tag.
- Punishment commands (ban, unban, kick, timeout, warn, warnings) use `vx_moderation.jpg`
- Info commands (avatar, botinfo, serverinfo, userinfo, info) use `vx_info.jpg`
- Staff tools (lock, unlock, purge, slowmode, role, say, dm) use `vx_staff.jpg`
- Welcome, rules and application messages use their own banners
- Everything else, like help, uses `vx_command.jpg`

To swap which banner a command uses, edit `COMMAND_BANNERS` in `utils/banners.js`.

## 🎫 Tickets
The application and support panels you already posted keep working; there are no commands to post new ones.
- **Freeze**: staff only. The ticket owner can still read the channel but can't type. Press **Unfreeze** to undo it.
- **Close**: saves a transcript to the log channel as an `.html` file. Download it and open it in a browser to see the whole ticket like it's Discord, embeds and images included.

## ⚙️ Channels without touching the host
`/config` shows every channel the bot uses. `/config welcome-channel #welcome` (and the same for the others) changes one and saves it in the database.
The welcome channel also announces bots when they join, with a shorter card.

## 🔐 Permissions
Every command is checked before it runs (`utils/perms.js`):
- **Members**: help, info, serverinfo, botinfo, userinfo, avatar, their own warnings
- **Staff** (staff role IDs): warn, timeout, kick, unban, purge, lock, unlock, slowmode, role, say, dm
- **Admin** (admin role IDs, Administrator permission or the server owner): ban, rules, config, setup-emojis

Staff can't act on anyone whose top role is the same as or above theirs, and can't hand out roles above their own.
Staff and admin slash commands are also hidden from the / menu for people without the matching Discord permission. Adjust in Server Settings > Integrations > VN Bot.


## Emojis and embed style

All embeds are built in `utils/vx.js` (colours, divider, footer) so the whole bot shares one look.

Run `/setup-emojis` once (admin; `refresh: true` swaps old bot emojis for the newest versions) and the bot uploads its VN emoji set from `assets/emojis` to your server: static `.png` icons and animated `.gif` ones (`vx_a_...`). Discord counts static and animated emojis separately, 50 of each without boosts.
Some animated ones show up in embeds (check marks, alerts, the ticket bell, freeze, loading). The rest are just for the server: heart, fire, crown, trophy, skull, star, party, eyes, zap, wave, gg and a glitching VN logo.
To use your own emoji for any slot, upload it with the same name (e.g. `vx_yes`, `vx_circle`) and the bot uses yours instead.
The full list of slots is in `config/emojis.js`.

## Application and support panels

- `/application` (admin) posts the application panel with the Apply button. Running it again replaces the old panel in that channel.
- `/support` (admin) posts the support ticket panel with the reason dropdown. It also replaces its old panel.
- `/apply` (everyone) opens the application form directly, the same as pressing Apply.
- Applicants need `VN_` at the start of their **Roblox** display name, e.g. `VN_ToriTreat`. The bot looks up the Roblox @username they type in the form (Roblox's public API, no key needed) and denies automatically if the display name doesn't start with it. If Roblox doesn't answer, the ticket still opens and is flagged for staff to check. Change the prefix with `NAME_PREFIX` in your env.
- When staff press **Accept**, VN Bot renames the member in the server to the Roblox **@username** they applied with (not their display name). VN Bot needs **Manage Nicknames** and its role must sit above the member's highest role. Discord never lets bots rename the server owner.
