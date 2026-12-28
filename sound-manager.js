const STORAGE_KEY = 'portfolio-sound-enabled';

function readInitialState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    // Keep the portfolio's existing sound behavior on first visit.
    return stored === null ? true : stored === 'true';
  } catch {
    return true;
  }
}

let soundEnabled = readInitialState();

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);

  try {
    localStorage.setItem(STORAGE_KEY, String(soundEnabled));
  } catch {
    // The switch still works for this page if storage is unavailable.
  }

  document.dispatchEvent(new CustomEvent('portfolio-sound-change', {
    detail: { enabled: soundEnabled }
  }));

  return soundEnabled;
}

export function playSound(audio) {
  if (!soundEnabled || !audio || typeof audio.play !== 'function') return;

  try {
    const playback = audio.play();
    if (playback && typeof playback.catch === 'function') {
      playback.catch(() => {
        // Browser autoplay restrictions and missing audio files are non-fatal.
      });
    }
  } catch {
    // Sound must never interrupt the site's interactions.
  }
}
