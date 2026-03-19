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

const SHAPE_TYPE = 'rive-icon' as const

const ICON_ARTBOARDS = [
  '02_Heart_Idle', '03_Flash_Idle', '04_Blink_Idle', '05_Flower_Idle',
  '06_Diamon_Idle', '07_Candy_Idle', '08_Rabbit_Idle', '10_Lollipop_Idle',
  '12_Cat_Idle', '13_Cloud_Idle', '14_Strawberry_Idle', '15_Skull_Idle',
  '18_Cherry_Idle', '19_Comet_Idle', '20_IceCream_Idle', '21_Crown_Idle',
  '22_Plant_Idle', '24_Chili_Idle', '25_Cassette_Idle', '28_Juice_Idle',
  '30_Sugar_Idle', '31_Cigarette_Idle', '32_PopCorn_Idle', '33_Floppy_Idle',
  '34_Phone_Idle', '35_Sun_Idle', '36_Bow_Idle', '38_Gun_Idle',
  '39_Bandaid_Idle', '40_Egg_Idle', '41_Coffee_Idle', '42_Star 2_Idle',
  '701_Star_Idle', '709_Duck_Idle', '711_Chat_Idle', '716_Bear_Idle',
  '717_Moon_Idle', '723_Coin_Idle', '726_Fire_Idle', '727_Mail_Idle',
  '729_Rock_Idle', '737_Bomb_Idle',
]

declare module 'tldraw' {
  interface TLGlobalShapePropsMap {
    [SHAPE_TYPE]: {
      w: number
      h: number
      artboard: string
      active: boolean
    }
  }
}

type RiveIconShape = TLShape<typeof SHAPE_TYPE>

export class RiveIconShapeUtil extends ShapeUtil<RiveIconShape> {
  static override type = SHAPE_TYPE
  static override props: RecordProps<RiveIconShape> = {
    w: T.number,
    h: T.number,
    artboard: T.string,
    active: T.boolean,
  }

  getDefaultProps(): RiveIconShape['props'] {
    return {
      w: 120,
      h: 120,
      artboard: '02_Heart_Idle',
      active: false,
    }
  }

  override canEdit() {
    return true
  }
  override canResize() {
    return true
  }
  override isAspectRatioLocked() {
    return true
  }

  getGeometry(shape: RiveIconShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  override onResize(shape: RiveIconShape, info: TLResizeInfo<RiveIconShape>) {
    return resizeBox(shape, info)
  }

  component(shape: RiveIconShape) {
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
        <RiveIconComponent shapeId={shape.id} />
      </HTMLContainer>
    )
  }

  indicator() {
    return null
  }
}

function RiveIconComponent({ shapeId }: { shapeId: string }) {
  const editor = useEditor()
  const shape = useValue(
    'shape',
    () => editor.getShape(shapeId as any) as RiveIconShape | undefined,
    [editor, shapeId],
  )
  const isEditing = useValue(
    'isEditing',
    () => editor.getEditingShapeId() === shapeId,
    [editor, shapeId],
  )

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const riveRef = useRef<rive.Rive | null>(null)
  const boolInputRef = useRef<rive.StateMachineInput | null>(null)
  const currentArtboardRef = useRef('')

  const artboard = shape?.props.artboard ?? '02_Heart_Idle'
  const active = shape?.props.active ?? false
  const activeRef = useRef(active)
  activeRef.current = active

  const initRive = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    riveRef.current?.cleanup()
    riveRef.current = null
    boolInputRef.current = null

    const r = new rive.Rive({
      src: '/interactive_icon_set.riv',
      canvas,
      artboard,
      autoplay: true,
      stateMachines: 'State Machine 1',
      shouldDisableRiveListeners: false,
      layout: new rive.Layout({
        fit: rive.Fit.Contain,
        alignment: rive.Alignment.Center,
      }),
      onLoad: () => {
        r.resizeDrawingSurfaceToCanvas()
        const inputs = r.stateMachineInputs('State Machine 1')
        const found = inputs?.find((inp) => inp.name === 'Boolean 1')
        if (found) {
          boolInputRef.current = found
          try { found.value = activeRef.current } catch {}
        }
        riveRef.current = r
      },
    })
    currentArtboardRef.current = artboard
  }, [artboard])

  const canvasCallback = useCallback(
    (el: HTMLCanvasElement | null) => {
      if (!el) return
      canvasRef.current = el
      initRive()
    },
    [initRive],
  )

  useEffect(() => {
    if (currentArtboardRef.current !== artboard) {
      initRive()
    }
  }, [artboard, initRive])

  useEffect(() => {
    if (boolInputRef.current) {
      try { boolInputRef.current.value = active } catch {}
    }
  }, [active])

  useEffect(() => {
    const timer = setTimeout(() => {
      riveRef.current?.resizeDrawingSurfaceToCanvas()
    }, 50)
    return () => clearTimeout(timer)
  }, [shape?.props.w, shape?.props.h])

  useEffect(() => {
    return () => { riveRef.current?.cleanup() }
  }, [])

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (isEditing) return
      e.stopPropagation()
      if (!shape) return
      editor.updateShape<RiveIconShape>({
        id: shape.id as any,
        type: SHAPE_TYPE,
        props: { active: !active },
      })
    },
    [editor, shape, active, isEditing],
  )

  const selectArtboard = useCallback(
    (ab: string) => {
      if (!shape) return
      editor.updateShape<RiveIconShape>({
        id: shape.id as any,
        type: SHAPE_TYPE,
        props: { artboard: ab },
      })
    },
    [editor, shape],
  )

  const stopProp = (e: React.PointerEvent | React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation()
  }

  const displayName = (ab: string) => ab.replace(/_Idle;?$/, '').replace(/^\d+_/, '')

  return (
    <div
      style={{ width: '100%', height: '100%', position: 'relative', cursor: 'pointer' }}
      onClick={handleClick}
    >
      <canvas
        key={artboard}
        ref={canvasCallback}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
      {isEditing && (
        <div
          onPointerDown={stopProp}
          onClick={stopProp}
          onKeyDown={stopProp}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(255,255,255,0.96)',
            borderRadius: 12,
            overflow: 'auto',
            padding: 6,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 4,
            alignContent: 'start',
            fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif",
          }}
        >
          {ICON_ARTBOARDS.map((ab) => (
            <button
              key={ab}
              onClick={() => selectArtboard(ab)}
              style={{
                padding: '5px 4px',
                fontSize: 10,
                fontWeight: artboard === ab ? 700 : 400,
                border: artboard === ab ? '2px solid #50c4ed' : '1px solid #ddd',
                borderRadius: 6,
                background: artboard === ab ? '#e8f7fc' : '#fafafa',
                cursor: 'pointer',
                color: '#333',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {displayName(ab)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
