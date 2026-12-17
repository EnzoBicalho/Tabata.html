// Avatar Demo - JavaScript puro com Discord Presence em tempo real
// Com animação de sparkline ao mudar de status (estilo cursor click)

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

// Animação de sparkline ao mudar de status (estilo cursor click)
class StatusSpark {
  constructor() {
    this.sparks = [];
    this.active = false;
    this.canvas = null;
    this.ctx = null;
    this.dpr = 1;
    this.easeFunc = (t) => t * (2 - t); // ease-in-out similar ao cursor
  }

  initCanvas() {
    if (this.canvas) return this.canvas;

    this.canvas = document.getElementById('status-spark-canvas');
    if (!this.canvas) return null;

    this.ctx = this.canvas.getContext('2d');
    this.resize();
    return this.canvas;
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.parentElement?.getBoundingClientRect() || { width: 40, height: 40 };
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(rect.width * this.dpr);
    this.canvas.height = Math.floor(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  trigger() {
    if (this.active) return;
    this.active = true;
    this.emitSparks();
    // Reset after animation completes
    setTimeout(() => {
      this.sparks = [];
      this.active = false;
    }, 500);
  }

  emitSparks() {
    const SPARK_COUNT = 8; // Igual ao cursor
    const ANGLE_SPREAD = (Math.PI * 2) / SPARK_COUNT;

    // Posicionar no centro da bolinha de status
    const dot = document.querySelector('.avatar-status-dot');
    if (!dot) return;

    const dotRect = dot.getBoundingClientRect();
    const canvas = this.initCanvas();
    if (!canvas) return;

    const ctx = this.ctx;
    const dpr = this.dpr;

    // Limpar sparks anteriores
    this.sparks = [];

    for (let i = 0; i < SPARK_COUNT; i++) {
      const angle = (2 * Math.PI * i) / SPARK_COUNT;
      this.sparks.push({
        x: dotRect.width / 2 / dpr, // centro do dot em coords do canvas
        y: dotRect.height / 2 / dpr,
        angle,
        startTime: performance.now(),
        color: this.getStatusColor()
      });
    }

    this.animate();
  }

  getStatusColor() {
    // Pega a cor atual do status dot
    const dot = document.querySelector('.avatar-status-dot');
    if (!dot) return '#dbe9ee';
    return window.getComputedStyle(dot).backgroundColor;
  }

  animate() {
    const canvas = this.initCanvas();
    if (!canvas) return;

    const ctx = this.ctx;
    const startTime = performance.now();
    const DURATION = 400; // Igual ao cursor
    const SPARK_RADIUS = 15;
    const SPARK_SIZE = 10;

    const animate = (timestamp) => {
      const elapsed = timestamp - startTime;
      if (elapsed >= DURATION) {
        // Limpar
        ctx.clearRect(0, 0, canvas.width / this.dpr, canvas.height / this.dpr);
        this.active = false;
        this.sparks = [];
        return;
      }

      const progress = elapsed / DURATION;
      const eased = this.easeFunc(progress); // t * (2 - t)
      const distance = eased * SPARK_RADIUS;
      const lineLength = SPARK_SIZE * (1 - eased);

      ctx.clearRect(0, 0, canvas.width / this.dpr, canvas.height / this.dpr);

      this.sparks = this.sparks.filter(spark => {
        const x1 = spark.x;
        const y1 = spark.y;
        const x2 = spark.x + Math.cos(spark.angle) * distance;
        const y2 = spark.y + Math.sin(spark.angle) * distance;

        ctx.strokeStyle = spark.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        return true;
      });

      requestAnimationFrame(animate);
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
    width: 40px;
    height: 40px;
  `;
  document.body.appendChild(sparkCanvas);

  const statusSpark = new StatusSpark();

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