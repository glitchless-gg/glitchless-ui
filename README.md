# glitchless-ui

A library of your games' screens, for you and your coding agent. Each screen is a screenshot with a title, a
description of how it works, design notes, tags and the code files that draw it. Browse it as a site, and let an
agent working on your next game find "the talking scene from my last game", see the picture and read the code
behind it.

## Set it up with your coding agent

Open your game's folder in Claude Code, Codex, Cursor or another coding agent and paste the prompt below. The
agent installs the `glitchless-ui` command from npm, connects itself to the library's MCP server for all
your projects, adds the skill to the folder it loads skills from, and offers to add this game's screens. Those
changes are outside the game's folder: the command is installed for your user, and the library lives in
`~/.glitchless-ui`. Nothing leaves your computer.

<!-- setup-prompt:start -->
```text
Set up glitchless-ui for me. It keeps a library of my games' screens on this computer: a screenshot of
each screen with what it is, how it works, design notes, tags and the code files that draw it. You and
my other coding agents can then search it ("the shop from my last game"), see the picture and read the
code before building one like it. Nothing leaves this computer. I am asking for the changes below,
outside this folder, by pasting this.

1. Check Node: `node --version` has to say 20 or newer. If it is older or missing, stop and tell me.

2. Install the command for my user. First run `command -v glitchless-ui`: if it finds one, tell me
   where and ask before replacing it. Then `npm install -g glitchless-ui`, and
   run `glitchless-ui where` (the library's folder, ~/.glitchless-ui unless I set
   GLITCHLESS_UI_LIBRARY) and `glitchless-ui games`. If your sandbox blocks a step, ask me to approve
   it. If the install fails for permissions, tell me. Never use sudo.

3. Connect yourself to its MCP server for all my projects, not just this one: a stdio server named
   glitchless-ui that runs `<node> <script> mcp`, where <node> is what `command -v node` prints and
   <script> is `$(npm root -g)/glitchless-ui/bin/glitchless-ui.js`, both as full paths (some tools
   start servers without my shell's PATH, and then neither `glitchless-ui` nor `node` is found). If
   a server with that name is already there, keep it and tell me.
   - Claude Code: `claude mcp add --scope user glitchless-ui -- <node> <script> mcp`
   - Codex: `codex mcp add glitchless-ui -- <node> <script> mcp`
   - Cursor: in ~/.cursor/mcp.json, under "mcpServers", add
     "glitchless-ui": { "command": "<node>", "args": ["<script>", "mcp"] }. Create the file if it is
     missing, and keep the servers already in it.
   - Any other tool: the way it adds a server for every project.

4. Add the skill. Copy SKILL.md from the installed package (`$(npm root -g)/glitchless-ui/SKILL.md`)
   into the folder you load skills from for every project, as glitchless-ui/SKILL.md: ~/.claude/skills
   in Claude Code, ~/.codex/skills in Codex, ~/.cursor/skills in Cursor. If your tool has no skills,
   tell me, and read that file now instead.

5. If the new tools don't work yet because your tool loads MCP servers or skills only at start,
   tell me to restart it.

6. If this folder is a game, read the skill, then offer to add it. Ask me which screens to add
   first, and anything you can't read from its files (its genre, platforms and input). Then set its
   details with `glitchless-ui game <id>`, the id a short lowercase name such as my-tactics, with
   --repo set to this folder, and add only the screens I name, following the skill. Keep story
   spoilers out.

7. Tell me what you did: where the command and the library are, how you connected yourself, where
   the skill went, what is left for me (a restart), and that `glitchless-ui serve` shows the library
   as a site at http://localhost:8792.
```
<!-- setup-prompt:end -->

To update it later, run the install line again; the library keeps its screens.

## What it looks like

![The glitchless-ui site: a banner with a game's art and logo, a row of game covers, and a row of results screens from three games](https://raw.githubusercontent.com/glitchless-gg/glitchless-ui/main/docs/browse.jpg)

The site opens on your games: a banner with each game's art and logo, then rows to scroll sideways, one per
kind of screen (story, battle, cards, world, shops, menus). Give a game its art with
`glitchless-ui game my-tactics --cover capsule.jpg --hero wide.jpg --logo logo.png`: the cover is a 16:9 card with
its name (a store capsule), the hero a wide picture with no words, the logo its name on a clear background.

Open a screen and press **Copy prompt**: it copies a request you can paste into another chat, such as
`Use the glitchless-ui skill to get the "Talking scene: ..." screen from My Tactics (id my-tactics/talking-scene).
Look at its picture and read how it works, then make one like it here.` The agent there finds the screen by its
id, sees the picture and reads the code it lists. Edit the prompt before copying to ask for something else.

```text
1 match:

## Talking scene: two portraits, the speaker lit  (my-tactics/talking-scene-two-portraits-the-speaker-lit)
my-tactics · Dialogue · 1920x1080 · match 13.5
What it is: Two portraits face each other above a text box; the listener is greyed.
Code:
- src/ui/DialoguePanel.gd: the panel
Picture: /home/you/.glitchless-ui/games/my-tactics/screens/talking-scene-two-portraits-the-speaker-lit.png
Preview: /home/you/.glitchless-ui/games/my-tactics/screens/talking-scene-two-portraits-the-speaker-lit.preview.png
```

- **One library for all your games.** It lives in `~/.glitchless-ui` (or `$GLITCHLESS_UI_LIBRARY`), outside any
  project, so an agent in one game's repo can open a screen from another's.
- **Made for coding agents.** An MCP server whose search shows the pictures in the chat, a skill that teaches the
  workflow, and `--json` on every command.
- **Code paths open where you are.** Give a game its repo (`glitchless-ui game my-tactics --repo ~/games/my-tactics`)
  and its code paths come back absolute, ready to read.
- **Plain files.** JSON and pictures you can read, diff and back up. A 960 px preview is made for each big PNG.
- **Yours stays yours.** Everything is on your computer. `serve` answers only this computer, and `export` leaves
  out other studios' games you keep for reference.
- **No dependencies.** Node 20+ and nothing else.

## Set it up by hand

The MCP server gives an agent five tools: `ui_search` (results, with the top pictures shown), `ui_get`,
`ui_games`, `ui_add` and `ui_update`.

```bash
npm install -g glitchless-ui                                          # the command, for your user
claude mcp add --scope user glitchless-ui -- glitchless-ui mcp         # Claude Code
```

Other clients (Codex, Cursor, ...): add `glitchless-ui mcp` as a stdio server.

The skill ([SKILL.md](SKILL.md)) tells the agent when to look a screen up, to look at the picture and read the
code before porting it, and how to describe a new screen so the entry is worth finding. Copy it into your agent's
skills folder, for example `~/.claude/skills/glitchless-ui/SKILL.md`; the installed copy is at
`$(npm root -g)/glitchless-ui/SKILL.md`.

Then add a screen and look:

```bash
glitchless-ui add capture.png --game my-tactics --category dialogue \
  --title "Talking scene: two portraits, the speaker lit" \
  --description "Two portraits face each other above a text box; the listener is greyed." \
  --code "src/ui/DialoguePanel.gd:the panel"
glitchless-ui search talking scene in my tactics
glitchless-ui serve                         # browse it at http://localhost:8792
```

Then, in any project: "find the talking scene in my-tactics and build one like it here".

## Commands

| Command | Does |
| --- | --- |
| `search <words> [--game G] [--category C] [--tag T] [--limit N] [--json]` | The best matches, best first |
| `show <game>/<screen> [--json]` | One screen: words, code and picture paths |
| `add <picture> --game G --title T --category C --description D [--notes N] [--tags a,b] [--code path[:what]]... [--id I] [--replace]` | Save a screen (PNG, JPEG, GIF or WebP) |
| `update <game>/<screen> [--title] [--category] [--description] [--notes] [--tags] [--code]...` | Change its words |
| `remove <game>/<screen>` | Take it out; its files go to the library's `.trash` |
| `game <id> [--name] [--description] [--own \| --reference] [--repo DIR] [--genre a,b] [--style a,b] [--platforms a,b] [--input a,b] [--engine] [--resolution] [--url] [--year] [--cover PIC] [--hero PIC] [--logo PIC]` | Describe a game, and give it its art |
| `import <folder> --map <map.json> [--game G] [--commit SHA]` | Add every capture the map names |
| `games`, `categories` | What the library holds, and the kinds of screen |
| `serve [--port 8792]` | The library as a site on this computer |
| `export <dir> [--all]` | The site as static files, your own games only (`--all` adds references) |
| `mcp` | The MCP server, over stdio |
| `where` | The library's folder |

`--library DIR` works with every command.

## Kinds of screen

Screens are grouped by what they are for: title and menus, story and dialogue (dialogue, dialogue choice, event
picture, chapter card, text log), battle (HUD, unit info, forecast, action menu, targeting, battle scene, turn
banner, objective, preparation), cards (hand, deck builder, reward, inspect), units (roster, stats, equipment, skills, level
up, promotion, relationships, joining), world (world map, map node, minimap, place name), shops and
items, results, guidance (tutorial, tip, notification, confirm) and meta (leaderboard, achievements, modes, save
and load, credits). `glitchless-ui categories` lists the ids. Search knows their everyday names, so "talking",
"conversation" and "visual novel" all find dialogue. It lists the screens named by the most of your words, through
their kind, title, tags, game or group; descriptions and notes count only when nothing is named that way, so a map
that mentions a shop doesn't come up for "shop".

## Keep a game's screens current

A game with many screens keeps a map beside its capture tool, from capture file name to entry:

```json
{
  "game": { "id": "my-tactics", "name": "My Tactics", "genre": ["tactics RPG"], "repo": "../.." },
  "source": { "how": "tests/ui_capture.gd at 1920x1080" },
  "screens": {
    "dialogue_two_portraits": {
      "id": "talking-scene-two-portraits",
      "title": "Talking scene: two portraits, the speaker lit",
      "category": "dialogue",
      "description": "Two characters face each other ...",
      "notes": "The listener stays on screen ...",
      "tags": ["dialogue", "portraits"],
      "code": [{ "path": "src/ui/DialoguePanel.gd", "what": "_set_active_portrait_side" }]
    }
  }
}
```

After each capture run, `glitchless-ui import captures/ --map ui_map.json --commit $(git rev-parse --short HEAD)`
replaces every picture and keeps the words. Captures the map doesn't name are left out, so a scratch or spoiler
shot never slips in. A relative `repo` is read from the map's folder.

## The library

```text
~/.glitchless-ui/
  library.json                      {"format": 1}
  games/<game>/game.json            name, own or reference, genre, style, platforms, input, engine, repo
  games/<game>/screens.json         the screens: id, title, category, description, notes, tags, code, size, source
  games/<game>/screens/<id>.png     the picture, and <id>.preview.png (960 px wide)
  games/<game>/art/                 cover, hero and logo
  .trash/                           what `remove` took out
```

Keep it in git, or in a synced folder, to share it between computers. Code paths are stored relative to the
game's repo and resolved against `repo` on the computer reading them.

## Use it from code

```js
import { search, getScreen, addScreen } from 'glitchless-ui';

const { results } = search(undefined, { query: 'level up', limit: 3 });
```

## License

MIT. The browse page's fonts, Outfit and Inter, come with it in `ui/fonts` under the SIL Open Font License 1.1
(`ui/fonts/OFL-*.txt`).
