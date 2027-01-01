import { useEffect, useRef } from 'react';
import './SoftAurora.css';

function hexToVec3(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255
  ];
}

const vertexShaderSource = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = (position + 1.0) * 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShaderSource = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec2 uMouse;

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution.xy;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= uResolution.x / uResolution.y;

  float t = uTime * 0.5;
  
  // Wave layers
  float w1 = sin(p.x * 2.5 + t + sin(p.y * 3.0 + t * 0.8)) * 0.5 + 0.5;
  float w2 = cos(p.x * 3.5 - t * 0.7 + sin(p.y * 2.0 - t)) * 0.5 + 0.5;
  float w3 = sin(length(p - uMouse) * 4.0 - t * 1.5) * 0.5 + 0.5;

  float intensity = (w1 * 0.5 + w2 * 0.3 + w3 * 0.2);
  intensity = pow(intensity, 1.8) * 1.2;

  vec3 col = mix(uColor1, uColor2, sin(t * 0.4 + uv.x) * 0.5 + 0.5);
  col = mix(vec3(0.04, 0.04, 0.08), col, intensity * 0.85);

  gl_FragColor = vec4(col, 0.85);
}
`;

export default function SoftAurora({
  color1 = '#7940ec',
  color2 = '#00f2ff',
  speed = 0.6,
  enableMouseInteraction = true,
  className = ''
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    container.appendChild(canvas);

    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return;

    // Create Shaders
    const createShader = (type, source) => {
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

    const vert = createShader(gl.VERTEX_SHADER, vertexShaderSource);
    const frag = createShader(gl.FRAGMENT_SHADER, fragmentShaderSource);
    const program = gl.createProgram();
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);

    // Quad Buffer
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'position');
    const timeLoc = gl.getUniformLocation(program, 'uTime');
    const resLoc = gl.getUniformLocation(program, 'uResolution');
    const c1Loc = gl.getUniformLocation(program, 'uColor1');
    const c2Loc = gl.getUniformLocation(program, 'uColor2');
    const mouseLoc = gl.getUniformLocation(program, 'uMouse');

    let width = (canvas.width = container.offsetWidth || window.innerWidth);
    let height = (canvas.height = container.offsetHeight || window.innerHeight);

    const resize = () => {
      if (!container || !canvas) return;
      width = canvas.width = container.offsetWidth || window.innerWidth;
      height = canvas.height = container.offsetHeight || window.innerHeight;
      gl.viewport(0, 0, width, height);
    };

    window.addEventListener('resize', resize);
    resize();

    let mouseX = 0;
    let mouseY = 0;

    const handleMouseMove = (e) => {
      if (!enableMouseInteraction) return;
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / width) * 2 - 1;
      mouseY = -(((e.clientY - rect.top) / height) * 2 - 1);
    };

    window.addEventListener('mousemove', handleMouseMove);

    const c1 = hexToVec3(color1);
    const c2 = hexToVec3(color2);

    let startTime = performance.now();
    let animId;

    const render = () => {
      const elapsed = ((performance.now() - startTime) / 1000) * speed;

      gl.useProgram(program);
      gl.enableVertexAttribArray(posLoc);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(resLoc, width, height);
      gl.uniform3fv(c1Loc, c1);
      gl.uniform3fv(c2Loc, c2);
      gl.uniform2f(mouseLoc, mouseX, mouseY);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, [color1, color2, speed, enableMouseInteraction]);

  return <div ref={containerRef} className={`soft-aurora-container ${className}`} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} />;
}
