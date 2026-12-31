import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;

function piece(geometry, material, name = '') {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function roundedBoxGeometry(width, height, depth, radius = 0.04, segments = 3) {
  const safe = Math.max(0.004, Math.min(radius, width * 0.46, height * 0.46, depth * 0.46));
  return new RoundedBoxGeometry(width, height, depth, segments, safe);
}

function addRBox(parent, width, height, depth, radius, material, x, y, z, name = '') {
  const object = piece(roundedBoxGeometry(width, height, depth, radius), material, name);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function addCylinderZ(parent, radius, length, material, x, y, z, segments = 48, name = '') {
  const object = piece(new THREE.CylinderGeometry(radius, radius, length, segments), material, name);
  object.rotation.x = Math.PI / 2;
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function addTorusZ(parent, radius, tube, material, x, y, z, name = '', radialSegments = 8, tubularSegments = 72) {
  const object = piece(new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments), material, name);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function makeHollowRingGeometry(outerFront, outerRear, innerFront, innerRear, length, segments = 96, bevel = 0.018) {
  const half = length / 2;
  const b = Math.min(bevel, length * 0.22, Math.abs(outerFront - innerFront) * 0.22, Math.abs(outerRear - innerRear) * 0.22);
  const safe = Math.max(0.001, b);
  const profile = [
    new THREE.Vector2(innerRear, -half),
    new THREE.Vector2(outerRear - safe, -half),
    new THREE.Vector2(outerRear, -half + safe),
    new THREE.Vector2(outerFront, half - safe),
    new THREE.Vector2(outerFront - safe, half),
    new THREE.Vector2(innerFront + safe, half),
    new THREE.Vector2(innerFront, half - safe),
    new THREE.Vector2(innerRear, -half + safe),
    new THREE.Vector2(innerRear, -half)
  ];
  const geometry = new THREE.LatheGeometry(profile, segments);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function addHollowRing(parent, outerFront, outerRear, innerFront, innerRear, length, material, z, name = '', segments = 96) {
  const object = piece(
    makeHollowRingGeometry(outerFront, outerRear, innerFront, innerRear, length, segments),
    material,
    name
  );
  object.position.z = z;
  parent.add(object);
  return object;
}

function sphericalSag(rho, radius, edgeDelta) {
  if (Math.abs(edgeDelta) < 1e-6) return 0;
  const sag = Math.abs(edgeDelta);
  const curvatureRadius = (radius * radius + sag * sag) / (2 * sag);
  const edge = curvatureRadius - Math.sqrt(Math.max(0, curvatureRadius * curvatureRadius - radius * radius));
  const current = curvatureRadius - Math.sqrt(Math.max(0, curvatureRadius * curvatureRadius - rho * rho));
  return (current / edge) * edgeDelta;
}

function surfaceHeight(rho, radius, centerZ, edgeZ) {
  return centerZ + sphericalSag(rho, radius, edgeZ - centerZ);
}

function makeLensGeometry(spec, radialSegments = 96, rings = 22) {
  const { radius, frontCenter, frontEdge, rearCenter, rearEdge } = spec;
  const profile = [];
  for (let i = 0; i <= rings; i++) {
    const rho = radius * (i / rings);
    profile.push(new THREE.Vector2(rho, surfaceHeight(rho, radius, frontCenter, frontEdge)));
  }
  for (let i = rings; i >= 0; i--) {
    const rho = radius * (i / rings);
    profile.push(new THREE.Vector2(rho, surfaceHeight(rho, radius, rearCenter, rearEdge)));
  }
  const geometry = new THREE.LatheGeometry(profile, radialSegments, 0, TAU);
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function makeOpticalGlassMaterial(prescription) {
  return new THREE.MeshPhysicalMaterial({
    color: prescription.tint,
    emissive: new THREE.Color(prescription.tint),
    emissiveIntensity: 0.16,
    attenuationColor: new THREE.Color(prescription.attenuation),
    attenuationDistance: 0.75 + prescription.ior * 0.28,
    metalness: 0,
    roughness: 0.03,
    transmission: 0.17,
    transparent: true,
    opacity: 0.3,
    thickness: 0.14 + (prescription.ior - 1.5) * 0.32,
    ior: prescription.ior,
    clearcoat: 1,
    clearcoatRoughness: 0.018,
    envMapIntensity: 1.65,
    iridescence: 0.72,
    iridescenceIOR: 1.38,
    iridescenceThicknessMinimum: 160,
    iridescenceThicknessMaximum: 470,
    side: THREE.DoubleSide,
    depthWrite: false
  });
}

function makeEdgeMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.62,
    metalness: 0.18,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.98,
    envMapIntensity: 1.9,
    depthWrite: false
  });
}

class HelixCurve extends THREE.Curve {
  constructor(radius, startZ, endZ, turns, phase = 0) {
    super();
    this.radius = radius;
    this.startZ = startZ;
    this.endZ = endZ;
    this.turns = turns;
    this.phase = phase;
  }

  getPoint(t, target = new THREE.Vector3()) {
    const angle = this.phase + TAU * this.turns * t;
    return target.set(
      Math.cos(angle) * this.radius,
      Math.sin(angle) * this.radius,
      THREE.MathUtils.lerp(this.startZ, this.endZ, t)
    );
  }
}

function addOpticalCell(station, localZ, innerRadius, outerRadius, length, materials, name) {
  const cell = new THREE.Group();
  cell.name = name;
  cell.position.z = localZ;
  station.add(cell);
  addHollowRing(cell, outerRadius, outerRadius, innerRadius, innerRadius, length, materials.gunMetal, 0, name + ' shell', 80);
  addTorusZ(cell, outerRadius - 0.035, 0.021, materials.steel, 0, 0, length * 0.5 - 0.012, '', 8, 64);
  addTorusZ(cell, outerRadius - 0.035, 0.021, materials.darkMetal, 0, 0, -length * 0.5 + 0.012, '', 8, 64);
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + 0.35;
    const notch = addRBox(
      cell,
      0.13,
      0.032,
      0.026,
      0.012,
      materials.interior,
      Math.cos(a) * (innerRadius + 0.055),
      Math.sin(a) * (innerRadius + 0.055),
      length * 0.5 + 0.008,
      'spanner slot'
    );
    notch.rotation.z = a;
    notch.castShadow = false;
  }
  return cell;
}

function addBaffle(root, z, innerRadius, outerRadius, length, materials, name) {
  const baffle = addHollowRing(root, outerRadius, outerRadius, innerRadius, innerRadius, length, materials.darkMetal, z, name, 80);
  baffle.castShadow = false;
  addTorusZ(root, innerRadius + 0.012, 0.018, materials.blackMetal, 0, 0, z, '', 7, 72);
  return baffle;
}

function addGuideRail(root, radius, angle, z, length, railRadius, material, name) {
  const rail = addCylinderZ(root, railRadius, length, material, Math.cos(angle) * radius, Math.sin(angle) * radius, z, 20, name);
  rail.castShadow = false;
  return rail;
}

const ELEMENT_PRESCRIPTION = [
  {
    id: 'g1',
    group: 1,
    element: 1,
    label: '前组正弯月镜',
    originZ: 5.9,
    explode: 2.35,
    radius: 1.96,
    frontCenter: 6.29,
    frontEdge: 5.75,
    rearCenter: 5.5,
    rearEdge: 5.72,
    tint: 0x73d5f4,
    attenuation: 0x0b709c,
    ior: 1.56,
    cell: { z: -0.155, inner: 1.84, outer: 2.08, length: 0.17 }
  },
  {
    id: 'g2',
    group: 2,
    element: 2,
    label: '第二正透镜',
    originZ: 5.22,
    explode: 1.55,
    radius: 1.74,
    frontCenter: 5.43,
    frontEdge: 5.09,
    rearCenter: 5.03,
    rearEdge: 5.04,
    tint: 0x5fc5e8,
    attenuation: 0x125d8b,
    ior: 1.63,
    cell: { z: -0.155, inner: 1.64, outer: 2.04, length: 0.16 }
  },
  {
    id: 'g3',
    group: 3,
    element: 3,
    label: '前组负透镜',
    originZ: 4.77,
    explode: 0.8,
    radius: 1.6,
    frontCenter: 4.95,
    frontEdge: 5.16,
    rearCenter: 4.52,
    rearEdge: 4.93,
    tint: 0xffb35f,
    attenuation: 0xa46018,
    ior: 1.52,
    cell: { z: 0.27, inner: 1.5, outer: 2.05, length: 0.17 }
  },
  {
    id: 'g4',
    group: 4,
    element: 4,
    label: '后胶合组负镜',
    originZ: 3.72,
    explode: -0.72,
    radius: 1.48,
    frontCenter: 4.12,
    frontEdge: 4.31,
    rearCenter: 3.72,
    rearEdge: 4.01,
    tint: 0xff75ad,
    attenuation: 0x9b2e65,
    ior: 1.5
  },
  {
    id: 'g4b',
    group: 4,
    element: 5,
    label: '后胶合组正镜',
    originZ: 3.72,
    explode: -0.72,
    radius: 1.5,
    frontCenter: 3.72,
    frontEdge: 4.01,
    rearCenter: 3.21,
    rearEdge: 3.84,
    tint: 0x55dfc4,
    attenuation: 0x157c78,
    ior: 1.7,
    cell: { z: 0.31, inner: 1.39, outer: 2.07, length: 0.19 }
  },
  {
    id: 'g5',
    group: 5,
    element: 6,
    label: '后组独立凸透镜',
    originZ: 2.92,
    explode: -1.28,
    radius: 1.45,
    frontCenter: 3.12,
    frontEdge: 2.88,
    rearCenter: 2.76,
    rearEdge: 2.85,
    tint: 0xb7a3ff,
    attenuation: 0x5442a4,
    ior: 1.68,
    cell: { z: -0.055, inner: 1.35, outer: 2.02, length: 0.15 }
  },
  {
    id: 'g6',
    group: 6,
    element: 7,
    label: '末组高折射凸透镜',
    originZ: 2.45,
    explode: -1.65,
    radius: 1.36,
    frontCenter: 2.66,
    frontEdge: 2.44,
    rearCenter: 2.25,
    rearEdge: 2.42,
    tint: 0xffd078,
    attenuation: 0xaa6420,
    ior: 1.76,
    cell: { z: -0.015, inner: 1.27, outer: 1.94, length: 0.15 }
  }
];

export const OPTICAL_ELEMENT_COUNT = ELEMENT_PRESCRIPTION.length;
export const OPTICAL_GROUP_COUNT = 6;

export function createLensOpticalTrain(materials, apertureValues) {
  const root = new THREE.Group();
  root.name = 'six-group seven-element optical train';

  const stations = new Map();
  const stationGroups = [];
  const elementMeshes = [];

  for (const spec of ELEMENT_PRESCRIPTION) {
    let station = stations.get(spec.id);
    if (!station) {
      station = new THREE.Group();
      station.name = 'group ' + spec.group + ' optical station';
      station.position.z = spec.originZ;
      root.add(station);
      stations.set(spec.id, station);
      stationGroups.push({ node: station, baseZ: spec.originZ, offset: spec.explode });
    }

    const localSpec = {
      radius: spec.radius,
      frontCenter: spec.frontCenter - spec.originZ,
      frontEdge: spec.frontEdge - spec.originZ,
      rearCenter: spec.rearCenter - spec.originZ,
      rearEdge: spec.rearEdge - spec.originZ
    };
    const glassMaterial = makeOpticalGlassMaterial(spec);
    glassMaterial.name = spec.label + ' optical glass';
    const glass = piece(makeLensGeometry(localSpec), glassMaterial, spec.label);
    glass.castShadow = false;
    glass.receiveShadow = false;
    glass.renderOrder = spec.element === 4 || spec.element === 5 ? 2 : 1;
    glass.userData.opticalElement = spec.element;
    glass.userData.opticalGroup = spec.group;
    glass.userData.refractiveIndex = spec.ior;
    station.add(glass);
    elementMeshes.push(glass);

    const rimZ = THREE.MathUtils.lerp(localSpec.frontEdge, localSpec.rearEdge, 0.5);
    const edgeMaterial = makeEdgeMaterial(spec.tint);
    const rim = addTorusZ(
      station,
      spec.radius - 0.004,
      spec.element === 4 || spec.element === 5 ? 0.026 : 0.03,
      edgeMaterial,
      0,
      0,
      rimZ,
      spec.label + ' coated rim',
      8,
      96
    );
    rim.castShadow = false;
    rim.receiveShadow = false;
    rim.renderOrder = 3;

    if (spec.cell) {
      addOpticalCell(station, spec.cell.z, spec.cell.inner, spec.cell.outer, spec.cell.length, materials, spec.label + ' threaded cell');
    }

    if (spec.id === 'g4b') {
      const cementLine = addTorusZ(
        station,
        1.48,
        0.024,
        materials.cementLine,
        0,
        0,
        0.29,
        'cemented interface',
        8,
        96
      );
      cementLine.castShadow = false;
      cementLine.renderOrder = 3;
    }
  }

  // Front spanner ring: separated further than the first element in the exploded view.
  const retainingRing = new THREE.Group();
  retainingRing.name = 'front threaded retaining ring';
  retainingRing.position.z = 6.12;
  root.add(retainingRing);
  stationGroups.push({ node: retainingRing, baseZ: 6.12, offset: 3.08 });
  addHollowRing(retainingRing, 2.15, 2.15, 1.8, 1.8, 0.14, materials.blackMetal, 0, 'front retaining ring', 96);
  addTorusZ(retainingRing, 2.115, 0.027, materials.steel, 0, 0, 0.07, 'retaining ring front edge');
  addTorusZ(retainingRing, 1.825, 0.018, materials.gunMetal, 0, 0, 0.068, 'retaining ring inner lip');
  for (let i = 0; i < 3; i++) {
    const angle = i * TAU / 3 + 0.25;
    const slot = addRBox(
      retainingRing,
      0.24,
      0.045,
      0.03,
      0.014,
      materials.interior,
      Math.cos(angle) * 1.97,
      Math.sin(angle) * 1.97,
      0.083,
      'retaining spanner slot'
    );
    slot.rotation.z = angle;
    slot.castShadow = false;
  }

  // Fixed stepped baffles keep flare down and make each optical station legible.
  addBaffle(root, 5.66, 1.68, 2.03, 0.055, materials, 'front group first flare baffle');
  addBaffle(root, 5.27, 1.46, 2.02, 0.05, materials, 'front group second flare baffle');
  addBaffle(root, 4.18, 1.25, 2.02, 0.065, materials, 'iris front flare baffle');
  addBaffle(root, 3.9, 1.2, 2.03, 0.055, materials, 'doublet front flare baffle');
  addBaffle(root, 3.03, 1.16, 1.98, 0.055, materials, 'rear group first flare baffle');
  addBaffle(root, 2.61, 1.1, 1.9, 0.05, materials, 'rear group second flare baffle');
  addBaffle(root, 2.28, 1.16, 1.76, 0.055, materials, 'rear element edge baffle');

  // Three coaxial helicoids and polished guide rails model the focusing carriage.
  for (let i = 0; i < 3; i++) {
    const helix = piece(
      new THREE.TubeGeometry(new HelixCurve(2.065, 5.88, 3.02, 2.35, i * TAU / 3), 190, 0.026, 6, false),
      materials.gunMetal,
      'triple-start focusing helicoid'
    );
    helix.castShadow = false;
    root.add(helix);
  }
  const railAngles = [0.62, 2.68, 4.74];
  railAngles.forEach((angle, index) => {
    addGuideRail(root, 2.075, angle, 4.28, 3.75, 0.032, materials.steel, 'optical carriage guide rail ' + (index + 1));
    addRBox(
      root,
      0.16,
      0.105,
      0.34,
      0.035,
      materials.brass,
      Math.cos(angle) * 2.01,
      Math.sin(angle) * 2.01,
      4.72 - index * 0.94,
      'carriage guide shoe'
    ).rotation.z = angle;
  });

  // Seven-blade straight iris, with pivots and a moving control ring.
  const diaphragmStation = new THREE.Group();
  diaphragmStation.name = 'seven-blade diaphragm station';
  diaphragmStation.position.z = 4.34;
  root.add(diaphragmStation);
  stationGroups.push({ node: diaphragmStation, baseZ: 4.34, offset: 0.1 });

  addHollowRing(diaphragmStation, 2.13, 2.13, 1.7, 1.7, 0.15, materials.darkMetal, -0.035, 'diaphragm cage', 96);
  addTorusZ(diaphragmStation, 1.735, 0.022, materials.steel, 0, 0, 0.045, 'diaphragm cage lip', 8, 80);
  const diaphragmActuator = new THREE.Group();
  diaphragmActuator.name = 'diaphragm control ring';
  diaphragmStation.add(diaphragmActuator);
  addTorusZ(diaphragmActuator, 2.075, 0.038, materials.steel, 0, 0, -0.085, '', 8, 80);
  const actuatorLug = addRBox(diaphragmActuator, 0.38, 0.11, 0.08, 0.03, materials.brass, 2.04, -0.35, -0.085, 'diaphragm actuator lug');
  actuatorLug.rotation.z = -0.18;

  const bladeRoot = new THREE.Group();
  bladeRoot.name = 'seven-blade iris';
  bladeRoot.position.z = 0.03;
  diaphragmStation.add(bladeRoot);
  const bladeMaterial = new THREE.MeshStandardMaterial({
    color: 0x141719,
    metalness: 0.72,
    roughness: 0.4,
    envMapIntensity: 0.62,
    side: THREE.DoubleSide
  });

  const bladePivots = new THREE.Group();
  bladePivots.name = 'diaphragm pivot pins';
  bladePivots.position.z = 0.075;
  diaphragmStation.add(bladePivots);
  for (let i = 0; i < 7; i++) {
    const angle = i * TAU / 7 + 0.31;
    addCylinderZ(
      bladePivots,
      0.052,
      0.035,
      materials.steel,
      Math.cos(angle) * 1.82,
      Math.sin(angle) * 1.82,
      0,
      20,
      'iris pivot pin'
    ).castShadow = false;
  }

  let currentAperture = 2;

  function rebuildBlades(index) {
    while (bladeRoot.children.length) {
      const child = bladeRoot.children.pop();
      child.geometry.dispose();
    }
    const t = index / (apertureValues.length - 1);
    const apothem = 1.58 * Math.pow(0.18 / 1.58, t);
    const radius = 2.15;
    const half = Math.sqrt(Math.max(0.001, radius * radius - apothem * apothem));
    const alpha = Math.atan2(apothem, half);
    const step = TAU / 7;
    for (let i = 0; i < 7; i++) {
      const shape = new THREE.Shape();
      shape.moveTo(half, apothem);
      const arcSegments = 18;
      for (let j = 1; j < arcSegments; j++) {
        const angle = alpha + (Math.PI - alpha * 2) * (j / arcSegments);
        shape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      shape.lineTo(-half, apothem);
      shape.lineTo(half, apothem);
      shape.closePath();
      const blade = new THREE.Mesh(new THREE.ShapeGeometry(shape), bladeMaterial);
      blade.name = 'curved iris blade ' + (i + 1);
      blade.rotation.z = i * step + 0.08;
      blade.position.z = i * 0.0026;
      blade.receiveShadow = true;
      bladeRoot.add(blade);
    }
  }

  function setAperture(index) {
    currentAperture = Math.max(0, Math.min(apertureValues.length - 1, index));
    rebuildBlades(currentAperture);
    diaphragmActuator.rotation.z = -currentAperture / (apertureValues.length - 1) * 0.72;
  }

  function setExploded(value) {
    const e = Math.max(0, Math.min(1, value));
    for (const station of stationGroups) {
      station.node.position.z = station.baseZ + e * station.offset;
    }
    // Baffles and guide rails breathe apart slightly so the barrel remains readable.
    root.children.forEach((child) => {
      if (child.isMesh && child.geometry.type === 'LatheGeometry') {
        child.position.z = (child.userData.opticalBaseZ ??= child.position.z);
      }
    });
  }

  function setFocusExtension(extension) {
    root.position.z = extension;
  }

  setAperture(currentAperture);

  return {
    group: root,
    stations,
    elementMeshes,
    diaphragmStation,
    bladeRoot,
    setAperture,
    setExploded,
    setFocusExtension
  };
}

function makePrismGeometry(points, width, bevel) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], index) => {
    if (index === 0) shape.moveTo(-z, y);
    else shape.lineTo(-z, y);
  });
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 2
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-width * 0.5, 0, 0);
  return geometry;
}

function createPentaprismGlass(material, edgeMaterial) {
  const outerPoints = [
    [-1.72, 3.28],
    [-1.82, 4.22],
    [-0.62, 5.12],
    [0.86, 5.12],
    [2.64, 3.98],
    [2.64, 3.28]
  ];
  const centerZ = outerPoints.reduce((sum, p) => sum + p[0], 0) / outerPoints.length;
  const centerY = outerPoints.reduce((sum, p) => sum + p[1], 0) / outerPoints.length;
  const points = outerPoints.map(([z, y]) => [
    centerZ + (z - centerZ) * 0.78,
    centerY + (y - centerY) * 0.78
  ]);
  const geometry = makePrismGeometry(points, 3.5, 0.06);
  const prism = piece(geometry, material, 'solid pentaprism glass block');
  prism.castShadow = false;
  prism.receiveShadow = false;
  prism.renderOrder = 1;

  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 20), edgeMaterial);
  edges.name = 'pentaprism silvered edge lines';
  edges.renderOrder = 4;
  prism.add(edges);
  return prism;
}

function addFinderEyepieceLens(parent, materials, z, radius, strength) {
  const group = new THREE.Group();
  group.name = 'eyepiece relay lens';
  group.position.set(0, 4.18, z);
  const localSpec = {
    radius,
    frontCenter: strength,
    frontEdge: -0.035,
    rearCenter: -0.09,
    rearEdge: -0.02
  };
  const lens = piece(makeLensGeometry(localSpec, 64, 14), materials.finderGlass, 'eyepiece relay glass');
  lens.castShadow = false;
  lens.renderOrder = 2;
  group.add(lens);
  addTorusZ(group, radius - 0.006, 0.018, materials.finderEdge, 0, 0, -0.018, 'eyepiece lens edge', 7, 64).renderOrder = 3;
  parent.add(group);
  return group;
}

export function createReflexOpticalPath(materials) {
  const mirrorBox = new THREE.Group();
  mirrorBox.name = 'reflex mirror box and focusing screen';

  for (const side of [-1, 1]) {
    addRBox(mirrorBox, 0.13, 3.3, 3.56, 0.045, materials.interior, side * 2.12, 0.28, 0.4, 'mirror box side wall');
    addRBox(mirrorBox, 0.18, 0.16, 3.2, 0.055, materials.gunMetal, side * 2.04, 1.82, 0.45, 'mirror box upper rail');
    addRBox(mirrorBox, 0.18, 0.16, 3.1, 0.055, materials.gunMetal, side * 2.04, -1.25, 0.45, 'mirror box lower rail');
  }
  addRBox(mirrorBox, 4.24, 0.12, 0.16, 0.045, materials.gunMetal, 0, 1.84, -1.1, 'mirror box rear cross member');
  addRBox(mirrorBox, 4.24, 0.12, 0.16, 0.045, materials.gunMetal, 0, -1.27, 1.94, 'mirror box front cross member');

  const mirrorPivot = new THREE.Group();
  mirrorPivot.name = 'instant-return reflex mirror';
  mirrorPivot.position.set(0, 0.32, 0.76);
  const mirrorRestRotation = -Math.PI / 4;
  mirrorPivot.rotation.x = mirrorRestRotation;
  mirrorBox.add(mirrorPivot);

  const mirrorPlate = new THREE.Mesh(new THREE.PlaneGeometry(3.48, 4.38), materials.reflexMirror);
  mirrorPlate.name = 'front-surface silver mirror';
  mirrorPlate.position.z = 0.028;
  mirrorPlate.receiveShadow = true;
  mirrorPivot.add(mirrorPlate);
  addRBox(mirrorPivot, 3.66, 0.11, 0.1, 0.035, materials.blackMetal, 0, 2.17, 0, 'mirror upper frame');
  addRBox(mirrorPivot, 3.66, 0.11, 0.1, 0.035, materials.blackMetal, 0, -2.17, 0, 'mirror lower frame');
  addRBox(mirrorPivot, 0.11, 4.34, 0.1, 0.035, materials.blackMetal, 1.79, 0, 0, 'mirror left frame');
  addRBox(mirrorPivot, 0.11, 4.34, 0.1, 0.035, materials.blackMetal, -1.79, 0, 0, 'mirror right frame');
  addRBox(mirrorPivot, 0.18, 1.4, 0.13, 0.04, materials.gunMetal, 0, -1.48, -0.02, 'mirror damper plate');

  const screenRoot = new THREE.Group();
  screenRoot.name = 'focusing screen and condenser';
  screenRoot.position.set(0, 2.28, 0.42);
  mirrorBox.add(screenRoot);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.72, 2.3), materials.focusingScreen);
  screen.name = 'matte focusing screen';
  screen.rotation.x = -Math.PI / 2;
  screen.renderOrder = 2;
  screenRoot.add(screen);
  addRBox(screenRoot, 3.95, 0.09, 0.12, 0.035, materials.gunMetal, 0, 0, 1.18, 'screen front rail');
  addRBox(screenRoot, 3.95, 0.09, 0.12, 0.035, materials.gunMetal, 0, 0, -1.18, 'screen rear rail');
  addRBox(screenRoot, 0.12, 0.09, 2.43, 0.035, materials.gunMetal, 1.94, 0, 0, 'screen left rail');
  addRBox(screenRoot, 0.12, 0.09, 2.43, 0.035, materials.gunMetal, -1.94, 0, 0, 'screen right rail');
  for (const radius of [0.32, 0.62, 0.92, 1.23]) {
    const ring = addTorusZ(screenRoot, radius, 0.012, materials.screenEtching, 0, 0.012, 0, 'Fresnel focusing ring', 6, 80);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = false;
    ring.renderOrder = 3;
  }
  for (const x of [-0.55, 0, 0.55]) {
    addRBox(screenRoot, 0.035, 0.018, 0.42, 0.01, materials.screenEtching, x, 0.018, 0, 'phase focus bracket').renderOrder = 4;
  }

  const prismGroup = new THREE.Group();
  prismGroup.name = 'pentaprism and viewfinder optics';
  const prism = createPentaprismGlass(materials.prismGlass, materials.prismEdge);
  prismGroup.add(prism);
  addFinderEyepieceLens(prismGroup, materials, -1.28, 0.5, 0.01);
  addFinderEyepieceLens(prismGroup, materials, -1.82, 0.43, -0.01);
  addHollowRing(prismGroup, 0.72, 0.68, 0.51, 0.49, 0.84, materials.interior, -1.54, 'eyepiece optical tube', 64);

  return { mirrorBox, mirrorPivot, mirrorRestRotation, screenRoot, prismGroup, prism };
}

function makeGearGeometry(radius, teeth, thickness, boreRadius) {
  const shape = new THREE.Shape();
  const rootRadius = radius * 0.86;
  const steps = teeth * 4;
  for (let i = 0; i < steps; i++) {
    const angle = i / steps * TAU;
    const toothPhase = i % 4;
    const r = toothPhase === 1 || toothPhase === 2 ? radius : rootRadius;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreRadius, 0, TAU, true);
  shape.holes.push(bore);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 8
  });
  geometry.translate(0, 0, -thickness * 0.5);
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

class FlatSpringCurve extends THREE.Curve {
  constructor(centerX, centerZ, y, innerRadius, outerRadius, turns) {
    super();
    this.centerX = centerX;
    this.centerZ = centerZ;
    this.y = y;
    this.innerRadius = innerRadius;
    this.outerRadius = outerRadius;
    this.turns = turns;
  }

  getPoint(t, target = new THREE.Vector3()) {
    const angle = t * TAU * this.turns;
    const radius = THREE.MathUtils.lerp(this.innerRadius, this.outerRadius, t);
    return target.set(this.centerX + Math.cos(angle) * radius, this.y, this.centerZ + Math.sin(angle) * radius);
  }
}

export function createTopMechanism(materials) {
  const root = new THREE.Group();
  root.name = 'advance gear train and winding spring';

  const gearMaterial = materials.brass;
  const main = piece(makeGearGeometry(0.72, 30, 0.11, 0.17), gearMaterial, 'main winding gear');
  main.position.set(4.42, 3.22, -0.26);
  const idler = piece(makeGearGeometry(0.48, 22, 0.1, 0.11), gearMaterial, 'winding idler gear');
  idler.position.set(3.02, 3.23, 0.38);
  const pinion = piece(makeGearGeometry(0.34, 16, 0.1, 0.08), materials.steel, 'winding pinion');
  pinion.position.set(5.42, 3.235, 0.38);
  root.add(main, idler, pinion);

  for (const [x, z, r, name] of [
    [4.42, -0.26, 0.15, 'main gear arbor'],
    [3.02, 0.38, 0.105, 'idler arbor'],
    [5.42, 0.38, 0.085, 'pinion arbor']
  ]) {
    const shaft = piece(new THREE.CylinderGeometry(r, r, 0.28, 24), materials.steel, name);
    shaft.position.set(x, 3.21, z);
    root.add(shaft);
  }

  const spring = piece(
    new THREE.TubeGeometry(new FlatSpringCurve(2.25, -0.62, 3.29, 0.19, 0.68, 3.2), 180, 0.022, 6, false),
    materials.steel,
    'spiral winding return spring'
  );
  spring.castShadow = false;
  root.add(spring);

  const cam = piece(new THREE.CylinderGeometry(0.39, 0.39, 0.13, 36, 1), materials.gunMetal, 'exposure cam drum');
  cam.scale.set(1, 1, 1.42);
  cam.position.set(5.54, 3.235, -0.98);
  root.add(cam);
  addRBox(root, 0.34, 0.09, 0.62, 0.035, materials.rubber, 5.54, 3.32, -0.98, 'cam timing track');

  function setPhase(angle) {
    main.rotation.y = angle;
    idler.rotation.y = -angle * (0.72 / 0.48);
    pinion.rotation.y = -angle * (0.72 / 0.34);
    cam.rotation.y = angle * 0.34;
  }

  return { root, gears: [main, idler, pinion], setPhase };
}

