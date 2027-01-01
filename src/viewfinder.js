import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const VIEW_WIDTH = 480;
const VIEW_HEIGHT = 320;
const FOCAL_LENGTH_MM = 50;
const REFERENCE_APERTURE = 2.8;
const BASE_EXPOSURE = 0.92;

// The portrait set is a miniature: one viewfinder unit is roughly one tenth of a
// metre. The subject's focal plane sits just in front of the plush's ears.
const SUBJECT_PLANE = 12.35;
const NEAR_FOCUS_LIMIT = 0.45;
const FOCUS_PULL = 1.35;
// Focus throw is non-linear: ∞ / 10 m / 5 m stay nearly crisp on the plush,
// 3 m → 2 m soften it gradually, and the 0.45 m close limit melts the doll.
const FOCUS_CURVE = 1.6;
// Circle-of-confusion gain. Actual blur in the gather pass is proportional to
// BLUR_GAIN / f-number, so fast apertures produce large, creamy bokeh while
// stopped-down apertures keep both the plush and the pastel wall crisp.
const BLUR_GAIN = 0.0215;
const MAX_BLUR = 0.06;

function createLayerLight(LightClass, args, layers = 1) {
  const light = new LightClass(...args);
  light.layers.set(layers);
  return light;
}

function formatAperture(value) {
  return Number.isInteger(value) ? value.toFixed(0) : String(value);
}

function formatFocus(label) {
  if (label === Infinity || label === '∞' || label === null || label === undefined || label === '') return '∞';
  return label + 'm';
}

export function createViewfinderSystem({ scene, hostElement, textureCanvas, texture }) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(1);
  renderer.setSize(VIEW_WIDTH, VIEW_HEIGHT, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = BASE_EXPOSURE;
  renderer.setClearColor(0x9f8f96, 1);
  renderer.domElement.setAttribute('aria-label', '通过 NIKKOR 50mm 镜头观看史迪仔玩偶的实时取景画面');
  hostElement.replaceChildren(renderer.domElement);

  const opticalCamera = new THREE.PerspectiveCamera(27, VIEW_WIDTH / VIEW_HEIGHT, 0.1, 40);
  opticalCamera.position.set(0, 0.265, -2.05);
  opticalCamera.lookAt(0, 0.265, 9);
  opticalCamera.layers.set(1);

  // Soft portrait lighting, isolated on camera layer 1 so the product studio
  // lighting of the FM2 model itself is never disturbed.
  const hemisphere = createLayerLight(THREE.HemisphereLight, [0xfff4e6, 0x7f80b2, 1.42]);
  scene.add(hemisphere);
  const key = createLayerLight(THREE.DirectionalLight, [0xfff0dc, 3.9]);
  key.position.set(5.6, 7.4, 4.6);
  key.target.position.set(0.35, 0.25, 9.2);
  key.target.layers.set(1);
  scene.add(key, key.target);
  const fill = createLayerLight(THREE.DirectionalLight, [0xa8d8ff, 1.5]);
  fill.position.set(-6.2, 2.8, 6.4);
  fill.target.position.set(0.3, 0.2, 9.6);
  fill.target.layers.set(1);
  scene.add(fill, fill.target);
  const rim = createLayerLight(THREE.DirectionalLight, [0xffd7bd, 2.1]);
  rim.position.set(-3.4, 4.2, 14.8);
  rim.target.position.set(0.3, 0.5, 10.4);
  rim.target.layers.set(1);
  scene.add(rim, rim.target);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(1);
  composer.setSize(VIEW_WIDTH, VIEW_HEIGHT);
  composer.addPass(new RenderPass(scene, opticalCamera));

  const bokehPass = new BokehPass(scene, opticalCamera, {
    focus: SUBJECT_PLANE,
    aperture: BLUR_GAIN / REFERENCE_APERTURE,
    maxblur: MAX_BLUR
  });
  composer.addPass(bokehPass);
  composer.addPass(new OutputPass());

  const optics = {
    aperture: REFERENCE_APERTURE,
    apertureLabel: 'f/' + formatAperture(REFERENCE_APERTURE),
    focusLabel: '∞',
    focusDistance: SUBJECT_PLANE,
    focalLength: FOCAL_LENGTH_MM
  };

  function applyOptics() {
    const fNumber = Math.max(1.4, Number(optics.aperture) || REFERENCE_APERTURE);
    // Exposure follows the physical area of the iris, gently compressed so the
    // brightest and dimmest click-stops both stay readable in the finder.
    const exposureFactor = Math.pow(REFERENCE_APERTURE / fNumber, 0.2);
    renderer.toneMappingExposure = BASE_EXPOSURE * exposureFactor;
    bokehPass.uniforms['aperture'].value = BLUR_GAIN / fNumber;
    bokehPass.uniforms['focus'].value = optics.focusDistance;
    bokehPass.uniforms['maxblur'].value = MAX_BLUR;
    optics.aperture = fNumber;
    optics.apertureLabel = 'f/' + formatAperture(fNumber);
  }

  /**
   * Push real lens-ring values into the live optical finder.
   * aperture: f-number (1.4 ... 16)
   * focus: focus-ring distance in metres, or '∞' / Infinity for infinity
   */
  function setOptics(next = {}) {
    if (next.aperture !== undefined) {
      optics.aperture = Number(next.aperture) || REFERENCE_APERTURE;
    }
    if (next.focus !== undefined) {
      const raw = next.focus;
      optics.focusLabel = raw === Infinity || raw === '∞' ? '∞' : raw;
      let nearness = 0;
      if (optics.focusLabel !== '∞') {
        const metres = Number(raw);
        if (Number.isFinite(metres) && metres > 0) {
          nearness = Math.max(0, Math.min(1, NEAR_FOCUS_LIMIT / metres));
        }
      }
      // Focus closer than the subject pulls the focal plane towards the lens.
      optics.focusDistance = SUBJECT_PLANE / (1 + FOCUS_PULL * Math.pow(nearness, FOCUS_CURVE));
    }
    applyOptics();
    previousRender = -Infinity;
    return { ...optics };
  }

  const ctx = textureCanvas.getContext('2d', { alpha: false });
  let previousRender = -Infinity;

  function drawViewfinderOverlay() {
    ctx.save();
    const vignette = ctx.createRadialGradient(240, 160, 78, 240, 160, 286);
    vignette.addColorStop(0, 'rgba(3, 8, 9, 0)');
    vignette.addColorStop(0.68, 'rgba(3, 8, 9, 0.02)');
    vignette.addColorStop(1, 'rgba(3, 8, 9, 0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    ctx.strokeStyle = 'rgba(225, 255, 226, 0.8)';
    ctx.fillStyle = 'rgba(225, 255, 226, 0.84)';
    ctx.lineWidth = 1.25;
    const inset = 28;
    const length = 26;
    const drawCorner = (x, y, sx, sy) => {
      ctx.beginPath();
      ctx.moveTo(x + sx * length, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * length);
      ctx.stroke();
    };
    drawCorner(inset, inset, 1, 1);
    drawCorner(VIEW_WIDTH - inset, inset, -1, 1);
    drawCorner(inset, VIEW_HEIGHT - inset, 1, -1);
    drawCorner(VIEW_WIDTH - inset, VIEW_HEIGHT - inset, -1, -1);

    ctx.beginPath();
    ctx.arc(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(VIEW_WIDTH / 2 - 31, VIEW_HEIGHT / 2);
    ctx.lineTo(VIEW_WIDTH / 2 - 12, VIEW_HEIGHT / 2);
    ctx.moveTo(VIEW_WIDTH / 2 + 12, VIEW_HEIGHT / 2);
    ctx.lineTo(VIEW_WIDTH / 2 + 31, VIEW_HEIGHT / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 31);
    ctx.lineTo(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 12);
    ctx.moveTo(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 12);
    ctx.lineTo(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 31);
    ctx.stroke();

    ctx.font = '700 12px Courier New, monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(FOCAL_LENGTH_MM + 'mm  ' + optics.apertureLabel, 42, 45);
    ctx.textAlign = 'right';
    ctx.fillText('24', VIEW_WIDTH - 42, 45);
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH - 31, 45, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillText('MF ' + formatFocus(optics.focusLabel), 42, VIEW_HEIGHT - 45);
    ctx.restore();
  }

  function render(now = performance.now(), force = false) {
    if (!force && now - previousRender < 48) return false;
    previousRender = now;
    composer.render();
    ctx.drawImage(renderer.domElement, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawViewfinderOverlay();
    texture.needsUpdate = true;
    return true;
  }

  function snapshot() {
    return textureCanvas.toDataURL('image/jpeg', 0.92);
  }

  applyOptics();
  render(performance.now(), true);

  return {
    renderer,
    camera: opticalCamera,
    composer,
    bokehPass,
    optics,
    setOptics,
    render,
    snapshot,
    resize() {
      renderer.setSize(VIEW_WIDTH, VIEW_HEIGHT, false);
      composer.setSize(VIEW_WIDTH, VIEW_HEIGHT);
    }
  };
}
