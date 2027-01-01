import * as THREE from 'three';

function makePlushTextures() {
  const size = 256;
  const color = document.createElement('canvas');
  color.width = color.height = size;
  const colorCtx = color.getContext('2d');
  colorCtx.fillStyle = '#f2f2f2';
  colorCtx.fillRect(0, 0, size, size);

  const height = document.createElement('canvas');
  height.width = height.height = size;
  const heightCtx = height.getContext('2d');
  heightCtx.fillStyle = '#808080';
  heightCtx.fillRect(0, 0, size, size);

  let seed = 7411;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Short, slightly curled fibres give the minky plush its soft pile.
  for (let i = 0; i < 4200; i++) {
    const x = random() * size;
    const y = random() * size;
    const length = 1.4 + random() * 4.4;
    const angle = random() * Math.PI * 2;
    const curl = (random() - 0.5) * 1.4;
    const alpha = 0.07 + random() * 0.17;
    colorCtx.strokeStyle = random() > 0.46 ? `rgba(255,255,255,${alpha})` : `rgba(58,70,92,${alpha})`;
    colorCtx.lineWidth = 0.5 + random() * 0.7;
    colorCtx.beginPath();
    colorCtx.moveTo(x, y);
    const mx = x + Math.cos(angle + curl) * length * 0.55;
    const my = y + Math.sin(angle + curl) * length * 0.55;
    colorCtx.quadraticCurveTo(mx, my, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    colorCtx.stroke();

    const shade = random() > 0.5 ? 192 + Math.floor(random() * 55) : 64 + Math.floor(random() * 58);
    heightCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.34)`;
    heightCtx.lineWidth = 0.85;
    heightCtx.beginPath();
    heightCtx.moveTo(x, y);
    heightCtx.quadraticCurveTo(mx, my, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    heightCtx.stroke();
  }

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.8, 2.8);
  map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(height);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.copy(map.repeat);
  bump.anisotropy = 4;
  return { map, bump };
}

function makeTagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f3e8d2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#bd4e2c';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = '#9d3f27';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 52px Arial Narrow, Arial, sans-serif';
  ctx.fillText('STITCH', canvas.width / 2, 82);
  ctx.font = '700 24px Arial Narrow, Arial, sans-serif';
  ctx.fillText('EXPERIMENT 626', canvas.width / 2, 135);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeBackdropTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(80, 40, 980, 620);
  gradient.addColorStop(0, '#a2b4f0');
  gradient.addColorStop(0.3, '#c5c0f2');
  gradient.addColorStop(0.58, '#eed0e3');
  gradient.addColorStop(0.82, '#f9d7cf');
  gradient.addColorStop(1, '#f6cec0');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 680);

  // A warm key glow on the right, balanced by a cool wash on the left.
  const glow = ctx.createRadialGradient(700, 250, 20, 700, 250, 430);
  glow.addColorStop(0, 'rgba(255,241,224,0.76)');
  glow.addColorStop(0.42, 'rgba(255,219,208,0.36)');
  glow.addColorStop(1, 'rgba(255,219,208,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 680);

  const cool = ctx.createRadialGradient(230, 220, 20, 230, 220, 390);
  cool.addColorStop(0, 'rgba(164,205,246,0.55)');
  cool.addColorStop(0.55, 'rgba(164,205,246,0.18)');
  cool.addColorStop(1, 'rgba(164,205,246,0)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, 1024, 680);

  const discs = [
    [150, 170, 96, '#fff0c2', 0.46],
    [292, 348, 50, '#ffc7bd', 0.36],
    [848, 116, 110, '#c5f1f0', 0.36],
    [900, 360, 68, '#ffe9b8', 0.4],
    [716, 500, 78, '#e4ccff', 0.32],
    [118, 495, 62, '#bfe7f4', 0.3],
    [510, 96, 42, '#ffffff', 0.34],
    [590, 380, 30, '#fff2d0', 0.3]
  ];
  for (const [x, y, radius, color, alpha] of discs) {
    const disc = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius);
    disc.addColorStop(0, color);
    disc.addColorStop(0.78, color);
    disc.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeMoldedSphere(widthSegments, heightSegments, mold) {
  const geometry = new THREE.SphereGeometry(1, widthSegments, heightSegments);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    mold(vertex.x, vertex.y, vertex.z, vertex);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// Long, broad plush ear: pointed at the hidden root, swelling to a soft leaf
// and tapering to a rounded tip that curls slightly outwards.
function earOutline(side, { length, bend, width, offsetY = 0 }) {
  const samples = 52;
  const right = [];
  const left = [];
  for (let i = 0; i <= samples; i++) {
    const t = 0.001 + (0.998 * i) / samples;
    const centre = side * bend * t * t;
    const swell = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.8))), 0.8);
    const halfWidth = width * swell;
    const y = offsetY + length * t;
    right.push([centre + halfWidth, y]);
    left.push([centre - halfWidth, y]);
  }
  let points = right.concat(left.reverse());
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  if (area < 0) points = points.reverse();
  return points.map(([x, y]) => new THREE.Vector2(x, y));
}

function extrudePlushShape(points, { depth, bevelThickness, bevelSize, bevelSegments }) {
  const shape = new THREE.Shape(points);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 1,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments
  });
  geometry.computeBoundingBox();
  const centreZ = (geometry.boundingBox.min.z + geometry.boundingBox.max.z) * 0.5;
  geometry.translate(0, 0, -centreZ);
  geometry.computeBoundingBox();
  geometry.computeVertexNormals();
  return geometry;
}

function createDoll() {
  const plush = makePlushTextures();
  const furMaterial = (color, sheenColor, options = {}) => new THREE.MeshPhysicalMaterial({
    color,
    map: plush.map,
    bumpMap: plush.bump,
    bumpScale: options.bumpScale ?? 0.06,
    roughness: options.roughness ?? 0.88,
    metalness: 0,
    sheen: options.sheen ?? 1,
    sheenColor: new THREE.Color(sheenColor),
    sheenRoughness: options.sheenRoughness ?? 0.62,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    clearcoat: 0
  });

  const materials = {
    blue: furMaterial(0x2f76da, 0x8acbff),
    earOuter: furMaterial(0x2f70da, 0x8cc6ff, { bumpScale: 0.07 }),
    darkBlue: furMaterial(0x1a4699, 0x6aa0ee, { bumpScale: 0.068 }),
    lightBlue: furMaterial(0x63b6f1, 0xb9e8ff, { bumpScale: 0.05 }),
    muzzle: furMaterial(0xaee2fc, 0xe6f8ff, { bumpScale: 0.042, sheen: 0.6, emissive: 0x1f6a9c, emissiveIntensity: 0.62 }),
    belly: furMaterial(0x8ad1f8, 0xd0f0ff, { bumpScale: 0.046, sheen: 0.8, emissive: 0x164c73, emissiveIntensity: 0.32 }),
    earInner: furMaterial(0xd9a4ee, 0xffdaf6, { bumpScale: 0.05, roughness: 0.84, sheenRoughness: 0.55, emissive: 0x5d2a78, emissiveIntensity: 0.38 }),
    toePad: furMaterial(0xa79af0, 0xe4deff, { bumpScale: 0.03, roughness: 0.82, sheen: 0.7, emissive: 0x382c86, emissiveIntensity: 0.34 }),
    eye: new THREE.MeshPhysicalMaterial({
      color: 0x04070d,
      roughness: 0.07,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.035,
      envMapIntensity: 2.6
    }),
    nose: new THREE.MeshPhysicalMaterial({
      color: 0x101a36,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      sheen: 0.5,
      sheenColor: new THREE.Color(0x3c68b8),
      sheenRoughness: 0.4
    }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x280d20, roughness: 0.78, metalness: 0 }),
    tongue: new THREE.MeshPhysicalMaterial({ color: 0xf686b0, roughness: 0.58, clearcoat: 0.16, clearcoatRoughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color(0xffc6da) }),
    tooth: new THREE.MeshPhysicalMaterial({ color: 0xfffdf6, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.2, emissive: 0xb8c4dc, emissiveIntensity: 0.42 }),
    highlight: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    claw: new THREE.MeshPhysicalMaterial({ color: 0x11234c, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.3 })
  };

  const root = new THREE.Group();
  root.name = 'Stitch plush portrait subject';
  const sphere = new THREE.SphereGeometry(1, 56, 38);

  function addEllipsoid(parent, material, name, position, scale, rotation = [0, 0, 0], geometry = sphere) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addCapsule(parent, radius, length, material, name, position, rotation = [0, 0, 0]) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 10, 28), material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Pear-shaped torso, wider low down like a seated plush.
  const bodyGeometry = makeMoldedSphere(56, 40, (x, y, z, v) => {
    v.set(x * 0.98 * (1 - 0.14 * y), y * 1.03, z * 0.87 * (1 - 0.05 * y));
  });
  addEllipsoid(root, materials.blue, 'pear shaped plush torso', [0, -0.83, 0.08], [1, 1, 1], [0, 0, 0], bodyGeometry);
  addEllipsoid(root, materials.belly, 'pale belly applique', [0, -0.72, -0.665], [0.6, 0.72, 0.175]);
  addEllipsoid(root, materials.darkBlue, 'back patch left', [-0.43, -0.57, 0.795], [0.39, 0.32, 0.095], [0.05, 0.38, 0.16]);
  addEllipsoid(root, materials.darkBlue, 'back patch right', [0.4, -0.48, 0.8], [0.31, 0.26, 0.09], [0.02, -0.34, -0.14]);

  // Oversized koala-like head with broad cheeks.
  const headGeometry = makeMoldedSphere(76, 54, (x, y, z, v) => {
    const cheek = 1 + 0.118 * Math.exp(-Math.pow((y + 0.24) / 0.5, 2));
    v.set(x * 1.27 * cheek, y * 1.0, z * 0.97 * (1 + 0.015 * (1 - y)));
  });
  addEllipsoid(root, materials.blue, 'large plush head', [0, 1.08, -0.03], [1, 1, 1], [0, 0, 0], headGeometry);

  // Pale, protruding muzzle that carries the nose and grin.
  const muzzleCentre = new THREE.Vector3(0, 0.705, -0.8);
  const muzzleScale = new THREE.Vector3(0.9, 0.505, 0.41);
  addEllipsoid(root, materials.muzzle, 'pale blue muzzle', muzzleCentre.toArray(), muzzleScale.toArray());
  function muzzleFrontZ(x, y) {
    const nx = x / muzzleScale.x;
    const ny = (y - muzzleCentre.y) / muzzleScale.y;
    const remaining = Math.max(0, 1 - nx * nx - ny * ny);
    return muzzleCentre.z - muzzleScale.z * Math.sqrt(remaining);
  }

  // Two broad leaf-shaped ears with a raised lavender inner panel.
  const ears = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.name = side < 0 ? 'left long ear' : 'right long ear';
    ear.position.set(side * 1.05, 1.47, 0.04);
    ear.rotation.z = -side * 1.01;

    const outerPoints = earOutline(side, { length: 1.9, bend: 0.22, width: 0.48 });
    const outerGeometry = extrudePlushShape(outerPoints, { depth: 0.14, bevelThickness: 0.105, bevelSize: 0.075, bevelSegments: 8 });
    const outerHalf = outerGeometry.boundingBox.max.z;
    const outer = new THREE.Mesh(outerGeometry, materials.earOuter);
    outer.name = 'leaf shaped outer ear';
    outer.castShadow = true;
    outer.receiveShadow = true;
    ear.add(outer);

    const innerPoints = earOutline(side, { length: 1.42, bend: 0.16, width: 0.31, offsetY: 0.29 });
    const innerGeometry = extrudePlushShape(innerPoints, { depth: 0.035, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 7 });
    const innerHalf = innerGeometry.boundingBox.max.z;
    const inner = new THREE.Mesh(innerGeometry, materials.earInner);
    inner.name = 'lavender inner ear panel';
    inner.position.z = innerHalf - outerHalf - 0.032;
    inner.castShadow = true;
    inner.receiveShadow = true;
    ear.add(inner);

    root.add(ear);
    ears.push(ear);
  }

  // Wide-set glossy black eyes with pale blue rims and glued-on catchlights.
  const eyeSurrounds = [];
  for (const side of [-1, 1]) {
    const tilt = side * -0.085;
    addEllipsoid(root, materials.lightBlue, 'pale blue eye rim', [side * 0.545, 1.325, -0.845], [0.38, 0.448, 0.13], [0, 0, tilt]);
    eyeSurrounds.push(side);
    const eye = new THREE.Group();
    eye.name = side < 0 ? 'left glossy eye' : 'right glossy eye';
    eye.position.set(side * 0.545, 1.32, -0.9);
    eye.rotation.z = tilt;
    root.add(eye);
    addEllipsoid(eye, materials.eye, 'large glossy oval eye', [0, 0, 0], [0.275, 0.345, 0.14]);
    addEllipsoid(eye, materials.highlight, 'large eye catchlight', [-0.082, 0.112, -0.128], [0.064, 0.082, 0.022]);
    addEllipsoid(eye, materials.highlight, 'small eye catchlight', [0.078, -0.085, -0.128], [0.029, 0.036, 0.018]);
  }

  // Broad, slightly heart-shaped navy nose sitting at the top of the muzzle.
  const noseGeometry = makeMoldedSphere(44, 30, (x, y, z, v) => {
    const taper = 0.74 + 0.26 * (y * 0.5 + 0.5);
    v.set(x * 0.305 * taper, y * 0.215, z * 0.205 * (0.88 + 0.12 * (y * 0.5 + 0.5)));
  });
  addEllipsoid(root, materials.nose, 'large navy nose', [0, 0.938, -1.1], [1, 1, 1], [0, 0, 0], noseGeometry);

  // Wide open crescent smile that hugs the muzzle, with a felt tongue and two tiny fangs.
  const mouthCornerY = 0.755;
  const topDrop = 0.215;
  const bottomDrop = 0.49;
  const mouthHalfWidth = 0.685;
  const topLip = (s) => mouthCornerY - topDrop * Math.pow(Math.max(0, 1 - s * s), 0.8);
  const bottomLip = (s) => mouthCornerY - bottomDrop * Math.pow(Math.max(0, 1 - s * s), 0.9);
  const mouthPoints = [];
  for (let i = 0; i <= 40; i++) {
    const s = -1 + (2 * i) / 40;
    mouthPoints.push(new THREE.Vector2(mouthHalfWidth * s, topLip(s)));
  }
  for (let i = 39; i >= 1; i--) {
    const s = -1 + (2 * i) / 40;
    mouthPoints.push(new THREE.Vector2(mouthHalfWidth * s, bottomLip(s)));
  }
  const mouthGeometry = extrudePlushShape(mouthPoints, { depth: 0.05, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 5 });
  const mouthPosition = mouthGeometry.attributes.position;
  const mouthLift = 0.022;
  for (let i = 0; i < mouthPosition.count; i++) {
    const x = mouthPosition.getX(i);
    const y = mouthPosition.getY(i);
    mouthPosition.setZ(i, mouthPosition.getZ(i) + muzzleFrontZ(x, y) + mouthLift);
  }
  mouthPosition.needsUpdate = true;
  mouthGeometry.computeVertexNormals();
  const mouth = new THREE.Mesh(mouthGeometry, materials.mouth);
  mouth.name = 'wide open stitched smile';
  mouth.castShadow = false;
  root.add(mouth);

  addEllipsoid(root, materials.tongue, 'pink felt tongue', [0, 0.345, muzzleFrontZ(0, 0.345) - 0.006], [0.245, 0.122, 0.072], [0.1, 0, 0]);
  for (const x of [-0.24, 0.24]) {
    const top = topLip(x / mouthHalfWidth);
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.17, 18), materials.tooth);
    tooth.name = 'small upper tooth';
    tooth.position.set(x, top - 0.072, muzzleFrontZ(x, top - 0.03) - 0.06);
    tooth.rotation.z = Math.PI;
    tooth.castShadow = true;
    root.add(tooth);
  }

  // Three soft navy fur tufts on the crown.
  addEllipsoid(root, materials.darkBlue, 'tuft left', [-0.21, 2.235, 0.025], [0.14, 0.29, 0.14], [0.1, 0, 0.4]);
  addEllipsoid(root, materials.darkBlue, 'tuft centre', [-0.015, 2.295, 0.005], [0.155, 0.36, 0.15], [0.08, 0, 0.08]);
  addEllipsoid(root, materials.darkBlue, 'tuft right', [0.2, 2.23, 0.025], [0.14, 0.275, 0.14], [0.1, 0, -0.38]);

  // Arms hang forward beside the belly, ending in rounded paws with dark claws.
  for (const side of [-1, 1]) {
    addCapsule(root, 0.275, 0.66, materials.blue, 'soft arm', [side * 0.9, -0.4, -0.02], [0.16, 0, side * 0.38]);
    addEllipsoid(root, materials.blue, 'round plush paw', [side * 1.13, -0.995, -0.16], [0.31, 0.3, 0.335], [0.08, 0, side * 0.12]);
    for (let i = -1; i <= 1; i++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.18, 16), materials.claw);
      claw.name = 'small paw claw';
      claw.position.set(side * 1.13 + i * 0.128, -1.085 + Math.abs(i) * 0.028, -0.425 + Math.abs(i) * 0.035);
      claw.rotation.x = -Math.PI / 2;
      claw.castShadow = true;
      root.add(claw);
    }

    // Big splayed feet with lavender sole pads.
    addEllipsoid(root, materials.blue, 'seated plush foot', [side * 0.63, -1.73, -0.4], [0.505, 0.34, 0.7], [0.05, side * 0.1, 0]);
    addEllipsoid(root, materials.toePad, 'large foot pad', [side * 0.63, -1.79, -1.055], [0.325, 0.2, 0.075], [0.1, side * 0.1, 0]);
    for (let i = -1; i <= 1; i++) {
      addEllipsoid(root, materials.toePad, 'three toe pads', [side * 0.63 + side * i * 0.205, -1.56 + Math.abs(i) * 0.036, -1.028 + Math.abs(i) * 0.028], [0.104, 0.122, 0.062], [0.12, side * 0.1, 0]);
    }
  }

  addEllipsoid(root, materials.darkBlue, 'round navy tail', [0, -1.25, 0.88], [0.4, 0.38, 0.43], [-0.15, 0, 0]);

  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.28),
    new THREE.MeshBasicMaterial({ map: makeTagTexture(), toneMapped: false, side: THREE.DoubleSide })
  );
  tag.name = 'stitched back label';
  tag.position.set(0, -0.63, 0.957);
  root.add(tag);

  root.userData.ears = ears.map((ear, index) => ({ ear, rest: ear.rotation.z, side: index === 0 ? -1 : 1 }));
  root.userData.eyeSurrounds = eyeSurrounds;
  return root;
}

function createBackdrop() {
  const group = new THREE.Group();
  group.name = 'viewfinder studio backdrop';
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 11),
    new THREE.MeshBasicMaterial({ map: makeBackdropTexture(), side: THREE.DoubleSide })
  );
  wall.name = 'pastel bokeh backdrop';
  wall.position.set(0, 1.1, 14.25);
  group.add(wall);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 9.5),
    new THREE.MeshStandardMaterial({ color: 0xe6c8c4, roughness: 0.82, metalness: 0 })
  );
  floor.name = 'portrait set floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -2.315, 9.85);
  group.add(floor);

  const bokehColors = [0xffe9bd, 0xbde5ec, 0xe6c8f4, 0xffd1ba];
  const bokehData = [
    [-2.75, 1.9, 0.62], [2.65, 1.45, 0.5], [-1.95, -1.3, 0.34], [2.95, -1.2, 0.46],
    [-0.3, 2.2, 0.28], [1.4, 2.0, 0.25], [-3.1, 0.2, 0.28], [3.35, 0.15, 0.3]
  ];
  bokehData.forEach(([x, y, radius], index) => {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 40),
      new THREE.MeshBasicMaterial({
        color: bokehColors[index % bokehColors.length],
        transparent: true,
        opacity: 0.22 + (index % 3) * 0.06,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    disc.name = 'soft bokeh light';
    disc.position.set(x, y, 13.82 + index * 0.012);
    disc.renderOrder = 1;
    group.add(disc);
  });

  group.traverse((object) => object.layers.set(1));
  return group;
}

export function createStitchStudio() {
  const doll = createDoll();
  doll.traverse((object) => {
    if (object.isMesh) {
      object.layers.enable(1);
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  const pedestal = new THREE.Group();
  pedestal.name = 'plush portrait pedestal';
  const supportBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.78, 0.32, 72),
    new THREE.MeshStandardMaterial({ color: 0x181c1d, metalness: 0.42, roughness: 0.62 })
  );
  supportBase.name = 'portrait pedestal plinth extension';
  supportBase.position.y = -3.15;
  supportBase.castShadow = true;
  supportBase.receiveShadow = true;
  pedestal.add(supportBase);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(1.23, 1.34, 0.72, 64),
    new THREE.MeshPhysicalMaterial({ color: 0xe2c9b6, roughness: 0.72, clearcoat: 0.12, clearcoatRoughness: 0.6 })
  );
  body.position.y = -2.55;
  body.castShadow = true;
  body.receiveShadow = true;
  pedestal.add(body);
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(1.235, 0.055, 12, 72),
    new THREE.MeshStandardMaterial({ color: 0xc36a44, metalness: 0.34, roughness: 0.38 })
  );
  trim.name = 'pedestal copper piping';
  trim.rotation.x = Math.PI / 2;
  trim.position.y = -2.17;
  trim.castShadow = true;
  pedestal.add(trim);
  pedestal.traverse((object) => {
    if (object.isMesh && object !== supportBase) object.layers.enable(1);
  });
  pedestal.position.z = 0.16;
  doll.add(pedestal);

  const backdrop = createBackdrop();
  return {
    doll,
    backdrop,
    animate(time) {
      doll.rotation.y = Math.sin(time * 0.72) * 0.018;
      for (const entry of doll.userData.ears) {
        entry.ear.rotation.z = entry.rest + Math.sin(time * 1.35 + entry.side * 0.8) * 0.018;
      }
    }
  };
}
