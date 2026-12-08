// Recipe for the app icons in public/, made from public/favicon.svg.
// Regenerate them after changing the SVG with:
//   npx @vite-pwa/assets-generator@latest
// The generator is run on demand with npx; it isn't a project dependency.
// This is the minimal-2023 preset, except that the maskable and Apple icons get
// a full indigo square instead of the default white frame: Android and iOS crop
// those to their own shapes, so they need edge-to-edge color.
const INDIGO = '#161b33'

export default {
  headLinkOptions: { preset: '2023' },
  preset: {
    transparent: { sizes: [64, 192, 512], favicons: [[48, 'favicon.ico']] },
    maskable: { sizes: [512], padding: 0, resizeOptions: { background: INDIGO } },
    apple: { sizes: [180], padding: 0, resizeOptions: { background: INDIGO } },
  },
  images: ['public/favicon.svg'],
}
