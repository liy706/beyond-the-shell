window.loadMeadowSurfaces = function loadMeadowSurfaces(T, onChange) {
  const sources = window.MEADOW_SURFACE_DATA;
  if (!sources) return {};
  const loader = new T.TextureLoader();
  const slots = ['map', 'normalMap', 'roughnessMap'];
  return Object.fromEntries(Object.entries(sources).map(([name, textures]) => [
    name,
    Object.fromEntries(slots.slice(0, textures.length).map((slot, index) => {
      const texture = loader.load(textures[index], onChange);
      texture.name = `Poly Haven ${name} ${slot}`;
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.colorSpace = slot === 'map' ? T.SRGBColorSpace : T.NoColorSpace;
      texture.anisotropy = 4;
      return [slot, texture];
    })),
  ]));
};
