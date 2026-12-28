import { startInspector } from './inspector.js';
import { isSoundEnabled, setSoundEnabled } from './sound-manager.js?v=20261228-1';

const menu = document.querySelector('#context-menu');

  // Context menu sounds
  const contextSounds = {
    open: new Audio('/assets/Audios/contextopen.ogg'),
    close: new Audio('/assets/Audios/contextclose.ogg'),
    select: new Audio('/assets/Audios/contextclique.ogg')
  };

  Object.values(contextSounds).forEach(audio => {
    audio.preload = 'auto';
    audio.volume = 0.45;
  });

  function playContextSound(audio) {
    if (!isSoundEnabled()) return;

    audio.currentTime = 0;

    audio.play().catch(error => {
      console.warn('Erro ao reproduzir som:', error);
    });
  }

if (menu) {
  const soundSwitch = document.querySelector('[data-glass-switch]');
  const items = menu.querySelectorAll('.context-menu__item');

  let selectedText = '';

  // Elementos nos quais preservamos o menu nativo
  const isEditable = (element) =>
    element.closest('input, textarea, select, [contenteditable="true"]');

  // Abrir menu
  document.addEventListener('contextmenu', (event) => {
    if (isEditable(event.target)) return;

    event.preventDefault();

    selectedText = window.getSelection()?.toString().trim() || '';

    const copyItem = menu.querySelector('[data-action="copy-selection"]');
    if (copyItem) {
      copyItem.disabled = !selectedText;
    }

    menu.classList.add('is-visible');
    playContextSound(contextSounds.open);
    menu.setAttribute('aria-hidden', 'false');

    // Posicionamento
    const rect = menu.getBoundingClientRect();
    const margin = 12;

    const x = Math.min(
      event.clientX,
      window.innerWidth - rect.width - margin
    );

    const y = Math.min(
      event.clientY,
      window.innerHeight - rect.height - margin
    );

    menu.style.left = `${Math.max(margin, x)}px`;
    menu.style.top = `${Math.max(margin, y)}px`;
  });

  // Fechar menu
  function closeMenu() {
    if (!menu.classList.contains('is-visible')) return;

    menu.classList.remove('is-visible');
    menu.setAttribute('aria-hidden', 'true');

    playContextSound(contextSounds.close);
  }

  document.addEventListener('pointerdown', (event) => {
    if (!menu.contains(event.target)) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  window.addEventListener('resize', closeMenu);

  // Executar ações
  items.forEach((item) => {
    item.addEventListener('click', async () => {
      if (item.disabled) return;

      playContextSound(contextSounds.select);
      const action = item.dataset.action;
      const section = item.dataset.section;

      if (section) {
        document.querySelector(section)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });

        closeMenu();
        return;
      }

      switch (action) {
        case 'reload':
          window.location.reload();
          break;

        case 'copy-selection':
          if (selectedText) {
            await navigator.clipboard.writeText(selectedText);
          }
          break;

        case 'copy-url':
          await navigator.clipboard.writeText(window.location.href);
          break;

        case 'inspect':
          closeMenu();
          startInspector();
          break;

        case 'toggle-sound':
          if (soundSwitch) {
            soundSwitch.click();
          } else {
            setSoundEnabled(!isSoundEnabled());
          }
          break;

        case 'back-to-top':
          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });
          break;

        case 'share':
          if (navigator.share) {
            await navigator.share({
              title: document.title,
              url: window.location.href
            }).catch(() => {});
          } else {
            await navigator.clipboard.writeText(window.location.href);
          }
          break;
      }

      closeMenu();
    });
  });
}
