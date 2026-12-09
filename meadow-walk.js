(() => {
  'use strict';

  const exhibits = [
    {kind: 'coop', title: 'White & brown shells', ids: ['leghorn', 'plymouth']},
    {kind: 'pond', title: 'At the duck pond', ids: ['runner', 'cayuga']},
    {kind: 'quail', title: 'A mottled shell', ids: ['quail']},
    {kind: 'coop', title: 'Shades of brown', ids: ['rhode', 'marans']},
    {kind: 'goose', title: 'Largest in the atlas', ids: ['goose']},
    {kind: 'coop', title: 'Brown & blue shells', ids: ['orpington', 'araucana']},
    {kind: 'coop', title: 'Blue and other colors', ids: ['ameraucana', 'easter']},
    {kind: 'budgerigar', title: 'Smallest in the atlas', ids: ['budgerigar']},
    {kind: 'myna', title: 'A blue-green shell', ids: ['myna']},
  ];

  function makeSky(T, sunDirection) {
    return new T.Mesh(new T.SphereGeometry(125, 32, 16), new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: {value: new T.Color()},
        zenith: {value: new T.Color()},
        sunlight: {value: new T.Color()},
        cloudTint: {value: new T.Color()},
        sunDirection: {value: sunDirection},
      },
      vertexShader: `
        varying vec3 ray;
        void main() {
          ray = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform vec3 horizon, zenith, sunlight, cloudTint, sunDirection;
        varying vec3 ray;
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          vec4 h = fract(sin(vec4(dot(i, vec2(127.1,311.7)),
            dot(i + vec2(1.,0.), vec2(127.1,311.7)), dot(i + vec2(0.,1.), vec2(127.1,311.7)),
            dot(i + 1., vec2(127.1,311.7)))) * 43758.5453);
          return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
        }
        void main() {
          vec3 d = normalize(ray);
          vec3 color = mix(horizon, zenith, smoothstep(-.04, .42, d.y));
          vec2 cloud = d.xz / max(.17, d.y + .15) * vec2(1.42, 1.86) + vec2(2.6, 8.4);
          float sheet = noise(cloud);
          float detail = sheet + .38 * noise(cloud * 2.53 + 1.)
            + .16 * noise(cloud * 5.2) + .061 * noise(cloud * 10.7 + 3.1);
          float cover = smoothstep(.74,1.12, detail) * smoothstep(.012,.17,d.y);
          float rim = noise(cloud + sunDirection.xz * .27) - sheet;
          vec3 cloudShade = mix(cloudTint * vec3(.76,.81,.85), cloudTint, smoothstep(-.16,.14,rim));
          color = mix(color, cloudShade, cover * .83);
          float sun = max(0., dot(d, sunDirection));
          color += sunlight * (pow(sun, 8.) * .13 + smoothstep(.9988,.9999,sun) * .29);
          gl_FragColor = vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
  }

  function addBirds(T, scene, stops) {
    return stops.map(stop => {
      const birds = [];
      for (const [index, entry] of stop.entries.entries()) {
        const perching = stop.kind === 'budgerigar' || stop.kind === 'myna';
        const bird = window.createMeadowBird(T, entry);
        const offset = stop.entries.length > 1 ? (index ? .98 : -.88) : 0;
        const across = perching ? 4.08 : 4.16 + index * .21;
        bird.position.set(
          stop.side * across,
          perching ? 1.079 : 0,
          stop.z + (perching ? -.63 : stop.entries.length === 1 ? -.55 : offset),
        );
        const pose = entry.id === 'cayuga' ? 2.17 : stop.kind === 'goose' ? .2 : perching ? .15 : index ? .82 : .23;
        bird.rotation.y = -stop.side * pose;
        bird.traverse(object => {
          if (object.isMesh) {
            object.castShadow = !object.userData.fineFeathers;
            object.receiveShadow = true;
          }
        });
        scene.add(bird);
        birds.push(bird);
      }
      return birds;
    });
  }

  function applyMeadowAtmosphere(scene) {
    const materials = new Set();
    scene.traverse(object => {
      if (object.isMesh && object.material.fog) materials.add(object.material);
    });
    for (const material of materials) {
      const compile = material.onBeforeCompile;
      const cacheKey = material.customProgramCacheKey();
      material.customProgramCacheKey = () => `${cacheKey}|meadow-atmosphere`;
      material.onBeforeCompile = (shader, renderer) => {
        compile.call(material,shader,renderer);
        shader.uniforms.meadowHorizon = {value: scene.fog.color};
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 meadowHorizon;')
          .replace('#include <fog_fragment>', '')
          .replace('#include <tonemapping_fragment>', `
            #ifdef USE_FOG
              float meadowHaze = smoothstep(fogNear, fogFar, vFogDepth);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, meadowHorizon, meadowHaze);
            #endif
            #include <tonemapping_fragment>
          `);
      };
    }
  }

  window.createMeadowWalk = function createMeadowWalk(root, {eggs, massFor, onOpen}) {
    if (!window.THREE || !window.createMeadowLandscape || !window.createMeadowHabitats ||
        !window.createMeadowBird || !root) return;
    const T = window.THREE;
    const byId = new Map(eggs.map(egg => [egg.id, egg]));
    const stops = exhibits.map((exhibit, index) => ({
      ...exhibit,
      entries: exhibit.ids.map(id => byId.get(id)),
      side: index % 2 === 0 ? -1 : 1,
      x: index % 2 === 0 ? -4.2 : 4.2,
      z: -7 - index * 8,
    }));
    const stage = root.querySelector('.meadow-stage');
    const host = root.querySelector('.meadow-canvas');
    const landing = root.querySelector('.meadow-landing');
    const exhibitsHost = root.querySelector('.meadow-exhibits');
    const exit = root.querySelector('.meadow-exit');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rootPage = document.documentElement;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({alpha: false, antialias: true, powerPreference: 'high-performance'});
    } catch {
      return;
    }
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.00;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.append(renderer.domElement);

    const scene = new T.Scene();
    scene.fog = new T.Fog('#cfdfdd', 60, 176);
    const camera = new T.PerspectiveCamera(45, 1, 0.07, 260);
    const sunDirection = new T.Vector3(-.82,.56,.65).normalize();
    const sky = makeSky(T, sunDirection);
    sky.renderOrder = -100;
    sky.frustumCulled = false;
    scene.add(sky);
    const fill = new T.HemisphereLight(0xe4f3ff, 0xc9bd93, 1.45);
    const reflected = new T.DirectionalLight(0xe0e7d0, 0.39);
    reflected.position.set(9, 3.4, 4);
    const sun = new T.DirectionalLight(0xffe7bf, 2.7);
    sun.castShadow = true;
    const shadowSize = matchMedia('(max-width: 650px)').matches ? 1024 : 1792;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -12;
    sun.shadow.camera.right = sun.shadow.camera.top = 12;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 42;
    sun.shadow.normalBias = .012;
    sun.shadow.bias = -.00017;
    sun.shadow.radius = 2.7;
    scene.add(fill, reflected, sun, sun.target);
    const surfaces = window.loadMeadowSurfaces?.(T, requestFrame);
    const water = window.createMeadowWater(T, renderer);
    water.uniforms.sunDirection.value.copy(sunDirection);
    scene.add(window.createMeadowLandscape(T, stops, surfaces), window.createMeadowHabitats(T, stops, surfaces, water));
    const flock = addBirds(T, scene, stops);
    applyMeadowAtmosphere(scene);
    const birdClocks = flock.map(() => 0);
    const eggsInScene = [];
    scene.traverse(mesh => {
      if (mesh.userData.eggId) eggsInScene.push(mesh);
    });

    const panels = stops.map(stop => {
      const panel = document.createElement('article');
      panel.className = 'meadow-exhibit';
      panel.hidden = true;
      const heading = document.createElement('h2');
      heading.textContent = stop.title;
      panel.append(heading);
      const list = document.createElement('ul');
      for (const egg of stop.entries) {
        const row = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `View egg profile for ${egg.name}`);
        const swatch = document.createElement('i');
        swatch.style.setProperty('--shell-color', egg.hex);
        swatch.classList.toggle('has-mottling', egg.pattern === 'Mottled');
        const labels = document.createElement('span');
        const name = document.createElement('strong');
        name.textContent = egg.name;
        const color = document.createElement('small');
        color.textContent = egg.pattern === 'Mottled'
          ? 'Brown · mottled' : egg.colors.join(' / ');
        labels.append(name, color);
        button.append(swatch, labels);
        button.addEventListener('click', event => onOpen(egg.id, event.detail === 0));
        row.append(button);
        list.append(row);
      }
      panel.append(list);
      const reference = massFor(stop.entries[0].bird);
      const mass = document.createElement('p');
      mass.textContent = reference.kind === 'study_mean'
        ? `${reference.mean.toFixed(2)} g per egg · study mean`
        : `${reference.min}–${reference.max} g per egg · ${reference.bird.toLowerCase()} group`;
      panel.append(mass);
      exhibitsHost.append(panel);
      return panel;
    });

    const finalLead = 0.68;
    const end = stops.length + finalLead;
    const forward = new T.Vector3();
    const focus = new T.Vector3();
    const up = new T.Vector3(0, 1, 0);
    const lookMatrix = new T.Matrix4();
    const stopOrientation = new T.Quaternion();
    const pointer = new T.Vector2();
    const raycaster = new T.Raycaster();
    let current = 0;
    let active = -1;
    let inView = false;
    let contextLost = false;
    let pendingFrame = 0;
    let animationTimer = 0;
    let lastFrameTime = 0;
    let lastMotionTime = 0;
    let lastMotionShadow = -Infinity;
    let lastReflection = -Infinity;
    let framesSinceReflection = 0;
    let syncPosition = true;
    let syncReflection = true;
    let shadowCenter = Infinity;
    let focusAfterStart = false;
    const sound = window.createMeadowAudio?.(root.querySelector('.meadow-sound'));

    function applyLight() {
      const dark = rootPage.dataset.theme === 'dark';
      const {horizon, zenith, sunlight, cloudTint} = sky.material.uniforms;
      horizon.value.set(dark ? '#ccdcdd' : '#cfdfdd');
      zenith.value.set(dark ? '#8caec0' : '#89aec3');
      sunlight.value.set(dark ? '#fff1dc' : '#fff0d6');
      cloudTint.value.set(dark ? '#f4f4ee' : '#fcf8ed');
      scene.fog.color.copy(horizon.value);
      fill.color.set(dark ? '#e3edf4' : '#e9f1f6');
      fill.groundColor.set(dark ? '#b8ae91' : '#c3b89a');
      fill.intensity = dark ? 1.29 : 1.37;
      reflected.intensity = dark ? .47 : .51;
      sun.color.set(dark ? '#fff1d6' : '#fff0d3');
      sun.intensity = dark ? 2.81 : 2.99;
      renderer.toneMappingExposure = dark ? .98 : 1.02;
      water.uniforms.skyLow.value.copy(horizon.value);
      water.uniforms.skyHigh.value.copy(zenith.value);
      water.uniforms.sunlight.value.copy(sunlight.value);
      renderer.shadowMap.needsUpdate = true;
    }

    function measure() {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.fov = T.MathUtils.lerp(67, 45, T.MathUtils.smoothstep(camera.aspect, 0.5, 1.38));
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65, Math.sqrt(2800000 / (w * h))));
      renderer.setSize(w, h, false);
      water.resize(w,h);
      syncReflection = true;
      requestFrame();
    }

    function placeCamera(progress) {
      const index = Math.min(Math.floor(progress), stops.length - 1);
      const t = progress - index;
      const stop = stops[index];
      const {smoothstep} = T.MathUtils;
      const turn = smoothstep(t, 0.13, 0.43) - smoothstep(t, 0.70, 0.99);
      const approach = smoothstep(t, 0, 0.45);
      const depart = smoothstep(t, 0.65, 1);
      const portrait = 1 - smoothstep(camera.aspect, 0.55, 1.05);
      const entranceLead = index === 0 ? 3.1 * (1 - approach) : 0;
      const z = stop.z + 5.6 + entranceLead - 3.62 * approach - 4.38 * depart + 0.56 * portrait * turn
        - 4.8 * smoothstep(progress, stops.length, end);
      camera.position.set(stop.side * (0.58 - 0.37 * portrait) * turn, 1.73 - 0.07 * turn, z);
      forward.set(0, 1.34, z - 11);
      camera.lookAt(forward);
      const perching = stop.kind === 'budgerigar' || stop.kind === 'myna';
      focus.set(stop.x * 0.99, perching ? 1.30 - 0.16 * portrait : 0.94 - 0.38 * portrait, stop.z - 0.04);
      lookMatrix.lookAt(camera.position, focus, up);
      stopOrientation.setFromRotationMatrix(lookMatrix);
      camera.quaternion.slerp(stopOrientation, turn);

      sky.position.copy(camera.position);
      if (Math.abs(z - shadowCenter) > 0.56) {
        sun.target.position.set(0, 0, z - 7.1);
        sun.position.copy(sun.target.position).addScaledVector(sunDirection, 18);
        shadowCenter = z;
        renderer.shadowMap.needsUpdate = true;
      }
      const nextActive = turn > 0.67 && t < 1 ? index : -1;
      if (active !== nextActive) {
        if (panels[active]) panels[active].hidden = true;
        active = nextActive;
        if (panels[active]) panels[active].hidden = false;
        root.dataset.side = nextActive >= 0 && stop.side === 1 ? 'right' : 'left';
        root.dataset.stop = nextActive >= 0 ? String(nextActive + 1) : '';
        sound?.setStop(nextActive < 0 ? null : {id: nextActive, group: stop.entries[0].bird, side: stop.side});
      }
      landing.hidden = progress > 0.11;
      if (active >= 0 && focusAfterStart) {
        focusAfterStart = false;
        panels[active].querySelector('button').focus({preventScroll: true});
      }
      exit.hidden = progress < stops.length + 0.17;
    }

    function step(now) {
      pendingFrame = 0;
      if (!inView || document.hidden || contextLost || rootPage.classList.contains('opening-pending')) return;
      const length = root.offsetHeight - stage.offsetHeight;
      const target = length > 0
        ? T.MathUtils.clamp(-root.getBoundingClientRect().top / length, 0, 1) * end : 0;
      const dt = lastFrameTime ? Math.min(now - lastFrameTime, 50) : 16;
      const blend = reduced.matches || syncPosition ? 1 : 1 - Math.exp(-dt / 85);
      syncPosition = false;
      current = T.MathUtils.lerp(current, target, blend);
      if (Math.abs(current - target) < 0.002) current = target;
      const previousProgress = active;
      placeCamera(current);
      const pondInView = active >= 0 && ['pond', 'goose'].includes(stops[active].kind);
      const animationAllowed = !reduced.matches;
      let birdsInMotion = false;
      if (animationAllowed) {
        const elapsed = Math.min(500, lastMotionTime ? now - lastMotionTime : 0) * .001;
        const interval = Math.floor(current);
        const first = active >= 0 ? active : interval;
        const last = active < 0 && current < .19 ? 1 : first;
        if (active >= 0 && active !== previousProgress) birdClocks[active] = 0;
        for (let index = first; index <= last; index++) {
          if (!flock[index]) continue;
          birdClocks[index] += elapsed;
          for (const bird of flock[index]) {
            if (!bird.userData.pose) continue;
            bird.userData.pose(birdClocks[index]);
            birdsInMotion = true;
          }
        }
        lastMotionTime = now;
        if (birdsInMotion && now - lastMotionShadow > 118) {
          renderer.shadowMap.needsUpdate = true;
          lastMotionShadow = now;
        }
      }
      water.uniforms.clock.value = animationAllowed ? now * .001 : 0;
      framesSinceReflection += 1;
      if (pondInView && (lastFrameTime || previousProgress !== active || !water.uniforms.reflectionReady.value
        || syncReflection || (birdsInMotion && framesSinceReflection >= 3 && now - lastReflection > 175))) {
        water.render(scene, camera, sky, true);
        lastReflection = now;
        framesSinceReflection = 0;
        syncReflection = false;
      } else if (!pondInView) water.uniforms.reflectionReady.value = 0;
      renderer.render(scene, camera);
      if (current !== target) {
        lastFrameTime = now;
        requestFrame();
      } else {
        lastFrameTime = 0;
        if (animationAllowed && (birdsInMotion || pondInView)) animationTimer = setTimeout(requestFrame, 30);
      }
    }

    function requestFrame() {
      clearTimeout(animationTimer);
      if (!pendingFrame && inView && !document.hidden && !contextLost && !rootPage.classList.contains('opening-pending')) {
        pendingFrame = requestAnimationFrame(step);
      }
    }

    function jump(to) {
      const start = root.getBoundingClientRect().top + window.scrollY;
      const top = start + (root.offsetHeight - stage.offsetHeight) * to / end;
      window.scrollTo({top, behavior: reduced.matches ? 'instant' : 'smooth'});
    }

    root.querySelector('[data-walk="start"]').addEventListener('click', event => {
      focusAfterStart = event.detail === 0;
      jump(0.53);
    });
    renderer.domElement.addEventListener('click', event => {
      if (active < 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(2 * (event.clientX - rect.left) / rect.width - 1,
        1 - 2 * (event.clientY - rect.top) / rect.height);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(eggsInScene, false)[0];
      if (hit && stops[active].ids.includes(hit.object.userData.eggId)) {
        onOpen(hit.object.userData.eggId, false);
      }
    });
    renderer.domElement.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(pendingFrame);
      clearTimeout(animationTimer);
      lastMotionTime = 0;
      lastReflection = -Infinity;
      pendingFrame = 0;
      root.hidden = true;
      sound?.setVisible(false);
      if (inView) document.getElementById('atlas').scrollIntoView({behavior: 'instant'});
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      root.hidden = false;
      shadowCenter = Infinity;
      measure();
    });
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sound?.setVisible(inView && !rootPage.classList.contains('opening-pending'));
      if (inView) requestFrame();
      else {
        clearTimeout(animationTimer);
        lastMotionTime = 0;
        lastFrameTime = 0;
        syncPosition = true;
      }
    }).observe(stage);
    new ResizeObserver(measure).observe(stage);
    reduced.addEventListener('change', () => {
      if (reduced.matches) {
        for (const birds of flock) for (const bird of birds) bird.userData.resetPose?.();
        birdClocks.fill(0);
        lastMotionTime = 0;
        renderer.shadowMap.needsUpdate = true;
        syncReflection = true;
      }
      requestFrame();
    });
    document.addEventListener('visibilitychange', () => {
      lastMotionTime = 0;
      requestFrame();
    });
    new MutationObserver(() => {
      syncReflection = true;
      applyLight();
      sound?.setVisible(inView && !contextLost && !rootPage.classList.contains('opening-pending'));
      requestFrame();
    }).observe(rootPage, {attributes: true, attributeFilter: ['class', 'data-theme']});
    window.addEventListener('scroll', requestFrame, {passive: true});
    root.style.setProperty('--meadow-count', stops.length);
    root.hidden = false;
    applyLight();
    measure();
  };
})();
