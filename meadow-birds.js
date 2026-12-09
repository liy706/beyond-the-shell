(() => {
  'use strict';

  const coats = {
    leghorn: {body:0xf3e9d8, breast:0xfff7ea, neck:0xfff4df, head:0xf4eee3, wing:0xe2d6bd, edges:0xf3e6ce, tail:0xeddfc7, leg:0xd39b45, bill:0xddae52, comb:0xaf4735},
    plymouth: {body:0x89918e, breast:0xb6b7ad, neck:0x939a96, head:0x767e79, wing:0x555d59, edges:0xd7d6c8, tail:0x5e665f, leg:0xd1a454, bill:0xdcb46c, comb:0xa34138, markings:'barred'},
    rhode: {body:0x9c4e36, breast:0xaa5739, neck:0xc87545, head:0xa34f34, wing:0x7e3c2c, edges:0xb96c42, tail:0x343f36, leg:0xc19955, bill:0xd4a260, comb:0x9a3431},
    marans: {body:0x373e3a, breast:0x475047, neck:0x9c5033, head:0x595047, wing:0x303a37, edges:0x525e52, tail:0x283a34, leg:0x8c7d70, bill:0xa29273, comb:0x973e35, booted:true},
    orpington: {body:0xc99c63, breast:0xe6bd86, neck:0xe5b879, head:0xd9a970, wing:0xb88958, edges:0xe2b77d, tail:0xc79965, leg:0xb49069, bill:0xdabc80, comb:0xb24c3a, plush:true},
    araucana: {body:0x615d62, breast:0x9c8580, neck:0xb38d75, head:0x777277, wing:0x55535e, edges:0x928288, tail:0x55535e, leg:0x788273, bill:0xaba887, comb:0x9b5442, tufted:true},
    ameraucana: {body:0x697480, breast:0x8a969d, neck:0x6c7584, head:0x65717d, wing:0x4e5a69, edges:0x83919a, tail:0x485762, leg:0x707b83, bill:0xa2a59d, comb:0x9b534a, muffed:true},
    easter: {body:0xbb8964, breast:0xd0ab88, neck:0xba8857, head:0x726b5a, wing:0x8f694f, edges:0xcbac7f, tail:0x565849, leg:0x7b8760, bill:0xb7a46f, comb:0xa85647, muffed:true},
    runner: {body:0xae8462, breast:0xd7ae83, neck:0xc79d78, head:0x9e765c, wing:0x957351, edges:0xc79b6b, tail:0x8f7055, leg:0xca8c51, bill:0xc5a781},
    cayuga: {body:0x2d4a42, breast:0x3b554b, neck:0x27443d, head:0x203c32, wing:0x2d4f45, edges:0x4c6a54, tail:0x223e35, leg:0x676957, bill:0x43483d},
    goose: {body:0xd4cbbd, breast:0xf0e8da, neck:0xe8dfd1, head:0xeee7dc, wing:0xb0a797, edges:0xd9ceba, tail:0xc4b9a9, leg:0xce874f, bill:0xd18d50},
    quail: {body:0xa47b55, breast:0xd1aa7e, neck:0xcba982, head:0x977452, wing:0x79563f, edges:0xd0aa79, tail:0x6d5140, leg:0xb08a71, bill:0xba9b79, markings:'spotted'},
    budgerigar: {body:0x8f9b47, breast:0xb5ae4e, neck:0xc6b755, head:0xdfc867, wing:0x526448, edges:0xa1a95a, tail:0x455f55, leg:0xa49382, bill:0xc3ae82, markings:'ripples'},
    myna: {body:0x444b50, breast:0x626464, neck:0x353d44, head:0x2c333a, wing:0x383f46, edges:0x717d81, tail:0x2f363f, leg:0xc69440, bill:0xe1ab43},
  };

  const silhouettes = {
    Chicken: {body:[0,0.56,-0.05,0.286,0.307,0.426], head:[0,1.016,0.25,0.119,0.139,0.148], neck:[[0,0.57,0.165,0.218],[0,0.81,0.197,0.168],[0,0.997,0.248,0.099]], footX:0.112, legY:0.39, footZ:0.009, bill:0.135},
    Runner: {body:[0,0.62,-0.085,0.219,0.352,0.331], head:[0,1.095,0.15,0.107,0.105,0.146], neck:[[0,0.64,-0.028,0.179],[0,0.91,0.063,0.119],[0,1.085,0.15,0.081]], footX:0.094, legY:0.42, footZ:0.025, bill:0.194},
    Duck: {body:[0,0.489,-0.087,0.271,0.24,0.459], head:[0,0.881,0.245,0.128,0.126,0.16], neck:[[0,0.52,0.125,0.204],[0,0.699,0.193,0.141],[0,0.857,0.241,0.095]], footX:0.115, legY:0.32, footZ:0.006, bill:0.227},
    Quail: {body:[0,0.326,-0.035,0.211,0.209,0.282], head:[0,0.57,0.175,0.087,0.102,0.111], neck:[[0,0.33,0.128,0.144],[0,0.465,0.144,0.102],[0,0.568,0.175,0.074]], footX:0.071, legY:0.21, footZ:0.008, bill:0.074},
    Goose: {body:[0,0.52,-0.155,0.337,0.248,0.567], head:[0,1.415,0.333,0.101,0.103,0.138], neck:[[0,0.48,0.145,0.205,0.236],[0,0.66,0.226,0.172,0.186],[0,0.87,0.317,0.105,0.137],[0,1.07,0.283,0.077,0.097],[0,1.265,0.262,0.066,0.076],[0,1.37,0.296,0.081,0.112],[0,1.429,0.33,0.10,0.132],[0,1.48,0.345,0.068,0.087],[0,1.513,0.344,0.004,0.006]], footX:0.135, legY:0.36, footZ:0.015, bill:0.161},
    Parrot: {body:[0,0.269,-0.02,0.127,0.181,0.159], head:[0,0.485,0.093,0.111,0.104,0.114], neck:[[0,0.27,0.034,0.113],[0,0.4,0.081,0.084],[0,0.476,0.093,0.078]], footX:0.052, legY:0.134, footZ:0.08, bill:0.058},
    Myna: {body:[0,0.316,-0.052,0.151,0.181,0.249], head:[0,0.567,0.155,0.101,0.102,0.129], neck:[[0,0.328,0.09,0.117],[0,0.463,0.131,0.1],[0,0.558,0.155,0.078]], footX:0.06, legY:0.188, footZ:0.03, bill:0.132},
  };

  let shared;
  function geometryKit(T) {
    const globe = new T.SphereGeometry(1, 20, 14);
    const small = new T.SphereGeometry(1, 12, 9);
    function sculpt(geometry, profile) {
      const vertices = geometry.getAttribute('position');
      for (let i = 0; i < vertices.count; i += 1) {
        vertices.setXYZ(i, ...profile(vertices.getX(i), vertices.getY(i), vertices.getZ(i)));
      }
      geometry.computeVertexNormals();
      return geometry;
    }
    const mantle = sculpt(new T.SphereGeometry(1, 28, 18), (x, y, z) => {
      const fullness = 0.94 + z * 0.24;
      const rump = 0.16 * Math.max(0, -z) ** 1.6;
      return [x * fullness, y * fullness + rump, z];
    });
    const cheek = sculpt(new T.SphereGeometry(1, 24, 16), (x, y, z) => {
      const brief = 1 - Math.max(0, z) * 0.24;
      return [x * brief, y * brief - z * 0.12, z];
    });
    const foldedWing = sculpt(new T.SphereGeometry(1, 20, 12), (x, y, z) => {
      const taper = 0.91 + z * 0.40;
      return [x * taper, y * taper + z * 0.29, z];
    });
    const feather = sculpt(new T.SphereGeometry(1, 11, 9), (x, y, z) => {
      const point = 1 - Math.max(-0.6, y) * 0.49;
      return [x * (1 - 0.27 * y) + 0.19 * y * y, y, z * point];
    });
    const gooseBill = sculpt(new T.SphereGeometry(1, 20, 14), (x, y, z) => [x*(1-0.35*z), y*(0.83-0.26*z)-0.13*z, z]);
    const duckBill = sculpt(new T.SphereGeometry(1, 20, 14), (x, y, z) => [x*(0.96+0.22*z), y*(0.91-0.24*z)-0.12*z, z]);
    const songBill = sculpt(new T.SphereGeometry(1, 18, 12), (x, y, z) => {
      return [x * (0.84 - z * 0.38), y * (0.78 - z * 0.37) - 0.16 * z, z];
    });
    const hook = sculpt(new T.SphereGeometry(1, 18, 12), (x, y, z) => {
      return [x * (0.90 - z * 0.31), y * (0.83 - z * 0.26) - 0.54 * Math.max(0, z) ** 1.6, z];
    });
    const web = new T.BufferGeometry();
    const webPositions = [];
    const webFaces = [];
    const footRows = [
      [0.05, 0.14, 0.56], [0.28, 0.36, 0.42], [0.63, 0.77, 0.30],
      [0.81, 0.98, 0.18], [1.00, 0.90, 0.08],
    ];
    for (const [row, [along, width, rise]] of footRows.entries()) {
      for (let step = 0; step <= 8; step += 1) {
        const across = (step - 4) / 4;
        const toes = Math.abs(across);
        const cut = row === footRows.length - 1 ? 0.07 * (1 - Math.cos(4 * Math.PI * across)) : 0;
        webPositions.push(across * width, rise + 0.10 * Math.cos(2 * Math.PI * across), along - along * toes * 0.12 - cut);
        if (row < footRows.length - 1 && step < 8) {
          const slot = row * 9 + step;
          webFaces.push(slot, slot + 9, slot + 1, slot + 1, slot + 9, slot + 10);
        }
      }
    }
    web.setAttribute('position', new T.Float32BufferAttribute(webPositions, 3));
    web.setIndex(webFaces);
    web.computeVertexNormals();
    const matte = new T.MeshStandardMaterial({vertexColors:true, roughness:0.96});
    matte.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 birdSurface;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nbirdSurface = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 birdSurface;')
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          vec2 birdGrain = vec2(birdSurface.y + .29 * birdSurface.z,
            birdSurface.x * .63 + birdSurface.z * .77) * vec2(148., 215.);
          float birdFleck = sin(birdGrain.x + .82 * sin(birdGrain.y * .27)) *
            sin(birdGrain.y + .63 * cos(birdGrain.x * .17));
          float birdCoverage = 1. - smoothstep(.45, 1.65, max(fwidth(birdGrain.x), fwidth(birdGrain.y)));
          diffuseColor.rgb *= 1. + .045 * birdFleck * birdCoverage;
        `);
    };
    return {
      globe, small, mantle, cheek, foldedWing, feather, gooseBill, duckBill, songBill, hook, web, matte,
      dowel:new T.CylinderGeometry(0.77, 1, 1, 8),
      shin:new T.CylinderGeometry(0.80, 1, 1, 12, 12),
      bill:new T.CylinderGeometry(0.055, 1, 1, 16),
      glossy:new T.MeshStandardMaterial({vertexColors:true, roughness:0.73}),
    };
  }

  function createMeadowBird(T, entry) {
    shared ??= geometryKit(T);
    const coat = coats[entry.id];
    const shape = silhouettes[entry.id === 'runner' ? 'Runner' : entry.bird];
    const flockBird = new T.Group();
    flockBird.name = `meadow-bird-${entry.id}`;
    const matte = {positions:[], normals:[], colors:[], indices:[]};
    const glossy = {positions:[], normals:[], colors:[], indices:[]};
    const identity = new T.Quaternion();
    const vertical = new T.Vector3(0, 1, 0);
    const sideAxis = new T.Vector3(1, 0, 0);
    const position = new T.Vector3();
    const normal = new T.Vector3();
    const tint = new T.Color();
    const transform = new T.Matrix4();
    const normalTransform = new T.Matrix3();
    const point = coords => new T.Vector3(...coords);

    function append(geometry, from, sizes, color, tone, orientation = identity, batch = matte) {
      transform.compose(point(from), orientation, point(sizes));
      normalTransform.getNormalMatrix(transform);
      const positions = geometry.getAttribute('position');
      const normals = geometry.getAttribute('normal');
      const baseColor = new T.Color(color);
      const offset = batch.positions.length / 3;
      for (let i = 0; i < positions.count; i += 1) {
        position.fromBufferAttribute(positions, i).applyMatrix4(transform);
        normal.fromBufferAttribute(normals, i).applyNormalMatrix(normalTransform);
        batch.positions.push(position.x, position.y, position.z);
        batch.normals.push(normal.x, normal.y, normal.z);
        tint.copy(baseColor);
        tone?.(tint, position, normal, positions.getX(i), positions.getY(i), positions.getZ(i));
        const grain = Math.sin(position.z * 51 + position.y * 82 + Math.sin(7*position.x));
        const drift = Math.sin(position.x * 14 - position.y * 12 + position.z * 17);
        tint.multiplyScalar(0.992 + 0.054 * grain * drift);
        batch.colors.push(tint.r, tint.g, tint.b);
      }
      const indices = geometry.index?.array;
      if (indices) for (const index of indices) batch.indices.push(offset + index);
      else for (let i = 0; i < positions.count; i += 1) batch.indices.push(offset + i);
    }

    function oval(center, size, color, tone, fine = false, batch = matte) {
      append(fine ? shared.small : shared.globe, center, size, color, tone, identity, batch);
    }

    function bone(a, b, radius, color, geometry = shared.dowel, depth = 1, tone) {
      const first = point(a);
      const axis = point(b).sub(first);
      const length = axis.length();
      const orientation = new T.Quaternion().setFromUnitVectors(vertical, axis.normalize());
      const center = first.addScaledVector(axis, length / 2);
      append(geometry, center.toArray(), [radius, length, radius * depth], color, tone, orientation);
    }

    function blade(a, b, width, thickness, color, surface, tone, quill = false) {
      const root = point(a);
      const axis = point(b).sub(root);
      const length = axis.length();
      axis.normalize();
      const across = surface.clone().addScaledVector(axis, -surface.dot(axis)).normalize();
      const cross = new T.Vector3().crossVectors(across, axis);
      const orientation = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, axis, cross));
      const center = root.addScaledVector(axis, length / 2);
      const pigment = quill ? (tint, vertex, normal, x, y, z) => {
        tone?.(tint, vertex, normal);
        if (x < 0.14) return;
        const rachis = 1 - T.MathUtils.smoothstep(Math.abs(z), 0.05, 0.21);
        const tip = T.MathUtils.smoothstep(y, 0.49, 1);
        tint.lerp(featherEdge, rachis * 0.26 + tip * 0.13);
      } : tone;
      append(shared.feather, center.toArray(), [thickness, length / 2, width], color, pigment, orientation);
    }

    function neck() {
      const controls = shape.neck.map(([x,y,z]) => point([x,y,z]));
      const curve = new T.CatmullRomCurve3(controls);
      const samples = 28;
      const sides = 20;
      const coords = [];
      const indices = [];
      for (let row = 0; row <= samples; row += 1) {
        const t = row / samples;
        const control = t * (controls.length - 1);
        const segment = Math.min(controls.length - 2, Math.floor(control));
        const fraction = control - segment;
        const center = curve.getPoint(t);
        const tangent = curve.getTangent(t);
        const depth = new T.Vector3().crossVectors(sideAxis, tangent).normalize();
        const prev = shape.neck[segment];
        const next = shape.neck[segment + 1];
        const radius = T.MathUtils.lerp(prev[3], next[3], fraction);
        const depthRadius = T.MathUtils.lerp(prev[4] ?? prev[3], next[4] ?? next[3], fraction);
        for (let i = 0; i <= sides; i += 1) {
          const angle = i / sides * Math.PI * 2;
          const vertex = center.clone().addScaledVector(sideAxis, Math.cos(angle) * radius * 0.94)
            .addScaledVector(depth, Math.sin(angle) * depthRadius);
          coords.push(...vertex.toArray());
          if (row < samples && i < sides) {
            const base = row * (sides + 1) + i;
            const next = base + sides + 1;
            indices.push(base, next, base + 1, base + 1, next, next + 1);
          }
        }
      }
      const surface = new T.BufferGeometry();
      surface.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
      surface.setIndex(indices);
      surface.computeVertexNormals();
      if (entry.bird === 'Goose') {
        append(surface, [0,0,0], [1,1,1], coat.neck, (color, v, n) => {
          const back = T.MathUtils.smoothstep(-n.z + 0.065 * Math.sin(37*v.y), 0.33, 0.72);
          const cap = T.MathUtils.smoothstep(v.y, 1.41, 1.50);
          const shoulder = 1 - T.MathUtils.smoothstep(v.y, 0.52, 0.76);
          color.lerp(gooseWing, shoulder * 0.67).lerp(gooseStripe, Math.max(back * 0.83, cap * 0.57));
          plumage(color, v, n);
        });
      } else append(surface, [0,0,0], [1,1,1], coat.neck, plumage);
      surface.dispose();
    }

    const featherEdge = new T.Color(coat.edges);
    const breastColor = new T.Color(coat.breast);
    const gooseStripe = new T.Color(0xb6a587);
    const gooseWing = new T.Color(coat.wing);
    function plumage(color, v, n) {
      const breast = T.MathUtils.smoothstep(n.z - n.y * 0.32, 0.28, 0.83);
      const crown = T.MathUtils.smoothstep(n.y, -0.07, 0.71);
      color.lerp(breastColor, breast * 0.38).lerp(featherEdge, crown * 0.16);
      const lance = Math.sin(v.y * 84 + v.z * 32 + Math.sin(v.x * 29 + v.z * 19));
      const breakUp = Math.sin(v.x * 47 + v.y * 21 - v.z * 14);
      const scumble = T.MathUtils.smoothstep(lance * breakUp, 0.36, 0.79);
      const featherFall = T.MathUtils.smoothstep(n.z * 0.57 - n.y * 0.26, -0.18, 0.43);
      color.lerp(featherEdge, scumble * (0.11 + 0.12 * featherFall));
      if (coat.markings === 'barred') {
        const bar = Math.sin(104 * v.y + 17 * v.z + 0.39 * Math.sin(v.x * 34));
        color.lerp(featherEdge, T.MathUtils.smoothstep(bar, -0.25, 0.50) * 0.69);
      } else if (coat.markings === 'ripples' && (n.z < 0.28 || v.y < 0.37)) {
        const rim = Math.sin(108 * v.y + 24 * v.z + Math.cos(v.x * 37));
        color.multiplyScalar(0.60 + T.MathUtils.smoothstep(rim, -0.36, 0.35) * 0.4);
      } else if (coat.markings === 'spotted') {
        color.multiplyScalar(0.82 + 0.22 * Math.abs(Math.sin(v.z * 67 + v.y * 82) * Math.sin(v.x * 74 + v.y * 47)));
      }
    }

    const [,, bodyZ, bodyX, baseBodyY, baseLength] = shape.body;
    const standing = entry.id === 'runner' || entry.bird === 'Parrot';
    const bodyY = baseBodyY * (coat.plush ? 1.02 : standing ? 1.01 : 0.93);
    const bodyLength = baseLength * (standing ? 1.01 : 1.07);
    const [, centerY] = shape.body;
    const waterfowl = ['Duck', 'Goose'].includes(entry.bird);
    const [, originalHeadY, headZ, baseHeadX, baseHeadHeight, headLength] = shape.head;
    const headY = waterfowl ? originalHeadY : originalHeadY - 0.012;
    const headX = baseHeadX * (entry.bird === 'Chicken' ? 0.93 : 1);
    const headHeight = baseHeadHeight * (entry.bird === 'Chicken' ? 0.91 : 1);
    const legShade = new T.Color(coat.leg).multiplyScalar(0.63);
    const legLight = new T.Color(coat.leg).lerp(new T.Color(0xe6c698), 0.24);
    function legScales(color, v, n) {
      const scales = Math.sin(v.y * (waterfowl ? 109 : 135) + n.z * 1.15);
      color.lerp(legShade, T.MathUtils.smoothstep(scales, 0.38, 1) * 0.44);
    }

    append(shared.mantle, [0,centerY,bodyZ], [bodyX,bodyY,bodyLength], coat.body, plumage);
    neck();
    if (entry.bird !== 'Goose') append(shared.cheek, [0,headY,headZ], [headX,headHeight,headLength], coat.head, plumage);

    for (const sign of [-1,1]) {
      const x = sign * shape.footX;
      const toeW = waterfowl ? entry.bird === 'Goose' ? 0.083 : 0.073 : bodyX * 0.18;
      const footZ = shape.footZ + sign * bodyX * 0.13;
      const legWidth = waterfowl ? 0.024 : bodyX * 0.08;
      const hockY = shape.legY * 0.51;
      const hockZ = footZ - 0.095;
      bone([x,shape.legY,footZ - 0.082], [x,hockY,hockZ], legWidth * 1.19, coat.leg, shared.shin, 1, legScales);
      oval([x,hockY,hockZ], [legWidth,legWidth*0.96,legWidth*1.05], legLight, legScales, true);
      bone([x,hockY,hockZ], [x,0.041,footZ], legWidth, coat.leg, shared.shin, 1, legScales);
      if (coat.booted) {
        blade([x,0.23,footZ - 0.083], [x,0.05,footZ], 0.085, 0.038, coat.wing, sideAxis, plumage);
      }
      if (waterfowl) {
        append(shared.web, [x,0.004,footZ], [toeW * 1.1,0.045,0.186], coat.leg,
          (color, vertex, normal, across, rise) => {
            color.lerp(legLight, Math.max(0, 0.55 - Math.abs(across)));
            color.lerp(legShade, (1 - rise) * 0.17);
          });
      }
      for (const toe of [-1,0,1]) {
        const end = footZ + (waterfowl ? 0.183 : 0.106) - 0.017 * Math.abs(toe);
        const toeTip = [x + toe * toeW,0.015,end];
        const knuckle = [x + toe * toeW * 0.46,0.026,footZ + (end - footZ) * 0.48];
        const toeWidth = legWidth * (waterfowl ? 0.37 : 0.51);
        bone([x,0.035,footZ], knuckle, toeWidth, coat.leg);
        bone(knuckle, toeTip, toeWidth * 0.75, legLight);
        bone(toeTip, [x + toe * toeW * 1.08,0.007,end + (waterfowl ? 0.011 : 0.023)],
          toeWidth * 0.59, 0x74624d, shared.bill);
      }
      if (!waterfowl) {
        bone([x,0.031,footZ], [x-sign*0.024,0.016,footZ-0.056], legWidth * 0.47, coat.leg);
        bone([x-sign*0.024,0.016,footZ-0.056], [x-sign*0.032,0.008,footZ-0.070], legWidth * 0.27, 0x74624d, shared.bill);
      }

      const outer = sign * bodyX;
      const wingNormal = new T.Vector3(sign, 0, 0);
      const wingTint = new T.Color(coat.wing);
      const shoulderTint = wingTint.clone().lerp(new T.Color(coat.body), 0.31);
      append(shared.foldedWing, [outer * 0.76,centerY + bodyY * 0.095,bodyZ - bodyLength * 0.105],
        [bodyX * 0.278,bodyY * 0.525,bodyLength * 0.84], shoulderTint, plumage);
      for (let i = 0; i < 8; i += 1) {
        const span = i / 7;
        const stagger = (i % 3 - 1) * 0.035;
        const root = [outer * (0.89 + 0.16 * Math.sin(span * 2.66)), centerY + bodyY * (0.50 - 0.85 * span), bodyZ + bodyLength * (0.33 + stagger - 0.16 * span)];
        const tip = [outer * (0.55 + 0.23 * Math.sin(span * 2.77)), centerY + bodyY * (0.32 - 0.53 * span), bodyZ - bodyLength * (1.03 + stagger - 0.22 * span)];
        const shade = wingTint.clone().lerp(featherEdge, 0.22 + 0.36 * span + stagger);
        const flash = entry.bird === 'Myna' && i >= 5 && i <= 6;
        blade(root, tip, bodyY * (0.092 + 0.027 * span), bodyX * 0.045, flash ? 0xc0c3b2 : shade, wingNormal, plumage, true);
      }
      for (let i = 0; i < 4; i += 1) {
        const span = i / 3;
        const root = [outer * (0.84 + 0.19 * span),centerY + bodyY * (0.46 - 0.39 * span),bodyZ + bodyLength * (0.56 - 0.27 * span)];
        const tip = [outer * (0.92 + 0.08 * span),centerY + bodyY * (0.22 - 0.4 * span),bodyZ - bodyLength * (0.45 - 0.10 * span)];
        blade(root, tip, bodyY * 0.102, bodyX * 0.049, wingTint.clone().lerp(featherEdge, 0.26), wingNormal, plumage, true);
      }
      for (let row = 0; row < 2; row += 1) {
        for (let i = 0; i < 5; i += 1) {
          const arc = Math.sin(i / 4 * Math.PI);
          const z = bodyZ + bodyLength * (0.44 - i * 0.166 - row * 0.043);
          const y = centerY + bodyY * (0.54 + 0.063 * arc - row * 0.24);
          const x = outer * (0.80 + arc * 0.15 + row * 0.09);
          const shade = shoulderTint.clone().lerp(featherEdge, 0.12 + 0.14 * arc - 0.035 * row);
          blade([x,y,z], [x + outer*0.022,y - bodyY*0.17,z - bodyLength*0.27],
            bodyY * 0.084, bodyX * 0.027, shade, wingNormal, plumage, true);
        }
      }

      const goose = entry.bird === 'Goose';
      const eye = [sign * headX * (goose ? 0.85 : 0.83), headY + headHeight * (goose ? 0.19 : 0.16), headZ + headLength * 0.33];
      const iris = headX * (entry.bird === 'Parrot' ? 0.14 : 0.113);
      const skin = {
        Chicken:coat.comb, Goose:0xba904e, Duck:0x695747, Myna:0xc89d48, Parrot:0xbab08d, Quail:0xa48366,
      }[entry.bird];
      const eyePatch = entry.bird === 'Myna' || entry.bird === 'Chicken';
      oval(eye, [iris * 0.42,iris * (eyePatch ? 1.54 : 1.12),iris * (eyePatch ? 1.90 : 1.28)], skin, null, true);
      if (entry.bird === 'Chicken' && !coat.muffed && !coat.tufted) {
        const earlobe = entry.id === 'leghorn' ? 0xe8d7b0 : 0xa54e3a;
        oval([sign*headX*0.83,headY-headHeight*0.30,headZ-headLength*0.33],
          [headX*0.18,headHeight*0.19,headLength*0.14], earlobe, null, true);
      }
      const pupilX = eye[0] + sign * iris * 0.38;
      oval([pupilX,eye[1],eye[2]], [iris * 0.42,iris * 0.86,iris * 1.04],
        goose || waterfowl ? 0x2b2521 : 0x2a241c, null, true, glossy);
      oval([pupilX + sign * iris * 0.35,eye[1]+iris*0.12,eye[2]+iris*0.15],
        [iris*0.12,iris*0.61,iris*0.64], 0x151a18, null, true, glossy);
      oval([pupilX + sign * iris * 0.44,eye[1]+iris*0.44,eye[2]+iris*0.39],
        [iris*0.105,iris*0.14,iris*0.15], 0xcfcbb5, null, true, glossy);

      if (entry.bird === 'Parrot') {
        oval([sign*0.084,headY-0.029,headZ+0.073], [0.019,0.023,0.027], 0x698f9c,
          (color, v, n) => color.multiplyScalar(0.80 + 0.24 * n.y), true);
        for (let n = 0; n < 3; n += 1) {
          oval([sign*(0.062+n*0.013),headY-0.065+n*0.005,headZ+0.095-n*0.013], [0.008,0.01,0.009], 0x40504a, null, true);
        }
      }
      if (entry.bird === 'Quail') {
        blade([sign*0.073,headY+0.042,headZ-0.066], [sign*0.073,headY+0.038,headZ+0.077], 0.012, 0.010, 0xe2c6a1, wingNormal);
      }
      if (coat.tufted || coat.muffed) {
        for (let feather = 0; feather < 3; feather += 1) {
          blade([sign*headX*0.74,headY-0.044,headZ+0.043],
            [sign*(headX*1.49+feather*0.011),headY-0.065+feather*0.027,headZ-0.105],
            0.055, 0.031, coat.muffed ? coat.breast : coat.neck, vertical, plumage);
        }
      }
    }

    const tip = headZ + headLength + shape.bill;
    const mouth = headY - headHeight * 0.22;
    const goose = entry.bird === 'Goose';
    const parrot = entry.bird === 'Parrot';
    const billShape = goose ? shared.gooseBill : waterfowl ? shared.duckBill : parrot ? shared.hook : shared.songBill;
    const billLength = waterfowl || parrot ? shape.bill * 0.76 : (tip - (headZ + headLength * 0.63)) / 2;
    const billWidth = headX * (goose ? 0.56 : waterfowl ? 0.64 : 0.45);
    const billHeight = headHeight * (parrot ? 0.38 : 0.33);
    const lowerBill = new T.Color(coat.bill).multiplyScalar(0.76);
    const nostril = new T.Color(coat.bill).multiplyScalar(0.38);
    const billNail = new T.Color(coat.bill).lerp(new T.Color(entry.id === 'cayuga' ? 0x263732 : 0xd6bb94), 0.62);
    function beakDetail(color, vertex, normal, x, y, z) {
      const seam = T.MathUtils.smoothstep(-y, 0.26, 0.78);
      const opening = ((Math.abs(x) - 0.82) / 0.23) ** 2 + ((y - 0.36) / 0.18) ** 2 + ((z + 0.34) / 0.28) ** 2;
      color.lerp(lowerBill, seam * 0.60)
        .lerp(billNail, T.MathUtils.smoothstep(z, 0.62, 1.0) * 0.70)
        .lerp(nostril, (1 - T.MathUtils.smoothstep(opening, 0.05, 1.1)) * 0.85);
    }
    append(billShape, [0,mouth,tip-billLength], [billWidth,billHeight,billLength], coat.bill, beakDetail);
    append(billShape, [0,mouth-billHeight*0.57,tip-billLength*1.05],
      [billWidth*0.91,billHeight*0.56,billLength*0.93], lowerBill);
    if (goose) {
      append(shared.cheek, [0,mouth+0.045,headZ+headLength*0.83], [0.048,0.051,0.071],
        0xc98a4e, (color, vertex, normal) => color.lerp(lowerBill, Math.max(0, -normal.y) * 0.45));
    }
    if (parrot) oval([0,mouth+0.018,headZ+headLength*0.88], [0.034,0.016,0.032], 0x8ba1ad, null, true);

    if (entry.bird === 'Chicken') {
      const combSize = coat.tufted || coat.muffed ? 0.37 : entry.id === 'leghorn' ? 1.08 : 0.88;
      const rim = new T.Shape();
      rim.moveTo(-0.132,-0.053);
      rim.quadraticCurveTo(-0.116,-0.010,-0.102,0.035);
      rim.quadraticCurveTo(-0.08,0.042,-0.074,0.065);
      rim.lineTo(-0.056,0.033);
      rim.quadraticCurveTo(-0.035,0.053,-0.023,0.084);
      rim.lineTo(-0.004,0.045);
      rim.quadraticCurveTo(0.02,0.067,0.027,0.082);
      rim.lineTo(0.043,0.042);
      rim.quadraticCurveTo(0.06,0.061,0.068,0.069);
      rim.quadraticCurveTo(0.105,0.034,0.115,-0.037);
      rim.quadraticCurveTo(-0.009,-0.067,-0.132,-0.053);
      const comb = new T.ExtrudeGeometry(rim, {depth:0.025,steps:1,bevelEnabled:true,bevelSegments:2,bevelSize:0.006,bevelThickness:0.006,curveSegments:5});
      const turn = new T.Quaternion().setFromAxisAngle(vertical, -Math.PI/2);
      append(comb, [0.0125,headY+headHeight*0.88,headZ+0.005], [1,combSize,1], coat.comb, null, turn);
      comb.dispose();
      for (const sign of [-1,1]) {
        blade([sign*0.039,headY-0.07,headZ+0.119], [sign*0.052,headY-0.07-0.106*combSize,headZ+0.084],
          0.029,0.017,coat.comb,sideAxis);
      }
    }
    if (entry.bird === 'Myna') {
      for (let i = 0; i < 4; i += 1) {
        blade([(i-1.5)*0.023,headY+0.076,headZ+0.072], [(i-1.5)*0.042,headY+0.164-i*0.008,headZ-0.091], 0.026, 0.014, coat.head, sideAxis);
      }
    }

    const tailLength = {Chicken:coat.tufted ? 0.12 : 0.39, Duck:0.24, Quail:0.12, Goose:0.26, Parrot:0.40, Myna:0.26}[entry.bird];
    const tailRise = {Chicken:coat.tufted ? 0.025 : 0.26, Duck:0.05, Quail:0.02, Goose:0.075, Parrot:-0.125, Myna:-0.035}[entry.bird];
    for (let feather = -3; feather <= 3; feather += 1) {
      const spread = feather / 3;
      blade([bodyX * 0.17 * spread,centerY + bodyY * 0.06,bodyZ - bodyLength*0.63],
        [bodyX * 0.55 * spread,centerY + tailRise - Math.abs(spread) * 0.036,bodyZ-bodyLength*0.83-tailLength*(1-Math.abs(spread)*0.34)],
        bodyX * 0.28, bodyY * 0.13, coat.tail, vertical, plumage);
    }

    function finishBatch(batch, material, name) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(batch.positions, 3));
      geometry.setAttribute('normal', new T.Float32BufferAttribute(batch.normals, 3));
      geometry.setAttribute('color', new T.Float32BufferAttribute(batch.colors, 3));
      geometry.setIndex(batch.indices);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      const mesh = new T.Mesh(geometry, material);
      mesh.name = name;
      flockBird.add(mesh);
    }

    finishBatch(matte, shared.matte, 'Plumage and anatomy');
    finishBatch(glossy, shared.glossy, 'Eyes');
    return flockBird;
  }

  window.createMeadowBird = createMeadowBird;
})();
