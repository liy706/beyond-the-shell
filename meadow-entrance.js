window.addMeadowEntrance = function addMeadowEntrance(T, landscape, surfaces, trail, groundY) {
  const models = window.MEADOW_ENTRANCE_MODELS;
  if (!models) return;

  const group = new T.Group();
  group.name = 'Blender meadow entrance · rocks and verge plants';
  const rockMaterial = new T.MeshStandardMaterial({
    name: 'Moss and weathered stone', color: '#e5e2d3', roughness: .94, map: surfaces.moss?.map,
    normalMap: surfaces.moss?.normalMap, roughnessMap: surfaces.moss?.roughnessMap,
    normalScale: new T.Vector2(.92, .92),
  });
  const plantMaterial = new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: .94,
  });
  const palette = models.colors.map(color => new T.Color(color));
  const rockLocations = [
    [[-3.25,-1,.57,.95,.38], [-5.15,1,.57,.78,-.71], [-12.7,-1,.77,.92,1.84], [-21,1,.94,1.07,2.4]],
    [[-4.2,-1,.49,.68,1.1], [-7.45,1,.81,.91,2.7], [-10.65,-1,.91,.64,1.8], [-16.5,1,.57,.8,.86]],
    [[-3.7,1,.61,.59,1.3], [-5.98,-1,.84,.57,-1.7], [-8.46,1,.54,.76,.11], [-19.8,-1,.55,1.07,2.3]],
  ];
  const plantLocations = [
    [[-4.45,-1,.61,1.1,1.9], [-4.82,1,.52,1.05,.75], [-7.87,1,1.02,1.2,1.12], [-12.25,-1,.44,.82,.84], [-16.73,1,.47,1,.72]],
    [[-3.48,-1,.67,1.25,.56], [-4.02,1,.88,1.15,.18], [-5.5,1,.76,1.3,2.38], [-6.5,-1,.55,.85,.6], [-11.3,-1,.74,.87,-.84], [-20.2,-1,.83,1.12,1.1], [-21.4,1,.77,1,1.4]],
    [[-3.78,-1,.81,.8,1.92], [-5.95,1,.54,1.0,1.7], [-7.6,-1,.72,.94,3.12], [-8.76,1,.64,1.1,2.34], [-13.2,-1,.96,.91,.57]],
  ];
  const transform = new T.Object3D();
  const bytes = content => Uint8Array.from(atob(content), digit => digit.charCodeAt(0));

  function floats(content) {
    const packed = new DataView(bytes(content).buffer);
    return Float32Array.from({length: packed.byteLength / 2}, (_, index) => packed.getInt16(index * 2, true) / 10000);
  }

  function addInstances(data, locations, material) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(floats(data.position), 3));
    geometry.setAttribute('normal', new T.BufferAttribute(floats(data.normal), 3));
    const packedIndices = new DataView(bytes(data.index).buffer);
    const indices = Uint16Array.from({length: packedIndices.byteLength / 2}, (_, index) => packedIndices.getUint16(index * 2, true));
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    if (data.uv) {
      geometry.setAttribute('uv', new T.BufferAttribute(floats(data.uv), 2));
    } else {
      const entries = bytes(data.palette);
      const colors = new Float32Array(entries.length * 3);
      entries.forEach((index, offset) => palette[index].toArray(colors, offset * 3));
      geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    }
    const mesh = new T.InstancedMesh(geometry, material, locations.length);
    locations.forEach(([z, side, distance, scale, angle], index) => {
      const path = trail(z);
      const x = path.x + side * (path.edge + distance);
      transform.position.set(x, groundY(x, z), z);
      transform.rotation.y = angle;
      if (data.uv) transform.scale.setScalar(scale);
      else transform.scale.set(scale * 1.48, scale * .73, scale * 1.42);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  models.rock.forEach((data, index) => addInstances(data, rockLocations[index], rockMaterial));
  models.plants.forEach((data, index) => addInstances(data, plantLocations[index], plantMaterial));
  landscape.add(group);
};
