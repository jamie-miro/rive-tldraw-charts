import { Editor, Tldraw, createShapeId } from 'tldraw'
import 'tldraw/tldraw.css'
import { RiveChartShapeUtil } from './RiveChartShape'
import { DataTableShapeUtil } from './DataTableShape'
import { DataFeedBindingUtil } from './DataFeedBinding'
import { RiveWidgetShapeUtil } from './RiveWidgetShape'
import { RiveIconShapeUtil } from './RiveIconShape'
import { SeaLevelChartShapeUtil } from './SeaLevelChartShape'
import { SeaLevelTableShapeUtil } from './SeaLevelTableShape'
import { SeaLevelBindingUtil } from './SeaLevelBinding'
import { JsonDataShapeUtil } from './JsonDataShape'
import { JsonDataBindingUtil } from './JsonDataBinding'
import { useCallback, useRef } from 'react'

const shapeUtils = [RiveChartShapeUtil, DataTableShapeUtil, RiveWidgetShapeUtil, RiveIconShapeUtil, SeaLevelChartShapeUtil, SeaLevelTableShapeUtil, JsonDataShapeUtil]
const bindingUtils = [DataFeedBindingUtil, SeaLevelBindingUtil, JsonDataBindingUtil]

const INITIAL_VALUES = [72, 45, 88, 33, 61]
const INITIAL_LABELS = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5']

export default function App() {
  const editorRef = useRef<Editor | null>(null)

  const handleMount = useCallback((editor: Editor) => {
    editorRef.current = editor

    const chartId = 'shape:riveChart' as any
    const tableId = 'shape:dataTable' as any

    editor.createShape({
      id: chartId,
      type: 'rive-chart',
      x: 400,
      y: 150,
      props: {
        w: 720,
        h: 480,
        values: INITIAL_VALUES,
        labels: INITIAL_LABELS,
      },
    })

    editor.createShape({
      id: tableId,
      type: 'data-table',
      x: 50,
      y: 150,
      props: {
        w: 440,
        h: 300,
        values: INITIAL_VALUES,
        labels: INITIAL_LABELS,
      },
    })

    editor.createBinding({
      type: 'data-feed',
      fromId: tableId,
      toId: chartId,
    })

    const seaChartId = 'shape:seaLevelChart' as any
    const seaTableId = 'shape:seaLevelTable' as any

    editor.createShape({
      id: seaChartId,
      type: 'sea-level-chart',
      x: 400,
      y: 700,
      props: { w: 480, h: 800, value: 65, label: 'Sea Level' },
    })

    editor.createShape({
      id: seaTableId,
      type: 'sea-level-table',
      x: 50,
      y: 700,
      props: { w: 280, h: 140, value: 65, label: 'Sea Level' },
    })

    editor.createBinding({
      type: 'sea-level-feed',
      fromId: seaTableId,
      toId: seaChartId,
    })

    const jsonDataId = 'shape:jsonData' as any

    editor.createShape({
      id: jsonDataId,
      type: 'json-data',
      x: 50,
      y: 500,
      props: {
        w: 300,
        h: 260,
        json: '{"values":[80,60,90,40,70],"labels":["A","B","C","D","E"]}',
        values: [],
        labels: [],
      },
    })

    editor.createBinding({
      type: 'json-data-feed',
      fromId: jsonDataId,
      toId: chartId,
    })
  }, [])

  const addRiveWidget = useCallback(() => {
    const editor = editorRef.current
    if (!editor) return
    const center = editor.getViewportScreenCenter()
    const point = editor.screenToPage(center)
    editor.createShape({
      id: createShapeId(),
      type: 'rive-widget',
      x: point.x - 100,
      y: point.y - 100,
    })
  }, [])

  const addRiveIcon = useCallback(() => {
    const editor = editorRef.current
    if (!editor) return
    const center = editor.getViewportScreenCenter()
    const point = editor.screenToPage(center)
    editor.createShape({
      id: createShapeId(),
      type: 'rive-icon',
      x: point.x - 60,
      y: point.y - 60,
    })
  }, [])

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Tldraw
        shapeUtils={shapeUtils}
        bindingUtils={bindingUtils}
        onMount={handleMount}
        components={{ StylePanel: null, MenuPanel: null }}
      />
      <div
          style={{
            position: 'fixed',
            top: 12,
            right: 12,
            display: 'flex',
            gap: 6,
            zIndex: 1000,
          }}
        >
          <button onClick={addRiveWidget} style={toolbarBtnStyle}>
            + Rive Widget
          </button>
        </div>
    </div>
  )
}

const toolbarBtnStyle: React.CSSProperties = {
  padding: '6px 14px',
  fontSize: 12,
  fontWeight: 600,
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif",
  background: '#fff',
  border: '1px solid #ddd',
  borderRadius: 8,
  cursor: 'pointer',
  color: '#333',
  boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
}
