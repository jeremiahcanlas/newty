// jsdom has no AnimationEvent. React DOM checks for it when it loads and, without it,
// listens for a vendor-prefixed name instead, so onAnimationEnd never fires in tests.
// Its own module, imported first by setup.ts: imports run before the importing file's code.
if (!('AnimationEvent' in window)) {
  Object.defineProperty(window, 'AnimationEvent', { configurable: true, value: class AnimationEvent extends Event {} })
}
