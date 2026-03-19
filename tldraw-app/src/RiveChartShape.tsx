import {
  Geometry2d,
  HTMLContainer,
  RecordProps,
  Rectangle2d,
  ShapeUtil,
  T,
  TLResizeInfo,
  TLShape,
  resizeBox,
  useEditor,
  useValue,
} from 'tldraw'
import { useEffect, useRef, useCallback, useState } from 'react'
import * as rive from '@rive-app/canvas'

// ---------- Shape type declaration ----------

const SHAPE_TYPE = 'rive-chart' as const

declare module 'tldraw' {
  interface TLGlobalShapePropsMap {
    [SHAPE_TYPE]: {
      w: number
      h: number
      values: number[]
      labels: string[]
    }
  }
}

type RiveChartShape = TLShape<typeof SHAPE_TYPE>

// ---------- ShapeUtil ----------

export class RiveChartShapeUtil extends ShapeUtil<RiveChartShape> {
  static override type = SHAPE_TYPE
  static override props: RecordProps<RiveChartShape> = {
    w: T.number,
    h: T.number,
    values: T.arrayOf(T.number),
    labels: T.arrayOf(T.string),
  }

  getDefaultProps(): RiveChartShape['props'] {
    return {
      w: 720,
      h: 480,
      values: [72, 45, 88, 33, 61],
      labels: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'],
    }
  }

  override canEdit() {
    return false
  }
  override canResize() {
    return true
  }
  override isAspectRatioLocked() {
    return false
  }

  getGeometry(shape: RiveChartShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  override onResize(shape: RiveChartShape, info: TLResizeInfo<RiveChartShape>) {
    return resizeBox(shape, info)
  }

  component(shape: RiveChartShape) {
    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          overflow: 'hidden',
          borderRadius: 14,
          pointerEvents: 'all',
        }}
      >
        <RiveChartComponent shapeId={shape.id} />
      </HTMLContainer>
    )
  }

  indicator() {
    return null
  }
}

// ---------- React Component ----------

interface BarState {
  riveInstance: rive.Rive | null
  levelInput: rive.StateMachineInput | null
}

function RiveChartComponent({ shapeId }: { shapeId: string }) {
  const editor = useEditor()

  const shape = useValue('shape', () => editor.getShape(shapeId as any) as RiveChartShape | undefined, [editor, shapeId])

  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([])
  const barStates = useRef<BarState[]>([])
  const initializedSet = useRef<Set<number>>(new Set())
  const [dragIndex, setDragIndex] = useState(-1)
  const [editingIndex, setEditingIndex] = useState(-1)

  const values = shape?.props.values ?? [0, 0, 0, 0, 0]
  const labels = shape?.props.labels ?? ['', '', '', '', '']

  // Store latest values in a ref so Rive onLoad can read them without stale closure
  const valuesRef = useRef(values)
  valuesRef.current = values

  const initBar = useCallback((canvas: HTMLCanvasElement | null, index: number) => {
    if (!canvas) return
    // Skip if this canvas element was already initialized
    if (canvasRefs.current[index] === canvas && initializedSet.current.has(index)) return
    canvasRefs.current[index] = canvas

    if (barStates.current[index]?.riveInstance) {
      barStates.current[index].riveInstance!.cleanup()
    }

    initializedSet.current.add(index)

    const r = new rive.Rive({
      src: '/water_bar_demo_jamie.riv',
      canvas,
      autoplay: true,
      stateMachines: 'State Machine',
      useOffscreenRenderer: true,
      shouldDisableRiveListeners: true,
      layout: new rive.Layout({
        fit: rive.Fit.Cover,
        alignment: rive.Alignment.BottomCenter,
      }),
      onLoad: () => {
        r.resizeDrawingSurfaceToCanvas()
        const inputs = r.stateMachineInputs('State Machine')
        let levelInput: rive.StateMachineInput | null = null
        if (inputs) {
          const found = inputs.find((inp) => inp.name === 'Level')
          if (found) {
            levelInput = found
            try { found.value = valuesRef.current[index] ?? 0 } catch {}
          }
        }
        barStates.current[index] = { riveInstance: r, levelInput }
      },
    })
  }, [])

  // Sync values from shape props into Rive inputs
  useEffect(() => {
    values.forEach((val, i) => {
      const bs = barStates.current[i]
      if (bs?.levelInput) {
        try { bs.levelInput.value = val } catch {}
      }
    })
  }, [values])

  // Resize Rive surfaces when shape dimensions change
  useEffect(() => {
    const timer = setTimeout(() => {
      barStates.current.forEach((bs) => {
        bs?.riveInstance?.resizeDrawingSurfaceToCanvas()
      })
    }, 50)
    return () => clearTimeout(timer)
  }, [shape?.props.w, shape?.props.h])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      barStates.current.forEach((bs) => bs?.riveInstance?.cleanup())
    }
  }, [])

  const yToValue = (clientY: number, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect()
    const relY = clientY - rect.top
    const pct = 1 - relY / rect.height
    return Math.round(Math.max(0, Math.min(100, pct * 100)))
  }

  const updateBarValue = (index: number, value: number) => {
    if (!shape) return
    const newValues = [...shape.props.values]
    newValues[index] = value
    editor.updateShape<RiveChartShape>({
      id: shape.id as any,
      type: SHAPE_TYPE,
      props: { values: newValues },
    })
  }

  const handlePointerDown = (e: React.PointerEvent, index: number) => {
    e.stopPropagation()
    e.preventDefault()
    const canvas = canvasRefs.current[index]
    if (!canvas) return
    setDragIndex(index)
    const val = yToValue(e.clientY, canvas)
    updateBarValue(index, val)
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent, index: number) => {
    if (dragIndex !== index) return
    e.stopPropagation()
    const canvas = canvasRefs.current[index]
    if (!canvas) return
    const val = yToValue(e.clientY, canvas)
    updateBarValue(index, val)
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragIndex >= 0) {
      e.stopPropagation()
      setDragIndex(-1)
    }
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'transparent',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif",
        userSelect: 'none',
      }}
      onPointerUp={handlePointerUp}
    >

      {/* Chart */}
      <div style={{ flex: 1, display: 'flex', gap: 0, minHeight: 0, padding: '0 4px' }}>
        {labels.map((label, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {/* Canvas wrap */}
            <div
              style={{
                flex: 1,
                width: '100%',
                minHeight: 0,
                cursor: 'pointer',
                borderRadius: 4,
                transition: 'background 0.15s',
                background:
                  dragIndex === i
                    ? 'rgba(45,155,240,0.12)'
                    : 'transparent',
              }}
              onPointerDown={(e) => handlePointerDown(e, i)}
              onPointerMove={(e) => handlePointerMove(e, i)}
            >
              <canvas
                ref={(el) => initBar(el, i)}
                style={{ display: 'block', width: '100%', height: '100%' }}
              />
            </div>

            {/* Label */}
            <div style={{ textAlign: 'center', padding: '5px 0 2px', flexShrink: 0 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.5)',
                  textTransform: 'uppercase' as const,
                  letterSpacing: '0.05em',
                }}
              >
                {label}
              </div>
              {editingIndex === i ? (
                <input
                  autoFocus
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={values[i]}
                  onPointerDown={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    e.stopPropagation()
                    if (e.key === 'Enter') {
                      const val = Math.max(0, Math.min(100, Number((e.target as HTMLInputElement).value) || 0))
                      updateBarValue(i, val)
                      setEditingIndex(-1)
                    } else if (e.key === 'Escape') {
                      setEditingIndex(-1)
                    }
                  }}
                  onBlur={(e) => {
                    const val = Math.max(0, Math.min(100, Number(e.target.value) || 0))
                    updateBarValue(i, val)
                    setEditingIndex(-1)
                  }}
                  style={{
                    width: 48,
                    fontSize: 16,
                    fontWeight: 700,
                    color: '#50c4ed',
                    fontVariantNumeric: 'tabular-nums',
                    background: 'rgba(80,196,237,0.1)',
                    border: '1px solid #50c4ed',
                    borderRadius: 4,
                    textAlign: 'center',
                    outline: 'none',
                    padding: '1px 2px',
                  }}
                />
              ) : (
                <div
                  onClick={(e) => {
                    e.stopPropagation()
                    setEditingIndex(i)
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  style={{
                    fontSize: 16,
                    fontWeight: 700,
                    color: '#50c4ed',
                    fontVariantNumeric: 'tabular-nums',
                    cursor: 'text',
                  }}
                >
                  {values[i]}%
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
