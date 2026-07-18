# Video Library

A personal, frontend-only streaming library for YouTube videos you explicitly add — channels, playlists, or single videos. Built with vanilla JS (ES modules), HTML5, and CSS3. No frameworks, no build step, no backend.

## Running it

Any static file server works, since it's plain HTML/JS/CSS with ES modules:

```
cd video-library
python3 -m http.server 8080
```

Then open `http://localhost:8080`. Opening `index.html` directly via `file://` will not work — browsers block ES module imports over `file://`.

## YouTube Data API key

Importing a channel or playlist requires a [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) key (free tier is generous for personal use). The app will prompt for one the first time you add a source. It's stored only in your browser's `localStorage` — never sent anywhere but Google's API.

Single-video imports and playback don't need the Data API key beyond the initial video-details lookup, and the embedded player itself uses the YouTube IFrame Player API (no key required for that part).

## What it does

- Imports only videos from sources you explicitly add — no browsing, no recommendations.
- Automatically detects and skips YouTube Shorts (vertical video, `#shorts` tags, very short duration) on import and refresh.
- Tracks resume position, watch percentage, play count, and auto-marks a video completed past 90% watched.
- Filter, sort, and search across everything you've imported — search never queries YouTube.
- "Related" videos on a video's page are scoped strictly to the same playlist, same channel, or your library — never YouTube's own suggestions.
- Full export/import of your library as a single JSON file, plus theme, layout, and per-source management in Settings.

## Project structure

```
api/          YouTube Data API v3 client
player/       YouTube IFrame Player API wrapper + progress tracking
library/      Import pipeline (incl. Shorts filtering) and derived queries
filters/      Filter predicates and sort comparators
search/       In-library search
statistics/   Dashboard stat calculations
settings/     Theme/density/grid application to the DOM
storage/      localStorage wrapper + repository (single source of truth)
ui/           View controllers (home, video, sources, stats, settings, shell)
components/   Reusable render fragments (video card, toasts)
styles/       Design tokens + component stylesheets
utils/        Constants and small helpers
```
# youtube
# youtube
