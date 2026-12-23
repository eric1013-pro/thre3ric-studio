// WebGL로 종이 그물을 그린다. 그림자 지도를 한 번 그린 뒤 바닥, 종이 순서로 그린다. 라이브러리를 쓰지 않는다.
(root => {
  const SHADOW = 2048;
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  function look(eye, at, up) {
    const z = unit(sub(eye, at)), x = unit(cross(up, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }
  const lens = (fov, k, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / k, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  const box = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]);

  const LIT = `
    uniform sampler2D shade; uniform mat4 lamp;
    float deep(vec2 p) { vec4 c = texture2D(shade, p); return dot(c, vec4(1., 1./255., 1./65025., 1./16581375.)); }
    float lit(vec3 p, float bias, float soft) {
      vec4 q = lamp * vec4(p, 1.); vec3 s = q.xyz * .5 + .5;
      if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) return 1.;
      float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283, sum = 0.;
      for (int i = 0; i < 12; i++) {
        float f = float(i), r = sqrt((f + .5) / 12.) * soft, g = f * 2.39996 + a;
        sum += deep(s.xy + vec2(cos(g), sin(g)) * r / ${SHADOW}.) + bias < s.z ? 0. : 1.;
      }
      return sum / 12.;
    }`;
  const SRC = {
    depth: [`attribute vec3 pos; uniform mat4 lamp; varying float z; void main() { gl_Position = lamp * vec4(pos, 1.); z = gl_Position.z * .5 + .5; }`,
      `precision highp float; varying float z; void main() { vec4 e = fract(z * vec4(1., 255., 65025., 16581375.)); gl_FragColor = e - e.yzww * vec4(1./255., 1./255., 1./255., 0.); }`],
    paper: [`attribute vec3 pos, normal; attribute vec2 uv; uniform mat4 cam; varying vec3 P, N; varying vec2 U;
      void main() { P = pos; N = normal; U = uv + .5; gl_Position = cam * vec4(pos, 1.); }`,
      `precision highp float; varying vec3 P, N; varying vec2 U;
      uniform sampler2D skin, crease, ink; uniform float inked, turn; uniform vec3 sun, eye;${LIT}
      void main() {
        bool up = gl_FrontFacing == (turn > .5);
        vec3 v = normalize(eye - P), n = normalize(N); if (dot(n, v) < 0.) n = -n;
        vec2 t = vec2((clamp(U.x, .002, .998) + (up ? 0. : 1.)) * .5, clamp(U.y, .002, .998));
        vec3 c = texture2D(skin, t).rgb; vec4 k = texture2D(ink, t); c = mix(c, k.rgb / max(k.a, .001), k.a * inked);
        vec4 m = texture2D(crease, U);
        float d = dot(n, sun), s = lit(P + n * sign(d) * .0022, .0009, 3.2);
        float sky = .53 + .15 * n.z + .05 * dot(n, v);
        float glow = d > 0. ? d * s : -d * .2 * s;
        vec3 o = c * (sky + .40 * glow) * (1. - .46 * m.r) + m.g * .2 * (.4 + .6 * s);
        o += .05 * s * pow(max(dot(n, normalize(sun + v)), 0.), 18.);
        gl_FragColor = vec4(o, 1.);
      }`],
    ground: [`attribute vec3 pos; uniform mat4 cam; varying vec3 P; void main() { P = pos; gl_Position = cam * vec4(pos, 1.); }`,
      `precision highp float; varying vec3 P; uniform float mat, px; uniform vec3 tint, trim, eye;${LIT}
      float grid(vec2 p, float step, float w) { vec2 g = abs(fract(p / step + .5) - .5) * step; return smoothstep(w * 1.6, w * .4, min(g.x, g.y)); }
      void main() {
        // 모눈이 그려진 재단 매트. 모서리는 둥글다
        float s = lit(P, .0006, 7.), w = length(eye - P) * px, round = .07;
        vec2 q = abs(P.xy) - mat + round; float r = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - round;
        float inside = 1. - smoothstep(-w, w, r), field = smoothstep(-.035, -.045, r);
        float line = max(grid(P.xy, .1, max(.0012, w * .7)) * .30, grid(P.xy, .5, max(.0022, w * .9)) * .62) * field;
        line = max(line, smoothstep(.0022 + w, .0008, abs(r + .04)) * .75);
        vec3 c = mix(tint, trim, line) * (.62 + .38 * s) * (1.04 - .10 * length(P.xy) / mat);
        float fall = (1. - s) * .30 * exp(-max(r, 0.) * 3.);
        float rim = .34 * exp(-max(r, 0.) * 15.);
        float a = mix(max(fall, rim), 1., inside);
        gl_FragColor = vec4(c * inside, a);
      }`],
    decal: [`attribute vec3 pos; attribute vec2 uv; uniform mat4 cam; varying vec2 U; void main() { U = uv; gl_Position = cam * vec4(pos, 1.); }`,
      `precision mediump float; varying vec2 U; uniform sampler2D skin; uniform float inked; void main() { vec4 c = texture2D(skin, U); gl_FragColor = c * inked; }`]
  };

  root.Ori.gl = canvas => {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    let prog, buf, shadow, tex, lost = false;
    const images = {};

    function setup() {
      prog = {}; buf = {}; tex = {};
      for (const [name, src] of Object.entries(SRC)) {
        const p = gl.createProgram();
        src.forEach((s, i) => {
          const h = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
          gl.shaderSource(h, s); gl.compileShader(h);
          if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + gl.getShaderInfoLog(h));
          gl.attachShader(p, h);
        });
        gl.linkProgram(p);
        const a = {}, u = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
        prog[name] = { p, a, u };
      }
      for (const n of ['pos', 'normal', 'uv', 'index', 'floor', 'decal', 'decalUv']) buf[n] = gl.createBuffer();
      const map = gl.createTexture(), rb = gl.createRenderbuffer(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHADOW, SHADOW, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHADOW, SHADOW);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      shadow = { map, fb };
      for (const [k, v] of Object.entries(images)) upload(k, v);
    }
    function upload(name, image) {
      const t = tex[name] ??= gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      const ext = gl.getExtension('EXT_texture_filter_anisotropic');
      if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    function image(name, source) { images[name] = source; if (!lost) upload(name, source); }
    const feed = (name, data, kind = gl.ARRAY_BUFFER) => { gl.bindBuffer(kind, buf[name]); gl.bufferData(kind, data, gl.DYNAMIC_DRAW); };
    const attr = (p, name, from, size) => { if (p.a[name] == null) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf[from]); gl.enableVertexAttribArray(p.a[name]); gl.vertexAttribPointer(p.a[name], size, gl.FLOAT, false, 0, 0); };
    const bind = (p, name, t, unit) => { if (!p.u[name]) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[name], unit); };
    const use = name => { const p = prog[name]; for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i); gl.useProgram(p.p); return p; };

    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { lost = false; setup(); api.onrestore?.(); });

    // s: mesh(pos, normal, uv, index), eye, at, fov, sun, reach(그림자 범위), up(처음에 색면이 위였는가), ink, floor{mat,tint,trim}, under
    function draw(s) {
      if (lost || !tex.skin || !tex.crease || !tex.ink) return;
      const { mesh, eye, at, sun } = s, W = canvas.width, H = canvas.height;
      const lamp = mul(box(s.reach, .1, 8), look(at.map((v, i) => v + sun[i] * 4), at, Math.abs(sun[2]) > .95 ? [0, 1, 0] : [0, 0, 1]));
      const cam = mul(lens(s.fov, W / H, .05, 30), look(eye, at, [0, 0, 1]));
      feed('pos', mesh.pos); feed('normal', mesh.normal); feed('uv', mesh.uv); feed('index', mesh.index, gl.ELEMENT_ARRAY_BUFFER);
      gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);

      let p = use('depth');
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fb); gl.viewport(0, 0, SHADOW, SHADOW); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(p.u.lamp, false, lamp); attr(p, 'pos', 'pos', 3); gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (s.floor && eye[2] > 0) {
        p = use('ground'); const r = s.floor.mat * 2;
        feed('floor', new Float32Array([-r, -r, -.002, r, -r, -.002, r, r, -.002, -r, -r, -.002, r, r, -.002, -r, r, -.002]));
        gl.uniformMatrix4fv(p.u.cam, false, cam); gl.uniformMatrix4fv(p.u.lamp, false, lamp); gl.uniform1f(p.u.mat, s.floor.mat); gl.uniform1f(p.u.px, s.fov / H); gl.uniform3fv(p.u.eye, eye);
        gl.uniform3fv(p.u.tint, s.floor.tint); gl.uniform3fv(p.u.trim, s.floor.trim); bind(p, 'shade', shadow.map, 0); attr(p, 'pos', 'floor', 3);
        gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true);
      }
      if (s.under && tex.under) {
        p = use('decal'); feed('decal', s.under.pos); feed('decalUv', new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]));
        gl.uniformMatrix4fv(p.u.cam, false, cam); gl.uniform1f(p.u.inked, s.under.alpha); bind(p, 'skin', tex.under, 0); attr(p, 'pos', 'decal', 3); attr(p, 'uv', 'decalUv', 2);
        gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true);
      }
      p = use('paper');
      gl.uniformMatrix4fv(p.u.cam, false, cam); gl.uniformMatrix4fv(p.u.lamp, false, lamp); gl.uniform3fv(p.u.sun, sun); gl.uniform3fv(p.u.eye, eye);
      gl.uniform1f(p.u.turn, s.up ? 0 : 1); gl.uniform1f(p.u.inked, s.ink ?? 0);
      bind(p, 'skin', tex.skin, 0); bind(p, 'crease', tex.crease, 1); bind(p, 'ink', tex.ink, 2); bind(p, 'shade', shadow.map, 3);
      attr(p, 'pos', 'pos', 3); attr(p, 'normal', 'normal', 3); attr(p, 'uv', 'uv', 2);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.index); gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
    }

    const api = { image, draw, unit, onrestore: null };
    setup();
    return api;
  };
})(globalThis);
