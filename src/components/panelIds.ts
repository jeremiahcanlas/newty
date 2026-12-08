/** The side panels, in nav order. */
export const PANEL_IDS = ['tasks', 'stats', 'settings'] as const

export type PanelId = (typeof PANEL_IDS)[number]
