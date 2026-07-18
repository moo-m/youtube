// Application bootstrap: wires the sidebar/topbar shell to the four views
// (Home, Video, Sources, Stats, Settings) and sets up global behaviors
// (search debounce, keyboard shortcuts, settings application).

import { repo, on } from "./storage/repository.js";
import { initSettingsWatcher } from "./settings/settingsController.js";
import { initShell } from "./ui/shell.js";
import { HomeView } from "./ui/homeView.js";
import { VideoView } from "./ui/videoView.js";
import { SourcesView } from "./ui/sourcesView.js";
import { StatsView } from "./ui/statsView.js";
import { SettingsView } from "./ui/settingsView.js";
import { ModalController } from "./ui/modalController.js";
import { debounce } from "./utils/helpers.js";
import { allVideosWithMeta } from "./library/libraryQuery.js";
import { suggest } from "./search/search.js";

const views = {
  home: document.getElementById("view-home"),
  video: document.getElementById("view-video"),
  sources: document.getElementById("view-sources"),
  stats: document.getElementById("view-stats"),
  settings: document.getElementById("view-settings"),
};

function showView(name) {
  for (const [key, el] of Object.entries(views)) {
    el.hidden = key !== name;
  }
  const titleRow = document.querySelector(".view-title-row");
  titleRow.style.display = name === "home" ? "" : "none";
  if (name !== "video") videoView.destroy();
}

initSettingsWatcher();

const homeView = new HomeView({ onOpenVideo: openVideo });
const videoView = new VideoView({ onOpenVideo: openVideo });
const sourcesView = new SourcesView();
const statsView = new StatsView();
const settingsView = new SettingsView({ onRequestApiKey: () => modals.openApiKey() });
const modals = new ModalController({ onImported: () => { homeView.render(); sourcesView.render(); } });

function openVideo(videoId) {
  showView("video");
  videoView.open(videoId);
}

initShell({
  onNavigate: ({ view, filter }) => {
    if (view === "home") {
      homeView.setFilter(filter || "all");
      showView("home");
    } else if (view === "sources") {
      sourcesView.render();
      showView("sources");
    } else if (view === "stats") {
      statsView.render();
      showView("stats");
    } else if (view === "settings") {
      settingsView.render();
      showView("settings");
    }
  },
});

// Sort select
document.getElementById("sort-select").value = repo.settings.defaultSort;
document.getElementById("sort-select").addEventListener("change", (e) => homeView.setSort(e.target.value));

// Search
const searchInput = document.getElementById("search-input");
const suggestionsBox = document.getElementById("search-suggestions");

const runSearch = debounce((query) => {
  homeView.setQuery(query);
  if (query.trim()) repo.addSearchTerm(query.trim());
  showView("home");
}, 250);

searchInput.addEventListener("input", (e) => {
  const query = e.target.value;
  runSearch(query);
  renderSuggestions(query);
});

searchInput.addEventListener("focus", () => renderSuggestions(searchInput.value));
document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrap")) suggestionsBox.hidden = true;
});

function renderSuggestions(query) {
  if (!query.trim()) { suggestionsBox.hidden = true; return; }
  const matches = suggest(allVideosWithMeta(), query, 6);
  if (!matches.length) { suggestionsBox.hidden = true; return; }
  suggestionsBox.innerHTML = "";
  suggestionsBox.hidden = false;
  for (const v of matches) {
    const item = document.createElement("button");
    item.className = "suggestion-item";
    item.textContent = v.title;
    item.addEventListener("click", () => {
      suggestionsBox.hidden = true;
      openVideo(v.id);
    });
    suggestionsBox.appendChild(item);
  }
}

// Keyboard shortcuts: "/" focuses search, Escape blurs it.
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== searchInput && !e.target.closest("input, textarea, select")) {
    e.preventDefault();
    searchInput.focus();
  }
  if (e.key === "Escape" && document.activeElement === searchInput) {
    searchInput.blur();
    suggestionsBox.hidden = true;
  }
});

// Re-render whatever view is open whenever underlying data changes.
on("videos:changed", () => { homeView.render(); });
on("flags:changed", () => { homeView.render(); });
on("progress:changed", () => { homeView.render(); });

// Initial render.
homeView.render();
showView("home");
