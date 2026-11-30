// Landmarks in the Meshy Kenny mesh's rest pose, with +Z toward the face.
const eyeCenters = [-.109, .107];

export function attachKennyFace(T, model) {
  let mesh;
  model.traverse(node => {
    if (node.isSkinnedMesh && node.name === "output_unwrapped") mesh = node;
  });
  if (!mesh) return () => {};

  const position = mesh.geometry.attributes.position;
  const deltas = Array.from({length: 3}, () => new Float32Array(position.count * 3));
  const smooth = T.MathUtils.smoothstep;
  const mask = (distance, core, edge) => 1 - smooth(Math.abs(distance), core, edge);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const front = smooth(z, .16, .225);
    if (!front) continue;
    const eye = eyeCenters[x < 0 ? 0 : 1];
    const lidLine = 1.278 + .005 * (1 - Math.min(1, Math.abs(x - eye) / .07));
    const eyeMask = mask(x - eye, .051, .084) * mask(y - 1.293, .031, .072);
    deltas[0][i * 3 + 1] = (lidLine - y) * eyeMask * front * .90;

    const mouthMask = mask(x + .003, .073, .13) * mask(y - 1.127, .039, .073);
    const lipLine = 1.136 + .021 * Math.min(1, (x / .09) ** 2);
    deltas[1][i * 3 + 1] = (lipLine - y) * mouthMask * front * .73;

    const browMask = mask(x - eyeCenters[1], .036, .08) * mask(y - 1.386, .016, .054);
    deltas[2][i * 3 + 1] = .017 * browMask * front;
  }

  mesh.geometry.morphTargetsRelative = true;
  mesh.geometry.morphAttributes.position = deltas.map(delta => new T.BufferAttribute(delta, 3));
  mesh.updateMorphTargets();
  return (blink, relaxedSmile, raisedBrow) => {
    mesh.morphTargetInfluences[0] = blink;
    mesh.morphTargetInfluences[1] = relaxedSmile;
    mesh.morphTargetInfluences[2] = raisedBrow;
  };
}
