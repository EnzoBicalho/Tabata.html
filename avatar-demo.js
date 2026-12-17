// Avatar Demo - JavaScript puro com Discord Presence em tempo real
// Animação de sparkline ao mudar de status (estilo React ClickSpark)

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

  return { avatar, statusDot, statusColor };
}

// Easing functions (do React ClickSpark)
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

// Main ClickSpark component adapted for avatar status changes
const ClickSpark = (function() {
  let canvas = null;
  let ctx = null;
  let dpr = 1;
  let bursts = [];
  let raf = null;
  let lastSparkTime = 0;

  const init = () => {
    const sparkCanvas = document.getElementById('status-spark-canvas');
    if (!sparkCanvas) return;

    canvas = sparkCanvas;
    ctx = canvas.getContext('2d');
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    resize();
    return { canvas, ctx };
  };

  const resize = () => {
    if (!canvas) return;
    const rect = canvas.parentElement?.getBoundingClientRect() || { width: 40, height: 40 };
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // Sparkliner principal - adaptado para avatar
  const sparkline = (startX, startY, color, status) => {
    if (!ctx) return;

    // Configurações baseadas no status
    const sparkCount = 8; // Igual ao cursor
    const sparkRadius = 30;
    const sparkSize = 14;
    const duration = 500;
    const sparkWidth = 2;
    const extraScale = 1;

    // Cria bursts
    const now = performance.now();
    const burst = {
      x: startX,
      y: startY,
      start: now,
      sparks: [],
      settings: {
        colors: [color],
        size: sparkSize,
        radius: sparkRadius * extraScale,
        count: sparkCount,
        width: sparkWidth,
        duration,
        ease: EASINGS['ease-out'],
        shape: 'line',
        randomness: 0.2,
        gravity: 0,
        spread: 360,
        direction: 0,
        glow: 0,
        ring: false,
        disabled: false,
        className: '',
        style: undefined,
        children: undefined
      },
      canvas: canvas,
      ctx: ctx,
      ratio: dpr,
      left: 0,
      top: 0
    };

    // Cria sparks
    const ANGLE_SPREAD = (Math.PI * 2) / sparkCount;
    for (let i = 0; i < sparkCount; i++) {
      const angle = (2 * Math.PI * i) / sparkCount;
      burst.sparks.push({
        angle: angle,
        reach: 1 + (Math.random() - 0.5) * 0.7 * 0.2,
        scale: 1 + (Math.random() - 0.5) * 0.8 * 0.2,
        life: 1 + (Math.random() - 0.5) * 0.5 * 0.2,
        spin: Math.random() - 0.5,
        color: color,
        clear: ''
      });
    }

    bursts.push(burst);

    // Limita bursts máximo
    if (bursts.length > 32) bursts.shift();

    // Animação
    const animate = (timestamp) => {
      if (!ctx || !canvas) return;

      const elapsed = timestamp - burst.start;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const REDUCED_MS = 320;

      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      bursts = bursts.filter(b => {
        const bElapsed = timestamp - b.start;
        if (bElapsed >= duration) {
          b.canvas.remove();
          return false;
        }

        const p = bElapsed / duration;
        const eased = reduced ? 0.55 : b.settings.ease(clamp(p, 0, 1));
        const seconds = reduced ? 0 : elapsed / 1000;
        const distance = b.settings.radius * sparkCount * eased; // reach
        const width = b.settings.width * 1; // scale

        // Desenha cada spark
        for (const spark of burst.sparks) {
          const life = reduced ? REDUCED_MS : b.settings.duration * spark.life;
          const sparkLife = elapsed / life;
          if (sparkLife >= 1) continue;

          const e = reduced ? 0.55 : b.settings.ease(clamp(sparkLife, 0, 1));
          const fade = reduced ? 1 - sparkLife : 1 - ((sparkLife < 0.55 ? 4 * sparkLife * sparkLife * sparkLife : 1 - Math.pow(-2 * sparkLife + 2, 3) / 2));

          if (fade <= 0) continue;

          ctx.strokeStyle = spark.color;
          ctx.lineWidth = width;
          ctx.globalAlpha = fade;
          ctx.lineCap = 'round';

          // Desenha linha
          const x1 = spark.x;
          const y1 = spark.y;
          const length = b.settings.size * e;
          const x2 = x1 + Math.cos(spark.angle) * distance;
          const y2 = y1 + Math.sin(spark.angle) * distance;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        ctx.globalAlpha = 1;
        return true;
      });

      if (bursts.length > 0) {
        raf = requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(raf);
        raf = null;
        bursts = [];
      }
    };

    if (!raf) raf = requestAnimationFrame(animate);
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // Initialize
  init();

  return { sparkline, init, resize, clamp };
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

  // Canvas para animação de sparkline do status
  const sparkCanvas = document.createElement('canvas');
  sparkCanvas.id = 'status-spark-canvas';
  sparkCanvas.style.cssText = `
    position: fixed;
    top: 1rem;
    right: 2rem;
    pointer-events: none;
    z-index: 1001;
    width: 40px;
    height: 40px;
  `;
  document.body.appendChild(sparkCanvas);

  // Inicializa o sistema de sparkline
  ClickSpark.init();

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

      // Obtém a cor atual calculada
      const currentColor = window.getComputedStyle(statusDot).backgroundColor;

      // Trigger sparkline animation - sai do centro da bolinha
      const dotRect = statusDot.getBoundingClientRect();
      const avatarRect = avatar.getBoundingClientRect();
      const centerX = avatarRect.left + avatarRect.width / 2;
      const centerY = avatarRect.top + avatarRect.height / 2;

      ClickSpark.sparkline(centerX, centerY, currentColor, status);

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