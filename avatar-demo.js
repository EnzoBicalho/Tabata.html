// Avatar Demo - JavaScript puro com Discord Presence em tempo real
// Animação de sparkline ao mudar de status (estilo React ClickSpark)
// ANIMATION FICA ACIMA DO PONTINHO DO STATUS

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
    z-index: 1002;  /* Aumentado para garantir fique acima do canvas */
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

  // Bolinha de status - POSICIONAMENTO RELATIVO AO AVATAR
  const statusDot = document.createElement('div');

  statusDot.className = 'avatar-status-dot';

  // Style inline com background baseada no status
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
    z-index: 1003;  /* Acima do canvas */
  `;

  // Montar avatar: avatar -> img -> fallback -> statusDot
  avatar.appendChild(img);
  avatar.appendChild(fallback);
  avatar.appendChild(statusDot);

  return { avatar, statusDot, statusColor };
}

// Easing functions (exatas do React ClickSpark)
const EASINGS = {
  linear: t => t,
  'ease-in': t => t * t,
  'ease-out': t => 1 - Math.pow(1 - t, 3),
  'ease-in-out': t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  spring: t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)
};

// Shapes
const SHAPES = ['line', 'streak', 'dot', 'star'];

// Star path function
const starPath = (ctx, x, y, radius, rotation) => {
  const pinch = radius * 0.16;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(rotation) * radius, y + Math.sin(rotation) * radius);
  for (let i = 1; i <= 4; i++) {
    const a = rotation + (i * Math.PI) / 2;
    const mid = a - Math.PI / 4;
    ctx.quadraticCurveTo(
      x + Math.cos(mid) * pinch,
      y + Math.sin(mid) * pinch,
      x + Math.cos(a) * radius,
      y + Math.sin(a) * radius
    );
  }
  ctx.closePath();
};

// Color channels helper
const channels = (ctx, color) => {
  ctx.fillStyle = color;
  const normal = String(ctx.fillStyle);
  const hex = /^#([0-9a-f]{6})$/i.exec(normal);
  if (hex) {
    const value = parseInt(hex[1], 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(normal);
  if (rgb)
    return rgb[1]
      .split(',')
      .slice(0, 3)
      .map(part => parseFloat(part));
  return [0, 0, 0];
};

// Main animation system - adaptado para ficar acima do pontinho do status
const StatusSparkSystem = (function() {
  let canvas = null;
  let ctx = null;
  let dpr = 1;
  let isAnimating = false;
  let lastStatus = 'unknown';

  const init = () => {
    const sparkCanvas = document.getElementById('status-spark-canvas');
    if (!sparkCanvas) return null;

    canvas = sparkCanvas;
    ctx = canvas.getContext('2d');
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    resize();
    return { canvas, ctx };
  };

  const resize = () => {
    if (!canvas) return;
    // Usa o avatar como referência para tamanho
    const avatar = document.querySelector('.avatar-root') || 
                   document.querySelector('[style*="position: fixed; top: 1rem; right: 2rem"]');
    if (avatar) {
      const rect = avatar.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
    } else {
      canvas.width = Math.floor(80 * dpr);
      canvas.height = Math.floor(80 * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // Função principal de sparkline - desenha acima do pontinho
  const drawSparkline = (status, colorString) => {
    if (!ctx || isAnimating) return;
    isAnimating = true;
    lastStatus = status;

    // Obtém posição do status dot relative ao avatar
    const statusDot = document.querySelector('.avatar-status-dot');
    if (!statusDot) {
      isAnimating = false;
      return;
    }

    const avatar = statusDot.parentElement;
    if (!avatar) {
      isAnimating = false;
      return;
    }

    const avatarRect = avatar.getBoundingClientRect();
    const dotRect = statusDot.getBoundingClientRect();

    // Centro do avatar (onde os sparks emanam)
    const centerX = avatarRect.left + avatarRect.width / 2;
    const centerY = avatarRect.top + avatarRect.height / 2;

    // Configurações baseadas no status (iguais ao cursor)
    const sparkCount = 8;
    const sparkRadius = 30;
    const sparkSize = 14;
    const duration = 500;
    const easing = EASINGS['ease-out'];

    // Cria o efeito de sparks
    const startTime = performance.now();
    const sparks = [];

    // Cria 8 sparks em ângulos circulares
    for (let i = 0; i < sparkCount; i++) {
      const angle = (2 * Math.PI * i) / sparkCount - Math.PI / 4; // Start pointing outward
      sparks.push({
        angle: angle,
        startTime: startTime,
        color: colorString,
        life: 1 + (Math.random() - 0.5) * 0.3,
        reach: 1 + (Math.random() - 0.5) * 0.5
      });
    }

    // Loop de animação
    const animate = (timestamp) => {
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easing(progress); // 1 - Math.pow(1 - t, 3)

      // Limpa canvas
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      // Desenha cada spark
      for (const spark of sparks) {
        const sparkProgress = elapsed / (duration * spark.life);
        if (sparkProgress >= 1) continue;

        const e = easing(sparkProgress);
        const distance = sparkRadius * e;
        const width = sparkSize * (1 - e);
        const alpha = 1 - e;

        if (alpha <= 0) continue;

        const x1 = centerX;
        const y1 = centerY;
        const x2 = centerX + Math.cos(spark.angle) * distance;
        const y2 = centerY + Math.sin(spark.angle) * distance;

        ctx.strokeStyle = spark.color;
        ctx.lineWidth = Math.max(1, width);
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      // Continua animação se não terminou
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        isAnimating = false;
      }
    };

    requestAnimationFrame(animate);
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // Initialize
  init();

  return { drawSparkline, init, resize, clamp, isAnimating: () => isAnimating };
})();

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  const { avatar, statusDot, statusColor } = createAvatar(
    'https://i.pinimg.com/736x/47/55/7b/47557b6b22690742b5dad865205dc3de.jpg',
    '@shadcn',
    'CN',
    'unknown'
  );

  document.body.style.position = 'relative';
  document.body.appendChild(avatar);

  // Canvas para animação - POSICIONADO COM Z-INDEX ALTISSIMO
  const sparkCanvas = document.createElement('canvas');
  sparkCanvas.id = 'status-spark-canvas';
  sparkCanvas.style.cssText = `
    position: fixed;
    top: 1rem;
    right: 2rem;
    pointer-events: none;
    z-index: 1004;  /* Máximo z-index - garante que fique acima de tudo incluindo o pontinho */
    width: 40px;
    height: 40px;
  `;
  document.body.appendChild(sparkCanvas);

  // Inicializa sistema
  StatusSparkSystem.init();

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

      // Atualiza cor do status dot
      statusDot.style.backgroundColor = colors[status] || colors.unknown;
      statusDot.title = `Discord: ${status}`;

      // Obtém a cor atual calculada do status dot
      const currentColor = window.getComputedStyle(statusDot).backgroundColor;

      // Trigger sparkline animation - fica acima do pontinho do status
      // O z-index 1004 do canvas garante que fique acima do z-index 1003 do dot
      StatusSparkSystem.drawSparkline(status, currentColor);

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