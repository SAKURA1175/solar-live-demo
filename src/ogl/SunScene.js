import { Geometry, Mesh, Program, Renderer, Texture, Transform } from 'ogl';
import { fragmentShader, vertexShader } from '../shaders/sunShader.js';
import { createNoiseTextureData } from '../utils/noiseTexture.js';

export class SunScene {
  constructor({ container, initialParams }) {
    this.container = container;
    this.params = { ...initialParams };
    this.pointer = [0.5, 0.5];
    this.hover = 0;
    this.hoverTarget = 0;
    this.rafId = 0;

    this.renderer = new Renderer({
      alpha: true,
      antialias: true,
      dpr: Math.min(window.devicePixelRatio || 1, 2),
      powerPreference: 'high-performance',
    });

    this.gl = this.renderer.gl;
    this.gl.canvas.className = 'sun-canvas';
    this.gl.clearColor(0, 0, 0, 0);
    this.container.appendChild(this.gl.canvas);

    this.scene = new Transform();
    this.geometry = this.createFullscreenGeometry();
    this.noiseTexture = this.createNoiseTexture();
    this.uniforms = this.createUniforms();

    this.program = new Program(this.gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: this.uniforms,
      transparent: true,
      cullFace: null,
      depthTest: false,
      depthWrite: false,
    });

    this.mesh = new Mesh(this.gl, {
      geometry: this.geometry,
      program: this.program,
      frustumCulled: false,
    });

    this.mesh.setParent(this.scene);
    this.handleResize = this.handleResize.bind(this);
    this.frame = this.frame.bind(this);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    } else {
      window.addEventListener('resize', this.handleResize);
    }

    this.handleResize();
    this.rafId = window.requestAnimationFrame(this.frame);
  }

  createFullscreenGeometry() {
    return new Geometry(this.gl, {
      position: {
        size: 2,
        data: new Float32Array([
          -1, -1,
          3, -1,
          -1, 3,
        ]),
      },
      uv: {
        size: 2,
        data: new Float32Array([
          0, 0,
          2, 0,
          0, 2,
        ]),
      },
    });
  }

  createNoiseTexture() {
    const size = 256;
    const data = createNoiseTextureData(size);

    return new Texture(this.gl, {
      image: data,
      width: size,
      height: size,
      format: this.gl.RGBA,
      internalFormat: this.gl.RGBA,
      type: this.gl.UNSIGNED_BYTE,
      minFilter: this.gl.LINEAR,
      magFilter: this.gl.LINEAR,
      wrapS: this.gl.REPEAT,
      wrapT: this.gl.REPEAT,
      generateMipmaps: false,
      premultiplyAlpha: false,
      flipY: false,
    });
  }

  createUniforms() {
    return {
      uTime: { value: 0 },
      uResolution: { value: [1, 1] },
      uPointer: { value: this.pointer },
      uHover: { value: this.hover },
      uNoiseTexture: { value: this.noiseTexture },
      uActivity: { value: this.params.activity },
      uGlowIntensity: { value: this.params.glowIntensity },
      uProminenceIntensity: { value: this.params.prominenceIntensity },
      uEruptionIntensity: { value: this.params.eruptionIntensity },
      uNoiseScale: { value: this.params.noiseScale },
      uRotationSpeed: { value: this.params.rotationSpeed },
      uProminenceSway: { value: 0.92 },
      uProminenceStretch: { value: 0.78 },
      uEruptionSpread: { value: 1.0 },
      uEruptionDrift: { value: 0.88 },
    };
  }

  updateParams(nextParams) {
    this.params = { ...nextParams };
    this.uniforms.uActivity.value = this.params.activity;
    this.uniforms.uGlowIntensity.value = this.params.glowIntensity;
    this.uniforms.uProminenceIntensity.value = this.params.prominenceIntensity;
    this.uniforms.uEruptionIntensity.value = this.params.eruptionIntensity;
    this.uniforms.uNoiseScale.value = this.params.noiseScale;
    this.uniforms.uRotationSpeed.value = this.params.rotationSpeed;
  }

  updatePointer(clientX, clientY) {
    const bounds = this.container.getBoundingClientRect();

    this.pointer[0] = Math.min(1, Math.max(0, (clientX - bounds.left) / bounds.width));
    this.pointer[1] = Math.min(1, Math.max(0, 1 - (clientY - bounds.top) / bounds.height));
  }

  setHoverTarget(value) {
    this.hoverTarget = value;
  }

  handleResize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer.setSize(width, height);
    this.uniforms.uResolution.value[0] = width;
    this.uniforms.uResolution.value[1] = height;
  }

  frame(time) {
    this.hover += (this.hoverTarget - this.hover) * 0.08;
    this.uniforms.uTime.value = time * 0.001;
    this.uniforms.uHover.value = this.hover;

    this.renderer.render({
      scene: this.scene,
      sort: false,
      frustumCull: false,
    });

    this.rafId = window.requestAnimationFrame(this.frame);
  }

  destroy() {
    window.cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);

    if (this.noiseTexture?.texture) {
      this.gl.deleteTexture(this.noiseTexture.texture);
    }

    if (this.program?.program) {
      this.gl.deleteShader(this.program.vertexShader);
      this.gl.deleteShader(this.program.fragmentShader);
      this.gl.deleteProgram(this.program.program);
    }

    if (this.geometry?.attributes) {
      Object.values(this.geometry.attributes).forEach((attribute) => {
        if (attribute?.buffer) {
          this.gl.deleteBuffer(attribute.buffer);
        }
      });
    }

    if (this.geometry?.VAOs) {
      Object.values(this.geometry.VAOs).forEach((vao) => {
        this.gl.deleteVertexArray?.(vao);
      });
    }

    this.mesh?.setParent(null);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl.canvas.remove();
  }
}
