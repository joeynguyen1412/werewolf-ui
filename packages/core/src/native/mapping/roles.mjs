export const roles = {
  blur: {
    swift: { modifier: 'blur', arguments: ['radius'] },
    kotlin: { modifier: 'blur', arguments: ['radius'] },
  },
  corner: {
    swift: { api: 'RoundedRectangle', arguments: ['cornerRadius', 'theme'], full: 'Capsule' },
    kotlin: { api: 'werewolfCornerShape', arguments: ['corner'], full: 'CircleShape' },
  },
  elevation: {
    swift: { modifier: 'shadow', arguments: ['layer'], spread: 'approximated' },
    kotlin: { modifier: 'drawBehind', arguments: ['layer'], spread: 'approximated' },
  },
  fill: {
    swift: { modifier: 'background', arguments: ['shape.fill(color)'] },
    kotlin: { modifier: 'background', arguments: ['color', 'shape'] },
  },
  focusRing: {
    swift: { modifier: 'werewolfFocusRing', arguments: ['offset', 'stroke'] },
    kotlin: { modifier: 'werewolfFocusRing', arguments: ['offset', 'stroke'] },
  },
  foreground: {
    swift: { modifier: 'foregroundStyle', arguments: ['color'], text: 'Font' },
    kotlin: { api: 'LocalWerewolfContentColor', arguments: ['color'], via: 'CompositionLocalProvider', text: 'TextStyle' },
  },
  gap: {
    swift: { api: 'HStack', arguments: ['spacing'] },
    kotlin: { api: 'Arrangement.spacedBy', arguments: ['space'] },
  },
  gloss: { native: 'deferred' },
  inset: {
    swift: { modifier: 'padding', arguments: ['edges', 'length'] },
    kotlin: { modifier: 'padding', arguments: ['edges', 'length'] },
  },
  margin: {
    swift: { modifier: 'padding', arguments: ['edges', 'length'] },
    kotlin: { modifier: 'padding', arguments: ['edges', 'length'] },
  },
  minSize: {
    swift: { modifier: 'frame', arguments: ['minHeight'] },
    kotlin: { modifier: 'heightIn', arguments: ['min'] },
  },
  motion: {
    swift: { modifier: 'animation', arguments: ['timingCurve', 'value'] },
    kotlin: { api: 'animateColorAsState', arguments: ['tween', 'CubicBezierEasing'] },
  },
  offset: {
    swift: { modifier: 'offset', arguments: ['x'], mirrored: 'layoutDirection' },
    kotlin: { modifier: 'offset', arguments: ['x'], mirrored: 'layoutDirection' },
  },
  opacity: {
    swift: { modifier: 'opacity', arguments: ['value'] },
    kotlin: { modifier: 'alpha', arguments: ['alpha'] },
  },
  overlay: {
    swift: { modifier: 'werewolfOverlay', arguments: ['clipped fill'] },
    kotlin: { modifier: 'drawWithContent', arguments: ['clipped fill'] },
  },
  scale: {
    swift: { modifier: 'scaleEffect', arguments: ['pressed ? scale : 1'] },
    kotlin: { modifier: 'graphicsLayer', arguments: ['scaleX', 'scaleY'] },
  },
  scrollbar: { native: 'skip' },
  size: {
    swift: { modifier: 'frame', arguments: ['height'] },
    kotlin: { modifier: 'height', arguments: ['height'] },
  },
  stacking: { native: 'skip' },
  stroke: {
    swift: { modifier: 'overlay', arguments: ['shape.strokeBorder(color, lineWidth:)'] },
    kotlin: { modifier: 'border', arguments: ['width', 'color', 'shape'] },
  },
  strokeWidth: {
    swift: { modifier: 'overlay', arguments: ['shape.strokeBorder(color, lineWidth:)'] },
    kotlin: { modifier: 'border', arguments: ['width', 'color', 'shape'] },
  },
  type: {
    swift: { modifier: 'font', arguments: ['family', 'size', 'weight'] },
    kotlin: { api: 'TextStyle', arguments: ['fontFamily', 'fontSize', 'fontWeight'], via: 'LocalWerewolfTextStyle' },
  },
};
