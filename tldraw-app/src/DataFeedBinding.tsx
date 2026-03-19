import { BindingUtil, TLBinding, TLShape } from 'tldraw'
import type { DataTableShape } from './DataTableShape'

const BINDING_TYPE = 'data-feed' as const

declare module 'tldraw' {
  interface TLGlobalBindingPropsMap {
    [BINDING_TYPE]: Record<string, never>
  }
}

type DataFeedBinding = TLBinding<typeof BINDING_TYPE>

export class DataFeedBindingUtil extends BindingUtil<DataFeedBinding> {
  static override type = BINDING_TYPE

  override getDefaultProps() {
    return {}
  }

  override onAfterChangeFromShape({
    binding,
    shapeAfter,
  }: {
    binding: DataFeedBinding
    shapeBefore: TLShape
    shapeAfter: TLShape
  }) {
    if (shapeAfter.type !== 'data-table') return
    const table = shapeAfter as DataTableShape
    const chart = this.editor.getShape(binding.toId)
    if (!chart || chart.type !== 'rive-chart') return

    const chartValues = (chart.props as any).values as number[]
    const chartLabels = (chart.props as any).labels as string[]
    const tableValues = table.props.values
    const tableLabels = table.props.labels

    if (arraysEqual(chartValues, tableValues) && arraysEqual(chartLabels, tableLabels)) return

    this.editor.updateShape({
      id: binding.toId,
      type: 'rive-chart',
      props: {
        values: [...tableValues],
        labels: [...tableLabels],
      },
    })
  }

  override onAfterChangeToShape({
    binding,
    shapeAfter,
  }: {
    binding: DataFeedBinding
    shapeBefore: TLShape
    shapeAfter: TLShape
  }) {
    if (shapeAfter.type !== 'rive-chart') return
    const chart = shapeAfter
    const table = this.editor.getShape(binding.fromId)
    if (!table || table.type !== 'data-table') return

    const chartValues = (chart.props as any).values as number[]
    const chartLabels = (chart.props as any).labels as string[]
    const tableValues = (table.props as any).values as number[]
    const tableLabels = (table.props as any).labels as string[]

    if (arraysEqual(tableValues, chartValues) && arraysEqual(tableLabels, chartLabels)) return

    this.editor.updateShape({
      id: binding.fromId,
      type: 'data-table',
      props: {
        values: [...chartValues],
        labels: [...chartLabels],
      },
    })
  }
}

function arraysEqual(a: readonly (string | number)[], b: readonly (string | number)[]) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}
