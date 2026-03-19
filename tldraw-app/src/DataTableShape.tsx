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

const SHAPE_TYPE = 'data-table' as const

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

export type DataTableShape = TLShape<typeof SHAPE_TYPE>

export class DataTableShapeUtil extends ShapeUtil<DataTableShape> {
  static override type = SHAPE_TYPE
  static override props: RecordProps<DataTableShape> = {
    w: T.number,
    h: T.number,
    values: T.arrayOf(T.number),
    labels: T.arrayOf(T.string),
  }

  getDefaultProps(): DataTableShape['props'] {
    return {
      w: 440,
      h: 280,
      values: [72, 45, 88, 33, 61],
      labels: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'],
    }
  }

  override canEdit() {
    return true
  }
  override canResize() {
    return true
  }
  override isAspectRatioLocked() {
    return false
  }

  getGeometry(shape: DataTableShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  override onResize(shape: DataTableShape, info: TLResizeInfo<DataTableShape>) {
    return resizeBox(shape, info)
  }

  component(shape: DataTableShape) {
    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          overflow: 'auto',
          pointerEvents: 'all',
        }}
      >
        <DataTableComponent shapeId={shape.id} />
      </HTMLContainer>
    )
  }

  indicator(shape: DataTableShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={8} ry={8} />
  }
}

function DataTableComponent({ shapeId }: { shapeId: string }) {
  const editor = useEditor()
  const shape = useValue(
    'shape',
    () => editor.getShape(shapeId as any) as DataTableShape | undefined,
    [editor, shapeId],
  )

  const isEditing = useValue(
    'isEditing',
    () => editor.getEditingShapeId() === shapeId,
    [editor, shapeId],
  )

  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map())

  const values = shape?.props.values ?? []
  const labels = shape?.props.labels ?? []

  const updateValue = useCallback(
    (index: number, raw: string) => {
      if (!shape) return
      const num = Math.max(0, Math.min(100, Number(raw) || 0))
      const newValues = [...shape.props.values]
      newValues[index] = num
      editor.updateShape<DataTableShape>({
        id: shape.id as any,
        type: 'data-table',
        props: { values: newValues },
      })
    },
    [editor, shape],
  )

  const updateLabel = useCallback(
    (index: number, text: string) => {
      if (!shape) return
      const newLabels = [...shape.props.labels]
      newLabels[index] = text
      editor.updateShape<DataTableShape>({
        id: shape.id as any,
        type: 'data-table',
        props: { labels: newLabels },
      })
    },
    [editor, shape],
  )

  const addRow = useCallback(() => {
    if (!shape) return
    editor.updateShape<DataTableShape>({
      id: shape.id as any,
      type: 'data-table',
      props: {
        values: [...shape.props.values, 50],
        labels: [...shape.props.labels, `Q${shape.props.labels.length + 1}`],
      },
    })
  }, [editor, shape])

  const removeRow = useCallback(
    (index: number) => {
      if (!shape || shape.props.values.length <= 1) return
      editor.updateShape<DataTableShape>({
        id: shape.id as any,
        type: 'data-table',
        props: {
          values: shape.props.values.filter((_, i) => i !== index),
          labels: shape.props.labels.filter((_, i) => i !== index),
        },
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
        background: '#ffffff',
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
        <span>Chart Data</span>
        <span style={{ fontSize: 10, color: '#999', fontWeight: 400 }}>
          {isEditing ? 'Editing' : 'Double-click to edit'}
        </span>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '0' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
          }}
        >
          <thead>
            <tr style={{ background: '#f8f8f8' }}>
              <th style={thStyle}>Label</th>
              <th style={thStyle}>Value</th>
              <th style={thStyle}>Progress</th>
              {isEditing && <th style={{ ...thStyle, width: 32 }} />}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={tdStyle}>
                  {isEditing ? (
                    <input
                      ref={(el) => {
                        if (el) inputRefs.current.set(`label-${i}`, el)
                      }}
                      type="text"
                      value={label}
                      onChange={(e) => updateLabel(i, e.target.value)}
                      onPointerDown={stopProp}
                      onKeyDown={stopProp}
                      style={inputStyle}
                    />
                  ) : (
                    <span style={{ color: '#555' }}>{label}</span>
                  )}
                </td>
                <td style={tdStyle}>
                  {isEditing ? (
                    <input
                      ref={(el) => {
                        if (el) inputRefs.current.set(`value-${i}`, el)
                      }}
                      type="number"
                      min={0}
                      max={100}
                      value={values[i] ?? 0}
                      onChange={(e) => updateValue(i, e.target.value)}
                      onPointerDown={stopProp}
                      onKeyDown={stopProp}
                      style={{ ...inputStyle, textAlign: 'right' }}
                    />
                  ) : (
                    <span style={{ color: '#1a73e8', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {values[i]}%
                    </span>
                  )}
                </td>
                <td style={tdStyle}>
                  <ProgressBarCell
                    value={values[i] ?? 0}
                    onValueChange={(v) => updateValue(i, String(v))}
                  />
                </td>
                {isEditing && (
                  <td style={{ ...tdStyle, textAlign: 'center', width: 32 }}>
                    <button
                      onClick={() => removeRow(i)}
                      onPointerDown={stopProp}
                      style={deleteBtnStyle}
                      title="Remove row"
                    >
                      x
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isEditing && (
        <div style={{ padding: '6px 12px 10px', flexShrink: 0 }}>
          <button
            onClick={addRow}
            onPointerDown={stopProp}
            style={addBtnStyle}
          >
            + Add Row
          </button>
        </div>
      )}
    </div>
  )
}

function ProgressBarCell({
  value,
  onValueChange,
}: {
  value: number
  onValueChange: (v: number) => void
}) {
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
        width: 120,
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

const thStyle: React.CSSProperties = {
  padding: '6px 12px',
  textAlign: 'left',
  fontSize: 11,
  fontWeight: 600,
  color: '#888',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
}

const tdStyle: React.CSSProperties = {
  padding: '4px 12px',
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  border: '1px solid #ddd',
  borderRadius: 4,
  padding: '4px 8px',
  fontSize: 13,
  outline: 'none',
  boxSizing: 'border-box',
  background: '#fafafa',
}

const deleteBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#ccc',
  cursor: 'pointer',
  fontSize: 14,
  fontWeight: 700,
  padding: '2px 6px',
  borderRadius: 4,
  lineHeight: 1,
}

const addBtnStyle: React.CSSProperties = {
  background: '#f0f0f0',
  border: '1px solid #ddd',
  borderRadius: 6,
  padding: '5px 14px',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  color: '#555',
  width: '100%',
}
