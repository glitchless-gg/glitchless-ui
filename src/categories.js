// The kinds of screen a game has, in groups. Each has an id (what entries store), a name (what people
// read) and words people use for it, so a search for "talking scene" finds dialogue and "level up" finds
// progression. An entry may use a category that is not listed here; it shows under "Other".

export const GROUPS = [
  {
    id: 'menus', name: 'Title and menus', categories: [
      { id: 'title', name: 'Title screen', words: ['title', 'splash', 'logo', 'start screen', 'press start'] },
      { id: 'main-menu', name: 'Main menu', words: ['main menu', 'new game', 'continue', 'mode select'] },
      { id: 'pause', name: 'Pause menu', words: ['pause', 'game menu', 'system menu'] },
      { id: 'settings', name: 'Settings', words: ['settings', 'options', 'audio', 'video', 'graphics', 'accessibility', 'language'] },
      { id: 'controls', name: 'Controls', words: ['controls', 'button map', 'keybindings', 'rebind', 'input'] },
      { id: 'save-load', name: 'Save and load', words: ['save', 'load', 'slot', 'save file'] },
      { id: 'credits', name: 'Credits', words: ['credits', 'licenses', 'thanks'] },
    ],
  },
  {
    id: 'story', name: 'Story and dialogue', categories: [
      { id: 'dialogue', name: 'Dialogue', words: ['dialogue', 'dialog', 'talking', 'talk', 'conversation', 'speech', 'text box', 'textbox', 'visual novel', 'vn', 'portrait', 'portraits', 'speaker', 'nameplate', 'scene', 'story scene', 'cutscene', 'bark'] },
      { id: 'dialogue-choice', name: 'Dialogue choice', words: ['choice', 'choose', 'decision', 'branch', 'answer', 'reply', 'options in dialogue'] },
      { id: 'event-picture', name: 'Event picture', words: ['event', 'cg', 'illustration', 'still', 'story picture', 'cutscene image'] },
      { id: 'chapter-card', name: 'Chapter card', words: ['chapter', 'title card', 'interlude', 'act', 'intertitle', 'time card'] },
      { id: 'text-log', name: 'Text log', words: ['log', 'backlog', 'history', 'transcript'] },
      { id: 'codex', name: 'Codex and lore', words: ['codex', 'lore', 'glossary', 'encyclopedia', 'bestiary', 'journal'] },
    ],
  },
  {
    id: 'battle', name: 'Battle', categories: [
      { id: 'hud', name: 'Battle HUD', words: ['hud', 'battle', 'combat', 'overlay', 'health bar', 'turn', 'phase'] },
      { id: 'unit-info', name: 'Unit info', words: ['unit', 'hover', 'inspect', 'tooltip', 'unit panel', 'character info'] },
      { id: 'forecast', name: 'Combat forecast', words: ['forecast', 'preview', 'attack preview', 'hit chance', 'damage preview'] },
      { id: 'action-menu', name: 'Action menu', words: ['action', 'command', 'attack', 'wait', 'move', 'command menu'] },
      { id: 'targeting', name: 'Targeting and range', words: ['target', 'targeting', 'range', 'movement range', 'aoe', 'area'] },
      { id: 'battle-scene', name: 'Battle scene', words: ['battle animation', 'combat scene', 'cut-in', 'attack animation'] },
      { id: 'turn-banner', name: 'Turn and phase banner', words: ['banner', 'player phase', 'enemy phase', 'turn start', 'round'] },
      { id: 'objective', name: 'Objective and briefing', words: ['objective', 'mission', 'briefing', 'goal', 'win condition'] },
      { id: 'prep', name: 'Battle preparation', words: ['prep', 'preparation', 'formation', 'deploy', 'camp', 'base', 'hub'] },
    ],
  },
  {
    id: 'cards', name: 'Cards and decks', categories: [
      { id: 'card-hand', name: 'Card hand', words: ['hand', 'cards', 'card', 'draw', 'play a card'] },
      { id: 'deck-builder', name: 'Deck builder', words: ['deck', 'deckbuilding', 'deck builder', 'collection', 'library'] },
      { id: 'card-reward', name: 'Card reward', words: ['card reward', 'pick a card', 'draft', 'add a card'] },
      { id: 'card-inspect', name: 'Card inspect', words: ['card detail', 'card zoom', 'keyword', 'card text'] },
    ],
  },
  {
    id: 'units', name: 'Characters and progression', categories: [
      { id: 'roster', name: 'Roster', words: ['roster', 'party', 'squad', 'team', 'character select', 'army'] },
      { id: 'stats', name: 'Character stats', words: ['stats', 'status', 'character sheet', 'profile', 'attributes'] },
      { id: 'equipment', name: 'Equipment', words: ['equipment', 'equip', 'gear', 'loadout', 'weapons', 'items'] },
      { id: 'skills', name: 'Skills and abilities', words: ['skills', 'abilities', 'talents', 'skill tree', 'perks'] },
      { id: 'level-up', name: 'Level up', words: ['level up', 'level', 'experience', 'exp', 'xp', 'growth'] },
      { id: 'promotion', name: 'Class change', words: ['promotion', 'promote', 'class change', 'job', 'evolve'] },
      { id: 'relationships', name: 'Relationships', words: ['support', 'supports', 'bond', 'relationship', 'affinity', 'friendship'] },
      { id: 'join', name: 'Someone joins', words: ['join', 'recruit', 'new member', 'joined'] },
    ],
  },
  {
    id: 'world', name: 'Maps and world', categories: [
      { id: 'world-map', name: 'World map', words: ['world map', 'overworld', 'map', 'region', 'travel'] },
      { id: 'map-node', name: 'Map point', words: ['node', 'location card', 'place', 'map point', 'destination'] },
      { id: 'minimap', name: 'Minimap', words: ['minimap', 'radar', 'compass'] },
      { id: 'place-name', name: 'Place name', words: ['place name', 'area name', 'location title', 'region name'] },
    ],
  },
  {
    id: 'shops', name: 'Shops and items', categories: [
      { id: 'shop', name: 'Shop', words: ['shop', 'store', 'merchant', 'buy', 'sell', 'trade', 'vendor'] },
      { id: 'inventory', name: 'Inventory', words: ['inventory', 'bag', 'items', 'storage', 'convoy', 'stash'] },
      { id: 'crafting', name: 'Crafting and upgrades', words: ['craft', 'crafting', 'forge', 'upgrade', 'workshop', 'enchant'] },
    ],
  },
  {
    id: 'results', name: 'Results and rewards', categories: [
      { id: 'results', name: 'Results', words: ['results', 'victory', 'win', 'score', 'summary', 'rank', 'mvp', 'post battle'] },
      { id: 'rewards', name: 'Rewards', words: ['reward', 'rewards', 'loot', 'unlock', 'chest', 'prize'] },
      { id: 'game-over', name: 'Game over', words: ['game over', 'defeat', 'lose', 'failure', 'retry'] },
    ],
  },
  {
    id: 'guidance', name: 'Tutorials and prompts', categories: [
      { id: 'tutorial', name: 'Tutorial', words: ['tutorial', 'lesson', 'guide', 'how to play', 'onboarding'] },
      { id: 'tip', name: 'Tip and hint', words: ['tip', 'hint', 'callout', 'pointer', 'ring'] },
      { id: 'notification', name: 'Notification', words: ['notification', 'toast', 'popup', 'milestone', 'alert'] },
      { id: 'confirm', name: 'Confirmation', words: ['confirm', 'confirmation', 'are you sure', 'modal', 'dialog box', 'yes no'] },
    ],
  },
  {
    id: 'meta', name: 'Meta and online', categories: [
      { id: 'leaderboard', name: 'Leaderboard', words: ['leaderboard', 'ranking', 'high score', 'scoreboard'] },
      { id: 'achievements', name: 'Achievements', words: ['achievements', 'trophies', 'milestones', 'challenges'] },
      { id: 'modes', name: 'Game modes', words: ['mode', 'modes', 'trials', 'challenge mode', 'endless', 'roguelike run'] },
    ],
  },
];

export const CATEGORIES = GROUPS.flatMap((g) => g.categories.map((c) => ({ ...c, group: g.id, groupName: g.name })));

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

/** The category with this id, or a stand-in under "Other" for one that is not listed. */
export function category(id) {
  return BY_ID.get(id) || { id, name: id, words: [], group: 'other', groupName: 'Other' };
}

/** A listed category whose id, name or words match the text exactly, for `--category` and the MCP tool. */
export function findCategory(text) {
  const t = String(text || '').trim().toLowerCase();
  if (!t) return null;
  return CATEGORIES.find((c) => c.id === t || c.name.toLowerCase() === t || c.words.includes(t)) || null;
}
