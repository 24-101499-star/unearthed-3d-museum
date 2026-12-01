import * as THREE from 'three';

/**
 * Procedural sky dome: horizon-to-zenith gradient, a soft sun glow in the same
 * direction as the shadow-casting light, and slow drifting clouds (cheap fbm noise
 * in the fragment shader). One draw call, no textures, unaffected by fog. The fog
 * colour matches the horizon so the forest fades into the sky.
 */
export function createSky(sunDirection) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: sunDirection.clone().normalize() },
      uZenith: { value: new THREE.Color(0x3f6f98) },
      uHorizon: { value: new THREE.Color(0xa9b8a6) },
      uGround: { value: new THREE.Color(0x56634f) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;          // always at the far plane
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSun, uZenith, uHorizon, uGround;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
      }
      float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h > 0.0 ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(uHorizon, uGround, clamp(-h * 4.0, 0.0, 1.0));
        float sun = max(dot(d, uSun), 0.0);
        col += vec3(1.0, 0.92, 0.75) * (pow(sun, 600.0) * 1.6 + pow(sun, 24.0) * 0.28);
        if (h > 0.02) {
          vec2 uv = d.xz / (h + 0.15) * 1.6 + vec2(uTime * 0.006, uTime * 0.002);
          float c = smoothstep(0.48, 0.78, fbm(uv));
          vec3 cloud = mix(vec3(0.86, 0.88, 0.84), vec3(1.0, 0.97, 0.9), pow(sun, 6.0));
          col = mix(col, cloud, c * smoothstep(0.02, 0.25, h) * 0.85);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(250, 32, 16), material);
  mesh.name = 'sky';
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh;
}
