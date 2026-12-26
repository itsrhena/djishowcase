import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const stage = document.querySelector('.viewer-stage');
if (stage) initializeViewer(stage);

function initializeViewer(stage) {
  const sceneElement = stage.querySelector('.viewer-scene');
  const mount = stage.querySelector('.viewer-canvas');
  const calloutContainer = stage.querySelector('.viewer-callouts');
  const cards = [...calloutContainer.querySelectorAll('[data-view-feature]')];
  const svg = sceneElement.querySelector('.viewer-leaders');
  const leaders = new Map([...svg.querySelectorAll('[data-leader]')].map(group => [
    group.dataset.leader, {
      group, path: group.querySelector('path'), point: group.querySelector('.leader-point'), tag: group.querySelector('.leader-tag')
    }
  ]));
  const dialog = document.querySelector('.feature-dialog');
  const details = {
    camera: {
      title: 'Camera system', category: '01 / Imaging', spec: '48 MP · 4K/100 fps',
      description: 'The 1/1.3-inch CMOS camera captures 48 MP photos and 4K HDR video. True vertical shooting helps frame portrait compositions.',
      image: 'assets/images/dji-camera-closeup.webp', alt: 'Close-up of the Mini 4 Pro camera and gimbal', rotation: Math.PI
    },
    sensing: {
      title: 'Obstacle sensing', category: '02 / Safety', spec: 'Omnidirectional vision',
      description: 'Omnidirectional vision sensing helps the aircraft detect obstacles in every direction during flight.',
      image: 'assets/images/dji-flight-original.png', alt: 'DJI Mini 4 Pro in flight', rotation: Math.PI + 0.45
    },
    design: {
      title: 'Folding airframe', category: '03 / Design', spec: 'Under 249 g',
      description: 'The folding arms make the drone compact to carry. Standard takeoff weight is under 249 g and can vary with accessories.',
      image: 'assets/images/dji-folded-in-hand.webp', alt: 'Folded Mini 4 Pro held in one hand', rotation: Math.PI / 2
    },
    flight: {
      title: 'Flight system', category: '04 / Flight', spec: 'Up to 34 min · 20 km FHD link',
      description: 'The standard battery provides up to 34 minutes of flight time under test conditions. The FHD transmission range reaches up to 20 km under FCC conditions. Intelligent modes include FocusTrack, Waypoint Flight and Hyperlapse.',
      image: 'assets/images/dji-flight-original.png', alt: 'DJI Mini 4 Pro in flight', rotation: 0
    }
  };
  let selected = 'camera';
  let lastDialogTrigger;
  function select(key) {
    if (!details[key]) return;
    selected = key;
    cards.forEach(card => card.setAttribute('aria-pressed', String(card.dataset.viewFeature === key)));
    leaders.forEach(({ group }, name) => group.classList.toggle('is-selected', name === key));
  }
  function showDetails(key, trigger) {
    const detail = details[key];
    dialog.querySelector('#feature-dialog-category').textContent = detail.category;
    dialog.querySelector('#feature-dialog-title').textContent = detail.title;
    dialog.querySelector('#feature-dialog-description').textContent = detail.description;
    dialog.querySelector('#feature-dialog-spec').textContent = detail.spec;
    const image = dialog.querySelector('.dialog-image');
    image.src = detail.image;
    image.alt = detail.alt;
    image.classList.toggle('is-portrait', key === 'design');
    lastDialogTrigger = trigger;
    dialog.showModal();
  }
  cards.forEach(card => card.addEventListener('click', () => {
    const key = card.dataset.viewFeature;
    select(key);
    if (!dialog.open) showDetails(key, card);
  }));
  select(selected);
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => lastDialogTrigger?.focus());

  function unavailable() {
    stage.classList.remove('is-ready');
    svg.hidden = true;
    mount.replaceChildren();
  }

  async function load() {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      const canvas = renderer.domElement;
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-label', 'Interactive 3D drone. Use arrow keys to rotate.');
      mount.appendChild(canvas);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      const pivot = new THREE.Group();
      scene.add(pivot);
      const environment = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const environmentTarget = pmrem.fromScene(environment, 0.04);
      scene.environment = environmentTarget.texture;
      scene.environmentIntensity = 0.8;
      environment.dispose();
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight(0xe5eff4, 0x30343a, 1.1));
      const key = new THREE.DirectionalLight(0xfff2e3, 2.6);
      key.position.set(3, 6, 4);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xc5dce9, 2.1);
      rim.position.set(-4, 3, -4);
      scene.add(rim);

      const manager = new THREE.LoadingManager();
      const decoderURL = URL.createObjectURL(new Blob([__DRACO_SOURCE__], { type: 'text/javascript' }));
      manager.setURLModifier(url => url.endsWith('draco_decoder.js') ? decoderURL : url);
      const draco = new DRACOLoader(manager).setDecoderPath('draco/').setDecoderConfig({ type: 'js' });
      const loader = new GLTFLoader(manager).setDRACOLoader(draco);
      const binary = atob(__MODEL_BASE64__);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      let gltf;
      try {
        gltf = await new Promise((resolve, reject) => loader.parse(bytes.buffer, '', resolve, reject));
      } finally {
        draco.dispose();
        URL.revokeObjectURL(decoderURL);
      }
      const model = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const scale = 3.7 / Math.max(size.x, size.y, size.z);
      const normalized = new THREE.Group();
      model.position.sub(center);
      normalized.add(model);
      normalized.scale.setScalar(scale);
      pivot.add(normalized);

      const groundY = -size.y * scale / 2 - 0.22;
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = shadowCanvas.height = 128;
      const context = shadowCanvas.getContext('2d');
      const gradient = context.createRadialGradient(64, 64, 2, 64, 64, 62);
      gradient.addColorStop(0, 'rgba(0,0,0,.55)');
      gradient.addColorStop(0.55, 'rgba(0,0,0,.22)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 128, 128);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.5, 4.5),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = groundY;
      scene.add(shadow);
      [1.9, 2.15].forEach(radius => {
        const points = [];
        for (let i = 0; i < 128; i++) {
          const angle = i / 128 * Math.PI * 2;
          points.push(new THREE.Vector3(Math.cos(angle) * radius, groundY + 0.01, Math.sin(angle) * radius));
        }
        scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),
          new THREE.LineBasicMaterial({ color: 0x8a9da7, transparent: true, opacity: 0.18 })));
      });

      const scaled = size.clone().multiplyScalar(scale);
      const anchors = {
        camera: new THREE.Vector3(0, -0.12 * scaled.y, -0.30 * scaled.z),
        sensing: new THREE.Vector3(0.06 * scaled.x, 0.15 * scaled.y, -0.28 * scaled.z),
        design: new THREE.Vector3(0.20 * scaled.x, -0.16 * scaled.y, 0.04 * scaled.z),
        flight: new THREE.Vector3(0, 0.24 * scaled.y, 0.15 * scaled.z)
      };
      // Place each pointer on the nearest model vertex in the unrotated product space.
      normalized.updateMatrixWorld(true);
      const anchorKeys = Object.keys(anchors);
      const nearest = Object.fromEntries(anchorKeys.map(key => [key, { distance: Infinity, point: new THREE.Vector3() }]));
      const vertex = new THREE.Vector3();
      model.traverse(object => {
        if (!object.isMesh) return;
        const positions = object.geometry.getAttribute('position');
        if (!positions) return;
        for (let index = 0; index < positions.count; index++) {
          vertex.fromBufferAttribute(positions, index).applyMatrix4(object.matrixWorld);
          for (const key of anchorKeys) {
            const distance = vertex.distanceToSquared(anchors[key]);
            if (distance < nearest[key].distance) {
              nearest[key].distance = distance;
              nearest[key].point.copy(vertex);
            }
          }
        }
      });
      for (const key of anchorKeys) {
        if (Number.isFinite(nearest[key].distance)) anchors[key].copy(nearest[key].point);
      }
      let targetRotation = Math.PI;
      pivot.rotation.y = targetRotation;
      let pitch = 0.40;
      const yaw = 0.72;
      let zoom = 1;
      let distance = 6;
      let width = 0, height = 0, compact = false;
      let lastTime = 0, lastFrame = 0;
      let needsRender = true, inView = true, dragging = null;
      const labelY = new Map();
      function resize() {
        width = sceneElement.clientWidth;
        height = sceneElement.clientHeight;
        if (!width || !height) return;
        compact = getComputedStyle(calloutContainer).position !== 'absolute';
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const widthRatio = compact ? 0.88 : 0.52;
        distance = Math.max(3.7 / (2 * tangent * camera.aspect * widthRatio), 2.5 / (2 * tangent * 0.72)) + 0.65;
        renderer.setSize(width, height, false);
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        labelY.clear();
        needsRender = true;
      }
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(sceneElement);
      resize();
      function orbit(dx, dy) {
        targetRotation += dx * 0.008;
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.006, -0.25, 0.9);
        needsRender = true;
      }
      canvas.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        dragging = { id: event.pointerId, x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
      });
      canvas.addEventListener('pointermove', event => {
        if (!dragging || dragging.id !== event.pointerId) return;
        orbit(event.clientX - dragging.x, event.clientY - dragging.y);
        dragging.x = event.clientX;
        dragging.y = event.clientY;
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => canvas.addEventListener(type, () => { dragging = null; }));
      canvas.addEventListener('keydown', event => {
        const directions = { ArrowLeft: [-18, 0], ArrowRight: [18, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] };
        if (!directions[event.key]) return;
        event.preventDefault();
        orbit(...directions[event.key]);
      });
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) { lastTime = 0; needsRender = true; }
      });
      observer.observe(stage);
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        inView = false;
        unavailable();
      });
      const projected = new THREE.Vector3();
      function frame(time) {
        requestAnimationFrame(frame);
        if (!inView || document.hidden || time - lastFrame < 32) return;
        const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
        lastTime = lastFrame = time;
        const difference = targetRotation - pivot.rotation.y;
        const moving = Math.abs(difference) > 0.0005;
        if (!moving && !needsRender) return;
        pivot.rotation.y += difference * Math.min(1, delta * 9 || 1);
        camera.position.set(
          Math.sin(yaw) * Math.cos(pitch) * distance * zoom,
          Math.sin(pitch) * distance * zoom,
          Math.cos(yaw) * Math.cos(pitch) * distance * zoom
        );
        camera.lookAt(0, 0, 0);
        camera.updateMatrixWorld();
        pivot.updateMatrixWorld(true);
        cards.forEach(card => {
          const key = card.dataset.viewFeature;
          const { path, point, tag } = leaders.get(key);
          projected.copy(anchors[key]).applyMatrix4(pivot.matrixWorld).project(camera);
          const x = (projected.x * 0.5 + 0.5) * width;
          const y = (-projected.y * 0.5 + 0.5) * height;
          point.setAttribute('cx', x);
          point.setAttribute('cy', y);
          if (compact) {
            const tagX = THREE.MathUtils.clamp(x + (x < width / 2 ? -22 : 22), 14, width - 14);
            const tagY = THREE.MathUtils.clamp(y - 24, 14, height - 14);
            tag.setAttribute('transform', `translate(${tagX} ${tagY})`);
            path.setAttribute('d', `M ${tagX} ${tagY} L ${x} ${y}`);
          } else {
            const left = key === 'camera' || key === 'design';
            const upper = key === 'camera' || key === 'sensing';
            const cardHeight = card.offsetHeight;
            const cardWidth = card.offsetWidth;
            const base = height * (upper ? 0.19 : 0.60);
            const targetY = upper
              ? THREE.MathUtils.clamp(base + (y - height / 2) * 0.38, 54, height * 0.46 - cardHeight)
              : THREE.MathUtils.clamp(base + (y - height / 2) * 0.38, height * 0.49, height - cardHeight - 24);
            const previous = labelY.get(key) ?? targetY;
            const cardY = previous + (targetY - previous) * Math.min(1, delta * 10 || 1);
            labelY.set(key, cardY);
            const cardX = left ? 22 : width - cardWidth - 22;
            card.style.transform = `translate3d(${cardX}px, ${cardY}px, 0)`;
            const edge = left ? cardX + cardWidth : cardX;
            const edgeY = cardY + cardHeight / 2;
            const elbow = edge + (left ? 18 : -18);
            path.setAttribute('d', `M ${edge} ${edgeY} L ${elbow} ${edgeY} L ${x} ${y}`);
          }
        });
        renderer.render(scene, camera);
        stage.classList.add('is-ready');
        needsRender = false;
      }
      needsRender = true;
      requestAnimationFrame(frame);
    } catch (error) {
      renderer?.dispose();
      unavailable();
      console.warn('3D product view could not be loaded.', error);
    }
  }
  if ('IntersectionObserver' in window) {
    const loaderObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { loaderObserver.disconnect(); load(); }
    }, { rootMargin: '300px' });
    loaderObserver.observe(stage);
  } else load();
}
