// ==========================================================================
// TECH SAMPRATHI 2K27 — FUTURE AUDIO ARCHITECTURE STUB
// NO background music, NO autoplay audio, NO sound effects are active now.
// This clean interface is ready for future user-controlled music integration.
// ==========================================================================

const state = {
  ready: false,
  playing: false,
  muted: true,
  volume: 0.4,
  activeScene: 'ACT 00 · PROLOGUE',
};

const listeners = new Set();

function notify() {
  const snapshot = { ...state };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // ignore listener errors
    }
  });
}

export const audioBridge = {
  getState: () => ({ ...state }),
  play() {
    // Future: trigger user-initiated <audio> / Web Audio playback here
    return false;
  },
  pause() {
    state.playing = false;
    notify();
  },
  toggleMute() {
    state.muted = !state.muted;
    notify();
    return state.muted;
  },
  setVolume(v) {
    state.volume = Math.max(0, Math.min(1, Number(v) || 0));
    notify();
  },
  setScene(sceneId) {
    if (state.activeScene === sceneId) return;
    state.activeScene = sceneId;
    notify();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
