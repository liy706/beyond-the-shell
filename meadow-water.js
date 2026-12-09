window.createMeadowWater = function createMeadowWater(T, renderer) {
  const waterLevel = .096;
  const reflection = new T.WebGLRenderTarget(384, 256, {depthBuffer: true, stencilBuffer: false});
  const mirror = new T.PerspectiveCamera();
  const clipping = new T.Plane(new T.Vector3(0, 1, 0), -waterLevel + .009);
  const rotation = new T.Matrix4();
  const direction = new T.Vector3();
  const normalUp = new T.Vector3(0, 1, 0);
  const target = new T.Vector3();
  const oldScissor = new T.Vector4();
  const oldViewport = new T.Vector4();
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    reflection: {value: reflection.texture},
    mirrorProjection: {value: new T.Matrix4()},
    reflectionReady: {value: 0},
    clock: {value: 0},
    skyLow: {value: new T.Color('#d2dace')},
    skyHigh: {value: new T.Color('#789faf')},
    sunlight: {value: new T.Color('#f2cc89')},
    sunDirection: {value: new T.Vector3()},
  };
  const material = new T.ShaderMaterial({
    name: 'Pond water · shallow bed and reflected scene',
    uniforms,
    vertexColors: true,
    fog: true,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 waterPoint;
      varying vec3 pondBed;
      varying float edgeRadius;
      void main() {
        waterPoint = (modelMatrix * vec4(position, 1.)).xyz;
        pondBed = color;
        edgeRadius = uv.x;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform sampler2D reflection;
      uniform mat4 mirrorProjection;
      uniform float reflectionReady;
      uniform float clock;
      uniform vec3 skyLow, skyHigh, sunlight, sunDirection;
      varying vec3 waterPoint, pondBed;
      varying float edgeRadius;
      void main() {
        vec2 p = waterPoint.xz;
        float a = dot(p, vec2(7., 10.)) - 1.9 * clock + .31 * sin(p.x * 3.9 + p.y * 2.1);
        float b = dot(p, vec2(-13.5, 7.8)) + 2.4 * clock + .38 * sin(p.y * 4.3);
        float c = dot(p, vec2(22.1, -17.)) - 3.4 * clock;
        float water = 1. - smoothstep(.981, 1.013, edgeRadius);
        vec3 n = normalize(vec3(.017 * cos(a) - .013 * cos(b) + .006 * sin(c), 1.,
                                      .027 * cos(a) + .012 * cos(b) - .006 * sin(c)));
        vec3 eye = normalize(cameraPosition - waterPoint);
        float viewAngle = max(.04, dot(n, eye));
        float fresnel = .025 + .975 * pow(1. - viewAngle, 5.);
        vec3 ray = reflect(-eye, n);
        vec3 sky = mix(skyLow, skyHigh, smoothstep(0., .69, ray.y));
        vec4 projected = mirrorProjection * vec4(waterPoint, 1.);
        vec2 uvReflection = projected.xy / max(.0001, projected.w) * .5 + .5;
        uvReflection += n.xz * vec2(.23, .38);
        vec2 interior = smoothstep(vec2(.008), vec2(.065), uvReflection) *
          (1. - smoothstep(vec2(.935), vec2(.992), uvReflection));
        vec3 mirrored = texture2D(reflection, clamp(uvReflection, .002, .998)).rgb;
        sky = mix(sky, mirrored, reflectionReady * interior.x * interior.y);

        float shallows = smoothstep(.43, 1., edgeRadius);
        float silt = .55 + .20 * cos(p.x * 27.5 + sin(p.y * 29.)) * sin(p.y * 35. - p.x * 7.8);
        float sparkleRim = smoothstep(.88,.995, .56 * cos(a) + .31 * cos(b) + .13 * sin(c));
        vec3 streamBed = mix(pondBed * vec3(.48,.68,.56), pondBed * (.82 + .30*silt), shallows);
        vec3 reflected = mix(streamBed, sky, .17 + fresnel * .76 - shallows*.11);
        float glint = pow(max(0., dot(ray, sunDirection)), 76.);
        reflected += sunlight * glint * .24 + sparkleRim * vec3(.033,.045,.045) * (.38 + .62*fresnel);
        float shore = (edgeRadius - 1.021) * 47.;
        float wetRim = exp(-shore * shore);
        vec3 dampBank = pondBed * (1. - .31 * wetRim) * (.82 + .27*silt);
        vec3 shade = mix(dampBank, reflected, water);
        float alpha = 1. - smoothstep(1.025, 1.148, edgeRadius);
        gl_FragColor = vec4(shade, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });

  function resize(width, height) {
    const scale = Math.min(.48, 740 / width, 460 / height);
    reflection.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
  }

  function render(scene, camera, sky, enabled) {
    uniforms.reflectionReady.value = Number(enabled);
    if (!enabled) return;
    mirror.position.copy(camera.position);
    mirror.position.y = 2 * waterLevel - mirror.position.y;
    camera.getWorldDirection(direction).reflect(normalUp);
    rotation.extractRotation(camera.matrixWorld);
    mirror.up.set(0, 1, 0).applyMatrix4(rotation).reflect(normalUp);
    mirror.lookAt(target.copy(mirror.position).add(direction));
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirror.updateMatrixWorld();
    uniforms.mirrorProjection.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);

    const previous = renderer.getRenderTarget();
    const planes = renderer.clippingPlanes;
    const scissorTest = renderer.getScissorTest();
    renderer.getScissor(oldScissor);
    renderer.getViewport(oldViewport);
    material.visible = false;
    try {
      renderer.clippingPlanes = [clipping];
      sky.position.copy(mirror.position);
      renderer.setRenderTarget(reflection);
      renderer.setScissorTest(false);
      renderer.render(scene, mirror);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.setViewport(oldViewport);
      renderer.setScissor(oldScissor);
      renderer.setScissorTest(scissorTest);
      renderer.clippingPlanes = planes;
      sky.position.copy(camera.position);
      material.visible = true;
    }
  }

  return {material, uniforms, render, resize, waterLevel};
};
