// web/js/icons.js — 8 iconos SVG inline monocromos (14x14, currentColor, <= 1 KB)

const PATHS = {
  shield: '<path d="M8 1.5L13.5 3.5V7.5C13.5 10.9 11.1 13.7 8 14.5C4.9 13.7 2.5 10.9 2.5 7.5V3.5L8 1.5Z"/>',
  alert: '<path d="M8 2L14.2 13H1.8L8 2Z"/><path d="M8 6.2V9.3"/><circle cx="8" cy="11.3" r=".5" fill="currentColor" stroke="none"/>',
  scale: '<path d="M8 2V13.5M4.5 13.5H11.5M3 5H13M3 5L1.5 9H4.5L3 5ZM13 5L11.5 9H14.5L13 5Z"/>',
  check: '<path d="M3 8.5L6.5 12L13 4.5"/>',
  cross: '<path d="M4 4L12 12M12 4L4 12"/>',
  stop: '<circle cx="8" cy="8" r="6"/><path d="M4.5 8H11.5"/>',
  clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8L10.5 9.5"/>',
  undo: '<path d="M4 6H10C12 6 13.5 7.5 13.5 9.5C13.5 11.5 12 13 10 13H6"/><path d="M6.5 3.5L4 6L6.5 8.5"/>'
};

export function svgIcon(name) {
  const d = PATHS[name];
  if (!d) return "";
  return `<svg class="ico" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
