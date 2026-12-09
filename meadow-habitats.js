(() => {
  'use strict';

  window.createMeadowHabitats = function createMeadowHabitats(T, stops, surfaces, waterSurface) {
    const meadow = new T.Group();
    const materials = new Map();
    const leafMaterials = new Map();
    const unitBox = new T.BoxGeometry();
    const edgedBox = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
    const round = new T.SphereGeometry(1, 14, 9);
    const stem = new T.CylinderGeometry(0.72, 1, 1, 9);
    const fiberStem = new T.CylinderGeometry(0.54, 1, 1, 5, 1, true);
    const barkAlbedo = surfaces.bark?.map ?? null;
    const bark = new T.MeshStandardMaterial({
      name: 'Textured bark · nesting trees', vertexColors: true, roughness: .95, map: barkAlbedo,
      normalMap: surfaces.bark?.normalMap ?? null, roughnessMap: surfaces.bark?.roughnessMap ?? null,
      normalScale: new T.Vector2(.88,.88),
    });
    if (barkAlbedo) bark.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 barkColor = texture2D(map, vMapUv).rgb;
        diffuseColor.rgb *= mix(vec3(1.0), barkColor, .67);
      `);
    };
    const pondPaint = waterSurface.material;
    const nestSurface = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: .98});
    const rockPaint = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.93});
    const weatheredRock = surfaces.rock ? new T.MeshStandardMaterial({
      vertexColors: true, roughness: 0.93, map: surfaces.rock.map ?? null,
      normalMap: surfaces.rock.normalMap ?? null, roughnessMap: surfaces.rock.roughnessMap ?? null,
      normalScale: new T.Vector2(.73, .73),
    }) : rockPaint;
    const leafBlade = makeLeafBlade();
    const broadLeaf = window.makeMeadowLeaf(T);
    const willowLeaf = window.makeMeadowLeaf(T,{narrow:true});
    const shoreRocks = makeShoreRocks();

    const boxPosition = edgedBox.getAttribute('position');
    const boxNormal = edgedBox.getAttribute('normal');
    const inset = 0.467;
    const corner = new T.Vector3();
    const inner = new T.Vector3();
    const outward = new T.Vector3();
    const cut = value => Math.sign(value) * (Math.abs(value) > 0.4 ? 0.5 : inset);
    for (let i = 0; i < boxPosition.count; i++) {
      corner.set(cut(boxPosition.getX(i)), cut(boxPosition.getY(i)), cut(boxPosition.getZ(i)));
      inner.copy(corner).clampScalar(-inset, inset);
      outward.subVectors(corner, inner).normalize();
      corner.copy(inner).addScaledVector(outward, 0.5 - inset);
      boxPosition.setXYZ(i, corner.x, corner.y, corner.z);
      boxNormal.setXYZ(i, outward.x, outward.y, outward.z);
    }
    const eggProfile = Array.from({length: 33}, (_, index) => {
      const theta = index * Math.PI / 32;
      const y = -Math.cos(theta);
      return new T.Vector2(Math.sin(theta) * (0.72 - y * 0.14), y);
    });
    const eggGeometry = new T.LatheGeometry(eggProfile, 48);

    function makeLeafBlade() {
      const geometry = new T.BufferGeometry();
      const positions = [];
      const colors = [];
      const indices = [];
      const rows = 6;
      for (let row = 0; row <= rows; row++) {
        const t = row / rows;
        const y = 1.28 * t - 0.61;
        const width = 0.40 * Math.sin(Math.PI * t) ** 0.85 * (1.08 - t * 0.29);
        const rib = 0.12 * Math.sin(Math.PI * t) - 0.09 * t ** 3;
        const serration = row % 2 ? 0.95 : 1.04;
        for (const section of [-1, -0.08, 0.08, 1]) {
          const side = Math.abs(section);
          const tip = side * side;
          positions.push(width * section * serration + 0.07 * t * t,
            y + width * tip * 0.18, rib - tip * width * 0.38);
          const vein = side < 0.2;
          const value = (vein ? 0.97 : 0.77) + 0.12 * t + (row % 3) * 0.013;
          colors.push(value, value * (vein ? 1.06 : 1.02), value * 0.91);
        }
        if (row < rows) {
          const start = 4 * row;
          for (let col = 0; col < 3; col++) {
            const a = start + col;
            indices.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
          }
        }
      }
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }

    function makeShoreRocks() {
      const palettes = [
        ['#655b4d', '#93816b', '#bab29a', '#646a47'],
        ['#555b53', '#7b8275', '#a9ac99', '#5f6b44'],
        ['#6f6759', '#afa495', '#c5bc9e', '#767551'],
        ['#665b54', '#938880', '#b5a59a', '#6a7151'],
        ['#5d625e', '#7b8a86', '#a0a69b', '#666b4c'],
      ];
      return palettes.map(([base, stone, mineral, moss], variant) => {
        const stoneGeometry = new T.IcosahedronGeometry(1, 2);
        const position = stoneGeometry.getAttribute('position');
        const ringNormal = stoneGeometry.getAttribute('normal').clone();
        const strata = [];
        const baseColor = new T.Color(base);
        const surfaceColor = new T.Color(stone);
        const mineralColor = new T.Color(mineral);
        const mossColor = new T.Color(moss);
        const paint = new T.Color();
        for (let i = 0; i < position.count; i++) {
          const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
          const shift = 0.71 * variant;
          const erosion = 0.10 * Math.sin(3 * x + 5 * z + shift)
            + 0.12 * Math.sin(5 * y + 1.9 * z - shift) + 0.045 * Math.cos(13 * x - 11 * z + shift);
          const chip = 0.055 * Math.max(0, Math.cos(12 * y + 4 * x + 3 * z)) ** 2;
          position.setXYZ(i, x * (1 + erosion - chip) + 0.21 * y,
            Math.max(-0.58, y * (0.93 + erosion - chip)) + 0.1 * z,
            z * (1 + erosion - chip) - 0.13 * x);
          const band = Math.sin(22 * (y + 0.23 * x - 0.15 * z)
            + 1.3 * Math.sin(5 * x + 3 * z) + shift);
          const patch = 0.5 + 0.25 * Math.sin(9 * x + 12 * z - 5 * y)
            + 0.25 * Math.cos(8 * y - 9 * z + shift);
          paint.copy(baseColor).lerp(surfaceColor, 0.34 + 0.47 * patch)
            .lerp(mineralColor, Math.max(0, band - 0.56) * (0.30 + 0.24 * patch))
            .lerp(mossColor, Math.max(0, patch - 0.51) * Math.max(0, 0.68 - y) * 0.66);
          strata.push(paint.r, paint.g, paint.b);
        }
        stoneGeometry.computeVertexNormals();
        const normals = stoneGeometry.getAttribute('normal');
        const softNormal = new T.Vector3();
        const facetNormal = new T.Vector3();
        for (let i = 0; i < normals.count; i++) {
          softNormal.fromBufferAttribute(ringNormal, i);
          facetNormal.fromBufferAttribute(normals, i).lerp(softNormal, 0.58).normalize();
          normals.setXYZ(i, facetNormal.x, facetNormal.y, facetNormal.z);
        }
        stoneGeometry.setAttribute('color', new T.Float32BufferAttribute(strata, 3));
        return stoneGeometry;
      });
    }

    function material(color) {
      if (!materials.has(color)) {
        materials.set(color, new T.MeshStandardMaterial({color, roughness: 0.88}));
      }
      return materials.get(color);
    }

    function item(group, geometry, color, x, y, z, sx, sy, sz) {
      const mesh = new T.Mesh(geometry, material(color));
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      group.add(mesh);
      return mesh;
    }

    function box(group, color, x, y, z, w, h, d) {
      const silhouette = Math.max(w, h, d) >= 0.40 && Math.min(w, h, d) >= 0.104
        ? edgedBox : unitBox;
      return item(group, silhouette, color, x, y, z, w, h, d);
    }

    function oval(group, color, x, y, z, w, h, d) {
      return item(group, round, color, x, y, z, w, h, d);
    }

    function branch(group, color, from, to, radius) {
      const direction = new T.Vector3().fromArray(to).sub(new T.Vector3().fromArray(from));
      const length = direction.length();
      const middle = new T.Vector3().fromArray(from).addScaledVector(direction, 0.5);
      const mesh = item(group, radius < 0.0067 ? fiberStem : stem, color, middle.x, middle.y, middle.z,
        radius, length, radius);
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
      return mesh;
    }

    function rng(seed) {
      return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    }

    function bentBranch(group, controls, radii, palette, phase = 0) {
      const path = new T.CatmullRomCurve3(controls.map(point => new T.Vector3(...point)));
      const rows = Math.max(8, Math.ceil(path.getLength() * 15));
      const sides = 28;
      const frames = path.computeFrenetFrames(rows, false);
      const positions = [], pigment = [], coordinates = [], triangles = [];
      const dark = new T.Color(palette[0]);
      const ochre = new T.Color(palette[1]);
      const pale = new T.Color(palette[2]);
      const moss = new T.Color('#6c7551');
      const paint = new T.Color();
      const point = new T.Vector3();
      const textureHeight = Math.max(.16, path.getLength() * .78);
      const textureWidth = Math.max(.19, radii[0] * 3.21);
      for (let row = 0; row <= rows; row++) {
        const along = row / rows;
        const at = along * (radii.length - 1);
        const r = T.MathUtils.lerp(radii[Math.floor(at)], radii[Math.ceil(at)], at % 1);
        const center = path.getPointAt(along);
        for (let side = 0; side <= sides; side++) {
          const azimuth = side / sides * 2 * Math.PI;
          const thread = azimuth + .12 * Math.sin(along * 5 + phase) + along * .15;
          const strata = .60 * Math.sin(5 * thread + phase) + .26 * Math.sin(11 * thread - along * 4) +
            .15 * Math.sin(thread * 19 + along * 17);
          const scar = Math.sin(thread * 12 - along * 37 + phase + .42 * Math.cos(along * 13));
          const fiber = Math.cos(thread * 29 + along * 24 - 2 * phase) * (.5 + .5 * scar);
          const radius = r * (1 + .052 * strata + .012 * fiber + .044 * Math.cos(azimuth * 4 + along * 6));
          point.copy(center).addScaledVector(frames.normals[row], radius * Math.cos(azimuth))
            .addScaledVector(frames.binormals[row], radius * Math.sin(azimuth));
          positions.push(point.x, point.y, point.z);
          coordinates.push(side / sides * textureWidth + phase*.13, along * textureHeight + phase*.26);
          const warmth = T.MathUtils.clamp(.57 + strata * .20 + .067 * Math.cos(along * 53 + thread * 9)
            + fiber * .061, .06, .95);
          paint.copy(dark).lerp(ochre, warmth).lerp(pale, Math.max(0, .45 * scar + strata*.21 - .24) * .29);
          const rootMoss = (1 - T.MathUtils.smoothstep(point.y, .09, .77))
            * T.MathUtils.smoothstep(scar + .34 * Math.cos(thread * 2.0) + .26 * fiber, -.37, .89);
          paint.lerp(moss,rootMoss*.42);
          pigment.push(paint.r, paint.g, paint.b);
          if (row < rows && side < sides) {
            const index = row * (sides + 1) + side;
            triangles.push(index, index + 1, index + sides + 1,
              index + 1, index + sides + 2, index + sides + 1);
          }
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(pigment, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(coordinates, 2));
      geometry.setIndex(triangles);
      geometry.computeVertexNormals();
      group.add(new T.Mesh(geometry, bark));
    }

    function leaf(group, color, x, y, z, length, width, rotation, type = 'sedge') {
      const key = `${type} ${color}`;
      if (!leafMaterials.has(key)) {
        leafMaterials.set(key, type !== 'sedge' ? window.makeMeadowTreeMaterial(T,color) : new T.MeshStandardMaterial({
          color, side: T.DoubleSide, vertexColors: true, roughness: 0.86,
        }));
      }
      const geometry = type === 'willow' ? willowLeaf : type === 'broad' ? broadLeaf : leafBlade;
      const blade = new T.Mesh(geometry, leafMaterials.get(key));
      blade.position.set(x, y, z);
      blade.scale.set(width, length, length);
      blade.rotation.set(...rotation);
      group.add(blade);
    }

    const agedSurfaces = new Map();
    let timberGrain;
    function agedWood(source) {
      if (agedSurfaces.has(source.id)) return agedSurfaces.get(source.id);
      if (!timberGrain) {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 192;
        const brush = canvas.getContext('2d');
        const random = rng(58);
        brush.fillStyle = '#e7e1d7';
        brush.fillRect(0, 0, 128, 192);
        for (let i = 0; i < 390; i++) {
          const x = random() * 128;
          const y = random() * 249 - 34;
          const bend = random() * 3.8;
          const length = 9 + random() ** 2 * 155;
          brush.strokeStyle = i % 4 === 0 ? 'rgba(255,247,223,.39)' : 'rgba(86,66,47,.23)';
          brush.lineWidth = 0.19 + random() * 0.77;
          brush.beginPath();
          brush.moveTo(x, y);
          brush.bezierCurveTo(x + bend, y + length * 0.3, x - bend, y + length * 0.35, x, y + length);
          brush.stroke();
        }
        for (const [x, y, width, lean] of [[27, 45, 1, -0.1], [82, 138, 0.75, 0.12], [117, 81, 0.51, -0.18]]) {
          for (let ring = 1; ring < 8; ring++) {
            brush.strokeStyle = ring % 3 === 0 ? 'rgba(252,245,215,.26)' : 'rgba(75,56,40,.25)';
            brush.lineWidth = 0.52 + 0.12 * (ring % 2);
            brush.beginPath();
            const narrow = width * (0.6 + ring * 0.67);
            const taper = 1.5 + ring * ring * 0.59;
            brush.moveTo(x + taper * lean, y - taper);
            brush.bezierCurveTo(x + narrow, y - taper * 0.24, x + narrow * 0.88, y + taper * 0.41,
              x + taper * lean * 0.66, y + taper);
            brush.bezierCurveTo(x - narrow * 0.62, y + taper * 0.34, x - narrow * 0.84,
              y - taper * 0.29, x + taper * lean, y - taper);
            brush.stroke();
          }
        }
        timberGrain = new T.CanvasTexture(canvas);
        timberGrain.colorSpace = T.SRGBColorSpace;
        timberGrain.wrapS = timberGrain.wrapT = T.RepeatWrapping;
      }
      const plank = surfaces.plank;
      const material = new T.MeshStandardMaterial({
        color: source.color,
        map: timberGrain,
        normalMap: plank?.normalMap ?? null, roughnessMap: plank?.roughnessMap ?? null,
        normalScale: new T.Vector2(0.34, 0.34),
        bumpMap: plank?.normalMap ? null : timberGrain,
        bumpScale: 0.012, roughness: 0.94,
      });
      material.userData.timber = true;
      agedSurfaces.set(source.id, material);
      return material;
    }

    const coops = [
      {body: '#e0cb99', board: '#d7bd86', trim: '#f3e5bc', roof: '#80513d', roofLine: '#9d694e'},
      {body: '#b96d54', board: '#aa5f47', trim: '#e7c799', roof: '#6b5e53', roofLine: '#837360'},
      {body: '#969b77', board: '#848b6a', trim: '#ddd6ac', roof: '#5a685d', roofLine: '#738273'},
      {body: '#a1a3a1', board: '#8b938e', trim: '#f0dec0', roof: '#87694f', roofLine: '#a18460'},
    ];

    function coop(group, stop, variant) {
      const house = new T.Group();
      house.position.set(stop.side * 5.72, 0, stop.z);
      house.rotation.y = -stop.side * Math.PI / 2;
      group.add(house);
      const p = coops[variant % coops.length];
      const plank = index => index % 3 === 1 ? p.board : p.body;
      const timber = '#7c5a3b';
      const shadowWood = '#68533e';
      box(house, timber, 0, 0.32, 0, 2.45, 0.20, 1.85);
      box(house, '#927044', 0, 0.43, 0.02, 2.20, 0.065, 1.67);
      for (const x of [-1.03, 1.03]) {
        for (const z of [-0.71, 0.71]) {
          const foot = box(house, shadowWood, x, 0.17, z, 0.17, 0.33, 0.17);
          foot.rotation.y = 0.14 * Math.sign(x * z);
          box(house, '#8c8066', x, 0.045, z, 0.28, 0.085, 0.28);
        }
      }
      for (let i = 0; i < 14; i++) {
        const x = -1.12 + i * 0.173;
        box(house, plank(i), x, 1.10, -0.858, 0.168, 1.40, 0.09);
        if (Math.abs(x) > 0.47) {
          box(house, plank(i + 1), x, 1.11, 0.858, 0.168, 1.42, 0.085);
        } else {
          box(house, plank(i), x, 1.63, 0.858, 0.167, 0.38, 0.092);
        }
        const crest = 2.42 - 0.51 * Math.abs(x);
        const height = crest - 1.80;
        if (height > 0.02) {
          for (const end of [-1, 1]) {
            box(house, plank(i + 2), x, 1.80 + height / 2, 0.858 * end, 0.167, height, 0.09);
          }
        }
      }
      for (const x of [-1.18, 1.18]) {
        for (let i = 0; i < 11; i++) {
          box(house, plank(i), x, 1.10, -0.80 + i * 0.16, 0.09, 1.40, 0.155);
        }
        for (const z of [-0.885, 0.885]) {
          box(house, p.trim, x, 1.105, z, 0.11, 1.45, 0.13);
        }
        box(house, p.trim, x, 1.73, 0, 0.11, 0.09, 1.79);
      }
      for (const z of [-0.912, 0.912]) {
        box(house, p.trim, 0, 1.767, z, 2.42, 0.09, 0.10);
      }
      for (const x of [-0.46, 0.46]) {
        box(house, p.trim, x, 0.956, 0.932, 0.12, 1.03, 0.11);
      }
      box(house, p.trim, 0, 1.463, 0.932, 1.02, 0.14, 0.11);
      box(house, timber, 0, 0.43, 0.955, 1.01, 0.09, 0.20);
      const rampPitch = 0.36;
      const ramp = box(house, '#a98657', 0, 0.225, 1.42, 0.63, 0.073, 1.04);
      ramp.rotation.x = rampPitch;
      for (let i = 0; i < 8; i++) {
        const z = 0.982 + 0.123 * i;
        const y = 0.225 - (z - 1.42) * Math.tan(rampPitch) + 0.048;
        const tread = box(house, timber, 0, y, z, 0.65, 0.027, 0.048);
        tread.rotation.x = rampPitch;
      }

      const roofPitch = Math.atan(0.51);
      const ridgeY = 2.474;
      for (const direction of [-1, 1]) {
        const deck = box(house, p.roof, 0.70 * direction, ridgeY - 0.355, 0, 1.57, 0.115, 2.14);
        deck.rotation.z = -direction * roofPitch;
        for (let i = 0; i < 8; i++) {
          const x = 0.13 + i * 0.172;
          const batten = box(house, p.roofLine, x * direction, ridgeY - 0.51 * x + 0.059,
            0, 0.041, 0.040, 2.16);
          batten.rotation.z = -direction * roofPitch;
        }
        for (const front of [-1, 1]) {
          const edge = box(house, p.trim, 0.695 * direction, ridgeY - 0.367, 1.066 * front,
            1.56, 0.112, 0.07);
          edge.rotation.z = -direction * roofPitch;
        }
      }
      box(house, p.roofLine, 0, ridgeY + 0.058, 0, 0.123, 0.085, 2.20);
      box(house, shadowWood, 0, 1.994, 0.912, 0.60, 0.274, 0.045);
      for (let slot = 0; slot < 4; slot++) {
        box(house, p.trim, 0, 1.900 + slot * 0.062, 0.948, 0.662, 0.025, 0.043);
      }
      for (const [x, y] of [[-0.78, 1.21], [0.83, 1.21]]) {
        box(house, p.trim, x, y, 0.909, 0.41, 0.39, 0.077);
        box(house, '#4b584e', x, y, 0.952, 0.307, 0.29, 0.022);
        box(house, '#768475', x, y + 0.075, 0.967, 0.271, 0.078, 0.012);
        box(house, timber, x, y - 0.198, 0.957, 0.47, 0.038, 0.14);
      }
      for (const side of [-1, 1]) {
        for (const y of [0.54, 1.40]) {
          const peg = oval(house, '#614633', 0.457 * side, y, 0.997, 0.020, 0.021, 0.007);
          peg.rotation.z = y;
        }
      }
      house.traverse(piece => {
        if (piece.geometry === unitBox || piece.geometry === edgedBox) {
          piece.material = agedWood(piece.material);
        }
      });
    }

    const eggTexture = new Map();
    const pores = new Uint8Array(64 * 64 * 4);
    const shellRandom = rng(143);
    for (let i = 0; i < pores.length; i += 4) {
      const pore = 123 + shellRandom() * 20 - (shellRandom() > 0.84 ? 38 : 0);
      pores[i] = pores[i + 1] = pores[i + 2] = pore;
      pores[i + 3] = 255;
    }
    const eggshellGrain = new T.DataTexture(pores, 64, 64);
    eggshellGrain.wrapS = eggshellGrain.wrapT = T.RepeatWrapping;
    eggshellGrain.repeat.set(3, 2);
    eggshellGrain.magFilter = T.LinearFilter;
    eggshellGrain.minFilter = T.LinearMipmapLinearFilter;
    eggshellGrain.generateMipmaps = true;
    eggshellGrain.needsUpdate = true;

    function shellTexture(entry) {
      if (eggTexture.has(entry.id)) return eggTexture.get(entry.id);
      const random = rng([...entry.id].reduce((seed, letter) => seed * 31 + letter.charCodeAt(0), 19));
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      const brush = canvas.getContext('2d');
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.wrapS = T.RepeatWrapping;
      brush.fillStyle = entry.hex;
      brush.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 2400; i++) {
        const radius = 0.19 + random() * 0.56;
        brush.fillStyle = i % 2 ? 'rgba(255,255,242,0.20)' : 'rgba(74,52,39,0.16)';
        brush.beginPath();
        brush.arc(random() * 256, random() * 128, radius, 0, 2 * Math.PI);
        brush.fill();
      }
      if (entry.pattern === 'Mottled') {
        const blotches = ['#573c2a', '#715039', '#8a6847', '#ae8f65'];
        for (let i = 0; i < 120; i++) {
          const x = random() * 256;
          const y = 6 + random() * 117;
          const radius = 1 + random() ** 2 * 6;
          const contour = Array.from({length: 9}, (_, step) => {
            const angle = 2 * Math.PI * step / 9;
            const r = radius * (0.5 + random() * 0.74);
            return [Math.cos(angle) * r, Math.sin(angle) * r * 0.81];
          });
          brush.fillStyle = blotches[i % blotches.length];
          for (const repeat of [-256, 0, 256]) {
            brush.beginPath();
            for (let step = 0; step < contour.length; step++) {
              const [dx, dy] = contour[step];
              const px = x + repeat + dx;
              const py = y + dy;
              if (step) brush.lineTo(px, py);
              else brush.moveTo(px, py);
            }
            brush.closePath();
            brush.fill();
          }
        }
      }
      eggTexture.set(entry.id, map);
      return map;
    }

    function egg(group, entry, x, y, z, rotation) {
      const scale = {Goose: 1.3, Duck: 1.12, Quail: 0.83, Parrot: 0.73, Myna: 0.79}[entry.bird] ?? 1;
      const shell = new T.Mesh(eggGeometry, new T.MeshStandardMaterial({
        map: shellTexture(entry), bumpMap: eggshellGrain, bumpScale: 0.0065, roughness: 0.72,
      }));
      shell.name = 'meadow_egg_' + entry.id;
      shell.userData.eggId = entry.id;
      shell.scale.setScalar(0.185 * scale);
      shell.rotation.set(0.18, rotation, -0.43);
      shell.position.set(x, y + 0.15 * scale, z);
      shell.castShadow = true;
      shell.receiveShadow = true;
      group.add(shell);
    }

    const straw = ['#6b5136', '#84623e', '#a17a4d', '#b28c58', '#c39d68', '#ccb383', '#aa9872']
      .map(value => new T.Color(value));

    function nest(group, eggs, x, y, z, seed, radius = 0.39) {
      const random = rng(seed);
      const points = [], tones = [], indices = [];
      const tint = new T.Color();
      const phase = random() * 6.283;
      function profile(angle) {
        return 1 + .091 * Math.sin(angle * 2 + phase) + .071 * Math.cos(angle * 3 - phase) + .028 * Math.sin(angle * 7 + phase);
      }
      function polar(theta, distance, height) {
        const span = distance * radius * profile(theta);
        return new T.Vector3(x + Math.cos(theta) * span, y + height * radius, z + Math.sin(theta) * span * .89);
      }
      const rings = [[.14,.015],[.42,.025],[.63,.118],[.75,.284],[.82,.380],[.89,.369],[.91,.282],[.83,.13],[.63,.029]];
      const sectors = 44;
      const center = polar(0,0,.014);
      points.push(...center);
      tones.push(...straw[0]);
      rings.forEach(([distance, height], row) => {
        for (let sector = 0; sector < sectors; sector++) {
          const angle = sector * 2 * Math.PI / sectors;
          const uneven = (.026 * Math.sin(4 * angle + phase) + .033 * Math.sin(2 * angle + phase)) * distance;
          points.push(...polar(angle, distance + .017 * Math.sin(9 * angle + row), height + uneven));
          tint.copy(straw[row < 4 ? 0 : 1]).lerp(straw[3], random() * .38);
          tones.push(...tint);
          const node = 1 + row * sectors + sector;
          const next = 1 + row * sectors + (sector + 1) % sectors;
          if (row === 0) indices.push(0, next, node);
          else indices.push(node - sectors, next - sectors, next, node - sectors, next, node);
        }
      });

      function fiber(path, thickness, color) {
        const curve = new T.CatmullRomCurve3(path);
        const rows = 8, sides = 5;
        const frame = curve.computeFrenetFrames(rows, false);
        const base = points.length / 3;
        for (let row = 0; row <= rows; row++) {
          const u = row / rows;
          const vertex = curve.getPointAt(u);
          const taper = thickness * (.35 + .65 * Math.sin(Math.PI * u) ** .37);
          for (let j = 0; j < sides; j++) {
            const angle = j * 2 * Math.PI / sides;
            const p = vertex.clone().addScaledVector(frame.normals[row], taper * Math.cos(angle))
              .addScaledVector(frame.binormals[row], taper * Math.sin(angle));
            points.push(...p);
            tint.copy(color).multiplyScalar(.86 + .22 * Math.cos(angle) ** 2 + .057 * Math.sin(u * 39 + base));
            tones.push(...tint);
            if (row < rows) {
              const a = base + row * sides + j;
              const b = base + row * sides + (j + 1) % sides;
              indices.push(a,b,b+sides,a,b+sides,a+sides);
            }
          }
        }
      }

      for (let i = 0; i < 142; i++) {
        const angle = random() * Math.PI * 2;
        const turn = (i % 7 === 0 ? -1 : 1) * (.57 + random() * 1.42);
        const ridge = i % 4 !== 0;
        const h = ridge ? .14 + random() * .30 : .05 + random() * .20;
        const wobble = .08 + random() * .14;
        const sample = Array.from({length: 6}, (_, p) => {
          const u = p / 5;
          const radial = ridge ? .92 + .077 * Math.sin(3.8 * u + i) + .071 * Math.sin(h * 7) : .67 + .24 * u;
          return polar(angle + u * turn, radial + .06 * Math.sin(u * 7 * Math.PI + i) + (p === 5 ? wobble * .55 : 0),
            h + .06 * Math.sin(u * 6.3 + i) + .035 * u);
        });
        const palette = ridge ? 1 + Math.floor(random() * 5) : Math.floor(random() * 5);
        fiber(sample, (.008 + random() * .014) * radius, straw[palette]);
      }
      for (let i = 0; i < 68; i++) {
        const angle = random() * Math.PI * 2;
        const from = .52 + random() * .36;
        const to = .16 + random() * .71;
        fiber([polar(angle, from, .09 + from ** 3 * .33),
          polar(angle + .58 + random(), (from + to) * .39, .034 + .11 * to),
          polar(angle + 1.53 + random() * .65, to, .06 + to ** 3 * .36)],
          (.003 + random() * .009) * radius, straw[2 + i % 5]);
      }
      const weave = new T.BufferGeometry();
      weave.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      weave.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
      weave.setIndex(indices);
      weave.computeVertexNormals();
      const cup = new T.Mesh(weave, nestSurface);
      cup.name = 'Woven nest cup';
      group.add(cup);
      eggs.forEach((entry, index) => {
        egg(meadow, entry, x + (index - (eggs.length - 1) / 2) * 0.24, y + 0.045,
          z + (index % 2 === 0 ? -0.042 : 0.065), index * 1.71 + seed * 0.17);
      });
    }

    function coopNest(group, entry, stop, index) {
      const x = stop.side * 3.54;
      const z = stop.z + (index === 0 ? -0.72 : 0.72);
      const wood = '#8c6748';
      box(group, '#af8b5b', x, 0.105, z, 0.76, 0.068, 0.76);
      for (const dx of [-0.30, 0.30]) {
        for (const dz of [-0.29, 0.29]) {
          box(group, wood, x + dx, 0.052, z + dz, 0.09, 0.10, 0.09);
        }
      }
      box(group, wood, x + stop.side * 0.34, 0.167, z, 0.07, 0.15, 0.76);
      box(group, wood, x, 0.153, z - 0.348, 0.74, 0.11, 0.067);
      box(group, wood, x, 0.153, z + 0.348, 0.74, 0.11, 0.067);
      nest(group, [entry], x, 0.16, z, 21 + index * 61 + Math.round(-stop.z), 0.309);
    }

    function nestingTree(group, stop) {
      const side = stop.side;
      const z = stop.z;
      const world = ([x, y, dz]) => [side * x, y, z + dz];
      const narrow = stop.kind === 'budgerigar';
      const wood = narrow ? ['#665e52', '#a49a85', '#beb29e'] : ['#544c3f', '#978a71', '#b1a288'];
      const leafColors = narrow ? ['#54735f', '#6f8f76', '#92ad91', '#7a977a']
        : ['#566f45', '#758d55', '#95a769', '#aab983'];
      const trunk = [[5.12, -.025, -0.04], [5.05, 0.47, -0.10], [5.17, 1.33, 0.033],
        [5.32, 2.11, 0.22], [5.43, 2.78, 0.28], [5.54, 3.46, 0.22],
        [5.75, 4.11, 0.03]];
      const branchCurve = (points, radii, phase) => bentBranch(group, points.map(world), radii, wood, phase);
      branchCurve(trunk, [.37,.265,.204,.153,.108,.064,.010], .21);
      const roots = [[5.91, 0.01, 0.17], [4.40, 0.018, -0.47], [5.44, 0.018, 0.89], [4.62, 0.01, 0.66], [5.40,.002,-.70]];
      roots.forEach(([x, y, dz], index) => branchCurve([
        [5.09, 0.40, -0.07], [5.10 + (x - 5.10) * 0.55, 0.135, dz * 0.45], [x, y, dz],
      ], [0.142, 0.092, 0.013], index * 0.63));
      branchCurve([[5.20, 1.48, 0.05], [4.79, 1.29, 0.37], [4.28, 1.15, 0.30],
        [3.78, 1.07, 0.39], [3.49, 1.13, 0.49]], [0.193, 0.130, 0.103, 0.081, 0.018], 1.49);
      branchCurve([[4.93, 1.36, 0.27], [4.69, 1.14, -0.21], [4.31, 1.03, -0.49],
        [4.03, 1.045, -0.69], [3.92, 1.13, -0.77]], [0.129, 0.095, 0.082, 0.048, 0.015], 1.97);
      const crown = [
        {fork: [5.33, 2.18, 0.37], bud: [4.28, 3.64, 0.04], spread: -0.87},
        {fork: [5.25, 2.73, 0.51], bud: [5.13, 4.11, 0.80], spread: 0.63},
        {fork: [5.26, 2.57, 0.47], bud: [6.26, 3.56, 0.95], spread: -0.53},
        {fork: [5.48, 3.37, 0.22], bud: [6.23, 4.26, 0.18], spread: 0.77},
        {fork: [5.18, 2.81, 0.33], bud: [4.74, 3.89, -0.96], spread: -0.86},
        {fork: [5.39, 2.47, 0.35], bud: [6.32, 3.27, -0.88], spread: 0.87},
        {fork: [4.75, 1.28, 0.34], bud: [4.53, 2.47, 1.27], spread: 0.47},
      ];
      const random = rng(Math.round(-z * 100));
      crown.forEach(({fork, bud, spread}, number) => {
        const branchMid = [(fork[0] + bud[0]) / 2 - spread * 0.21, (fork[1] + bud[1]) / 2 - 0.16,
          (fork[2] + bud[2]) / 2 - 0.24];
        branchCurve([fork, branchMid, bud], [number === 0 ? 0.146 : 0.115, 0.063, 0.018], number * 0.44);
        for (let spray = 0; spray < 8; spray++) {
          const phi = spray * 2.399 + number * 0.51;
          const seed = [bud[0] + Math.sin(phi) * 0.07, bud[1] - 0.28 + spray * 0.048,
            bud[2] + Math.cos(phi) * 0.09];
          const reach = .48 + .35 * random();
          const tip = [seed[0] + reach * Math.sin(phi), seed[1] + (spray % 2 ? 0.39 : -0.08),
            seed[2] + reach * Math.cos(phi)];
          const a = world(seed);
          const b = world(tip);
          branchCurve([seed, [(seed[0]+tip[0])*.5,(seed[1]+tip[1])*.5+.13,(seed[2]+tip[2])*.5],tip],
            [.029,.017,.002], phi);
          for (let i = 0; i < 14; i++) {
            const u = (i + 2) / 16;
            const handed = i % 2 ? 1 : -1;
            const size = (.105 + random() * .143) * (1.12 - u * .36);
            const leafX = T.MathUtils.lerp(a[0], b[0], u) + Math.cos(phi) * handed * (0.06 + size * 0.25);
            const leafY = T.MathUtils.lerp(a[1], b[1], u) + Math.sin(Math.PI * u) * .115
              - (narrow ? 0.065 + random() * 0.084 : 0.03);
            const leafZ = T.MathUtils.lerp(a[2], b[2], u) - Math.sin(phi) * handed * size * 0.34;
            const width = size * (narrow ? .63 + random() * .23 : .79 + random() * .25);
            leaf(group, leafColors[(spray + i) % leafColors.length], leafX, leafY, leafZ, size, width,
              [-.77+(random() - .5) * 1.30, phi + random() * .57, handed * (.4 + random() * .92)],
              narrow ? 'willow' : 'broad');
          }
        }
      });
      for (let i = 0; i < 22; i++) {
        const angle = random() * 2 * Math.PI;
        const r = 0.27 + random() * 0.59;
        const x = world(trunk[0])[0] + r * Math.cos(angle);
        const rz = z + r * Math.sin(angle);
        const y = 0.13 + random() * 0.27;
        leaf(group, leafColors[i % leafColors.length], x, y * 0.5, rz, y, 0.04 + random() * 0.065,
          [(random() - 0.5) * 0.48, angle, (random() - 0.5) * 0.68]);
      }
      nest(group, stop.entries, side * 3.75, 1.12, z + 0.36, 971 + Math.round(-z), 0.36);
    }

    function pondBasin(group, centerX, centerZ, scale) {
      const positions = [centerX, waterSurface.waterLevel, centerZ];
      const depthUV = [0, 0];
      const colors = [];
      const indices = [];
      const sectors = 72;
      const layers = [
        [0.31, .096, '#526f60'], [0.62, .096, '#6a907d'],
        [0.82, .096, '#849e81'], [1.0, .096, '#9a9b76'],
        [1.065, .042, '#655d44'], [1.15, .005, '#70784e'],
      ];
      const deep = new T.Color('#426c62');
      const light = new T.Color('#c3bb93');
      const paint = new T.Color();
      colors.push(deep.r, deep.g, deep.b);
      for (let ring = 0; ring < layers.length; ring++) {
        const [radius, y, tint] = layers[ring];
        const color = new T.Color(tint);
        for (let step = 0; step < sectors; step++) {
          const angle = 2 * Math.PI * step / sectors;
          const edge = 1 + 0.091 * Math.sin(3 * angle + 0.32) + 0.052 * Math.cos(5 * angle - 1.30)
            + 0.071 * Math.sin(2 * angle + 0.44);
          const span = edge * radius * scale;
          positions.push(centerX + 1.52 * span * Math.cos(angle), y,
            centerZ + 2.00 * span * Math.sin(angle));
          depthUV.push(radius, 0);
          paint.copy(color).lerp(light, 0.081 + 0.074 * Math.sin(5 * angle + ring * 2.14)
            + 0.036 * Math.cos(angle * 13));
          colors.push(paint.r, paint.g, paint.b);
          const a = 1 + ring * sectors + step;
          const b = 1 + ring * sectors + (step + 1) % sectors;
          if (ring === 0) indices.push(0, b, a);
          else {
            const prev = a - sectors, next = b - sectors;
            indices.push(prev, next, b, prev, b, a);
          }
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(depthUV, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const basin = new T.Mesh(geometry, pondPaint);
      basin.name = 'Pond water';
      group.add(basin);
    }

    function water(group, stop) {
      const centerX = stop.side * 5.90;
      const centerZ = stop.z - 0.58;
      const size = stop.kind === 'goose' ? 0.77 : 1;
      pondBasin(group, centerX, centerZ, size);
      const random = rng(Math.round(-stop.z * 10));
      for (let patch = 0; patch < 16; patch++) {
        const angle = 2 * Math.PI * (patch / 16 + (random() - 0.5) * 0.07);
        const edge = 1 + 0.091 * Math.sin(3 * angle + 0.32) + 0.052 * Math.cos(5 * angle - 1.30)
          + 0.071 * Math.sin(2 * angle + 0.44);
        const x = centerX + 1.58 * size * edge * Math.cos(angle);
        const z = centerZ + 2.06 * size * edge * Math.sin(angle);
        for (let pebble = 0; pebble < 2 + (patch % 3); pebble++) {
          const scale = 0.04 + random() ** 2 * 0.18;
          const stone = new T.Mesh(shoreRocks[(patch + pebble) % shoreRocks.length],
            scale > 0.11 ? weatheredRock : rockPaint);
          stone.position.set(
            x + (random() - 0.5) * 0.36, 0.055 + random() * 0.033, z + (random() - 0.5) * 0.43,
          );
          stone.scale.set(scale * (1.2 + random()), scale * (0.38 + random() * 0.51), scale * (0.8 + random()));
          stone.rotation.set(random() * 0.52, random() * 3.14, random() * 0.58);
          group.add(stone);
        }
        if ((Math.sign(Math.cos(angle)) !== stop.side && patch % 4 !== 0) || patch % 3 === 1) continue;
        for (let sedge = 0; sedge < 10; sedge++) {
          const rootX = x + (random() - 0.5) * 0.40;
          const rootZ = z + (random() - 0.5) * 0.38;
          const height = 0.09 + random() ** 1.3 * (sedge > 5 ? .57 : .35);
          const sway = (random() - 0.5) * 1.26;
          leaf(group, ['#9b9e62', '#687d54', '#80894e'][sedge % 3], rootX, 0.07 + height * 0.47,
            rootZ, height, 0.020 + random() * 0.031, [sway * 0.48, angle + sedge * 1.07, sway]);
          if (sedge === 6 && patch % 2 === 0) {
            const top = [rootX + sway * 0.13, height + 0.12, rootZ + sway * 0.04];
            branch(group, '#85865a', [rootX, 0.05, rootZ], top, 0.012);
            oval(group, '#725937', top[0], top[1] + 0.046, top[2], 0.023, 0.078, 0.019);
          }
        }
      }
    }

    function groundNest(group, stop) {
      if (stop.kind === 'quail') {
        const x = stop.side * 3.47;
        const z = stop.z + 0.54;
        for (let j = 0; j < 10; j++) {
          const angle = 2 * Math.PI * j / 10;
          const wx = x + 0.56 * Math.cos(angle);
          const wz = z + 0.43 * Math.sin(angle);
          if (j > 2 || stop.side < 0) {
            branch(group, j % 2 ? '#9b966c' : '#777b50', [wx, 0.02, wz],
              [wx + 0.15 * Math.cos(angle), 0.19 + j % 2 * 0.08, wz + 0.11 * Math.sin(angle)], 0.013);
          }
        }
        nest(group, stop.entries, x, 0.05, z, 16, 0.32);
        return;
      }
      water(group, stop);
      stop.entries.forEach((entry, index) => {
        const z = stop.z + (stop.entries.length === 1 ? 0.65 : index === 0 ? -0.65 : 0.78);
        const x = stop.side * 3.49;
        nest(group, [entry], x, 0.073, z, 44 + 21 * index, stop.kind === 'goose' ? 0.42 : 0.35);
      });
    }

    function bake(parts) {
      const surfaceGroups = new Map();
      parts.updateMatrixWorld(true);
      parts.traverse(child => {
        if (!child.isMesh) return;
        const {material: surface, geometry, matrixWorld} = child;
        const key = surface.id;
        if (!surfaceGroups.has(key)) surfaceGroups.set(key, {surface, sources: []});
        surfaceGroups.get(key).sources.push({geometry, matrixWorld, name: child.name});
      });
      for (const {surface, sources} of surfaceGroups.values()) {
        const size = sources.reduce((total, {geometry}) => total + geometry.attributes.position.count, 0);
        const elementCount = sources.reduce((total, {geometry}) =>
          total + (geometry.index?.count ?? geometry.attributes.position.count), 0);
        const positions = new Float32Array(size * 3);
        const normals = new Float32Array(size * 3);
        const indices = size > 65535 ? new Uint32Array(elementCount) : new Uint16Array(elementCount);
        const paint = surface.vertexColors ? new Float32Array(size * 3) : null;
        const uv = surface.map || surface.normalMap || surface.roughnessMap || surface.userData.woodlandLeaf || surface === pondPaint
          ? new Float32Array(size * 2) : null;
        const matrix = new T.Matrix3();
        const point = new T.Vector3();
        const normal = new T.Vector3();
        let pointStart = 0;
        let elementStart = 0;
        for (const {geometry, matrixWorld} of sources) {
          const {position, normal: direction} = geometry.attributes;
          const {color, uv: texel} = geometry.attributes;
          matrix.getNormalMatrix(matrixWorld);
          const wood = surface.userData.timber;
          const sampleOffset = wood ? T.MathUtils.euclideanModulo(
            matrixWorld.elements[12] * 4.21 + matrixWorld.elements[14] * 7.89, 1) * 0.26 : 0;
          for (let vertex = 0; vertex < position.count; vertex++) {
            const offset = (pointStart + vertex) * 3;
            point.fromBufferAttribute(position, vertex).applyMatrix4(matrixWorld).toArray(positions, offset);
            normal.fromBufferAttribute(direction, vertex).applyNormalMatrix(matrix).toArray(normals, offset);
            if (paint) {
              paint[offset] = color.getX(vertex);
              paint[offset + 1] = color.getY(vertex);
              paint[offset + 2] = color.getZ(vertex);
            }
            if (uv) {
              const uvOffset = (pointStart + vertex) * 2;
              uv[uvOffset] = texel.getX(vertex) + sampleOffset;
              uv[uvOffset + 1] = texel.getY(vertex);
            }
          }
          for (let input = 0; input < (geometry.index?.count ?? position.count); input++) {
            const vertex = geometry.index ? geometry.index.getX(input) : input;
            indices[elementStart++] = pointStart + vertex;
          }
          pointStart += position.count;
        }
        const merged = new T.BufferGeometry();
        merged.setAttribute('position', new T.BufferAttribute(positions, 3));
        merged.setAttribute('normal', new T.BufferAttribute(normals, 3));
        if (paint) merged.setAttribute('color', new T.BufferAttribute(paint, 3));
        if (uv) merged.setAttribute('uv', new T.BufferAttribute(uv, 2));
        merged.setIndex(new T.BufferAttribute(indices, 1));
        const mesh = new T.Mesh(merged, surface);
        mesh.name = sources[0].name || surface.name;
        mesh.castShadow = surface !== pondPaint;
        mesh.receiveShadow = true;
        meadow.add(mesh);
      }
    }

    let coopIndex = 0;
    for (const stop of stops) {
      const parts = new T.Group();
      if (stop.kind === 'coop') {
        coop(parts, stop, coopIndex++);
        stop.entries.forEach((entry, index) => coopNest(parts, entry, stop, index));
      } else if (stop.kind === 'budgerigar' || stop.kind === 'myna') {
        nestingTree(parts, stop);
      } else {
        groundNest(parts, stop);
      }
      bake(parts);
    }
    return meadow;
  };
})();
