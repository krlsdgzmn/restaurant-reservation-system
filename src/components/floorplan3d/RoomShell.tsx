/**
 * Stylized warm evening restaurant interior using clean architectural primitives.
 * Modular by design: swap with a `useGLTF('/models/restaurant.glb')` loader
 * later without changing table selection or booking logic.
 */
export function RoomShell() {
  return (
    <group name="restaurant-room-shell">
      {/* Main Architectural Plinth / Foundation */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <boxGeometry args={[19.2, 0.4, 14.2]} />
        <meshStandardMaterial color="#181512" roughness={0.85} metalness={0.1} />
      </mesh>

      {/* Main Smoked-Oak Dining Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.015, 0]}
        receiveShadow
      >
        <planeGeometry args={[18.6, 13.6]} />
        <meshStandardMaterial color="#2a231c" roughness={0.72} metalness={0.08} />
      </mesh>

      {/* Brass Perimeter Floor Inlay */}
      <mesh position={[0, -0.01, -6.5]} receiveShadow>
        <boxGeometry args={[18.2, 0.015, 0.06]} />
        <meshStandardMaterial color="#b08840" roughness={0.35} metalness={0.75} />
      </mesh>
      <mesh position={[0, -0.01, 6.5]} receiveShadow>
        <boxGeometry args={[18.2, 0.015, 0.06]} />
        <meshStandardMaterial color="#b08840" roughness={0.35} metalness={0.75} />
      </mesh>

      {/* Courtyard Patio Limestone Deck (South-East) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[3.0, -0.008, 3.2]}
        receiveShadow
      >
        <planeGeometry args={[7.2, 4.4]} />
        <meshStandardMaterial color="#34302b" roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Private Salon Woven Rug (East Wing) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[6.8, -0.006, -0.4]}
        receiveShadow
      >
        <planeGeometry args={[3.4, 5.4]} />
        <meshStandardMaterial color="#362c24" roughness={0.95} />
      </mesh>

      {/* North Panoramic Glass Facade (-Z) */}
      <group position={[0, 1.35, -6.5]}>
        {/* Dark stone knee-wall */}
        <mesh position={[0, -0.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[18.6, 0.8, 0.24]} />
          <meshStandardMaterial color="#211d19" roughness={0.75} />
        </mesh>
        {/* Warm bronze sill cap */}
        <mesh position={[0, -0.53, 0]}>
          <boxGeometry args={[18.6, 0.06, 0.3]} />
          <meshStandardMaterial color="#b08840" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Twilight tinted glass */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[18.0, 1.9, 0.05]} />
          <meshPhysicalMaterial
            color="#93c5fd"
            transparent
            opacity={0.14}
            roughness={0.08}
            metalness={0.2}
          />
        </mesh>
        {/* Slim bronze mullions */}
        {[-8.8, -5.8, -2.9, 0, 2.9, 5.8, 8.8].map((x) => (
          <mesh key={x} position={[x, 0.45, 0]} castShadow>
            <boxGeometry args={[0.1, 2.0, 0.16]} />
            <meshStandardMaterial color="#2c2620" roughness={0.45} metalness={0.5} />
          </mesh>
        ))}
        {/* Top transom beam */}
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[18.6, 0.14, 0.24]} />
          <meshStandardMaterial color="#211d19" roughness={0.6} />
        </mesh>
      </group>

      {/* West Wall & Illuminated Cocktail Bar (-X) */}
      <group position={[-8.95, 0, -0.5]}>
        <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 2.7, 12.2]} />
          <meshStandardMaterial color="#1e1a17" roughness={0.8} />
        </mesh>
        {/* Fluted walnut bar front */}
        <mesh position={[0.8, 0.55, -0.4]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 1.1, 6.4]} />
          <meshStandardMaterial color="#3c2d22" roughness={0.6} />
        </mesh>
        {/* Warm under-counter LED glow strip */}
        <mesh position={[1.27, 0.98, -0.4]}>
          <boxGeometry args={[0.04, 0.06, 6.2]} />
          <meshStandardMaterial
            color="#f5c97a"
            emissive="#f5b855"
            emissiveIntensity={1.6}
          />
        </mesh>
        {/* Honed marble bar top */}
        <mesh position={[0.82, 1.13, -0.4]} castShadow>
          <boxGeometry args={[1.08, 0.08, 6.55]} />
          <meshStandardMaterial color="#d8cfc2" roughness={0.28} metalness={0.08} />
        </mesh>
        {/* Minimal bar stools */}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((zOff) => (
          <group key={zOff} position={[1.75, 0, zOff - 0.4]}>
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.18, 0.08, 18]} />
              <meshStandardMaterial color="#4a3c32" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.7, 10]} />
              <meshStandardMaterial color="#8c6d3a" roughness={0.4} metalness={0.7} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Private Lounge Slatted Timber Partition */}
      <group position={[5.15, 0, -0.4]}>
        {[-2.2, -1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65, 2.2].map((zOffset) => (
          <mesh key={zOffset} position={[0, 1.2, zOffset]} castShadow>
            <boxGeometry args={[0.08, 2.4, 0.12]} />
            <meshStandardMaterial color="#59412d" roughness={0.55} />
          </mesh>
        ))}
        {/* Top brass rail */}
        <mesh position={[0, 2.42, 0]}>
          <boxGeometry args={[0.12, 0.06, 4.7]} />
          <meshStandardMaterial color="#b08840" roughness={0.35} metalness={0.7} />
        </mesh>
      </group>

      {/* Host Concierge Stand (South Entrance) */}
      <group position={[-6.2, 0, 5.1]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 1.1, 0.65]} />
          <meshStandardMaterial color="#231e1a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.12, 0]} castShadow>
          <boxGeometry args={[1.38, 0.07, 0.72]} />
          <meshStandardMaterial color="#b08840" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Warm host desk lamp glow */}
        <mesh position={[0.4, 1.26, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.2, 14]} />
          <meshStandardMaterial
            color="#ffe5b4"
            emissive="#f5b855"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>

      {/* Sculpted Ceramic Planters */}
      {[
        [-7.8, -5.5],
        [7.8, -5.5],
        [7.7, 5.0],
        [-0.8, 5.3],
      ].map(([x, z], idx) => (
        <group key={idx} position={[x!, 0, z!]}>
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.25, 0.72, 20]} />
            <meshStandardMaterial color="#2c2723" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.92, 0]} castShadow>
            <dodecahedronGeometry args={[0.42, 1]} />
            <meshStandardMaterial color="#2f4f3c" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
