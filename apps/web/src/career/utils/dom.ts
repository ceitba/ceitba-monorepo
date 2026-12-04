// The DOM id of a subject's card in the map, so search can scroll to it
export function cardDomId(id: string): string {
  return `career-${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`
}
