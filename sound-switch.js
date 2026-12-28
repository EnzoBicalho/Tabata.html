
import { isSoundEnabled, setSoundEnabled } from './sound-manager.js?v=20261228-1';

// Switch feedback sounds
const switchOnAudio = new Audio('assets/Audios/sound-on.ogg');
const switchOffAudio = new Audio('assets/Audios/sound-off.ogg');

switchOnAudio.preload = 'auto';
switchOffAudio.preload = 'auto';

switchOnAudio.volume = 0.5;
switchOffAudio.volume = 0.5;

function playSwitchSound(audio) {
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

const soundSwitch = document.querySelector('[data-glass-switch]');
const soundControl = document.querySelector('.header-sound-control');

if (soundSwitch) {
  const initialState = isSoundEnabled();

  soundSwitch.setAttribute('aria-checked', String(initialState));
  soundControl?.classList.toggle('is-muted', !initialState);

  soundSwitch.addEventListener('change', (event) => {
    const value = event.detail?.value;

    if (value !== 0 && value !== 1) return;

    const enabled = value === 1;

    // Play feedback independently of the global sound setting.
    playSwitchSound(enabled ? switchOnAudio : switchOffAudio);

    soundControl?.classList.toggle('is-muted', !enabled);
    setSoundEnabled(enabled);
  });

  if (window.LiquidGlass && typeof window.LiquidGlass.initComponents === 'function') {
    window.LiquidGlass.initComponents();
  } else {
    console.error('[Sound switch] Liquid Glass global library did not load.');
  }
}
