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

const SHAPE_TYPE = 'sea-level-chart' as const

declare module 'tldraw' {
  interface TLGlobalShapePropsMap {
    [SHAPE_TYPE]: {
      w: number
      h: number
      value: number
      label: string
    }
  }
}

type SeaLevelChartShape = TLShape<typeof SHAPE_TYPE>

export class SeaLevelChartShapeUtil extends ShapeUtil<SeaLevelChartShape> {
  static override type = SHAPE_TYPE
  static override props: RecordProps<SeaLevelChartShape> = {
    w: T.number,
    h: T.number,
    value: T.number,
    label: T.string,
  }

  getDefaultProps(): SeaLevelChartShape['props'] {
    return { w: 480, h: 800, value: 65, label: 'Sea Level' }
  }

  override canEdit() { return false }
  override canResize() { return true }
  override isAspectRatioLocked() { return false }

  getGeometry(shape: SeaLevelChartShape): Geometry2d {
    return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true })
  }

  override onResize(shape: SeaLevelChartShape, info: TLResizeInfo<SeaLevelChartShape>) {
    return resizeBox(shape, info)
  }

  component(shape: SeaLevelChartShape) {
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
        <SeaLevelComponent shapeId={shape.id} />
      </HTMLContainer>
    )
  }

  indicator() { return null }
}

function SeaLevelComponent({ shapeId }: { shapeId: string }) {
  const editor = useEditor()
  const shape = useValue(
    'shape',
    () => editor.getShape(shapeId as any) as SeaLevelChartShape | undefined,
    [editor, shapeId],
  )

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const riveRef = useRef<rive.Rive | null>(null)
  const levelInputRef = useRef<rive.StateMachineInput | null>(null)
  const [dragging, setDragging] = useState(false)
  const [editing, setEditing] = useState(false)

  const value = shape?.props.value ?? 65
  const label = shape?.props.label ?? 'Sea Level'
  const valueRef = useRef(value)
  valueRef.current = value

  const initCanvas = useCallback((el: HTMLCanvasElement | null) => {
    if (!el || canvasRef.current === el) return
    canvasRef.current = el

    riveRef.current?.cleanup()
    riveRef.current = null

    const r = new rive.Rive({
      src: '/sea_level_bar_chart.riv',
      canvas: el,
      artboard: 'water-column-ship',
      autoplay: true,
      stateMachines: 'interactive',
      useOffscreenRenderer: true,
      shouldDisableRiveListeners: true,
      layout: new rive.Layout({
        fit: rive.Fit.Contain,
        alignment: rive.Alignment.Center,
      }),
      onLoad: () => {
        r.resizeDrawingSurfaceToCanvas()
        try {
          const ab = (r as any).artboard;
          if (ab && typeof ab.backgroundColor === 'object') {
            ab.backgroundColor = { r: 0, g: 0, b: 0, a: 0 };
          }
        } catch {}
        const inputs = r.stateMachineInputs('interactive')
        const found = inputs?.find((inp) => inp.name === 'level')
        if (found) {
          levelInputRef.current = found
          try { found.value = valueRef.current } catch {}
        }
        riveRef.current = r
      },
    })
  }, [])

  useEffect(() => {
    if (levelInputRef.current) {
      try { levelInputRef.current.value = value } catch {}
    }
  }, [value])

  useEffect(() => {
    const timer = setTimeout(() => {
      riveRef.current?.resizeDrawingSurfaceToCanvas()
    }, 50)
    return () => clearTimeout(timer)
  }, [shape?.props.w, shape?.props.h])

  useEffect(() => {
    return () => { riveRef.current?.cleanup() }
  }, [])

  const updateValue = useCallback(
    (v: number) => {
      if (!shape) return
      editor.updateShape<SeaLevelChartShape>({
        id: shape.id as any,
        type: SHAPE_TYPE,
        props: { value: v },
      })
    },
    [editor, shape],
  )

  const yToValue = (clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return value
    const rect = canvas.getBoundingClientRect()
    const pct = 1 - (clientY - rect.top) / rect.height
    return Math.round(Math.max(0, Math.min(100, pct * 100)))
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setDragging(true)
    updateValue(yToValue(e.clientY))
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return
    e.stopPropagation()
    updateValue(yToValue(e.clientY))
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragging) return
    e.stopPropagation()
    setDragging(false)
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'transparent',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif",
        userSelect: 'none',
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          cursor: 'pointer',
          borderRadius: 4,
          transition: 'background 0.15s',
          background: dragging ? 'rgba(45,155,240,0.12)' : 'transparent',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <canvas
          ref={initCanvas}
          style={{ display: 'block', width: '100%', height: '100%' }}
        />
      </div>

      <div style={{ textAlign: 'center', padding: '6px 0 4px', flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </div>
        {editing ? (
          <input
            autoFocus
            type="number"
            min={0}
            max={100}
            defaultValue={value}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Enter') {
                updateValue(Math.max(0, Math.min(100, Number((e.target as HTMLInputElement).value) || 0)))
                setEditing(false)
              } else if (e.key === 'Escape') {
                setEditing(false)
              }
            }}
            onBlur={(e) => {
              updateValue(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
              setEditing(false)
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
            onClick={(e) => { e.stopPropagation(); setEditing(true) }}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: '#50c4ed',
              fontVariantNumeric: 'tabular-nums',
              cursor: 'text',
            }}
          >
            {value}%
          </div>
        )}
      </div>
    </div>
  )
}
