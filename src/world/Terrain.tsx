/**
 * src/world/Terrain.tsx
 * Loads the Blender-generated terrain GLB instead of procedural geometry.
 */
import { useGLTF, Clone } from "@react-three/drei";
import type { QualityTier } from "../contracts/types";

interface TerrainProps {
  quality: QualityTier;
}

export function Terrain({ quality }: TerrainProps) {
  const { scene } = useGLTF("/assets/terrain.glb");

  return (
    <Clone
      object={scene}
      receiveShadow={quality === "full"}
    />
  );
}

useGLTF.preload("/assets/terrain.glb");
