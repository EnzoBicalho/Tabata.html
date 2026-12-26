
import Matter from 'https://cdn.jsdelivr.net/npm/matter-js@0.20.0/+esm';

const STEP = 1000 / 120;
const WALL = 400;
const SPRING = 'linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)';
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const springEase = () => CSS.supports?.('transition-timing-function', 'linear(0, 1)') ? SPRING : 'cubic-bezier(0.34, 1.4, 0.64, 1)';

const container = document.querySelector('[data-falling-text]');
const block = container?.querySelector('.falling-text__text');
const homeButton = document.querySelector('[data-glass-button]');
if (container && block) {
  const phrase = 'Parece que voce chegou em um lugar que nao existe...';
  const words = phrase.split(/\s+/);
  container.dataset.trigger = 'hover';
  container.dataset.draggable = '';

  words.forEach((word, index) => {
    if (index) block.append(document.createTextNode(' '));
    const span = document.createElement('span');
    span.className = 'falling-text__piece';
    span.dataset.piece = '';
    if (word.startsWith('existe')) span.dataset.highlight = '';
    span.textContent = word;
    block.append(span);
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let phase = 'idle', engine = null, pieces = [], walls = [], drag = null;
  let buttonBody = null;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let accumulator = 0;
  let quietSince = null;
  let inside = false;
  let visible = true;
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, time: 0 };

  const local = event => {
    const box = container.getBoundingClientRect();
    return { x: event.clientX - box.left - container.clientLeft, y: event.clientY - box.top - container.clientTop };
  };

  const createButtonBody = () => {
    if (!homeButton) return null;

    const rect = homeButton.getBoundingClientRect();
    const box = container.getBoundingClientRect();

    const width = rect.width;
    const height = rect.height;
    const radius = height / 2;

    // Corpo central da cápsula.
    const center = Matter.Bodies.rectangle(
      0,
      0,
      Math.max(1, width - height),
      height,
      { chamfer: { radius: 0 } }
    );

    // Extremidades arredondadas.
    const leftCap = Matter.Bodies.circle(
      -(width - height) / 2,
      0,
      radius
    );

    const rightCap = Matter.Bodies.circle(
      (width - height) / 2,
      0,
      radius
    );

    const body = Matter.Body.create({
      parts: [center, leftCap, rightCap],
      isStatic: true,
      friction: 0.9,
      restitution: 0.08,
      slop: 0.01
    });

    Matter.Body.setPosition(body, {
      x: rect.left - box.left - container.clientLeft + width / 2,
      y: rect.top - box.top - container.clientTop + height / 2
    });

    return body;
  };

  const placeWalls = () => {
    if (!engine) return;
    const width = container.clientWidth, height = container.clientHeight;
    const [floor, left, right, ceiling] = walls;
    Matter.Body.setPosition(floor, { x: width / 2, y: height + WALL / 2 });
    Matter.Body.setPosition(left, { x: -WALL / 2, y: height / 2 });
    Matter.Body.setPosition(right, { x: width + WALL / 2, y: height / 2 });
    Matter.Body.setPosition(ceiling, { x: width / 2, y: -WALL / 2 });
    if (buttonBody && homeButton) {
      const rect = homeButton.getBoundingClientRect();
      const box = container.getBoundingClientRect();

      Matter.Body.setPosition(buttonBody, {
        x: rect.left - box.left - container.clientLeft + rect.width / 2,
        y: rect.top - box.top - container.clientTop + rect.height / 2
      });

      Matter.Sleeping.set(buttonBody, false);
    }
    pieces.forEach(piece => Matter.Sleeping.set(piece.body, false));
  };

  const draw = alpha => {
    for (const piece of pieces) {
      const { body } = piece;
      const x = piece.px + (body.position.x - piece.px) * alpha;
      const y = piece.py + (body.position.y - piece.py) * alpha;
      const angle = piece.pa + (body.angle - piece.pa) * alpha;
      if (Math.abs(x - piece.dx) < .01 && Math.abs(y - piece.dy) < .01 && Math.abs(angle - piece.da) < .0001) continue;
      piece.dx = x; piece.dy = y; piece.da = angle;
      piece.element.style.transform = `translate3d(${(x - piece.w / 2).toFixed(2)}px, ${(y - piece.h / 2).toFixed(2)}px, 0) rotate(${angle.toFixed(4)}rad)`;
    }
  };

  const reset = () => {
    cancelAnimationFrame(raf); raf = 0;
    if (engine) { Matter.Composite.clear(engine.world, false); Matter.Engine.clear(engine); }
    engine = null;
    for (const piece of pieces) {
      piece.element.getAnimations().forEach(animation => animation.cancel());
      Object.assign(piece.element.style, { position:'', left:'', top:'', width:'', height:'', margin:'', transform:'' });
    }
    pieces = [];
    walls = [];
    buttonBody = null;
    drag = null;
    block.style.minHeight = '';
    phase = 'idle'; delete container.dataset.phase; delete container.dataset.dragging;
  };

  const restore = () => {
    if (phase !== 'falling') return;
    phase = 'restoring'; container.dataset.phase = 'restoring';
    if (drag && engine) { Matter.Composite.remove(engine.world, drag.constraint); drag = null; }
    cancelAnimationFrame(raf); raf = 0;
    const order = [...pieces].sort((a,b) => a.body.position.y - b.body.position.y);
    const animations = order.map((piece, index) => {
      const angle = Math.atan2(Math.sin(piece.body.angle), Math.cos(piece.body.angle));
      const from = `translate3d(${piece.body.position.x-piece.w/2}px, ${piece.body.position.y-piece.h/2}px, 0) rotate(${angle}rad)`;
      const to = `translate3d(${piece.x0}px, ${piece.y0}px, 0) rotate(0rad)`;
      piece.element.style.transform = to;
      return piece.element.animate([{transform:from},{transform:to}], {duration:760, delay:Math.min(index*14,360), easing:springEase(), fill:'backwards'});
    });
    Promise.all(animations.map(a => a.finished.catch(()=>null))).then(() => { if (phase === 'restoring') reset(); });
  };

  const frame = now => {
    raf = 0;
    if (!engine || !visible) return;
    const dt = Math.min(.05, last ? (now-last)/1000 : 1/60); last = now; clock += dt;
    engine.gravity.y = 1.4;
    accumulator += dt*1000;
    while (accumulator >= STEP) {
      for (const p of pieces) { p.px=p.body.position.x; p.py=p.body.position.y; p.pa=p.body.angle; }
      Matter.Engine.update(engine, STEP); accumulator -= STEP;
    }
    draw(accumulator/STEP);
    raf = requestAnimationFrame(frame);
  };

  const wake = () => { if (!raf && engine && visible) { last=0; raf=requestAnimationFrame(frame); } };

  const fall = () => {
    if (phase !== 'idle' || reduced) return;
    const elements = [...block.querySelectorAll('[data-piece]')];
    if (!elements.length) return;
    const box = container.getBoundingClientRect(), originX=box.left+container.clientLeft, originY=box.top+container.clientTop;
    const rects = elements.map(element => { const r=element.getBoundingClientRect(); return {x:r.left-originX,y:r.top-originY,w:r.width,h:r.height}; });
    block.style.minHeight = `${block.offsetHeight}px`;
    engine = Matter.Engine.create({enableSleeping:true,positionIterations:10,velocityIterations:8});
    engine.gravity.y=1.4;
    walls=[
      Matter.Bodies.rectangle(0,0,10000,WALL,{isStatic:true,friction:.8}),
      Matter.Bodies.rectangle(0,0,WALL,10000,{isStatic:true,friction:.3}),
      Matter.Bodies.rectangle(0,0,WALL,10000,{isStatic:true,friction:.3}),
      Matter.Bodies.rectangle(0,0,10000,WALL,{isStatic:true,friction:.3})
    ];
    pieces=elements.map((element,index)=>{
      const r=rects[index], body=Matter.Bodies.rectangle(r.x+r.w/2,r.y+r.h/2,Math.max(2,r.w-1),Math.max(2,r.h-1),{restitution:.2,friction:.4,frictionStatic:.8,frictionAir:.012,density:.0015,slop:.02});
      Matter.Body.setStatic(body,true);
      Object.assign(element.style,{position:'absolute',left:'0',top:'0',width:`${r.w}px`,height:`${r.h}px`,margin:'0',transform:`translate3d(${r.x}px,${r.y}px,0)`});
      return {element,body,w:r.w,h:r.h,x0:r.x,y0:r.y,px:body.position.x,py:body.position.y,pa:0,dx:body.position.x,dy:body.position.y,da:0, released:false};
    });
    buttonBody = createButtonBody();

    Matter.Composite.add(engine.world, [
      ...walls,
      ...pieces.map(piece => piece.body),
      ...(buttonBody ? [buttonBody] : [])
    ]);
    placeWalls(); phase='falling'; container.dataset.phase='falling'; clock=0; accumulator=0; quietSince=null; wake();
  };

  const releasePiece = piece => {
    if (!piece || piece.released || phase !== 'falling') return;

    piece.released = true;

    Matter.Body.setStatic(piece.body, false);
    Matter.Sleeping.set(piece.body, false);

    Matter.Body.setVelocity(piece.body, {
      x: (Math.random() - .5) * 3,
      y: -Math.random() * 1.25
    });

    Matter.Body.setAngularVelocity(
      piece.body,
      (Math.random() - .5) * .06
    );

    wake();
  };

  const onDown=event=>{
    if (event.target?.closest?.('[data-glass-button]')) return;
    if (!engine || phase!=='falling' || (event.pointerType==='mouse' && event.button!==0)) return;
    const point=local(event), bodies=pieces.filter(p=>p.released).map(p=>p.body), hit=Matter.Query.point(bodies,point)[0];
    if (!hit) return;
    event.preventDefault(); container.setPointerCapture?.(event.pointerId); Matter.Sleeping.set(hit,false);
    const constraint=Matter.Constraint.create({pointA:point,bodyB:hit,pointB:{x:point.x-hit.position.x,y:point.y-hit.position.y},stiffness:.2,damping:.08,length:0});
    Matter.Composite.add(engine.world,constraint); drag={constraint,id:event.pointerId}; container.dataset.dragging='';
    wake();
  };
  const onMove = event => {
    if (event.target?.closest?.('[data-glass-button]')) return;

    // Permite detectar as palavras antes da simulação começar.
    if (phase !== 'idle' && phase !== 'falling') return;

    const point = local(event);

    const now = performance.now();
    const dt = Math.max(1, now - pointer.time);

    if (pointer.time && dt < 120) {
      const blend = Math.min(1, dt / 40);

      pointer.vx += (
        (point.x - pointer.x) / dt - pointer.vx
      ) * blend;

      pointer.vy += (
        (point.y - pointer.y) / dt - pointer.vy
      ) * blend;
    } else {
      pointer.vx = 0;
      pointer.vy = 0;
    }

    pointer.x = point.x;
    pointer.y = point.y;
    pointer.time = now;
    inside = true;

  // Antes da simulação: identifica a palavra original.
  if (phase === 'idle') {
    const elements = [...block.querySelectorAll('[data-piece]')];

    const hovered = elements.find(element => {
      const rect = element.getBoundingClientRect();

      return (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      );
    });

    if (!hovered) return;

    fall();

    const piece = pieces.find(item => item.element === hovered);
    releasePiece(piece);

    return;
  }

  if (phase !== 'falling') return;

  if (drag && event.pointerId === drag.id) {
    drag.constraint.pointA = point;
    return;
  }

  // Identifica exatamente a palavra sob o cursor.
  const hit = Matter.Query.point(
    pieces.map(piece => piece.body),
    point
  )[0];

  if (!hit) return;

  const piece = pieces.find(item => item.body === hit);

  if (!piece) return;

  if (!piece.released) {
    releasePiece(piece);
    return;
  }

  // Mantém a interação física da palavra já caída.
  const speed = Math.hypot(pointer.vx, pointer.vy);

  if (speed < .35) return;

  const kick = Math.min(20, speed * .5 * 16);

  Matter.Sleeping.set(hit, false);

  Matter.Body.setVelocity(hit, {
    x: hit.velocity.x + pointer.vx / speed * kick,
    y: hit.velocity.y + pointer.vy / speed * kick - kick * .7
  });

  wake();
};
  const onUp=event=>{if(!drag||event.pointerId!==drag.id)return;if(engine)Matter.Composite.remove(engine.world,drag.constraint);drag=null;delete container.dataset.dragging;};
  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  const resizeObserver=new ResizeObserver(()=>{if(phase==='falling'){placeWalls();wake();}});
  resizeObserver.observe(container);
  const visibilityObserver=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)wake();});
  visibilityObserver.observe(container);
  window.addEventListener('pagehide',()=>{resizeObserver.disconnect();visibilityObserver.disconnect();reset();},{once:true });
}
