import * as THREE from 'three';

function makePlushTextures() {
  const size = 256;
  const color = document.createElement('canvas');
  color.width = color.height = size;
  const colorCtx = color.getContext('2d');
  colorCtx.fillStyle = '#f7f7f7';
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

  for (let i = 0; i < 3100; i++) {
    const x = random() * size;
    const y = random() * size;
    const length = 1 + random() * 3.2;
    const angle = random() * Math.PI;
    const alpha = 0.08 + random() * 0.16;
    colorCtx.strokeStyle = random() > 0.48 ? `rgba(255,255,255,${alpha})` : `rgba(92,98,112,${alpha})`;
    colorCtx.lineWidth = 0.45 + random() * 0.55;
    colorCtx.beginPath();
    colorCtx.moveTo(x, y);
    colorCtx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    colorCtx.stroke();

    const shade = random() > 0.5 ? 188 + Math.floor(random() * 55) : 70 + Math.floor(random() * 55);
    heightCtx.strokeStyle = `rgba(${shade},${shade},${shade},0.3)`;
    heightCtx.lineWidth = 0.7;
    heightCtx.beginPath();
    heightCtx.moveTo(x, y);
    heightCtx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    heightCtx.stroke();
  }

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.2, 3.2);
  map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(height);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.copy(map.repeat);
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
  const gradient = ctx.createLinearGradient(0, 0, 1024, 680);
  gradient.addColorStop(0, '#d8d4f2');
  gradient.addColorStop(0.42, '#f3d8cc');
  gradient.addColorStop(1, '#ead4b9');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 680);

  const glow = ctx.createRadialGradient(675, 250, 20, 675, 250, 470);
  glow.addColorStop(0, 'rgba(255,244,211,0.95)');
  glow.addColorStop(0.45, 'rgba(255,222,204,0.46)');
  glow.addColorStop(1, 'rgba(255,222,204,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 680);

  const discs = [
    [140, 165, 92, '#fff4cc', 0.42],
    [265, 330, 48, '#f9cbbf', 0.38],
    [820, 120, 112, '#d6f4f2', 0.28],
    [895, 355, 62, '#fff0c7', 0.34],
    [700, 492, 72, '#e6d6ff', 0.28],
    [112, 490, 58, '#d2eff4', 0.24],
    [500, 108, 38, '#ffffff', 0.3]
  ];
  for (const [x, y, radius, color, alpha] of discs) {
    const disc = ctx.createRadialGradient(x, y, radius * 0.25, x, y, radius);
    disc.addColorStop(0, color);
    disc.addColorStop(0.76, color);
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

function createDoll() {
  const plush = makePlushTextures();
  const furMaterial = (color, sheenColor, options = {}) => new THREE.MeshPhysicalMaterial({
    color,
    map: plush.map,
    bumpMap: plush.bump,
    bumpScale: options.bumpScale ?? 0.052,
    roughness: options.roughness ?? 0.9,
    metalness: 0,
    sheen: options.sheen ?? 1,
    sheenColor: new THREE.Color(sheenColor),
    sheenRoughness: 0.7,
    clearcoat: 0
  });

  const materials = {
    blue: furMaterial(0x2f70c7, 0x91d0ff),
    darkBlue: furMaterial(0x173e81, 0x6f9fe4, { bumpScale: 0.06 }),
    lightBlue: furMaterial(0x72b8ec, 0xc8efff),
    belly: furMaterial(0x8bcfee, 0xe1f7ff),
    earInner: furMaterial(0xb183d0, 0xf4c8ee, { roughness: 0.84 }),
    toePad: furMaterial(0x8d82c8, 0xe2d8ff, { roughness: 0.84 }),
    eye: new THREE.MeshPhysicalMaterial({
      color: 0x05090d,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 2.4
    }),
    nose: new THREE.MeshPhysicalMaterial({ color: 0x111a33, roughness: 0.24, clearcoat: 0.72 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x170b19, roughness: 0.8 }),
    tongue: new THREE.MeshPhysicalMaterial({ color: 0xee7ca8, roughness: 0.7, sheen: 0.5 }),
    tooth: new THREE.MeshPhysicalMaterial({ color: 0xfffbef, roughness: 0.35, clearcoat: 0.65 }),
    highlight: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    claw: new THREE.MeshPhysicalMaterial({ color: 0x14294f, roughness: 0.42, clearcoat: 0.4 })
  };

  const root = new THREE.Group();
  root.name = 'Stitch plush portrait subject';
  const sphere = new THREE.SphereGeometry(1, 48, 32);

  function addEllipsoid(parent, material, name, position, scale, rotation = [0, 0, 0]) {
    const mesh = new THREE.Mesh(sphere, material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addCapsule(parent, radius, length, material, name, position, rotation = [0, 0, 0], scale = [1, 1, 1]) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 8, 24), material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Soft seated body, belly insert and back patches.
  addEllipsoid(root, materials.blue, 'plush pear body', [0, -0.82, 0.08], [1.02, 0.98, 0.82]);
  addEllipsoid(root, materials.belly, 'pale belly patch', [0, -0.76, -0.69], [0.64, 0.7, 0.19]);
  addEllipsoid(root, materials.darkBlue, 'back patch left', [-0.43, -0.58, 0.79], [0.36, 0.3, 0.075]);
  addEllipsoid(root, materials.darkBlue, 'back patch right', [0.43, -0.53, 0.8], [0.3, 0.25, 0.07]);

  // Oversized head and pale muzzle.
  addEllipsoid(root, materials.blue, 'large plush head', [0, 1.06, -0.02], [1.14, 0.94, 0.89]);
  addEllipsoid(root, materials.lightBlue, 'muzzle mask', [0, 0.72, -0.79], [0.71, 0.42, 0.25]);
  addEllipsoid(root, materials.blue, 'left cheek', [-0.64, 0.82, -0.69], [0.36, 0.31, 0.22]);
  addEllipsoid(root, materials.blue, 'right cheek', [0.64, 0.82, -0.69], [0.36, 0.31, 0.22]);

  // The long floppy ears are angled outward and carry a contrasting inner panel.
  const ears = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.name = side < 0 ? 'left long ear' : 'right long ear';
    ear.position.set(side * 1.06, 1.33, 0.02);
    ear.rotation.z = -side * 1.08;
    root.add(ear);
    addCapsule(ear, 0.35, 1.24, materials.darkBlue, 'outer plush ear', [0, 0.72, 0], [0, 0, 0], [1, 1, 0.5]);
    addCapsule(ear, 0.255, 0.91, materials.earInner, 'ear inner panel', [0, 0.68, -0.175], [0, 0, 0], [1, 1, 0.5]);
    addEllipsoid(ear, materials.earInner, 'ear tip accent', [0, 1.38, -0.17], [0.22, 0.29, 0.08]);
    ears.push(ear);
  }

  // Wide-set glossy eyes with blue rims and layered catchlights.
  for (const side of [-1, 1]) {
    addEllipsoid(root, materials.lightBlue, 'eye surround', [side * 0.48, 1.29, -0.765], [0.37, 0.46, 0.13], [0, 0, side * -0.08]);
    addEllipsoid(root, materials.eye, 'oversized glossy eye', [side * 0.48, 1.27, -0.87], [0.255, 0.34, 0.118], [0, 0, side * -0.08]);
    addEllipsoid(root, materials.highlight, 'large eye catchlight', [side * 0.48 - 0.07, 1.39, -0.982], [0.074, 0.092, 0.027]);
    addEllipsoid(root, materials.highlight, 'small eye catchlight', [side * 0.48 + 0.075, 1.18, -0.982], [0.032, 0.039, 0.02]);
  }

  // Nose, broad grin, tongue and two small upper teeth.
  addEllipsoid(root, materials.nose, 'rounded dark nose', [0, 0.87, -1.045], [0.235, 0.165, 0.145]);
  const smile = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.64, 0.57, -0.985),
    new THREE.Vector3(-0.34, 0.36, -1.065),
    new THREE.Vector3(0, 0.31, -1.105),
    new THREE.Vector3(0.34, 0.36, -1.065),
    new THREE.Vector3(0.64, 0.57, -0.985)
  ]);
  const smileMesh = new THREE.Mesh(new THREE.TubeGeometry(smile, 48, 0.052, 10, false), materials.mouth);
  smileMesh.name = 'wide embroidered smile';
  smileMesh.castShadow = true;
  root.add(smileMesh);
  addEllipsoid(root, materials.tongue, 'pink felt tongue', [0, 0.405, -1.087], [0.25, 0.1, 0.055]);
  for (const x of [-0.3, 0.3]) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.2, 16), materials.tooth);
    tooth.name = 'small upper tooth';
    tooth.position.set(x, 0.405, -1.118);
    tooth.rotation.z = Math.PI;
    tooth.castShadow = true;
    root.add(tooth);
  }

  // Head tuft, arms, paws, feet and toe pads.
  addEllipsoid(root, materials.darkBlue, 'tuft left', [-0.2, 2.03, 0.03], [0.18, 0.46, 0.18], [0, 0, 0.3]);
  addEllipsoid(root, materials.darkBlue, 'tuft center', [0, 2.15, 0.06], [0.2, 0.54, 0.19], [0, 0, 0]);
  addEllipsoid(root, materials.darkBlue, 'tuft right', [0.2, 2.04, 0.04], [0.18, 0.44, 0.18], [0, 0, -0.3]);

  for (const side of [-1, 1]) {
    addCapsule(root, 0.26, 0.76, materials.blue, 'soft arm', [side * 0.94, -0.43, -0.08], [-0.12, 0, -side * 0.34]);
    addEllipsoid(root, materials.blue, 'round paw', [side * 1.08, -0.95, -0.19], [0.29, 0.29, 0.31]);
    for (let i = -1; i <= 1; i++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.17, 14), materials.claw);
      claw.name = 'small paw claw';
      claw.position.set(side * 1.08 + i * 0.13, -1.07, -0.43 - Math.abs(i) * 0.025);
      claw.rotation.x = -Math.PI / 2;
      claw.castShadow = true;
      root.add(claw);
    }

    addEllipsoid(root, materials.blue, 'seated foot', [side * 0.64, -1.75, -0.46], [0.49, 0.33, 0.67], [0.06, side * 0.08, 0]);
    addEllipsoid(root, materials.toePad, 'large foot pad', [side * 0.61, -1.78, -1.065], [0.3, 0.18, 0.07]);
    for (let i = -1; i <= 1; i++) {
      addEllipsoid(root, materials.toePad, 'three toe pads', [side * 0.61 + i * 0.2, -1.59 + Math.abs(i) * 0.03, -1.055], [0.095, 0.11, 0.052]);
    }
  }

  addEllipsoid(root, materials.darkBlue, 'round tail', [0, -1.27, 0.78], [0.39, 0.37, 0.42], [-0.15, 0, 0]);

  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.28),
    new THREE.MeshBasicMaterial({ map: makeTagTexture(), toneMapped: false, side: THREE.DoubleSide })
  );
  tag.name = 'stitched back label';
  tag.position.set(0, -0.63, 0.905);
  root.add(tag);

  root.userData.ears = ears.map((ear, index) => ({ ear, rest: ear.rotation.z, side: index === 0 ? -1 : 1 }));
  return root;
}

function createBackdrop() {
  const group = new THREE.Group();
  group.name = 'viewfinder studio backdrop';
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 11),
    new THREE.MeshBasicMaterial({ map: makeBackdropTexture(), side: THREE.DoubleSide, toneMapped: false })
  );
  wall.name = 'pastel bokeh backdrop';
  wall.position.set(0, 1.1, 14.25);
  group.add(wall);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 9.5),
    new THREE.MeshStandardMaterial({ color: 0xdcc8bd, roughness: 0.84, metalness: 0 })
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
        opacity: 0.18 + (index % 3) * 0.05,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false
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

