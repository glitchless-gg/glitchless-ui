---
name: glitchless-ui
description: Look up and save game UI screens in the user's glitchless-ui library, a searchable collection of screenshots from the user's games (and other games kept for reference), each with a description of how the screen works, design notes, tags and the code files that draw it. Use when the user asks to make a screen "like we have in <game>", wants to see or reuse a screen from another of their games ("the talking scene in our last game", "our shop UI"), asks to find UI references, is about to design or restyle any game screen (HUD, dialogue, menus, cards, map, shop, results), or asks to add, save, catalogue or describe a screen in the UI library or "UI database".
---

# Glitchless UI library

`glitchless-ui` keeps a library of game screens: one picture per screen with its title, kind of screen,
description, notes, tags and the code that draws it. One library holds all of the user's games, so an agent in
one project can open a screen from another and port it. Run `glitchless-ui <command>` (Node 20+); when it isn't
installed, install it with `npm install -g github:glitchless-gg/glitchless-ui`. `glitchless-ui help` lists every command.

When the `glitchless-ui` MCP server is connected, its tools do the same and show the pictures in the chat:
`ui_search`, `ui_get`, `ui_games`, `ui_add`, `ui_update`.

## Look a screen up (before building one)

1. Search with plain words: the kind of screen, then anything about it.
   ```bash
   glitchless-ui search talking scene --game my-tactics
   glitchless-ui search "shop with item compare" --json
   ```
   With the MCP server, call `ui_search` (`images` sets how many pictures come back, default 1).
2. **Look at the picture.** Read the `Preview:` path (960 px wide; `Picture:` is full size) with your image
   reader, or use `ui_get`. Never describe or copy a screen you have not seen.
3. **Read the code it lists** before porting. Paths are absolute when the game's repo is on this computer. Take the
   layout, proportions, behaviour and rules from the code and the description; adapt names, colours and assets to
   the project you are in. Don't copy another game's art.
4. Tell the user which screen you used (its id) and show them the picture if they haven't seen it.

**A prompt that names a screen by its id** (pasted from the library's page, such as `id my-tactics/talking-scene`):
skip the search and fetch it directly with `glitchless-ui show <id>` or `ui_get`, then go on from step 2.

`glitchless-ui games` lists the games and how many screens of each kind they have; `glitchless-ui categories`
lists the kinds of screen. Nothing found? Say so, and offer to add the screen.

## Add a screen

1. **Capture it as players see it**: the whole screen of the running game, from its own capture tool or a
   screenshot (a window scaled up from the game's base size is fine). One state per picture. Keep spoilers out unless the user says otherwise: a spoiler is
   story (a late plot turn, who dies or betrays, a character who joins late, a late chapter's name), not a
   mechanic. Naming a system the screen shows (a class change, a forge, a second shop) is fine.
2. **Look at it**, then read the code that draws it, so every sentence is true.
3. Add it:
   ```bash
   glitchless-ui add capture.png --game my-game --category dialogue --id talking-scene-two-portraits \
     --title "Talking scene: two portraits, the speaker lit" \
     --description "What is on screen and how it works: layout, each part, sizes, controls." \
     --notes "What is worth copying and why it is this way: the decisions and the user's own rules." \
     --tags "dialogue,portraits,gamepad" \
     --code "src/ui/DialoguePanel.gd:the panel" --code "src/ui/Theme.gd:colours and sizes"
   ```
   Or `ui_add` with the same fields. Give each screen a short `--id` (without one, it comes from the
   title). A new game id makes the game; set its details once:
   `glitchless-ui game my-game --name "My Game" --genre "tactics RPG" --style "pixel art" --platforms "PC,Steam Deck" --input "gamepad" --repo /path/to/repo`.
   Give it its art for the library's home page if the project has store art: `--cover` (a 16:9 capsule with the
   name), `--hero` (a wide picture with no words) and `--logo` (the name on a clear background).
   Search finds a screen by its kind, title, tags, game and group; the description and notes only count when
   nothing is named that way. So put what the screen is and its main parts in the title and tags, and leave
   out tags for things it only mentions (a shop's name on a map is not a `shop` tag).
4. **Check it:** `glitchless-ui search <words> --game my-game` finds it, and the preview looks right.

The library shows off UI, so write about the screen, and choose for yourself what to put in:
- **The screen first.** Explain a game feature only as far as the screen needs it: a forecast needs what its
  numbers mean, but a shop doesn't need the economy behind its prices. If a sentence is about the game rather
  than the screen, leave it out.
- **Title:** the kind of screen, a colon, then what sets it apart.
- **Description:** facts a builder needs: where each part sits (as shares of the screen), what it shows, how it
  responds, its controls. Plain sentences, no marketing.
- **Notes:** why it is this way, and the user's rules behind it, quoted with a date when you have them.
- **Code:** paths relative to the game's repo, each with what it does there.
- **Another studio's game** (a reference): make the game with `--reference` (MCP: `own: false`). Such screens are
  for the user's own study; `export` leaves them out.

A game with many screens keeps a map file (shot name → title, category, description, notes, tags, code) beside
its capture tool and runs `glitchless-ui import <captures folder> --map <map.json> --commit <sha>`, so a fresh
capture replaces every picture and keeps the words.

## Browse and share

- `glitchless-ui serve` shows the library at http://localhost:8792: every game, its screens grouped by kind,
  search, and each screen's description and notes. Each screen has a Copy prompt button for pasting into another
  chat.
- `glitchless-ui export <dir>` writes the same page as static files with only the user's own games, ready to
  host. Ask before publishing it anywhere.

## Rules

- Describe only what the picture and the code show. Never invent a behaviour, a size or a decision.
- Don't remove or replace a screen without the user's word; `remove` keeps the files in the library's `.trash`.
- The library is the user's: its location is `glitchless-ui where` ($GLITCHLESS_UI_LIBRARY, else ~/.glitchless-ui).
