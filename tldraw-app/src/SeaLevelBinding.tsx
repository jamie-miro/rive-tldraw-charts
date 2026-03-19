import { BindingUtil, TLBinding, TLShape } from 'tldraw'
import type { SeaLevelTableShape } from './SeaLevelTableShape'

const BINDING_TYPE = 'sea-level-feed' as const

declare module 'tldraw' {
  interface TLGlobalBindingPropsMap {
    [BINDING_TYPE]: Record<string, never>
  }
}

type SeaLevelBinding = TLBinding<typeof BINDING_TYPE>

export class SeaLevelBindingUtil extends BindingUtil<SeaLevelBinding> {
  static override type = BINDING_TYPE

  override getDefaultProps() {
    return {}
  }

  override onAfterChangeFromShape({
    binding,
    shapeAfter,
  }: {
    binding: SeaLevelBinding
    shapeBefore: TLShape
    shapeAfter: TLShape
  }) {
    if (shapeAfter.type !== 'sea-level-table') return
    const table = shapeAfter as SeaLevelTableShape
    const chart = this.editor.getShape(binding.toId)
    if (!chart || chart.type !== 'sea-level-chart') return

    const chartValue = (chart.props as any).value as number
    const chartLabel = (chart.props as any).label as string

    if (chartValue === table.props.value && chartLabel === table.props.label) return

    this.editor.updateShape({
      id: binding.toId,
      type: 'sea-level-chart',
      props: { value: table.props.value, label: table.props.label },
    })
  }

  override onAfterChangeToShape({
    binding,
    shapeAfter,
  }: {
    binding: SeaLevelBinding
    shapeBefore: TLShape
    shapeAfter: TLShape
  }) {
    if (shapeAfter.type !== 'sea-level-chart') return
    const chart = shapeAfter
    const table = this.editor.getShape(binding.fromId)
    if (!table || table.type !== 'sea-level-table') return

    const chartValue = (chart.props as any).value as number
    const chartLabel = (chart.props as any).label as string
    const tableValue = (table.props as any).value as number
    const tableLabel = (table.props as any).label as string

    if (tableValue === chartValue && tableLabel === chartLabel) return

    this.editor.updateShape({
      id: binding.fromId,
      type: 'sea-level-table',
      props: { value: chartValue, label: chartLabel },
    })
  }
}
