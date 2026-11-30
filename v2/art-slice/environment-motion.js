export function createEnvironmentMotion(T, landscape, floor) {
  const stream = landscape.getObjectByName("Millstream");
  const sails = landscape.getObjectByName("building_windmill_blue.002");
  const clock = {value: 0};
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (stream && !reducedMotion) {
    stream.material.onBeforeCompile = shader => {
      shader.uniforms.streamSeconds = clock;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 streamXZ;")
        .replace("#include <project_vertex>", "streamXZ = (modelMatrix * vec4(transformed, 1.0)).xz;\n#include <project_vertex>");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 streamXZ;\nuniform float streamSeconds;")
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec2 water = vec2(streamXZ.x, streamXZ.y - streamSeconds * .72);
          float wave = sin(water.y * 3.3 + sin(water.x * 2.4 + water.y * .7));
          float streak = smoothstep(.78, 1.0, wave);
          streak *= .35 + .65 * sin(water.x * 1.9 + water.y * .4) * sin(water.x * 1.9 + water.y * .4);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.65, .92, .86), streak * .18);`);
    };
  }

  if (reducedMotion) return () => {};

  const count = 32;
  const particles = new T.BufferGeometry();
  const positions = new T.Float32BufferAttribute(new Float32Array(count * 3), 3);
  positions.setUsage(T.DynamicDrawUsage);
  particles.setAttribute("position", positions);
  const sparkle = document.createElement("canvas");
  sparkle.width = sparkle.height = 32;
  const ctx = sparkle.getContext("2d");
  const glow = ctx.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,"rgba(255,251,204,1)");
  glow.addColorStop(.28,"rgba(255,239,158,.7)");
  glow.addColorStop(1,"rgba(255,221,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,32,32);
  const map = new T.CanvasTexture(sparkle);
  map.colorSpace = T.SRGBColorSpace;
  const motes = new T.Points(particles, new T.PointsMaterial({
    map, color: 0xffe6a8, size: .16, transparent: true, opacity: .72, depthWrite: false,
  }));
  motes.frustumCulled = false;
  landscape.add(motes);

  const seeds = Array.from({length: count}, (_, i) => {
    const x = (i * 3.173) % 18 - 7;
    const z = (i * 6.671) % 33 - 17;
    return {x, z, y: floor(x,z) + .45 + (i * .53) % 2.4, phase: i * 2.4};
  });
  const startAngle = sails?.rotation.z ?? 0;
  function update(dt) {
    const time = clock.value += dt;
    if (sails) sails.rotation.z = startAngle + time * .32;
    seeds.forEach(({x, y, z, phase}, i) => {
      positions.setXYZ(i, x + .62 * Math.sin(time * .54 + phase),
        y + .27 * Math.sin(time * .7 + phase), z + .52 * Math.cos(time * .46 + phase));
    });
    positions.needsUpdate = true;
  }
  update(0);
  return update;
}
