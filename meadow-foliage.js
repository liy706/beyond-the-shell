(() => {
  'use strict';

  window.makeMeadowLeaf = function makeMeadowLeaf(T, {narrow = false, distant = false} = {}) {
    const geometry = new T.BufferGeometry();
    const position = [], pigment = [], indices = [], uv = [];
    const rows = distant ? 3 : 6;
    const cross = [-1, 0, 1];
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const profile = .009 + Math.sin(Math.PI * t) ** (narrow ? .97 : .74);
      const width = profile * (narrow ? .255 : .355) * (1.16 - .39 * t);
      const sweep = Math.sin(Math.PI * t * .89) * (narrow ? .105 : .043) - .022 * t;
      for (const v of cross) {
        const bend = .14 * t * t - .071 * Math.sin(Math.PI * t)
          + .072 * profile * (1 - v * v) - .035 * v * profile * t;
        position.push(sweep + v * width, t - .49, bend);
        const light = .877 + .085 * Math.sin(Math.PI * t) + .038 * (v === 0 ? 1 : -v * .6);
        pigment.push(light * .965, light, light * .951);
        uv.push(.5 + .5 * v,t);
      }
      if (i === rows) continue;
      for (let j = 0; j < cross.length - 1; j++) {
        const a = i * cross.length + j;
        indices.push(a, a + 1, a + cross.length, a + 1, a + cross.length + 1, a + cross.length);
      }
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(position,3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(pigment,3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  };

  window.makeMeadowTreeMaterial = function makeMeadowTreeMaterial(T, color = '#ffffff') {
    const material = new T.MeshStandardMaterial({
      name: 'Woodland leaves', color, vertexColors: true, roughness: .83, side: T.DoubleSide,
    });
    material.userData.woodlandLeaf = true;
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 leafPosition;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nleafPosition = uv;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 leafPosition;')
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          float across = abs(leafPosition.x - .5);
          float along = leafPosition.y;
          float focus = 1. - smoothstep(.042, .15, fwidth(along) + fwidth(across));
          float primary = (1. - smoothstep(.004, .035, across)) * sin(along * 3.14159);
          float secondary = pow(.5 + .5 * cos(67. * along - 19. * across), 7.) * (1. - smoothstep(.18, .49, across));
          diffuseColor.rgb *= 1. + focus * (.11 * primary + .064 * secondary);
        `)
        .replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          float transmission = gl_FrontFacing ? .014 : .068;
          totalEmissiveRadiance += diffuseColor.rgb * vec3(.83,1.,.66) * transmission;
        `);
    };
    return material;
  };
})();
