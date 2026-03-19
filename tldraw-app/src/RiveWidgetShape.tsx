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
import { useCallback, useEffect, useRef, useState } from 'react'
import * as rive from '@rive-app/canvas'

const SHAPE_TYPE = 'rive-widget' as const

function useRivFiles() {
  const [files, setFiles] = useState<string[]>([])
  useEffect(() => {
    fetch('/api/riv-files')
      .then((r) => r.json())
      .then((list: string[]) => setFiles(list))
      .catch(() => {})
  }, [])
  return files
}

declare module 'tldraw' {
  interface TLGlobalShapePropsMap {
    [SHAPE_TYPE]: {
      w: number
      h: number
      src: string
      stateMachine: string
      artboard: string
    }
  }
}

type RiveWidgetShape = TLShape<typeof SHAPE_TYPE>

export class RiveWidgetShapeUtil extends ShapeUtil<RiveWidgetShape> {
  static override type = SHAPE_TYPE
  static override props: RecordProps<RiveWidgetShape> = {
    w: T.number,
    h: T.number,
    src: T.string,
    stateMachine: T.string,
    artboard: T.string,
  }

  getDefaultProps(): RiveWidgetShape['props'] {
    return {
      w: 600,
      h: 600,
      src: 'bee_baby.riv',
      stateMachine: 'State Machine 1',
      artboard: '',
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
  override hideSelectionBoundsBg() {
    return true
  }
  override hideSelectionBoundsFg() {
    return true
  }

  getGeometry(shape: RiveWidgetShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  override onResize(shape: RiveWidgetShape, info: TLResizeInfo<RiveWidgetShape>) {
    return resizeBox(shape, info)
  }

  component(shape: RiveWidgetShape) {
    return (
      <HTMLContainer
        style={{
          width: shape.props.w,
          height: shape.props.h,
          overflow: 'hidden',
          borderRadius: 12,
          pointerEvents: 'all',
        }}
      >
        <RiveWidgetComponent shapeId={shape.id} />
      </HTMLContainer>
    )
  }

  indicator() {
    return null
  }
}

interface DiscoveredInput {
  name: string
  type: 'number' | 'boolean' | 'trigger'
  riveInput: rive.StateMachineInput
}

function RiveWidgetComponent({ shapeId }: { shapeId: string }) {
  const editor = useEditor()
  const rivFiles = useRivFiles()
  const shape = useValue(
    'shape',
    () => editor.getShape(shapeId as any) as RiveWidgetShape | undefined,
    [editor, shapeId],
  )

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const riveRef = useRef<rive.Rive | null>(null)
  const currentSrcRef = useRef('')
  const currentArtboardRef = useRef('')
  const [showSettings, setShowSettings] = useState(false)
  const [availableArtboards, setAvailableArtboards] = useState<string[]>([])
  const [availableSMs, setAvailableSMs] = useState<string[]>([])
  const [inputs, setInputs] = useState<DiscoveredInput[]>([])
  const [, forceUpdate] = useState(0)

  const src = shape?.props.src ?? 'bee_baby.riv'
  const stateMachine = shape?.props.stateMachine ?? 'State Machine 1'
  const artboard = shape?.props.artboard ?? ''

  const initRive = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    riveRef.current?.cleanup()
    riveRef.current = null
    setInputs([])

    const opts: ConstructorParameters<typeof rive.Rive>[0] = {
      src: '/' + src,
      canvas,
      autoplay: true,
      stateMachines: stateMachine,
      shouldDisableRiveListeners: false,
      layout: new rive.Layout({
        fit: rive.Fit.Contain,
        alignment: rive.Alignment.Center,
      }),
      onLoad: () => {
        r.resizeDrawingSurfaceToCanvas()
        riveRef.current = r

        const contents = r.contents
        if (contents?.artboards) {
          setAvailableArtboards(contents.artboards.map((ab: any) => ab.name))
          const activeAb = contents.artboards.find(
            (ab: any) => ab.name === (artboard || contents.artboards[0]?.name),
          ) || contents.artboards[0]
          if (activeAb?.stateMachines) {
            setAvailableSMs(activeAb.stateMachines.map((sm: any) => sm.name))
          }
        }

        const smInputs = r.stateMachineInputs(stateMachine)
        if (smInputs) {
          const discovered: DiscoveredInput[] = smInputs.map((inp) => {
            let type: DiscoveredInput['type'] = 'trigger'
            if (inp.type === rive.StateMachineInputType.Number) type = 'number'
            else if (inp.type === rive.StateMachineInputType.Boolean) type = 'boolean'
            return { name: inp.name, type, riveInput: inp }
          })
          setInputs(discovered)
        }
      },
    }
    if (artboard) {
      opts.artboard = artboard
    }
    const r = new rive.Rive(opts)
    currentSrcRef.current = src
    currentArtboardRef.current = artboard
  }, [src, stateMachine, artboard])

  const canvasCallback = useCallback(
    (el: HTMLCanvasElement | null) => {
      if (!el) return
      canvasRef.current = el
      initRive()
    },
    [initRive],
  )

  useEffect(() => {
    if (currentSrcRef.current !== src || currentArtboardRef.current !== artboard) {
      initRive()
    }
  }, [src, artboard, initRive])

  useEffect(() => {
    const timer = setTimeout(() => {
      riveRef.current?.resizeDrawingSurfaceToCanvas()
    }, 50)
    return () => clearTimeout(timer)
  }, [shape?.props.w, shape?.props.h])

  useEffect(() => {
    return () => { riveRef.current?.cleanup() }
  }, [])

  const updateProp = useCallback(
    (key: string, value: string) => {
      if (!shape) return
      editor.updateShape<RiveWidgetShape>({
        id: shape.id as any,
        type: SHAPE_TYPE,
        props: { [key]: value },
      })
    },
    [editor, shape],
  )

  const handleInputChange = useCallback(
    (inp: DiscoveredInput, value: number | boolean) => {
      try { inp.riveInput.value = value } catch {}
      forceUpdate((n) => n + 1)
    },
    [],
  )

  const handleTrigger = useCallback(
    (inp: DiscoveredInput) => {
      try { inp.riveInput.fire() } catch {}
    },
    [],
  )

  const stopProp = (e: React.PointerEvent | React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation()
  }

  const hasInputs = inputs.length > 0

  return (
    <div
      style={{ width: '100%', height: '100%', position: 'relative' }}
      onContextMenu={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setShowSettings((v) => !v)
      }}
    >
      <canvas
        key={src + artboard}
        ref={canvasCallback}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
      {showSettings && (
        <div
          onPointerDown={stopProp}
          onKeyDown={stopProp}
          style={{
            position: 'absolute',
            bottom: 8,
            left: 8,
            right: 8,
            maxHeight: '70%',
            overflow: 'auto',
            background: 'rgba(255,255,255,0.95)',
            borderRadius: 8,
            padding: '8px 10px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
            fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif",
            fontSize: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, color: '#333' }}>Settings</span>
            <button
              onClick={(e) => { e.stopPropagation(); setShowSettings(false) }}
              onPointerDown={stopProp}
              style={closeBtnStyle}
            >
              x
            </button>
          </div>
          <label style={rowStyle}>
            <span style={labelStyle}>File</span>
            <select
              value={src}
              onChange={(e) => updateProp('src', e.target.value)}
              style={selectStyle}
            >
              {rivFiles.map((f) => (
                <option key={f} value={f}>{f.replace('.riv', '')}</option>
              ))}
            </select>
          </label>
          {availableArtboards.length > 1 && (
            <label style={rowStyle}>
              <span style={labelStyle}>Artboard</span>
              <select
                value={artboard}
                onChange={(e) => updateProp('artboard', e.target.value)}
                style={selectStyle}
              >
                <option value="">(default)</option>
                {availableArtboards.map((ab) => (
                  <option key={ab} value={ab}>{ab}</option>
                ))}
              </select>
            </label>
          )}
          {availableSMs.length > 1 && (
            <label style={rowStyle}>
              <span style={labelStyle}>State Machine</span>
              <select
                value={stateMachine}
                onChange={(e) => updateProp('stateMachine', e.target.value)}
                style={selectStyle}
              >
                {availableSMs.map((sm) => (
                  <option key={sm} value={sm}>{sm}</option>
                ))}
              </select>
            </label>
          )}
          {hasInputs && (
            <>
              <div
                style={{
                  borderTop: '1px solid #eee',
                  marginTop: 2,
                  paddingTop: 6,
                  fontWeight: 700,
                  color: '#333',
                  fontSize: 11,
                }}
              >
                Inputs
              </div>
              {inputs.map((inp) => (
                <div key={inp.name} style={rowStyle}>
                  <span style={{ ...labelStyle, minWidth: 'unset', flex: '0 0 auto' }}>
                    {inp.name}
                  </span>
                  {inp.type === 'number' && (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Number(inp.riveInput.value) || 0}
                        onChange={(e) => handleInputChange(inp, Number(e.target.value))}
                        onPointerDown={stopProp}
                        style={{ flex: 1 }}
                      />
                      <span style={{ fontSize: 11, color: '#666', minWidth: 24, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        {Math.round(Number(inp.riveInput.value) || 0)}
                      </span>
                    </div>
                  )}
                  {inp.type === 'boolean' && (
                    <button
                      onClick={() => handleInputChange(inp, !inp.riveInput.value)}
                      onPointerDown={stopProp}
                      style={{
                        ...toggleBtnStyle,
                        background: inp.riveInput.value ? '#50c4ed' : '#ccc',
                      }}
                    >
                      <span
                        style={{
                          display: 'block',
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          background: '#fff',
                          transition: 'margin-left 0.15s',
                          marginLeft: inp.riveInput.value ? 16 : 2,
                        }}
                      />
                    </button>
                  )}
                  {inp.type === 'trigger' && (
                    <button
                      onClick={() => handleTrigger(inp)}
                      onPointerDown={stopProp}
                      style={triggerBtnStyle}
                    >
                      Fire
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
}

const labelStyle: React.CSSProperties = {
  fontWeight: 600,
  color: '#555',
  minWidth: 50,
  fontSize: 11,
}

const selectStyle: React.CSSProperties = {
  flex: 1,
  border: '1px solid #ddd',
  borderRadius: 4,
  padding: '3px 6px',
  fontSize: 12,
  background: '#fafafa',
  outline: 'none',
}

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: 14,
  fontWeight: 700,
  color: '#999',
  padding: '0 2px',
  lineHeight: 1,
}

const toggleBtnStyle: React.CSSProperties = {
  width: 34,
  height: 18,
  borderRadius: 9,
  border: 'none',
  cursor: 'pointer',
  padding: 0,
  display: 'flex',
  alignItems: 'center',
  transition: 'background 0.15s',
}

const triggerBtnStyle: React.CSSProperties = {
  padding: '3px 10px',
  fontSize: 11,
  fontWeight: 600,
  background: '#f0f0f0',
  border: '1px solid #ddd',
  borderRadius: 4,
  cursor: 'pointer',
  color: '#333',
}

