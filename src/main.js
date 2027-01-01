import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createFilmCamera, APERTURE_VALUES, FOCUS_VALUES, SHUTTER_SPEEDS } from './camera.js';
import { canvasTexture, SANS } from './textures.js';
import { createStitchStudio } from './stitch.js';
import { createViewfinderSystem } from './viewfinder.js';

const FEATURES = {
  prism: {
    index: '01',
    label: '五棱镜',
    en: 'PENTAPRISM / VIEWFINDER',
    title: '五棱镜取景器',
    desc: '把镜头形成的倒像校正为上下左右均正像，并收拢在标志性的斜切金属顶盖之下。',
    view: 'hero',
    side: 'up'
  },
  shutter: {
    index: '02',
    label: '快门拨盘',
    en: 'MECHANICAL SHUTTER',
    title: '1/4000 秒机械快门',
    desc: '14 档快门速度从 1/4000 秒覆盖至 1 秒与 B 门，纵走式帘幕由纯机械机构驱动。',
    view: 'top',
    side: 'up'
  },
  advance: {
    index: '03',
    label: '过片扳手',
    en: 'FILM ADVANCE LEVER',
    title: '30° 预备角过片扳手',
    desc: '扳手打开约 30° 即可释放快门与测光，一次完整行程约 135°，同时完成卷片与上弦。',
    view: 'top',
    side: 'down'
  },
  rewind: {
    index: '04',
    label: '回卷摇柄',
    en: 'FOLDING REWIND CRANK',
    title: '折叠式回卷摇柄',
    desc: '摇柄平时贴合在滚花旋钮顶部，翻出后可将 35mm 胶卷回收到暗盒中。',
    view: 'left',
    side: 'left'
  },
  aperture: {
    index: '05',
    label: '光圈环',
    en: 'APERTURE CONTROL',
    title: 'f/1.4—f/16 光圈环',
    desc: '镜头后段的金属光圈环以整档定位，内部 7 片直叶片围成多边形通光孔。',
    view: 'front',
    side: 'left'
  },
  focus: {
    index: '06',
    label: '对焦环',
    en: 'HELICOID FOCUS',
    title: '0.45m 近摄对焦环',
    desc: '滚花环带动三头螺旋与三根导轨，使整套六组七片光学镜组沿光轴平移；最近对焦距离为 0.45m / 1.5ft。',
    view: 'detail',
    side: 'right'
  },
  optics: {
    index: '07',
    label: '光学镜组',
    en: 'DOUBLE-GAUSS OPTICAL SYSTEM',
    title: '六组七片双高斯镜组',
    desc: '光阑前是分离的凸、凸、凹三片；光阑后是凹/凸胶合双片与两片独立凸透镜。七片玻璃各有独立曲率、厚度与镀膜反射。',
    view: 'optics',
    side: 'right'
  },
  memo: {
    index: '08',
    label: '胶片备忘框',
    en: 'FILM MEMO HOLDER',
    title: '背盖胶片备忘框',
    desc: '压铸背盖上的金属备忘框可插入纸盒标识，用来记录机内胶卷的型号与感光度。',
    view: 'rear',
    side: 'down'
  }
};

const VIEWS = {
  hero: {
    code: '01',
    name: '主视角',
    position: new THREE.Vector3(18.8, 10.1, 27.1),
    target: new THREE.Vector3(0, 0.62, 1.15),
    feature: 'prism'
  },
  front: {
    code: '02',
    name: '正面',
    position: new THREE.Vector3(0, 3.8, 31.8),
    target: new THREE.Vector3(0, 0.55, 1.55),
    feature: 'aperture'
  },
  top: {
    code: '03',
    name: '顶部',
    position: new THREE.Vector3(0.2, 30.5, 3.4),
    target: new THREE.Vector3(0, 1.0, 0.35),
    feature: 'shutter'
  },
  left: {
    code: '04',
    name: '左侧',
    position: new THREE.Vector3(-27.2, 6.1, 9.6),
    target: new THREE.Vector3(0, 0.55, 1.35),
    feature: 'rewind'
  },
  rear: {
    code: '05',
    name: '背面',
    position: new THREE.Vector3(8.8, 8.2, -31.5),
    target: new THREE.Vector3(0, 0.45, -0.45),
    feature: 'memo'
  },
  detail: {
    code: '06',
    name: '镜头',
    position: new THREE.Vector3(9.8, 4.6, 19.2),
    target: new THREE.Vector3(0, -0.05, 4.0),
    feature: 'focus'
  },
  optics: {
    code: '06',
    name: '光学剖面',
    position: new THREE.Vector3(17.2, 5.7, 18.2),
    target: new THREE.Vector3(0, 0.28, 4.55),
    feature: 'optics'
  }
};

const host = document.getElementById('canvas-host');
const hotspotLayer = document.getElementById('hotspot-layer');
const loader = document.getElementById('loader');
const statusText = document.getElementById('statusText');
const statusDot = document.getElementById('statusDot');
const viewCode = document.getElementById('viewCode');

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(host.clientWidth, host.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
host.appendChild(renderer.domElement);
renderer.domElement.setAttribute('aria-label', '可旋转的 Nikon FM2 胶片相机三维模型');
renderer.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  setStatus('渲染上下文已暂停，请刷新页面', true);
});

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = environment;
scene.environmentIntensity = 0.82;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(31, host.clientWidth / host.clientHeight, 0.1, 120);
camera.position.copy(VIEWS.hero.position);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(VIEWS.hero.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.minDistance = 10.5;
controls.maxDistance = host.clientWidth <= 820 ? 78 : 37;
controls.minPolarAngle = 0.025;
controls.maxPolarAngle = 1.56;
controls.rotateSpeed = 0.72;
controls.zoomSpeed = 0.76;
controls.update();

// Studio lighting
scene.add(new THREE.HemisphereLight(0xfff8ec, 0x1a1f24, 1.45));

const keyLight = new THREE.DirectionalLight(0xfff0d8, 4.6);
keyLight.position.set(10, 16, 14);
keyLight.target.position.set(0, 0, 1.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -13;
keyLight.shadow.camera.right = 13;
keyLight.shadow.camera.top = 13;
keyLight.shadow.camera.bottom = -13;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 42;
keyLight.shadow.bias = -0.00035;
keyLight.shadow.normalBias = 0.045;
keyLight.shadow.radius = 4;
scene.add(keyLight, keyLight.target);

const rimLight = new THREE.DirectionalLight(0x9cc9ff, 3.25);
rimLight.position.set(-13, 9, -11);
rimLight.target.position.set(0, 0.5, 1.5);
scene.add(rimLight, rimLight.target);

const fillLight = new THREE.DirectionalLight(0xffd2a6, 1.65);
fillLight.position.set(12, 2, -7);
fillLight.target.position.set(0, 0, 1);
scene.add(fillLight, fillLight.target);

const glowLight = new THREE.PointLight(0xff8d54, 22, 24, 2);
glowLight.position.set(-8, 0.2, 8);
scene.add(glowLight);

// Product plinth
const plinthTexture = canvasTexture(1024, 1024, (ctx, w, h) => {
  const cx = w / 2;
  const cy = h / 2;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(236,231,218,0.34)';
  ctx.lineWidth = 2;
  for (const r of [404, 432, 472]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const long = i % 10 === 0;
    const inner = long ? 430 : 448;
    ctx.strokeStyle = long ? 'rgba(243,238,225,0.48)' : 'rgba(243,238,225,0.22)';
    ctx.lineWidth = long ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 471, cy + Math.sin(a) * 471);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(240,234,220,0.66)';
  ctx.font = '700 25px ' + SANS;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const topText = 'NIKON FM2  ·  35mm SLR  ·  MECHANICAL SHUTTER  ·  1/4000';
  const chars = Array.from(topText);
  const step = 0.046;
  const start = -Math.PI / 2 - step * (chars.length - 1) / 2;
  chars.forEach((char, index) => {
    const angle = start + index * step;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * 495, cy + Math.sin(angle) * 495);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  });

  ctx.fillStyle = 'rgba(255,138,54,0.85)';
  ctx.fillRect(cx - 46, cy + 430, 92, 5);
  ctx.font = '700 20px ' + SANS;
  ctx.fillStyle = 'rgba(240,234,220,0.55)';
  ctx.fillText('JAPAN  /  1982', cx, cy + 466);
}, { anisotropy: 12 });

const plinthTop = -3.13;
const plinth = new THREE.Mesh(
  new THREE.CylinderGeometry(8.85, 8.98, 0.28, 128),
  new THREE.MeshStandardMaterial({
    color: 0x16191b,
    metalness: 0.48,
    roughness: 0.58
  })
);
plinth.position.set(0, plinthTop - 0.14, 1.35);
plinth.receiveShadow = true;
plinth.castShadow = true;
scene.add(plinth);

const plinthRing = new THREE.Mesh(
  new THREE.TorusGeometry(8.87, 0.035, 10, 128),
  new THREE.MeshStandardMaterial({ color: 0x9b8b75, metalness: 0.9, roughness: 0.24 })
);
plinthRing.rotation.x = Math.PI / 2;
plinthRing.position.set(0, plinthTop + 0.008, 1.35);
scene.add(plinthRing);

const plinthLegend = new THREE.Mesh(
  new THREE.CircleGeometry(8.78, 128),
  new THREE.MeshBasicMaterial({
    map: plinthTexture,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    toneMapped: false
  })
);
plinthLegend.rotation.x = -Math.PI / 2;
plinthLegend.position.set(0, plinthTop + 0.012, 1.35);
plinthLegend.renderOrder = 1;
scene.add(plinthLegend);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(90, 90),
  new THREE.ShadowMaterial({ color: 0x060707, opacity: 0.23 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, plinthTop - 0.34, 0);
floor.receiveShadow = true;
scene.add(floor);

// Portrait set, live viewfinder texture and camera
const liveViewfinderCanvas = document.createElement('canvas');
liveViewfinderCanvas.width = 480;
liveViewfinderCanvas.height = 320;
const liveViewfinderContext = liveViewfinderCanvas.getContext('2d', { alpha: false });
liveViewfinderContext.fillStyle = '#071215';
liveViewfinderContext.fillRect(0, 0, 480, 320);
liveViewfinderContext.fillStyle = 'rgba(226,255,228,0.72)';
liveViewfinderContext.font = '700 13px Courier New, monospace';
liveViewfinderContext.textAlign = 'center';
liveViewfinderContext.fillText('OPTICAL VIEWFINDER / 50mm', 240, 160);
const liveViewfinderTexture = new THREE.CanvasTexture(liveViewfinderCanvas);
liveViewfinderTexture.colorSpace = THREE.SRGBColorSpace;
liveViewfinderTexture.minFilter = THREE.LinearFilter;
liveViewfinderTexture.generateMipmaps = false;

const stitchStudio = createStitchStudio();
stitchStudio.doll.position.set(0.42, -0.12, 11.15);
scene.add(stitchStudio.doll, stitchStudio.backdrop);

const filmCamera = createFilmCamera({ viewfinderTexture: liveViewfinderTexture });
filmCamera.root.position.y = 0.445;
scene.add(filmCamera.root);

const viewfinderSystem = createViewfinderSystem({
  scene,
  hostElement: document.getElementById('viewfinderCanvas'),
  textureCanvas: liveViewfinderCanvas,
  texture: liveViewfinderTexture
});

// Annotation buttons
const hotspotButtons = new Map();
for (const [id, feature] of Object.entries(FEATURES)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hotspot';
  button.dataset.feature = id;
  button.dataset.side = feature.side;
  button.setAttribute('aria-label', feature.title);
  button.innerHTML =
    '<span class="hotspot__dot"></span>' +
    '<span class="hotspot__label">' +
    '<span class="hotspot__number">' + feature.index + '</span>' +
    '<span class="hotspot__name">' + feature.label + '</span>' +
    '</span>';
  button.addEventListener('click', () => {
    if (id === 'optics') setOpticalCutaway(true, { focusCamera: false });
    setView(feature.view, { feature: false });
    setFeature(id);
  });
  hotspotLayer.appendChild(button);
  hotspotButtons.set(id, button);
}

let annotationsVisible = true;

function setFeature(id) {
  const feature = FEATURES[id] || FEATURES.prism;
  document.getElementById('featureIndex').textContent = feature.index;
  document.getElementById('featureEn').textContent = feature.en;
  document.getElementById('featureTitle').textContent = feature.title;
  document.getElementById('featureDesc').textContent = feature.desc;
  hotspotButtons.forEach((button, buttonId) => {
    const active = buttonId === id;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function setStatus(message, warning = false) {
  statusText.textContent = message;
  statusDot.classList.toggle('is-warning', warning);
  statusDot.classList.add('is-pulsing');
  window.setTimeout(() => statusDot.classList.remove('is-pulsing'), 420);
}

let cameraTween = null;
let currentViewName = 'hero';
let responsiveMode = window.innerWidth <= 820;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function responsiveViewPosition(view) {
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (width > 820) return view.position.clone();
  const factor = Math.max(1.62, 0.84 / Math.max(0.35, width / height));
  return view.target.clone().add(view.position.clone().sub(view.target).multiplyScalar(factor));
}

function setView(name, options = {}) {
  const viewName = VIEWS[name] ? name : 'hero';
  const view = VIEWS[viewName];
  const duration = options.immediate ? 0 : 1.25;
  const destination = responsiveViewPosition(view);
  currentViewName = viewName;
  document.body.dataset.cameraView = viewName;
  if (viewName === 'rear' && typeof viewfinderOpen !== 'undefined' && viewfinderOpen) {
    setViewfinderOpen(false);
    viewfinderAutoCollapsed = true;
  } else if (viewName !== 'rear' && viewfinderAutoCollapsed) {
    setViewfinderOpen(true);
    viewfinderAutoCollapsed = false;
  }
  if (options.feature !== false) setFeature(view.feature);
  const activeViewButton = viewName === 'optics' ? 'detail' : viewName;
  document.querySelectorAll('[data-view]').forEach((button) => {
    const active = button.dataset.view === activeViewButton;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  viewCode.textContent = view.code + ' / 06';

  if (duration === 0) {
    camera.position.copy(destination);
    controls.target.copy(view.target);
    controls.update();
    cameraTween = null;
    return;
  }

  cameraTween = {
    start: performance.now(),
    duration: duration * 1000,
    fromPosition: camera.position.clone(),
    toPosition: destination,
    fromTarget: controls.target.clone(),
    toTarget: view.target.clone()
  };
  controls.enabled = false;
}

renderer.domElement.addEventListener('pointerdown', () => {
  if (cameraTween) {
    cameraTween = null;
    controls.enabled = true;
  }
});

renderer.domElement.addEventListener('dblclick', () => setView('hero'));

document.querySelectorAll('[data-view]').forEach((button) => {
  button.addEventListener('click', () => setView(button.dataset.view));
});

function updateRangeFill(input) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value);
  const percent = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  input.style.setProperty('--fill', percent.toFixed(1) + '%');
}

document.querySelectorAll('input[type="range"]').forEach((input) => {
  updateRangeFill(input);
  input.addEventListener('input', () => updateRangeFill(input));
});

// Inspector controls
// Visible viewfinder and simulated exposure
const viewfinderPanel = document.getElementById('viewfinderPanel');
const viewfinderToggle = document.getElementById('viewfinderToggle');
const viewfinderScreen = document.getElementById('viewfinderScreen');
const shotResult = document.getElementById('shotResult');
const shotImage = document.getElementById('shotImage');
const shotButton = document.getElementById('shotButton');
const vfAperture = document.getElementById('vfAperture');
const vfFocus = document.getElementById('vfFocus');
const vfFrame = document.getElementById('vfFrame');
const vfShotFrame = document.getElementById('vfShotFrame');
let viewfinderOpen = true;
let viewfinderAutoCollapsed = false;
let shotOverlayTimer = 0;

function setViewfinderOpen(open) {
  viewfinderOpen = Boolean(open);
  viewfinderPanel.classList.toggle('is-collapsed', !viewfinderOpen);
  viewfinderToggle.setAttribute('aria-expanded', String(viewfinderOpen));
  viewfinderToggle.setAttribute('aria-pressed', String(viewfinderOpen));
  viewfinderToggle.querySelector('span').textContent = viewfinderOpen ? '收起' : '展开';
}

viewfinderToggle.addEventListener('click', () => {
  viewfinderAutoCollapsed = false;
  setViewfinderOpen(!viewfinderOpen);
  setStatus(viewfinderOpen ? '实时取景器已展开' : '实时取景器已收起');
});

// Optical section
const opticalCutawayButton = document.getElementById('opticalCutawayButton');
const opticalCutawayState = document.getElementById('opticalCutawayState');
let opticalCutaway = false;

function setOpticalCutaway(enabled, options = {}) {
  opticalCutaway = Boolean(enabled);
  filmCamera.setOpticalCutaway(opticalCutaway);
  opticalCutawayButton.classList.toggle('is-active', opticalCutaway);
  opticalCutawayButton.setAttribute('aria-pressed', String(opticalCutaway));
  opticalCutawayState.textContent = opticalCutaway ? 'ON' : 'OFF';
  document.body.classList.toggle('is-optical-section', opticalCutaway);
  if (options.focusCamera !== false && opticalCutaway) {
    setView('optics', { feature: false });
    setFeature('optics');
  }
  if (options.announce !== false) {
    setStatus(opticalCutaway ? '光学剖面 · 外壳已透显' : '光学剖面已关闭');
  }
}

opticalCutawayButton.addEventListener('click', () => {
  setOpticalCutaway(!opticalCutaway);
});

const explodeSlider = document.getElementById('explodeSlider');
const explodeValue = document.getElementById('explodeValue');
explodeSlider.addEventListener('input', () => {
  const percent = Number(explodeSlider.value);
  filmCamera.setExploded(percent / 100);
  explodeValue.textContent = String(percent).padStart(2, '0') + '%';
  setStatus(percent === 0 ? '机身与镜头已复位' : '拆解视图 · ' + percent + '%');
});

const apertureSlider = document.getElementById('apertureSlider');
const apertureValue = document.getElementById('apertureValue');
apertureSlider.addEventListener('input', () => {
  const result = filmCamera.updateAperture(Number(apertureSlider.value));
  apertureValue.textContent = 'f/' + result.value;
  vfAperture.textContent = 'f/' + result.value;
  viewfinderSystem.setOptics({ aperture: result.value });
  setStatus('光圈已设为 f/' + result.value + ' · 取景器曝光与景深联动');
});

const focusSlider = document.getElementById('focusSlider');
const focusValue = document.getElementById('focusValue');
focusSlider.addEventListener('input', () => {
  const result = filmCamera.updateFocus(Number(focusSlider.value));
  focusValue.textContent = result.value === '∞' ? '∞' : result.value + ' m';
  focusValue.dataset.compact = result.value === '∞' ? 'true' : 'false';
  vfFocus.textContent = result.value === '∞' ? '∞' : result.value + 'm';
  viewfinderSystem.setOptics({ focus: result.value });
  setStatus('对焦距离 · ' + focusValue.textContent + ' · 取景器焦平面联动');
});

const advanceButton = document.getElementById('advanceButton');
let frameCount = 24;

function startCapture(source = 'advance') {
  const started = filmCamera.triggerAdvance(() => {
    frameCount = frameCount >= 36 ? 1 : frameCount + 1;
    filmCamera.setCounter(frameCount);
    vfFrame.textContent = String(frameCount).padStart(2, '0');
    advanceButton.classList.remove('is-running');
    shotButton.classList.remove('is-running');
    shotButton.disabled = false;
    setStatus('快门释放 · 第 ' + String(frameCount).padStart(2, '0') + ' 张');
  });
  if (!started) return false;

  advanceButton.classList.add('is-running');
  shotButton.classList.add('is-running');
  shotButton.disabled = true;
  setStatus(source === 'viewfinder' ? '取景器曝光 · 正在卷片上弦' : '快门释放 · 卷片上弦中');

  if (source === 'viewfinder') {
    shotImage.src = viewfinderSystem.snapshot();
    vfShotFrame.textContent = String(frameCount >= 36 ? 1 : frameCount + 1).padStart(2, '0');
    viewfinderScreen.classList.remove('is-shutter-flash');
    shotResult.classList.remove('is-visible');
    void viewfinderScreen.offsetWidth;
    viewfinderScreen.classList.add('is-shutter-flash');
    shotResult.classList.add('is-visible');
    window.clearTimeout(shotOverlayTimer);
    shotOverlayTimer = window.setTimeout(() => {
      shotResult.classList.remove('is-visible');
      viewfinderScreen.classList.remove('is-shutter-flash');
    }, 1500);
  }
  return true;
}

advanceButton.addEventListener('click', () => startCapture('advance'));
shotButton.addEventListener('click', () => startCapture('viewfinder'));

const hotspotToggle = document.getElementById('hotspotToggle');
hotspotToggle.addEventListener('click', () => {
  annotationsVisible = !annotationsVisible;
  hotspotToggle.setAttribute('aria-pressed', String(annotationsVisible));
  hotspotToggle.classList.toggle('is-off', !annotationsVisible);
  hotspotToggle.querySelector('.toggle-state').textContent = annotationsVisible ? 'ON' : 'OFF';
  hotspotLayer.classList.toggle('is-hidden', !annotationsVisible);
  setStatus(annotationsVisible ? '细节标注已显示' : '细节标注已隐藏');
});

// Initial state and shareable inspection states
const initialParams = new URLSearchParams(window.location.search);
const requestedView = initialParams.get('view');
const requestedExplode = Math.max(0, Math.min(100, Number(initialParams.get('explode')) || 0));
const requestedApertureParam = initialParams.get('aperture');
const requestedAperture = Math.max(
  0,
  Math.min(
    APERTURE_VALUES.length - 1,
    requestedApertureParam === null ? Number(apertureSlider.value) : Number(requestedApertureParam)
  )
);
const requestedFocus = Math.max(0, Math.min(FOCUS_VALUES.length - 1, Number(initialParams.get('focus')) || 0));
const initialCutawayEnabled = initialParams.get('section') === 'optics';
const initialViewName = requestedView && VIEWS[requestedView] ? requestedView : 'hero';

explodeSlider.value = String(requestedExplode);
explodeValue.textContent = String(requestedExplode).padStart(2, '0') + '%';
apertureSlider.value = String(requestedAperture);
focusSlider.value = String(requestedFocus);
updateRangeFill(explodeSlider);
updateRangeFill(apertureSlider);
updateRangeFill(focusSlider);

filmCamera.setExplodedImmediate(requestedExplode / 100);
const initialApertureResult = filmCamera.updateAperture(requestedAperture);
apertureValue.textContent = 'f/' + initialApertureResult.value;
const initialFocusResult = filmCamera.updateFocus(requestedFocus);
focusValue.textContent = initialFocusResult.value === '∞' ? '∞' : initialFocusResult.value + ' m';
focusValue.dataset.compact = initialFocusResult.value === '∞' ? 'true' : 'false';
vfAperture.textContent = 'f/' + initialApertureResult.value;
vfFocus.textContent = initialFocusResult.value === '∞' ? '∞' : initialFocusResult.value + 'm';
viewfinderSystem.setOptics({ aperture: initialApertureResult.value, focus: initialFocusResult.value });
vfFrame.textContent = '24';
document.getElementById('shutterReadout').textContent = SHUTTER_SPEEDS[0];

const startingView = initialCutawayEnabled ? 'optics' : initialViewName;
setView(startingView, { immediate: true, feature: false });
setFeature(initialCutawayEnabled ? 'optics' : VIEWS[startingView].feature);
if (initialCutawayEnabled) {
  setOpticalCutaway(true, { focusCamera: false, announce: false });
  filmCamera.setOpticalCutawayImmediate(true);
}

// Resize
function handleResize() {
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (!width || !height) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const isMobile = width <= 820;
  controls.maxDistance = isMobile ? 78 : 37;
  controls.minDistance = isMobile ? 13 : 10.5;
  if (isMobile) camera.setViewOffset(width, height, 0, height * 0.115, width, height);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  viewfinderSystem.resize();
  if (isMobile !== responsiveMode) {
    responsiveMode = isMobile;
    setView(currentViewName, { immediate: true, feature: false });
  }
}
window.addEventListener('resize', handleResize);
if ('ResizeObserver' in window) new ResizeObserver(handleResize).observe(host);

// Hotspot projection
const worldPosition = new THREE.Vector3();
const worldNormal = new THREE.Vector3();
const projected = new THREE.Vector3();
const toCamera = new THREE.Vector3();

function updateHotspots() {
  if (!annotationsVisible) return;
  const width = host.clientWidth;
  const height = host.clientHeight;
  for (const anchor of filmCamera.anchors) {
    const button = hotspotButtons.get(anchor.id);
    if (!button) continue;
    anchor.parent.updateWorldMatrix(true, false);
    worldPosition.copy(anchor.position).applyMatrix4(anchor.parent.matrixWorld);
    worldNormal.copy(anchor.normal).transformDirection(anchor.parent.matrixWorld).normalize();
    toCamera.copy(camera.position).sub(worldPosition).normalize();
    projected.copy(worldPosition).project(camera);

    const facing = worldNormal.dot(toCamera) > 0.03;
    const inside = projected.z > -1 && projected.z < 1 && projected.x > -1.03 && projected.x < 1.03 && projected.y > -1.03 && projected.y < 1.03;
    const x = (projected.x * 0.5 + 0.5) * width;
    const y = (-projected.y * 0.5 + 0.5) * height;
    button.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    button.classList.toggle('is-hidden', !facing || !inside || filmCamera.isAdvancing);
  }
}

// Render loop
let previousFrameTime = performance.now();
let firstFrame = true;

function animate(now) {
  requestAnimationFrame(animate);
  const delta = Math.min(0.05, Math.max(0, (now - previousFrameTime) / 1000));
  previousFrameTime = now;

  if (cameraTween) {
    const t = Math.min(1, (now - cameraTween.start) / cameraTween.duration);
    const eased = easeInOutCubic(t);
    camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.toPosition, eased);
    controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, eased);
    camera.lookAt(controls.target);
    if (t >= 1) {
      cameraTween = null;
      controls.enabled = true;
      controls.update();
    }
  }

  filmCamera.update(delta);
  stitchStudio.animate(now / 1000);
  controls.update();
  updateHotspots();
  renderer.render(scene, camera);
  viewfinderSystem.render(now);

  if (firstFrame) {
    firstFrame = false;
    window.requestAnimationFrame(() => {
      loader.classList.add('is-hidden');
      document.body.classList.add('is-ready');
    });
  }
}

requestAnimationFrame(animate);
