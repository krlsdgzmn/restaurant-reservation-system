import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import type { PublicTableWithAvailability } from '../booking/types'

interface ChairPlacement {
  x: number
  z: number
  rotY: number
}

function computeChairPlacements(
  shape: PublicTableWithAvailability['shape'],
  width: number,
  depth: number,
  capacity: number,
): ChairPlacement[] {
  const count = Math.min(Math.max(capacity, 1), 10)
  const chairs: ChairPlacement[] = []

  if (shape === 'round') {
    const radius = Math.max(width, depth) / 2 + 0.38
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      chairs.push({
        x,
        z,
        // Local +Z faces forward, so orient chair inward toward table center (0, 0)
        rotY: Math.atan2(-x, -z),
      })
    }
    return chairs
  }

  const endChairs = count >= 6 ? 2 : 0
  const sideChairs = count - endChairs
  const topCount = Math.ceil(sideChairs / 2)
  const bottomCount = Math.floor(sideChairs / 2)

  for (let i = 0; i < topCount; i++) {
    const t = topCount === 1 ? 0 : (i / (topCount - 1) - 0.5) * (width * 0.72)
    chairs.push({ x: t, z: -(depth / 2 + 0.38), rotY: 0 })
  }
  for (let i = 0; i < bottomCount; i++) {
    const t =
      bottomCount === 1 ? 0 : (i / (bottomCount - 1) - 0.5) * (width * 0.72)
    chairs.push({ x: t, z: depth / 2 + 0.38, rotY: Math.PI })
  }
  if (endChairs === 2) {
    chairs.push({ x: -(width / 2 + 0.38), z: 0, rotY: Math.PI / 2 })
    chairs.push({ x: width / 2 + 0.38, z: 0, rotY: -Math.PI / 2 })
  }

  return chairs
}

export function TableMesh({
  table,
  isSelected,
  onSelect,
}: {
  table: PublicTableWithAvailability
  isSelected: boolean
  onSelect: (table: PublicTableWithAvailability) => void
}) {
  const [hovered, setHovered] = useState(false)
  const isAvailable = table.availabilityStatus === 'available'
  const isUnavailable = table.availabilityStatus === 'unavailable'

  const chairs = useMemo(
    () =>
      computeChairPlacements(
        table.shape,
        table.dimensions.width,
        table.dimensions.depth,
        table.capacity,
      ),
    [table.shape, table.dimensions.width, table.dimensions.depth, table.capacity],
  )

  const palette = useMemo(() => {
    if (isSelected) {
      return {
        top: '#8c6630',
        chair: '#6b4e27',
        ring: '#e7c57c',
        ringOpacity: 0.95,
        candleEmissive: '#ffe0a3',
        badgeClass:
          'border-[#e7c57c] bg-[#d4a853] text-[#141210] shadow-[0_0_20px_rgba(212,168,83,0.45)] scale-110',
      }
    }
    if (isAvailable) {
      return {
        top: hovered ? '#275946' : '#584434',
        chair: hovered ? '#1f4436' : '#3a3029',
        ring: hovered ? '#34d399' : '#10b981',
        ringOpacity: hovered ? 0.9 : 0.45,
        candleEmissive: '#f5b855',
        badgeClass: hovered
          ? 'border-emerald-400 bg-emerald-500 text-[#0d0c0b] shadow-[0_0_16px_rgba(52,211,153,0.35)] scale-105'
          : 'border-emerald-400/45 bg-[#161412]/90 text-[#f5f0e8]',
      }
    }
    if (isUnavailable) {
      return {
        top: '#472a2e',
        chair: '#342024',
        ring: '#e11d48',
        ringOpacity: 0.4,
        candleEmissive: '#57363a',
        badgeClass: 'border-rose-400/35 bg-[#231417]/90 text-rose-300/90',
      }
    }
    return {
      top: '#322f2c',
      chair: '#262422',
      ring: '#57534e',
      ringOpacity: 0.25,
      candleEmissive: '#44403c',
      badgeClass: 'border-white/10 bg-[#181614]/80 text-stone-500',
    }
  }, [isSelected, isAvailable, isUnavailable, hovered])

  function handlePointerOver(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation()
    setHovered(true)
    document.body.style.cursor = isAvailable ? 'pointer' : 'not-allowed'
  }

  function handlePointerOut() {
    setHovered(false)
    document.body.style.cursor = 'auto'
  }

  function handleClick(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation()
    if (!isAvailable) return
    onSelect(table)
  }

  const liftY = isSelected ? 0.05 : hovered && isAvailable ? 0.025 : 0
  const ringRadius =
    Math.max(table.dimensions.width, table.dimensions.depth) / 2 + 0.56

  return (
    <group
      position={[table.position.x, table.position.y + liftY, table.position.z]}
      rotation={[table.rotation.x, table.rotation.y, table.rotation.z]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Subtle Luminous Floor Halo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[ringRadius - 0.07, ringRadius, 40]} />
        <meshBasicMaterial
          color={palette.ring}
          transparent
          opacity={palette.ringOpacity}
        />
      </mesh>

      {/* Soft Fill Glow for Selected or Hovered Available Table */}
      {(isSelected || (hovered && isAvailable)) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <circleGeometry args={[ringRadius - 0.07, 40]} />
          <meshBasicMaterial
            color={palette.ring}
            transparent
            opacity={isSelected ? 0.18 : 0.1}
          />
        </mesh>
      )}

      {/* Tabletop */}
      {table.shape === 'round' ? (
        <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
          <cylinderGeometry
            args={[
              table.dimensions.width / 2,
              table.dimensions.width / 2,
              0.075,
              36,
            ]}
          />
          <meshStandardMaterial
            color={palette.top}
            roughness={0.38}
            metalness={0.12}
          />
        </mesh>
      ) : (
        <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
          <boxGeometry
            args={[table.dimensions.width, 0.075, table.dimensions.depth]}
          />
          <meshStandardMaterial
            color={palette.top}
            roughness={0.38}
            metalness={0.12}
          />
        </mesh>
      )}

      {/* Glowing Tabletop Votive Candle */}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.045, 0.055, 0.11, 14]} />
        <meshStandardMaterial
          color="#fff4db"
          emissive={palette.candleEmissive}
          emissiveIntensity={isAvailable || isSelected ? 1.4 : 0.2}
          roughness={0.3}
        />
      </mesh>

      {/* Center Pedestal + Brass Collar */}
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.72, 16]} />
        <meshStandardMaterial color="#1c1917" roughness={0.45} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.3, 0.32, 0.055, 22]} />
        <meshStandardMaterial color="#705934" roughness={0.4} metalness={0.65} />
      </mesh>

      {/* Upholstered Dining Chairs */}
      {chairs.map((chair, idx) => (
        <group
          key={idx}
          position={[chair.x, 0, chair.z]}
          rotation={[0, chair.rotY, 0]}
        >
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.42, 0.075, 0.42]} />
            <meshStandardMaterial color={palette.chair} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.71, -0.18]} castShadow>
            <boxGeometry args={[0.42, 0.44, 0.06]} />
            <meshStandardMaterial color={palette.chair} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.045, 0.44, 10]} />
            <meshStandardMaterial color="#1c1917" roughness={0.5} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Minimal Dark-Glass Floating Table Pill */}
      <Html
        position={[0, 1.38, 0]}
        center
        distanceFactor={15}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-[11px] font-semibold tracking-wide whitespace-nowrap backdrop-blur-md transition-all ${palette.badgeClass}`}
        >
          <span>{table.tableNumber}</span>
          <span className="text-[10px] opacity-75">{table.capacity}p</span>
        </div>
      </Html>
    </group>
  )
}
