"use client";

import { useEffect, useRef } from "react";

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  vec2 uv = a_pos * 0.5 + 0.5;
  v_uv = vec2(uv.x, 1.0 - uv.y);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision mediump float;
in vec2 v_uv;
out vec4 frag;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_hover;
uniform float u_dark;
uniform float u_press;
uniform vec2 u_pressAt;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = v_uv;
  vec2 from = uv - u_pressAt;
  float dist = length(from);
  float ripple = sin(dist * 34.0 - u_time * 5.0) * exp(-dist * 6.5) * u_press;
  vec2 suv = uv + from * ripple * 0.02;

  float edge = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
  float fresnel = pow(smoothstep(0.08, 0.0, edge), 1.6);
  float hairline = smoothstep(0.018, 0.0, edge);
  vec3 ice = vec3(0.729, 0.902, 0.992);
  float plaque = smoothstep(0.30, 0.14, uv.x) * smoothstep(0.16, 0.05, uv.y);

  vec2 coneAt = uv - vec2(0.5, 0.0);
  float cone = exp(-dot(coneAt * vec2(1.7, 2.6), coneAt * vec2(1.7, 2.6)));

  vec2 lit = uv - u_pointer;
  float spec = exp(-dot(lit, lit) * 22.0) * u_hover * (1.0 - plaque);

  float plinth = exp(-pow((uv.x - 0.5) * 3.3, 2.0) - pow((uv.y - 0.9) * 7.5, 2.0));

  vec2 ruv = suv * vec2(11.0, 1.2);
  float col = floor(ruv.x);
  float shift = hash(vec2(col, 2.0));
  float y = fract(ruv.y + shift * 4.0 + u_time * (0.28 + shift * 0.45));
  float streak = smoothstep(0.0, 0.015, y) * smoothstep(0.12, 0.02, y);
  float lane = smoothstep(0.045, 0.0, abs(fract(ruv.x + shift) - 0.5));
  float rain = streak * lane * step(0.55, shift);
  vec2 cell = floor(suv * vec2(4.5, 6.0) + vec2(shift, hash(vec2(col, 9.0))));
  vec2 local = fract(suv * vec2(4.5, 6.0) + hash(cell) * 0.35);
  float seed = hash(cell + 4.2);
  vec2 dropAt = vec2(hash(cell + 1.7), fract(seed + u_time * (0.05 + seed * 0.08)));
  float drop = smoothstep(0.07, 0.0, length(local - dropAt)) * step(0.82, seed);
  rain = clamp(rain + drop * 0.85, 0.0, 1.0) * u_dark * (1.0 - plaque);

  float wave = sin(uv.x * 34.0 + sin(uv.y * 18.0 + u_time * 0.7) + u_time * 0.55);
  float ribbon = smoothstep(0.86, 0.98, wave) * (1.0 - u_dark);

  float motes = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    vec2 seed2 = vec2(hash(vec2(fi, 3.0)), hash(vec2(fi, 8.0)));
    vec2 pos = vec2(
      fract(seed2.x + u_time * 0.018 * (0.45 + seed2.y)),
      fract(seed2.y - u_time * 0.028)
    );
    vec2 away = pos - u_pointer;
    float awayLen = max(length(away), 0.001);
    pos += (away / awayLen) * u_hover * 0.035;
    motes += smoothstep(0.0045, 0.0, length(uv - pos));
  }
  motes *= (1.0 - u_dark) * (1.0 - plaque);

  vec3 darkCol = vec3(0.55, 0.82, 0.98) * fresnel;
  darkCol += vec3(0.42, 0.76, 0.98) * cone * 0.85;
  darkCol += vec3(0.85, 0.95, 1.0) * spec;
  darkCol += vec3(0.45, 0.78, 0.98) * plinth;
  darkCol += vec3(0.75, 0.91, 1.0) * rain;
  float darkA = clamp(fresnel * 0.55 + cone * 0.22 + spec * 0.35 + plinth * 0.42 + rain * 0.5, 0.0, 0.78);

  vec3 lightCol = mix(vec3(1.0), ice, hairline);
  lightCol += ice * ribbon;
  lightCol += vec3(0.9, 0.97, 1.0) * motes;
  lightCol += ice * plinth;
  lightCol += vec3(1.0) * spec * 0.35;
  float lightA = clamp(hairline * 0.85 + ribbon * 0.22 + motes * 0.9 + plinth * 0.22 + spec * 0.18, 0.0, 0.7);

  frag = vec4(mix(lightCol, darkCol, u_dark), mix(lightA, darkA, u_dark));
}
`;

function shader(gl: WebGL2RenderingContext, type: number, source: string) {
  const node = gl.createShader(type);
  if (!node) return null;
  gl.shaderSource(node, source);
  gl.compileShader(node);
  if (!gl.getShaderParameter(node, gl.COMPILE_STATUS)) {
    gl.deleteShader(node);
    return null;
  }
  return node;
}

function allowGlass() {
  return (
    window.matchMedia("(pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !window.matchMedia("(max-width: 767px)").matches
  );
}

/**
 * 柜面玻璃。人物图先画出来，这一层在桌面精细指针上才启动，
 * 离开视口或切到后台就停掉动画帧。没有上下文时保持透明，柜身仍用 CSS。
 */
export function VitrineGlass() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !allowGlass()) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vs = shader(gl, gl.VERTEX_SHADER, VERT);
    const fs = shader(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, "a_pos");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(program);

    const timeLoc = gl.getUniformLocation(program, "u_time");
    const pointerLoc = gl.getUniformLocation(program, "u_pointer");
    const hoverLoc = gl.getUniformLocation(program, "u_hover");
    const darkLoc = gl.getUniformLocation(program, "u_dark");
    const pressLoc = gl.getUniformLocation(program, "u_press");
    const pressAtLoc = gl.getUniformLocation(program, "u_pressAt");

    const pointer = { x: 0.5, y: 0.18, hover: 0, press: 0, px: 0.5, py: 0.2 };
    const aim = { x: 0.5, y: 0.18, hover: 0 };
    let paraX = 0;
    let paraY = 0;
    let raf = 0;
    let running = false;
    let seen = false;
    let visible = document.visibilityState === "visible";
    const started = performance.now();

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.floor(rect.width * dpr));
      const height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (now: number) => {
      pointer.x += (aim.x - pointer.x) * 0.12;
      pointer.y += (aim.y - pointer.y) * 0.12;
      pointer.hover += (aim.hover - pointer.hover) * 0.12;
      pointer.press *= 0.94;
      const dark = document.documentElement.classList.contains("dark") ? 1 : 0;
      paraX += ((pointer.x - 0.5) * pointer.hover - paraX) * 0.08;
      paraY += ((pointer.y - 0.35) * pointer.hover - paraY) * 0.08;
      host.style.setProperty("--para-x", paraX.toFixed(4));
      host.style.setProperty("--para-y", paraY.toFixed(4));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(timeLoc, (now - started) * 0.001);
      gl.uniform2f(pointerLoc, pointer.x, pointer.y);
      gl.uniform1f(hoverLoc, pointer.hover);
      gl.uniform1f(darkLoc, dark);
      gl.uniform1f(pressLoc, pointer.press);
      gl.uniform2f(pressAtLoc, pointer.px, pointer.py);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const tick = (now: number) => {
      if (!running) return;
      draw(now);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || !seen || !visible) return;
      running = true;
      raf = requestAnimationFrame(tick);
      host.classList.add("is-glass");
      canvas.classList.add("is-live");
    };

    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const local = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return { x: 0.5, y: 0.2 };
      return {
        x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
        y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
      };
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const next = local(event);
      aim.x = next.x;
      aim.y = next.y;
      aim.hover = 1;
    };
    const onLeave = () => {
      aim.hover = 0;
      aim.x = 0.5;
      aim.y = 0.16;
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const next = local(event);
      pointer.px = next.x;
      pointer.py = next.y;
      pointer.press = 1;
    };

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      if (visible) start();
      else stop();
    };

    const look = new IntersectionObserver(([entry]) => {
      seen = Boolean(entry?.isIntersecting);
      if (seen) start();
      else stop();
    });
    const box = new ResizeObserver(() => resize());

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);
    document.addEventListener("visibilitychange", onVisibility);
    look.observe(host);
    box.observe(host);
    resize();

    return () => {
      stop();
      look.disconnect();
      box.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVisibility);
      host.classList.remove("is-glass");
      host.style.removeProperty("--para-x");
      host.style.removeProperty("--para-y");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={canvasRef} className="vitrine-glass" aria-hidden />;
}
