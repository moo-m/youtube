// Wraps the YouTube IFrame Player API: loads the script once, creates a
// player instance per video, and reports progress back via a callback so
// the repository can persist resume position / percentage / completion.

import { COMPLETION_THRESHOLD } from "../utils/constants.js";

let apiReadyPromise = null;

function loadIframeApi() {
  if (apiReadyPromise) return apiReadyPromise;

  apiReadyPromise = new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === "function") prevCallback();
      resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(script);
  });

  return apiReadyPromise;
}

export class VideoPlayer {
  /**
   * @param {string} containerId - element id to mount the player into
   * @param {(state: {position:number, duration:number, pct:number, playing:boolean}) => void} onProgress
   * @param {() => void} onCompleted - fired once when crossing the completion threshold
   */
  constructor(containerId, { onProgress, onCompleted } = {}) {
    this.containerId = containerId;
    this.onProgress = onProgress || (() => {});
    this.onCompleted = onCompleted || (() => {});
    this.player = null;
    this.tickHandle = null;
    this.completedFired = false;
  }

  async loadVideo(videoId, { startSeconds = 0 } = {}) {
    const YT = await loadIframeApi();
    this.completedFired = false;

    if (this.player) {
      this.player.loadVideoById({ videoId, startSeconds });
      return;
    }

    this.player = await new Promise((resolve) => {
      const instance = new YT.Player(this.containerId, {
        videoId,
        playerVars: {
          start: Math.floor(startSeconds),
          rel: 0,          // no related-video recommendations
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: () => resolve(instance),
          onStateChange: (e) => this._handleStateChange(e),
        },
      });
    });

    this._startTicking();
  }

  _handleStateChange(e) {
    const YT = window.YT;
    if (e.data === YT.PlayerState.PLAYING) this._startTicking();
    if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) this._reportProgress();
    if (e.data === YT.PlayerState.ENDED) this._maybeComplete(1);
  }

  _startTicking() {
    clearInterval(this.tickHandle);
    this.tickHandle = setInterval(() => this._reportProgress(), 2000);
  }

  _reportProgress() {
    if (!this.player || typeof this.player.getCurrentTime !== "function") return;
    const position = this.player.getCurrentTime() || 0;
    const duration = this.player.getDuration() || 0;
    const pct = duration > 0 ? position / duration : 0;
    this.onProgress({ position, duration, pct, playing: true });
    this._maybeComplete(pct);
  }

  _maybeComplete(pct) {
    if (!this.completedFired && pct >= COMPLETION_THRESHOLD) {
      this.completedFired = true;
      this.onCompleted();
    }
  }

  setVolume(volume) {
    this.player?.setVolume?.(volume);
  }

  setMuted(muted) {
    if (!this.player) return;
    muted ? this.player.mute() : this.player.unMute();
  }

  setPlaybackRate(rate) {
    this.player?.setPlaybackRate?.(rate);
  }

  destroy() {
    clearInterval(this.tickHandle);
    this._reportProgress();
    this.player?.destroy?.();
    this.player = null;
  }
}
