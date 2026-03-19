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
import { useCallback, useRef, useState } from 'react'

const SHAPE_TYPE = 'sea-level-table' as const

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

export type SeaLevelTableShape = TLShape<typeof SHAPE_TYPE>

export class SeaLevelTableShapeUtil extends ShapeUtil<SeaLevelTableShape> {
  static override type = SHAPE_TYPE
  static override props: RecordProps<SeaLevelTableShape> = {
    w: T.number,
    h: T.number,
    value: T.number,
    label: T.string,
  }

  getDefaultProps(): SeaLevelTableShape['props'] {
    return { w: 280, h: 120, value: 65, label: 'Sea Level' }
  }

  override canEdit() { return true }
  override canResize() { return true }
  override isAspectRatioLocked() { return false }

  getGeometry(shape: SeaLevelTableShape): Geometry2d {
    return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true })
  }

  override onResize(shape: SeaLevelTableShape, info: TLResizeInfo<SeaLevelTableShape>) {
    return resizeBox(shape, info)
  }

  component(shape: SeaLevelTableShape) {
    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          overflow: 'auto',
          pointerEvents: 'all',
        }}
      >
        <SeaLevelTableComponent shapeId={shape.id} />
      </HTMLContainer>
    )
  }

  indicator(shape: SeaLevelTableShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={8} ry={8} />
  }
}

function SeaLevelTableComponent({ shapeId }: { shapeId: string }) {
  const editor = useEditor()
  const shape = useValue(
    'shape',
    () => editor.getShape(shapeId as any) as SeaLevelTableShape | undefined,
    [editor, shapeId],
  )
  const isEditing = useValue(
    'isEditing',
    () => editor.getEditingShapeId() === shapeId,
    [editor, shapeId],
  )

  const value = shape?.props.value ?? 65
  const label = shape?.props.label ?? 'Sea Level'

  const updateValue = useCallback(
    (v: number) => {
      if (!shape) return
      const clamped = Math.max(0, Math.min(100, v))
      editor.updateShape<SeaLevelTableShape>({
        id: shape.id as any,
        type: SHAPE_TYPE,
        props: { value: clamped },
      })
    },
    [editor, shape],
  )

  const updateLabel = useCallback(
    (text: string) => {
      if (!shape) return
      editor.updateShape<SeaLevelTableShape>({
        id: shape.id as any,
        type: SHAPE_TYPE,
        props: { label: text },
      })
    },
    [editor, shape],
  )

  const stopProp = (e: React.PointerEvent | React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation()
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#fff',
        borderRadius: 8,
        border: '1px solid #e0e0e0',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif",
        userSelect: isEditing ? 'text' : 'none',
        fontSize: 13,
      }}
    >
      <div
        style={{
          padding: '10px 12px 6px',
          fontWeight: 700,
          fontSize: 13,
          color: '#333',
          borderBottom: '1px solid #eee',
          flexShrink: 0,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span>Sea Level Data</span>
        <span style={{ fontSize: 10, color: '#999', fontWeight: 400 }}>
          {isEditing ? 'Editing' : 'Double-click to edit'}
        </span>
      </div>

      <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '0.04em', minWidth: 40 }}>
            Label
          </span>
          {isEditing ? (
            <input
              type="text"
              value={label}
              onChange={(e) => updateLabel(e.target.value)}
              onPointerDown={stopProp}
              onKeyDown={stopProp}
              style={inputStyle}
            />
          ) : (
            <span style={{ color: '#555' }}>{label}</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#888', textTransform: 'uppercase', letterSpacing: '0.04em', minWidth: 40 }}>
            Value
          </span>
          {isEditing ? (
            <input
              type="number"
              min={0}
              max={100}
              value={value}
              onChange={(e) => updateValue(Number(e.target.value) || 0)}
              onPointerDown={stopProp}
              onKeyDown={stopProp}
              style={{ ...inputStyle, width: 60, textAlign: 'right' }}
            />
          ) : (
            <span style={{ color: '#1a73e8', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              {value}%
            </span>
          )}
        </div>

        <ProgressBar value={value} onValueChange={updateValue} />
      </div>
    </div>
  )
}

function ProgressBar({ value, onValueChange }: { value: number; onValueChange: (v: number) => void }) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [dragging, setDragging] = useState(false)

  const xToValue = useCallback((clientX: number) => {
    const track = trackRef.current
    if (!track) return value
    const rect = track.getBoundingClientRect()
    const pct = (clientX - rect.left) / rect.width
    return Math.round(Math.max(0, Math.min(100, pct * 100)))
  }, [value])

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setDragging(true)
    onValueChange(xToValue(e.clientX))
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }, [xToValue, onValueChange])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return
    e.stopPropagation()
    onValueChange(xToValue(e.clientX))
  }, [dragging, xToValue, onValueChange])

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!dragging) return
    e.stopPropagation()
    setDragging(false)
  }, [dragging])

  return (
    <div
      ref={trackRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        width: '100%',
        height: 20,
        borderRadius: 10,
        background: '#e8edf1',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${value}%`,
          height: '100%',
          borderRadius: 10,
          background: 'linear-gradient(90deg, #50c4ed, #3ba8d4)',
          transition: dragging ? 'none' : 'width 0.2s ease',
        }}
      />
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  flex: 1,
  border: '1px solid #ddd',
  borderRadius: 4,
  padding: '4px 8px',
  fontSize: 13,
  outline: 'none',
  boxSizing: 'border-box',
  background: '#fafafa',
}
