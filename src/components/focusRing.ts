// The keyboard focus outline. Each class is written out in full because Tailwind only
// generates classes it can find as plain text.

/** Without an offset, for controls that need their own. */
export const FOCUS_OUTLINE = 'focus-visible:outline-2 focus-visible:outline-ring'

export const FOCUS_RING = `${FOCUS_OUTLINE} focus-visible:outline-offset-2`
