/** The side panels, in nav order. */
export const PANEL_IDS = ['tasks', 'stats', 'settings'] as const

export type PanelId = (typeof PANEL_IDS)[number]

/** DOM ids that link each nav button to its panel (aria-controls, and focus on close). */
export const panelElementId = (id: PanelId): string => `panel-${id}`
export const navButtonId = (id: PanelId): string => `nav-${id}`
