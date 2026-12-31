import * as THREE from 'three';

const VIEW_WIDTH = 480;
const VIEW_HEIGHT = 320;

function createLayerLight(ColorClass, args, layers = 1) {
  const light = new ColorClass(...args);
  light.layers.set(layers);
  return light;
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0xd9c9bf, 1);
  renderer.domElement.setAttribute('aria-label', '通过 NIKKOR 50mm 镜头观看史迪仔玩偶的实时取景画面');
  hostElement.replaceChildren(renderer.domElement);

  const opticalCamera = new THREE.PerspectiveCamera(27, VIEW_WIDTH / VIEW_HEIGHT, 0.1, 40);
  opticalCamera.position.set(0, 0.265, -2.05);
  opticalCamera.lookAt(0, 0.265, 9);
  opticalCamera.layers.set(1);

  const hemisphere = createLayerLight(THREE.HemisphereLight, [0xfff8e9, 0x6e6d8e, 1.75]);
  scene.add(hemisphere);
  const key = createLayerLight(THREE.DirectionalLight, [0xffe6c6, 3.8]);
  key.position.set(5.5, 7.5, 5.8);
  key.target.position.set(0.3, 0.2, 8.8);
  key.target.layers.set(1);
  scene.add(key, key.target);
  const fill = createLayerLight(THREE.DirectionalLight, [0x9ed8ff, 2.1]);
  fill.position.set(-6, 3, 8);
  fill.target.position.set(0.3, 0.2, 9);
  fill.target.layers.set(1);
  scene.add(fill, fill.target);
  const halo = createLayerLight(THREE.PointLight, [0xff9270, 32, 11, 2]);
  halo.position.set(3.8, 2.7, 12.2);
  scene.add(halo);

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
    ctx.fillText('50mm  f/2.8', 42, 45);
    ctx.textAlign = 'right';
    ctx.fillText('24', VIEW_WIDTH - 42, 45);
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH - 31, 45, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render(now = performance.now(), force = false) {
    if (!force && now - previousRender < 48) return false;
    previousRender = now;
    renderer.render(scene, opticalCamera);
    ctx.drawImage(renderer.domElement, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawViewfinderOverlay();
    texture.needsUpdate = true;
    return true;
  }

  function snapshot() {
    return textureCanvas.toDataURL('image/jpeg', 0.92);
  }

  render(performance.now(), true);

  return {
    renderer,
    camera: opticalCamera,
    render,
    snapshot,
    resize() {
      renderer.setSize(VIEW_WIDTH, VIEW_HEIGHT, false);
    }
  };
}

