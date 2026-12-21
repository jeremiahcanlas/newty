import 'react'

// Lets components pass a runtime value as a CSS custom property, e.g.
// style={{ '--bar-percent': 40 }}, without a cast. The stylesheet adds the units.
declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number
  }
}
