import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  makeApertureRingTexture,
  makeCounterTexture,
  makeDistanceScaleTexture,
  makeFrontRingDecal,
  makeHotShoeTexture,
  makeLabelTexture,
  makeLensCoatingTexture,
  makeLeatherTextures,
  makeMemoTexture,
  makeShutterDialTexture,
  SANS,
  SERIF
} from './textures.js';
import {
  createLensOpticalTrain,
  createReflexOpticalPath,
  createTopMechanism
} from './optics.js';

const AXIS_Y = -0.18;
const APERTURE_VALUES = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
const FOCUS_VALUES = ['∞', '10', '5', '3', '2', '1.5', '1.2', '1', '0.8', '0.7', '0.6', '0.5', '0.45'];
const SHUTTER_SPEEDS = ['1/4000', '1/2000', '1/1000', '1/500', '1/250', '1/125', '1/60', '1/30', '1/15', '1/8', '1/4', '1/2', '1s', 'B'];

export { APERTURE_VALUES, FOCUS_VALUES, SHUTTER_SPEEDS };

function rboxGeometry(width, height, depth, radius = 0.08, segments = 4) {
  const safe = Math.max(0.005, Math.min(radius, width * 0.48, height * 0.48, depth * 0.48));
  return new RoundedBoxGeometry(width, height, depth, segments, safe);
}

function makeLensCapGeometry(radius, bulge, radialSegments = 64, rings = 18) {
  const positions = [0, 0, bulge];
  const uvs = [0.5, 0.5];
  const indices = [];
  for (let ring = 1; ring <= rings; ring++) {
    const rho = radius * (ring / rings);
    const z = bulge * (1 - Math.pow(rho / radius, 2));
    for (let segment = 0; segment < radialSegments; segment++) {
      const angle = (segment / radialSegments) * Math.PI * 2;
      positions.push(Math.cos(angle) * rho, Math.sin(angle) * rho, z);
      uvs.push(0.5 + Math.cos(angle) * 0.5 * (rho / radius), 0.5 + Math.sin(angle) * 0.5 * (rho / radius));
    }
  }
  for (let segment = 0; segment < radialSegments; segment++) {
    indices.push(0, 1 + segment, 1 + ((segment + 1) % radialSegments));
  }
  for (let ring = 1; ring < rings; ring++) {
    const inner = 1 + (ring - 1) * radialSegments;
    const outer = 1 + ring * radialSegments;
    for (let segment = 0; segment < radialSegments; segment++) {
      const next = (segment + 1) % radialSegments;
      const a = inner + segment;
      const b = inner + next;
      const c = outer + next;
      const d = outer + segment;
      indices.push(a, b, c, a, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeHollowRingGeometry(frontRadius, rearRadius, innerRadius, length, segments = 96) {
  const half = length / 2;
  const profile = [
    new THREE.Vector2(innerRadius, -half),
    new THREE.Vector2(rearRadius, -half),
    new THREE.Vector2(frontRadius, half),
    new THREE.Vector2(innerRadius, half),
    new THREE.Vector2(innerRadius, -half)
  ];
  return new THREE.LatheGeometry(profile, segments);
}

function addHollowZ(parent, frontRadius, rearRadius, innerRadius, length, material, x, y, z, segments = 96, name = '') {
  const object = piece(makeHollowRingGeometry(frontRadius, rearRadius, innerRadius, length, segments), material, name);
  object.rotation.x = Math.PI / 2;
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function piece(geometry, material, name = '') {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function addRBox(parent, width, height, depth, radius, material, x, y, z, name = '') {
  const object = piece(rboxGeometry(width, height, depth, radius), material, name);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function addCylinderY(parent, radiusTop, radiusBottom, height, material, x, y, z, segments = 64, name = '') {
  const object = piece(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material, name);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function addCylinderZ(parent, radiusFront, radiusRear, length, material, x, y, z, segments = 72, name = '') {
  const object = piece(new THREE.CylinderGeometry(radiusFront, radiusRear, length, segments), material, name);
  object.rotation.x = Math.PI / 2;
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function addTorusZ(parent, radius, tube, material, x, y, z, radialSegments = 10, tubularSegments = 72, name = '') {
  const object = piece(new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments), material, name);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function makeDecal(texture, width, height, options = {}) {
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: options.opacity ?? 1,
    side: options.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const object = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  object.renderOrder = 5;
  return object;
}

function makeMaterials() {
  const leather = makeLeatherTextures();
  const leatherMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: leather.color,
    bumpMap: leather.bump,
    bumpScale: 0.055,
    roughness: 0.78,
    metalness: 0.08,
    clearcoat: 0.06,
    clearcoatRoughness: 0.75
  });

  const materials = {
    bodyPaint: new THREE.MeshPhysicalMaterial({
      color: 0x111416,
      metalness: 0.86,
      roughness: 0.29,
      clearcoat: 0.46,
      clearcoatRoughness: 0.23
    }),
    blackMetal: new THREE.MeshPhysicalMaterial({
      color: 0x101214,
      metalness: 0.94,
      roughness: 0.24,
      clearcoat: 0.24,
      clearcoatRoughness: 0.26
    }),
    gunMetal: new THREE.MeshStandardMaterial({
      color: 0x292c2f,
      metalness: 0.94,
      roughness: 0.28
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x0b0d0e,
      metalness: 0.88,
      roughness: 0.34
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xbfc0ba,
      metalness: 0.96,
      roughness: 0.2
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x777b7c,
      metalness: 0.98,
      roughness: 0.24
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0x9b7a46,
      metalness: 0.92,
      roughness: 0.3
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x070909,
      metalness: 0.02,
      roughness: 0.83
    }),
    leather: leatherMaterial,
    interior: new THREE.MeshStandardMaterial({
      color: 0x070809,
      metalness: 0.2,
      roughness: 0.74
    }),
    glassDark: new THREE.MeshPhysicalMaterial({
      color: 0x07101a,
      metalness: 0.15,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.1
    }),
    prismGlass: new THREE.MeshPhysicalMaterial({
      color: 0xc6e3e8,
      attenuationColor: new THREE.Color(0x6eb7ca),
      attenuationDistance: 1.7,
      metalness: 0,
      roughness: 0.035,
      transmission: 0.68,
      transparent: true,
      opacity: 0.8,
      thickness: 1.15,
      ior: 1.52,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.25,
      iridescence: 0.72,
      iridescenceIOR: 1.36,
      iridescenceThicknessMinimum: 180,
      iridescenceThicknessMaximum: 430,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    prismEdge: new THREE.LineBasicMaterial({
      color: 0xd8f5ff,
      transparent: true,
      opacity: 0.66,
      toneMapped: false
    }),
    finderGlass: new THREE.MeshPhysicalMaterial({
      color: 0x8fd7df,
      metalness: 0,
      roughness: 0.03,
      transmission: 0.58,
      transparent: true,
      opacity: 0.82,
      thickness: 0.38,
      ior: 1.62,
      clearcoat: 1,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    finderEdge: new THREE.MeshBasicMaterial({
      color: 0x8edbe9,
      transparent: true,
      opacity: 0.62,
      toneMapped: false
    }),
    reflexMirror: new THREE.MeshPhysicalMaterial({
      color: 0xc8d7dc,
      metalness: 1,
      roughness: 0.035,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.9,
      side: THREE.DoubleSide
    }),
    focusingScreen: new THREE.MeshPhysicalMaterial({
      color: 0xd6eee4,
      metalness: 0.05,
      roughness: 0.62,
      transmission: 0.32,
      transparent: true,
      opacity: 0.66,
      thickness: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    screenEtching: new THREE.MeshBasicMaterial({
      color: 0x8fb9ae,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      toneMapped: false
    }),
    cementLine: new THREE.MeshBasicMaterial({
      color: 0x9cf4e5,
      transparent: true,
      opacity: 0.62,
      toneMapped: false
    }),
    paper: new THREE.MeshBasicMaterial({ map: makeMemoTexture(), toneMapped: false }),
    red: new THREE.MeshStandardMaterial({
      color: 0xd83620,
      emissive: 0x5d0a03,
      emissiveIntensity: 0.45,
      metalness: 0.25,
      roughness: 0.35
    }),
    orange: new THREE.MeshBasicMaterial({ color: 0xff8a36, toneMapped: false }),
    white: new THREE.MeshBasicMaterial({ color: 0xf0ede3, toneMapped: false })
  };

  // Dedicated shell materials let the optical section fade outer castings without
  // washing out the mechanical parts mounted underneath.
  materials.coverLeather = leatherMaterial.clone();
  materials.coverLeather.name = 'ghostable leather body cover';
  materials.coverPaint = materials.bodyPaint.clone();
  materials.coverPaint.name = 'ghostable painted cover';
  materials.coverGun = materials.gunMetal.clone();
  materials.coverGun.name = 'ghostable gunmetal cover trim';
  materials.coverSilver = materials.silver.clone();
  materials.coverSilver.name = 'ghostable silver cover trim';
  materials.coverDark = materials.darkMetal.clone();
  materials.coverDark.name = 'ghostable dark cover trim';

  materials.lensShellBlack = materials.blackMetal.clone();
  materials.lensShellBlack.name = 'ghostable lens barrel black';
  materials.lensShellGun = materials.gunMetal.clone();
  materials.lensShellGun.name = 'ghostable lens barrel gunmetal';
  materials.lensShellSilver = materials.silver.clone();
  materials.lensShellSilver.name = 'ghostable lens barrel silver';
  materials.lensShellPaint = materials.bodyPaint.clone();
  materials.lensShellPaint.name = 'ghostable lens barrel paint';
  materials.lensShellDark = materials.darkMetal.clone();
  materials.lensShellDark.name = 'ghostable lens barrel dark metal';

  materials.shellMaterials = [
    { material: materials.coverLeather, scope: 'cover' },
    { material: materials.coverPaint, scope: 'cover' },
    { material: materials.coverGun, scope: 'cover' },
    { material: materials.coverSilver, scope: 'cover' },
    { material: materials.coverDark, scope: 'cover' },
    { material: materials.lensShellBlack, scope: 'lens' },
    { material: materials.lensShellGun, scope: 'lens' },
    { material: materials.lensShellSilver, scope: 'lens' },
    { material: materials.lensShellPaint, scope: 'lens' },
    { material: materials.lensShellDark, scope: 'lens' }
  ];

  return materials;
}

function addFrontScrew(parent, x, y, z, radius, materials) {
  addCylinderZ(parent, radius, radius, 0.045, materials.steel, x, y, z, 24);
  const slot = addRBox(parent, radius * 1.25, radius * 0.18, 0.028, 0.012, materials.rubber, x, y, z + 0.03, 'screw slot');
  slot.rotation.z = 0.5;
}

function addTopScrew(parent, x, y, z, radius, materials) {
  addCylinderY(parent, radius, radius, 0.04, materials.steel, x, y, z, 24);
  const slot = addRBox(parent, radius * 1.25, 0.026, radius * 0.18, 0.01, materials.rubber, x, y + 0.025, z, 'screw slot');
  slot.rotation.y = 0.55;
}

function addKnurlZ(parent, radius, z, length, teeth, material, ribHeight = 0.11, ribWidth = 0.075, phase = 0) {
  const geometry = new THREE.BoxGeometry(ribWidth, ribHeight, length);
  for (let i = 0; i < teeth; i++) {
    const angle = (i / teeth) * Math.PI * 2 + phase;
    const rib = piece(geometry, material, 'knurl rib');
    rib.position.set(-Math.sin(angle) * (radius + ribHeight * 0.46), Math.cos(angle) * (radius + ribHeight * 0.46), z);
    rib.rotation.z = angle;
    rib.castShadow = i % 3 === 0;
    parent.add(rib);
  }
}

function addKnurlY(parent, radius, y, height, teeth, material, ribWidth = 0.08, ribHeight = 0.075, phase = 0) {
  const geometry = new THREE.BoxGeometry(ribWidth, height, ribHeight);
  for (let i = 0; i < teeth; i++) {
    const angle = (i / teeth) * Math.PI * 2 + phase;
    const rib = piece(geometry, material, 'dial knurl');
    rib.position.set(Math.sin(angle) * (radius + ribHeight * 0.42), y, Math.cos(angle) * (radius + ribHeight * 0.42));
    rib.rotation.y = angle;
    rib.castShadow = i % 4 === 0;
    parent.add(rib);
  }
}

function buildPrism(materials) {
  const points = [
    [-1.72, 3.28],
    [-1.82, 4.22],
    [-0.62, 5.12],
    [0.86, 5.12],
    [2.64, 3.98],
    [2.64, 3.28]
  ];
  const width = 4.55;
  const depth = width - 0.22;
  const shape = new THREE.Shape();
  points.forEach(([z, y], index) => {
    if (index === 0) shape.moveTo(-z, y);
    else shape.lineTo(-z, y);
  });
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.11,
    bevelSegments: 3,
    curveSegments: 2
  });
  geometry.rotateY(Math.PI / 2);
  const prism = piece(geometry, materials.coverPaint, 'ghostable pentaprism housing');
  prism.position.x = -depth / 2;
  return prism;
}

export function createFilmCamera(options = {}) {
  const materials = makeMaterials();
  const root = new THREE.Group();
  root.name = 'Nikon FM2 camera';

  const chassis = new THREE.Group();
  chassis.name = 'chassis';
  const topGroup = new THREE.Group();
  topGroup.name = 'top cover and controls';
  const bottomGroup = new THREE.Group();
  bottomGroup.name = 'base plate';
  const backGroup = new THREE.Group();
  backGroup.name = 'film door';
  const lensGroup = new THREE.Group();
  lensGroup.name = 'NIKKOR 50mm f1.4 AI-S';
  lensGroup.position.y = AXIS_Y;
  root.add(chassis, topGroup, bottomGroup, backGroup, lensGroup);

  // Chassis and pebble-grain leather wrap
  addRBox(chassis, 13.52, 6.28, 3.86, 0.34, materials.coverLeather, 0, 0, -0.06, 'ghostable main body shell');
  addRBox(chassis, 13.34, 5.88, 0.15, 0.18, materials.coverLeather, 0, 0.02, 1.935, 'ghostable front leather shell');
  addRBox(chassis, 13.62, 0.045, 4.02, 0.02, materials.coverGun, 0, 3.115, -0.04, 'ghostable upper body seam');
  addRBox(chassis, 13.62, 0.045, 4.02, 0.02, materials.coverGun, 0, -3.115, -0.04, 'ghostable lower body seam');

  // Strap lugs
  for (const side of [-1, 1]) {
    const lug = new THREE.Group();
    lug.position.set(side * 7.06, 2.5, 0.55);
    const ring = piece(new THREE.TorusGeometry(0.31, 0.085, 12, 36), materials.steel, 'strap lug');
    ring.rotation.y = side * 0.25;
    lug.add(ring);
    addRBox(lug, 0.28, 0.36, 0.42, 0.09, materials.gunMetal, -side * 0.2, -0.02, 0, 'strap bracket');
    chassis.add(lug);
  }

  // Interior film compartment, revealed by the exploded view
  addRBox(chassis, 12.56, 5.48, 0.12, 0.16, materials.interior, 0, -0.02, -2.065, 'film compartment');
  addRBox(chassis, 7.05, 3.52, 0.06, 0.08, materials.blackMetal, 0, -0.2, -2.15, 'film gate');
  for (let i = 0; i < 8; i++) {
    addRBox(chassis, 0.64, 2.62, 0.035, 0.025, i % 2 ? materials.gunMetal : materials.darkMetal, -2.24 + i * 0.64, -0.18, -2.205, 'shutter curtain blade');
  }
  for (const x of [-3.78, 3.78]) {
    addRBox(chassis, 0.18, 3.72, 0.08, 0.04, materials.steel, x, -0.15, -2.145, 'film rail');
  }
  const canister = addCylinderY(chassis, 0.55, 0.55, 2.28, materials.gunMetal, -4.65, 0.08, -1.67, 48, '35mm film canister');
  canister.castShadow = false;
  addCylinderY(chassis, 0.23, 0.23, 0.24, materials.silver, -4.65, 1.31, -1.67, 32, 'canister spool');
  addCylinderY(chassis, 0.23, 0.23, 0.24, materials.silver, -4.65, -1.15, -1.67, 32, 'canister bottom');
  addCylinderY(chassis, 0.72, 0.72, 2.25, materials.darkMetal, 4.42, 0.1, -1.46, 48, 'take-up spool');
  addCylinderY(chassis, 0.42, 0.42, 0.12, materials.steel, 4.42, 1.27, -1.46, 36, 'take-up spindle');

  // Lens mount and front hardware
  const mount = new THREE.Group();
  mount.name = 'lens mount';
  mount.position.y = AXIS_Y;
  chassis.add(mount);
  addHollowZ(mount, 2.58, 2.58, 2.12, 0.34, materials.silver, 0, 0, 2.095, 96, 'chrome bayonet mount');
  addHollowZ(mount, 2.3, 2.3, 1.78, 0.46, materials.blackMetal, 0, 0, 2.18, 96, 'mount throat');
  addTorusZ(mount, 2.39, 0.075, materials.gunMetal, 0, 0, 2.295, 12, 80, 'bayonet inner ring');
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3 + 0.3;
    const tab = addRBox(mount, 0.76, 0.2, 0.2, 0.07, materials.steel, Math.cos(angle) * 2.06, Math.sin(angle) * 2.06, 2.295, 'bayonet tab');
    tab.rotation.z = angle;
  }
  const mountIndex = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.34), materials.white);
  mountIndex.position.set(0, 2.6, 2.285);
  mount.add(mountIndex);
  const redDot = piece(new THREE.SphereGeometry(0.075, 18, 12), materials.red, 'mount alignment dot');
  redDot.position.set(1.83, 1.82, 2.305);
  mount.add(redDot);
  addFrontScrew(mount, -2.42, 1.8, 2.23, 0.105, materials);
  addFrontScrew(mount, -2.42, -1.8, 2.23, 0.105, materials);
  addFrontScrew(mount, 2.42, 1.8, 2.23, 0.105, materials);

  addCylinderZ(chassis, 0.235, 0.235, 0.22, materials.silver, 2.92, AXIS_Y - 1.22, 2.1, 40, 'lens release collar');
  addCylinderZ(chassis, 0.17, 0.17, 0.29, materials.blackMetal, 2.92, AXIS_Y - 1.22, 2.15, 40, 'lens release button');
  addCylinderZ(chassis, 0.16, 0.16, 0.2, materials.gunMetal, 2.88, AXIS_Y - 0.42, 2.08, 36, 'depth of field preview');

  // Self-timer lever
  const timer = new THREE.Group();
  timer.name = 'self-timer lever';
  timer.position.set(-2.97, AXIS_Y - 0.88, 2.13);
  addCylinderZ(timer, 0.38, 0.38, 0.17, materials.silver, 0, 0, 0, 40);
  addCylinderZ(timer, 0.24, 0.24, 0.2, materials.blackMetal, 0, 0, 0.03, 36);
  addRBox(timer, 0.26, 1.16, 0.2, 0.09, materials.blackMetal, 0.03, -0.58, 0.02, 'timer arm');
  addRBox(timer, 0.42, 0.48, 0.28, 0.1, materials.rubber, 0.03, -1.08, 0.06, 'timer grip');
  for (let i = 0; i < 5; i++) {
    addRBox(timer, 0.35, 0.035, 0.04, 0.012, materials.gunMetal, 0.03, -1.27 + i * 0.09, 0.21, 'timer grip rib');
  }
  timer.rotation.z = -0.1;
  chassis.add(timer);

  const fm2Decal = makeDecal(makeLabelTexture('FM2', { color: '#efede5', family: SANS, fontSize: 172 }), 1.45, 0.38);
  fm2Decal.position.set(-4.54, 2.72, 2.035);
  chassis.add(fm2Decal);

  // Bottom plate
  addRBox(bottomGroup, 13.78, 0.46, 4.06, 0.22, materials.blackMetal, 0, -3.345, -0.02, 'base plate');
  addRBox(bottomGroup, 13.84, 0.055, 4.11, 0.025, materials.silver, 0, -3.105, -0.02, 'base plate trim');
  const tripodRing = addTorusZ(bottomGroup, 0.42, 0.065, materials.steel, 0, -3.585, -0.12, 14, 52, 'tripod socket ring');
  tripodRing.rotation.x = 0;
  addCylinderY(bottomGroup, 0.28, 0.28, 0.055, materials.interior, 0, -3.605, -0.12, 40, 'tripod socket');
  addCylinderY(bottomGroup, 0.61, 0.61, 0.075, materials.gunMetal, -3.8, -3.6, 0.22, 52, 'battery compartment');
  addRBox(bottomGroup, 0.56, 0.035, 0.11, 0.03, materials.blackMetal, -3.8, -3.65, 0.22, 'battery lid slot');
  addCylinderY(bottomGroup, 0.17, 0.17, 0.06, materials.silver, 3.9, -3.6, -1.05, 36, 'base screw');
  addCylinderY(bottomGroup, 0.17, 0.17, 0.06, materials.silver, -3.5, -3.6, -1.15, 36, 'base screw');

  // Back door
  addRBox(backGroup, 13.55, 6.2, 0.09, 0.24, materials.gunMetal, 0, 0, -2.085, 'door edge');
  addRBox(backGroup, 13.22, 5.86, 0.17, 0.28, materials.leather, 0, 0, -2.155, 'film door leather');

  const memo = new THREE.Group();
  memo.name = 'film memo holder';
  memo.position.set(0.05, -0.95, -2.255);
  addRBox(memo, 3.55, 0.13, 0.09, 0.035, materials.silver, 0, 1.16, 0, 'memo frame top');
  addRBox(memo, 3.55, 0.13, 0.09, 0.035, materials.silver, 0, -1.16, 0, 'memo frame bottom');
  addRBox(memo, 0.13, 2.44, 0.09, 0.035, materials.silver, -1.71, 0, 0, 'memo frame left');
  addRBox(memo, 0.13, 2.44, 0.09, 0.035, materials.silver, 1.71, 0, 0, 'memo frame right');
  const memoCard = makeDecal(makeMemoTexture(), 3.1, 2.06, { doubleSide: false });
  memoCard.material = materials.paper.clone();
  memoCard.material.transparent = true;
  memoCard.rotation.y = Math.PI;
  memoCard.position.z = -0.06;
  memo.add(memoCard);
  backGroup.add(memo);

  addCylinderY(backGroup, 0.13, 0.13, 1.25, materials.silver, 6.48, 1.05, -2.19, 28, 'door hinge upper');
  addCylinderY(backGroup, 0.13, 0.13, 1.25, materials.silver, 6.48, -1.05, -2.19, 28, 'door hinge lower');
  addRBox(backGroup, 0.2, 0.74, 0.16, 0.06, materials.silver, -6.43, 0.15, -2.19, 'door latch');
  addRBox(backGroup, 0.42, 0.09, 0.05, 0.025, materials.blackMetal, -6.44, 0.15, -2.295, 'door latch slot');
  addTopScrew(backGroup, 0, 5.62, -2.245, 0.01, materials);

  // Top cover
  addRBox(topGroup, 13.8, 0.69, 4.08, 0.18, materials.coverPaint, 0, 3.48, -0.02, 'ghostable top cover');
  addRBox(topGroup, 13.84, 0.06, 4.12, 0.025, materials.coverSilver, 0, 3.12, -0.02, 'ghostable top cover bright edge');

  const prism = buildPrism(materials);
  topGroup.add(prism);

  // The light path through the body: instant-return mirror, focusing screen,
  // solid pentaprism and eyepiece relay elements.
  const opticalPath = createReflexOpticalPath(materials);
  chassis.add(opticalPath.mirrorBox);
  topGroup.add(opticalPath.prismGroup);
  const topMechanism = createTopMechanism(materials);
  topGroup.add(topMechanism.root);

  // Sloped prism nameplate
  const brandAngle = -Math.atan2(1.78, 1.14);
  const brand = makeDecal(
    makeLabelTexture('Nikon', { color: '#f3f0e7', family: SERIF, fontSize: 154, weight: 700 }),
    1.85,
    0.48
  );
  brand.position.set(0, 4.66, 1.835);
  brand.rotation.x = brandAngle;
  topGroup.add(brand);

  const hotShoe = new THREE.Group();
  hotShoe.name = 'hot shoe';
  hotShoe.position.set(0, 5.29, 0.12);
  addRBox(hotShoe, 2.08, 0.12, 1.64, 0.05, materials.steel, 0, 0, 0, 'hot shoe base');
  addRBox(hotShoe, 0.18, 0.14, 1.52, 0.035, materials.gunMetal, -0.84, 0.11, 0, 'hot shoe rail');
  addRBox(hotShoe, 0.18, 0.14, 1.52, 0.035, materials.gunMetal, 0.84, 0.11, 0, 'hot shoe rail');
  addRBox(hotShoe, 1.55, 0.12, 0.16, 0.03, materials.gunMetal, 0, 0.105, -0.68, 'hot shoe end');
  addRBox(hotShoe, 1.55, 0.12, 0.16, 0.03, materials.gunMetal, 0, 0.105, 0.68, 'hot shoe end');
  addCylinderY(hotShoe, 0.23, 0.23, 0.075, materials.steel, 0, 0.13, 0, 40, 'hot shoe contact');
  addCylinderY(hotShoe, 0.105, 0.105, 0.085, materials.interior, 0, 0.15, 0, 32, 'hot shoe contact bore');
  for (const [x, z] of [[-0.66, -0.5], [0.66, -0.5], [-0.66, 0.5], [0.66, 0.5]]) {
    addTopScrew(hotShoe, x, 0.085, z, 0.065, materials);
  }
  topGroup.add(hotShoe);

  // Eyepiece
  const eyepiece = new THREE.Group();
  eyepiece.name = 'viewfinder eyepiece';
  eyepiece.position.set(0, 4.18, -2.14);
  addRBox(eyepiece, 2.12, 1.43, 0.44, 0.14, materials.rubber, 0, 0, 0, 'eyepiece surround');
  addRBox(eyepiece, 1.92, 1.23, 0.08, 0.11, materials.silver, 0, 0, -0.235, 'eyepiece bezel');
  addRBox(eyepiece, 1.64, 1.02, 0.08, 0.1, materials.rubber, 0, 0, -0.285, 'eyepiece rubber lip');
  const viewfinderDisplayMaterial = options.viewfinderTexture
    ? new THREE.MeshBasicMaterial({ map: options.viewfinderTexture, toneMapped: false })
    : materials.glassDark;
  const eyeglass = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.8), viewfinderDisplayMaterial);
  eyeglass.name = options.viewfinderTexture ? 'live optical viewfinder display' : 'viewfinder glass';
  eyeglass.rotation.y = Math.PI;
  eyeglass.position.z = -0.332;
  eyeglass.renderOrder = 4;
  eyepiece.add(eyeglass);
  topGroup.add(eyepiece);

  // Shutter-speed dial, coaxial shutter release and advance lever
  const dialAssembly = new THREE.Group();
  dialAssembly.name = 'shutter speed dial';
  dialAssembly.position.set(4.7, 3.83, -0.31);
  const dialSide = new THREE.MeshStandardMaterial({ color: 0x101214, metalness: 0.94, roughness: 0.27 });
  const dialTop = new THREE.MeshStandardMaterial({ map: makeShutterDialTexture(), metalness: 0.64, roughness: 0.32 });
  const dialBottom = new THREE.MeshStandardMaterial({ color: 0x0a0b0c, metalness: 0.8, roughness: 0.4 });
  const dialCylinder = piece(new THREE.CylinderGeometry(1.35, 1.35, 0.57, 96), [dialSide, dialTop, dialBottom], 'shutter dial body');
  dialCylinder.position.y = 0.32;
  dialAssembly.add(dialCylinder);
  addKnurlY(dialAssembly, 1.35, 0.31, 0.46, 54, materials.blackMetal, 0.09, 0.075, 0.02);
  addCylinderY(dialAssembly, 0.57, 0.62, 0.18, materials.steel, 0, 0.67, 0, 48, 'release collar');
  const dialIndex = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.34), materials.orange);
  dialIndex.rotation.x = -Math.PI / 2;
  dialIndex.position.set(4.7, 3.838, -1.7);
  topGroup.add(dialIndex);
  topGroup.add(dialAssembly);

  const shutterButton = new THREE.Group();
  shutterButton.name = 'shutter release';
  shutterButton.position.set(4.7, 4.5, -0.31);
  addCylinderY(shutterButton, 0.4, 0.43, 0.24, materials.silver, 0, 0.15, 0, 48, 'shutter button');
  const buttonDome = piece(new THREE.SphereGeometry(0.4, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), materials.silver, 'shutter button dome');
  buttonDome.scale.y = 0.26;
  buttonDome.position.y = 0.27;
  shutterButton.add(buttonDome);
  addCylinderY(shutterButton, 0.105, 0.105, 0.035, materials.interior, 0, 0.39, 0, 32, 'cable release socket');
  topGroup.add(shutterButton);

  const advanceLever = new THREE.Group();
  advanceLever.name = 'film advance lever';
  advanceLever.position.set(4.7, 4.55, -0.31);
  const pivotRing = piece(new THREE.TorusGeometry(0.68, 0.105, 12, 56), materials.gunMetal, 'advance lever pivot');
  pivotRing.rotation.x = Math.PI / 2;
  pivotRing.position.y = 0.06;
  advanceLever.add(pivotRing);
  addRBox(advanceLever, 0.92, 0.15, 0.3, 0.07, materials.blackMetal, 1.06, 0.09, 0, 'advance lever arm');
  addRBox(advanceLever, 0.82, 0.19, 0.62, 0.09, materials.blackMetal, 2.12, 0.105, 0, 'advance lever thumb pad');
  for (let i = 0; i < 7; i++) {
    addRBox(advanceLever, 0.055, 0.05, 0.5, 0.018, materials.gunMetal, 1.82 + i * 0.1, 0.225, 0, 'advance lever rib');
  }
  const leverTip = piece(new THREE.SphereGeometry(0.16, 24, 14), materials.gunMetal, 'advance lever tip');
  leverTip.scale.set(1.45, 0.62, 1.75);
  leverTip.position.set(2.58, 0.105, 0);
  advanceLever.add(leverTip);
  const ADVANCE_REST = 0.26;
  advanceLever.rotation.y = ADVANCE_REST;
  topGroup.add(advanceLever);

  // Rewind knob with folded crank
  const rewindKnob = new THREE.Group();
  rewindKnob.name = 'film rewind knob';
  rewindKnob.position.set(-5.08, 3.83, -0.3);
  addCylinderY(rewindKnob, 1.1, 1.16, 0.23, materials.gunMetal, 0, 0.115, 0, 64, 'rewind base');
  addCylinderY(rewindKnob, 0.95, 0.98, 0.67, materials.blackMetal, 0, 0.57, 0, 64, 'rewind drum');
  addKnurlY(rewindKnob, 0.98, 0.57, 0.56, 44, materials.gunMetal, 0.1, 0.085, 0.03);
  addCylinderY(rewindKnob, 0.82, 0.82, 0.09, materials.blackMetal, 0, 0.96, 0, 56, 'rewind top cap');
  addCylinderY(rewindKnob, 0.2, 0.2, 0.16, materials.steel, -0.33, 1.07, 0, 32, 'crank pivot');
  addRBox(rewindKnob, 1.22, 0.11, 0.2, 0.055, materials.gunMetal, 0.25, 1.08, 0, 'folded rewind crank');
  addRBox(rewindKnob, 0.25, 0.26, 0.44, 0.08, materials.blackMetal, 0.83, 1.11, 0, 'rewind crank grip');
  for (let i = 0; i < 4; i++) {
    addRBox(rewindKnob, 0.035, 0.2, 0.34, 0.012, materials.gunMetal, 0.73 + i * 0.065, 1.215, 0, 'rewind crank grip rib');
  }
  topGroup.add(rewindKnob);

  // Frame counter window
  addRBox(topGroup, 0.78, 0.07, 0.48, 0.07, materials.rubber, 2.92, 3.84, -1.32, 'counter bezel');
  let counterTexture = makeCounterTexture(24);
  const counterMaterial = new THREE.MeshBasicMaterial({ map: counterTexture, toneMapped: false });
  const counterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.61, 0.31), counterMaterial);
  counterFace.rotation.x = -Math.PI / 2;
  counterFace.position.set(2.92, 3.883, -1.32);
  topGroup.add(counterFace);

  // Film-plane mark and tiny typography
  const planeMark = new THREE.Group();
  planeMark.position.set(-0.55, 5.235, -0.7);
  const planeCircle = piece(new THREE.TorusGeometry(0.13, 0.022, 8, 28), materials.white, 'film plane circle');
  planeCircle.rotation.x = -Math.PI / 2;
  planeMark.add(planeCircle);
  const planeDash = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.045), materials.white);
  planeDash.rotation.x = -Math.PI / 2;
  planeDash.position.x = 0.25;
  planeMark.add(planeDash);
  topGroup.add(planeMark);

  const formatDecal = makeDecal(makeLabelTexture('24 × 36', { color: '#bbb9b1', family: SANS, fontSize: 150 }), 1.05, 0.24);
  formatDecal.rotation.x = -Math.PI / 2;
  formatDecal.position.set(-2.75, 3.842, 1.25);
  topGroup.add(formatDecal);

  // Lens: hollow exterior shells, threaded cells, six-group optical bench and iris.
  // All outer castings use dedicated materials so the optical-section control can
  // make them translucent while the actual mechanism stays opaque.
  addHollowZ(lensGroup, 2.27, 2.22, 1.82, 0.55, materials.lensShellBlack, 0, 0, 2.47, 96, 'rear lens collar');
  addHollowZ(lensGroup, 2.54, 2.54, 1.94, 0.15, materials.lensShellSilver, 0, 0, 2.8, 96, 'rear chrome ring');
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3 + 0.55;
    const coupling = addRBox(
      lensGroup,
      0.48,
      0.19,
      0.2,
      0.035,
      materials.lensShellSilver,
      Math.cos(angle) * 2.2,
      Math.sin(angle) * 2.2,
      2.89,
      'AI coupling'
    );
    coupling.rotation.z = angle;
  }

  const apertureRing = new THREE.Group();
  apertureRing.name = 'aperture ring';
  const apertureSide = new THREE.MeshStandardMaterial({
    map: makeApertureRingTexture(),
    metalness: 0.82,
    roughness: 0.33
  });
  const distanceSide = new THREE.MeshStandardMaterial({
    map: makeDistanceScaleTexture(),
    metalness: 0.82,
    roughness: 0.32
  });
  materials.shellMaterials.push(
    { material: apertureSide, scope: 'lens' },
    { material: distanceSide, scope: 'lens' }
  );

  addHollowZ(apertureRing, 2.8, 2.8, 2.07, 0.41, materials.lensShellBlack, 0, 0, 3.105, 96, 'aperture knurl drum');
  addKnurlZ(apertureRing, 2.8, 3.105, 0.35, 54, materials.lensShellGun, 0.115, 0.078, 0.02);
  addHollowZ(apertureRing, 2.77, 2.77, 2.09, 0.46, apertureSide, 0, 0, 3.54, 96, 'aperture scale band');
  lensGroup.add(apertureRing);

  addHollowZ(lensGroup, 2.67, 2.67, 2.12, 0.14, materials.lensShellGun, 0, 0, 3.86, 96, 'depth of field ring');

  const focusAssembly = new THREE.Group();
  focusAssembly.name = 'focusing barrel';
  addHollowZ(focusAssembly, 2.65, 2.65, 2.14, 0.48, distanceSide, 0, 0, 4.2, 96, 'distance scale');
  addHollowZ(focusAssembly, 2.69, 2.69, 2.15, 0.095, materials.lensShellSilver, 0, 0, 4.49, 96, 'focus ring trim');
  addHollowZ(focusAssembly, 2.98, 2.98, 2.17, 1.04, materials.lensShellDark, 0, 0, 5.1, 96, 'focus ring body');
  addKnurlZ(focusAssembly, 2.99, 5.1, 0.97, 66, materials.lensShellBlack, 0.125, 0.082, 0.015);
  addHollowZ(focusAssembly, 2.85, 3.0, 2.17, 0.22, materials.lensShellBlack, 0, 0, 5.72, 96, 'focus ring front bevel');
  addHollowZ(focusAssembly, 2.85, 2.92, 2.17, 0.72, materials.lensShellPaint, 0, 0, 6.13, 96, 'front lens barrel');
  lensGroup.add(focusAssembly);

  const frontTrimAssembly = new THREE.Group();
  frontTrimAssembly.name = 'moving front trim and filter thread';
  addHollowZ(frontTrimAssembly, 2.9, 2.9, 2.3, 0.16, materials.lensShellGun, 0, 0, 6.5, 96, 'filter ring outer');
  addTorusZ(frontTrimAssembly, 2.69, 0.12, materials.lensShellBlack, 0, 0, 6.58, 12, 96, 'filter rim');
  addTorusZ(frontTrimAssembly, 2.34, 0.085, materials.lensShellSilver, 0, 0, 6.605, 10, 96, 'inner thread highlight');
  addHollowZ(frontTrimAssembly, 2.34, 2.34, 2.12, 0.16, materials.lensShellDark, 0, 0, 6.5, 96, 'lens throat');

  const ringDecal = makeDecal(makeFrontRingDecal(), 5.79, 5.79, { opacity: 0.98 });
  ringDecal.position.z = 6.715;
  ringDecal.renderOrder = 8;
  frontTrimAssembly.add(ringDecal);

  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3 + 0.4;
    const screw = addCylinderZ(frontTrimAssembly, 0.065, 0.065, 0.035, materials.lensShellSilver, Math.cos(angle) * 2.74, Math.sin(angle) * 2.74, 6.69, 20, 'front ring screw');
    screw.castShadow = false;
  }
  lensGroup.add(frontTrimAssembly);

  const opticalTrain = createLensOpticalTrain(materials, APERTURE_VALUES);
  lensGroup.add(opticalTrain.group);

  let currentAperture = 2;
  let currentFocus = 0;

  function updateAperture(index) {
    const safe = Math.max(0, Math.min(APERTURE_VALUES.length - 1, index));
    currentAperture = safe;
    const angle = -(safe - (APERTURE_VALUES.length - 1) / 2) * ((112 / 2048) * Math.PI * 2);
    apertureRing.rotation.z = angle;
    opticalTrain.setAperture(safe);
    return { value: APERTURE_VALUES[safe], index: safe };
  }

  function updateFocus(index) {
    const safe = Math.max(0, Math.min(FOCUS_VALUES.length - 1, index));
    currentFocus = safe;
    const angle = -(safe - (FOCUS_VALUES.length - 1) / 2) * ((106 / 2048) * Math.PI * 2);
    focusAssembly.rotation.z = angle;
    const extension = safe === 0 ? 0 : (safe / (FOCUS_VALUES.length - 1)) * 0.17;
    opticalTrain.setFocusExtension(extension);
    frontTrimAssembly.position.z = extension;
    return { value: FOCUS_VALUES[safe], index: safe };
  }

  updateAperture(currentAperture);
  updateFocus(currentFocus);

  // Invisible anchors used by the annotation layer
  const anchors = [
    { id: 'prism', parent: topGroup, position: new THREE.Vector3(0.45, 5.38, 0.15), normal: new THREE.Vector3(0.12, 1, 0.1) },
    { id: 'shutter', parent: topGroup, position: new THREE.Vector3(5.25, 4.82, -0.2), normal: new THREE.Vector3(0.35, 1, 0.2) },
    { id: 'advance', parent: topGroup, position: new THREE.Vector3(6.62, 4.75, -0.45), normal: new THREE.Vector3(0.5, 0.8, 0.15) },
    { id: 'rewind', parent: topGroup, position: new THREE.Vector3(-5.72, 4.95, -0.28), normal: new THREE.Vector3(-0.3, 1, 0.15) },
    { id: 'aperture', parent: lensGroup, position: new THREE.Vector3(-2.3, 1.72, 3.45), normal: new THREE.Vector3(-0.45, 0.7, 0.55) },
    { id: 'focus', parent: lensGroup, position: new THREE.Vector3(2.55, 1.55, 5.15), normal: new THREE.Vector3(0.55, 0.65, 0.55) },
    { id: 'memo', parent: backGroup, position: new THREE.Vector3(1.7, -0.05, -2.36), normal: new THREE.Vector3(0.15, 0.1, -1) },
    { id: 'optics', parent: opticalTrain.stations.get('g3'), position: new THREE.Vector3(-1.05, 1.04, 0.04), normal: new THREE.Vector3(-0.28, 0.34, 0.9) }
  ];

  const state = {
    explode: 0,
    targetExplode: 0,
    leverActive: false,
    leverTime: 0,
    onAdvance: null,
    counter: 24,
    rewindTotal: 0,
    cutaway: 0,
    targetCutaway: 0
  };

  function applyShellCutaway(explode, cutaway) {
    const explodeGhost = THREE.MathUtils.smoothstep(explode, 0.14, 0.76);
    const lensGhost = Math.max(explodeGhost, cutaway);
    const coverGhost = cutaway;
    for (const entry of materials.shellMaterials) {
      const amount = entry.scope === 'cover' ? coverGhost : lensGhost;
      const material = entry.material;
      const baseOpacity = material.userData.shellBaseOpacity ??= material.opacity ?? 1;
      const shouldBeTransparent = amount > 0.003;
      if (Boolean(material.userData.shellGhostActive) !== shouldBeTransparent) {
        material.userData.shellGhostActive = shouldBeTransparent;
        material.transparent = shouldBeTransparent;
        material.depthWrite = !shouldBeTransparent;
        material.needsUpdate = true;
      }
      material.opacity = THREE.MathUtils.lerp(baseOpacity, entry.scope === 'cover' ? 0.014 : 0.0028, amount);
    }
    ringDecal.material.opacity = 0.98 * (1 - lensGhost * 0.94);
    ringDecal.visible = lensGhost < 0.985;
  }

  function easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function setExploded(value) {
    state.targetExplode = Math.max(0, Math.min(1, value));
  }

  function setExplodedImmediate(value) {
    state.targetExplode = Math.max(0, Math.min(1, value));
    state.explode = state.targetExplode;
    applyShellCutaway(state.explode, state.cutaway);
  }

  function setOpticalCutaway(value) {
    state.targetCutaway = value ? 1 : 0;
  }

  function setOpticalCutawayImmediate(value) {
    state.targetCutaway = value ? 1 : 0;
    state.cutaway = state.targetCutaway;
    applyShellCutaway(state.explode, state.cutaway);
  }

  function setCounter(value) {
    state.counter = value;
    const nextTexture = makeCounterTexture(value);
    const previous = counterMaterial.map;
    counterMaterial.map = nextTexture;
    counterMaterial.needsUpdate = true;
    if (previous) previous.dispose();
  }

  function triggerAdvance(callback) {
    if (state.leverActive) return false;
    state.leverActive = true;
    state.leverTime = 0;
    state.onAdvance = typeof callback === 'function' ? callback : null;
    return true;
  }

  const rewindBaseY = rewindKnob.position.y;

  function update(delta) {
    const safeDelta = Math.min(delta, 0.05);
    state.explode += (state.targetExplode - state.explode) * (1 - Math.exp(-safeDelta * 8.5));

    state.cutaway += (state.targetCutaway - state.cutaway) * (1 - Math.exp(-safeDelta * 7.5));
    const e = state.explode;
    topGroup.position.y = e * 1.7;
    bottomGroup.position.y = -e * 1.05;
    backGroup.position.z = -e * 2.25;
    lensGroup.position.z = e * 2.08;
    lensGroup.position.x = e * 0.18;
    opticalTrain.setExploded(Math.max(e, state.cutaway * 0.62));
    applyShellCutaway(e, state.cutaway);

    let mirrorPress = 0;
    let mechanismPhase = 0;
    if (state.leverActive) {
      state.leverTime += safeDelta;
      const duration = 0.92;
      const p = Math.min(1, state.leverTime / duration);

      let press = 0;
      if (p < 0.16) press = Math.sin((p / 0.16) * Math.PI);
      mirrorPress = press;
      shutterButton.position.y = 4.5 - press * 0.12;

      const sweepDuration = 0.58;
      let leverOffset = 0;
      if (p < 0.18) {
        leverOffset = 0;
      } else if (p < sweepDuration) {
        leverOffset = easeInOut((p - 0.18) / (sweepDuration - 0.18)) * -2.15;
      } else {
        const back = easeInOut((p - sweepDuration) / (1 - sweepDuration));
        leverOffset = -2.15 * (1 - back);
      }
      advanceLever.rotation.y = ADVANCE_REST + leverOffset;
      mechanismPhase = leverOffset * 2.7;

      const windWave = Math.sin(Math.min(1, Math.max(0, (p - 0.2) / 0.42)) * Math.PI);
      rewindKnob.position.y = rewindBaseY + Math.sin(p * Math.PI) * 0.045;
      rewindKnob.rotation.y = state.rewindTotal + windWave * 1.1;

      if (p >= 0.62 && state.onAdvance) {
        const callback = state.onAdvance;
        state.onAdvance = null;
        state.rewindTotal += 1.1;
        callback();
      }

      if (p >= 1) {
        state.leverActive = false;
        state.leverTime = 0;
        state.onAdvance = null;
        advanceLever.rotation.y = ADVANCE_REST;
        shutterButton.position.y = 4.5;
        rewindKnob.position.y = rewindBaseY;
      }
    }
    opticalPath.mirrorPivot.rotation.x = opticalPath.mirrorRestRotation - mirrorPress * 0.79;
    topMechanism.setPhase(mechanismPhase);
  }

  // Set initial focus/explode grouping cleanly
  setOpticalCutawayImmediate(false);
  setExplodedImmediate(0);

  return {
    root,
    groups: { chassis, topGroup, bottomGroup, backGroup, lensGroup, apertureRing, focusAssembly, opticalTrain, opticalPath, topMechanism },
    materials,
    anchors,
    update,
    setExploded,
    setExplodedImmediate,
    setOpticalCutaway,
    setOpticalCutawayImmediate,
    updateAperture,
    updateFocus,
    triggerAdvance,
    setCounter,
    get isAdvancing() { return state.leverActive; },
    get aperture() { return APERTURE_VALUES[currentAperture]; },
    get focus() { return FOCUS_VALUES[currentFocus]; }
  };
}
