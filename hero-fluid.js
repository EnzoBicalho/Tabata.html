import * as THREE from 'three';
import {
  fluidVertex,
  forceVertex,
  advectionFragment,
  forceFragment,
  divergenceFragment,
  pressureFragment,
  projectFragment
} from './hero-shaders.js';

/**
 * Low-resolution incompressible flow.
 * Uses half-float targets to reduce GPU bandwidth and memory pressure.
 */
export class HeroFluid {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera();

    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.quad = new THREE.Mesh(this.geometry);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);

    this.px = new THREE.Vector2();
    this.size = new THREE.Vector2();
    this.boundary = new THREE.Vector2();
    this.center = new THREE.Vector2();
    this.force = new THREE.Vector2();
    this.previous = new THREE.Vector2();

    const uniforms = {
      boundarySpace: { value: this.boundary },
      px: { value: this.px },
      fboSize: { value: this.size },
      dt: { value: 0.014 },
      dissipation: { value: 0.96 },
      velocity: { value: null },
      pressure: { value: null },
      divergence: { value: null }
    };

    const make = (fragmentShader) => new THREE.ShaderMaterial({
      vertexShader: fluidVertex,
      fragmentShader,
      uniforms: THREE.UniformsUtils.clone(uniforms),
      depthTest: false,
      depthWrite: false
    });

    this.advect = make(advectionFragment);
    this.divergence = make(divergenceFragment);
    this.pressure = make(pressureFragment);
    this.project = make(projectFragment);

    this.forceMaterial = new THREE.ShaderMaterial({
      vertexShader: forceVertex,
      fragmentShader: forceFragment,
      uniforms: {
        center: { value: this.center },
        force: { value: this.force },
        px: { value: this.px },
        radius: { value: 18 }
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending
    });

    // Half-float is substantially lighter than full-float and is supported
    // by the WebGL2 path used by Three.js on current browsers.
    this.targets = Array.from({ length: 5 }, () =>
      new THREE.WebGLRenderTarget(1, 1, {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        generateMipmaps: false,
        depthBuffer: false,
        stencilBuffer: false
      })
    );

    this.resize(width, height);
  }

  resize(width, height) {
    const w = Math.max(32, Math.round(width * 0.1));
    const h = Math.max(32, Math.round(height * 0.1));

    this.size.set(w, h);
    this.px.set(1 / 110, (w / h) / 110);
    this.boundary.copy(this.px);

    for (const target of this.targets) {
      target.setSize(w, h);
      this.renderer.setRenderTarget(target);
      this.renderer.clear();
    }

    for (const material of [
      this.advect,
      this.divergence,
      this.pressure,
      this.project
    ]) {
      material.uniforms.px.value.copy(this.px);
      material.uniforms.fboSize.value.copy(this.size);
      material.uniforms.boundarySpace.value.copy(this.boundary);
    }

    this.renderer.setRenderTarget(null);
  }

  pass(material, target, clear = true) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    if (clear) this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
  }

  update(point) {
    const [velocity0, velocity1, divergence, pressure0, pressure1] = this.targets;

    this.advect.uniforms.velocity.value = velocity0.texture;
    this.pass(this.advect, velocity1);

    this.force.copy(point).sub(this.previous).multiplyScalar(25);
    this.previous.copy(point);

    const radiusX = 18 * this.px.x;
    const radiusY = 18 * this.px.y;

    this.center.set(
      THREE.MathUtils.clamp(
        point.x,
        -1 + radiusX + 2 * this.px.x,
        1 - radiusX - 2 * this.px.x
      ),
      THREE.MathUtils.clamp(
        point.y,
        -1 + radiusY + 2 * this.px.y,
        1 - radiusY - 2 * this.px.y
      )
    );

    this.pass(this.forceMaterial, velocity1, false);

    this.divergence.uniforms.velocity.value = velocity1.texture;
    this.pass(this.divergence, divergence);

    this.pressure.uniforms.divergence.value = divergence.texture;

    // Four Jacobi iterations preserve the current fluid look while keeping
    // the simulation resolution deliberately low.
    for (let i = 0; i < 4; i++) {
      const read = i % 2 === 0 ? pressure0 : pressure1;
      const write = i % 2 === 0 ? pressure1 : pressure0;

      this.pressure.uniforms.pressure.value = read.texture;
      this.pass(this.pressure, write);
    }

    this.project.uniforms.velocity.value = velocity1.texture;
    this.project.uniforms.pressure.value = pressure0.texture;
    this.pass(this.project, velocity0);
  }

  get texture() {
    return this.targets[0].texture;
  }

  reset() {
    this.previous.set(0, 0);

    for (const target of this.targets) {
      this.renderer.setRenderTarget(target);
      this.renderer.clear();
    }

    this.renderer.setRenderTarget(null);
  }

  dispose() {
    this.geometry.dispose();

    for (const target of this.targets) target.dispose();

    for (const material of [
      this.advect,
      this.divergence,
      this.pressure,
      this.project,
      this.forceMaterial
    ]) {
      material.dispose();
    }
  }
}
