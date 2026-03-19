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
import { useCallback, useState } from 'react'

const SHAPE_TYPE = 'json-data' as const

declare module 'tldraw' {
  interface TLGlobalShapePropsMap {
    [SHAPE_TYPE]: {
      w: number
      h: number
      json: string
      values: number[]
      labels: string[]
    }
  }
}

export type JsonDataShape = TLShape<typeof SHAPE_TYPE>

export class JsonDataShapeUtil extends ShapeUtil<JsonDataShape> {
  static override type = SHAPE_TYPE
  static override props: RecordProps<JsonDataShape> = {
    w: T.number,
    h: T.number,
    json: T.string,
    values: T.arrayOf(T.number),
    labels: T.arrayOf(T.string),
  }

  getDefaultProps(): JsonDataShape['props'] {
    return {
      w: 300,
      h: 260,
      json: '{"values":[80,60,90,40,70],"labels":["A","B","C","D","E"]}',
      values: [],
      labels: [],
    }
  }

  override canEdit() { return true }
  override canResize() { return true }
  override isAspectRatioLocked() { return false }

  getGeometry(shape: JsonDataShape): Geometry2d {
    return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true })
  }

  override onResize(shape: JsonDataShape, info: TLResizeInfo<JsonDataShape>) {
    return resizeBox(shape, info)
  }

  component(shape: JsonDataShape) {
    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          overflow: 'auto',
          pointerEvents: 'all',
        }}
      >
        <JsonDataComponent shapeId={shape.id} />
      </HTMLContainer>
    )
  }

  indicator(shape: JsonDataShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={8} ry={8} />
  }
}

function JsonDataComponent({ shapeId }: { shapeId: string }) {
  const editor = useEditor()
  const shape = useValue(
    'shape',
    () => editor.getShape(shapeId as any) as JsonDataShape | undefined,
    [editor, shapeId],
  )
  const isEditing = useValue(
    'isEditing',
    () => editor.getEditingShapeId() === shapeId,
    [editor, shapeId],
  )

  const [error, setError] = useState('')

  const json = shape?.props.json ?? ''
  const values = shape?.props.values ?? []
  const labels = shape?.props.labels ?? []
  const hasParsed = values.length > 0

  const updateJson = useCallback(
    (text: string) => {
      if (!shape) return
      editor.updateShape<JsonDataShape>({
        id: shape.id as any,
        type: SHAPE_TYPE,
        props: { json: text },
      })
    },
    [editor, shape],
  )

  const handleParse = useCallback(() => {
    if (!shape) return
    setError('')
    try {
      const parsed = JSON.parse(json)
      if (Array.isArray(parsed.values) && Array.isArray(parsed.labels)) {
        const newValues = parsed.values.map((v: unknown) =>
          Math.max(0, Math.min(100, Number(v) || 0)),
        )
        const newLabels = parsed.labels.map((l: unknown) => String(l))
        editor.updateShape<JsonDataShape>({
          id: shape.id as any,
          type: SHAPE_TYPE,
          props: { values: newValues, labels: newLabels },
        })
        return
      }
      setError('Expected: {"values":[...], "labels":[...]}')
    } catch {
      setError('Invalid JSON')
    }
  }, [editor, shape, json])

  const stopProp = (e: React.PointerEvent | React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation()
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <span>External Data</span>
        <span style={{ fontSize: 10, color: '#999', fontWeight: 400 }}>
          {isEditing ? 'Editing' : 'Double-click to edit'}
        </span>
      </div>

      <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {isEditing ? (
          <>
            <textarea
              value={json}
              onChange={(e) => updateJson(e.target.value)}
              onPointerDown={stopProp}
              onKeyDown={stopProp}
              style={textareaStyle}
              rows={5}
              spellCheck={false}
            />
            {error && <div style={{ color: '#d32f2f', fontSize: 11 }}>{error}</div>}
            <button
              onClick={handleParse}
              onPointerDown={stopProp}
              style={btnStyle}
            >
              Parse &amp; Apply to Chart
            </button>
          </>
        ) : (
          <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#555', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {json}
          </div>
        )}

        {hasParsed && (
          <div style={{ fontSize: 11, color: '#666', borderTop: '1px solid #eee', paddingTop: 6, marginTop: 2 }}>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>Parsed:</div>
            <div>{labels.join(', ')} = {values.join(', ')}</div>
          </div>
        )}
      </div>
    </div>
  )
}

const containerStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  background: '#fff',
  borderRadius: 8,
  border: '1px solid #e0e0e0',
  display: 'flex',
  flexDirection: 'column',
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif",
  fontSize: 13,
}

const headerStyle: React.CSSProperties = {
  padding: '10px 12px 6px',
  fontWeight: 700,
  fontSize: 13,
  color: '#333',
  borderBottom: '1px solid #eee',
  flexShrink: 0,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}

const textareaStyle: React.CSSProperties = {
  width: '100%',
  border: '1px solid #ddd',
  borderRadius: 6,
  padding: '8px 10px',
  fontSize: 12,
  fontFamily: 'monospace',
  resize: 'vertical',
  boxSizing: 'border-box',
  outline: 'none',
  background: '#fafafa',
}

const btnStyle: React.CSSProperties = {
  padding: '6px 12px',
  borderRadius: 6,
  border: '1px solid #ddd',
  background: '#1a73e8',
  color: '#fff',
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 600,
  width: '100%',
}
