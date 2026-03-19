import { BindingUtil, TLBinding, TLShape } from 'tldraw'
import type { JsonDataShape } from './JsonDataShape'

const BINDING_TYPE = 'json-data-feed' as const

declare module 'tldraw' {
  interface TLGlobalBindingPropsMap {
    [BINDING_TYPE]: Record<string, never>
  }
}

type JsonDataBinding = TLBinding<typeof BINDING_TYPE>

export class JsonDataBindingUtil extends BindingUtil<JsonDataBinding> {
  static override type = BINDING_TYPE

  override getDefaultProps() {
    return {}
  }

  override onAfterChangeFromShape({
    binding,
    shapeAfter,
  }: {
    binding: JsonDataBinding
    shapeBefore: TLShape
    shapeAfter: TLShape
  }) {
    if (shapeAfter.type !== 'json-data') return
    const jsonShape = shapeAfter as JsonDataShape
    const chart = this.editor.getShape(binding.toId)
    if (!chart || chart.type !== 'rive-chart') return

    const newValues = jsonShape.props.values
    const newLabels = jsonShape.props.labels
    if (newValues.length === 0) return

    const chartValues = (chart.props as any).values as number[]
    const chartLabels = (chart.props as any).labels as string[]

    if (arraysEqual(chartValues, newValues) && arraysEqual(chartLabels, newLabels)) return

    this.editor.updateShape({
      id: binding.toId,
      type: 'rive-chart',
      props: { values: [...newValues], labels: [...newLabels] },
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
