(() => {
  const meshes = new Map();
  let T;
  let materials;
  let linearColors;
  const boneNames = ['Foot contact', 'Chest', 'Neck', 'Head', 'Left wing', 'Right wing', 'Tail'];
  const boneParents = [-1, 0, 1, 2, 1, 1, 1];

  async function unpack(encoded) {
    const input = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    const stream = new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate'));
    const data = await new Response(stream).arrayBuffer();
    const header = new DataView(data);
    const vertexCount = header.getUint32(0, true);
    const indexCount = header.getUint32(4, true);
    const elements = vertexCount * 3;
    const normalsAt = 8 + elements * 2;
    const colorsAt = normalsAt + elements;
    const skinAt = colorsAt + elements;
    const indicesAt = skinAt + elements;
    if (!vertexCount || vertexCount > 65535 || indicesAt + indexCount * 2 !== data.byteLength) {
      throw new Error('The meadow bird mesh is incomplete.');
    }
    return {header, data, vertexCount, indexCount, elements, normalsAt, colorsAt, skinAt, indicesAt};
  }

  function loadModels() {
    const embedded = document.getElementById('meadow-bird-embedded');
    if (embedded) return Promise.resolve(JSON.parse(embedded.textContent));
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('meadow-bird-data.js?v=soft-down', document.baseURI);
      script.onload = () => resolve(window.MEADOW_BIRD_DATA);
      script.onerror = reject;
      document.head.append(script);
    });
  }

  function featherMaterial(iridescent = false) {
    const surface = new T.MeshStandardMaterial({
      side: T.DoubleSide, vertexColors: true, roughness: iridescent ? .54 : .85,
    });
    surface.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 birdLocal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nbirdLocal = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 birdLocal;')
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          vec2 feathers = vec2(birdLocal.z + .36 * birdLocal.x, birdLocal.y - .19 * birdLocal.x) * vec2(177., 308.);
          float visibility = 1. - smoothstep(.38, 1.55, max(fwidth(feathers.x), fwidth(feathers.y)));
          float grooves = sin(feathers.x + .91 * sin(feathers.y * .41)) * sin(feathers.y + cos(feathers.x * .41));
          float plumage = sin(112. * (birdLocal.y - .21 * birdLocal.z)
            + 1.67 * cos(16. * atan(birdLocal.x, birdLocal.z + .067)));
          diffuseColor.rgb *= 1. + visibility * (.071 * grooves + .023 * plumage);
        `);
    };
    return surface;
  }

  function toGeometry(packed) {
    const {header, data, vertexCount, indexCount, elements, normalsAt, colorsAt, skinAt, indicesAt} = packed;
    const position = Float32Array.from({length: elements}, (_, i) => header.getInt16(8 + i * 2, true) / 10000);
    const normals = Float32Array.from(new Int8Array(data, normalsAt, elements), value => value / 127);
    const colors = Float32Array.from(new Uint8Array(data, colorsAt, elements), value => linearColors[value]);
    const indices = Uint16Array.from({length: indexCount}, (_, i) => header.getUint16(indicesAt + i * 2, true));
    const influence = new Uint8Array(data, skinAt, elements);
    const joints = new Uint8Array(vertexCount * 4);
    const weights = new Float32Array(vertexCount * 4);
    for (let vertex = 0; vertex < vertexCount; vertex++) {
      const input = vertex * 3;
      const output = vertex * 4;
      joints[output] = influence[input];
      joints[output + 1] = influence[input + 1];
      weights[output] = influence[input + 2] / 255;
      weights[output + 1] = 1 - weights[output];
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new T.BufferAttribute(normals, 3));
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setAttribute('skinIndex', new T.BufferAttribute(joints, 4));
    geometry.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    return geometry;
  }

  window.prepareMeadowBirdModels = async function prepareMeadowBirdModels() {
    if (!window.DecompressionStream || !window.THREE) return;
    T = window.THREE;
    const swatch = new T.Color();
    linearColors = Float32Array.from({length: 256}, (_, value) =>
      swatch.setRGB(value / 255, value / 255, value / 255, T.SRGBColorSpace).r);
    const source = await loadModels();
    await Promise.all(Object.entries(source).map(async ([id, model]) => {
      meshes.set(id, {pivots:model.pivots, parts:await Promise.all(model.parts.map(unpack))});
    }));
  };

  function birdPose(entry, bones) {
    const [, chest, neck, head, wingLeft, wingRight, tail] = bones;
    const idOffset = [...entry.id].reduce((n, letter, index) => n + (index + 1) * letter.charCodeAt(0), 0);
    const period = 5.8 + (idOffset % 11) * .21;
    const phaseOffset = {
      leghorn: .23, plymouth: 1.89, cayuga: .42, runner: 2.01, goose: .59,
    }[entry.id] ?? (idOffset % 13) * .207;
    const chicken = entry.bird === 'Chicken';
    const quail = entry.bird === 'Quail';
    const goose = entry.bird === 'Goose';
    const duck = entry.bird === 'Duck';
    const perched = entry.bird === 'Parrot' || entry.bird === 'Myna';
    const rise = T.MathUtils.smoothstep;
    const bump = (time, at, width) => 1 - rise(Math.abs(time - at), width * .12, width);

    return function pose(seconds) {
      const t = (seconds + phaseOffset) % period;
      const breathe = Math.sin((seconds + phaseOffset) * 3.5);
      const glance = Math.sin(t * 2.38) * (.36 + .64 * bump(t, 3.57, 1.77));
      const forage = bump(t, 1.06, .34) + bump(t, 1.67, .30) * .88;
      const dip = bump(t, 1.35, .82);
      const settle = bump(t, 4.28, .65);
      const flutter = settle * (.55 + .45 * Math.sin(t * 43));
      const bend = chicken ? forage * .96 : quail ? forage * .69 : goose ? dip * .31 : duck ? dip * .46 : .02;
      const lean = chicken || quail ? forage * .20 : duck || goose ? dip * .075 : .012 * glance;
      chest.position.y = chest.userData.restY + .0034 * breathe - bend * (quail ? .038 : .059);
      chest.rotation.set(lean + .008 * breathe, .019 * glance, .012 * glance);
      neck.position.y = neck.userData.restY - bend * (goose ? .039 : .085);
      neck.rotation.set(bend + .047 * glance, (goose ? .29 : .16) * glance, -.044 * glance);
      head.rotation.set(-bend * .33 + .047 * breathe,
        (perched ? .71 : goose ? .49 : .39) * glance * (1 - Math.min(.92, bend)), .12 * glance);
      const wingMove = flutter * (perched ? .109 : .071);
      wingLeft.rotation.set(-.029 * settle, wingMove * 1.13, -wingMove * .64);
      wingRight.rotation.set(-.025 * settle, -wingMove * .91, wingMove * .53);
      tail.rotation.set(-lean * .44 + .031 * breathe + settle * .12, (perched ? .22 : .075) * glance, .022 * flutter);
    };
  }

  function rigBird(bird, pivots) {
    const bones = pivots.map((position, index) => {
      const bone = new T.Bone();
      bone.name = boneNames[index];
      const parent = pivots[boneParents[index]] ?? [0,0,0];
      bone.position.set(position[0] - parent[0], position[1] - parent[1], position[2] - parent[2]);
      bone.userData.restY = bone.position.y;
      bone.rotation.order = 'YXZ';
      return bone;
    });
    boneParents.forEach((parent, index) => (bones[parent] ?? bird).add(bones[index]));
    bird.updateMatrixWorld(true);
    return new T.Skeleton(bones);
  }

  const fallback = window.createMeadowBird;
  window.createMeadowBird = function createMeadowBird(three, entry) {
    const data = meshes.get(entry.id);
    if (!data) return fallback(three, entry);
    materials ??= {
      plumage: featherMaterial(), satin: featherMaterial(true),
      eyes: new T.MeshStandardMaterial({vertexColors: true, roughness: .27}),
      down: new T.MeshPhysicalMaterial({name:'Soft down feathers', vertexColors:true, side:T.DoubleSide,
        roughness: .91, sheen: .46, sheenColor: '#d6c7b1', sheenRoughness: .65}),
    };
    const bird = new T.Group();
    bird.name = `meadow-bird-${entry.id}`;
    bird.userData.blenderModel = true;
    const skeleton = rigBird(bird, data.pivots);
    const body = new T.SkinnedMesh(toGeometry(data.parts[0]), entry.id === 'cayuga' ? materials.satin : materials.plumage);
    body.name = 'Blender plumage and body';
    const eyes = new T.SkinnedMesh(toGeometry(data.parts[1]), materials.eyes);
    eyes.name = 'Blender eyes';
    const down = new T.SkinnedMesh(toGeometry(data.parts[2]), materials.down);
    down.name = 'Soft down feathers';
    down.userData.fineFeathers = true;
    bird.add(body, eyes, down);
    for (const mesh of [body, eyes, down]) {
      mesh.bind(skeleton);
      mesh.boundingSphere = mesh.geometry.boundingSphere.clone();
      mesh.boundingSphere.radius += .48;
    }
    bird.userData.pose = birdPose(entry, skeleton.bones);
    bird.userData.resetPose = () => skeleton.pose();
    return bird;
  };
})();
