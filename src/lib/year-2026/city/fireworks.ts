import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
  Vector4,
} from "three";

import type { SharedUniforms } from "@/lib/year-2026/city/materials";
import { seededRandom } from "@/lib/year-2026/random";

/** How many shells the visitor can have in the air at once. */
const OWN_SHELLS = 4;
/** Points behind each spark, which draw its tail. */
const TAIL = 5;

/**
 * The last night of the year. Shells climb behind the towers of 2026, and again
 * around 2027. A click on the sky sends up one more.
 */
export function fireworks(shared: SharedUniforms, simple: boolean) {
  const shells = simple ? 7 : 13;
  const sparks = simple ? 80 : 150;
  const random = seededRandom(31);
  const directions: number[] = [];
  const marks: number[] = [];
  for (let shell = 0; shell < shells + OWN_SHELLS; shell += 1) {
    for (let spark = 0; spark < sparks; spark += 1) {
      // Even over the ball, so the burst is round from every side.
      const up = 1 - (2 * (spark + 0.5)) / sparks;
      const around = spark * 2.39996;
      const flat = Math.sqrt(1 - up * up);
      const force = 0.82 + random() * 0.18;
      const direction = [Math.cos(around) * flat * force, up * force, Math.sin(around) * flat * force];
      const seed = random();
      for (let tail = 0; tail < TAIL; tail += 1) {
        directions.push(...direction);
        marks.push(shell, tail / (TAIL - 1), seed);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(directions, 3));
  geometry.setAttribute("aMark", new Float32BufferAttribute(marks, 3));

  const own = Array.from({ length: OWN_SHELLS }, () => new Vector4(0, 0, 0, -100));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      ...shared,
      uScale: { value: 800 },
      uShow: { value: 0 },
      uFrom: { value: new Vector3() },
      uSpread: { value: new Vector3() },
      uOwn: { value: own },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aMark; // shell, how far back in the tail, seed
      uniform float uTime;
      uniform float uScale;
      uniform float uShow;
      uniform vec3 uFrom;
      uniform vec3 uSpread;
      uniform vec4 uOwn[${OWN_SHELLS}];
      varying vec3 vColor;
      float roll(float n) { return fract(sin(n * 91.345) * 47453.545); }
      void main() {
        float shell = aMark.x;
        float period = 3.6 + roll(shell) * 2.2;
        float clock = uTime / period + roll(shell + 7.0);
        float turn = floor(clock);
        float age = fract(clock) * period;
        float key = shell * 17.0 + turn * 3.7;
        vec3 high = uFrom + uSpread * (vec3(roll(key), roll(key + 1.0), roll(key + 2.0)) - 0.5);
        float show = uShow;
        if (shell >= ${shells}.0) {
          int slot = int(shell) - ${shells};
          for (int index = 0; index < ${OWN_SHELLS}; index += 1) {
            if (index != slot) continue;
            high = uOwn[index].xyz;
            age = uTime - uOwn[index].w;
            key = uOwn[index].w * 3.1 + 5.0;
          }
          show = 1.0;
        }

        float climb = 0.85;
        float open = age - climb - aMark.y * 0.2;
        float size = 34.0 + roll(key + 4.0) * 28.0;
        vec3 place;
        float light;
        if (age < climb) {
          // On the way up only a thin line of points can be seen.
          float up = clamp(age / climb - aMark.y * 0.14, 0.0, 1.0);
          place = high - vec3(0.0, 72.0 * (1.0 - up) * (1.0 - up), 0.0);
          light = step(aMark.z, 0.05) * (1.0 - aMark.y) * 0.8 * step(0.0, age);
        } else {
          float t = max(open, 0.0);
          float reach = 1.0 - exp(-t * 2.3);
          place = high + position * size * reach - vec3(0.0, 4.4 * t * t, 0.0);
          float life = 2.1 + aMark.z * 0.7;
          light = pow(max(0.0, 1.0 - t / life), 1.6) * (1.0 - aMark.y * 0.82);
          // The last embers crackle.
          light *= mix(1.0, step(0.45, fract(aMark.z * 31.0 + uTime * 9.0)), smoothstep(0.9, 1.7, t));
          light += exp(-t * 16.0) * 0.5;
        }

        float pick = roll(key + 9.0);
        vec3 color = pick < 0.36 ? vec3(0.32, 1.9, 1.7) : pick < 0.7 ? vec3(2.2, 1.2, 0.42) : vec3(2.1, 0.55, 1.25);
        // Half of the shells change colour from the heart outwards.
        color = mix(color, vec3(2.0, 1.8, 1.6), step(0.5, fract(aMark.z * 7.0)) * step(0.5, roll(key + 12.0)) * 0.7);
        vColor = color * light * show;
        vec4 view = viewMatrix * vec4(place, 1.0);
        gl_PointSize = clamp(uScale * (2.9 - aMark.y * 1.5) / -view.z, 1.0, 11.0) * step(0.004, light * show);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPower;
      varying vec3 vColor;
      void main() {
        float dot = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(min(vColor, vec3(4.0)) * dot * uPower, 1.0);
      }
    `,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;

  let next = 0;
  return {
    points,
    uniforms: material.uniforms,
    /** A shell of the visitor's own, that opens at this place. */
    launch: ({ x, y, z }: Vector3, time: number) => {
      own[next].set(x, y, z, time);
      next = (next + 1) % OWN_SHELLS;
    },
    update: (progress: number) => {
      const start = progress < 3;
      material.uniforms.uFrom.value.set(0, start ? 124 : 132, start ? -190 : -1660);
      material.uniforms.uSpread.value.set(start ? 330 : 360, start ? 88 : 60, 90);
      const show = start ? 1 - Math.min(1, Math.max(0, (progress - 0.35) / 0.25)) : Math.min(1, Math.max(0, (progress - 8.1) / 0.3)) * 0.55;
      material.uniforms.uShow.value = show;
      points.visible = progress < 1 || progress > 7.9;
    },
  };
}
