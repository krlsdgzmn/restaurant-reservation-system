import {
  Component,
  useEffect,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Compass, MapPin, RotateCcw, Users } from 'lucide-react'
import type { Id } from '../../../convex/_generated/dataModel'
import type { PublicTableWithAvailability } from '../booking/types'
import { RoomShell } from './RoomShell'
import { TableMesh } from './TableMesh'

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Gracefully fall back if WebGL fails
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    )
  } catch {
    return false
  }
}

export default function RestaurantFloorPlan3D({
  tables,
  selectedTableId,
  onSelectTable,
  onSwitchTo2D,
}: {
  tables: PublicTableWithAvailability[]
  selectedTableId: Id<'tables'> | null
  onSelectTable: (table: PublicTableWithAvailability) => void
  onSwitchTo2D: () => void
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const [webglReady, setWebglReady] = useState<boolean | null>(null)

  useEffect(() => {
    setWebglReady(detectWebGLSupport())
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [])

  const selectedTable = tables.find((t) => t._id === selectedTableId) ?? null

  function handleResetCamera() {
    controlsRef.current?.reset()
  }

  const fallbackUI = (
    <div className="flex h-[360px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#161412] p-6 text-center sm:h-[480px] sm:p-8">
      <p className="text-lg font-semibold tracking-tight text-[#f5f0e8]">
        3D View Unavailable on This Device
      </p>
      <p className="mt-2 max-w-sm text-sm text-stone-400">
        WebGL is disabled or unsupported in this browser. Switch to our
        interactive 2D architectural map to choose your table.
      </p>
      <button
        type="button"
        onClick={onSwitchTo2D}
        className="mt-5 rounded-xl bg-[#d4a853] px-5 py-2.5 text-sm font-semibold text-[#141210] transition-colors hover:bg-[#e5be73]"
      >
        Switch to 2D Floor Map
      </button>
    </div>
  )

  if (webglReady === false) {
    return fallbackUI
  }

  return (
    <WebGLErrorBoundary fallback={fallbackUI}>
      <div className="relative h-[360px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#110f0d] shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:h-[480px] lg:h-[580px]">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 12.2, 13.8], fov: 40, near: 0.5, far: 80 }}
        >
          <color attach="background" args={['#110f0d']} />
          <fog attach="fog" args={['#110f0d', 22, 46]} />

          {/* Layered Warm Evening Hospitality Lighting */}
          <ambientLight intensity={0.42} color="#f5e6d3" />
          <hemisphereLight args={['#ffecd2', '#1a1512', 0.5]} />
          <directionalLight
            position={[7, 16, 9]}
            intensity={1.15}
            color="#fff0d8"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-12}
            shadow-camera-right={12}
            shadow-camera-top={10}
            shadow-camera-bottom={-10}
          />
          {/* Warm Dining Room Pendant Pools */}
          <pointLight
            position={[-2.5, 4.8, -1.2]}
            intensity={14}
            distance={14}
            decay={2}
            color="#ffcb7d"
          />
          <pointLight
            position={[3.8, 4.8, 0.5]}
            intensity={12}
            distance={14}
            decay={2}
            color="#ffd494"
          />
          {/* Subtle Cool Twilight Spill from North Window */}
          <directionalLight
            position={[0, 6, -12]}
            intensity={0.4}
            color="#93c5fd"
          />

          <RoomShell />

          {tables.map((table) => (
            <TableMesh
              key={table._id}
              table={table}
              isSelected={table._id === selectedTableId}
              onSelect={onSelectTable}
            />
          ))}

          <OrbitControls
            ref={controlsRef}
            enableDamping
            dampingFactor={0.08}
            minDistance={6.5}
            maxDistance={23}
            minPolarAngle={0.22}
            maxPolarAngle={Math.PI / 2.25}
            target={[0, 0.25, -0.3]}
          />
        </Canvas>

        {/* Top-left Glass Legend Overlay */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[calc(100%-6.5rem)] flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl border border-white/10 bg-[#141210]/85 px-2.5 py-1.5 text-[10px] font-medium text-stone-300 backdrop-blur-md sm:top-4 sm:left-4 sm:max-w-none sm:gap-3 sm:px-3.5 sm:py-2 sm:text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#e7c57c] shadow-[0_0_8px_rgba(231,197,124,0.8)]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Reserved
          </span>
          <span className="hidden items-center gap-1.5 sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-stone-500" />
            Size Mismatch
          </span>
        </div>

        {/* Top-right Reset Camera Button */}
        <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4">
          <button
            type="button"
            onClick={handleResetCamera}
            aria-label="Reset 3D camera view"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#141210]/85 px-2.5 py-1.5 text-[11px] font-medium text-stone-200 backdrop-blur-md transition-colors hover:border-[#d4a853]/50 hover:text-[#f5f0e8] sm:px-3.5 sm:py-2 sm:text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#d4a853]" />
            <span className="hidden sm:inline">Reset View</span>
            <span className="sm:hidden">Reset</span>
          </button>
        </div>

        {/* Bottom HUD */}
        <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 flex flex-wrap items-end justify-between gap-2 sm:right-4 sm:bottom-4 sm:left-4 sm:gap-3">
          {selectedTable ? (
            <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#d4a853]/45 bg-[#161412]/90 px-3 py-2 shadow-2xl backdrop-blur-md sm:gap-3.5 sm:px-4 sm:py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#d4a853] font-mono text-xs font-bold text-[#141210] sm:h-10 sm:w-10">
                {selectedTable.tableNumber}
              </div>
              <div className="min-w-0 text-xs">
                <div className="truncate font-semibold text-[#f5f0e8]">
                  Table {selectedTable.tableNumber}
                  {selectedTable.label ? ` · ${selectedTable.label}` : ''}
                </div>
                <div className="mt-0.5 flex items-center gap-2.5 text-[11px] text-stone-400 sm:mt-1 sm:gap-3 sm:text-xs">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#d4a853]" />
                    {selectedTable.zone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3 text-[#d4a853]" />
                    {selectedTable.minCapacity > 1
                      ? `${selectedTable.minCapacity}–${selectedTable.capacity}`
                      : `Up to ${selectedTable.capacity}`}{' '}
                    guests
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#141210]/85 px-3 py-1.5 text-[11px] text-stone-300 backdrop-blur-md sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs">
              <Compass className="h-3.5 w-3.5 shrink-0 text-[#d4a853]" />
              <span className="sm:hidden">Drag · Pinch · Tap a table</span>
              <span className="hidden sm:inline">
                Drag to orbit · Scroll to zoom · Click any glowing table
              </span>
            </div>
          )}
        </div>
      </div>
    </WebGLErrorBoundary>
  )
}
