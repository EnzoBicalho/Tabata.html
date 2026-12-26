
const vertexShader = `#version 300 es
precision highp float;

out vec2 vUv;

void main() {
  vec2 p = vec2(
    gl_VertexID == 1 ? 3.0 : -1.0,
    gl_VertexID == 2 ? 3.0 : -1.0
  );

  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const fragmentShader = `
#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uScene;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uHover;
uniform float uTime;

void main() {
  vec2 uv = vUv;

  float aspect = uResolution.x / uResolution.y;

  // Coordenadas proporcionais à cápsula.
  vec2 p = (uv - 0.5) * 2.0;
  vec2 q = vec2(p.x * aspect, p.y);

  // Geometria de uma lente com formato pill.
  vec2 halfSize = vec2(aspect - 0.12, 0.82);
  float radius = 0.78;

  vec2 d = abs(q) - halfSize + radius;
  float distance = length(max(d, 0.0))
    + min(max(d.x, d.y), 0.0) - radius;

  // Normal da superfície.
  vec2 normal = normalize(vec2(
    dFdx(distance),
    dFdy(distance)
  ) + vec2(0.00001));

  // Intensidade óptica.
  float edge = exp(-abs(distance) * 24.0);
  float inner = smoothstep(0.12, -0.75, distance);

  // Curvatura da lente.
  float curvature = inner * 0.006;
  float edgeRefraction = edge * 0.004;

  vec2 distortion = normal * (
    curvature + edgeRefraction
  );

  // Pequena ampliação central.
  vec2 radial = (uv - 0.5) * inner * 0.002;

  vec2 refractedUV = uv - distortion - radial;

  // Aberração cromática.
  float chroma = edge * 0.0012;

  float r = texture(
    uScene,
    refractedUV + normal * chroma
  ).r;

  float g = texture(
    uScene,
    refractedUV
  ).g;

  float b = texture(
    uScene,
    refractedUV - normal * chroma
  ).b;

  vec3 scene = vec3(r, g, b);

  // Luz principal.
  vec2 lightPosition = vec2(
    mix(0.22, uPointer.x, uHover),
    mix(0.08, uPointer.y, uHover)
  );

  vec2 lightDirection = normalize(
    lightPosition - uv + vec2(0.00001)
  );

  float specular = pow(
    max(dot(normal, lightDirection), 0.0),
    22.0
  );

  // Reflexo superior alongado.
  float topLight = exp(
    -pow((uv.y - 0.045) * 22.0, 2.0)
  );

  // Reflexo diagonal.
  float diagonal = exp(
    -pow((uv.x * 0.75 + uv.y * 0.42 - 0.30) * 12.0, 2.0)
  );

  // Fresnel nas bordas.
  float fresnel = pow(edge, 1.5);

  // Reflexo dinâmico discreto.
  float cursorLight = exp(
    -length((uv - uPointer) * vec2(aspect, 1.0)) * 7.0
  ) * uHover;

  vec3 highlights = vec3(1.0) * (
    specular * 0.13 +
    topLight * 0.14 +
    diagonal * 0.035 +
    fresnel * 0.12 +
    cursorLight * 0.045
  );

  // Tonalidade fria quase imperceptível.
  vec3 tint = vec3(0.72, 0.82, 1.0)
    * fresnel * 0.025;

  // Vidro transparente, sem mancha central.
  vec3 color = scene * 1.08
    + highlights
    + tint
    + vec3(0.018, 0.022, 0.032);

  // Transparência real.
  float alpha = 0.48 + fresnel * 0.12;

  fragColor = vec4(color * alpha, alpha);
}

`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(
      "GlassButton shader:",
      gl.getShaderInfoLog(shader)
    );

    gl.deleteShader(shader);
    return null;
  }

  return shader;
}

function createProgram(gl) {
  const vertex = compileShader(
    gl,
    gl.VERTEX_SHADER,
    vertexShader
  );

  const fragment = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShader
  );

  if (!vertex || !fragment) return null;

  const program = gl.createProgram();

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);

  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(
      "GlassButton program:",
      gl.getProgramInfoLog(program)
    );

    gl.deleteProgram(program);
    return null;
  }

  return program;
}

function initGlassButton(button, sourceCanvas) {
  const canvas = button.querySelector(".home-button__glass");

  if (!canvas || !sourceCanvas) return;

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    depth: false,
    stencil: false
  });

  if (!gl) {
    console.error("GlassButton: WebGL2 não disponível.");
    return;
  }

  const program = createProgram(gl);
  if (!program) return;

  const uniforms = {
    scene: gl.getUniformLocation(program, "uScene"),
    resolution: gl.getUniformLocation(program, "uResolution"),
    pointer: gl.getUniformLocation(program, "uPointer"),
    hover: gl.getUniformLocation(program, "uHover"),
    time: gl.getUniformLocation(program, "uTime")
  };

  const texture = gl.createTexture();

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);

  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR
  );

  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MAG_FILTER,
    gl.LINEAR
  );

  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_WRAP_S,
    gl.CLAMP_TO_EDGE
  );

  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_WRAP_T,
    gl.CLAMP_TO_EDGE
  );

  const snapshot = document.createElement("canvas");
  const snapshotContext = snapshot.getContext("2d", {
    alpha: false,
    desynchronized: true
  });

  const pointer = {
    x: 0.5,
    y: 0.5,
    targetX: 0.5,
    targetY: 0.5,
    hover: 0,
    targetHover: 0
  };

  let width = 0;
  let height = 0;
  let raf = 0;
  let lastFrame = 0;
  let running = true;
  let visible = true;
  let textureReady = false;

  const resize = () => {
    const rect = button.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = Math.max(1, Math.round(rect.width * dpr));
    height = Math.max(1, Math.round(rect.height * dpr));

    canvas.width = width;
    canvas.height = height;

    snapshot.width = width;
    snapshot.height = height;

    gl.viewport(0, 0, width, height);

    textureReady = false;
  };

  const updatePointer = (event) => {
    const rect = button.getBoundingClientRect();

    pointer.targetX = (event.clientX - rect.left) / rect.width;
    pointer.targetY = 1 - (event.clientY - rect.top) / rect.height;
    pointer.targetHover = 1;
  };

  const leave = () => {
    pointer.targetHover = 0;
  };

  const captureScene = () => {
    const sourceRect = sourceCanvas.getBoundingClientRect();

    const scaleX = sourceCanvas.width / sourceRect.width;
    const scaleY = sourceCanvas.height / sourceRect.height;

    const sx = (rect.left - sourceRect.left) * scaleX;
    const sy = (rect.top - sourceRect.top) * scaleY;
    const sw = rect.width * scaleX;
    const sh = rect.height * scaleY;
    
    snapshotContext.fillStyle = "#000";
    snapshotContext.fillRect(0, 0, width, height);

    try {
      snapshotContext.drawImage(
        sourceCanvas,
        sx, sy, sw, sh,
        0, 0, width, height
      );

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);

      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        snapshot
      );

      textureReady = true;
    } catch (error) {
      console.warn("GlassButton: não foi possível capturar o fundo.", error);
    }
  };

  const render = (now) => {
    raf = 0;

    if (!running || !visible || document.hidden) return;

    const dt = Math.min(
      0.05,
      Math.max(0, (now - lastFrame) / 1000)
    );

    lastFrame = now;

    const follow = 1 - Math.exp(-dt * 12);

    pointer.x += (pointer.targetX - pointer.x) * follow;
    pointer.y += (pointer.targetY - pointer.y) * follow;

    pointer.hover +=
      (pointer.targetHover - pointer.hover) *
      (1 - Math.exp(-dt * 9));

    captureScene();

    if (textureReady) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);

      gl.uniform1i(uniforms.scene, 0);
      gl.uniform2f(uniforms.resolution, width, height);

      gl.uniform2f(
        uniforms.pointer,
        pointer.x,
        pointer.y
      );

      gl.uniform1f(uniforms.hover, pointer.hover);
      gl.uniform1f(uniforms.time, now / 1000);

      gl.enable(gl.BLEND);
      gl.blendFunc(
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA
      );

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    raf = requestAnimationFrame(render);
  };

  const wake = () => {
    if (!raf && running && visible && !document.hidden) {
      lastFrame = performance.now();
      raf = requestAnimationFrame(render);
    }
  };

  const observer = new ResizeObserver(() => {
    resize();
    wake();
  });

  observer.observe(button);

  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some(entry => entry.isIntersecting);

    if (visible) wake();
    else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });

  intersection.observe(button);

  button.addEventListener("pointermove", updatePointer);
  button.addEventListener("pointerenter", updatePointer);
  button.addEventListener("pointerleave", leave);

  window.addEventListener("resize", resize);
  window.addEventListener("scroll", wake, { passive: true });

  document.addEventListener("visibilitychange", wake);

  resize();
  wake();

  return () => {
    running = false;

    cancelAnimationFrame(raf);

    observer.disconnect();
    intersection.disconnect();

    button.removeEventListener("pointermove", updatePointer);
    button.removeEventListener("pointerenter", updatePointer);
    button.removeEventListener("pointerleave", leave);

    window.removeEventListener("resize", resize);
    window.removeEventListener("scroll", wake);
    document.removeEventListener("visibilitychange", wake);

    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };
}


// Inicialização
const sourceCanvas = document.querySelector("[data-particle-rays]");

if (sourceCanvas) {
  document.querySelectorAll("[data-glass-button]").forEach(button => {
    initGlassButton(button, sourceCanvas);
  });
} else {
  console.warn(
    "GlassButton: canvas [data-particle-rays] não encontrado."
  );
}
