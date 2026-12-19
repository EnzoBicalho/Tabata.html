
// Avatar Demo - JavaScript puro com Discord Presence em tempo real
// Melhorado com responsividade, alinhamento e card de status

let currentStatus = 'unknown';
let lastToastStatus = null;
let toastAlreadyShown = false; // Controla se o toast já apareceu (evita aparecer na recarga)
let toastTimer = null;

const statusColors = {
  online: '#22c55e',
  idle: '#facc15',
  dnd: '#ef4444',
  offline: '#6b7280'
};

// Audio state management for toast sounds
let statusAudioUpActive = false;
let statusAudioDownActive = false;

// Audio elements for toast sounds
const statusAudioUp = new Audio('/assets/Audios/NotificacaoUP.ogg');
const statusAudioDown = new Audio('/assets/Audios/NotificacaoDOWN.ogg');

statusAudioUp.onended = () => { statusAudioUpActive = false; };
statusAudioDown.onended = () => { statusAudioDownActive = false; }

// Track current timeout ID to cancel it when new toast appears
let statusToastTimeoutId = null;

// Status labels - sem emojis, apenas texto
const statusLabels = {
  online: 'Online',
  idle: 'Ausente',
  dnd: 'Não Perturbe',
  offline: 'Offline'
};

// Controle para evitar toast na recarga inicial
let isFirstUpdate = true;

function showCard(card) {
  card.style.opacity = '1';
  card.style.visibility = 'visible';
  // Let CSS handle the transform based on media query
  card.style.transform = '';
}

function hideCard(card) {
  card.style.opacity = '0';
  card.style.visibility = 'hidden';
  card.style.transform = '';
}

function showStatusToast(status) {
  // Remove any existing toast first AND cancel its pending timeout
  const existing = document.querySelector(".status-toast");
  if (existing) {
    if (statusToastTimeoutId) {
      clearTimeout(statusToastTimeoutId);
      statusToastTimeoutId = null;
    }
    // Mark down sound as about to play for existing toast removal
    statusAudioDownActive = true;
    existing.classList.add("is-exiting");
    existing.addEventListener("animationend", () => existing.remove(), { once: true });
  }

  // Reset UP audio state for new toast (UP restarts on each appearance)
  statusAudioUpActive = false;
// DOWN audio state persists across toasts
  // to ensure DOWN sound plays on last dismissal regardless of rapid clicks

  // Formato: "Enzo Bicalho esta" + status, com emoji na direita
  const msg = statusLabels[status] || 'Indisponível';
  const color = statusColors[status] || '#6b7280';

  const toast = document.createElement("div");
  toast.className = "status-toast";
  toast.setAttribute("aria-live", "polite");
  toast.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;">
      <span>Enzo Bicalho esta</span>
      <span style="color: ${color}; font-weight: bold;">${msg}</span>
    </div>
    <button class="status-toast-close" aria-label="Fechar" style="margin-left:auto;background:none;border:none;color:currentColor;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
    </button>
  `;
  document.body.appendChild(toast);

  // Play notification up sound when toast appears (restarts immediately)
  // Reset currentTime to 0 to restart without pause, ensuring no delay between rapid clicks
  statusAudioUp.currentTime = 0;
  statusAudioUp.play().catch(() => {/* autoplay blocked, ignore */});
  statusAudioUpActive = true;

  // Clear any existing timer
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = null;

  // Auto-remove after 2 seconds - play down sound if still active
  // Store timeout ID to cancel when new toast appears
  statusToastTimeoutId = setTimeout(() => {
    if (statusAudioDownActive) {
      statusAudioDown.play().catch(() => {/* autoplay blocked, ignore */});
      statusAudioDownActive = false;
    }
    toast.classList.add("is-exiting");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
  }, 2000);

  // Close on button click
  toast.querySelector(".status-toast-close")?.addEventListener("click", () => {
    // Mark down sound as about to play
    statusAudioDownActive = true;
    // Play down sound if active
    if (statusAudioDownActive) {
      statusAudioDown.play().catch(() => {/* autoplay blocked, ignore */});
      statusAudioDownActive = false;
    }
    toast.classList.add("is-exiting");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = null;
  });

  // Remove on escape key
  const escHandler = (e) => {
    if (e.key === "Escape") {
      // Mark down sound as about to play
      statusAudioDownActive = true;
      // Play down sound if active
      if (statusAudioDownActive) {
        statusAudioDown.play().catch(() => {/* autoplay blocked, ignore */});
        statusAudioDownActive = false;
      }
      toast.classList.add("is-exiting");
      toast.addEventListener("animationend", () => toast.remove(), { once: true });
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = null;
      document.removeEventListener("keydown", escHandler);
    }
  };
  document.addEventListener("keydown", escHandler);

  // Update tracker AFTER showing toast
  lastToastStatus = status;
}

function createAvatar(src, alt, fallbackText, status = 'unknown') {
  const avatar = document.createElement('div');

  avatar.className = 'avatar-demo-root';
  currentStatus = status;

  avatar.style.cssText = `
    width: 40px;
    height: 40px;
    border-radius: 9999px;
    background: #e5e7eb;
    display: flex;
    align-items: center;
    justify-content: center;
    position: fixed;
    top: 1.5rem;
    right: 2rem;
    z-index: 1000;
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    transition: background 0.3s ease;
    cursor: pointer;
  `;

  // Card de status
  const statusCard = document.createElement('div');
  statusCard.className = 'avatar-status-card';
  statusCard.style.cssText = `
    padding: 0.75rem 1rem;
    background: #1e293b00;
    color: #f1f5f9;
    font-family: 'Inter', sans-serif;
    font-size: 0.875rem;
    font-weight: 500;
    height: 40px;
    border-radius: 9999px;
    pointer-events: none;
    min-width: 260px;
  `;
  statusCard.innerHTML = `
    <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: nowrap;">
      <span>Enzo Bicalho esta</span>
      <span id="avatar-status-text">Indisponível</span>
      <span id="avatar-status-dot" style="width: 10px; height: 10px; border-radius: 9999px; flex-shrink: 0;"></span>
    </div>
  `;

  // Events
  avatar.addEventListener('mouseenter', () => showCard(statusCard));
  avatar.addEventListener('mouseleave', () => hideCard(statusCard));
  avatar.addEventListener('click', (e) => {
    e.stopPropagation();
    if (window.innerWidth <= 700) {
      showCard(statusCard);
      setTimeout(() => hideCard(statusCard), 2000);
    }
  });

  avatar.appendChild(statusCard);

  const colors = {
    online: '#22c55e',
    idle: '#facc15',
    dnd: '#ef4444',
    offline: '#6b7280',
    unknown: '#6b7280'
  };

  const statusColor = colors[status] || colors.unknown;

  // Atualizar bolinha do card
  const dotEl = statusCard.querySelector('#avatar-status-dot');
  const textEl = statusCard.querySelector('#avatar-status-text');
  
  dotEl.style.background = statusColor;
  
  const statusNames = {
    online: 'Online',
    idle: 'Ausente',
    dnd: 'Não Perturbe',
    offline: 'Offline',
    unknown: 'Indisponível'
  };
  
  textEl.textContent = statusNames[status] || statusNames.unknown;

  // Imagem
  const img = document.createElement('img');

  img.src = src;
  img.alt = alt;
  img.className = 'avatar-demo-img';

  img.style.cssText = `
    width: 40px;
    height: 40px;
    border-radius: 9999px;
    object-fit: cover;
    background: #e5e7eb;
  `;

  img.loading = 'lazy';

  // Fallback
  const fallback = document.createElement('span');

  fallback.className = 'avatar-demo-fallback';

  fallback.style.cssText = `
    width: 40px;
    height: 40px;
    border-radius: 9999px;
    background: #d1d5db;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    font-size: 0.875rem;
    color: #6b7280;
    display: none;
  `;

  fallback.textContent = fallbackText;

  img.onerror = () => {
    img.style.display = 'none';
    fallback.style.display = 'flex';
  };

  img.onload = () => {
    fallback.style.display = 'none';
  };

  // Bolinha de status
  const statusDot = document.createElement('div');

  statusDot.className = 'avatar-status-dot avatar-demo-dot';

  statusDot.style.cssText = `
    width: 14px;
    height: 14px;
    border-radius: 9999px;
    background: ${statusColor};
    position: absolute;
    bottom: -2px;
    right: -2px;
    border: 2px solid #030609;
    box-shadow: 0 1px 2px rgba(0,0,0,0.2);
    transition: background-color 0.25s ease;
  `;

  // Montar avatar
  avatar.appendChild(img);
  avatar.appendChild(fallback);
  avatar.appendChild(statusDot);

  return avatar;
}


// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  const avatarSrc = 'https://i.pinimg.com/736x/47/55/7b/47557b6b22690742b5dad865205dc3de.jpg';
  const avatarAlt = '@shadcn';
  const avatarFallback = 'CN';

  const avatar = createAvatar(
    avatarSrc,
    avatarAlt,
    avatarFallback,
    'unknown'
  );

  document.body.style.position = 'relative';
  document.body.appendChild(avatar);

  const statusDot = avatar.querySelector('.avatar-status-dot');
  const statusCard = document.querySelector('.avatar-status-card');
  const cardStatusDot = statusCard?.querySelector('#avatar-status-dot');
  const cardStatusText = statusCard?.querySelector('#avatar-status-text');

  const colors = {
    online: '#22c55e',
    idle: '#facc15',
    dnd: '#ef4444',
    offline: '#6b7280',
    unknown: '#6b7280'
  };

  const statusNames = {
    online: 'Online',
    idle: 'Ausente',
    dnd: 'Não Perturbe',
    offline: 'Offline',
    unknown: 'Indisponível'
  };

  // Status colors mapping
const statusColors = {
  online: '#22c55e',
  idle: '#facc15',
  dnd: '#ef4444',
  offline: '#6b7280'
};

const statusLabels = {
  online: 'Online',
  idle: 'Ausente',
  dnd: 'Não Perturbe',
  offline: 'Offline'
};

// Conexão em tempo real com o backend
  const events = new EventSource(
    'https://tabatahtml-production.up.railway.app/events'
  );

  // Recebe atualizações de presença
  events.addEventListener('presence', (event) => {
    try {
      const data = JSON.parse(event.data);

      const status = data.status;

      // Atualizar bolinha do avatar
      statusDot.style.backgroundColor =
        colors[status] || colors.unknown;

      statusDot.title = `Discord: ${status}`;

      // Atualizar card de status
      if (cardStatusDot) {
        cardStatusDot.style.background = colors[status] || colors.unknown;
      }
      if (cardStatusText) {
        cardStatusText.textContent = statusNames[status] || statusNames.unknown;
      }

      // Mostrar toast APENAS após a primeira atualização SSE
      // Evita aparecer na recarga da página
      if (isFirstUpdate) {
        isFirstUpdate = false;
        // Primeiro toast pode aparecer (após conexão estabelecida)
        showStatusToast(status);
        lastToastStatus = status;
      } else if (status !== lastToastStatus) {
        // Atualizações seguintes: só mostra se status realmente mudou
        showStatusToast(status);
        lastToastStatus = status;
      }

      console.log('Discord status atualizado:', status);

    } catch (error) {
      console.error('Erro ao processar presença:', error);
    }
  });

  // Erros de conexão
  events.onerror = () => {
    console.warn('Conexão SSE interrompida. Tentando reconectar...');
  };

  // Disponibiliza a conexão para encerramento futuro
  window.discordPresenceEvents = events;
});
