// ClickSpark - Faíscas de clique estilo cursor
// Compatível com avatares e outros elementos que precisam de efeito spark

export default class ClickSpark {
  constructor(options = {}) {
    // Configurações padrões (baseadas no efeito do cursor)
    this.color = options.sparkColor || '#dbe9ee';
    this.shape = options.shape || 'line'; // 'line' ou 'dot'
    this.sparkCount = options.sparkCount !== undefined ? options.sparkCount : 8;
    this.sparkSize = options.sparkSize !== undefined ? options.sparkSize : 10;
    this.sparkRadius = options.sparkRadius !== undefined ? options.sparkRadius : 15;
    this.duration = options.duration !== undefined ? options.duration : 400;
    
    // Estado interno
    this.canvas = null;
    this.ctx = null;
    this.dpr = 1;
    this.active = false;
    this.sparks = [];
    
    // Inicializar canvas se fornecido
    if (options.canvas) {
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.resize();
    }
  }
  
  resize() {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.parentElement?.getBoundingClientRect() || { width: 40, height: 40 };
    this.canvas.width = Math.floor(rect.width * this.dpr);
    this.canvas.height = Math.floor(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }
  
  // Trigger sparks at given position
  trigger(x, y, color) {
    if (this.active) return;
    this.active = true;
    this.color = color || this.color;
    
    // Posicionar no ponto informado
    const canvas = this.canvas;
    if (!canvas) return;
    
    const ctx = this.ctx;
    const dpr = this.dpr;
    
    // Limpar sparks anteriores
    this.sparks = [];
    
    const SPARK_COUNT = this.sparkCount;
    const ANGLE_SPREAD = (Math.PI * 2) / SPARK_COUNT;
    
    for (let i = 0; i < SPARK_COUNT; i++) {
      const angle = (2 * Math.PI * i) / SPARK_COUNT;
      this.sparks.push({
        x: x / dpr, // centro em coords canvas
        y: y / dpr,
        angle,
        startTime: performance.now(),
        color: this.color,
        shape: this.shape
      });
    }
    
    this.animate();
  }
  
  animate() {
    const canvas = this.canvas;
    if (!canvas) return;
    
    const ctx = this.ctx;
    const startTime = performance.now();
    const DURATION = this.duration;
    const SPARK_RADIUS = this.sparkRadius;
    const SPARK_SIZE = this.sparkSize;
    
    const easeFunc = (t) => t * (2 - t); // ease-in-out similar ao cursor
    
    const animate = (timestamp) => {
      const elapsed = timestamp - startTime;
      
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      
      this.sparks = this.sparks.filter(spark => {
        const progress = elapsed / DURATION;
        const eased = easeFunc(progress);
        const distance = eased * SPARK_RADIUS;
        const lineLength = SPARK_SIZE * (1 - eased);
        
        const x1 = spark.x;
        const y1 = spark.y;
        
        if (spark.shape === 'line') {
          const x2 = spark.x + Math.cos(spark.angle) * distance;
          const y2 = spark.y + Math.sin(spark.angle) * distance;
          
          ctx.strokeStyle = spark.color;
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        } else if (spark.shape === 'dot') {
          const radius = eased * SPARK_RADIUS;
          ctx.fillStyle = spark.color;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.arc(x1, y1, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        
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
  
  // Convenience method para trigger com canvas
  static create(options) {
    return new ClickSpark(options);
  }
}