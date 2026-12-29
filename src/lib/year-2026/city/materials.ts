import {
  AdditiveBlending,
  BackSide,
  Color,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from "three";

import { FALL_LENGTH, FALL_REACH } from "@/lib/year-2026/city/live";
import { SITE } from "@/lib/year-2026/city/plan";

/** Values every shader of the city reads. The same objects are shared by all. */
export function createSharedUniforms() {
  return {
    uTime: { value: 0 },
    uFog: { value: 0.003 },
    uDawn: { value: 0 },
    uPower: { value: 0 },
    uSun: { value: new Vector3(0, 0, -1) },
  } satisfies Record<string, IUniform>;
}
export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

const HASH = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
`;

/** The sky colour also colours the fog, so the city melts into the horizon. */
const SKY = /* glsl */ `
  uniform float uDawn;
  uniform vec3 uSun;
  vec3 skyColor(vec3 dir) {
    float h = max(dir.y, 0.0);
    vec3 night = mix(vec3(0.012, 0.026, 0.06), vec3(0.002, 0.005, 0.016), smoothstep(0.0, 0.42, h));
    // City light on the haze: warm on one side, cold on the other.
    float side = smoothstep(-0.85, 0.85, dir.x);
    night += mix(vec3(0.2, 0.055, 0.1), vec3(0.0, 0.085, 0.13), side) * exp(-h * 8.0);
    night += vec3(0.05, 0.03, 0.12) * exp(-h * 3.2) * 0.5;
    vec3 dawn = mix(vec3(0.92, 0.36, 0.17), vec3(0.55, 0.22, 0.34), smoothstep(0.0, 0.17, h));
    dawn = mix(dawn, vec3(0.09, 0.13, 0.34), smoothstep(0.1, 0.55, h));
    float toSun = max(dot(normalize(dir), normalize(uSun)), 0.0);
    dawn += vec3(0.5, 0.3, 0.14) * pow(toSun, 9.0) + vec3(0.7, 0.42, 0.2) * pow(toSun, 120.0);
    return mix(night, dawn, uDawn);
  }
`;

const FOG = /* glsl */ `
  uniform float uFog;
  vec3 withFog(vec3 color, vec3 world) {
    vec3 ray = world - cameraPosition;
    float reach = length(ray) * uFog;
    float amount = 1.0 - exp(-reach * reach);
    vec3 dir = normalize(ray);
    vec3 result = mix(color, skyColor(vec3(dir.x, max(dir.y, 0.0) * 0.4, dir.z)), amount);
    // One runaway pixel is enough for the bloom to flash across the screen.
    return clamp(result, 0.0, 6.0);
  }
`;

export function skyMaterial(shared: SharedUniforms) {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform float uTime;
      ${HASH}
      ${SKY}
      void main() {
        vec3 dir = normalize(vDir);
        vec3 color = skyColor(dir);
        float toSun = max(dot(dir, normalize(uSun)), 0.0);
        color += vec3(9.0, 5.2, 2.4) * smoothstep(0.99925, 0.9995, toSun) * uDawn;
        float cloud = noise(vec2(dir.x * 5.0 + uTime * 0.01, dir.y * 26.0));
        color *= 1.0 + (cloud - 0.5) * 0.5 * smoothstep(0.0, 0.1, dir.y) * (0.25 + uDawn);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/** Offices at night. Every window comes from the shader, none from a texture. */
export function facadeMaterial(shared: SharedUniforms) {
  return new ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      attribute vec3 aSize;
      attribute float aSeed;
      varying vec2 vWall;
      varying vec3 vWorld;
      flat varying vec3 vFace;
      flat varying float vSeed;
      varying float vTop;
      flat varying vec2 vHome;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vFace = normal;
        vSeed = aSeed;
        vTop = aSize.y - position.y * aSize.y;
        vHome = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        vec3 local = position * aSize;
        local.y += instanceMatrix[3][1];
        vWall = abs(normal.x) > 0.5 ? vec2(local.z, local.y) : vec2(local.x, local.y);
        if (abs(normal.y) > 0.5) vWall = local.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vWall;
      varying vec3 vWorld;
      flat varying vec3 vFace;
      flat varying float vSeed;
      varying float vTop;
      flat varying vec2 vHome;
      ${HASH}
      ${SKY}
      ${FOG}
      void main() {
        vec3 color = mix(vec3(0.008, 0.014, 0.026), vec3(0.018, 0.022, 0.04), vSeed);
        float power = smoothstep(0.0, 0.25, uPower * 1.5 - length(vHome) / 420.0 - vSeed * 0.3);

        if (abs(vFace.y) > 0.5) {
          color *= 0.7;
        } else {
          float kind = fract(vSeed * 19.7);
          vec2 cell = vec2(mix(1.1, 2.1, fract(vSeed * 7.3)), mix(1.5, 2.3, fract(vSeed * 3.7)));
          vec2 margin = vec2(0.14, 0.24);
          if (kind > 0.66) { // Glass floors from edge to edge.
            cell.x *= 2.6;
            margin = vec2(0.02, 0.3);
          } else if (kind > 0.4) { // Tall slots between fins.
            cell = vec2(1.05, 3.4);
            margin = vec2(0.27, 0.07);
          }
          vec2 grid = vWall / cell;
          vec2 id = floor(grid) + floor(vSeed * 97.0) + floor(vFace.xz * 13.0 + 0.5);
          vec2 at = fract(grid);
          vec2 soft = fwidth(grid);
          vec2 inside = smoothstep(margin - soft, margin + soft, at)
            * smoothstep(margin - soft, margin + soft, 1.0 - at);
          float pane = inside.x * inside.y;
          float quiet = mix(0.45, 0.86, fract(vSeed * 11.1));
          float roll = hash(id);
          float floorOn = step(0.93, hash(vec2(id.y, vSeed * 31.0)));
          float lit = max(step(quiet, roll), floorOn);
          lit *= 1.0 - 0.8 * step(0.985, hash(id + floor(uTime * 0.35)));
          vec3 warm = vec3(1.0, 0.56, 0.22);
          vec3 cool = vec3(0.34, 0.78, 1.0);
          vec3 tint = mix(warm, cool, step(0.62, fract(vSeed * 5.9)));
          tint = mix(tint, vec3(1.0, 0.92, 0.8), 0.45 * hash(id + 3.0));
          float level = 0.35 + 1.5 * hash(id + 9.0) * hash(id + 5.0);
          float far = smoothstep(0.35, 1.1, max(soft.x, soft.y));
          float share = mix(pane * lit * level, (1.0 - quiet) * 0.36, far);
          color += tint * share * power * mix(1.0, 0.3, uDawn);
          color += vec3(0.004, 0.008, 0.014) * pane * (1.0 - lit);
          // The glass mirrors the sky and the glow of the streets.
          vec3 look = normalize(vWorld - cameraPosition);
          vec3 bounce = reflect(look, vFace);
          float sheen = pow(max(0.0, 1.0 - abs(dot(look, vFace))), 3.0);
          color += skyColor(vec3(bounce.x, abs(bounce.y) * 0.6, bounce.z)) * (0.1 + 0.9 * sheen) * mix(0.35, 1.0, pane);
          // Shops on the ground floor.
          if (vWorld.y < 3.6) {
            float shop = floor(vWall.x / 4.2);
            float pick = hash(vec2(shop, vSeed * 71.0));
            vec2 spot = vec2(fract(vWall.x / 4.2), vWorld.y / 3.6);
            float near = 1.0 - smoothstep(0.015, 0.09, fwidth(vWall.x / 4.2));
            vec3 sale = pick > 0.72 ? vec3(1.0, 0.24, 0.5) : pick > 0.5 ? vec3(0.1, 0.85, 0.8) : vec3(1.0, 0.62, 0.28);
            vec2 door = smoothstep(vec2(0.04, 0.08), vec2(0.06, 0.11), spot)
              * smoothstep(vec2(0.04, 0.08), vec2(0.06, 0.11), 1.0 - spot);
            // A lit sign over a window, with frames, shelves and someone inside.
            float board = smoothstep(0.74, 0.76, spot.y);
            float frame = step(0.012, abs(spot.x - mix(0.32, 0.68, step(0.5, fract(pick * 9.0)))));
            float gap = step(0.022, abs(spot.y - 0.735));
            float shelf = step(0.016, abs(fract(spot.y * 5.0) - 0.5) * 0.4) + step(0.5, fract(pick * 13.0));
            vec2 person = (spot - vec2(0.2 + 0.6 * fract(pick * 31.0), 0.28)) * vec2(9.0, 3.6);
            float someone = smoothstep(0.8, 1.05, length(person)) * smoothstep(0.7, 1.0, length((spot - vec2(0.2 + 0.6 * fract(pick * 31.0), 0.62)) * vec2(17.0, 14.0)));
            vec3 inside = mix(sale, vec3(1.0, 0.8, 0.55), 0.62) * mix(0.22, 0.85, smoothstep(0.0, 0.75, spot.y));
            inside *= mix(1.0, mix(0.5, 1.0, min(shelf, 1.0)) * mix(0.2, 1.0, someone), near);
            vec3 shopfront = mix(inside, sale * 1.15, board) * mix(1.0, frame * gap, near);
            color = mix(color * 0.4, shopfront * (0.6 + 0.4 * pick), door.x * door.y * step(0.2, pick) * power * (1.0 - uDawn));
          }
          float edge = smoothstep(0.55, 0.1, vTop) * step(0.7, fract(vSeed * 17.0));
          color += mix(vec3(0.1, 1.2, 1.1), vec3(1.2, 0.3, 0.75), step(0.5, fract(vSeed * 23.0))) * edge * power;
        }
        color += vec3(0.012, 0.045, 0.055) * exp(-vWorld.y * 0.13) * uPower;
        color += vec3(0.16, 0.07, 0.05) * uDawn * (0.4 + 0.6 * step(0.5, vFace.y));
        gl_FragColor = vec4(withFog(color, vWorld), 1.0);
      }
    `,
  });
}

/** Plain painted things: roof rooms, masts, lamp posts, cranes. They fade into the haze like the rest. */
export function solidMaterial(shared: SharedUniforms, color: number) {
  return new ShaderMaterial({
    uniforms: { ...shared, uColor: { value: new Color(color) } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vSide;
      void main() {
        vec4 local = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
        #endif
        vec4 world = modelMatrix * local;
        vWorld = world.xyz;
        vSide = normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying vec3 vWorld;
      varying vec3 vSide;
      ${SKY}
      ${FOG}
      void main() {
        float light = 0.55 + 0.45 * max(vSide.y, 0.0) + 0.2 * vSide.x;
        vec3 color = uColor * light * mix(vec3(1.0), vec3(3.2, 2.1, 1.9), uDawn);
        gl_FragColor = vec4(withFog(color, vWorld), 1.0);
      }
    `,
  });
}

/** The towers that spell a year: glass floors that light up from the ground. */
export function digitMaterial(
  shared: SharedUniforms,
  { height, finished }: { height: number; finished: boolean },
) {
  return new ShaderMaterial({
    uniforms: { ...shared, uHeight: { value: height }, uFinished: { value: finished ? 1 : 0 } },
    vertexShader: /* glsl */ `
      attribute float aOrder;
      varying vec3 vLocal;
      varying vec3 vWorld;
      varying vec3 vFace;
      varying float vOrder;
      void main() {
        vLocal = position;
        vFace = normal;
        vOrder = aOrder;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      uniform float uHeight;
      uniform float uFinished;
      varying vec3 vLocal;
      varying vec3 vWorld;
      varying vec3 vFace;
      varying float vOrder;
      ${HASH}
      ${SKY}
      ${FOG}
      void main() {
        vec3 face = normalize(vFace);
        float front = step(0.5, abs(face.z));
        float share = vLocal.y / uHeight;
        vec2 wall = front > 0.5 ? vLocal.xy : vec2(vLocal.z, vLocal.y);
        vec2 grid = wall / vec2(1.55, 2.0);
        float slab = 1.0 - front;
        if (abs(face.y) > 0.75) grid = vec2(vLocal.x, vLocal.z) / vec2(2.4, 2.0);
        // Rounded, or the smallest drift between corners turns each window into noise.
        vec2 id = floor(grid) + floor(vOrder + 0.5) * 41.0 + front * 7.0;
        vec2 at = fract(grid);
        vec2 soft = fwidth(grid);
        vec2 margin = vec2(0.07, 0.17);
        vec2 inside = smoothstep(margin - soft, margin + soft, at) * smoothstep(margin - soft, margin + soft, 1.0 - at);
        float pane = mix(inside.x * inside.y, 0.56, smoothstep(0.4, 1.1, max(soft.x, soft.y)));
        float roll = hash(id);

        float rise = smoothstep(0.0, 0.06, (uPower * 1.5 - 0.2 - vOrder * 0.12) - share * 0.55 - roll * 0.12);
        float wave = 0.5 + 0.5 * sin(share * 5.0 - uTime * 0.7 + vOrder * 1.3 + vLocal.x * 0.03);
        vec3 deep = vec3(0.0, 0.3, 0.42);
        vec3 bright = vec3(0.16, 0.95, 0.86);
        vec3 tint = mix(deep, bright, smoothstep(0.0, 1.0, share * 0.55 + wave * 0.45));
        tint = mix(tint, vec3(0.86, 1.0, 0.95), step(0.86, roll) * 0.85);
        tint = mix(tint, vec3(1.0, 0.66, 0.3), step(0.96, hash(id + 4.0)) * 0.9);
        float level = 0.5 + 0.62 * hash(id + 11.0);
        vec3 lit = tint * level * mix(0.55, 1.0, front);

        vec3 look = normalize(vWorld - cameraPosition);
        vec3 bounce = reflect(look, face);
        float sheen = pow(max(0.0, 1.0 - abs(dot(look, face))), 3.0);
        vec3 glass = vec3(0.006, 0.014, 0.022) + skyColor(vec3(bounce.x, abs(bounce.y) * 0.6, bounce.z)) * (0.16 + sheen);
        vec3 color = glass + lit * pane * rise * uFinished;
        // Inner walls catch the neon of the edge.
        color += vec3(0.02, 0.34, 0.32) * slab * smoothstep(-7.0, 7.0, vLocal.z) * rise * uFinished;
        // An unfinished year: bare floors with a few work lights.
        vec3 bare = vec3(0.026, 0.013, 0.017) * mix(1.0, 0.4, pane) + vec3(1.0, 0.62, 0.3) * pane * step(0.94, roll) * 0.8;
        color = mix(bare, color, uFinished);
        // Against the sunrise the haze would leave nothing of the dark walls.
        gl_FragColor = vec4(mix(color, withFog(color, vWorld), mix(0.3, 1.0, uFinished)), 1.0);
      }
    `,
  });
}

/** Wet asphalt. `Reflector` fills `tDiffuse` with the mirrored city. */
/** Where no street lamp stands, so no light may fall from one. */
const LAMPLESS = [SITE.apps, SITE.agents, SITE.machines];

export const GROUND_SHADER = {
  name: "WetStreet",
  uniforms: {
    color: { value: new Color(0xffffff) },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uTime: { value: 0 },
    uFog: { value: 0 },
    uDawn: { value: 0 },
    uPower: { value: 0 },
    uSun: { value: new Vector3() },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vMirror;
    varying vec3 vWorld;
    void main() {
      vMirror = textureMatrix * vec4(position, 1.0);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uPower;
    varying vec4 vMirror;
    varying vec3 vWorld;
    ${HASH}
    ${SKY}
    ${FOG}
    void main() {
      vec2 uv = vMirror.xy / vMirror.w;
      vec2 ripple = vec2(noise(vWorld.xz * 1.9), noise(vWorld.zx * 1.9 + 7.0)) - 0.5;
      float avenue = step(vWorld.z, -40.0) * step(-1095.0, vWorld.z);
      float side = abs(vWorld.x);
      // The old quarter has dry streets of its own, between the plots.
      float quarter = smoothstep(${(SITE.tables.to - 5).toFixed(1)}, ${(SITE.tables.to - 1).toFixed(1)}, vWorld.z)
        * smoothstep(${(SITE.tables.from + 5).toFixed(1)}, ${(SITE.tables.from + 1).toFixed(1)}, vWorld.z)
        * smoothstep(${(SITE.tables.halfWidth + 6).toFixed(1)}, ${(SITE.tables.halfWidth + 2).toFixed(1)}, side);
      float walk = avenue * smoothstep(12.5, 12.7, side) * smoothstep(19.6, 19.4, side);
      // Puddles on the road, a thin film elsewhere, and a dry pavement.
      float wet = smoothstep(0.42, 0.78, noise(vWorld.xz * 0.055) * 0.7 + noise(vWorld.xz * 0.21) * 0.3);
      wet *= 1.0 - 0.75 * walk;
      uv += ripple * mix(0.02, 0.004, wet);
      vec3 mirror = vec3(0.0);
      for (int i = 0; i < 5; i++) {
        mirror += texture2D(tDiffuse, uv + vec2(0.0, (float(i) - 1.0) * mix(0.013, 0.004, wet))).rgb;
      }
      mirror = min(mirror / 5.0, vec3(2.2));
      vec3 dir = normalize(vWorld - cameraPosition);
      float glancing = pow(max(0.0, 1.0 - max(-dir.y, 0.0)), 2.0);
      vec3 color = vec3(0.006, 0.01, 0.017) + mirror * mix(0.15, 0.6, wet) * mix(0.3, 1.0, glancing) * (1.0 - 0.86 * quarter);
      vec2 slab = abs(fract(vWorld.xz / 2.1) - 0.5);
      float joint = smoothstep(0.47, 0.49, max(slab.x, slab.y)) * (1.0 - smoothstep(0.03, 0.12, fwidth(vWorld.z / 2.1)));
      color += vec3(0.02, 0.025, 0.034) * walk * (1.0 - 0.6 * joint);

      vec2 cell = vec2(${((SITE.tables.halfWidth * 2) / 38).toFixed(4)}, ${((SITE.tables.from - SITE.tables.to) / 24).toFixed(4)});
      vec2 plot = abs(fract((vWorld.xz - vec2(${(-SITE.tables.halfWidth).toFixed(1)}, ${SITE.tables.to.toFixed(1)})) / cell) - 0.5);
      // Darker towards the foot of each block, rubble where one stood.
      float lane = smoothstep(0.3, 0.47, max(plot.x, plot.y));
      float debris = smoothstep(0.52, 0.8, noise(vWorld.xz * 2.6)) * (0.5 + 0.5 * noise(vWorld.xz * 7.0));
      vec3 dry = mix(vec3(0.017, 0.015, 0.017) + vec3(0.05, 0.04, 0.036) * debris, vec3(0.046, 0.044, 0.05), lane);
      color = mix(color, color * 0.4 + dry, quarter);
      float line = smoothstep(0.16, 0.08, abs(vWorld.x)) * step(0.5, fract(vWorld.z / 9.0));
      float kerb = smoothstep(0.22, 0.1, abs(abs(vWorld.x) - 12.6));
      float open = smoothstep(22.0, 34.0, length(vWorld.xz - vec2(0.0, -355.0)));
      open *= 1.0 - smoothstep(-854.0, -842.0, vWorld.z) * smoothstep(-738.0, -752.0, vWorld.z);
      float lamps = 1.0;
      ${LAMPLESS.map(({ from, to }) => `lamps *= 1.0 - smoothstep(${(to - 24).toFixed(1)}, ${(to - 8).toFixed(1)}, vWorld.z) * smoothstep(${(from + 24).toFixed(1)}, ${(from + 8).toFixed(1)}, vWorld.z);`).join("\n      ")}
      vec2 lamp = vec2(abs(vWorld.x) - 10.8, (fract(vWorld.z / 22.0 + 0.5) - 0.5) * 22.0);
      color += vec3(0.2, 0.115, 0.045) * exp(-dot(lamp, lamp) * 0.045) * avenue * open * lamps * uPower;
      open *= 1.0 - quarter;
      color += (vec3(0.5, 0.42, 0.28) * line + vec3(0.03, 0.42, 0.4) * kerb) * avenue * open * uPower;
      gl_FragColor = vec4(withFog(color, vWorld), 1.0);
    }
  `,
};

/**
 * Far away a car is a streak of light: white when it comes closer, red when it
 * leaves. Near the visitor it gets a dark body with two lamps at each end.
 */
export function trafficMaterial(shared: SharedUniforms) {
  return new ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      attribute vec4 aRoute; // lane, phase, speed, 0 for the avenue or 1 for a side street
      attribute float aLine;
      uniform float uTime;
      varying vec3 vWorld;
      varying float vAway;
      varying vec3 vPart;
      varying float vNear;
      void main() {
        vec3 local = position;
        vPart = position / vec3(0.62, 0.26, 3.6);
        vec3 place;
        float direction = sign(aRoute.z);
        if (aRoute.w < 0.5) {
          place = vec3(aRoute.x, 0.55, -1090.0 + mod(aRoute.y * 1040.0 + aRoute.z * uTime, 1040.0));
          vAway = direction > 0.0 ? 0.0 : 1.0;
          float hidden = step(length(place.xz - vec2(0.0, -355.0)), 32.0)
            + step(-848.0, place.z) * step(place.z, -744.0);
          local *= 1.0 - clamp(hidden, 0.0, 1.0);
        } else {
          local = local.zyx;
          place = vec3(-165.0 + mod(aRoute.y * 330.0 + aRoute.z * uTime, 330.0), 0.55, aLine);
          vAway = direction > 0.0 ? 0.0 : 1.0;
        }
        vNear = smoothstep(135.0, 105.0, distance(place, cameraPosition));
        vec3 car = aRoute.w < 0.5 ? vec3(1.45, 2.6, 0.72) : vec3(0.72, 2.6, 1.45);
        vWorld = place + local * mix(vec3(1.0), car, vNear);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPower;
      varying vec3 vWorld;
      varying float vAway;
      varying vec3 vPart;
      varying float vNear;
      ${SKY}
      ${FOG}
      void main() {
        vec3 light = mix(vec3(2.1, 1.75, 1.3), vec3(2.4, 0.14, 0.08), vAway);
        // Two lamps at the end, windows above them, and paint that catches the street.
        float end = smoothstep(0.485, 0.495, abs(vPart.z));
        float lamp = smoothstep(0.2, 0.26, abs(vPart.x)) * smoothstep(0.02, -0.06, vPart.y) * smoothstep(-0.34, -0.26, vPart.y);
        vec3 body = vec3(0.016, 0.02, 0.028) + vec3(0.03, 0.045, 0.06) * smoothstep(0.1, 0.45, vPart.y);
        body = mix(body, vec3(0.05, 0.075, 0.1), smoothstep(0.1, 0.16, vPart.y) * smoothstep(0.44, 0.38, vPart.y));
        body += light * (end * lamp * 1.25 + 0.05 * smoothstep(0.3, 0.5, abs(vPart.z)));
        gl_FragColor = vec4(withFog(mix(light, body, vNear) * uPower, vWorld), 1.0);
      }
    `,
  });
}

/** A stream of messages. Pulses run along it towards the inbox. */
export function streamMaterial(shared: SharedUniforms, color: Color, phase: number) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...shared, uColor: { value: color }, uPhase: { value: phase } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      void main() {
        vAlong = uv.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform vec3 uColor;
      varying float vAlong;
      void main() {
        float run = fract(vAlong * 5.0 - uTime * 0.55 + uPhase);
        float pulse = pow(clamp(run, 0.0, 1.0), 7.0) * 5.5;
        float fade = smoothstep(0.0, 0.12, vAlong);
        gl_FragColor = vec4(uColor * (0.42 + pulse) * fade, 1.0);
      }
    `,
  });
}

/** The old quarter. `uFall` runs from 0 to 1 while the visitor watches. */
export function tablesMaterial(shared: SharedUniforms, fall: IUniform<number>) {
  return new ShaderMaterial({
    uniforms: { ...shared, uFall: fall },
    vertexShader: /* glsl */ `
      attribute vec3 aSize;
      attribute vec3 aFate; // seed, release, 1 when the block stays
      uniform float uFall;
      varying vec2 vWall;
      varying vec3 vWorld;
      flat varying vec3 vFace;
      flat varying float vSeed;
      varying float vKept;
      varying float vGone;
      varying float vUp;
      varying vec2 vRoof;
      void main() {
        vRoof = position.xz;
        float gone = clamp((uFall * ${FALL_REACH} - aFate.y) / ${FALL_LENGTH}, 0.0, 1.0);
        vec3 size = aSize;
        float raised = smoothstep(0.45, 1.0, uFall) * aFate.z;
        size.y *= 1.0 + raised * (1.1 + aFate.x * 2.2);
        size.y *= mix(1.0 - gone * gone, 1.0, aFate.z);
        vec3 local = position * size;
        float lean = gone * gone * (1.0 - aFate.z) * (aFate.x - 0.5) * 2.4;
        local.x += local.y * lean;
        vec4 world = modelMatrix * vec4(local + instanceMatrix[3].xyz, 1.0);
        vWorld = world.xyz;
        vFace = normal;
        vSeed = aFate.x;
        vKept = aFate.z * smoothstep(0.3, 0.9, uFall);
        vGone = gone * (1.0 - aFate.z);
        vUp = position.y;
        vWall = abs(normal.x) > 0.5 ? local.zy : local.xy;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vWall;
      varying vec3 vWorld;
      flat varying vec3 vFace;
      flat varying float vSeed;
      varying float vKept;
      varying float vGone;
      varying float vUp;
      varying vec2 vRoof;
      ${HASH}
      ${SKY}
      ${FOG}
      void main() {
        if (vGone > 0.985) discard;
        float shade = abs(vFace.y) > 0.5 ? 1.0 : (abs(vFace.x) > 0.5 ? 0.42 : 0.66);
        vec3 color = mix(vec3(0.075, 0.07, 0.075), vec3(0.12, 0.1, 0.09), vSeed) * shade;
        vec2 grid = vWall / vec2(0.62, 0.95);
        vec2 at = fract(grid);
        vec2 soft = fwidth(grid);
        float pane = smoothstep(0.2 - soft.x, 0.2 + soft.x, at.x) * smoothstep(0.2 - soft.x, 0.2 + soft.x, 1.0 - at.x)
          * smoothstep(0.28 - soft.y, 0.28 + soft.y, at.y) * smoothstep(0.28 - soft.y, 0.28 + soft.y, 1.0 - at.y);
        pane *= step(abs(vFace.y), 0.5) * (1.0 - smoothstep(0.4, 1.1, max(soft.x, soft.y)));
        float roll = hash(floor(grid) + vSeed * 60.0);
        color += vec3(0.8, 0.38, 0.14) * pane * step(0.86, roll) * 0.7 * (1.0 - vGone);
        color += vec3(1.7, 0.3, 0.08) * vGone * (1.0 - vGone) * mix(1.5, 0.12, vUp) * shade;
        // Dust and soot at the foot of every wall.
        color *= mix(0.45, 1.0, smoothstep(0.0, 0.28, vUp));
        vec3 alive = vec3(0.02, 0.72, 0.64);
        vec3 rooms = mix(alive, vec3(1.0, 0.62, 0.28), step(0.72, hash(floor(grid) + vSeed * 23.0)));
        color = mix(color, vec3(0.016, 0.034, 0.048) * shade + rooms * pane * step(0.3, roll) * mix(0.55, 1.0, roll), vKept);
        // A dark roof with a line of light along its edge.
        float rim = max(abs(vRoof.x), abs(vRoof.y));
        color += alive * vKept * step(0.5, vFace.y) * smoothstep(0.4, 0.43, rim) * 1.5;
        gl_FragColor = vec4(withFog(color, vWorld), 1.0);
      }
    `,
  });
}

export function dustMaterial(shared: SharedUniforms, fall: IUniform<number>) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...shared, uFall: fall, uScale: { value: 800 } },
    vertexShader: /* glsl */ `
      attribute vec2 aFate;
      uniform float uFall;
      uniform float uScale;
      varying float vStrength;
      void main() {
        float age = clamp((uFall * ${FALL_REACH} - aFate.x) / 0.42, 0.0, 1.0);
        vStrength = smoothstep(0.0, 0.15, age) * (1.0 - age);
        vec3 place = position;
        place.y += age * mix(5.0, 15.0, aFate.y);
        place.x += age * (aFate.y - 0.5) * 14.0;
        vec4 view = viewMatrix * vec4(place, 1.0);
        gl_PointSize = uScale * mix(5.0, 14.0, aFate.y) * (0.4 + age) / -view.z;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vStrength;
      void main() {
        float body = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(vec3(0.3, 0.19, 0.15), body * body * vStrength * 0.42);
      }
    `,
  });
}

/** Small aircraft that blink above the roofs. */
export function skyTrafficMaterial(shared: SharedUniforms) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...shared, uScale: { value: 800 } },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aDrift; // 1 for aircraft, 0 for the lamp on a mast
      uniform float uTime;
      uniform float uScale;
      varying float vBlink;
      varying float vSeed;
      void main() {
        vec3 place = position;
        place.x += sin(uTime * 0.07 + aSeed * 40.0) * 34.0 * aDrift;
        place.z += cos(uTime * 0.05 + aSeed * 70.0) * 46.0 * aDrift;
        vSeed = aSeed;
        vBlink = 0.35 + 0.65 * step(0.6, fract(uTime * 0.6 + aSeed * 9.0));
        vec4 view = viewMatrix * vec4(place, 1.0);
        gl_PointSize = clamp(uScale * 1.1 / -view.z, 1.5, 9.0);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPower;
      uniform float uDawn;
      varying float vBlink;
      varying float vSeed;
      void main() {
        float dot = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
        vec3 light = mix(vec3(2.6, 0.5, 0.4), vec3(0.6, 2.0, 2.4), step(0.5, vSeed));
        gl_FragColor = vec4(light * dot * vBlink * uPower * (1.0 - uDawn), 1.0);
      }
    `,
  });
}

/** The last touch on the finished picture: darker corners and a fine grain. */
export const FINISH_SHADER = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    varying vec2 vUv;
    ${HASH}
    void main() {
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      vec2 off = (vUv - 0.5) * vec2(1.05, 0.95);
      color *= 1.0 - smoothstep(0.16, 0.62, dot(off, off)) * 0.62;
      color = mix(color, color * color * (3.0 - 2.0 * color), 0.35);
      color += (hash(gl_FragCoord.xy * 0.37 + fract(uTime) * 61.0) - 0.5) * 0.022;
      gl_FragColor = vec4(color, 1.0);
    }
  `,
};
