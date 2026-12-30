/* =========================================================
   Farm to Fork 3D — Math, Shaders, Procedural Textures & Mesh Engine
   Pure WebGL1 (universal support, zero external dependencies)
   ========================================================= */
(function (global) {
  'use strict';

  /* ---------- Vector & Matrix Math ---------- */
  const Vec3 = {
    create: (x = 0, y = 0, z = 0) => [x, y, z],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ],
    distXZ: (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]),
  };

  const Mat4 = {
    create: () => {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    identity: (out) => {
      out.fill(0);
      out[0] = out[5] = out[10] = out[15] = 1;
      return out;
    },
    copy: (out, a) => {
      out.set(a);
      return out;
    },
    mul: (out, a, b) => {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
      let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
      out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
      out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
      out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
      out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      return out;
    },
    perspective: (out, fovy, aspect, near, far) => {
      const f = 1.0 / Math.tan(fovy / 2);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) / (near - far);
      out[11] = -1;
      out[14] = (2 * far * near) / (near - far);
      return out;
    },
    ortho: (out, l, r, b, t, n, f) => {
      out.fill(0);
      out[0] = 2 / (r - l);
      out[5] = 2 / (t - b);
      out[10] = -2 / (f - n);
      out[12] = -(r + l) / (r - l);
      out[13] = -(t + b) / (t - b);
      out[14] = -(f + n) / (f - n);
      out[15] = 1;
      return out;
    },
    lookAt: (out, eye, center, up) => {
      const z = Vec3.norm(Vec3.sub(eye, center));
      const x = Vec3.norm(Vec3.cross(up, z));
      const y = Vec3.cross(z, x);
      out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
      out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
      out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
      out[12] = -Vec3.dot(x, eye);
      out[13] = -Vec3.dot(y, eye);
      out[14] = -Vec3.dot(z, eye);
      out[15] = 1;
      return out;
    },
    trs: (out, pos, rot, scale) => {
      // rot = [rx, ry, rz] (YXZ Euler for intuitive yaw/pitch/roll)
      const [rx, ry, rz] = rot;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const cz = Math.cos(rz), sz = Math.sin(rz);
      const m00 = cy * cz + sy * sx * sz;
      const m01 = cx * sz;
      const m02 = -sy * cz + cy * sx * sz;
      const m10 = -cy * sz + sy * sx * cz;
      const m11 = cx * cz;
      const m12 = sy * sz + cy * sx * cz;
      const m20 = sy * cx;
      const m21 = -sx;
      const m22 = cy * cx;
      const [scx, scy, scz] = scale;
      out[0] = m00 * scx; out[1] = m01 * scx; out[2] = m02 * scx; out[3] = 0;
      out[4] = m10 * scy; out[5] = m11 * scy; out[6] = m12 * scy; out[7] = 0;
      out[8] = m20 * scz; out[9] = m21 * scz; out[10] = m22 * scz; out[11] = 0;
      out[12] = pos[0]; out[13] = pos[1]; out[14] = pos[2]; out[15] = 1;
      return out;
    },
    invert: (out, a) => {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
      const b00 = a00 * a11 - a01 * a10;
      const b01 = a00 * a12 - a02 * a10;
      const b02 = a00 * a13 - a03 * a10;
      const b03 = a01 * a12 - a02 * a11;
      const b04 = a01 * a13 - a03 * a11;
      const b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30;
      const b07 = a20 * a32 - a22 * a30;
      const b08 = a20 * a33 - a23 * a30;
      const b09 = a21 * a32 - a22 * a31;
      const b10 = a21 * a33 - a23 * a31;
      const b11 = a22 * a33 - a23 * a32;
      let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return null;
      det = 1.0 / det;
      out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
      out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
      out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
      out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
      out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
      out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
      out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
      out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
      out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
      out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
      out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
      out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
      out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
      out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
      out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
      out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
      return out;
    },
    transformVec4: (m, v) => [
      m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3],
      m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3],
      m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3],
      m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3],
    ],
  };

  /* ---------- Shaders ---------- */
  const SHADOW_VS = `
    attribute vec3 aPos;
    uniform mat4 uLightVP;
    uniform mat4 uModel;
    uniform float uTime;
    uniform float uWind;
    void main() {
      vec3 p = aPos;
      if (uWind > 0.001) {
        float w = sin(uTime * 2.1 + uModel[3][0] * 0.65 + uModel[3][2] * 0.55 + p.x * 1.3);
        float h = clamp(p.y, 0.0, 2.5);
        p.x += w * uWind * h * 0.14;
        p.z += cos(uTime * 1.7 + uModel[3][2] * 0.7) * uWind * h * 0.07;
      }
      gl_Position = uLightVP * uModel * vec4(p, 1.0);
    }
  `;

  const SHADOW_FS = `
    precision highp float;
    vec4 packDepth(float d) {
      vec4 enc = vec4(1.0, 255.0, 65025.0, 16581375.0) * d;
      enc = fract(enc);
      enc -= enc.yzww * vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);
      return enc;
    }
    void main() {
      gl_FragColor = packDepth(gl_FragCoord.z);
    }
  `;

  const MAIN_VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUV;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform mat4 uLightVP;
    uniform float uTime;
    uniform float uWind;
    uniform vec2 uUVScale;
    uniform vec2 uUVOffset;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUV;
    varying vec4 vLightPos;
    void main() {
      vec3 p = aPos;
      if (uWind > 0.001) {
        float w = sin(uTime * 2.1 + uModel[3][0] * 0.65 + uModel[3][2] * 0.55 + p.x * 1.3);
        float h = clamp(p.y, 0.0, 2.5);
        p.x += w * uWind * h * 0.14;
        p.z += cos(uTime * 1.7 + uModel[3][2] * 0.7) * uWind * h * 0.07;
      }
      vec4 wp = uModel * vec4(p, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNorm);
      vUV = aUV * uUVScale + uUVOffset;
      vLightPos = uLightVP * wp;
      gl_Position = uVP * wp;
    }
  `;

  const MAIN_FS = `
    precision highp float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUV;
    varying vec4 vLightPos;

    uniform vec3 uColor;
    uniform float uAlpha;
    uniform float uSpec;
    uniform float uGloss;
    uniform vec3 uEmissive;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uSkyColor;
    uniform vec3 uGroundColor;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform vec3 uCamPos;
    uniform sampler2D uTex;
    uniform float uUseTex;
    uniform sampler2D uShadowMap;
    uniform float uUseShadow;
    uniform float uReceiveShadow;

    float unpackDepth(vec4 rgba) {
      return dot(rgba, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0));
    }

    float calcShadow(vec4 lp, vec3 N, vec3 L) {
      if (uUseShadow < 0.5 || uReceiveShadow < 0.5) return 1.0;
      vec3 proj = lp.xyz / lp.w * 0.5 + 0.5;
      if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) {
        return 1.0;
      }
      float bias = max(0.0028 * (1.0 - dot(N, L)), 0.0012);
      float shadow = 0.0;
      vec2 texel = vec2(1.0 / 1024.0);
      for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
          float d = unpackDepth(texture2D(uShadowMap, proj.xy + vec2(float(x), float(y)) * texel));
          shadow += (proj.z - bias > d) ? 0.52 : 1.0;
        }
      }
      return shadow / 9.0;
    }

    void main() {
      vec3 base = uColor;
      if (uUseTex > 0.5) {
        base *= texture2D(uTex, vUV).rgb;
      }
      vec3 N = normalize(vNormal);
      vec3 L = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 H = normalize(L + V);

      float ndotl = max(dot(N, L), 0.0);
      float shadow = calcShadow(vLightPos, N, L);

      // Hemisphere sky/ground bounce for lively colourful shading
      float hemi = N.y * 0.5 + 0.5;
      vec3 ambient = mix(uGroundColor, uSkyColor, hemi) * 0.68;

      // Soft warm diffuse
      vec3 diffuse = uSunColor * ndotl * 0.88 * shadow;

      // Crisp specular highlight
      float spec = pow(max(dot(N, H), 0.0), uGloss) * uSpec * shadow;

      // Subtle rim glow for friendly crisp silhouettes
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2) * 0.14 * max(N.y + 0.25, 0.0);

      vec3 col = base * (ambient + diffuse) + uSunColor * spec + uSkyColor * rim * 0.85 + uEmissive;

      // Soft exponential distance fog into horizon
      float dist = length(uCamPos - vWorldPos);
      float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.55));
      col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.92));

      gl_FragColor = vec4(col, uAlpha);
    }
  `;

  const SKY_VS = `
    attribute vec3 aPos;
    uniform mat4 uVP;
    varying vec3 vDir;
    void main() {
      vDir = aPos;
      vec4 p = uVP * vec4(aPos, 1.0);
      gl_Position = p.xyww;
    }
  `;

  const SKY_FS = `
    precision mediump float;
    varying vec3 vDir;
    uniform vec3 uZenith;
    uniform vec3 uMid;
    uniform vec3 uHorizon;
    uniform vec3 uSunDir;
    void main() {
      vec3 d = normalize(vDir);
      float h = clamp(d.y, 0.0, 1.0);
      vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.26, h));
      col = mix(col, uZenith, smoothstep(0.18, 0.82, h));
      // Warm sun disc & soft atmospheric glow
      float s = max(dot(d, normalize(uSunDir)), 0.0);
      col += vec3(1.0, 0.88, 0.58) * pow(s, 9.0) * 0.34;
      col += vec3(1.0, 0.96, 0.82) * pow(s, 96.0) * 0.72;
      col += vec3(1.0, 1.0, 0.94) * smoothstep(0.9965, 0.9985, s) * 1.1;
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  /* ---------- Shader Helper ---------- */
  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(s));
    }
    return s;
  }
  function createProgram(gl, vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Program error:', gl.getProgramInfoLog(p));
    }
    return p;
  }

  /* ---------- Procedural Canvas Textures ---------- */
  function seededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeTexture(gl, size, drawFn, repeat = true) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return tex;
  }

  function createTextures(gl) {
    const tex = {};

    tex.grass = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(101);
      ctx.fillStyle = '#6db546';
      ctx.fillRect(0, 0, s, s);
      // Soft meadow patches
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(130, 200, 74, 0.28)' : 'rgba(72, 138, 42, 0.22)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 10 + rnd() * 28, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle grass blade strokes
      for (let i = 0; i < 900; i++) {
        const x = rnd() * s, y = rnd() * s;
        ctx.strokeStyle = rnd() > 0.45 ? 'rgba(165, 224, 96, 0.36)' : 'rgba(54, 110, 32, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 4, y - 4 - rnd() * 6);
        ctx.stroke();
      }
      // Occasional tiny wildflower specks
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = rnd() > 0.35 ? 'rgba(255,248,180,0.65)' : 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    tex.soilDry = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(202);
      ctx.fillStyle = '#c8a376';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(220, 188, 142, 0.34)' : 'rgba(155, 116, 74, 0.32)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 6 + rnd() * 20, 0, Math.PI * 2);
        ctx.fill();
      }
      // Dry soil cracks
      ctx.strokeStyle = 'rgba(110, 76, 44, 0.34)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 18; i++) {
        let x = rnd() * s, y = rnd() * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += (rnd() - 0.5) * 38;
          y += (rnd() - 0.5) * 38;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Tiny pebbles & clods
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(135,102,68,0.55)' : 'rgba(235,212,175,0.48)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 1.4 + rnd() * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    tex.soilPloughed = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(303);
      ctx.fillStyle = '#6f4627';
      ctx.fillRect(0, 0, s, s);
      // 6 rich parallel furrows
      const rows = 6;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = r * rh;
        const grad = ctx.createLinearGradient(0, y0, 0, y0 + rh);
        grad.addColorStop(0.0, '#442613');
        grad.addColorStop(0.28, '#6f4526');
        grad.addColorStop(0.55, '#9b673c');
        grad.addColorStop(0.82, '#694022');
        grad.addColorStop(1.0, '#3e2110');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y0, s, rh + 1);
      }
      for (let i = 0; i < 550; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(190, 140, 88, 0.25)' : 'rgba(42, 22, 10, 0.34)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 1 + rnd() * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    tex.soilManure = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(404);
      ctx.fillStyle = '#4c301b';
      ctx.fillRect(0, 0, s, s);
      const rows = 6;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = r * rh;
        const grad = ctx.createLinearGradient(0, y0, 0, y0 + rh);
        grad.addColorStop(0.0, '#2a180c');
        grad.addColorStop(0.32, '#4d3019');
        grad.addColorStop(0.55, '#6b4528');
        grad.addColorStop(0.82, '#492c17');
        grad.addColorStop(1.0, '#261409');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y0, s, rh + 1);
      }
      // Organic compost flecks
      for (let i = 0; i < 320; i++) {
        ctx.fillStyle = rnd() > 0.55 ? 'rgba(130, 102, 54, 0.42)' : 'rgba(165, 138, 72, 0.30)';
        ctx.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 4, 2 + rnd() * 3);
      }
    });

    tex.soilWet = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(505);
      ctx.fillStyle = '#332012';
      ctx.fillRect(0, 0, s, s);
      const rows = 6;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = r * rh;
        const grad = ctx.createLinearGradient(0, y0, 0, y0 + rh);
        grad.addColorStop(0.0, '#1e3a4c');
        grad.addColorStop(0.22, '#2d1c10');
        grad.addColorStop(0.54, '#50341e');
        grad.addColorStop(0.82, '#27170c');
        grad.addColorStop(1.0, '#1c3a4e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y0, s, rh + 1);
      }
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = rnd() > 0.4 ? 'rgba(120, 200, 255, 0.16)' : 'rgba(20, 10, 4, 0.3)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 1.5 + rnd() * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    tex.wood = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(606);
      ctx.fillStyle = '#a36e3e';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 4; i++) {
        const y = i * (s / 4);
        ctx.fillStyle = i % 2 ? 'rgba(140,86,44,0.22)' : 'rgba(190,136,80,0.20)';
        ctx.fillRect(0, y, s, s / 4);
        ctx.fillStyle = 'rgba(72,42,18,0.42)';
        ctx.fillRect(0, y, s, 3);
      }
      for (let i = 0; i < 160; i++) {
        ctx.strokeStyle = rnd() > 0.5 ? 'rgba(75,44,20,0.25)' : 'rgba(218,170,115,0.2)';
        ctx.lineWidth = 1 + rnd() * 1.5;
        const y = rnd() * s;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y + (rnd() - 0.5) * 8);
        ctx.stroke();
      }
    });

    tex.roof = makeTexture(gl, 256, (ctx, s) => {
      ctx.fillStyle = '#c44d34';
      ctx.fillRect(0, 0, s, s);
      const rows = 8, cols = 8;
      const rw = s / cols, rh = s / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * rw + (r % 2 ? rw * 0.5 : 0);
          const y = r * rh;
          ctx.fillStyle = (r + c) % 2 === 0 ? '#cc5438' : '#b7422a';
          ctx.fillRect(x - rw * 0.5, y, rw, rh - 2);
          ctx.fillStyle = 'rgba(255,210,180,0.18)';
          ctx.fillRect(x - rw * 0.5, y, rw, 5);
          ctx.fillStyle = 'rgba(70,18,10,0.34)';
          ctx.fillRect(x - rw * 0.5, y + rh - 4, rw, 4);
        }
      }
    });

    tex.path = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(707);
      ctx.fillStyle = '#d9bf94';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(245,230,198,0.4)' : 'rgba(182,148,102,0.32)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 5 + rnd() * 16, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(160,130,92,0.45)' : 'rgba(255,248,225,0.4)';
        ctx.beginPath();
        ctx.arc(rnd() * s, rnd() * s, 1 + rnd() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    tex.water = makeTexture(gl, 256, (ctx, s) => {
      ctx.fillStyle = '#2fa2da';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 28; i++) {
        const y = (i / 28) * s;
        ctx.strokeStyle = i % 2 ? 'rgba(195,242,255,0.38)' : 'rgba(20,108,162,0.28)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= s; x += 16) {
          const yy = y + Math.sin((x / s) * Math.PI * 4 + i * 0.9) * 5;
          if (x === 0) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
    });

    tex.thatch = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(808);
      ctx.fillStyle = '#d3a854';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 420; i++) {
        ctx.strokeStyle = rnd() > 0.45 ? 'rgba(235, 200, 118, 0.48)' : 'rgba(150, 108, 42, 0.42)';
        ctx.lineWidth = 2;
        const x = rnd() * s, y = rnd() * s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 8, y + 18 + rnd() * 20);
        ctx.stroke();
      }
    });

    tex.dryingMat = makeTexture(gl, 256, (ctx, s) => {
      ctx.fillStyle = '#e0d3b8';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(155, 130, 92, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < s; i += 16) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.stroke();
      }
      ctx.strokeStyle = '#c95c3a';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, s - 10, s - 10);
    }, false);

    tex.grain = makeTexture(gl, 256, (ctx, s) => {
      const rnd = seededRand(909);
      ctx.fillStyle = '#f0bc42';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255, 232, 128, 0.55)' : 'rgba(196, 134, 24, 0.5)';
        ctx.beginPath();
        ctx.ellipse(rnd() * s, rnd() * s, 3.2, 1.5, rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    tex.burlap = makeTexture(gl, 128, (ctx, s) => {
      ctx.fillStyle = '#c8a56e';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < s; i += 6) {
        ctx.fillStyle = i % 12 === 0 ? 'rgba(130,98,54,0.22)' : 'rgba(235,212,165,0.16)';
        ctx.fillRect(i, 0, 2, s);
        ctx.fillRect(0, i, s, 2);
      }
    });

    return tex;
  }

  /* ---------- Geometry Builders ---------- */
  function createMesh(gl, data) {
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.positions), gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.normals), gl.STATIC_DRAW);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.uvs), gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data.indices), gl.STATIC_DRAW);

    return { posBuf, normBuf, uvBuf, idxBuf, count: data.indices.length };
  }

  function buildBox(w = 1, h = 1, d = 1) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const faces = [
      { n: [0, 0, 1], v: [[-hw,-hh,hd],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd]] },
      { n: [0, 0, -1], v: [[hw,-hh,-hd],[-hw,-hh,-hd],[-hw,hh,-hd],[hw,hh,-hd]] },
      { n: [0, 1, 0], v: [[-hw,hh,hd],[hw,hh,hd],[hw,hh,-hd],[-hw,hh,-hd]] },
      { n: [0, -1, 0], v: [[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd]] },
      { n: [1, 0, 0], v: [[hw,-hh,hd],[hw,-hh,-hd],[hw,hh,-hd],[hw,hh,hd]] },
      { n: [-1, 0, 0], v: [[-hw,-hh,-hd],[-hw,-hh,hd],[-hw,hh,hd],[-hw,hh,-hd]] },
    ];
    const positions = [], normals = [], uvs = [], indices = [];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      f.v.forEach((p) => { positions.push(...p); normals.push(...f.n); });
      uvs.push(0, 1, 1, 1, 1, 0, 0, 0);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return { positions, normals, uvs, indices };
  }

  function buildPlane(w = 1, d = 1, segX = 1, segZ = 1, heightFn = null) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let z = 0; z <= segZ; z++) {
      for (let x = 0; x <= segX; x++) {
        const u = x / segX, v = z / segZ;
        const px = (u - 0.5) * w;
        const pz = (v - 0.5) * d;
        const py = heightFn ? heightFn(px, pz, u, v) : 0;
        positions.push(px, py, pz);
        normals.push(0, 1, 0);
        uvs.push(u, v);
      }
    }
    const stride = segX + 1;
    for (let z = 0; z < segZ; z++) {
      for (let x = 0; x < segX; x++) {
        const a = z * stride + x;
        const b = a + 1;
        const c = a + stride;
        const e = c + 1;
        indices.push(a, c, b, b, c, e);
      }
    }
    if (heightFn) {
      // Recompute smooth vertex normals
      const ns = new Float32Array(positions.length);
      for (let i = 0; i < indices.length; i += 3) {
        const ia = indices[i] * 3, ib = indices[i + 1] * 3, ic = indices[i + 2] * 3;
        const ax = positions[ib] - positions[ia], ay = positions[ib + 1] - positions[ia + 1], az = positions[ib + 2] - positions[ia + 2];
        const bx = positions[ic] - positions[ia], by = positions[ic + 1] - positions[ia + 1], bz = positions[ic + 2] - positions[ia + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        ns[ia] += nx; ns[ia + 1] += ny; ns[ia + 2] += nz;
        ns[ib] += nx; ns[ib + 1] += ny; ns[ib + 2] += nz;
        ns[ic] += nx; ns[ic + 1] += ny; ns[ic + 2] += nz;
      }
      for (let i = 0; i < positions.length; i += 3) {
        const l = Math.hypot(ns[i], ns[i + 1], ns[i + 2]) || 1;
        normals[i] = ns[i] / l;
        normals[i + 1] = ns[i + 1] / l;
        normals[i + 2] = ns[i + 2] / l;
      }
    }
    return { positions, normals, uvs, indices };
  }

  function buildCylinder(rTop = 0.5, rBot = 0.5, h = 1, seg = 16, capTop = true, capBot = true) {
    const positions = [], normals = [], uvs = [], indices = [];
    const hh = h / 2;
    const slope = (rBot - rTop) / h;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const n = Vec3.norm([ca, slope, sa]);
      positions.push(ca * rTop, hh, sa * rTop);
      normals.push(...n);
      uvs.push(i / seg, 0);
      positions.push(ca * rBot, -hh, sa * rBot);
      normals.push(...n);
      uvs.push(i / seg, 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
    if (capTop && rTop > 0.0001) {
      const ci = positions.length / 3;
      positions.push(0, hh, 0); normals.push(0, 1, 0); uvs.push(0.5, 0.5);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        positions.push(Math.cos(a) * rTop, hh, Math.sin(a) * rTop);
        normals.push(0, 1, 0);
        uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
      }
      for (let i = 0; i < seg; i++) indices.push(ci, ci + 1 + i + 1, ci + 1 + i);
    }
    if (capBot && rBot > 0.0001) {
      const ci = positions.length / 3;
      positions.push(0, -hh, 0); normals.push(0, -1, 0); uvs.push(0.5, 0.5);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        positions.push(Math.cos(a) * rBot, -hh, Math.sin(a) * rBot);
        normals.push(0, -1, 0);
        uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
      }
      for (let i = 0; i < seg; i++) indices.push(ci, ci + 1 + i, ci + 1 + i + 1);
    }
    return { positions, normals, uvs, indices };
  }

  function buildSphere(r = 0.5, lat = 10, lon = 14) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let y = 0; y <= lat; y++) {
      const v = y / lat;
      const theta = v * Math.PI;
      const st = Math.sin(theta), ct = Math.cos(theta);
      for (let x = 0; x <= lon; x++) {
        const u = x / lon;
        const phi = u * Math.PI * 2;
        const nx = Math.cos(phi) * st, ny = ct, nz = Math.sin(phi) * st;
        positions.push(nx * r, ny * r, nz * r);
        normals.push(nx, ny, nz);
        uvs.push(u, v);
      }
    }
    const s = lon + 1;
    for (let y = 0; y < lat; y++) {
      for (let x = 0; x < lon; x++) {
        const a = y * s + x, b = a + 1, c = a + s, d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    return { positions, normals, uvs, indices };
  }

  function buildGableRoof(w = 1, h = 0.6, d = 1) {
    const hw = w / 2, hd = d / 2;
    const positions = [], normals = [], uvs = [], indices = [];
    function tri(a, b, c, u0, u1, u2) {
      const n = Vec3.norm(Vec3.cross(Vec3.sub(b, a), Vec3.sub(c, a)));
      const i = positions.length / 3;
      positions.push(...a, ...b, ...c);
      normals.push(...n, ...n, ...n);
      uvs.push(...u0, ...u1, ...u2);
      indices.push(i, i + 1, i + 2);
    }
    // Front/back gables
    tri([-hw, 0, hd], [hw, 0, hd], [0, h, hd], [0, 1], [1, 1], [0.5, 0]);
    tri([hw, 0, -hd], [-hw, 0, -hd], [0, h, -hd], [0, 1], [1, 1], [0.5, 0]);
    // Slopes
    tri([hw, 0, hd], [hw, 0, -hd], [0, h, -hd], [0, 1], [1, 1], [1, 0]);
    tri([hw, 0, hd], [0, h, -hd], [0, h, hd], [0, 1], [1, 0], [0, 0]);
    tri([-hw, 0, -hd], [-hw, 0, hd], [0, h, hd], [0, 1], [1, 1], [1, 0]);
    tri([-hw, 0, -hd], [0, h, hd], [0, h, -hd], [0, 1], [1, 0], [0, 0]);
    return { positions, normals, uvs, indices };
  }

  function buildTorus(R = 0.5, r = 0.12, segR = 20, segT = 10) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i <= segR; i++) {
      const u = i / segR;
      const a = u * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j <= segT; j++) {
        const v = j / segT;
        const b = v * Math.PI * 2;
        const cb = Math.cos(b), sb = Math.sin(b);
        const px = (R + r * cb) * ca;
        const py = r * sb;
        const pz = (R + r * cb) * sa;
        positions.push(px, py, pz);
        normals.push(cb * ca, sb, cb * sa);
        uvs.push(u, v);
      }
    }
    const stride = segT + 1;
    for (let i = 0; i < segR; i++) {
      for (let j = 0; j < segT; j++) {
        const a = i * stride + j, b = a + 1, c = a + stride, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    return { positions, normals, uvs, indices };
  }

  function buildRing(rIn = 0.88, rOut = 1.0, seg = 28) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      positions.push(ca * rIn, 0, sa * rIn); normals.push(0, 1, 0); uvs.push(i / seg, 0);
      positions.push(ca * rOut, 0, sa * rOut); normals.push(0, 1, 0); uvs.push(i / seg, 1);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    return { positions, normals, uvs, indices };
  }

  /* ---------- Engine Class ---------- */
  class Engine3D {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' })
        || canvas.getContext('experimental-webgl', { antialias: true });
      if (!gl) throw new Error('WebGL is not supported on this device.');
      this.gl = gl;

      this.mainProg = createProgram(gl, MAIN_VS, MAIN_FS);
      this.shadowProg = createProgram(gl, SHADOW_VS, SHADOW_FS);
      this.skyProg = createProgram(gl, SKY_VS, SKY_FS);

      this.uMain = {};
      ['uVP','uModel','uLightVP','uTime','uWind','uUVScale','uUVOffset',
       'uColor','uAlpha','uSpec','uGloss','uEmissive',
       'uSunDir','uSunColor','uSkyColor','uGroundColor','uFogColor','uFogDensity',
       'uCamPos','uTex','uUseTex','uShadowMap','uUseShadow','uReceiveShadow'].forEach((n) => {
        this.uMain[n] = gl.getUniformLocation(this.mainProg, n);
      });
      this.aMain = {
        pos: gl.getAttribLocation(this.mainProg, 'aPos'),
        norm: gl.getAttribLocation(this.mainProg, 'aNorm'),
        uv: gl.getAttribLocation(this.mainProg, 'aUV'),
      };

      this.uShadow = {
        lightVP: gl.getUniformLocation(this.shadowProg, 'uLightVP'),
        model: gl.getUniformLocation(this.shadowProg, 'uModel'),
        time: gl.getUniformLocation(this.shadowProg, 'uTime'),
        wind: gl.getUniformLocation(this.shadowProg, 'uWind'),
      };
      this.aShadow = { pos: gl.getAttribLocation(this.shadowProg, 'aPos') };

      this.uSky = {
        vp: gl.getUniformLocation(this.skyProg, 'uVP'),
        zenith: gl.getUniformLocation(this.skyProg, 'uZenith'),
        mid: gl.getUniformLocation(this.skyProg, 'uMid'),
        horizon: gl.getUniformLocation(this.skyProg, 'uHorizon'),
        sunDir: gl.getUniformLocation(this.skyProg, 'uSunDir'),
      };
      this.aSky = { pos: gl.getAttribLocation(this.skyProg, 'aPos') };

      // Shadow map FBO (1024x1024 RGBA packed depth)
      this.shadowSize = 1024;
      this.shadowEnabled = this._initShadowMap();

      // Pre-built shared meshes
      this.meshes = {
        box: createMesh(gl, buildBox(1, 1, 1)),
        plane: createMesh(gl, buildPlane(1, 1, 1, 1)),
        furrowPlane: createMesh(gl, buildPlane(1, 1, 6, 18, (x, z, u, v) => Math.sin(v * Math.PI * 10) * 0.055)),
        cyl: createMesh(gl, buildCylinder(0.5, 0.5, 1, 14)),
        cylLow: createMesh(gl, buildCylinder(0.5, 0.5, 1, 8)),
        cone: createMesh(gl, buildCylinder(0.0, 0.5, 1, 12)),
        coneLow: createMesh(gl, buildCylinder(0.0, 0.5, 1, 6)),
        sphere: createMesh(gl, buildSphere(0.5, 10, 14)),
        sphereLow: createMesh(gl, buildSphere(0.5, 6, 8)),
        gable: createMesh(gl, buildGableRoof(1, 0.65, 1)),
        torus: createMesh(gl, buildTorus(0.45, 0.14, 16, 8)),
        ring: createMesh(gl, buildRing(0.84, 1.0, 28)),
        skyBox: createMesh(gl, buildBox(2, 2, 2)),
      };

      this.textures = createTextures(gl);

      // Default atmospheric theme (Sunny cheerful morning)
      this.env = {
        sunDir: Vec3.norm([0.62, 0.85, 0.45]),
        sunColor: [1.05, 0.99, 0.88],
        skyColor: [0.58, 0.80, 1.0],
        groundColor: [0.46, 0.54, 0.34],
        fogColor: [0.76, 0.90, 0.98],
        fogDensity: 0.0115,
        zenith: [0.16, 0.50, 0.88],
        mid: [0.46, 0.78, 0.98],
        horizon: [0.88, 0.95, 0.99],
      };

      // Working matrices
      this.proj = Mat4.create();
      this.view = Mat4.create();
      this.vp = Mat4.create();
      this.invVP = Mat4.create();
      this.lightProj = Mat4.create();
      this.lightView = Mat4.create();
      this.lightVP = Mat4.create();
      this.tmpMat = Mat4.create();
      this.skyVP = Mat4.create();
      this.camPos = [0, 14, 24];
      this.camTarget = [0, 0.5, 0];

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      this.resize();
    }

    _initShadowMap() {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.shadowSize, this.shadowSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this.shadowSize, this.shadowSize);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.shadowTex = tex;
      this.shadowFbo = fbo;
      return ok;
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.gl.viewport(0, 0, w, h);
      this.aspect = w / h;
    }

    setCamera(eye, target, fovDeg = 46) {
      this.camPos = eye;
      this.camTarget = target;
      Mat4.perspective(this.proj, (fovDeg * Math.PI) / 180, this.aspect || 1.77, 0.25, 160);
      Mat4.lookAt(this.view, eye, target, [0, 1, 0]);
      Mat4.mul(this.vp, this.proj, this.view);
      Mat4.invert(this.invVP, this.vp);

      // Sky view without translation
      const sv = Mat4.copy(Mat4.create(), this.view);
      sv[12] = sv[13] = sv[14] = 0;
      Mat4.mul(this.skyVP, this.proj, sv);
    }

    screenToRay(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
      const near = Mat4.transformVec4(this.invVP, [nx, ny, -1, 1]);
      const far = Mat4.transformVec4(this.invVP, [nx, ny, 1, 1]);
      const p0 = [near[0] / near[3], near[1] / near[3], near[2] / near[3]];
      const p1 = [far[0] / far[3], far[1] / far[3], far[2] / far[3]];
      return { origin: p0, dir: Vec3.norm(Vec3.sub(p1, p0)) };
    }

    rayPlaneY(ray, y = 0) {
      if (Math.abs(ray.dir[1]) < 1e-5) return null;
      const t = (y - ray.origin[1]) / ray.dir[1];
      if (t < 0) return null;
      return [
        ray.origin[0] + ray.dir[0] * t,
        y,
        ray.origin[2] + ray.dir[2] * t,
      ];
    }

    _bindMeshPos(mesh, loc) {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    }

    _bindMeshFull(mesh) {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.enableVertexAttribArray(this.aMain.pos);
      gl.vertexAttribPointer(this.aMain.pos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
      gl.enableVertexAttribArray(this.aMain.norm);
      gl.vertexAttribPointer(this.aMain.norm, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
      gl.enableVertexAttribArray(this.aMain.uv);
      gl.vertexAttribPointer(this.aMain.uv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    }

    render(drawList, time) {
      const gl = this.gl;
      const sunCenter = [0, 0, 0];
      const sunPos = Vec3.scale(this.env.sunDir, 36);
      Mat4.ortho(this.lightProj, -26, 26, -24, 24, 2, 78);
      Mat4.lookAt(this.lightView, sunPos, sunCenter, [0, 1, 0]);
      Mat4.mul(this.lightVP, this.lightProj, this.lightView);

      // 1. Shadow Pass
      if (this.shadowEnabled) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
        gl.viewport(0, 0, this.shadowSize, this.shadowSize);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.shadowProg);
        gl.uniformMatrix4fv(this.uShadow.lightVP, false, this.lightVP);
        gl.uniform1f(this.uShadow.time, time);
        gl.cullFace(gl.BACK);

        let lastMesh = null;
        for (let i = 0; i < drawList.length; i++) {
          const item = drawList[i];
          if (item.castShadow === false || (item.alpha !== undefined && item.alpha < 0.7)) continue;
          const mesh = this.meshes[item.mesh];
          if (mesh !== lastMesh) {
            this._bindMeshPos(mesh, this.aShadow.pos);
            lastMesh = mesh;
          }
          if (item.matrix) {
            gl.uniformMatrix4fv(this.uShadow.model, false, item.matrix);
          } else {
            Mat4.trs(this.tmpMat, item.pos || [0,0,0], item.rot || [0,0,0], item.scale || [1,1,1]);
            gl.uniformMatrix4fv(this.uShadow.model, false, this.tmpMat);
          }
          gl.uniform1f(this.uShadow.wind, item.wind || 0);
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      // 2. Main Pass
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(this.env.fogColor[0], this.env.fogColor[1], this.env.fogColor[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // Sky dome first
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.skyProg);
      gl.uniformMatrix4fv(this.uSky.vp, false, this.skyVP);
      gl.uniform3fv(this.uSky.zenith, this.env.zenith);
      gl.uniform3fv(this.uSky.mid, this.env.mid);
      gl.uniform3fv(this.uSky.horizon, this.env.horizon);
      gl.uniform3fv(this.uSky.sunDir, this.env.sunDir);
      this._bindMeshPos(this.meshes.skyBox, this.aSky.pos);
      gl.drawElements(gl.TRIANGLES, this.meshes.skyBox.count, gl.UNSIGNED_SHORT, 0);
      gl.depthFunc(gl.LESS);
      gl.enable(gl.CULL_FACE);

      // Opaque then transparent
      gl.useProgram(this.mainProg);
      gl.uniformMatrix4fv(this.uMain.uVP, false, this.vp);
      gl.uniformMatrix4fv(this.uMain.uLightVP, false, this.lightVP);
      gl.uniform1f(this.uMain.uTime, time);
      gl.uniform3fv(this.uMain.uSunDir, this.env.sunDir);
      gl.uniform3fv(this.uMain.uSunColor, this.env.sunColor);
      gl.uniform3fv(this.uMain.uSkyColor, this.env.skyColor);
      gl.uniform3fv(this.uMain.uGroundColor, this.env.groundColor);
      gl.uniform3fv(this.uMain.uFogColor, this.env.fogColor);
      gl.uniform1f(this.uMain.uFogDensity, this.env.fogDensity);
      gl.uniform3fv(this.uMain.uCamPos, this.camPos);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.shadowEnabled ? this.shadowTex : null);
      gl.uniform1i(this.uMain.uShadowMap, 1);
      gl.uniform1f(this.uMain.uUseShadow, this.shadowEnabled ? 1.0 : 0.0);
      gl.uniform1i(this.uMain.uTex, 0);

      const transparent = [];
      let lastMesh = null;
      let lastTex = '__none__';

      const drawItem = (item) => {
        const mesh = this.meshes[item.mesh];
        if (mesh !== lastMesh) {
          this._bindMeshFull(mesh);
          lastMesh = mesh;
        }
        if (item.noCull) gl.disable(gl.CULL_FACE);
        else gl.enable(gl.CULL_FACE);

        if (item.tex && this.textures[item.tex]) {
          if (lastTex !== item.tex) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, this.textures[item.tex]);
            lastTex = item.tex;
          }
          gl.uniform1f(this.uMain.uUseTex, 1.0);
        } else {
          gl.uniform1f(this.uMain.uUseTex, 0.0);
        }

        if (item.matrix) {
          gl.uniformMatrix4fv(this.uMain.uModel, false, item.matrix);
        } else {
          Mat4.trs(this.tmpMat, item.pos || [0,0,0], item.rot || [0,0,0], item.scale || [1,1,1]);
          gl.uniformMatrix4fv(this.uMain.uModel, false, this.tmpMat);
        }

        const c = item.color || [1, 1, 1];
        gl.uniform3f(this.uMain.uColor, c[0], c[1], c[2]);
        gl.uniform1f(this.uMain.uAlpha, item.alpha !== undefined ? item.alpha : 1.0);
        gl.uniform1f(this.uMain.uSpec, item.spec !== undefined ? item.spec : 0.14);
        gl.uniform1f(this.uMain.uGloss, item.gloss !== undefined ? item.gloss : 24.0);
        const e = item.emissive || [0, 0, 0];
        gl.uniform3f(this.uMain.uEmissive, e[0], e[1], e[2]);
        gl.uniform1f(this.uMain.uWind, item.wind || 0.0);
        const uvs = item.uvScale || [1, 1];
        gl.uniform2f(this.uMain.uUVScale, uvs[0], uvs[1]);
        const uvo = item.uvOffset || [0, 0];
        gl.uniform2f(this.uMain.uUVOffset, uvo[0], uvo[1]);
        gl.uniform1f(this.uMain.uReceiveShadow, item.receiveShadow === false ? 0.0 : 1.0);

        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
      };

      for (let i = 0; i < drawList.length; i++) {
        const it = drawList[i];
        if (it.alpha !== undefined && it.alpha < 0.99) {
          transparent.push(it);
        } else {
          drawItem(it);
        }
      }

      if (transparent.length) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (let i = 0; i < transparent.length; i++) drawItem(transparent[i]);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      gl.enable(gl.CULL_FACE);
    }
  }

  global.Vec3 = Vec3;
  global.Mat4 = Mat4;
  global.Engine3D = Engine3D;
})(window);
