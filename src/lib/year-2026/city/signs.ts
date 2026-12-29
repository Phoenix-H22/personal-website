import {
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
} from "three";

const TEXT_SIZE = 96;

interface SignOptions {
  /** Draws a tube around the text, like a shop sign. */
  framed?: boolean;
  /** Height of the sign in the world. */
  height: number;
  /** Above 1 the light spills over into the bloom. */
  glow?: number;
}

function drawSign(text: string, color: string, family: string, framed: boolean) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const font = `600 ${TEXT_SIZE}px ${family}`;
  context.font = font;
  const padding = framed ? 54 : 26;
  canvas.width = Math.ceil(context.measureText(text).width) + padding * 2;
  canvas.height = Math.round(TEXT_SIZE * 1.25) + (framed ? 56 : 24);

  if (framed) {
    context.fillStyle = "rgba(4, 9, 18, 0.97)";
    context.beginPath();
    context.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 26);
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 7;
    context.stroke();
  }
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = color;
  context.fillText(text, canvas.width / 2, canvas.height / 2 + 5);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, ratio: canvas.width / canvas.height };
}

/** A sign fixed to a building. */
export function sign(
  text: string,
  color: string,
  family: string,
  { framed = true, height, glow = 1.7 }: SignOptions,
): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const { texture, ratio } = drawSign(text, color, family, framed);
  return new Mesh(
    new PlaneGeometry(height * ratio, height),
    new MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: DoubleSide,
      color: new Color().setScalar(glow),
    }),
  );
}

/** Text that floats in the air and always faces the visitor. */
export function floatingLabel(
  text: string,
  color: string,
  family: string,
  height: number,
  framed = false,
): Sprite {
  const { texture, ratio } = drawSign(text, color, family, framed);
  const label = new Sprite(
    new SpriteMaterial({ map: texture, depthWrite: false, color: new Color().setScalar(1.35) }),
  );
  label.scale.set(height * ratio, height, 1);
  return label;
}
