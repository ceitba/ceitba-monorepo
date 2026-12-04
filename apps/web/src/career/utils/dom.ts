// Each card in the map gets this DOM id so search can scroll to it
export function cardDomId(id: string): string {
  return `career-${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`
}
