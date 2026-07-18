// Renders the "All Videos" style grid: applies filter -> search -> sort,
// then paints video cards with lazy, batch-appended rendering.

import { allVideosWithMeta } from "../library/libraryQuery.js";
import { applyFilter, filterByChannel, filterByPlaylist } from "../filters/filters.js";
import { applySort } from "../filters/sorting.js";
import { searchVideos } from "../search/search.js";
import { createVideoCard } from "../components/videoCard.js";
import { repo } from "../storage/repository.js";
import { el } from "../utils/helpers.js";

const FILTER_LABELS = {
  all: "All Videos", unwatched: "Unwatched", watching: "Watching", completed: "Completed",
  favorites: "Favorites", watchlater: "Watch Later", hidden: "Hidden",
  "recently-watched": "Recently Watched", "recently-added": "Recently Added",
};

const BATCH_SIZE = 24;

export class HomeView {
  constructor({ onOpenVideo }) {
    this.onOpenVideo = onOpenVideo;
    this.grid = document.getElementById("video-grid");
    this.emptyState = document.getElementById("empty-state");
    this.titleEl = document.getElementById("view-title");
    this.countEl = document.getElementById("view-count");
    this.chipRow = document.getElementById("channel-playlist-filters");

    this.state = {
      filter: repo.settings.defaultFilter || "all",
      sort: repo.settings.defaultSort || "newest",
      query: "",
      channelId: null,
      playlistId: null,
    };

    this._observer = null;
    this._pending = [];
  }

  setFilter(filter) {
    this.state.filter = filter;
    this.state.channelId = null;
    this.state.playlistId = null;
    this.render();
  }

  setSort(sort) {
    this.state.sort = sort;
    this.render();
  }

  setQuery(query) {
    this.state.query = query;
    this.render();
  }

  render() {
    let videos = allVideosWithMeta();
    videos = applyFilter(videos, this.state.filter);
    videos = filterByChannel(videos, this.state.channelId);
    videos = filterByPlaylist(videos, this.state.playlistId);
    if (this.state.query) videos = searchVideos(videos, this.state.query);
    videos = applySort(videos, this.state.sort);

    this.titleEl.textContent = this.state.query
      ? `Results for "${this.state.query}"`
      : (FILTER_LABELS[this.state.filter] || "All Videos");
    this.countEl.textContent = videos.length ? `${videos.length} video${videos.length === 1 ? "" : "s"}` : "";

    this.grid.innerHTML = "";
    this.emptyState.hidden = videos.length > 0;
    this.renderChips();

    if (!videos.length) return;
    this._appendBatched(videos, 0);
  }

  _appendBatched(videos, startIndex) {
    if (this._observer) this._observer.disconnect();

    const frag = document.createDocumentFragment();
    const end = Math.min(startIndex + BATCH_SIZE, videos.length);
    for (let i = startIndex; i < end; i++) {
      frag.appendChild(createVideoCard(videos[i], this.onOpenVideo));
    }
    this.grid.appendChild(frag);

    if (end < videos.length) {
      const sentinel = el("div", { class: "grid-sentinel", "aria-hidden": "true" });
      this.grid.appendChild(sentinel);
      this._observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          sentinel.remove();
          this._appendBatched(videos, end);
        }
      });
      this._observer.observe(sentinel);
    }
  }

  renderChips() {
    this.chipRow.innerHTML = "";
    const videos = allVideosWithMeta().filter((v) => !v.isHidden || this.state.filter === "hidden");
    const channels = uniqueBy(videos, (v) => v.channelId, (v) => v.channelTitle);

    if (channels.length <= 1) return;

    const allChip = el("button", {
      class: `chip${!this.state.channelId ? " is-active" : ""}`,
      onClick: () => { this.state.channelId = null; this.render(); },
    }, "All Channels");
    this.chipRow.appendChild(allChip);

    for (const { key, label } of channels) {
      const chip = el("button", {
        class: `chip${this.state.channelId === key ? " is-active" : ""}`,
        onClick: () => { this.state.channelId = key; this.render(); },
      }, label);
      this.chipRow.appendChild(chip);
    }
  }
}

function uniqueBy(items, keyFn, labelFn) {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (key && !map.has(key)) map.set(key, labelFn(item));
  }
  return [...map.entries()].map(([key, label]) => ({ key, label }));
}
