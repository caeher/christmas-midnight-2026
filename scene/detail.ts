import * as T from "three";
import { MeshoptSimplifier } from "meshoptimizer/simplifier";

// All levels retain the source vertex attributes, including the wrapping UVs.
// Only the index buffer changes, so no duplicate normals or textures are uploaded.
export function reduced(
  source: T.BufferGeometry,
  fraction: number,
  error: number,
) {
  const indices = source.index;
  if (!indices || indices.count < 240 || !MeshoptSimplifier.supported)
    return source;
  const [index] = MeshoptSimplifier.simplify(
    new Uint32Array(indices.array),
    source.attributes.position.array as Float32Array,
    3,
    Math.max(36, Math.floor((indices.count * fraction) / 3) * 3),
    error,
    ["Permissive"],
  );
  if (!index.length || index.length >= indices.count) return source;
  const result = new T.BufferGeometry();
  result.attributes = source.attributes;
  result.setIndex(new T.BufferAttribute(index, 1));
  return result;
}
export function launchModel(source: T.Group) {
  const model = source.clone();
  model.traverse((m) => {
    if (m instanceof T.Mesh) m.geometry = reduced(m.geometry, 0.16, 0.015);
  });
  return model;
}
