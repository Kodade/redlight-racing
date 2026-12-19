export const catalog = {
  Cams: 'More pull above 4,800 RPM, less below.',
  Heads: 'More midrange, less pull above 5,600 RPM.',
  Induction: 'Boost from third gear, lag in first and second.',
  Nitrous: 'Automatic shot in second gear. Extra bottle weight.',
  Suspension: 'More launch grip, more rolling drag.',
  Weight: 'Lighter body, less rear tire grip.',
}
export type Part = keyof typeof catalog
export const parts = Object.keys(catalog) as Part[]
export function validParts(value: unknown): value is Part[] {
  return Array.isArray(value) && new Set(value).size === value.length &&
    value.every(p => parts.includes(p))
}
