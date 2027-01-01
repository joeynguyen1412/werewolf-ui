import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const LOGO_SOURCE_URL = new URL('../../../registry/werewolf/lib/logo-data.ts', import.meta.url);
const FLAG_SOURCE_URL = new URL('../../../registry/werewolf/lib/flag-data.ts', import.meta.url);
const SWIFT_OUT_URL = new URL('../src/native/runtime/ios/WerewolfLogoData.swift', import.meta.url);
const KOTLIN_OUT_URL = new URL('../src/native/runtime/android/WerewolfLogoData.kt', import.meta.url);

const NAMED_COLORS = {
  black: 0xFF000000,
  white: 0xFFFFFFFF,
  red: 0xFFFF0000,
  gold: 0xFFFFD700,
  green: 0xFF008000,
  blue: 0xFF0000FF,
  yellow: 0xFFFFFF00,
  orange: 0xFFFFA500,
  transparent: 0x00000000,
};

const KAPPA = 0.5522847498307936;

export function parseColorArgb(raw, opacity = 1) {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  if (s === 'none' || s === 'transparent') return null;
  let rgb = null;
  let alpha = 255;
  if (Object.hasOwn(NAMED_COLORS, s)) {
    const val = NAMED_COLORS[s];
    alpha = (val >>> 24) & 0xFF;
    rgb = val & 0xFFFFFF;
  } else if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      rgb = (r << 16) | (g << 8) | b;
    } else if (hex.length === 6) {
      rgb = parseInt(hex, 16) & 0xFFFFFF;
    } else if (hex.length === 8) {
      rgb = parseInt(hex.slice(0, 6), 16) & 0xFFFFFF;
      alpha = parseInt(hex.slice(6, 8), 16) & 0xFF;
    }
  }
  if (rgb === null || Number.isNaN(rgb)) {
    throw new Error(`Unsupported SVG color: ${raw}`);
  }
  const finalAlpha = Math.max(0, Math.min(255, Math.round(alpha * opacity)));
  return (((finalAlpha << 24) | rgb) >>> 0);
}

// 2D affine matrix [a, b, c, d, e, f]: x' = a*x + c*y + e, y' = b*x + d*y + f
const IDENTITY = [1, 0, 0, 1, 0, 0];

function mulMatrix(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMatrix(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function matrixScale(m) {
  return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
}

function parseTransform(str) {
  if (!str) return IDENTITY;
  let result = IDENTITY;
  for (const match of str.matchAll(/([a-zA-Z]+)\s*\(([^)]*)\)/g)) {
    const fn = match[1];
    const nums = (match[2].match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []).map(Number);
    let next = IDENTITY;
    if (fn === 'translate') {
      next = [1, 0, 0, 1, nums[0] ?? 0, nums[1] ?? 0];
    } else if (fn === 'scale') {
      const sx = nums[0] ?? 1;
      const sy = nums.length > 1 ? nums[1] : sx;
      next = [sx, 0, 0, sy, 0, 0];
    } else if (fn === 'rotate') {
      const rad = ((nums[0] ?? 0) * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      if (nums.length >= 3) {
        const cx = nums[1];
        const cy = nums[2];
        next = mulMatrix(mulMatrix([1, 0, 0, 1, cx, cy], [cos, sin, -sin, cos, 0, 0]), [1, 0, 0, 1, -cx, -cy]);
      } else {
        next = [cos, sin, -sin, cos, 0, 0];
      }
    } else if (fn === 'matrix' && nums.length === 6) {
      next = nums;
    } else {
      throw new Error(`Unsupported SVG transform function: ${fn}`);
    }
    result = mulMatrix(result, next);
  }
  return result;
}

function parseLength(raw, fallback = 0) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const s = String(raw).trim();
  if (s.endsWith('pt')) return parseFloat(s) * 1.3333333333;
  if (s.endsWith('px')) return parseFloat(s);
  return parseFloat(s);
}

function arcToCubics(x1, y1, rxIn, ryIn, phiDeg, largeArcFlag, sweepFlag, x2, y2) {
  if (x1 === x2 && y1 === y2) return [];
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]];

  const phi = (phiDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  let rx2 = rx * rx;
  let ry2 = ry * ry;
  const x1p2 = x1p * x1p;
  const y1p2 = y1p * y1p;

  const lambda = x1p2 / rx2 + y1p2 / ry2;
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
    rx2 = rx * rx;
    ry2 = ry * ry;
  }

  const sign = largeArcFlag === sweepFlag ? -1 : 1;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
  const den = rx2 * y1p2 + ry2 * x1p2;
  const sq = den === 0 ? 0 : sign * Math.sqrt(num / den);
  const cxp = (sq * rx * y1p) / ry;
  const cyp = (sq * -ry * x1p) / rx;

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const vecAngle = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const len = Math.sqrt((ux * ux + uy * uy) * (vx * vx + vy * vy));
    const cos = Math.max(-1, Math.min(1, len === 0 ? 1 : dot / len));
    const ang = Math.acos(cos);
    return ux * vy - uy * vx < 0 ? -ang : ang;
  };

  const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = vecAngle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweepFlag && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweepFlag && dTheta < 0) dTheta += 2 * Math.PI;

  const segments = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI / 2)));
  const delta = dTheta / segments;
  const alpha = (4 / 3) * Math.tan(delta / 4);

  const cubics = [];
  for (let i = 0; i < segments; i++) {
    const t1 = theta1 + i * delta;
    const t2 = t1 + delta;
    const cos1 = Math.cos(t1);
    const sin1 = Math.sin(t1);
    const cos2 = Math.cos(t2);
    const sin2 = Math.sin(t2);

    const p1x = cos1;
    const p1y = sin1;
    const q1x = p1x - alpha * sin1;
    const q1y = p1y + alpha * cos1;
    const p2x = cos2;
    const p2y = sin2;
    const q2x = p2x + alpha * sin2;
    const q2y = p2y - alpha * cos2;

    const map = (px, py) => [
      cosPhi * rx * px - sinPhi * ry * py + cx,
      sinPhi * rx * px + cosPhi * ry * py + cy,
    ];
    const [c1x, c1y] = map(q1x, q1y);
    const [c2x, c2y] = map(q2x, q2y);
    const [ex, ey] = i === segments - 1 ? [x2, y2] : map(p2x, p2y);
    cubics.push([c1x, c1y, c2x, c2y, ex, ey]);
  }
  return cubics;
}

export function parsePathToOps(d) {
  const ops = [];
  let i = 0;
  const len = d.length;

  const skipWs = () => {
    while (i < len && (d[i] === ' ' || d[i] === '\t' || d[i] === '\n' || d[i] === '\r' || d[i] === ',')) i++;
  };

  const readNumber = () => {
    skipWs();
    const start = i;
    if (i < len && (d[i] === '+' || d[i] === '-')) i++;
    let hasDigits = false;
    while (i < len && d[i] >= '0' && d[i] <= '9') { hasDigits = true; i++; }
    if (i < len && d[i] === '.') {
      i++;
      while (i < len && d[i] >= '0' && d[i] <= '9') { hasDigits = true; i++; }
    }
    if (!hasDigits) throw new Error(`Expected number at index ${start} in path: ${d.slice(start, start + 24)}`);
    if (i < len && (d[i] === 'e' || d[i] === 'E')) {
      const expStart = i;
      i++;
      if (i < len && (d[i] === '+' || d[i] === '-')) i++;
      let expDigits = false;
      while (i < len && d[i] >= '0' && d[i] <= '9') { expDigits = true; i++; }
      if (!expDigits) i = expStart;
    }
    return parseFloat(d.slice(start, i));
  };

  const readFlag = () => {
    skipWs();
    const ch = d[i];
    if (ch !== '0' && ch !== '1') throw new Error(`Expected arc flag at ${i} in path: ${d.slice(i, i + 20)}`);
    i++;
    return ch === '1' ? 1 : 0;
  };

  const hasNumberAhead = () => {
    skipWs();
    if (i >= len) return false;
    const ch = d[i];
    return (ch >= '0' && ch <= '9') || ch === '+' || ch === '-' || ch === '.';
  };

  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let prevCmd = '';
  let lastCpx = 0;
  let lastCpy = 0;
  let lastQpx = 0;
  let lastQpy = 0;
  let cmd = '';

  while (i < len) {
    skipWs();
    if (i >= len) break;
    const ch = d[i];
    if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z')) {
      cmd = ch;
      i++;
    } else if (!cmd) {
      throw new Error(`Unexpected char '${ch}' at ${i} in path`);
    }

    if (cmd === 'Z' || cmd === 'z') {
      ops.push({ op: 'Z', args: [] });
      cx = sx;
      cy = sy;
      prevCmd = cmd;
      cmd = '';
      continue;
    }

    let first = true;
    while (first || hasNumberAhead()) {
      first = false;
      const rel = cmd === cmd.toLowerCase();
      const upper = cmd.toUpperCase();
      if (upper === 'M') {
        const x = readNumber() + (rel ? cx : 0);
        const y = readNumber() + (rel ? cy : 0);
        ops.push({ op: 'M', args: [x, y] });
        cx = sx = x;
        cy = sy = y;
        prevCmd = cmd;
        cmd = rel ? 'l' : 'L';
      } else if (upper === 'L') {
        const x = readNumber() + (rel ? cx : 0);
        const y = readNumber() + (rel ? cy : 0);
        ops.push({ op: 'L', args: [x, y] });
        cx = x;
        cy = y;
        prevCmd = cmd;
      } else if (upper === 'H') {
        const x = readNumber() + (rel ? cx : 0);
        ops.push({ op: 'L', args: [x, cy] });
        cx = x;
        prevCmd = cmd;
      } else if (upper === 'V') {
        const y = readNumber() + (rel ? cy : 0);
        ops.push({ op: 'L', args: [cx, y] });
        cy = y;
        prevCmd = cmd;
      } else if (upper === 'C') {
        const x1 = readNumber() + (rel ? cx : 0);
        const y1 = readNumber() + (rel ? cy : 0);
        const x2 = readNumber() + (rel ? cx : 0);
        const y2 = readNumber() + (rel ? cy : 0);
        const x = readNumber() + (rel ? cx : 0);
        const y = readNumber() + (rel ? cy : 0);
        ops.push({ op: 'C', args: [x1, y1, x2, y2, x, y] });
        lastCpx = x2;
        lastCpy = y2;
        cx = x;
        cy = y;
        prevCmd = cmd;
      } else if (upper === 'S') {
        const x1 = /[CcSs]/.test(prevCmd) ? 2 * cx - lastCpx : cx;
        const y1 = /[CcSs]/.test(prevCmd) ? 2 * cy - lastCpy : cy;
        const x2 = readNumber() + (rel ? cx : 0);
        const y2 = readNumber() + (rel ? cy : 0);
        const x = readNumber() + (rel ? cx : 0);
        const y = readNumber() + (rel ? cy : 0);
        ops.push({ op: 'C', args: [x1, y1, x2, y2, x, y] });
        lastCpx = x2;
        lastCpy = y2;
        cx = x;
        cy = y;
        prevCmd = cmd;
      } else if (upper === 'Q') {
        const qx = readNumber() + (rel ? cx : 0);
        const qy = readNumber() + (rel ? cy : 0);
        const x = readNumber() + (rel ? cx : 0);
        const y = readNumber() + (rel ? cy : 0);
        const x1 = cx + (2 / 3) * (qx - cx);
        const y1 = cy + (2 / 3) * (qy - cy);
        const x2 = x + (2 / 3) * (qx - x);
        const y2 = y + (2 / 3) * (qy - y);
        ops.push({ op: 'C', args: [x1, y1, x2, y2, x, y] });
        lastQpx = qx;
        lastQpy = qy;
        cx = x;
        cy = y;
        prevCmd = cmd;
      } else if (upper === 'T') {
        const qx = /[QqTt]/.test(prevCmd) ? 2 * cx - lastQpx : cx;
        const qy = /[QqTt]/.test(prevCmd) ? 2 * cy - lastQpy : cy;
        const x = readNumber() + (rel ? cx : 0);
        const y = readNumber() + (rel ? cy : 0);
        const x1 = cx + (2 / 3) * (qx - cx);
        const y1 = cy + (2 / 3) * (qy - cy);
        const x2 = x + (2 / 3) * (qx - x);
        const y2 = y + (2 / 3) * (qy - y);
        ops.push({ op: 'C', args: [x1, y1, x2, y2, x, y] });
        lastQpx = qx;
        lastQpy = qy;
        cx = x;
        cy = y;
        prevCmd = cmd;
      } else if (upper === 'A') {
        const rx = readNumber();
        const ry = readNumber();
        const rot = readNumber();
        const large = readFlag();
        const sweep = readFlag();
        const x = readNumber() + (rel ? cx : 0);
        const y = readNumber() + (rel ? cy : 0);
        for (const cubic of arcToCubics(cx, cy, rx, ry, rot, large, sweep, x, y)) {
          ops.push({ op: 'C', args: cubic });
        }
        cx = x;
        cy = y;
        prevCmd = cmd;
      } else {
        throw new Error(`Unsupported path command: ${cmd}`);
      }
    }
  }
  return ops;
}

function transformOps(ops, matrix) {
  return ops.map(({ op, args }) => {
    if (op === 'Z') return { op: 'Z', args: [] };
    if (op === 'M' || op === 'L') {
      const [x, y] = applyMatrix(matrix, args[0], args[1]);
      return { op, args: [x, y] };
    }
    const [x1, y1] = applyMatrix(matrix, args[0], args[1]);
    const [x2, y2] = applyMatrix(matrix, args[2], args[3]);
    const [x, y] = applyMatrix(matrix, args[4], args[5]);
    return { op: 'C', args: [x1, y1, x2, y2, x, y] };
  });
}

function opsBounds(ops) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const { args } of ops) {
    for (let i = 0; i < args.length; i += 2) {
      const x = args[i];
      const y = args[i + 1];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  return { minX, minY, width: maxX - minX, height: maxY - minY };
}

function fmtNum(n, precision = 2) {
  const rounded = Number(n.toFixed(precision));
  if (Object.is(rounded, -0) || rounded === 0) return '0';
  return String(rounded);
}

function serializeOps(ops, precision = 2) {
  const parts = [];
  for (const { op, args } of ops) {
    if (op === 'Z') {
      parts.push('Z');
    } else {
      parts.push(op + args.map((v) => fmtNum(v, precision)).join(' '));
    }
  }
  return parts.join(' ');
}

function rectToOps(x, y, w, h, rxIn = 0, ryIn = 0) {
  if (w <= 0 || h <= 0) return [];
  let rx = Math.min(rxIn || ryIn || 0, w / 2);
  let ry = Math.min(ryIn || rxIn || 0, h / 2);
  if (rx <= 0 && ry <= 0) {
    return [
      { op: 'M', args: [x, y] },
      { op: 'L', args: [x + w, y] },
      { op: 'L', args: [x + w, y + h] },
      { op: 'L', args: [x, y + h] },
      { op: 'Z', args: [] },
    ];
  }
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  return [
    { op: 'M', args: [x + rx, y] },
    { op: 'L', args: [x + w - rx, y] },
    { op: 'C', args: [x + w - rx + kx, y, x + w, y + ry - ky, x + w, y + ry] },
    { op: 'L', args: [x + w, y + h - ry] },
    { op: 'C', args: [x + w, y + h - ry + ky, x + w - rx + kx, y + h, x + w - rx, y + h] },
    { op: 'L', args: [x + rx, y + h] },
    { op: 'C', args: [x + rx - kx, y + h, x, y + h - ry + ky, x, y + h - ry] },
    { op: 'L', args: [x, y + ry] },
    { op: 'C', args: [x, y + ry - ky, x + rx - kx, y, x + rx, y] },
    { op: 'Z', args: [] },
  ];
}

function ellipseToOps(cx, cy, rx, ry) {
  if (rx <= 0 || ry <= 0) return [];
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  return [
    { op: 'M', args: [cx + rx, cy] },
    { op: 'C', args: [cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry] },
    { op: 'C', args: [cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy] },
    { op: 'C', args: [cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry] },
    { op: 'C', args: [cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy] },
    { op: 'Z', args: [] },
  ];
}

function polygonToOps(pointsStr) {
  const nums = (pointsStr.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []).map(Number);
  if (nums.length < 4) return [];
  const ops = [{ op: 'M', args: [nums[0], nums[1]] }];
  for (let i = 2; i + 1 < nums.length; i += 2) {
    ops.push({ op: 'L', args: [nums[i], nums[i + 1]] });
  }
  ops.push({ op: 'Z', args: [] });
  return ops;
}

// Lightweight deterministic XML parser for SVG fragments (no external dependency).
function parseXmlFragment(svg) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const tokenRe = /<(\/?)([a-zA-Z0-9:_-]+)([^>]*?)(\/?)>/g;
  for (const match of svg.matchAll(tokenRe)) {
    const [, isClose, tag, attrStr, selfClose] = match;
    if (isClose) {
      if (stack.length <= 1 || stack[stack.length - 1].tag !== tag) {
        throw new Error(`Mismatched closing tag </${tag}> in SVG`);
      }
      stack.pop();
      continue;
    }
    const attrs = {};
    for (const am of attrStr.matchAll(/([a-zA-Z0-9:_-]+)\s*=\s*"([^"]*)"/g)) {
      attrs[am[1]] = am[2];
    }
    if (attrs.style) {
      for (const decl of attrs.style.split(';')) {
        const idx = decl.indexOf(':');
        if (idx > 0) {
          const k = decl.slice(0, idx).trim();
          const v = decl.slice(idx + 1).trim();
          if (!(k in attrs)) attrs[k] = v;
        }
      }
    }
    const node = { tag, attrs, children: [] };
    stack[stack.length - 1].children.push(node);
    if (!selfClose) stack.push(node);
  }
  return root;
}

function indexById(node, byId) {
  if (node.attrs.id) byId.set(node.attrs.id, node);
  for (const child of node.children) indexById(child, byId);
}

function resolveGradientDef(node, byId, seen = new Set()) {
  if (seen.has(node)) return { attrs: {}, stops: [] };
  seen.add(node);
  const href = node.attrs['xlink:href'] ?? node.attrs.href;
  let base = { attrs: {}, stops: [] };
  if (href && href.startsWith('#')) {
    const target = byId.get(href.slice(1));
    if (target) base = resolveGradientDef(target, byId, seen);
  }
  const stops = node.children
    .filter((c) => c.tag === 'stop')
    .map((c) => {
      const rawOffset = c.attrs.offset ?? '0';
      const offset = rawOffset.endsWith('%') ? parseFloat(rawOffset) / 100 : parseFloat(rawOffset);
      const stopOpacity = c.attrs['stop-opacity'] !== undefined ? parseFloat(c.attrs['stop-opacity']) : 1;
      const argb = parseColorArgb(c.attrs['stop-color'] ?? '#000000', stopOpacity) ?? 0x00000000;
      return { offset: Math.max(0, Math.min(1, offset)), argb };
    });
  return {
    tag: node.tag,
    attrs: { ...base.attrs, ...node.attrs },
    stops: stops.length > 0 ? stops : base.stops,
  };
}

function parseLineCap(raw) {
  if (raw === 'round') return 1;
  if (raw === 'square') return 2;
  return 0;
}

function parseLineJoin(raw) {
  if (raw === 'round') return 1;
  if (raw === 'bevel') return 2;
  return 0;
}

export function flattenSvg(svg, viewBoxStr, precision = 2) {
  const vb = viewBoxStr.trim().split(/[\s,]+/).map(Number);
  const [vx, vy, vw, vh] = vb;
  const rootMatrix = vx === 0 && vy === 0 ? IDENTITY : [1, 0, 0, 1, -vx, -vy];

  const tree = parseXmlFragment(svg);
  const byId = new Map();
  indexById(tree, byId);

  const shapes = [];
  const defaultState = {
    fill: '#000000',
    fillOpacity: 1,
    fillRule: 'nonzero',
    stroke: 'none',
    strokeOpacity: 1,
    strokeWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    opacity: 1,
    matrix: rootMatrix,
  };

  function resolveFill(fillRaw, state, localOps) {
    if (!fillRaw || fillRaw === 'none') return null;
    const urlMatch = /^url\(#([^)]+)\)$/.exec(fillRaw.trim());
    if (!urlMatch) {
      const argb = parseColorArgb(fillRaw, state.opacity * state.fillOpacity);
      return argb === null ? null : { kind: 'solid', argb };
    }
    const gradNode = byId.get(urlMatch[1]);
    if (!gradNode) throw new Error(`Missing gradient #${urlMatch[1]}`);
    const grad = resolveGradientDef(gradNode, byId);
    const units = grad.attrs.gradientUnits ?? 'objectBoundingBox';
    const gradTransform = parseTransform(grad.attrs.gradientTransform);

    let boxMatrix = IDENTITY;
    if (units === 'objectBoundingBox') {
      const b = opsBounds(localOps);
      boxMatrix = [b.width, 0, 0, b.height, b.minX, b.minY];
    }
    const totalMatrix = mulMatrix(mulMatrix(state.matrix, boxMatrix), gradTransform);
    const stops = grad.stops.map((s) => {
      if (state.opacity >= 1 && state.fillOpacity >= 1) return s;
      const a = Math.round(((s.argb >>> 24) & 0xFF) * state.opacity * state.fillOpacity);
      return { offset: s.offset, argb: (((a << 24) | (s.argb & 0xFFFFFF)) >>> 0) };
    });

    if (grad.tag === 'linearGradient') {
      const x1 = parseFloat(grad.attrs.x1 ?? '0');
      const y1 = parseFloat(grad.attrs.y1 ?? '0');
      const x2 = parseFloat(grad.attrs.x2 ?? (units === 'objectBoundingBox' ? '1' : String(vw)));
      const y2 = parseFloat(grad.attrs.y2 ?? '0');
      const [sx, sy] = applyMatrix(totalMatrix, x1, y1);
      const [ex, ey] = applyMatrix(totalMatrix, x2, y2);
      return { kind: 'linear', x1: sx, y1: sy, x2: ex, y2: ey, stops };
    }
    if (grad.tag === 'radialGradient') {
      const cx = parseFloat(grad.attrs.cx ?? '0.5');
      const cy = parseFloat(grad.attrs.cy ?? '0.5');
      const r = parseFloat(grad.attrs.r ?? '0.5');
      return { kind: 'radial', cx, cy, r, matrix: totalMatrix, stops };
    }
    throw new Error(`Unsupported gradient tag: ${grad.tag}`);
  }

  function mergeState(parent, attrs) {
    const ownOpacity = attrs.opacity !== undefined ? parseFloat(attrs.opacity) : 1;
    const next = {
      fill: attrs.fill !== undefined ? attrs.fill : parent.fill,
      fillOpacity: attrs['fill-opacity'] !== undefined ? parseFloat(attrs['fill-opacity']) : parent.fillOpacity,
      fillRule: attrs['fill-rule'] !== undefined ? attrs['fill-rule'] : parent.fillRule,
      stroke: attrs.stroke !== undefined ? attrs.stroke : parent.stroke,
      strokeOpacity: attrs['stroke-opacity'] !== undefined ? parseFloat(attrs['stroke-opacity']) : parent.strokeOpacity,
      strokeWidth: attrs['stroke-width'] !== undefined ? parseLength(attrs['stroke-width'], parent.strokeWidth) : parent.strokeWidth,
      lineCap: attrs['stroke-linecap'] !== undefined ? attrs['stroke-linecap'] : parent.lineCap,
      lineJoin: attrs['stroke-linejoin'] !== undefined ? attrs['stroke-linejoin'] : parent.lineJoin,
      opacity: parent.opacity * ownOpacity,
      matrix: attrs.transform ? mulMatrix(parent.matrix, parseTransform(attrs.transform)) : parent.matrix,
    };
    return next;
  }

  function emitShape(localOps, state) {
    if (localOps.length === 0) return;
    const fill = resolveFill(state.fill, state, localOps);
    const strokeArgb = state.stroke && state.stroke !== 'none'
      ? parseColorArgb(state.stroke, state.opacity * state.strokeOpacity)
      : null;
    const strokeWidth = strokeArgb !== null ? state.strokeWidth * matrixScale(state.matrix) : 0;
    if (!fill && (strokeArgb === null || strokeWidth <= 0)) return;
    const worldOps = transformOps(localOps, state.matrix);
    const d = serializeOps(worldOps, precision);
    if (!d) return;
    shapes.push({
      d,
      fill,
      evenOdd: state.fillRule === 'evenodd',
      stroke: strokeWidth > 0 ? strokeArgb : null,
      strokeWidth: strokeWidth > 0 ? strokeWidth : 0,
      lineCap: strokeWidth > 0 ? parseLineCap(state.lineCap) : 0,
      lineJoin: strokeWidth > 0 ? parseLineJoin(state.lineJoin) : 0,
    });
  }

  function emitMidMarkers(markerRef, localOps, state) {
    const m = /^url\(#([^)]+)\)$/.exec(markerRef.trim());
    if (!m) return;
    const markerNode = byId.get(m[1]);
    if (!markerNode) throw new Error(`Missing marker #${m[1]}`);
    const points = [];
    for (const op of localOps) {
      if (op.op === 'M' || op.op === 'L') points.push([op.args[0], op.args[1]]);
      else if (op.op === 'C') points.push([op.args[4], op.args[5]]);
    }
    // marker-mid draws at every vertex except the first and the closing return.
    const midPoints = points.slice(1);
    const markerShapes = [];
    const savedLen = shapes.length;
    for (const child of markerNode.children) {
      walk(child, { ...defaultState, matrix: IDENTITY });
    }
    while (shapes.length > savedLen) markerShapes.unshift(shapes.pop());

    for (const ms of markerShapes) {
      const baseOps = parsePathToOps(ms.d);
      const combined = [];
      for (const [px, py] of midPoints) {
        const placed = transformOps(baseOps, mulMatrix(state.matrix, [1, 0, 0, 1, px, py]));
        combined.push(...placed);
      }
      shapes.push({ ...ms, d: serializeOps(combined, precision) });
    }
  }

  function walk(node, parentState) {
    if (node.tag === 'defs' || node.tag === 'clipPath' || node.tag === 'marker' || node.tag === 'linearGradient' || node.tag === 'radialGradient') {
      return;
    }
    const state = node.tag === '#root' ? parentState : mergeState(parentState, node.attrs);
    if (node.tag === '#root' || node.tag === 'g') {
      for (const child of node.children) walk(child, state);
      return;
    }
    if (node.tag === 'use') {
      const href = node.attrs['xlink:href'] ?? node.attrs.href;
      if (!href || !href.startsWith('#')) return;
      const target = byId.get(href.slice(1));
      if (!target) throw new Error(`Missing <use> target ${href}`);
      const x = parseLength(node.attrs.x, 0);
      const y = parseLength(node.attrs.y, 0);
      const useState = x !== 0 || y !== 0
        ? { ...state, matrix: mulMatrix(state.matrix, [1, 0, 0, 1, x, y]) }
        : state;
      walk(target, useState);
      return;
    }

    let localOps = [];
    if (node.tag === 'path') {
      localOps = node.attrs.d ? parsePathToOps(node.attrs.d) : [];
    } else if (node.tag === 'rect') {
      localOps = rectToOps(
        parseLength(node.attrs.x, 0),
        parseLength(node.attrs.y, 0),
        parseLength(node.attrs.width, 0),
        parseLength(node.attrs.height, 0),
        parseLength(node.attrs.rx, 0),
        parseLength(node.attrs.ry, 0),
      );
    } else if (node.tag === 'circle') {
      const r = parseLength(node.attrs.r, 0);
      localOps = ellipseToOps(parseLength(node.attrs.cx, 0), parseLength(node.attrs.cy, 0), r, r);
    } else if (node.tag === 'ellipse') {
      localOps = ellipseToOps(
        parseLength(node.attrs.cx, 0),
        parseLength(node.attrs.cy, 0),
        parseLength(node.attrs.rx, 0),
        parseLength(node.attrs.ry, 0),
      );
    } else if (node.tag === 'polygon') {
      localOps = polygonToOps(node.attrs.points ?? '');
    } else {
      throw new Error(`Unsupported SVG element <${node.tag}>`);
    }

    emitShape(localOps, state);
    if (node.attrs['marker-mid']) {
      emitMidMarkers(node.attrs['marker-mid'], localOps, state);
    }
  }

  walk(tree, defaultState);
  return { width: vw, height: vh, shapes };
}

export function parseLogoDataTs(source) {
  const start = source.indexOf('export const BRAND_LOGOS = {');
  if (start < 0) throw new Error('Could not find BRAND_LOGOS in logo-data.ts');
  const end = source.indexOf('} as const satisfies', start);
  if (end < 0) throw new Error('Could not find end of BRAND_LOGOS in logo-data.ts');
  const body = source.slice(start + 'export const BRAND_LOGOS = {'.length, end);

  const brands = [];
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    const keyMatch = /^(?:"([^"]+)"|([a-z0-9_-]+)):\s*\{([\s\S]*)\},?$/.exec(trimmed);
    if (!keyMatch) throw new Error(`Could not parse brand line: ${trimmed.slice(0, 80)}`);
    const code = keyMatch[1] ?? keyMatch[2];
    const objStr = keyMatch[3];

    const titleMatch = /\btitle:\s*"((?:[^"\\]|\\.)*)"/.exec(objStr);
    const hexMatch = /\bhex:\s*(null|"(#[0-9A-Fa-f]{6})")/.exec(objStr);
    const pathMatch = /\bpath:\s*"((?:[^"\\]|\\.)*)"/.exec(objStr);
    const colorMatch = /\bcolor:\s*\{\s*viewBox:\s*"([^"]+)",\s*svg:\s*"((?:[^"\\]|\\.)*)"\s*\}/.exec(objStr);
    const customSvgMatch = !colorMatch && /\bviewBox:\s*"([^"]+)",\s*svg:\s*"((?:[^"\\]|\\.)*)"/.exec(objStr);

    if (!titleMatch || !hexMatch) throw new Error(`Missing title/hex for brand ${code}`);
    const title = JSON.parse(`"${titleMatch[1]}"`);
    const hex = hexMatch[1] === 'null' ? null : parseColorArgb(hexMatch[2]);
    const path = pathMatch ? serializeOps(parsePathToOps(JSON.parse(`"${pathMatch[1]}"`)), 3) : null;

    let color = null;
    if (customSvgMatch) {
      color = flattenSvg(JSON.parse(`"${customSvgMatch[2]}"`), customSvgMatch[1], 2);
    } else if (colorMatch) {
      color = flattenSvg(JSON.parse(`"${colorMatch[2]}"`), colorMatch[1], 2);
    }
    brands.push({ code, title, path, hex, color });
  }
  if (brands.length === 0) throw new Error('Parsed 0 brands from logo-data.ts');
  return brands;
}

export function parseFlagDataTs(source) {
  const start = source.indexOf('export const FLAGS = {');
  if (start < 0) throw new Error('Could not find FLAGS in flag-data.ts');
  const end = source.indexOf('} as const satisfies', start);
  if (end < 0) throw new Error('Could not find end of FLAGS in flag-data.ts');
  const body = source.slice(start + 'export const FLAGS = {'.length, end);

  const flags = [];
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    const m = /^([a-z]{2}):\s*"((?:[^"\\]|\\.)*)",?$/.exec(trimmed);
    if (!m) throw new Error(`Could not parse flag line: ${trimmed.slice(0, 80)}`);
    const code = m[1];
    const svg = JSON.parse(`"${m[2]}"`);
    flags.push({ code, artwork: flattenSvg(svg, '0 0 640 480', 1) });
  }
  if (flags.length === 0) throw new Error('Parsed 0 flags from flag-data.ts');
  return flags;
}

function swiftString(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function kotlinString(value) {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$')}"`;
}

function hexArgb(argb) {
  return '0x' + (argb >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

function swiftFillExpr(fill) {
  if (!fill) return 'nil';
  if (fill.kind === 'solid') return `.solid(${hexArgb(fill.argb)})`;
  const stops = fill.stops
    .map((s) => `WerewolfLogoStop(offset: ${fmtNum(s.offset, 4)}, argb: ${hexArgb(s.argb)})`)
    .join(', ');
  if (fill.kind === 'linear') {
    return `.linear(x1: ${fmtNum(fill.x1, 2)}, y1: ${fmtNum(fill.y1, 2)}, x2: ${fmtNum(fill.x2, 2)}, y2: ${fmtNum(fill.y2, 2)}, stops: [${stops}])`;
  }
  const mat = fill.matrix.map((v) => fmtNum(v, 4)).join(', ');
  return `.radial(cx: ${fmtNum(fill.cx, 3)}, cy: ${fmtNum(fill.cy, 3)}, r: ${fmtNum(fill.r, 3)}, matrix: [${mat}], stops: [${stops}])`;
}

function kotlinFillExpr(fill) {
  if (!fill) return 'null';
  if (fill.kind === 'solid') return `WerewolfLogoFill.Solid(${hexArgb(fill.argb)}L)`;
  const stops = fill.stops
    .map((s) => `WerewolfLogoStop(${fmtNum(s.offset, 4)}f, ${hexArgb(s.argb)}L)`)
    .join(', ');
  if (fill.kind === 'linear') {
    return `WerewolfLogoFill.Linear(${fmtNum(fill.x1, 2)}f, ${fmtNum(fill.y1, 2)}f, ${fmtNum(fill.x2, 2)}f, ${fmtNum(fill.y2, 2)}f, listOf(${stops}))`;
  }
  const mat = fill.matrix.map((v) => `${fmtNum(v, 4)}f`).join(', ');
  return `WerewolfLogoFill.Radial(${fmtNum(fill.cx, 3)}f, ${fmtNum(fill.cy, 3)}f, ${fmtNum(fill.r, 3)}f, floatArrayOf(${mat}), listOf(${stops}))`;
}

function swiftShapeExpr(shape) {
  const args = [`d: ${swiftString(shape.d)}`];
  if (shape.fill) args.push(`fill: ${swiftFillExpr(shape.fill)}`);
  if (shape.evenOdd) args.push('evenOdd: true');
  if (shape.stroke !== null) {
    args.push(`stroke: ${hexArgb(shape.stroke)}`);
    args.push(`strokeWidth: ${fmtNum(shape.strokeWidth, 2)}`);
    if (shape.lineCap !== 0) args.push(`lineCap: ${shape.lineCap}`);
    if (shape.lineJoin !== 0) args.push(`lineJoin: ${shape.lineJoin}`);
  }
  return `WerewolfLogoShape(${args.join(', ')})`;
}

function kotlinShapeExpr(shape) {
  const args = [`d = ${kotlinString(shape.d)}`];
  if (shape.fill) args.push(`fill = ${kotlinFillExpr(shape.fill)}`);
  if (shape.evenOdd) args.push('evenOdd = true');
  if (shape.stroke !== null) {
    args.push(`stroke = ${hexArgb(shape.stroke)}L`);
    args.push(`strokeWidth = ${fmtNum(shape.strokeWidth, 2)}f`);
    if (shape.lineCap !== 0) args.push(`lineCap = ${shape.lineCap}`);
    if (shape.lineJoin !== 0) args.push(`lineJoin = ${shape.lineJoin}`);
  }
  return `WerewolfLogoShape(${args.join(', ')})`;
}

function fnId(prefix, code) {
  return prefix + code.replace(/(^|-)([a-z0-9])/g, (_, __, ch) => ch.toUpperCase());
}

const LICENSE_HEADER = [
  '// Werewolf native runtime. Hand-written, independent of the seed.',
  '// Generated from registry/werewolf/lib/logo-data.ts and registry/werewolf/lib/flag-data.ts.',
  '//',
  '// Brand marks are from Simple Icons 16.36.0 (CC0 1.0). Trademarks stay with their owners.',
  '// Official multi-color product icons (Google products, Instagram, Zalo, Cline) stay with their trademark owners.',
  '// Vue.js mark: CC BY-NC-SA 4.0 (https://github.com/vuejs/art). Angular mark: CC BY 4.0 (https://angular.dev/press-kit).',
  '// Country flags are from flag-icons 7.6.0 (MIT License, Copyright (c) 2013 Panayiotis Lipiridis).',
];

export function renderSwiftLogoData(brands, flags) {
  const lines = [
    ...LICENSE_HEADER,
    'import Foundation',
    '',
    'struct WerewolfLogoStop: Hashable, Sendable {',
    '    let offset: Double',
    '    let argb: UInt32',
    '}',
    '',
    'enum WerewolfLogoFill: Hashable, Sendable {',
    '    case solid(UInt32)',
    '    case linear(x1: Double, y1: Double, x2: Double, y2: Double, stops: [WerewolfLogoStop])',
    '    case radial(cx: Double, cy: Double, r: Double, matrix: [Double], stops: [WerewolfLogoStop])',
    '}',
    '',
    'struct WerewolfLogoShape: Hashable, Sendable {',
    '    let d: String',
    '    let fill: WerewolfLogoFill?',
    '    let evenOdd: Bool',
    '    let stroke: UInt32?',
    '    let strokeWidth: Double',
    '    let lineCap: Int',
    '    let lineJoin: Int',
    '',
    '    init(',
    '        d: String,',
    '        fill: WerewolfLogoFill? = nil,',
    '        evenOdd: Bool = false,',
    '        stroke: UInt32? = nil,',
    '        strokeWidth: Double = 0,',
    '        lineCap: Int = 0,',
    '        lineJoin: Int = 0',
    '    ) {',
    '        self.d = d',
    '        self.fill = fill',
    '        self.evenOdd = evenOdd',
    '        self.stroke = stroke',
    '        self.strokeWidth = strokeWidth',
    '        self.lineCap = lineCap',
    '        self.lineJoin = lineJoin',
    '    }',
    '}',
    '',
    'struct WerewolfLogoArtwork: Hashable, Sendable {',
    '    let width: Double',
    '    let height: Double',
    '    let shapes: [WerewolfLogoShape]',
    '}',
    '',
    'struct WerewolfLogoBrandSpec: Hashable, Sendable {',
    '    let path: String?',
    '    let hex: UInt32?',
    '    let color: WerewolfLogoArtwork?',
    '}',
    '',
    'enum WerewolfLogoData {',
    '    static func brand(_ code: String) -> WerewolfLogoBrandSpec? {',
    '        switch code {',
  ];

  for (const b of brands) {
    const pathArg = b.path ? swiftString(b.path) : 'nil';
    const hexArg = b.hex !== null ? hexArgb(b.hex) : 'nil';
    const colorArg = b.color ? `${fnId('color', b.code)}()` : 'nil';
    lines.push(`        case ${swiftString(b.code)}: return WerewolfLogoBrandSpec(path: ${pathArg}, hex: ${hexArg}, color: ${colorArg})`);
  }
  lines.push('        default: return nil');
  lines.push('        }');
  lines.push('    }');
  lines.push('');

  lines.push('    static func flag(_ code: String) -> WerewolfLogoArtwork? {');
  lines.push('        switch code {');
  for (const f of flags) {
    lines.push(`        case ${swiftString(f.code)}: return ${fnId('flag', f.code)}()`);
  }
  lines.push('        default: return nil');
  lines.push('        }');
  lines.push('    }');

  for (const b of brands) {
    if (!b.color) continue;
    lines.push('');
    lines.push(`    private static func ${fnId('color', b.code)}() -> WerewolfLogoArtwork {`);
    lines.push(`        var shapes: [WerewolfLogoShape] = []`);
    lines.push(`        shapes.reserveCapacity(${b.color.shapes.length})`);
    for (const s of b.color.shapes) {
      lines.push(`        shapes.append(${swiftShapeExpr(s)})`);
    }
    lines.push(`        return WerewolfLogoArtwork(width: ${fmtNum(b.color.width, 4)}, height: ${fmtNum(b.color.height, 4)}, shapes: shapes)`);
    lines.push('    }');
  }

  for (const f of flags) {
    lines.push('');
    lines.push(`    private static func ${fnId('flag', f.code)}() -> WerewolfLogoArtwork {`);
    lines.push(`        var shapes: [WerewolfLogoShape] = []`);
    lines.push(`        shapes.reserveCapacity(${f.artwork.shapes.length})`);
    for (const s of f.artwork.shapes) {
      lines.push(`        shapes.append(${swiftShapeExpr(s)})`);
    }
    lines.push(`        return WerewolfLogoArtwork(width: ${fmtNum(f.artwork.width, 1)}, height: ${fmtNum(f.artwork.height, 1)}, shapes: shapes)`);
    lines.push('    }');
  }

  lines.push('}');
  lines.push('');
  return lines.join('\n');
}

export function renderKotlinLogoData(brands, flags) {
  const lines = [
    ...LICENSE_HEADER,
    'package dev.werewolfui.runtime',
    '',
    'import androidx.compose.runtime.Immutable',
    '',
    '@Immutable',
    'internal data class WerewolfLogoStop(',
    '    val offset: Float,',
    '    val argb: Long,',
    ')',
    '',
    '@Immutable',
    'internal sealed class WerewolfLogoFill {',
    '    @Immutable',
    '    data class Solid(val argb: Long) : WerewolfLogoFill()',
    '',
    '    @Immutable',
    '    data class Linear(',
    '        val x1: Float,',
    '        val y1: Float,',
    '        val x2: Float,',
    '        val y2: Float,',
    '        val stops: List<WerewolfLogoStop>,',
    '    ) : WerewolfLogoFill()',
    '',
    '    @Immutable',
    '    class Radial(',
    '        val cx: Float,',
    '        val cy: Float,',
    '        val r: Float,',
    '        val matrix: FloatArray,',
    '        val stops: List<WerewolfLogoStop>,',
    '    ) : WerewolfLogoFill()',
    '}',
    '',
    '@Immutable',
    'internal data class WerewolfLogoShape(',
    '    val d: String,',
    '    val fill: WerewolfLogoFill? = null,',
    '    val evenOdd: Boolean = false,',
    '    val stroke: Long? = null,',
    '    val strokeWidth: Float = 0f,',
    '    val lineCap: Int = 0,',
    '    val lineJoin: Int = 0,',
    ')',
    '',
    '@Immutable',
    'internal data class WerewolfLogoArtwork(',
    '    val width: Float,',
    '    val height: Float,',
    '    val shapes: List<WerewolfLogoShape>,',
    ')',
    '',
    '@Immutable',
    'internal data class WerewolfLogoBrandSpec(',
    '    val path: String?,',
    '    val hex: Long?,',
    '    val color: WerewolfLogoArtwork?,',
    ')',
    '',
    'internal object WerewolfLogoData {',
    '    fun brand(code: String): WerewolfLogoBrandSpec? = when (code) {',
  ];

  for (const b of brands) {
    lines.push(`        ${kotlinString(b.code)} -> ${fnId('brand', b.code)}()`);
  }
  lines.push('        else -> null');
  lines.push('    }');
  lines.push('');

  lines.push('    fun flag(code: String): WerewolfLogoArtwork? = when (code) {');
  for (const f of flags) {
    lines.push(`        ${kotlinString(f.code)} -> ${fnId('flag', f.code)}()`);
  }
  lines.push('        else -> null');
  lines.push('    }');

  for (const b of brands) {
    const pathArg = b.path ? kotlinString(b.path) : 'null';
    const hexArg = b.hex !== null ? `${hexArgb(b.hex)}L` : 'null';
    const colorArg = b.color ? `${fnId('color', b.code)}()` : 'null';
    lines.push('');
    lines.push(`    private fun ${fnId('brand', b.code)}() = WerewolfLogoBrandSpec(${pathArg}, ${hexArg}, ${colorArg})`);
  }

  for (const b of brands) {
    if (!b.color) continue;
    lines.push('');
    lines.push(`    private fun ${fnId('color', b.code)}(): WerewolfLogoArtwork = WerewolfLogoArtwork(`);
    lines.push(`        width = ${fmtNum(b.color.width, 4)}f,`);
    lines.push(`        height = ${fmtNum(b.color.height, 4)}f,`);
    lines.push('        shapes = listOf(');
    for (const s of b.color.shapes) {
      lines.push(`            ${kotlinShapeExpr(s)},`);
    }
    lines.push('        ),');
    lines.push('    )');
  }

  for (const f of flags) {
    lines.push('');
    lines.push(`    private fun ${fnId('flag', f.code)}(): WerewolfLogoArtwork = WerewolfLogoArtwork(`);
    lines.push(`        width = ${fmtNum(f.artwork.width, 1)}f,`);
    lines.push(`        height = ${fmtNum(f.artwork.height, 1)}f,`);
    lines.push('        shapes = listOf(');
    for (const s of f.artwork.shapes) {
      lines.push(`            ${kotlinShapeExpr(s)},`);
    }
    lines.push('        ),');
    lines.push('    )');
  }

  lines.push('}');
  lines.push('');
  return lines.join('\n');
}

export function generateLogoDataFiles() {
  const logoSrc = readFileSync(LOGO_SOURCE_URL, 'utf8');
  const flagSrc = readFileSync(FLAG_SOURCE_URL, 'utf8');
  const brands = parseLogoDataTs(logoSrc);
  const flags = parseFlagDataTs(flagSrc);
  return {
    brands,
    flags,
    swift: renderSwiftLogoData(brands, flags),
    kotlin: renderKotlinLogoData(brands, flags),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes('--check');
  const { brands, flags, swift, kotlin } = generateLogoDataFiles();
  if (checkOnly) {
    const existingSwift = readFileSync(SWIFT_OUT_URL, 'utf8');
    const existingKotlin = readFileSync(KOTLIN_OUT_URL, 'utf8');
    if (existingSwift !== swift || existingKotlin !== kotlin) {
      console.error('WerewolfLogoData.swift or WerewolfLogoData.kt is out of sync with logo-data.ts / flag-data.ts.');
      process.exit(1);
    }
    console.log(`logo-data sync ok (${brands.length} brands, ${flags.length} flags).`);
  } else {
    writeFileSync(SWIFT_OUT_URL, swift);
    writeFileSync(KOTLIN_OUT_URL, kotlin);
    console.log(`wrote WerewolfLogoData.swift and WerewolfLogoData.kt (${brands.length} brands, ${flags.length} flags).`);
  }
}
