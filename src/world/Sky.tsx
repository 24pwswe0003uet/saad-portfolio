/**
 * src/world/Sky.tsx
 * Dark sky dome with red horizon gradient.
 * Shader-generated Ã¢â‚¬â€ no external texture needed.
 */
import { useMemo } from "react";
import * as THREE from "three";

export function Sky() {
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x4488cc) },
        uMidColor: { value: new THREE.Color(0x88bbee) },
        uBottomColor: { value: new THREE.Color(0xddeeff) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPos.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          // Below horizon: bottom color
          // At horizon: mid color (red glow)
          // Above: dark top
          vec3 color;
          if (h < 0.0) {
            color = uBottomColor;
          } else if (h < 0.15) {
            float t = h / 0.15;
            color = mix(uBottomColor, uMidColor, t);
          } else {
            float t = (h - 0.15) / 0.85;
            color = mix(uMidColor, uTopColor, t);
          }
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });
  }, []);

  return (
    <mesh material={material}>
      <sphereGeometry args={[50, 16, 16]} />
    </mesh>
  );
}
