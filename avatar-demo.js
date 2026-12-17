
// Avatar Demo - JavaScript puro com Discord Presence em tempo real

function createAvatar(src, alt, fallbackText, status = 'unknown') {
  const avatar = document.createElement('div');

  avatar.style.cssText = `
    width: 40px;
    height: 40px;
    border-radius: 9999px;
    background: #e5e7eb;
    display: flex;
    align-items: center;
    justify-content: center;
    position: fixed;
    top: 1rem;
    right: 2rem;
    z-index: 1000;
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    transition: background 0.3s ease;
  `;

  const colors = {
    online: '#22c55e',
    idle: '#facc15',
    dnd: '#ef4444',
    offline: '#6b7280',
    unknown: '#6b7280'
  };

  const statusColor = colors[status] || colors.unknown;

  // Imagem
  const img = document.createElement('img');

  img.src = src;
  img.alt = alt;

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

  statusDot.className = 'avatar-status-dot';

  statusDot.style.cssText = `
    width: 10px;
    height: 10px;
    border-radius: 9999px;
    background: ${statusColor};
    position: absolute;
    bottom: 2px;
    right: 2px;
    border: 2px solid #000000;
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

  const colors = {
    online: '#22c55e',
    idle: '#facc15',
    dnd: '#ef4444',
    offline: '#6b7280',
    unknown: '#6b7280'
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

      statusDot.style.backgroundColor =
        colors[status] || colors.unknown;

      statusDot.title = `Discord: ${status}`;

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
