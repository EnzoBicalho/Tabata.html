// Avatar Demo - JavaScript puro com Discord Presence em tempo real
// Com animação de sparkline ao mudar de status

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

// Animação de sparkline ao mudar de status
class StatusSpark {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.sparks = [];
    this.active = false;
  }

  trigger() {
    if (this.active) return;
    this.active = true;
    this.emitSparks();
    setTimeout(() => { this.active = false; }, 800);
  }

  emitSparks() {
    const SPARK_COUNT = 5;
    const ANGLE_SPREAD = (Math.PI * 2) / SPARK_COUNT;

    for (let i = 0; i < SPARK_COUNT; i++) {
      const angle = i * ANGLE_SPREAD - (Math.PI / 4); // Start pointing outward
      this.sparks.push({
        x: this.x,
        y: this.y,
        angle,
        length: 0,
        endLength: 20,
        color: this.color,
        alpha: 1,
        decay: 0.15
      });
    }

    this.animate();
  }

  animate() {
    const canvas = document.getElementById('status-spark-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(80 * dpr); // Tamanho dobro do avatar area
    canvas.height = Math.floor(80 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const startTime = performance.now();
    const duration = 600;

    const animate = (timestamp) => {
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubico

      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      this.sparks = this.sparks.filter(spark => {
        spark.length += spark.endLength * (0.1 * (1 - progress));
        spark.alpha = 1 - progress;

        const x1 = spark.x;
        const y1 = spark.y;
        const x2 = spark.x + Math.cos(spark.angle) * spark.length;
        const y2 = spark.y + Math.sin(spark.angle) * spark.length;

        ctx.strokeStyle = spark.color;
        ctx.globalAlpha = spark.alpha;
        ctx.lineWidth = 2 * spark.alpha;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        return spark.alpha > 0.05;
      });

      if (this.sparks.length > 0) {
        requestAnimationFrame(animate);
      } else {
        this.active = false;
        ctx.globalAlpha = 1;
      }
    };

    requestAnimationFrame(animate);
  }
}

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
  `;
  document.body.appendChild(sparkCanvas);

  const statusSpark = new StatusSpark(40, 20, statusColor); // centro aproximado do avatar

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

      // Trigger sparkline animation
      statusSpark.trigger();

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