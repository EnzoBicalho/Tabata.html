// Avatar Demo - JavaScript puro com Discord Presence em tempo real
// Com animação de sparkline ao mudar de status

// Simple spark animation class (estilo cursor click)
class StatusSpark {
  constructor() {
    this.sparks = [];
    this.active = false;
    this.canvas = null;
    this.ctx = null;
    this.dpr = 1;
    this.duration = 400; // Igual ao cursor click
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
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.parentElement?.getBoundingClientRect() || { width: 40, height: 40 };
    this.canvas.width = Math.floor(rect.width * this.dpr);
    this.canvas.height = Math.floor(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  trigger(color) {
    if (this.active) return;
    this.active = true;
    this.emitSparks(color);
    setTimeout(() => {
      this.sparks = [];
      this.active = false;
    }, this.duration);
  }

  emitSparks(color) {
    const canvas = this.initCanvas();
    if (!canvas) return;

    const ctx = this.ctx;
    const dpr = this.dpr;
    const SPARK_COUNT = 8; // Igual ao cursor

    // Posicionar no centro da bolinha de status
    const dot = document.querySelector('.avatar-status-dot');
    if (!dot) return;

    const dotRect = dot.getBoundingClientRect();
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

    this.sparks = [];

    for (let i = 0; i < SPARK_COUNT; i++) {
      const angle = (2 * Math.PI * i) / SPARK_COUNT;
      this.sparks.push({
        x: dotRect.width / 2 / dpr,
        y: dotRect.height / 2 / dpr,
        angle,
        startTime: performance.now(),
        color: color || '#dbe9ee' // fallback cor
      });
    }

    this.animate();
  }

  animate() {
    const canvas = this.initCanvas();
    if (!canvas) return;

    const ctx = this.ctx;
    const startTime = performance.now();

    const animate = (timestamp) => {
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / this.duration, 1);
      const eased = progress * (2 - progress); // ease-in-out t*(2-t)

      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      this.sparks = this.sparks.filter(spark => {
        const distance = eased * 15; // sparkRadius
        const lineLength = 10 * (1 - eased); // sparkSize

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

        return progress < 1;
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

  // Avatar creation (simplified - only status dot functionality)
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
  `;

  const statusDot = document.createElement('div');
  statusDot.className = 'avatar-status-dot';
  statusDot.style.cssText = `
    width: 14px;
    height: 14px;
    border-radius: 9999px;
    background: #6b7280;
    position: absolute;
    bottom: -2px;
    right: -2px;
    border: 2px solid #030609;
    box-shadow: 0 1px 2px rgba(0,0,0,0.2);
  `;

  avatar.appendChild(statusDot);
  document.body.style.position = 'relative';
  document.body.appendChild(avatar);

  // Conexão em tempo real com o backend
  const events = new EventSource(
    'https://tabatahtml-production.up.railway.app/events'
  );

  // Recebe atualizações de presença
  events.addEventListener('presence', (event) => {
    try {
      const data = JSON.parse(event.data);
      const status = data.status;

      // Define cor baseada no status
      const statusColor = colors[status] || colors.unknown;
      statusDot.style.backgroundColor = statusColor;

      // Trigger sparkline animation com cor baseada no status
      statusSpark.trigger(statusColor);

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