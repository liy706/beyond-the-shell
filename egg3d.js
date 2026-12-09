let eggshellStudioTexture;
window.createEggScene = function createEggScene(host, {comparison = false, openingStage, focusStyle} = {}) {
  if (!window.THREE) return null;
  const T = window.THREE;
  let renderer;
  try { renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'}); }
  catch (_) { return null; }
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1;
  host.append(renderer.domElement);
  const scene = new T.Scene();
  if (window.STUDIO_LIGHT && !eggshellStudioTexture) {
    const {width, height, rgba16le} = window.STUDIO_LIGHT;
    const encoded = atob(rgba16le);
    const data = new Uint16Array(encoded.length / 2);
    for (let i = 0; i < data.length; i++) {
      data[i] = encoded.charCodeAt(i * 2) | (encoded.charCodeAt(i * 2 + 1) << 8);
    }
    eggshellStudioTexture = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType);
    eggshellStudioTexture.colorSpace = T.LinearSRGBColorSpace;
    eggshellStudioTexture.mapping = T.EquirectangularReflectionMapping;
    eggshellStudioTexture.flipY = true;
    eggshellStudioTexture.needsUpdate = true;
  }
  if (eggshellStudioTexture) {
    scene.environment = eggshellStudioTexture;
    scene.environmentIntensity = comparison ? 0.22 : 0.19;
    scene.environmentRotation.y = -0.7;
  }
  const cameraDistance = 1250;
  const camera = new T.PerspectiveCamera(32, 1, 1, 2400);
  camera.position.z = cameraDistance;
  const ringTilt = new T.Group();
  const ring = new T.Group();
  ringTilt.add(ring);
  scene.add(ringTilt);
  const upright = new T.Quaternion();
  const comparisonVertex = new T.Vector3();
  const shellFacing = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 0.25);
  scene.add(new T.HemisphereLight(0xfffaf3, 0xc6b6a4, 0.82));
  const key = new T.DirectionalLight(0xfff6eb, 2.72);
  key.position.set(-490, 430, 390);
  const fill = new T.DirectionalLight(0xe9f1ff, 0.50);
  fill.position.set(390, 40, 220);
  const rim = new T.DirectionalLight(0xfff8ed, 1.22);
  rim.position.set(255, 295, -340);
  scene.add(key, fill, rim);
  const halfHeight = 48;
  const profileSteps = 56;
  const profile = Array.from({length:profileSteps + 1}, (_, i) => {
    const height = -Math.cos(i / profileSteps * Math.PI);
    const radius = Math.sqrt(1 - height ** 2) * (33.7 - 4.85 * height - .9 * height ** 2 + .51 * height ** 3);
    return new T.Vector2(radius, height * halfHeight);
  });
  const geometry = new T.LatheGeometry(profile, 64);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const normal = new T.Vector3();
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const height = y / halfHeight;
    const bend = .66 * height ** 2 - .24 * height;
    positions.setXYZ(i, positions.getX(i) * .987 + bend, y, positions.getZ(i) * 1.013 + .27 * height);
    if (Math.abs(height) === 1) {
      normals.setXYZ(i, 0, height, 0);
      continue;
    }
    const nx = normals.getX(i) / .987;
    const nz = normals.getZ(i) / 1.013;
    const ny = normals.getY(i) - (nx * (1.32 * height - .24) + nz * .27) / halfHeight;
    normal.set(nx, ny, nz).normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext('2d');
  const gradient = shadowContext.createRadialGradient(64,64,0,64,64,58);
  gradient.addColorStop(0, 'rgba(0,0,0,.30)');
  gradient.addColorStop(.28, 'rgba(0,0,0,.22)');
  gradient.addColorStop(.62, 'rgba(0,0,0,.065)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  shadowContext.fillStyle = gradient;
  shadowContext.fillRect(0,0,128,128);
  const shadowTexture = new T.CanvasTexture(shadowCanvas);
  const models = new Map();
  const timer = new T.Timer();
  timer.connect(document);
  let running = false;
  let contextLost = false;
  const openingTipStart = 0.12;
  const openingOrbitStart = openingTipStart + 0.58;
  const openingOrbitEnd = openingOrbitStart + 2.55;
  const openingDuration = openingOrbitEnd + 0.48;
  let width=900,height=710, frame=0, motion=null, tween=null, disposed=false;
  let focusedId = null;
  let focusTween = null;
  let shadowOpacity = 0.8;
  let renderWidth = 0;
  let renderHeight = 0;
  let renderDensity = 0;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function randomStream(text) {
    let seed = [...text].reduce((value, letter) => Math.imul(value, 31) + letter.charCodeAt(0), 17) >>> 0;
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function shellCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
  }
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  function shellSurfaceMap() {
    const width = 768, height = 384;
    const surface = shellCanvas(width, height);
    const image = surface.createImageData(width, height);
    const pixels = image.data;
    const random = randomStream('shell relief and roughness');
    const {lerp} = T.MathUtils;

    function noise(columns, rows) {
      const samples = Float32Array.from({length: columns * (rows + 1)}, random);
      return (u, v) => {
        const x = u * columns, y = v * rows;
        const left = Math.floor(x), row = Math.floor(y) * columns;
        const right = (left + 1) % columns;
        const tx = x - left, ty = y % 1;
        const mixX = tx * tx * (3 - 2 * tx), mixY = ty * ty * (3 - 2 * ty);
        const top = lerp(samples[row + left], samples[row + right], mixX);
        const bottom = lerp(samples[row + columns + left], samples[row + columns + right], mixX);
        return lerp(top, bottom, mixY);
      };
    }
    const mineral = noise(16, 9);
    const grain = noise(96, 49);
    for (let y = 0; y < height; y++) {
      const latitude = Math.sin(Math.PI * y / height);
      for (let x = 0; x < width; x++) {
        const coarse = (mineral(x / width, y / height) - .5) * latitude;
        const fine = (grain(x / width, y / height) - .5) * latitude;
        const index = (y * width + x) * 4;
        pixels[index] = 147 + 14 * coarse + 37 * fine;
        pixels[index + 1] = 157 + 18 * coarse + 27 * fine;
        pixels[index + 3] = 255;
      }
    }
    for (let pore = 0; pore < 10400; pore++) {
      const latitude = Math.acos(1 - 2 * random());
      const x = random() * width, y = latitude / Math.PI * height;
      const radiusY = .63 + random() ** 1.6 * 1.38;
      const radiusX = radiusY * (.93 + .28 * random()) / Math.max(.45, Math.sin(latitude));
      const depth = 40 + 50 * random();
      const firstRow = Math.max(0, Math.floor(y - radiusY));
      const lastRow = Math.min(height - 1, Math.ceil(y + radiusY));
      for (let row = firstRow; row <= lastRow; row++) {
        for (let col = Math.floor(x - radiusX); col <= Math.ceil(x + radiusX); col++) {
          const distance2 = ((col + .5 - x) / radiusX) ** 2 + ((row + .5 - y) / radiusY) ** 2;
          if (distance2 >= 1) continue;
          const cavity = (1 - distance2) ** 2;
          const rim = Math.max(0, 1 - Math.abs(distance2 - .53) / .31);
          const index = (row * width + (col + width) % width) * 4;
          pixels[index] += 12 * rim - depth * cavity;
          pixels[index + 1] += 19 * cavity;
        }
      }
    }
    surface.putImageData(image, 0, 0);
    const map = new T.CanvasTexture(surface.canvas);
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = anisotropy;
    return map;
  }
  const surfaceMap = shellSurfaceMap();

  function paintPigment(context, random) {
    const {width, height} = context.canvas;
    const pigments = ['#664634', '#806047', '#50362b', '#987351'];
    for (let i = 0; i < 160; i++) {
      const size = i < 68 ? 9 + Math.pow(random(), 1.6) * 29 : 1.1 + random() * 5;
      const latitude = Math.asin(random() * 2 - 1);
      const x = random() * width;
      const y = (0.5 - latitude / Math.PI) * height;
      const longitudeScale = 1 / Math.max(0.4, Math.cos(latitude));
      const spanY = size * (0.55 + random() * 0.32);
      const rotation = random() * Math.PI * 2;
      const points = Array.from({length:14}, (_, index) => {
        const angle = index * Math.PI / 7;
        const radius = 0.56 + random() * 0.55;
        return [Math.cos(angle) * size * radius, Math.sin(angle) * spanY * radius];
      });
      context.fillStyle = pigments[i % pigments.length];
      context.globalAlpha = 0.65 + random() * 0.33;
      for (const offset of [-width, 0, width]) {
        if (x + offset < -size * longitudeScale || x + offset > width + size * longitudeScale) continue;
        context.save();
        context.translate(x + offset, y);
        context.scale(longitudeScale, 1);
        context.rotate(rotation);
        context.beginPath();
        const first = points[0];
        const last = points[points.length - 1];
        context.moveTo((first[0] + last[0]) / 2, (first[1] + last[1]) / 2);
        points.forEach(([px,py], index) => {
          const [nx,ny] = points[(index + 1) % points.length];
          context.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
        });
        context.closePath();
        context.fill();
        context.restore();
      }
    }
    context.globalAlpha = 1;
  }

  function shellColorMap(item) {
    const mottled = item.pattern === 'Mottled';
    const context = shellCanvas(mottled ? 1024 : 512, mottled ? 512 : 256);
    const {width, height} = context.canvas;
    const random = randomStream(item.textureId || item.id);
    context.fillStyle = item.color;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 146; i++) {
      const x = random() * width;
      const y = random() * height;
      const radius = width * (.009 + random() * .033);
      const tint = i % 3 ? 'rgba(102,78,57,.037)' : 'rgba(255,249,236,.042)';
      for (const offset of [-width, 0, width]) {
        const centerX = x + offset;
        if (centerX < -radius * 1.35 || centerX > width + radius * 1.35) continue;
        context.save();
        context.translate(centerX, y);
        context.scale(1.35, .82);
        const veil = context.createRadialGradient(0, 0, 0, 0, 0, radius);
        veil.addColorStop(0, tint);
        veil.addColorStop(1, 'rgba(128,110,86,0)');
        context.fillStyle = veil;
        context.fillRect(-radius, -radius, 2 * radius, 2 * radius);
        context.restore();
      }
    }
    if (mottled) paintPigment(context, random);
    for (let i = 0; i < 2900; i++) {
      context.fillStyle = i % 4 ? 'rgba(84,64,49,.09)' : 'rgba(255,252,242,.14)';
      const radius = (.23 + random() ** 2 * 1.11) * width / 512;
      context.beginPath();
      context.arc(random() * width, random() * height, radius, 0, Math.PI * 2);
      context.fill();
    }
    const map = new T.CanvasTexture(context.canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = anisotropy;
    return map;
  }
  function makeModel(item){
    const material = new T.MeshPhysicalMaterial({
      map: shellColorMap(item), bumpMap: surfaceMap, roughnessMap: surfaceMap, bumpScale: .76,
      roughness: 1, metalness: 0, ior: 1.45, specularIntensity: .57,
    });
    const mesh=new T.Mesh(geometry,material);mesh.name=`egg_${item.id}`;
    const shadow = new T.Sprite(new T.SpriteMaterial({
      map: shadowTexture, transparent: true, depthWrite: false, toneMapped: false, opacity: .8,
    }));
    shadow.renderOrder = -1;
    scene.add(shadow);
    ring.add(mesh);
    mesh.rotation.y = 0.25;
    const model = {
      mesh, shadow, color:item.color, pattern:item.pattern, textureId:item.textureId || item.id,
      yaw:0.25, pitch:0
    };
    model.targetOpacity = focusOpacity(item.id);
    model.targetScale = focusScale(item.id);
    applyFocusAppearance(model, model.targetOpacity, model.targetScale);
    models.set(item.id, model);
    return model;
  }
  function draw(){
    if (disposed || contextLost) return;
    renderer.render(scene,camera);
  }
  function applyLayout(model, layout) {
    const {x, y} = layout;
    model.layout = layout;
    model.mesh.position.set(x, y - ringTilt.position.y, 0);
    applyVisualScale(model);
  }
  function applyVisualScale(model) {
    const {x, y, scale:baseScale} = model.layout;
    const scale = baseScale * model.focusScale;
    model.mesh.scale.setScalar(scale);
    model.shadow.position.set(x, y - (halfHeight + .7) * scale, -1);
    model.shadow.scale.set(80 * scale, 15 * scale, 1);
    if (comparison) alignComparisonShadow(model);
  }
  function alignComparisonShadow(model) {
    const {x, y} = model.layout;
    const scale = model.mesh.scale.x;
    let bottom = Infinity;
    let contactX = x;
    for (let index = 0; index < positions.count; index++) {
      const vertex = comparisonVertex.fromBufferAttribute(positions, index)
        .applyQuaternion(model.mesh.quaternion).multiplyScalar(scale);
      const perspective = cameraDistance / (cameraDistance - vertex.z);
      const projectedY = (y + vertex.y) * perspective;
      if (projectedY < bottom) {
        bottom = projectedY;
        contactX = (x + vertex.x) * perspective;
      }
    }
    const shadowDepth = 1 - model.shadow.position.z / cameraDistance;
    model.shadow.position.x = contactX * shadowDepth;
    model.shadow.position.y = (bottom - .7 * scale) * shadowDepth;
  }
  function focusOpacity(id) {
    return focusedId === null || focusedId === id ? 1 : focusStyle.mutedOpacity;
  }
  function focusScale(id) {
    if (focusedId === null) return 1;
    return focusedId === id ? focusStyle.selectedScale : focusStyle.mutedScale;
  }
  function applyFocusAppearance(model, opacity, scale) {
    const material = model.mesh.material;
    const transparent = opacity < 1;
    if (material.transparent !== transparent) {
      material.transparent = transparent;
      material.depthWrite = !transparent;
      material.needsUpdate = true;
    }
    material.opacity = opacity;
    model.shadow.material.opacity = shadowOpacity * opacity;
    model.focusScale = scale;
    if (model.layout) applyVisualScale(model);
  }
  function setFocus(id = null) {
    if (comparison || !focusStyle || focusedId === id) return;
    focusedId = id;
    models.forEach((model, modelId) => {
      model.fromOpacity = model.mesh.material.opacity;
      model.targetOpacity = focusOpacity(modelId);
      model.fromScale = model.focusScale;
      model.targetScale = focusScale(modelId);
    });
    if (reduced.matches || contextLost) {
      focusTween = null;
      models.forEach(model => applyFocusAppearance(model, model.targetOpacity, model.targetScale));
      draw();
      return;
    }
    focusTween = {elapsed:0, duration:focusStyle.duration};
    requestFrame();
  }
  function frameCamera(distance) {
    let frameHeight = height;
    camera.aspect = width / height;
    camera.zoom = 1;
    camera.position.y = 0;
    if (host.parentElement === openingStage && renderWidth > 0 && renderHeight > 0) {
      camera.aspect = renderWidth / renderHeight;
      frameHeight /= Math.min(1, camera.aspect);
      const extraWidth = T.MathUtils.clamp((camera.aspect - 1) / 0.5, 0, 1);
      const framing = T.MathUtils.smoothstep(motion?.tilt ?? 0, 0.72, 1);
      camera.zoom = T.MathUtils.lerp(1.012, 1.04 + 0.26 * extraWidth, framing);
      camera.position.y = -25 * framing;
    }
    camera.position.z = distance;
    camera.fov = 2 * Math.atan(frameHeight / (2 * distance)) * 180 / Math.PI;
    camera.updateProjectionMatrix();
  }
  function openingTurn(elapsed) {
    const progress = T.MathUtils.clamp(
      (elapsed - openingOrbitStart) / (openingOrbitEnd - openingOrbitStart), 0, 1
    );
    const ramp = 0.14;
    const rampArea = 2 * ramp * (1 - ramp);
    if (progress < ramp) return progress ** 2 / rampArea;
    if (progress > 1 - ramp) return 1 - (1 - progress) ** 2 / rampArea;
    return (progress - ramp / 2) / (1 - ramp);
  }
  function poseRing(elapsed) {
    const tip = T.MathUtils.smoothstep(elapsed, openingTipStart, openingOrbitStart);
    const settle = T.MathUtils.smoothstep(elapsed, openingOrbitEnd, openingDuration);
    const tilted = tip - settle;
    const distance = T.MathUtils.lerp(cameraDistance, 950, tilted);
    motion.tilt = tilted;
    if (elapsed === 0 || camera.position.z !== distance) frameCamera(distance);
    ringTilt.rotation.x = -1.07 * tilted;
    ring.rotation.z = -2 * Math.PI * openingTurn(elapsed);
    shadowOpacity = 0.8 * Math.max(0, 1 - tilted * 2.7);
    const openingScale = 1 + 0.06 * tilted;
    upright.copy(ringTilt.quaternion).multiply(ring.quaternion).invert();
    models.forEach(model => {
      model.mesh.quaternion.copy(upright).multiply(shellFacing);
      model.mesh.scale.setScalar(model.layout.scale * model.focusScale * openingScale);
      model.shadow.material.opacity = shadowOpacity * model.mesh.material.opacity;
    });
  }
  function resetRing() {
    ringTilt.rotation.set(0, 0, 0);
    ring.rotation.set(0, 0, 0);
    frameCamera(cameraDistance);
    shadowOpacity = 0.8;
    models.forEach(model => {
      model.mesh.rotation.set(model.pitch, model.yaw, 0, 'YXZ');
      applyVisualScale(model);
      model.shadow.material.opacity = shadowOpacity * model.mesh.material.opacity;
    });
  }
  function tick() {
    frame = 0;
    if (disposed || contextLost) return;
    timer.update();
    const delta = timer.getDelta();
    if (tween) {
      tween.elapsed += delta;
      const t = Math.min(tween.elapsed / tween.duration, 1);
      const eased = t * t * (3 - 2 * t);
      models.forEach(model => {
        if (!model.mesh.visible) return;
        const from = model.fromLayout;
        const to = model.targetLayout;
        applyLayout(model, {
          x:T.MathUtils.lerp(from.x, to.x, eased),
          y:T.MathUtils.lerp(from.y, to.y, eased),
          scale:T.MathUtils.lerp(from.scale, to.scale, eased)
        });
      });
      if (t === 1) tween = null;
    }
    if (focusTween) {
      focusTween.elapsed += delta;
      const progress = Math.min(focusTween.elapsed / focusTween.duration, 1);
      const eased = progress * progress * (3 - 2 * progress);
      models.forEach(model => {
        const fromOpacity = model.fromOpacity ?? model.targetOpacity;
        applyFocusAppearance(model, T.MathUtils.lerp(fromOpacity, model.targetOpacity, eased),
          T.MathUtils.lerp(model.fromScale ?? model.targetScale, model.targetScale, eased));
      });
      if (progress === 1) focusTween = null;
    }
    if (motion) {
      motion.elapsed += delta;
      poseRing(motion.elapsed);
      motion.report(Math.min(motion.elapsed / openingDuration, 1));
      if (motion.elapsed >= openingDuration) {
        const finish = motion.finish;
        motion = null;
        resetRing();
        finish(true);
      }
    }
    draw();
    if (motion || tween || focusTween) requestFrame();
    else running = false;
  }
  function requestFrame() {
    if (frame || document.hidden || contextLost || !(motion || tween || focusTween)) return;
    if (!running) {
      timer.reset();
      running = true;
    }
    frame = requestAnimationFrame(tick);
  }
  function update(items, w, h, centerY, animate = true) {
    const ringY = h / 2 - centerY;
    const animateLayout = animate && !reduced.matches && !contextLost && !comparison &&
      w === width && h === height && ringY === ringTilt.position.y;
    width = w;
    height = h;
    frameCamera(cameraDistance);
    ringTilt.position.y = ringY;
    const ids = new Set(items.map(item => item.id));
    models.forEach((model, id) => {
      if (!ids.has(id)) model.mesh.visible = model.shadow.visible = false;
    });
    items.forEach(item => {
      const existing = models.get(item.id);
      const wasVisible = existing?.mesh.visible;
      const model = existing || makeModel(item);
      const textureId = item.textureId || item.id;
      if (model.textureId !== textureId) resetPose(model);
      if (model.color !== item.color || model.pattern !== item.pattern || model.textureId !== textureId) {
        model.mesh.material.map.dispose();
        model.mesh.material.map = shellColorMap(item);
        model.color = item.color;
        model.pattern = item.pattern;
        model.textureId = textureId;
      }
      model.mesh.visible = model.shadow.visible = true;
      model.targetLayout = {x:item.x - width / 2, y:height / 2 - item.y, scale:item.scale};
      model.fromLayout = animateLayout && wasVisible ? model.layout : model.targetLayout;
      applyLayout(model, model.fromLayout);
    });
    resize();
    tween = animateLayout ? {elapsed:0,duration:0.88} : null;
    requestFrame();
  }
  function resize() {
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const density = Math.min(Math.max(window.devicePixelRatio || 1, 1.65), 2.4,
      Math.sqrt(2700000 / (rect.width * rect.height)));
    if (rect.width !== renderWidth || rect.height !== renderHeight || density !== renderDensity) {
      renderWidth = rect.width;
      renderHeight = rect.height;
      renderDensity = density;
      renderer.setDrawingBufferSize(renderWidth, renderHeight, renderDensity);
      frameCamera(camera.position.z);
    }
    draw();
  }
  function stop() {
    motion = tween = focusTween = null;
    resetRing();
    models.forEach(model => {
      applyLayout(model, model.targetLayout);
      applyFocusAppearance(model, model.targetOpacity, model.targetScale);
    });
    cancelAnimationFrame(frame);
    frame = 0;
    running = false;
    draw();
  }
  function intro(finish, report) {
    if (comparison || reduced.matches || contextLost) return false;
    motion = {elapsed:0,tilt:0,finish,report};
    poseRing(0);
    draw();
    requestFrame();
    return true;
  }
  function resetPose(model) {
    model.yaw = 0.25;
    model.pitch = 0;
    model.mesh.rotation.set(model.pitch, model.yaw, 0, 'YXZ');
  }
  function rotate(id, deltaX, deltaY) {
    const model = models.get(id);
    if (!comparison || !model || !Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return;
    model.yaw = (model.yaw + deltaX * 0.012) % (2 * Math.PI);
    model.pitch = T.MathUtils.clamp(model.pitch + deltaY * 0.012, -1.4, 1.4);
    model.mesh.rotation.set(model.pitch, model.yaw, 0, 'YXZ');
    alignComparisonShadow(model);
    draw();
  }
  function resetView(id) {
    if (!comparison) return;
    const targets = id === undefined ? models.values() : [models.get(id)];
    for (const model of targets) {
      if (!model) continue;
      resetPose(model);
      alignComparisonShadow(model);
    }
    draw();
  }
  const observer=new ResizeObserver(resize);observer.observe(host);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;running=false;timer.reset();}else requestFrame();});
  reduced.addEventListener('change',()=>{if(reduced.matches)stop();});
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    const finish = motion?.finish;
    stop();
    host.parentElement.classList.remove('has-3d');
    finish?.();
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    host.parentElement.classList.add('has-3d');
    resize();
    requestFrame();
  });
  host.parentElement.classList.add('has-3d');
  return {update,intro,stop,setFocus,rotate,resetView,resize,dispose(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();models.forEach(m=>{m.mesh.material.map.dispose();m.mesh.material.dispose();m.shadow.material.dispose();});geometry.dispose();surfaceMap.dispose();shadowTexture.dispose();timer.dispose();renderer.dispose();}};
};
