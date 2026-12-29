import {
  NeutralToneMapping,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  FogExp2,
  HalfFloatType,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Raycaster,
  Scene,
  SphereGeometry,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
  type Material,
  type Texture,
  type ShaderMaterial,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { APPS } from "@/content/year-2026";
import {
  inbox,
  phones,
  prepareScreen,
  type Landmark,
  type Spot,
} from "@/lib/year-2026/city/landmarks";
import { agents } from "@/lib/year-2026/city/agents";
import { buildingMesh } from "@/lib/year-2026/city/buildings";
import { machines } from "@/lib/year-2026/city/machines";
import { fireworks } from "@/lib/year-2026/city/fireworks";
import { shoppingStreet } from "@/lib/year-2026/city/street";
import { contributionTower } from "@/lib/year-2026/city/tower";
import { sidewaysFraming, uprightFraming, wideFraming, type Rooms } from "@/lib/year-2026/city/framing";
import { yearTowers } from "@/lib/year-2026/city/digits";
import { fallAt } from "@/lib/year-2026/city/live";
import {
  FINISH_SHADER,
  GROUND_SHADER,
  createSharedUniforms,
  dustMaterial,
  facadeMaterial,
  skyMaterial,
  skyTrafficMaterial,
  tablesMaterial,
  trafficMaterial,
  solidMaterial,
  type SharedUniforms,
} from "@/lib/year-2026/city/materials";
import {
  cityBlocks,
  lamps,
  masts,
  roofDetails,
  setbacks,
  tableBlocks,
} from "@/lib/year-2026/city/plan";
import { STOPS, viewAt, type StopId } from "@/lib/year-2026/city/track";
import { mix, seededRandom, smooth } from "@/lib/year-2026/random";

export interface CityOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Phones and small windows get a cheaper picture. */
  light: boolean;
  fontFamily: string;
  /** How much of the city stands, from 0 to 1. */
  onProgress?: (share: number) => void;
}

export interface CityFrame {
  /** Section number plus how far through it, from `progressAt`. */
  progress: number;
  /** Seconds since the city opened. */
  time: number;
  /** From 0 (dark) to 1 (every light is on). */
  power: number;
  pointer: { x: number; y: number };
}

export interface Pick {
  label: string;
  slug?: Spot["slug"];
  /** Missing where there is only something to read. */
  act?: () => void;
}

export interface City {
  resize: (width: number, height: number, ratio: number, rooms: Rooms) => void;
  draw: (frame: CityFrame) => void;
  /** What is under this point of the screen, from -1 to 1 on both axes. */
  pick: (x: number, y: number) => Pick | null;
  /** Sends up a firework towards this point of the sky, at the start and the end of the tour. */
  celebrate: (x: number, y: number) => boolean;
  /** Works the machine in front of the visitor, for those without a pointer. */
  tryMachine: () => void;
  /** Draws in one of `QUALITY_LEVELS` qualities. 0 is the best. */
  setQuality: (level: number) => void;
  dispose: () => void;
}

/**
 * These places grow out of the ground as the visitor comes near, so none of them
 * stands half hidden behind the one before it.
 */
const RISES: Partial<Record<StopId, readonly [from: number, to: number]>> = {
  agents: [-0.42, -0.16],
  machines: [-0.42, -0.1],
  street: [-0.36, -0.08],
  // Only once the visitor is through the gate.
  github: [-0.1, 0.1],
};

const HELPER = new Object3D();

/** Street lamps: one mesh for the posts, one for the lights. */
function streetLamps(shared: SharedUniforms) {
  const places = lamps();
  const post = mergeGeometries([
    new BoxGeometry(0.13, 5.4, 0.13).translate(0, 2.7, 0),
    new BoxGeometry(1.5, 0.1, 0.1).translate(-0.7, 5.36, 0),
  ]);
  const bulb = new BoxGeometry(0.8, 0.1, 0.3).translate(-1.3, 5.27, 0);
  const posts = new InstancedMesh(post, solidMaterial(shared, 0x40536c), places.length);
  const bulbs = new InstancedMesh(bulb, new MeshBasicMaterial(), places.length);
  places.forEach(({ x, z }, index) => {
    HELPER.position.set(x, 0, z);
    HELPER.scale.set(1, 1, 1);
    HELPER.rotation.y = x < 0 ? Math.PI : 0;
    HELPER.updateMatrix();
    posts.setMatrixAt(index, HELPER.matrix);
    bulbs.setMatrixAt(index, HELPER.matrix);
  });
  HELPER.rotation.y = 0;
  posts.frustumCulled = false;
  bulbs.frustumCulled = false;
  return { posts, bulbs };
}

function trafficMesh(material: Material, light: boolean): InstancedMesh {
  const random = seededRandom(5);
  const avenue = light ? 130 : 230;
  const side = light ? 130 : 280;
  const count = avenue + side;
  const geometry = new BoxGeometry(0.62, 0.26, 3.6);
  const routes = new Float32Array(count * 4);
  const lines = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    const onAvenue = index < avenue;
    const away = random() < 0.5;
    const speed = (onAvenue ? mix(17, 34, random()) : mix(8, 16, random())) * (away ? -1 : 1);
    const lane = (away ? 1 : -1) * (random() < 0.5 ? 3.4 : 7.6);
    routes.set([lane, random(), speed, onAvenue ? 0 : 1], index * 4);
    lines[index] = 95 - 7.5 - 15 * Math.floor(random() * 12) + (away ? 0.9 : -0.9);
    if (!onAvenue && Math.abs(lines[index]) < 38) lines[index] -= 90;
  }
  geometry.setAttribute("aRoute", new InstancedBufferAttribute(routes, 4));
  geometry.setAttribute("aLine", new InstancedBufferAttribute(lines, 1));
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  return mesh;
}

function points(count: number, material: Material, place: (index: number) => number[], names: [string, number][]) {
  const geometry = new BufferGeometry();
  const rows = Array.from({ length: count }, (_, index) => place(index));
  geometry.setAttribute("position", new Float32BufferAttribute(rows.flatMap((row) => row.slice(0, 3)), 3));
  let offset = 3;
  for (const [name, size] of names) {
    const start = offset;
    geometry.setAttribute(name, new Float32BufferAttribute(rows.flatMap((row) => row.slice(start, start + size)), size));
    offset += size;
  }
  const cloud = new Points(geometry, material);
  cloud.frustumCulled = false;
  return cloud;
}

/** What metal and glass mirror: a dark room with a few long lamps in it. */
function nightReflections(renderer: WebGLRenderer): WebGLRenderTarget {
  const room = new Scene();
  room.background = new Color(0x0a1424);
  const lamps: [number, number, number, number, number, number, Color][] = [
    [0, 9, 0, 14, 0.4, 3, new Color(5, 6, 8)],
    [-9, 2, 4, 0.4, 9, 2.4, new Color(1.4, 6, 5.6)],
    [9, 1, 3, 0.4, 10, 1.4, new Color(6, 2, 4)],
    [3, 3, 10, 5, 2.4, 0.4, new Color(4.5, 3.4, 2)],
    [-5, 0, 10, 1.2, 8, 0.4, new Color(3, 4, 6)],
  ];
  for (const [x, y, z, width, height, depth, color] of lamps) {
    const lamp = new Mesh(new BoxGeometry(width, height, depth), new MeshBasicMaterial({ color }));
    lamp.position.set(x, y, z);
    room.add(lamp);
  }
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(room, 0.03);
  generator.dispose();
  room.children.forEach((lamp) => {
    (lamp as Mesh<BoxGeometry, MeshBasicMaterial>).geometry.dispose();
    (lamp as Mesh<BoxGeometry, MeshBasicMaterial>).material.dispose();
  });
  return target;
}

/** One picture that does not arrive must not cost the visitor the whole city. */
function blankScreen(): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 4;
  const brush = canvas.getContext("2d")!;
  brush.fillStyle = "#12313a";
  brush.fillRect(0, 0, 4, 4);
  return new CanvasTexture(canvas);
}

/** Lets the page answer a scroll or a tap between two parts of the work. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Waits until the graphics card has drawn everything so far, while the page stays usable. */
async function settled(renderer: WebGLRenderer) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return;
  gl.flush();
  const giveUp = performance.now() + 4000;
  while (performance.now() < giveUp && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
  gl.deleteSync(fence);
}

/**
 * What a slow device gives up, one step after the other. The wet road goes first: it
 * draws the whole city a second time, and nobody reads anything in it.
 * `mirror` is its size, `every` how many pictures it stays the same, and `detail`
 * the sharpness of the picture itself.
 */
const LEVELS = {
  full: [
    { mirror: 0.45, every: 1, detail: 1 },
    { mirror: 0.22, every: 2, detail: 1 },
    { mirror: 0.22, every: 2, detail: 0.78 },
    { mirror: 0.22, every: 3, detail: 0.62 },
  ],
  light: [
    { mirror: 0.26, every: 2, detail: 1 },
    { mirror: 0.18, every: 3, detail: 1 },
    { mirror: 0.18, every: 3, detail: 0.84 },
    { mirror: 0.18, every: 4, detail: 0.7 },
  ],
} as const;
export const QUALITY_LEVELS = LEVELS.full.length;

/** Pictures, reflections, six landmarks, the programs, and one look at every place. */
const STEPS = 16;

export async function createCity(options: CityOptions): Promise<City> {
  const { canvas, width, height, light, fontFamily, onProgress } = options;
  let steps = 0;
  // A new window size must not bring back what a slow device has given up.
  let quality: (typeof LEVELS)[keyof typeof LEVELS][number] = LEVELS[light ? "light" : "full"][0];
  const step = () => onProgress?.(Math.min(1, (steps += 1) / STEPS));
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  // Asking the graphics card for errors makes the page wait for it.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;

  const loader = new TextureLoader();
  const screens = await Promise.all(APPS.map(({ screen }) => loader.loadAsync(screen).catch(blankScreen)));
  step();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  screens.forEach((texture) => prepareScreen(texture, anisotropy));

  const upright = height > width;
  const shared = createSharedUniforms();
  const fall = { value: 0 };
  const scene = new Scene();
  const fog = new FogExp2(0x06141d, 0.003);
  scene.fog = fog;
  const camera = new PerspectiveCamera(50, 1, 0.5, 2600);

  scene.add(new HemisphereLight(0x9fc4ff, 0x18302f, 1.9));
  const moon = new DirectionalLight(0xcfe4ff, 1.6);
  moon.position.set(0.5, 1, 1);
  scene.add(moon);

  const sky = new Mesh(new SphereGeometry(2200, 32, 20), skyMaterial(shared));
  sky.renderOrder = -1;
  scene.add(sky);

  const facades = facadeMaterial(shared);
  const blocks = cityBlocks(upright);
  const tops = setbacks(blocks);
  scene.add(
    buildingMesh([...blocks, ...tops], facades),
    buildingMesh(roofDetails(blocks, tops), solidMaterial(shared, 0x141e2c)),
  );
  const { posts, bulbs } = streetLamps(shared);
  scene.add(posts, bulbs);

  const thisYear = yearTowers({
    shared,
    year: "2026",
    upright,
    neon: new Color(0.42, 1.9, 1.75),
    neonWidth: 0.34,
    finished: true,
  });
  const nextYear = yearTowers({
    shared,
    year: "2027",
    upright,
    neon: new Color(2.4, 1.35, 0.62),
    neonWidth: 0.42,
    finished: false,
  });
  scene.add(thisYear.group, nextYear.group);
  scene.add(trafficMesh(trafficMaterial(shared), light));

  const tables = tableBlocks();
  const quarter = buildingMesh(tables, tablesMaterial(shared, fall));
  quarter.geometry.setAttribute(
    "aFate",
    new InstancedBufferAttribute(
      new Float32Array(tables.flatMap(({ seed, release, kept }) => [seed, release, kept ? 1 : 0])),
      3,
    ),
  );
  const random = seededRandom(81);
  const falling = tables.filter(({ kept }) => !kept);
  const dust = points(
    light ? 220 : 460,
    dustMaterial(shared, fall),
    () => {
      const { x, z, release } = falling[Math.floor(random() * falling.length)];
      return [x, 1.5, z, release, random()];
    },
    [["aFate", 2]],
  );
  const aircraft = points(
    70,
    skyTrafficMaterial(shared),
    () => [mix(-150, 150, random()), mix(62, 115, random()), mix(-30, -1100, random()), random(), 1],
    [["aSeed", 1], ["aDrift", 1]],
  );
  const mastTops = masts(tops);
  const beacons = points(
    mastTops.length,
    aircraft.material as Material,
    (index) => {
      const { x, z, base = 0, height: tall, seed } = mastTops[index];
      return [x, base + tall + 0.4, z, seed * 0.49, 0];
    },
    [["aSeed", 1], ["aDrift", 1]],
  );
  scene.add(quarter, dust, aircraft, beacons);

  const show = fireworks(shared, light);
  scene.add(show.points);
  await breathe();
  const reflections = nightReflections(renderer);
  step();
  await breathe();
  const builders: Partial<Record<StopId, () => Landmark>> = {
    apps: () => phones(screens, fontFamily),
    inbox: () => inbox(shared, fontFamily, upright, facades),
    agents: () => agents(fontFamily, reflections.texture, facades, upright),
    machines: () => machines(fontFamily, reflections.texture, light),
    street: () => shoppingStreet(shared, fontFamily, upright),
    github: () => contributionTower(fontFamily),
  };
  const landmarks: Partial<Record<StopId, Landmark>> = {};
  for (const [stop, build] of Object.entries(builders) as [StopId, () => Landmark][]) {
    const landmark = build();
    landmarks[stop] = landmark;
    scene.add(landmark.group);
    step();
    await breathe();
  }

  const ground = new Reflector(new PlaneGeometry(900, 2500), {
    shader: GROUND_SHADER,
    textureWidth: 64,
    textureHeight: 64,
    clipBias: 0.002,
    multisample: 0,
  });
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -900);
  Object.assign((ground.material as ShaderMaterial).uniforms, shared);
  const reflect = ground.onBeforeRender;
  let pictures = 0;
  ground.onBeforeRender = (...args) => {
    if (pictures % quality.every === 0) reflect.apply(ground, args);
  };
  scene.add(ground);

  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: light ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new Vector2(width, height), 0.34, 0.5, 0.9);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(FINISH_SHADER);
  composer.addPass(finish);

  const size = { width, height, ratio: 1 };
  let rooms: Rooms = { menu: 0.08, controls: 0.78, words: STOPS.map(() => 0.6) };
  let nextRooms = rooms;
  let now = 0;
  let shownAt = 0;
  const raycaster = new Raycaster();
  const cursor = new Vector2();
  const spot = new Vector3();

  const pick = (x: number, y: number): Pick | null => {
    raycaster.setFromCamera(cursor.set(x, -y), camera);
    const spots = Object.values(landmarks).flatMap(({ group, spots: own = [] }) =>
      group.visible ? own : [],
    );
    let nearest: { spot: Spot; distance: number; instance: number } | null = null;
    for (const spot of spots) {
      raycaster.far = spot.reach ?? 170;
      const [hit] = raycaster.intersectObject(spot.object, true);
      if (hit && (!nearest || hit.distance < nearest.distance)) {
        nearest = { spot, distance: hit.distance, instance: hit.instanceId ?? 0 };
      }
    }
    if (!nearest) return null;
    const { spot, instance } = nearest;
    const { label, slug, act } = spot;
    return {
      label: typeof label === "string" ? label : label(instance),
      slug,
      act: act && (() => act(instance, now)),
    };
  };

  const celebrate = (x: number, y: number) => {
    if (!show.points.visible) return false;
    raycaster.setFromCamera(cursor.set(x, -y), camera);
    const { origin, direction } = raycaster.ray;
    // Only the sky can hold a firework.
    if (direction.y < 0.02) return false;
    show.launch(direction.clone().multiplyScalar(300).add(origin), now);
    return true;
  };

  const isSideways = () => size.width >= size.height && size.height < 480;

  /** Moves and scales the picture into the free part of the screen. */
  const frameView = (progress: number) => {
    const { width: w, height: h } = size;
    const tall = h > w;
    const { scale, x, y } = tall
      ? uprightFraming(progress, rooms, w / h)
      : isSideways()
        ? sidewaysFraming(progress, w < 768)
        : wideFraming(progress, w, h);
    // The upright flight looks a little too high for a screen with words at its foot.
    const lift = tall ? 0.11 : 0;
    camera.setViewOffset(
      w,
      h,
      (w - w / scale) / 2 - (x * w) / scale,
      (tall ? lift - y / scale : (1 - 1 / scale) / 2 - y / scale) * h,
      w / scale,
      h / scale,
    );
  };

  const applySize = () => {
    const ratio = size.ratio * quality.detail;
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.width, size.height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(size.width, size.height);
    const scale = ratio * quality.mirror;
    ground
      .getRenderTarget()
      .setSize(Math.max(64, size.width * scale), Math.max(64, size.height * scale));

    const tall = size.height > size.width;
    camera.aspect = size.width / size.height;
    // Wide enough for all four digits of the year, whatever the shape of the screen.
    const yearFits = (Math.atan(0.84 / camera.aspect) * 360) / Math.PI;
    camera.fov = tall ? 66 : Math.max(isSideways() ? 54 : 46, Math.min(72, yearFits));
    const pointScale = (size.height * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    show.uniforms.uScale.value = pointScale;
    for (const cloud of [dust, aircraft]) {
      (cloud.material as ShaderMaterial).uniforms.uScale.value = pointScale;
    }
  };

  const draw = ({ progress, time, power, pointer }: CityFrame) => {
    // The bars of a phone's browser come and go, so the picture moves over instead of jumping.
    const passed = time - now;
    const settle = passed > 0 && passed < 0.5 ? 1 - Math.exp(-passed * 6) : 1;
    rooms = {
      menu: mix(rooms.menu, nextRooms.menu, settle),
      controls: mix(rooms.controls, nextRooms.controls, settle),
      words: rooms.words.map((place, index) => mix(place, nextRooms.words[index], settle)),
    };
    const view = viewAt(progress, size.height > size.width);
    const toDawn = progress - STOPS.indexOf("dawn");
    const flying = 1 - smooth(-0.1, 0.5, toDawn) * 0.5;
    camera.position.set(
      view.position[0] + pointer.x * 2.6 * flying + Math.sin(time * 0.23) * 0.7,
      view.position[1] - pointer.y * 1.6 + Math.sin(time * 0.31) * 0.45,
      view.position[2],
    );
    camera.lookAt(view.target[0] + pointer.x * 1.5, view.target[1], view.target[2]);
    frameView(progress);
    // Centred again over the number at the start and the sunrise at the end.
    const dawn = smooth(-0.05, 0.75, toDawn);
    sky.position.copy(camera.position);

    now = time;
    shownAt = progress;
    shared.uTime.value = time;
    shared.uPower.value = power;
    shared.uFog.value = view.fog;
    shared.uDawn.value = dawn;
    shared.uSun.value.set(size.height > size.width ? 0.012 : 0.06, mix(-0.03, 0.085, smooth(0.1, 1, toDawn)), -1);
    fog.density = view.fog;
    fog.color.setRGB(mix(0.02, 0.8, dawn), mix(0.09, 0.32, dawn), mix(0.13, 0.2, dawn));
    fall.value = fallAt(progress);
    show.update(progress);
    dust.visible = fall.value > 0 && fall.value < 1;
    thisYear.group.visible = progress < 1.2;
    // It grows once the camera has left the tower, which would hide half of it.
    const nextYearGrown = smooth(-0.24, 0.06, toDawn);
    nextYear.group.visible = nextYearGrown > 0;
    nextYear.group.scale.y = Math.max(0.001, nextYearGrown);
    if (thisYear.group.visible) thisYear.update(power);
    if (nextYear.group.visible) nextYear.update(dawn);
    bulbs.material.color.setRGB(2.4, 1.5, 0.7).multiplyScalar(power * (1 - dawn));
    finish.uniforms.uTime.value = time;
    // A bright sky would glow over everything that stands in front of it.
    bloom.strength = mix(0.34, 0.1, dawn);

    STOPS.forEach((stop, index) => {
      const landmark = landmarks[stop];
      if (!landmark) return;
      const local = progress - index;
      // Only what can be seen from here is drawn.
      const rise = RISES[stop];
      const grown = rise ? smooth(rise[0], rise[1], local) : 1;
      landmark.group.visible = local > -1.3 && local < 1.15 && grown > 0.001;
      landmark.group.scale.y = Math.max(0.001, grown);
      if (!landmark.group.visible) return;
      landmark.update?.(local, time, camera.position);
      if (!landmark.fading) return;
      const floor = size.height > size.width ? rooms.words[index] : rooms.controls;
      camera.updateMatrixWorld();
      for (const { position, material, userData, parent } of landmark.fading) {
        const { y } = parent!.localToWorld(spot.copy(position)).project(camera);
        material.opacity = userData.strength * (1 - smooth(floor - 0.07, floor - 0.025, 0.5 - y / 2));
      }
    });
    quarter.visible = progress > 3.4 && progress < 6.3;
    pictures += 1;
    composer.render();
  };

  applySize();
  // Compiled for the target the city is really drawn into. For the screen itself the
  // programs would be different ones, and the right ones would be built mid-flight.
  renderer.setRenderTarget(target);
  // The glow has the longest programs of all. Without this they hold up the first picture.
  const effects = new Scene();
  const sheet = new PlaneGeometry(1, 1);
  const { materialHighPassFilter, separableBlurMaterials, compositeMaterial, blendMaterial } = bloom;
  [materialHighPassFilter, ...separableBlurMaterials, compositeMaterial, blendMaterial, finish.material].forEach(
    (material) => effects.add(new Mesh(sheet, material)),
  );
  await Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(effects, camera)]);
  sheet.dispose();
  step();
  renderer.setRenderTarget(null);
  // Every picture goes to the graphics card now, not in the middle of the flight.
  scene.traverse(({ material, userData }: Object3D & { material?: Material & { map?: Texture | null } }) => {
    if (material?.map) renderer.initTexture(material.map);
    (userData.textures as readonly Texture[] | undefined)?.forEach((texture) => renderer.initTexture(texture));
  });
  await breathe();
  // One picture of every place, so no shape is met for the first time on the way.
  const culled: Object3D[] = [];
  const hidden: Object3D[] = [];
  scene.traverse((object) => {
    if (object.frustumCulled) culled.push(object);
    if (!object.visible) hidden.push(object);
    object.frustumCulled = false;
    object.visible = true;
  });
  const places = Object.values(landmarks).map(({ group }) => group);
  for (const place of [null, ...places]) {
    places.forEach((group) => (group.visible = group === place));
    // First without the glow and the finish: those ask the card a question, and the
    // page would stand still until the whole city is on it.
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    await settled(renderer);
    composer.render();
    await settled(renderer);
    step();
  }
  places.forEach((group) => (group.visible = true));
  culled.forEach((object) => (object.frustumCulled = true));
  hidden.forEach((object) => (object.visible = false));

  return {
    resize: (nextWidth, nextHeight, ratio, measured) => {
      nextRooms = measured;
      if (size.width === nextWidth && size.height === nextHeight && size.ratio === ratio) return;
      Object.assign(size, { width: nextWidth, height: nextHeight, ratio });
      applySize();
    },
    draw,
    pick,
    celebrate,
    tryMachine: () => landmarks.machines?.tryIt?.(shownAt - STOPS.indexOf("machines"), now),
    setQuality: (level) => {
      quality = LEVELS[light ? "light" : "full"][level];
      applySize();
    },
    dispose: () => {
      scene.traverse((object) => {
        const { geometry, material } = object as Partial<Mesh>;
        geometry?.dispose();
        (object.userData.textures as readonly Texture[] | undefined)?.forEach((texture) => texture.dispose());
        for (const one of [material].flat()) {
          (one as (Material & { map?: { dispose: () => void } }) | undefined)?.map?.dispose();
          one?.dispose();
        }
      });
      reflections.dispose();
      ground.dispose();
      composer.passes.forEach((pass) => pass.dispose());
      composer.dispose();
      renderer.dispose();
    },
  };
}
