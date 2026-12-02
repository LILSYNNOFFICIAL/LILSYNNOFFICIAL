import { register } from 'node:module';
register('./loader.mjs', import.meta.url);
const ctx2d = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' || k === 'createLinearGradient') ? () => ({ addColorStop() {} }) : (k === 'measureText' ? () => ({ width: 10 }) : (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {})), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d, style: {} }) };
globalThis.window = globalThis; globalThis.self = globalThis;
