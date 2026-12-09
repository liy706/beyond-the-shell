(() => {
  'use strict';

  window.createMeadowLandscape = function createMeadowLandscape(T, stops, surfaces = {}) {
    const landscape = new T.Group();
    landscape.name = 'Meadow, earth trail and woodland horizon';
    const endZ = Math.min(...stops.map(stop => stop.z));
    const smooth = T.MathUtils.smoothstep;
    const color = value => new T.Color(value);
    const temp = new T.Object3D();
    let seed = 35324;

    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const between = (low, high) => T.MathUtils.lerp(low, high, random());
    const pick = values => values[Math.floor(random() * values.length)];

    function noise(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      const mixX = smooth(x - ix, 0, 1);
      const mixY = smooth(y - iy, 0, 1);
      const lattice = (i, j) => {
        const point = Math.sin(i * 139.27 + j * 287.19) * 43758.5453;
        return point - Math.floor(point);
      };
      const left = T.MathUtils.lerp(lattice(ix, iy), lattice(ix, iy + 1), mixY);
      const right = T.MathUtils.lerp(lattice(ix + 1, iy), lattice(ix + 1, iy + 1), mixY);
      return T.MathUtils.lerp(left, right, mixX);
    }

    function trail(z) {
      const x = .23 * Math.sin(z * .16) + .095 * Math.sin(z * .51);
      const edge = 1.56 + .13 * Math.sin(z * .27) + .07 * Math.cos(z * 1.23)
        + .15 * (noise(z * .61, .7) - .5);
      return {x, edge};
    }

    function groundY(x, z) {
      const outside = smooth(Math.abs(x), 9, 45);
      const hills = 2.8 + 1.7 * Math.cos(x * .094 + z * .037)
        + 1.55 * Math.sin(z * .074 - x * .043) + 1.8 * noise(x * .065, z * .063);
      const distance = smooth(-z, -endZ + 9, -endZ + 66);
      const ridge = 6.6 + 3.1 * Math.sin(x * .057) + 2.4 * Math.sin(x * .089 - z * .075);
      return outside * hills + distance * ridge;
    }

    function texture(width, height, paint) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) return null;
      paint(context, width, height);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      return map;
    }

    function tiled(map, x = 1, y = x) {
      if (!map) return null;
      const result = map.clone();
      result.wrapS = result.wrapT = T.RepeatWrapping;
      result.repeat.set(x, y);
      result.anisotropy = 4;
      result.needsUpdate = true;
      return result;
    }

    function pigment(context, width, height, drawPixel) {
      const image = context.createImageData(width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const [red, green, blue, alpha] = drawPixel(x, y);
          const index = (y * width + x) * 4;
          image.data[index] = red;
          image.data[index + 1] = green;
          image.data[index + 2] = blue;
          image.data[index + 3] = alpha;
        }
      }
      context.putImageData(image, 0, 0);
    }

    const pastureMap = texture(256, 256, (context, width, height) => {
      pigment(context, width, height, (x, y) => {
        const loam = smooth(noise(x * .033 + 6, y * .045), .38, .76);
        const gain = between(-9, 8) + 15 * (noise(x * .067, y * .047) - .5)
          + 12 * (noise(x * .14, y * .23) - .5);
        return [237 + gain + loam * 11, 239 + gain - loam * 8,
          225 + gain * .74 - loam * 6, 255];
      });
      for (let i = 0; i < 4200; i++) {
        const x = random() * width;
        const y = random() * height;
        const curl = between(-1.8, 1.8);
        context.strokeStyle = pick(['#495b3727', '#a98c3e38', '#e3e3b349', '#748c6138']);
        context.lineWidth = between(.36, 1.15);
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(x + curl * .3, y - 1.4, x + curl, y - between(2, 5.5));
        context.stroke();
      }
    });
    if (pastureMap) {
      pastureMap.wrapS = pastureMap.wrapT = T.RepeatWrapping;
      pastureMap.repeat.set(65, 63);
    }

    const terrain = new T.PlaneGeometry(250, 240, 128, 112).rotateX(-Math.PI / 2);
    terrain.translate(0, 0, -76);
    const terrainPosition = terrain.getAttribute('position');
    const terrainColors = [];
    const grassDiffuse = tiled(surfaces.turf?.map, 57, 55);
    const grassNormal = tiled(surfaces.turf?.normalMap, 57, 55);
    const grassRoughness = tiled(surfaces.turf?.roughnessMap, 57, 55);
    const fresh = color(grassDiffuse ? '#b8c68d' : '#9eaf76');
    const dry = color(grassDiffuse ? '#cbbf92' : '#b9b184');
    const shade = color(grassDiffuse ? '#859b74' : '#77926c');
    const tender = color(grassDiffuse ? '#c3ce9b' : '#b0bf8e');
    const vertex = new T.Color();
    for (let i = 0; i < terrainPosition.count; i++) {
      const x = terrainPosition.getX(i);
      const z = terrainPosition.getZ(i);
      terrainPosition.setY(i, groundY(x, z));
      const drift = noise(x * .18, z * .123);
      const wet = noise(x * .055 + 5, z * .07 - 4);
      const under = noise(x * .24 + 9, z * .36);
      vertex.copy(fresh)
        .lerp(dry, smooth(drift, .40, .81) * .76)
        .lerp(shade, smooth(wet, .36, .81) * .69)
        .lerp(tender, .20 * under);
      terrainColors.push(vertex.r, vertex.g, vertex.b);
    }
    terrain.computeVertexNormals();
    terrain.setAttribute('color', new T.Float32BufferAttribute(terrainColors, 3));
    const pasture = new T.MeshStandardMaterial({
      name: 'Meadow turf', map: grassDiffuse || pastureMap, normalMap: grassNormal, roughnessMap: grassRoughness,
      bumpMap: grassNormal ? null : pastureMap, bumpScale: 0.021,
      normalScale: new T.Vector2(.76, .76), vertexColors: true, roughness: .98,
    });
    if (grassDiffuse) {
      pasture.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
          vec3 grassDetail = texture2D(map, vMapUv).rgb;
          vec3 grassPatches = texture2D(map, vMapUv * .36 + vec2(.19, .37)).rgb;
          diffuseColor.rgb *= mix(vec3(1.), mix(grassDetail, grassPatches, .24), .77);
        `);
      };
    }
    const grassland = new T.Mesh(terrain, pasture);
    grassland.receiveShadow = true;
    landscape.add(grassland);

    const pathMap = texture(192, 256, (context, width, height) => {
      pigment(context, width, height, (x, y) => {
        const across = x / (width - 1) * 2 - 1;
        const grain = noise(x * .075 + 4, y * .083);
        const ragged = Math.sin(y * Math.PI / 32) * .039 + (grain - .5) * .18;
        const mask = 1 - smooth(Math.abs(across) + ragged, .64, .98);
        const wear = 8 * Math.cos(across * Math.PI * 2.6) - Math.abs(across) * 16;
        const gain = between(-9, 8) + wear + 13 * (grain - .5);
        const clay = smooth(noise(x * .036 + 4, y * .024 + 7), .28, .72);
        return [209 + gain + clay * 12, 183 + gain - clay * 7, 143 + gain * .84 - clay * 12, 255 * mask];
      });
      context.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 2700; i += 1) {
        context.fillStyle = pick(['#ebe0bc7a', '#aa875877', '#dcd0a69c', '#88775770']);
        const x = random() * width;
        const y = random() * height;
        context.beginPath();
        context.ellipse(x, y, between(.24, 1.6), between(.21, 1.4), between(0, Math.PI), 0, Math.PI * 2);
        context.fill();
      }
    });
    if (pathMap) pathMap.wrapT = T.RepeatWrapping;
    const pathPositions = [];
    const pathUvs = [];
    const pathTriangles = [];
    const firstZ = 13;
    const lastZ = endZ - 9;
    const rows = Math.ceil((firstZ - lastZ) * 5);
    for (let i = 0; i <= rows; i++) {
      const z = T.MathUtils.lerp(firstZ, lastZ, i / rows);
      const {x, edge} = trail(z);
      pathPositions.push(x - edge, .014, z, x + edge, .014, z);
      pathUvs.push(0, (firstZ - z) / 4.8, 1, (firstZ - z) / 4.8);
      if (i < rows) {
        const vertex = i * 2;
        pathTriangles.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
      }
    }
    const pathGeometry = new T.BufferGeometry();
    pathGeometry.setAttribute('position', new T.Float32BufferAttribute(pathPositions, 3));
    pathGeometry.setAttribute('uv', new T.Float32BufferAttribute(pathUvs, 2));
    pathGeometry.setIndex(pathTriangles);
    pathGeometry.computeVertexNormals();
    const track = new T.MeshStandardMaterial({
      map: pathMap, color: pathMap ? '#ffffff' : '#d6bd96', roughness: 1,
      normalMap: tiled(surfaces.path?.normalMap, 1.7, 2.4),
      roughnessMap: tiled(surfaces.path?.roughnessMap, 1.7, 2.4),
      normalScale: new T.Vector2(.55, .55),
      transparent: Boolean(pathMap), depthWrite: false,
    });
    if (pathMap && surfaces.path?.map) {
      track.onBeforeCompile = shader => {
        shader.uniforms.trackAlbedo = {value: surfaces.path.map};
        shader.uniforms.entryAlbedo = {value: surfaces.forest?.map || surfaces.path.map};
        shader.fragmentShader = 'uniform sampler2D trackAlbedo;\nuniform sampler2D entryAlbedo;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          vec3 pathPigment = texture2D(trackAlbedo, vMapUv * vec2(1.7, 2.4)).rgb;
          vec3 forestPigment = texture2D(entryAlbedo, vMapUv * vec2(2.3, 2.6)).rgb;
          pathPigment = mix(pathPigment, forestPigment, (1. - smoothstep(5.0, 8.3, vMapUv.y)) * .51);
          diffuseColor.rgb *= mix(vec3(1.), pathPigment, .52);
        `);
      };
    }
    const path = new T.Mesh(pathGeometry, track);
    path.receiveShadow = true;
    landscape.add(path);

    function instances(geometry, material, entries) {
      const batch = new T.InstancedMesh(geometry, material, entries.length);
      batch.receiveShadow = true;
      entries.forEach((entry, index) => {
        const {x, y, z, width, height, depth, tint} = entry;
        temp.position.set(x, y, z);
        temp.scale.set(width, height, depth);
        if (entry.rotation) {
          temp.rotation.set(...entry.rotation);
        } else {
          temp.rotation.set(0, entry.yaw || 0, 0);
        }
        temp.updateMatrix();
        batch.setMatrixAt(index, temp.matrix);
        if (tint) batch.setColorAt(index, tint);
      });
      landscape.add(batch);
      return batch;
    }

    function stripInstances(geometry, material, entries, casts = false) {
      const strips = new Map();
      for (const entry of entries) {
        const strip = Math.floor(entry.z / 14);
        if (!strips.has(strip)) strips.set(strip, []);
        strips.get(strip).push(entry);
      }
      for (const strip of strips.values()) instances(geometry, material, strip).castShadow = casts;
    }

    function meadowTuft(blades, detail, reeds) {
      const vertices = [];
      const shades = [];
      const triangles = [];
      const stem = color('#a7a77d');
      const leaf = color(reeds ? '#e1d9a0' : '#e2e7b0');
      const tint = new T.Color();
      const folds = detail >= 3 ? [-1, 0, 1] : [-1, 1];
      for (let i = 0; i < blades; i++) {
        const angle = i * 2.39996 + between(-.35, .35);
        const x = Math.cos(angle), z = Math.sin(angle);
        const w = between(.028, .058) * (reeds ? .57 : 1);
        const h = between(.54, 1.08) * (1.19 - i * .066);
        const reach = between(.34, .86) * (reeds ? .62 : 1);
        const baseX = x * between(.027, .24), baseZ = z * between(.027, .24);
        const first = vertices.length / 3;
        for (let step = 0; step <= detail; step++) {
          const t = step / detail;
          const lean = reach * (t ** 1.63);
          const width = w * Math.max(.014, (1 - t) ** .67) * (1 + .22 * Math.sin(Math.PI * t));
          const curve = Math.sin(t * Math.PI * .83 + i) * t * .08;
          for (const fold of folds) {
            const lateral = curve + fold * width;
            const ridge = fold === 0 ? width * (.65 - .27 * t) : 0;
            vertices.push(baseX + x * (lean + ridge) + z * lateral,
              h * t * (1 - reach * t * t * .24) + ridge * .45,
              baseZ + z * (lean + ridge) - x * lateral);
            tint.copy(stem).lerp(leaf, smooth(t, .14, .91))
              .multiplyScalar(fold === 0 ? 1.05 : fold > 0 ? .94 : .86);
            shades.push(tint.r, tint.g, tint.b);
          }
          if (step === detail) continue;
          for (let col = 0; col < folds.length - 1; col++) {
            const node = first + step * folds.length + col;
            triangles.push(node, node + folds.length, node + 1,
              node + 1, node + folds.length, node + folds.length + 1);
          }
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
      geometry.setIndex(triangles);
      geometry.computeVertexNormals();
      return geometry;
    }

    const tuftColors = [
      ['#a2ba79', '#a9b782', '#b0b783'],
      ['#7d9964', '#8da775', '#9aad7b'],
      ['#9ca56d', '#a3aa76', '#b2af81'],
    ].map(group => group.map(color));
    const tufts = [[], [], []];
    function tuft(x, z, h, type, tones) {
      const route = trail(z);
      if (Math.abs(x-route.x) < route.edge + .02) return;
      tufts[type].push({x, y:groundY(x, z) - .009, z,
        width:h * between(1.22, 1.68), height:h, depth:h * between(1.13, 1.46),
        yaw:random() * Math.PI * 2, tint:pick(tones)});
    }
    for (const side of [-1,1]) {
      for (let lead = 7; lead > endZ - 9; lead -= between(.73, 1.63)) {
        const route = trail(lead);
        const inland = pick([.21,.37,.95,1.37,2.18,3.1,4.8]);
        const center = route.x + side * (route.edge + inland);
        const tones = pick(tuftColors);
        const breadth = between(.30,.93);
        const span = between(.59,1.34);
        for (let i = 0; i < 19; i++) {
          const phi = i * 2.39996;
          const r = Math.sqrt((i + .3) / 19);
          const x = center + Math.cos(phi) * r * breadth;
          const z = lead + Math.sin(phi) * r * span;
          const size = between(.075,.174) * (1.14 - .32 * r);
          tuft(x,z,size,0,tones);
          if (i < 3 && inland > 1.2 && lead > endZ+3) tuft(x+.08,z+.09,size*1.55,1,tones);
        }
      }
    }
    for (let i = 0; i < 4700; i++) {
      const x = between(-42,42), z = between(endZ-18,9);
      if (Math.abs(x) < 5 || noise(x*.27,z*.30) < .54) continue;
      const tones = tuftColors[Math.floor(noise(x*.19,z*.26)*3) % 3];
      tuft(x,z,between(.093,.285),2,tones);
    }
    const grassMaterial = new T.MeshStandardMaterial({
      side: T.DoubleSide, roughness: 1, vertexColors: true,
    });
    stripInstances(meadowTuft(7, 3, false), grassMaterial, tufts[0]);
    stripInstances(meadowTuft(4, 3, true), grassMaterial, tufts[1]);
    stripInstances(meadowTuft(5, 2, false), grassMaterial, tufts[2]);

    const carpet = [];
    const lowTones = ['#9eaf62', '#9dab6a', '#b0b975', '#828f55'].map(color);
    for (const stop of stops) {
      for (let patch = 0; patch < 10; patch++) {
        const centerX = stop.side * between(2.15, 8.4);
        const centerZ = stop.z + between(-3.8, 3.5);
        const patchTone = pick(lowTones);
        for (let blade = 0; blade < 15; blade++) {
          const x = centerX + between(-0.55, 0.55);
          const z = centerZ + between(-0.59, 0.59);
          if (Math.abs(x - trail(z).x) < trail(z).edge + 0.04 ||
              (Math.abs(z - stop.z) < 1.4 && Math.abs(x) > 3.0)) continue;
          const h = between(.043, .121);
          carpet.push({x, y: groundY(x, z) - .006, z, width: h * 1.3,
            height: h, depth: h * 1.2, yaw: between(0, Math.PI * 2), tint: patchTone});
        }
      }
    }
    stripInstances(meadowTuft(4, 2, false), grassMaterial, carpet);

    function seedHeads() {
      const positions = [];
      const shades = [];
      const stems = color('#8b8f52');
      const seeds = ['#b2a169', '#c5a96c', '#dac797', '#ab9354'].map(color);
      const add = (a, b, c, tint) => {
        positions.push(...a, ...b, ...c);
        for (let i = 0; i < 3; i++) shades.push(tint.r, tint.g, tint.b);
      };
      for (let i = 0; i < 3; i++) {
        const angle = i * 2.39996;
        const h = [.92, .69, 1.13][i];
        const bend = .23 + i * .037;
        const x = Math.cos(angle), z = Math.sin(angle);
        for (let step = 0; step < 4; step++) {
          const a = step / 4, b = (step + 1) / 4;
          const width = .015 * (1 - a * .65), nextWidth = .015 * (1 - b * .65);
          for (const direction of [-1, 1]) {
            const low = [x * bend * a * a, h * a, z * bend * a * a];
            const high = [x * bend * b * b, h * b, z * bend * b * b];
            const edge = [low[0] + z * width * direction, low[1], low[2] - x * width * direction];
            const next = [high[0] + z * nextWidth * direction, high[1], high[2] - x * nextWidth * direction];
            add(low, edge, next, stems);
            add(low, next, high, stems);
          }
        }
        for (let j = 0; j < 7; j++) {
          const t = .69 + .039 * j;
          const cx = x * bend * t * t;
          const cy = h * t;
          const cz = z * bend * t * t;
          const spin = angle + j * 2.4;
          const l = (.08 + .03 * (j % 2)) * (1 - .53 * (j / 7));
          const dx = Math.cos(spin) * l, dz = Math.sin(spin) * l;
          add([cx, cy, cz], [cx + dx * .48 + dz * .26, cy + .047, cz + dz * .48 - dx * .26],
            [cx + dx, cy + .088, cz + dz], seeds[(j + i) % seeds.length]);
          add([cx, cy, cz], [cx + dx, cy + .088, cz + dz],
            [cx + dx * .6 - dz * .26, cy + .031, cz + dz * .6 + dx * .26], seeds[(j + i + 1) % seeds.length]);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
      geometry.computeVertexNormals();
      return geometry;
    }

    const grassesInSeed = [];
    for (let i = 0; i < 37; i++) {
      const z = between(endZ - 6, 7);
      const route = trail(z);
      const sign = i % 2 ? 1 : -1;
      const centerX = route.x + sign * (route.edge + between(.56, 5.8));
      for (let j = 0; j < 5 + i % 3; j++) {
        const x = centerX + between(-.23, .23);
        const dz = z + between(-.34, .34);
        const edge = trail(dz);
        if (Math.abs(x - edge.x) < edge.edge + .05) continue;
        const size = between(.16, .33);
        grassesInSeed.push({x, z:dz, y:groundY(x, dz) - .022, width:size * .88,
          height:size, depth:size, yaw:between(0, Math.PI * 2)});
      }
    }
    stripInstances(seedHeads(), grassMaterial, grassesInSeed);

    function bloomGeometry(petalColor) {
      const vertices = [];
      const shades = [];
      function triangle(a, b, c, tint) {
        vertices.push(...a, ...b, ...c);
        shades.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
      }
      const stem = color('#728b50');
      const leaf = color('#82965d');
      const heart = color('#c29a4c');
      const petal = color(petalColor);
      const white = petal.clone().lerp(color('#fff5d7'), .19);
      triangle([-.017, 0, 0], [.012, 0, 0], [.035, .83, .03], stem);
      triangle([0, 0, -.017], [0, 0, .017], [.035, .83, .018], stem);
      triangle([.009, .27, 0], [-.22, .44, -.02], [.009, .37, .055], leaf);
      triangle([.023, .48, .01], [.19, .67, -.06], [.018, .56, .043], stem);
      const centerX = .034, centerY = .82, centerZ = .018;
      const count = 7;
      for (let i = 0; i < count; i++) {
        const angle = i * Math.PI * 2 / count;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const start = [centerX + dx * .035, centerY, centerZ + dz * .035];
        const left = [centerX + dx * .13 + dz * .047, centerY + .027, centerZ + dz * .13 - dx * .047];
        const right = [centerX + dx * .13 - dz * .047, centerY + .032, centerZ + dz * .13 + dx * .047];
        const tip = [centerX + dx * .205, centerY + .047, centerZ + dz * .205];
        triangle(start, left, right, petal);
        triangle(left, tip, right, white);
        const next = angle + Math.PI * 2 / count;
        triangle([centerX, centerY + .049, centerZ],
          [centerX + dx * .061, centerY + .016, centerZ + dz * .061],
          [centerX + Math.cos(next) * .061, centerY + .016, centerZ + Math.sin(next) * .061], heart);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
      geometry.computeVertexNormals();
      return geometry;
    }

    const flowerPatches = [[], [], []];
    for (let i = 0; i < 38; i++) {
      const centerZ = between(endZ - 7, 8);
      const side = i % 2 ? 1 : -1;
      const centerX = side * between(1.94, 11.2);
      const patch = flowerPatches[i % flowerPatches.length];
      const count = between(3, 10);
      for (let j = 0; j < count; j++) {
        const x = centerX + between(-.6, .6);
        const z = centerZ + between(-.75, .75);
        const route = trail(z);
        if (Math.abs(x - route.x) < route.edge + .04) continue;
        const scale = between(.15, .38);
        patch.push({x, y:groundY(x, z), z, width:scale, height:scale,
          depth:scale, yaw:between(0, Math.PI * 2)});
      }
    }
    const flowerMaterial = new T.MeshStandardMaterial({
      vertexColors: true, side: T.DoubleSide, roughness: 1,
    });
    ['#f1e7c4', '#d8bd66', '#c3bdab'].forEach((tint, i) =>
      instances(bloomGeometry(tint), flowerMaterial, flowerPatches[i]));

    const rockGrain = texture(164, 164, (context, width, height) => {
      pigment(context, width, height, (x, y) => {
        const sample = noise(x * .061 + 1, y * .089);
        const pore = noise(x * .27 + 3, y * .29) ** 4;
        const vein = (.25 + .75 * sample) *
          (1 - smooth(Math.abs(Math.sin(y * .16 + x * .049 + 1.24 * sample)), .016, .20));
        const value = 230 + between(-9, 12) + sample * 13 - vein * 32 - pore * 48;
        return [value + 7, value + 2, value - 5, 255];
      });
    });
    const rockDiffuse = tiled(surfaces.rock?.map);
    const rockNormal = tiled(surfaces.rock?.normalMap);
    const stoneMaterial = new T.MeshStandardMaterial({
      vertexColors: true, map: rockDiffuse || rockGrain, normalMap: rockNormal,
      roughnessMap: tiled(surfaces.rock?.roughnessMap), bumpMap: rockNormal ? null : rockGrain,
      normalScale: new T.Vector2(.82, .82), bumpScale: .045, roughness: .97,
    });

    function stoneGeometry(variant, detail, weathered) {
      const geometry = new T.IcosahedronGeometry(1, detail);
      const positions = geometry.getAttribute('position');
      const shades = [];
      const base = ['#ab9b7e', '#8f9383', '#baac92'][variant];
      const dark = color('#6a6354');
      const mineral = color(variant === 2 ? '#ddd3aa' : '#c9c1a5');
      const moss = color(variant === 0 ? '#727e49' : '#788861');
      const tint = new T.Color();
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
        const grit = noise(x * 4.9 + 4 * variant, z * 3.28 + y * 2.28);
        const shape = .78 + .26 * noise(x * 1.8 + variant, z * 1.7 + y * .82) + .19 * grit;
        const shoulder = .89 + .11 * Math.sin(z * 3.1 + y * 1.5 + variant);
        const lean = (variant - 1) * .12;
        const bend = (x + z * .52) * lean;
        positions.setXYZ(i, x * shape * shoulder + y * .24,
          Math.max(-.65, Math.min(y * (variant === 1 ? 1.02 : .84), .67)) + bend,
          z * shape + .13 * Math.sin(y * 3.26 + variant) * x);
        const band = Math.abs(Math.sin((y + bend) * (variant === 2 ? 11 : 7.7) + x * .45 + grit * .67));
        const patch = noise(x * 4.5 + variant, z * 4.4 + y * 1.3);
        tint.set(base)
          .lerp(dark, .39 * (1 - smooth(y, -.81, .37)) + .15 * grit)
          .lerp(mineral, (1 - smooth(band, .07, .54)) * (.27 + .38 * patch));
        if (weathered) {
          const lichen = smooth(y, .05, .74) * smooth(patch, .36, .79);
          tint.lerp(moss, lichen * .79);
        }
        if (rockDiffuse) tint.lerp(color('#ebe4d2'), .52);
        shades.push(tint.r, tint.g, tint.b);
      }
      geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
      geometry.computeVertexNormals();
      return geometry;
    }

    const pebbles = [[], [], []];
    const outcrops = [[], [], []];
    const pebbleColors = ['#ebe4cc', '#e9dfcd', '#f3e9d0', '#d6d1b8'].map(color);
    for (let i = 0; i < 840; i++) {
      const z = between(endZ - 8, 11);
      const {x: center, edge} = trail(z);
      const x = center + (i % 2 ? -1 : 1) * (edge + between(-.51, .84));
      if (random() > .48 + .58 * noise(x * .48, z * .51)) continue;
      const radius = between(.013, .086);
      pebbles[i % 3].push({x, y:groundY(x, z) + .014, z, width:radius, height:radius * between(.40, .72),
        depth:radius * between(.64, 1.62), tint:pick(pebbleColors), yaw:between(0, Math.PI * 2)});
    }
    for (let i = 0; i < 86; i++) {
      const z = between(endZ - 9, 13);
      const x = (i % 2 ? 1 : -1) * between(5.9, 29);
      const count = 2 + i % 4;
      const footprint = between(.34, .90);
      for (let j = 0; j < count; j++) {
        const radius = footprint * (j ? between(.16, .54) : between(.69, .96));
        const angle = j * 2.39996 + i;
        const px = x + Math.cos(angle) * footprint * (j ? between(.73, 1.36) : 0);
        const pz = z + Math.sin(angle) * footprint * (j ? between(.78, 1.31) : 0);
        if (stops.some(stop => Math.abs(stop.z - pz) < 2.1 && Math.abs(px) < 6.8)) continue;
        outcrops[(i + j) % 3].push({x:px, y:groundY(px, pz) + radius * .082, z:pz,
          width:radius, height:radius * between(.44, .77), depth:radius * between(.74, 1.34),
          tint:pick(pebbleColors), rotation:[between(-.17, .15), angle, between(-.16, .16)]});
      }
    }
    for (let variant = 0; variant < 3; variant++) {
      stripInstances(stoneGeometry(variant, 1, false), stoneMaterial, pebbles[variant]);
      stripInstances(stoneGeometry(variant, 2, true), stoneMaterial, outcrops[variant], true);
    }

    const wood = {vertices:[], colors:[], triangles:[], uv:[]};
    const leaves = [[], [], []];
    const undergrowth = [];
    const treeShadows = [];
    const photographedBark = tiled(surfaces.bark?.map);
    const barkNormal = tiled(surfaces.bark?.normalMap);
    const freshWood = color('#e0d4bc');
    const moss = color(photographedBark ? '#8a9976' : '#73825a');
    const trunkTones = ['#7b7260', '#918371', '#929181', '#82776b'].map(color);
    if (photographedBark) trunkTones.forEach(tint => tint.lerp(freshWood, .42));
    const crownTones = [
      ['#536b45', '#6d8655', '#859c67', '#9fb37b'],
      ['#65754a', '#7c8b56', '#96a36a', '#aab684'],
      ['#57745e', '#6d8b73', '#86a182', '#a1b79a'],
    ].map(tones => tones.map(color));

    function limb(points, startRadius, endRadius, tint, lengthSteps, radialSteps, rooted = false) {
      const curve = new T.CatmullRomCurve3(points);
      const frame = curve.computeFrenetFrames(lengthSteps, false);
      const first = wood.vertices.length / 3;
      const span = curve.getLength() * .85;
      const stagger = points[0].z * .27;
      const stride = radialSteps + 1;
      const paint = new T.Color();
      for (let row = 0; row <= lengthSteps; row++) {
        const t = row / lengthSteps;
        const at = curve.getPointAt(t);
        const radius = T.MathUtils.lerp(startRadius, endRadius, t ** .70)
          * (1 + (rooted ? .35 : .14) * Math.exp(-t * 13));
        for (let col = 0; col <= radialSteps; col++) {
          const angle = col * Math.PI * 2 / radialSteps;
          const undulation = stagger + Math.sin(t * 4.1) * .67;
          const fissure = .061 * Math.cos(angle * 5 + t * 2.4 + undulation)
            + .067 * Math.sin(angle * 3 - t * 5.5) + .025 * Math.sin(angle * 11 + t * 6.7);
          const r = radius * (1 + fissure);
          const a = r * Math.cos(angle), b = r * Math.sin(angle);
          const n = frame.normals[row], d = frame.binormals[row];
          wood.vertices.push(at.x + n.x * a + d.x * b, at.y + n.y * a + d.y * b,
            at.z + n.z * a + d.z * b);
          paint.copy(tint).multiplyScalar(.92 + .82 * fissure + .11 * t
            + .054 * Math.sin(angle * 7 + t * 5.1 + stagger));
          if (rooted) {
            const growth = (1 - smooth(t, .04, .21)) * smooth(Math.sin(angle + stagger), -.50, .94);
            paint.lerp(moss, growth * .49);
          }
          wood.colors.push(paint.r, paint.g, paint.b);
          wood.uv.push(col / radialSteps * Math.max(.55,startRadius*4.9) + stagger, t * span + stagger*.3);
          if (row < lengthSteps && col < radialSteps) {
            const corner = first + row * stride + col;
            const beside = corner + 1;
            wood.triangles.push(corner, beside, corner + stride,
              beside, beside + stride, corner + stride);
          }
        }
      }
    }

    function sprayGeometry(count, willow = false, distant = false) {
      const points = [], colors = [], indices = [], uv = [];
      const orient = new T.Euler();
      const point = new T.Vector3();
      const leaf = window.makeMeadowLeaf(T, {narrow:willow,distant});
      const positions = leaf.attributes.position;
      const texels = leaf.attributes.uv;
      const surfaceColors = leaf.attributes.color;
      for (let i = 0; i < count; i++) {
        const azimuth = i * 2.39996;
        const pocket = Math.floor(i / 5) * 2.39996 + .21;
        const radial = Math.sqrt(random()) * .33;
        const x = Math.cos(azimuth) * radial + .255 * Math.cos(pocket);
        const z = Math.sin(azimuth) * radial + .255 * Math.sin(pocket);
        const y = between(-.37, .40) * (1.08 - radial * .53) + .11 * Math.cos(pocket);
        const size = between(.25, .47) * (distant ? 1.28 : 1);
        const warmth = between(.77,.98) + .11 * smooth(y,-.18,.38);
        orient.set(-1.08 + between(-.81, .71), azimuth + between(-.71,.71), between(-1.6, 1.58));
        const base = points.length / 3;
        for (let vertex=0; vertex < positions.count; vertex++) {
          point.fromBufferAttribute(positions,vertex).multiplyScalar(size).applyEuler(orient);
          points.push(x + point.x, y + point.y, z + point.z);
          colors.push(surfaceColors.getX(vertex)*warmth, surfaceColors.getY(vertex)*warmth, surfaceColors.getZ(vertex)*warmth);
          uv.push(texels.getX(vertex),texels.getY(vertex));
        }
        for (const index of leaf.index.array) indices.push(base + index);
      }
      leaf.dispose();
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }

    function tree(x, z, height) {
      const y = groundY(x, z);
      const near = Math.abs(x) < 22 && z > endZ - 15;
      const bark = pick(trunkTones);
      const tints = pick(crownTones);
      const silhouette = random();
      const slender = silhouette < .29;
      const spread = silhouette > .60;
      const radius = height * between(slender ? .025 : .038, spread ? .062 : .052);
      const lean = between(0, Math.PI * 2);
      const leanX = Math.cos(lean), leanZ = Math.sin(lean);
      const base = new T.Vector3(x, y - .19, z);
      const knee = new T.Vector3(x + leanX * height * .075, y + height * (spread ? .23 : .34),
        z + leanZ * height * .068);
      const fork = new T.Vector3(x - leanZ * height * .053, y + height * (spread ? .48 : .62),
        z + leanX * height * .067);
      const top = new T.Vector3(x + leanX * height * .13, y + height * .99, z + leanZ * height * .11);
      limb([base, knee, fork, top], radius, radius * .08, bark, near ? 22 : 12, near ? 15 : 9, true);
      treeShadows.push({x: x + height * .30, z: z + height * .18, radius: height * .66});
      if (near) {
        for (let branch = 0; branch < 5; branch++) {
          const angle = lean + branch * 1.52;
          const length = height * between(.11, .24);
          const dx = Math.cos(angle) * length, dz = Math.sin(angle) * length;
          const tx = x + dx, tz = z + dz;
          limb([new T.Vector3(x, y + radius * .26, z),
            new T.Vector3(x + .42 * dx, groundY(x + .42 * dx, z + .42 * dz) + radius * .06, z + .42 * dz),
            new T.Vector3(tx, groundY(tx, tz) - .04, tz)],
          radius * between(.33, .57), radius * .04, bark, 7, 9, true);
        }
      }

      function crown(point, scale, count) {
        const patch = leaves[near ? Number(slender) : 2];
        for (let i = 0; i < count; i++) {
          const drift = scale * between(.11, .54);
          const angle = lean + 2.39996 * i;
          const tint = tints[i === count - 1 ? 2 + (random() < .26 ? 1 : 0) : i % 3];
          patch.push({
            x:point.x + Math.cos(angle) * drift,
            y:point.y + between(-.28, .30) * scale,
            z:point.z + Math.sin(angle) * drift,
            width:scale * between(.82, spread ? 1.45 : 1.24),
            height:scale * between(.56, slender ? 1.26 : 1.01),
            depth:scale * between(.86, 1.22), tint, yaw:angle,
          });
        }
      }

      const branchCount = near && spread ? 10 : near ? 8 : 5;
      for (let i = 0; i < branchCount; i++) {
        const angle = lean + i * 2.39996 + between(-.26, .26);
        const reach = height * (slender ? between(.13, .25) : between(.24, spread ? .53 : .42))
          * (1 - i / (branchCount * 2.1));
        const dx = Math.cos(angle) * reach, dz = Math.sin(angle) * reach;
        const join = knee.clone().lerp(fork, .05 + i * .95 / branchCount);
        const elbow = new T.Vector3(join.x + dx * .37, join.y + height * between(.08, .17), join.z + dz * .37);
        const tip = new T.Vector3(join.x + dx, y + height * between(spread ? .62 : .74, 1.04), join.z + dz);
        const wrist = elbow.clone().lerp(tip,.58);
        wrist.y += height*between(-.023,.041);
        limb([join, elbow, wrist, tip], radius * between(.25, .48), radius * .065, bark, near ? 9 : 5, 7);
        const patchSize = height * between(.18, spread ? .255 : .228);
        crown(tip, patchSize, near ? 4 : 3);
        for (const direction of [-1, 1]) {
          const offset = direction * height * between(.085, .157);
          const twigBase = elbow.clone().lerp(tip, near ? .25 : .39);
          const twigTip = elbow.clone().lerp(tip, between(.69, 1.08)).add(new T.Vector3(
            Math.sin(angle) * offset, height * between(.06, .15), -Math.cos(angle) * offset
          ));
          if (near || direction < 0) {
            limb([twigBase, twigBase.clone().lerp(twigTip, .48).add(new T.Vector3(0, -.08, 0)),
              twigTip], radius * .155, .008, bark, 5, 6);
          }
          crown(twigTip, patchSize * between(.60, .91), near ? 3 : 2);
        }
      }
      crown(top, height * .20, near ? 6 : 4);
      if (near && spread) crown(fork.clone().lerp(top,.58), height * .16, 4);

      for (let i = 0; i < 4; i++) {
        const bx = x + between(-2.8, 2.8);
        const bz = z + between(-2.8, 2.8);
        const size = between(.38, .92);
        undergrowth.push({x:bx, z:bz, y:groundY(bx, bz) + size * .21, width:size,
          height:size * .89, depth:size * between(.8, 1.4), yaw:between(0, Math.PI * 2), tint:pick(tints)});
      }
    }

    for (const side of [-1, 1]) {
      tree(side * between(7.7, 10.7), side < 0 ? -13.8 : -9.8, between(4.8, 6.2));
      tree(side * between(10.3, 14.3), between(-21, -17), between(3.9, 5.7));
      for (let i = 0; i < 13; i++) {
        const x = side * between(12.3, 44);
        const z = -19 - i * 6.9 + between(-5.1, 5.1);
        tree(x, z, between(2.9, 7.4));
      }
      for (let i = 0; i < 8; i++) {
        const x = side * between(17, 60);
        const z = between(endZ - 71, endZ - 23);
        tree(x, z, between(4.2, 10));
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = between(-45, 45);
      const z = between(endZ - 69, endZ - 41);
      tree(x, z, between(4.8, 9.3));
    }

    const paintedGround = terrain.getAttribute('color');
    for (let i = 0; i < terrainPosition.count; i++) {
      let shade = 0;
      const x = terrainPosition.getX(i), z = terrainPosition.getZ(i);
      for (const shadow of treeShadows) {
        const dx = x - shadow.x, dz = z - shadow.z;
        const extent = (dx * dx + dz * dz) / (shadow.radius * shadow.radius);
        shade = Math.max(shade, 1 - smooth(extent, .06, 1));
      }
      paintedGround.setXYZ(i, paintedGround.getX(i) * (1 - .30 * shade),
        paintedGround.getY(i) * (1 - .24 * shade), paintedGround.getZ(i) * (1 - .16 * shade));
    }

    const barkGrain = photographedBark && barkNormal ? null :
      tiled(texture(144, 192, (context, width, height) => {
        pigment(context, width, height, (x, y) => {
          const bend = Math.sin(y * .019 + x * .013) * 2.2;
          const notch = noise((x + bend) * .189, y * .025);
          const wool = noise(x * .48, y * .19);
          const stripe = smooth(notch, .43, .78);
          const gain = 235 + between(-7, 5) + stripe * 19 - wool * 13 - (1 - stripe) ** 3 * 26;
          return [gain + 4, gain, gain - 8, 255];
        });
      }));
    const barkGeometry = new T.BufferGeometry();
    barkGeometry.setAttribute('position', new T.Float32BufferAttribute(wood.vertices, 3));
    barkGeometry.setAttribute('color', new T.Float32BufferAttribute(wood.colors, 3));
    barkGeometry.setAttribute('uv', new T.Float32BufferAttribute(wood.uv, 2));
    barkGeometry.setIndex(wood.triangles);
    barkGeometry.computeVertexNormals();
    const woodland = new T.Mesh(barkGeometry, new T.MeshStandardMaterial({
      vertexColors: true, roughness: .96, map: photographedBark || barkGrain,
      normalMap: barkNormal, normalScale: new T.Vector2(.94, .94),
      roughnessMap: tiled(surfaces.bark?.roughnessMap),
      bumpMap: barkNormal ? null : barkGrain, bumpScale: .018,
    }));
    woodland.receiveShadow = true;
    woodland.castShadow = true;
    woodland.name = 'Roots, trunks, limbs and bark';
    landscape.add(woodland);

    const foliageMaterial = window.makeMeadowTreeMaterial(T);
    const nearLeaves = sprayGeometry(26);
    const narrowLeaves = sprayGeometry(24, true);
    const farLeaves = sprayGeometry(12, false, true);
    for (const [geometry, placements] of [[nearLeaves, leaves[0]], [narrowLeaves, leaves[1]]]) {
      const shadowPlacements = [];
      const otherPlacements = [];
      for (const placement of placements) {
        const castsShadow = Math.abs(placement.x) < 13 && placement.z > -34;
        (castsShadow ? shadowPlacements : otherPlacements).push(placement);
      }
      const nearCanopy = instances(geometry, foliageMaterial, shadowPlacements);
      nearCanopy.name = 'Layered broadleaf canopy';
      nearCanopy.receiveShadow = true;
      nearCanopy.castShadow = true;
      instances(geometry, foliageMaterial, otherPlacements).receiveShadow = true;
    }
    instances(farLeaves, foliageMaterial, leaves[2]);
    instances(nearLeaves, foliageMaterial, undergrowth);

    window.addMeadowEntrance?.(T, landscape, surfaces, trail, groundY);
    return landscape;
  };
})();
