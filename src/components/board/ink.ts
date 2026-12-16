import type { MarkerColor } from '../../lib/schema'

/** Marker ink colours on the board. */
export const INK: Record<MarkerColor, string> = {
  black: '#1f2937',
  blue: '#1d4ed8',
  red: '#dc2626',
  green: '#15803d',
}

const NAMES: Record<string, MarkerColor> = {
  black: 'black',
  '#000': 'black',
  '#000000': 'black',
  [INK.black]: 'black',
  blue: 'blue',
  [INK.blue]: 'blue',
  red: 'red',
  [INK.red]: 'red',
  green: 'green',
  [INK.green]: 'green',
}

/** The marker a colour value belongs to, if it is one of ours. */
export function inkName(value: string | null | undefined): MarkerColor | null {
  return value ? (NAMES[value.trim().toLowerCase()] ?? null) : null
}
