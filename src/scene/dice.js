import * as THREE from "three";

const FACE_PX = 256;
const PIP_RADIUS = 0.085; // fraction of the face
const FACE_COLOR = "#ffffff"; // tinted by the cube color through material.color
const PIP_COLOR = "#161616";
/** Pip centers per value, in face fractions. */
const PIPS = {
  1: [[0.5, 0.5]],
  2: [[0.27, 0.27], [0.73, 0.73]],
  3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]],
  4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]],
  5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
  6: [[0.27, 0.25], [0.73, 0.25], [0.27, 0.5], [0.73, 0.5], [0.27, 0.75], [0.73, 0.75]],
};
/** Box face order is +x, -x, +y, -y, +z, -z. Opposite faces add to 7; the camera sees +x, +y, +z = 1, 2, 3. */
const FACE_VALUES = [1, 6, 2, 5, 3, 4];

let textures;

/**
 * Query (creates canvases once, then cached). One CanvasTexture per die face value 1..6.
 */
function faceTextures() {
  textures ||= FACE_VALUES.map((value) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = FACE_PX;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = FACE_COLOR;
    ctx.fillRect(0, 0, FACE_PX, FACE_PX);
    ctx.fillStyle = PIP_COLOR;
    for (const [x, y] of PIPS[value]) {
      ctx.beginPath();
      ctx.arc(x * FACE_PX, y * FACE_PX, PIP_RADIUS * FACE_PX, 0, Math.PI * 2);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
  return textures;
}

/**
 * Command (allocates GPU materials). Six materials for one die, in box face order.
 *
 * Returns:
 *     THREE.MeshPhysicalMaterial[6]
 */
export function diceMaterials() {
  return faceTextures().map((map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }));
}
