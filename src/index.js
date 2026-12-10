// glitchless-ui: a library of a game's screens (pictures, what each does, the code that draws it) that
// people browse and coding agents search. The CLI, the MCP server and other tools all use this API.

export { libraryPath, openLibrary, setGame, setGameArt, ART_KINDS, addScreen, updateScreen, removeScreen, getScreen, importFolder, resolveScreen, slug, Problem, PREVIEW_WIDTH } from './library.js';
export { search, listGames, words, stem } from './search.js';
export { GROUPS, CATEGORIES, category, findCategory } from './categories.js';
export { describe, callTool, runMcp } from './mcp.js';
export { serve, exportSite, pageData, UI_PORT } from './serve.js';
export { imageInfo, decodePng, encodePng, shrink, previewPng } from './png.js';
