// Central constants used across the app.

export const STORAGE_KEYS = {
  SOURCES: "vl.sources",
  VIDEOS: "vl.videos",
  FAVORITES: "vl.favorites",
  WATCH_LATER: "vl.watchLater",
  HIDDEN: "vl.hidden",
  COMPLETED: "vl.completed",
  PROGRESS: "vl.progress",         // per-video: position, duration, pct, lastWatched, playCount
  SETTINGS: "vl.settings",
  SEARCH_HISTORY: "vl.searchHistory",
  API_KEY: "vl.apiKey",
  SIDEBAR_STATE: "vl.sidebarCollapsed",
};

export const SOURCE_TYPES = {
  CHANNEL: "channel",
  PLAYLIST: "playlist",
  VIDEO: "video",
};

export const COMPLETION_THRESHOLD = 0.9; // 90% watched = completed

export const DEFAULT_SETTINGS = {
  theme: "dark",          // dark | light | auto
  gridSize: "medium",     // small | medium | large
  density: "comfortable", // compact | comfortable | spacious
  animationSpeed: "normal", // reduced | normal | lively
  defaultSort: "newest",
  defaultFilter: "all",
  layout: "grid",         // grid | list
};

export const YT_API_BASE = "https://www.googleapis.com/youtube/v3";

// ISO 8601 duration below this is very likely a Short; combined with
// vertical-aspect / #shorts URL heuristics in library/importer.js.
export const SHORTS_MAX_SECONDS = 180;
