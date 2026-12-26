
const VERTEX_SHADER = `#version 300 es
out vec2 uv;

void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0 - p.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 uv;
out vec4 fragColor;

uniform vec3 bgA;
uniform vec3 bgB;
uniform float progress;
uniform float velocity;
uniform float pointerY;

float bell(float x) {
  return exp(-x * x);
}

void main() {
  float amount = smoothstep(0.0, 0.18, min(progress, 1.0 - progress));
  float speed = clamp(velocity, -3.0, 3.0);

  float y = uv.y - pointerY;
  float bow = bell(y * 3.45);

  float curl = cos(uv.y * 6.28 - 0.45) * 0.017;

  float edge = 1.125 - 1.25 * progress
    + amount * (
      curl
      + 0.035 * speed
      - 0.185 * tanh(speed * 0.62) * bow
    );

  float d = uv.x - edge;

  float w = 1.0
    + 0.08 * sin(uv.y * 5.4 - progress * 4.0)
    - 0.16 * bow;

  float x = d / w;

  float lens = bell(x * (14.0 + 2.0 * bow));
  float band = bell(x * 6.2);

  vec2 p = uv;

  p.x += (
    x * 1.22 * lens
    - 0.004 * sin(x * 48.0) * band
    + 0.012 * speed * band
  ) * amount;

  p.y += (
    y * 0.023 * lens
    + 0.013 * sin(uv.y * 7.5 + x * 21.0) * band
  ) * amount;

  float mixEdge = smoothstep(-0.014, 0.014, d);

  vec3 color = vec3(0.0);

  float ridge = x
    + 0.023 * cos(uv.y * 6.28)
    + 0.008
    + 0.008 * sin(uv.y * 14.0);

  float glint = smoothstep(-1.25, 1.25, speed);

  float gleam = 0.19 * bell(ridge * 63.0)
    + 0.095 * bell(ridge * 34.0);

  gleam += mix(0.23, 0.035, glint)
    * bell((ridge + 0.083) * 90.0);

  gleam += mix(0.052, 0.223, glint)
    * bell((ridge - 0.134) * 92.0);

  gleam += 0.075 * bell((ridge - 0.207) * 52.0)
    + 0.061 * bell((ridge + 0.174) * 44.0);

  color += gleam * (1.0 - color * 0.62)
    + 0.13 * band * (0.53 - color);

  float alpha = clamp(gleam + 0.13 * band, 0.0, 0.85);
    fragColor = vec4(color, alpha);
}`;

const COLORS = [
  "#ff0000",
  "#16a34a",
  "#2563eb",
  "#7c3aed"
];

const PARTICLE_COLORS = [
  "#ff9270", // vermelho
  "#86efac", // verde
  "#93c5fd", // azul
  "#c4b5fd"  // roxo
];

const clamp = (value, min, max) =>
  Math.min(max, Math.max(min, value));

const hexToRgb = hex => {
  const value = hex.replace("#", "");

  return [
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255
  ];
};

const rgbToHex = rgb => {
  return "#" + rgb
    .map(value => Math.round(clamp(value, 0, 1) * 255)
      .toString(16)
      .padStart(2, "0"))
    .join("");
};

const mixRgb = (a, b, t) => {
  return a.map((value, i) =>
    value + (b[i] - value) * t
  );
};

const at = index =>
((index % COLORS.length) + COLORS.length) % COLORS.length;

const getInterpolatedColor = (palette, value) => {
  const base = Math.floor(value);
  const progress = value - base;

  return mixRgb(
    hexToRgb(palette[at(base)]),
    hexToRgb(palette[at(base + 1)]),
    progress
  );
};

const canvas = document.querySelector("[data-liquid-background]");
const root = document.querySelector(".error-page");

if (canvas && root) {
    const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false
    });

  if (!gl) {
    console.warn("Liquid Background: WebGL2 não está disponível.");
  } else {
    const compileShader = (type, source) => {
      const shader = gl.createShader(type);

      gl.shaderSource(shader, source);
      gl.compileShader(shader);

      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }

      return shader;
    };

    const vertex = compileShader(
      gl.VERTEX_SHADER,
      VERTEX_SHADER
    );

    const fragment = compileShader(
      gl.FRAGMENT_SHADER,
      FRAGMENT_SHADER
    );

    if (!vertex || !fragment) {
      throw new Error("Falha ao compilar os shaders.");
    }

    const program = gl.createProgram();

    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      throw new Error("Falha ao criar o programa WebGL.");
    }

    gl.useProgram(program);

    gl.deleteShader(vertex);
    gl.deleteShader(fragment);

    const uniforms = {
      bgA: gl.getUniformLocation(program, "bgA"),
      bgB: gl.getUniformLocation(program, "bgB"),
      progress: gl.getUniformLocation(program, "progress"),
      velocity: gl.getUniformLocation(program, "velocity"),
      pointerY: gl.getUniformLocation(program, "pointerY")
    };

    const colors = COLORS.map(hexToRgb);

    let position = 0;
    let target = 0;
    let velocity = 0;
    let pointerY = 0.5;

    let dragging = null;
    let tween = null;

    let frame = 0;
    let lastTime = 0;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const resize = () => {
      const width = root.clientWidth;
      const height = root.clientHeight;

      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2
      );

      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        refresh();
      }
    };

    const draw = () => {
      const base = Math.floor(position);
      const progress = position - base;

      const a = colors[at(base)];
      const b = colors[at(base + 1)];
      const particleColor = getInterpolatedColor(
        PARTICLE_COLORS,
        position
        );

        const rayColor = getInterpolatedColor(
        COLORS,
        position
        );

        root.style.setProperty(
        "--falling-text-accent",
        rgbToHex(rayColor)
        );

        window.dispatchEvent(
        new CustomEvent("liquid-color-change", {
            detail: {
            color: rgbToHex(rayColor),
            particleColor: rgbToHex(particleColor)
            }
        })
        );

      gl.viewport(0, 0, canvas.width, canvas.height);

      gl.uniform3fv(uniforms.bgA, a);
      gl.uniform3fv(uniforms.bgB, b);

      gl.uniform1f(uniforms.progress, progress);
      gl.uniform1f(uniforms.velocity, velocity);
      gl.uniform1f(uniforms.pointerY, pointerY);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const refresh = () => {
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    const animateTo = destination => {
      const now = performance.now();

      tween = {
        from: position,
        to: destination,
        start: now,
        duration: reducedMotion.matches ? 0 : 850
      };

      refresh();
    };

    const tick = now => {
      frame = 0;

      const dt = clamp(
        lastTime ? (now - lastTime) / 1000 : 1 / 60,
        0.001,
        0.05
      );

      lastTime = now;

      if (dragging && !reducedMotion.matches) {
        const offset = position - target;
        const decay = Math.exp(-20 * dt);
        const travel = (velocity + 20 * offset) * dt;

        position = target + (offset + travel) * decay;
        velocity = (velocity - 20 * travel) * decay;
      } else if (tween) {
        const t = clamp(
          (now - tween.start) / Math.max(1, tween.duration),
          0,
          1
        );

        const ease = t * t * (3 - 2 * t);

        position = tween.from
          + (tween.to - tween.from) * ease;

        if (t >= 1) {
          position = tween.to;
          target = tween.to;
          tween = null;
          velocity = 0;
        }
      }

      draw();

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const moving = tween || (
        dragging &&
        !reducedMotion.matches &&
        (
          Math.abs(position - target) > 0.0001 ||
          Math.abs(velocity) > 0.001
        )
      );

      if (moving) refresh();
    };

        function isExcludedTarget(target) {
        return Boolean(
            target?.closest?.(
            '.falling-text__piece, [data-glass-button], button, a'
            )
        );
        }

    const onDown = event => {
      if (
        !event.isPrimary ||
        event.button !== 0 ||
        dragging ||
        isExcludedTarget(event.target) ||
        !root.contains(event.target)
      ) return;

      const bounds = root.getBoundingClientRect();

      if (!bounds.width) return;

      dragging = {
        id: event.pointerId,
        startX: event.clientX,
        origin: position,
        lastTarget: position,
        lastTime: event.timeStamp,
        speed: 0,
        width: bounds.width
      };

      tween = null;
      velocity = 0;

      pointerY = clamp(
        (event.clientY - bounds.top) / bounds.height,
        0,
        1
      );

      refresh();
    };

    const onMove = event => {
      if (!dragging || dragging.id !== event.pointerId) return;

      const delta = (
        (dragging.startX - event.clientX) / dragging.width
      );

      const next = dragging.origin + delta;

      const dt = Math.max(
        8,
        event.timeStamp - dragging.lastTime
      );

      const speed = ((next - dragging.lastTarget) * 1000) / dt;

      dragging.speed = dragging.speed * 0.4 + speed * 0.6;
      dragging.lastTarget = next;
      dragging.lastTime = event.timeStamp;

      target = next;

      const bounds = root.getBoundingClientRect();

      pointerY = clamp(
        (event.clientY - bounds.top) / bounds.height,
        0,
        1
      );

      if (reducedMotion.matches) {
        position = target;
      }

      refresh();
    };

    const onUp = event => {
      if (!dragging || dragging.id !== event.pointerId) return;

      const delta = target - dragging.origin;
      const speed = dragging.speed;

      const flick =
        event.timeStamp - dragging.lastTime < 100 &&
        Math.abs(speed) > 0.55 &&
        Math.abs(delta) > 0.025;

      const advance = Math.abs(delta) > 0.15 || flick;

      let destination = advance
        ? (delta > 0
            ? Math.floor(dragging.origin) + 1
            : Math.ceil(dragging.origin) - 1)
        : Math.round(dragging.origin);

      dragging = null;

      if (reducedMotion.matches) {
        position = target = at(Math.round(destination));
        tween = null;
        velocity = 0;
        draw();
        return;
      }

      animateTo(destination);
    };

    const onCancel = event => {
      if (!dragging || dragging.id !== event.pointerId) return;

      dragging = null;
      animateTo(Math.round(position));
    };

    const onKeyDown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        animateTo(Math.round(position) + 1);
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        animateTo(Math.round(position) - 1);
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(root);

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKeyDown);

    resize();
    draw();

    window.addEventListener("pagehide", () => {
      observer.disconnect();

      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKeyDown);

      cancelAnimationFrame(frame);
      gl.deleteProgram(program);
    }, { once: true });
  }
}
