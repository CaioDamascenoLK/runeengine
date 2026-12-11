const R = Rune
const $ = (s, r) => (r || document).querySelector(s)
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s))
const IC = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
  molde: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/><path d="M15.5 4.9L8.5 9" stroke-dasharray="2 2"/>',
  here: '<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><path d="M10.3 7.6v5.6l4.6-2.8z" fill="currentColor" stroke="none"/>',
  bone: '<path d="M8.3 15.7l7.4-7.4"/><circle cx="6.2" cy="15.4" r="2.2"/><circle cx="8.6" cy="17.8" r="2.2"/><circle cx="15.4" cy="6.2" r="2.2"/><circle cx="17.8" cy="8.6" r="2.2"/>',
  key: '<path d="M12 4l7 8-7 8-7-8z"/>',
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  save: '<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  font: '<path d="M5 20 11 4h2l6 16M8 14h8"/>',
  audio: '<path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  model: '<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  rune: '<path d="M7 3v18M7 4l10 5-10 5M7 13l10 7"/>',
  scene: '<path d="M12 3 2 8l10 5 10-5z"/><path d="M2 13l10 5 10-5"/>',
  cam: '<rect x="2" y="7" width="14" height="11" rx="2"/><path d="M16 11l6-3v9l-6-3"/>',
  cursor: '<path d="M5 3.5l13.5 7.2-5.9 1.7-2.4 5.9z"/><path d="M12.6 12.4l5 5"/>',
  hitbox: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5" stroke-dasharray="3.2 2.6"/><path d="M9 12h6M12 9v6"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7 14h10"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  estados: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M8 6h8M6.8 8.2l3.9 7.4M17.2 8.2l-3.9 7.4"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
  fire: '<path d="M12 21c-3.6 0-6-2.5-6-5.8 0-3.3 2.6-5 3.4-8.2 1.6 1.3 2.2 2.9 2.2 4.4 1-.7 1.7-2 1.8-3.4 2.4 1.9 4.6 4.3 4.6 7.2 0 3.3-2.4 5.8-6 5.8z"/><path d="M12 21c-1.5 0-2.6-1.1-2.6-2.6 0-1.5 1.3-2.4 2.1-3.7.9 1 3.1 2.2 3.1 3.7S13.5 21 12 21z"/>',
  light: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  text: '<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',
  shape: '<circle cx="8.5" cy="8.5" r="5.5"/><rect x="11" y="11" width="10" height="10" rx="2"/>',
  sprite: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M8 9h2v2H8zM14 9h2v2h-2zM8 15h8"/>',
  body: '<circle cx="14" cy="10" r="5"/><path d="M3 8h4M2 12h5M4 16h4M5 21h15"/>',
  move: '<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
  scale: '<path d="M4 20 20 4M14 4h6v6M10 20H4v-6"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  focus: '<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="3"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  export: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  import: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
  pencil: '<path d="M16 3l5 5L8 21H3v-5z"/><path d="M13 6l5 5"/>',
  eraser: '<path d="M20 20H9L4 15a2 2 0 0 1 0-3l9-9a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-9 9"/><path d="M8 11l6 6"/>',
  bucket: '<path d="M19 11 11 3 3 11l8 8z"/><path d="M5 9h12M20 15s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4z"/>',
  line: '<path d="M5 19 19 5"/><circle cx="5" cy="19" r="1.5"/><circle cx="19" cy="5" r="1.5"/>',
  rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>',
  picker: '<path d="M19 3a2.8 2.8 0 0 1 0 4l-2 2-4-4 2-2a2.8 2.8 0 0 1 4 0zM13 5l6 6M15 9l-9 9H3v-3l9-9"/>',
  mirror: '<path d="M12 3v18"/><path d="M8 7 3 12l5 5zM16 7l5 5-5 5z"/>',
  onion: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  frames: '<rect x="3" y="6" width="5" height="12" rx="1"/><rect x="10" y="6" width="5" height="12" rx="1"/><rect x="17" y="6" width="4" height="12" rx="1"/>',
  fill: '<rect x="4" y="6" width="16" height="12" rx="1" fill="currentColor"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  new: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 12v6M9 15h6"/>',
  exe: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18M7 12l3 2-3 2M12 16h4"/>',
  html: '<path d="M4 3h16l-1.5 16L12 21l-6.5-2z"/><path d="M15.5 8h-7l.4 4h6.2l-.4 4-2.7.8-2.7-.8"/>',
  vars: '<path d="M6 4c-2 4-2 12 0 16M18 4c2 4 2 12 0 16M9 9l6 6M15 9l-6 6"/>',
  ui: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h6M7 13h10M7 17h4"/>',
  hud: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M5.5 8.2c0-1.2 1.6-1.6 2 0 .4-1.6 2-1.2 2 0 0 1.3-2 2.3-2 2.3s-2-1-2-2.3z"/><path d="M13 8h6M5 16h10"/><path d="M16 16h3" stroke-width="3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  side: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h8M8 11h6"/>',
  home: '<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  resize: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  nuvem: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.2 9.2 4.5 4.5 0 0 0 7 18z"/>',
  predio: '<rect x="4" y="3" width="9" height="18"/><path d="M13 9h7v12h-7M7 7h3M7 11h3M7 15h3"/>',
  arvore: '<path d="M12 22v-5M12 2 6 10h3l-4 7h14l-4-7h3z"/>',
  pedra: '<path d="M4 18 7 9l6-3 6 5 1 7z"/>',
  cube: '<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
  mira: '<circle cx="12" cy="12" r="8"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6"/><circle cx="12" cy="12" r="1"/>',
  sphere: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="3.5"/>',
  cyl: '<ellipse cx="12" cy="5" rx="7" ry="2.5"/><path d="M5 5v14c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V5"/>',
  cone: '<path d="M12 3 5 19c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5z"/>',
  torus: '<ellipse cx="12" cy="12" rx="9" ry="5"/><ellipse cx="12" cy="11.5" rx="3.5" ry="1.6"/>',
  plane: '<path d="M2 15 9 8h13l-7 7z"/>',
  prisma: '<path d="M12 4 3 12v7h18v-7z"/><path d="M3 12h18"/>',
  rampa: '<path d="M3 19h18V6z"/><path d="M21 6 3 19"/>',
  piramide: '<path d="M12 3 3 19h18z"/><path d="M12 3v16"/>',
  empty: '<rect x="4" y="4" width="16" height="16" rx="3" stroke-dasharray="3 3"/>',
  btn: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M9 12h6"/>',
  floor: '<path d="M2 17h20M4 17v3M20 17v3"/><rect x="3" y="13" width="18" height="4" rx="1"/>',
  extrude: '<path d="M3 21h18"/><rect x="6" y="13" width="12" height="8" rx="1"/><path d="M12 10V2M8.5 5.5 12 2l3.5 3.5"/>',
  inset: '<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="8.5" y="8.5" width="7" height="7"/><path d="M3 3l5.5 5.5M21 3l-5.5 5.5M3 21l5.5-5.5M21 21l-5.5-5.5"/>',
  merge: '<path d="M3 3l6 6M21 3l-6 6M3 21l6-6M21 21l-6-6"/><circle cx="12" cy="12" r="2.5"/>',
  vert: '<path d="M5 19 12 5l7 14z"/><circle cx="5" cy="19" r="2.2" fill="currentColor"/><circle cx="12" cy="5" r="2.2" fill="currentColor"/><circle cx="19" cy="19" r="2.2" fill="currentColor"/>',
  face: '<path d="M5 19 12 5l7 14z" fill="currentColor" fill-opacity=".4"/>',
  edge: '<path d="M5 19 19 5" stroke-width="2.4"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>',
  loopcut: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M12 3v18" stroke-dasharray="2.5 2"/>',
  bevel: '<path d="M4 20V10a6 6 0 0 1 6-6h10"/><path d="M4 20h16V4" stroke-dasharray="2.5 2.2"/>',
  drop: '<path d="M12 3c3.5 4.6 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.4 6-11z"/><path d="M9.5 15a2.6 2.6 0 0 0 2.5 2.5"/>',
  sculpt: '<circle cx="14.5" cy="9.5" r="6"/><path d="M3 21l6.5-6.5M5.5 14.5L9.5 18.5"/>',
  sc_push: '<path d="M4 20h16"/><path d="M12 16V5M8 9l4-4 4 4"/>',
  sc_clay: '<path d="M3 16c2.2-5 5.2-7 9-7s6.800 2 9 7z"/><path d="M6 20h12"/>',
  sc_inflate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  sc_smooth: '<path d="M3 10c3-6 6-6 9 0s6 6 9 0"/><path d="M3 17h18"/>',
  sc_flat: '<path d="M3 10h18"/><path d="M4 18c2-5 4-5 7-3s5 2 9-3"/>',
  sc_pinch: '<path d="M4 6l6 6-6 6M20 6l-6 6 6 6"/>',
  sc_crease: '<path d="M3 7l9 11 9-11"/><path d="M12 3v6"/>',
  sc_grab: '<path d="M8 12V6.500a1.500 1.500 0 0 1 3 0V11M11 11V4.500a1.500 1.500 0 0 1 3 0V11M14 11V6.500a1.500 1.500 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4-2l-3.200-4.300a1.500 1.500 0 0 1 2.400-1.800L8 15"/>',
  sym: '<path d="M12 3v18" stroke-dasharray="2.500 2.500"/><path d="M9 7L4 12l5 5zM15 7l5 5-5 5z"/>',
  wire: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M12 12l8-4.500M12 12L4 7.500M12 12v9"/>',
  ter_relevo: '<path d="M2 19l5.500-8 3.500 4.500L15 9l7 10z"/><path d="M13.500 11.200l1.500 1.300 1.500-1.300"/>',
  ter_arvore: '<path d="M12 21v-5"/><path d="M12 3c-3.500 0-6 2.800-6 6 0 3 2.300 5 6 5s6-2 6-5c0-3.200-2.500-6-6-6z"/><path d="M9.500 21h5"/>',
  ter_ruido: '<path d="M3 15l2-3 2 2 2-5 2 4 2-2 2 3 2-4 2 3 2-1"/><path d="M3 20h18"/>',
  ter_degraus: '<path d="M3 20h4v-4h4v-4h4V8h4V4"/><path d="M3 20h18"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.200"/><circle cx="15" cy="15" r="1.200"/><circle cx="15" cy="9" r="1.200"/><circle cx="9" cy="15" r="1.200"/>'
}
const COMP_IC = { navegar: ['move', '#3fd6a0'], sprite3d: ['sprite', '#25b39e'], clima: ['nuvem', '#8fb8ff'], gerador: ['predio', '#c9a46a'], agua: ['drop', '#2aa9ff'], cardume: ['dots', '#ffb347'], filtroTela: ['sparkle', '#9fd8ff'], ronda: ['move', '#ffb23f'], vigia: ['cam', '#ff8f6b'], chuva: ['drop', '#6aa8ff'], seguirHTML: ['ui', '#e0732e'], movimento: ['move', '#3fd6a0'], esqueleto: ['bone', '#e0b23e'], animador: ['estados', '#d0489a'], liquido: ['drop', '#2f8fff'], mole: ['sparkle', '#3fd6a0'], fps: ['focus', '#e0483d'], particles: ['fire', '#ff7a3c'], sprite: ['sprite', '#25b39e'], shape: ['shape', '#7a3cff'], text: ['text', '#ea74a6'], html: ['ui', '#e0732e'], mesh: ['cube', '#3d7fe0'], light: ['light', '#e0b23e'], camera: ['cam', '#3fd3e6'], body: ['body', '#e0882e'], audio: ['audio', '#d651a8'], runas: ['rune', '#b23cf0'], script: ['code', '#33a2e6'] }
const IMG_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif', 'tga', 'tif', 'tiff', 'dds', 'psd']
const FONT_EXT = ['ttf', 'otf', 'woff', 'woff2']
const AUD_EXT = ['mp3', 'ogg', 'wav', 'm4a', 'aac', 'flac', 'oga', 'webm']
const ASSET_N = { image: 'Imagem', font: 'Fonte', audio: 'Som', model: 'Modelo 3D', data: 'Dados', molde: 'Molde', componente: 'Componente' }
const ASSET_IC = { image: 'image', font: 'font', audio: 'audio', model: 'model', data: 'code', molde: 'molde', componente: 'code' }

const IC_CACHE = new Map()
function ic (n) {
  let c = IC_CACHE.get(n)
  if (!c) {
    const t = document.createElement('template')
    t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`
    c = t.content.firstChild
    IC_CACHE.set(n, c)
  }
  return c.cloneNode(true)
}
function h (tag, p, ...kids) {
  const el = document.createElement(tag)
  if (p) {
    for (const k of Object.keys(p)) {
      const v = p[k]
      if (v === null || v === undefined || v === false) continue
      if (k === 'class') el.className = v
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v)
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v)
      else if (k === 'html') el.innerHTML = v
      else if (k === 'value') el.value = v
      else if (k === 'checked') el.checked = !!v
      else if (k === 'text') el.textContent = v
      else if (v === true) el.setAttribute(k, '')
      else el.setAttribute(k, v)
    }
  }
  for (const c of kids.flat(3)) {
    if (c === null || c === undefined || c === false) continue
    el.append(c instanceof Node ? c : String(c))
  }
  if (tag === 'input' && p && p.type === 'range') rangeFill(el)
  return el
}
function rangeFill (r) {
  const mn = Number(r.min) || 0
  const mx = r.max === '' ? 100 : Number(r.max)
  const v = Number(r.value)
  r.style.setProperty('--p', (mx > mn ? Math.max(0, Math.min(1, (v - mn) / (mx - mn))) * 100 : 0) + '%')
}
document.addEventListener('input', ev => {
  if (ev.target && ev.target.type === 'range') rangeFill(ev.target)
}, true)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const fmt = v => {
  const n = Number(v) || 0
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000)
}
const strip = (k, v) => k && k[0] === '_' ? undefined : v
function jsonLimpo (P) {
  const o = {}
  for (const k of Object.keys(P)) if (k[0] !== '_') o[k] = P[k]
  try {
    const s = JSON.stringify(o)
    if (s.indexOf('"_') < 0) return s
  } catch (err) {}
  return JSON.stringify(o, strip)
}
const serial = P => jsonLimpo(P)
const sleep = ms => new Promise(res => setTimeout(res, ms))
const isTyping = t => !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)

const ED = {
  P: null,
  A: null,
  sceneId: null,
  sel: null,
  tab: 'scene',
  game: null,
  playing: false,
  dirty: false,
  handle: null,
  closed: {},
  evalOK: true,
  framed: false,
  file: location.protocol === 'file:'
}
const scene = () => ED.P.scenes.find(s => s.id === ED.sceneId) || ED.P.scenes[0]
const sceneById = id => ED.P.scenes.find(s => s.id === id)
const ENT_IDX = { lista: null, n: -1, m: new Map() }
function entIdx (l) {
  ENT_IDX.lista = l
  ENT_IDX.n = l.length
  ENT_IDX.m = new Map()
  l.forEach((e, i) => ENT_IDX.m.set(e.id, i))
}
function ent (id) {
  if (!id) return null
  const s = scene()
  if (!s) return null
  const l = s.ents
  if (ENT_IDX.lista !== l || ENT_IDX.n !== l.length) entIdx(l)
  let i = ENT_IDX.m.get(id)
  if (i !== undefined && l[i] && l[i].id === id) return l[i]
  entIdx(l)
  i = ENT_IDX.m.get(id)
  return i !== undefined ? l[i] : null
}
const selEnt = () => ent(ED.sel)
const is3D = () => scene().mode === '3d'
const assetById = id => ED.P.assets.find(a => a.id === id)
const assetsOf = type => ED.P.assets.filter(a => a.type === type)

function toast (msg, kind, ms) {
  const t = h('div', { class: 'toast ' + (kind || 'info') }, msg)
  $('#toasts').append(t)
  setTimeout(() => t.remove(), ms || 3400)
  return t
}

let modalDone = null
function modal (o) {
  const wrap = $('#modalWrap')
  if (modalDone) modalDone(null)
  return new Promise(res => {
    const box = h('div', { class: 'modal' + (o.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' })
    if (o.title) box.append(h('h3', null, o.title))
    if (o.text) box.append(h('p', null, o.text))
    if (o.body) box.append(o.body)
    const acts = h('div', { class: 'acts' })
    const finish = v => {
      if (modalDone !== finish) return
      modalDone = null
      wrap.classList.remove('on')
      wrap.innerHTML = ''
      document.removeEventListener('keydown', key, true)
      res(v)
    }
    for (const a of o.acts || [{ label: 'Ok', value: true, kind: 'pri' }]) {
      acts.append(h('button', { class: a.kind || '', onclick: () => finish(typeof a.value === 'function' ? a.value() : a.value) }, a.label))
    }
    box.append(acts)
    const key = ev => {
      if (ev.key === 'Escape') {
        ev.preventDefault()
        ev.stopPropagation()
        finish(null)
      } else if (ev.key === 'Enter' && !(ev.target && ev.target.tagName === 'TEXTAREA')) {
        const pri = (o.acts || []).find(a => a.kind === 'pri')
        if (pri) {
          ev.preventDefault()
          ev.stopPropagation()
          finish(typeof pri.value === 'function' ? pri.value() : pri.value)
        }
      }
    }
    modalDone = finish
    wrap.innerHTML = ''
    wrap.append(box)
    wrap.classList.add('on')
    wrap.onpointerdown = ev => {
      if (ev.target === wrap && !o.sticky) finish(null)
    }
    document.addEventListener('keydown', key, true)
    const f = box.querySelector('input, select, textarea') || box.querySelector('.acts .pri')
    if (f) setTimeout(() => {
      f.focus()
      if (f.select) f.select()
    }, 30)
    if (o.onOpen) o.onOpen(box, finish)
  })
}
const ask = (title, text, ok, danger) => modal({ title, text, acts: [{ label: 'Cancelar', value: false }, { label: ok || 'Ok', value: true, kind: danger ? 'danger pri' : 'pri' }] })
function promptText (title, label, value, ok) {
  const inp = h('input', { class: 'in', value: value || '', spellcheck: 'false' })
  const body = h('div', { style: { display: 'grid', gap: '6px' } }, label ? h('label', { class: 'hint' }, label) : null, inp)
  return modal({ title, body, acts: [{ label: 'Cancelar', value: null }, { label: ok || 'Ok', value: () => inp.value.trim(), kind: 'pri' }] })
}

let popEl = null
let popOff = null
function closePop () {
  if (popEl) popEl.remove()
  popEl = null
  if (popOff) popOff()
  popOff = null
  for (const b of $$('.mbtn.on')) b.classList.remove('on')
}
function placePop (el, at) {
  document.body.append(el)
  const vw = window.innerWidth
  const vh = window.innerHeight
  const r = el.getBoundingClientRect()
  let x
  let y
  if (at instanceof Element) {
    const a = at.getBoundingClientRect()
    x = a.left
    y = a.bottom + 4
    if (y + r.height > vh - 8) y = Math.max(8, a.top - r.height - 4)
  } else {
    x = at.x
    y = at.y
    if (y + r.height > vh - 8) y = Math.max(8, vh - 8 - r.height)
  }
  if (x + r.width > vw - 8) x = Math.max(8, vw - 8 - r.width)
  el.style.left = Math.max(8, x) + 'px'
  el.style.top = Math.max(8, y) + 'px'
}
function openPop (el, at, keep) {
  closePop()
  popEl = el
  placePop(el, at)
  const down = ev => {
    if (popEl && !popEl.contains(ev.target) && !(keep && keep.contains(ev.target))) closePop()
  }
  const key = ev => {
    if (ev.key === 'Escape') {
      ev.stopPropagation()
      closePop()
    }
  }
  const later = setTimeout(() => {
    document.addEventListener('pointerdown', down, true)
  }, 0)
  document.addEventListener('keydown', key, true)
  window.addEventListener('resize', closePop)
  popOff = () => {
    clearTimeout(later)
    document.removeEventListener('pointerdown', down, true)
    document.removeEventListener('keydown', key, true)
    window.removeEventListener('resize', closePop)
  }
  return el
}
function menu (at, items, keep) {
  const el = h('div', { class: 'pop', role: 'menu' })
  for (const it of items) {
    if (!it) continue
    if (it === '-') el.append(h('hr'))
    else if (it.head) el.append(h('div', { class: 'mh' }, it.head))
    else {
      const b = h('button', {
        class: 'mi',
        role: 'menuitem',
        disabled: !!it.disabled,
        title: it.title || null,
        onclick: () => {
          closePop()
          it.act()
        }
      })
      if (it.color) b.append(h('i', { class: 'dot', style: { background: it.color } }))
      else if (it.icon) b.append(ic(it.icon))
      if (it.sub) b.append(h('span', { class: 'tx' }, h('span', null, it.label), h('span', { class: 'msub' }, it.sub)))
      else b.append(h('span', null, it.label))
      if (it.kbd) b.append(h('kbd', null, it.kbd))
      el.append(b)
    }
  }
  if (items.filter(it => it && it.act).length > 14) {
    const q = h('input', { class: 'in msearch', placeholder: T('Procurar…'), spellcheck: 'false' })
    const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    q.oninput = () => {
      const v = norm(q.value.trim())
      for (const c of Array.from(el.children)) {
        if (c === q) continue
        if (c.classList.contains('mi')) c.hidden = !!v && !norm(c.textContent).includes(v)
        else c.hidden = !!v
      }
    }
    q.onkeydown = ev => {
      if (ev.key !== 'Enter') return
      const first = Array.from(el.querySelectorAll('.mi')).find(c => !c.hidden && !c.disabled)
      if (first) first.click()
    }
    el.prepend(q)
    setTimeout(() => q.focus(), 30)
  }
  return openPop(el, at, keep)
}

const DB = {
  db: null,
  open () {
    if (this.db) return Promise.resolve(this.db)
    return new Promise((res, rej) => {
      let r
      try {
        r = indexedDB.open('rune-engine', 1)
      } catch (err) {
        rej(err)
        return
      }
      r.onupgradeneeded = () => r.result.createObjectStore('kv')
      r.onsuccess = () => {
        this.db = r.result
        res(r.result)
      }
      r.onerror = () => rej(r.error)
    })
  },
  async get (k) {
    const db = await this.open()
    return new Promise((res, rej) => {
      const q = db.transaction('kv').objectStore('kv').get(k)
      q.onsuccess = () => res(q.result)
      q.onerror = () => rej(q.error)
    })
  },
  async set (k, v) {
    const db = await this.open()
    return new Promise((res, rej) => {
      const tx = db.transaction('kv', 'readwrite')
      tx.objectStore('kv').put(v, k)
      tx.oncomplete = () => res()
      tx.onerror = () => rej(tx.error)
    })
  },
  async del (k) {
    const db = await this.open()
    return new Promise(res => {
      const tx = db.transaction('kv', 'readwrite')
      tx.objectStore('kv').delete(k)
      tx.oncomplete = () => res()
      tx.onerror = () => res()
    })
  }
}
const LS = {
  get (k, d) {
    try {
      const v = localStorage.getItem('rune.' + k)
      return v === null ? d : JSON.parse(v)
    } catch (err) {
      return d
    }
  },
  set (k, v) {
    try {
      localStorage.setItem('rune.' + k, JSON.stringify(v))
    } catch (err) {
      return null
    }
    return v
  }
}

const UNDO = { st: [], re: [], key: null, t: 0 }
function snapProj () {
  return jsonLimpo(Object.assign({}, ED.P, { assets: undefined }))
}
function mark (key) {
  if (UNDO.trava) return
  const now = performance.now()
  if (key && key === UNDO.key && now - UNDO.t < 900) {
    UNDO.t = now
    return
  }
  const snap = snapProj()
  UNDO.st.push(snap)
  let total = 0
  for (const x of UNDO.st) total += x.length
  while (UNDO.st.length > 1 && (UNDO.st.length > 150 || total > 300000000)) total -= UNDO.st.shift().length
  UNDO.re = []
  UNDO.key = key || null
  UNDO.t = now
  updUndo()
}
function restoreSnap (s) {
  CODE.dirty = false
  const o = JSON.parse(s)
  for (const k of Object.keys(ED.P)) if (k !== 'assets' && k[0] !== '_' && !(k in o)) delete ED.P[k]
  Object.assign(ED.P, o)
  if (!sceneById(ED.sceneId)) ED.sceneId = ED.P.scenes[0].id
  if (ED.sel && !ent(ED.sel)) ED.sel = null
  UNDO.key = null
  refresh('all')
  touch()
}
function undo () {
  if (!UNDO.st.length || ED.playing) return
  UNDO.re.push(snapProj())
  restoreSnap(UNDO.st.pop())
  updUndo()
}
function redo () {
  if (!UNDO.re.length || ED.playing) return
  UNDO.st.push(snapProj())
  restoreSnap(UNDO.re.pop())
  updUndo()
}
function updUndo () {
  for (const b of $$('[data-undo]')) b.disabled = !UNDO.st.length
  for (const b of $$('[data-redo]')) b.disabled = !UNDO.re.length
}
function resetUndo () {
  UNDO.st = []
  UNDO.re = []
  UNDO.key = null
  updUndo()
}

function setSaveState (s) {
  if (ED.P) {
    const nome = ED.P.name || T('Sem nome')
    const titulo = HOST.on ? `${ED.dirty ? '● ' : ''}${nome} • Rune Engine` : `${nome} · Rune Engine`
    if (document.title !== titulo) document.title = titulo
  }
  const el = $('#saveState')
  if (el) el.textContent = s
}
function touch () {
  ED.dirty = true
  document.body.classList.add('dirty')
  setSaveState('Alterado')
  clearTimeout(ED.autoT)
  ED.autoT = setTimeout(autosave, 1200)
  VIEW.dirty = true
}
function assetsChanged () {
  ED.assetsVer = (ED.assetsVer || 0) + 1
}
async function autosave (portatil) {
  if (!ED.P || (typeof BENCH !== 'undefined' && BENCH.rodando)) return
  if (ED.pasta && ED.pasta.tipo === 'host' && !portatil) return
  try {
    const P = portatil ? await projetoPortatil(ED.P) : ED.P
    const av = ED.assetsVer || 0
    if (ED.savedAssets !== av) {
      await DB.set('autosave-assets', { v: av, list: JSON.parse(JSON.stringify(P.assets, strip)) })
      ED.savedAssets = av
    }
    await DB.set('autosave', { t: Date.now(), name: P.name, av, json: JSON.stringify(Object.assign({}, P, { assets: [] }), strip) })
    setSaveState(ED.dirty ? 'Guardado no navegador' : 'Salvo')
  } catch (err) {
    setSaveState('Sem cópia automática')
  }
}

const REFRESH = {}
function refresh (...what) {
  const list = what.includes('all') ? Object.keys(REFRESH) : what
  for (const k of list) if (REFRESH[k]) REFRESH[k]()
}

function uniqueName (base, taken) {
  const set = new Set(taken)
  if (!set.has(base)) return base
  const m = /^(.*?)(\s\d+)?$/.exec(base)
  const root = m[1]
  let n = 2
  while (set.has(`${root} ${n}`)) n++
  return `${root} ${n}`
}
const readURL = f => new Promise((res, rej) => {
  const r = new FileReader()
  r.onload = () => res(r.result)
  r.onerror = () => rej(r.error)
  r.readAsDataURL(f)
})
const loadImg = src => new Promise(res => {
  const im = new Image()
  im.onload = () => res(im)
  im.onerror = () => res(null)
  im.src = src
})
function kindOf (name) {
  const ext = String(name).split('.').pop().toLowerCase()
  if (IMG_EXT.includes(ext)) return 'image'
  if (FONT_EXT.includes(ext)) return 'font'
  if (AUD_EXT.includes(ext)) return 'audio'
  if (ext === 'obj' || ext === 'glb' || ext === 'gltf' || ext === 'bsp' || ext === 'fbx' || ext === 'mdl') return 'model'
  if (ext === 'rune' || ext === 'json') return 'project'
  return null
}
async function addAsset (a) {
  ED.P.assets.push(a)
  assetsChanged()
  await ED.A.add(a)
  refresh('assets')
  touch()
  return a
}
async function importFiles (files) {
  let list = Array.from(files || [])
  const proj = list.find(f => kindOf(f.name) === 'project')
  if (proj) {
    await openProjectFile(proj)
    return []
  }
  const made = []
  const deZip = new Set()
  let zips = list.filter(f => /\.zip$/i.test(f.name))
  let fundo = 0
  while (zips.length && fundo < 4) {
    for (const z of zips) {
      try {
        const inside = (await MODELO.unzip(z)).filter(f => kindOf(f.name) !== 'project')
        const nz = z.zipNome && MODELO.generico(z.name.replace(/\.zip$/i, '')) ? z.zipNome : z.name
        for (const x of inside) {
          x.zipNome = nz
          deZip.add(x)
        }
        list = list.concat(inside)
        logC(`${z.name}: ${inside.length} ${T('arquivos dentro')}`, 'info')
      } catch (err) {
        toast(`${T('Não deu pra abrir o zip')} “${z.name}”.`, 'err')
      }
    }
    list = list.filter(f => !zips.includes(f))
    zips = list.filter(f => /\.zip$/i.test(f.name))
    fundo++
  }
  const bsps = list.filter(f => /\.bsp$/i.test(f.name))
  if (bsps.length) {
    const used = new Set()
    for (const f of bsps) made.push(...await MODELO.importBSP(f, list, used))
    list = list.filter(f => !used.has(f) && !/\.wad$/i.test(f.name))
    if (made.length) refresh('assets')
  }
  const extOf = f => f.name.split('.').pop().toLowerCase()
  const pref = { glb: 0, gltf: 1, obj: 2, fbx: 3, mdl: 4 }
  const grupos = new Map()
  const mdlResto = new Set(MDL.restos(list))
  for (const f of list.filter(x => pref[extOf(x)] !== undefined && !mdlResto.has(x))) {
    const k = MODELO.limpo(f.name)
    if (!grupos.has(k)) grupos.set(k, [])
    grupos.get(k).push(f)
  }
  const mods = []
  const sobras = new Set()
  for (const g of grupos.values()) {
    const best = Math.min(...g.map(f => pref[extOf(f)]))
    for (const f of g) {
      if (pref[extOf(f)] === best) mods.push(f)
      else sobras.add(f)
    }
  }
  const naoSei = list.filter(f => /\.(dae|3ds|blend|max|c4d|ma|mb|stl|ply|lwo|lxo|skp|usdz?|abc|3mf|wrl|dxf|x3d)$/i.test(f.name))
  if (mods.length) {
    const used = new Set()
    made.push(...await MODELO.importModelos(mods, list, used))
    list = list.filter(f => !used.has(f) && !sobras.has(f) && !mdlResto.has(f) && !/\.(mtl|bin|glb|gltf|obj|fbx|mdl)$/i.test(f.name))
    if (made.length) refresh('assets')
  } else if (naoSei.length && !bsps.length) {
    const ext = extOf(naoSei[0]).toUpperCase()
    await modal({ title: `${T('A Rune ainda não abre')} .${ext}`, body: h('div', { class: 'imp-mod' }, h('p', null, `“${naoSei[0].name}” ${T('está num formato que a Rune ainda não lê. Ela abre .glb, .gltf, .obj, .fbx e mapas .bsp.')}`), h('p', null, T('Pra converter: abra o arquivo no Blender (é grátis), vá em Arquivo → Exportar → glTF 2.0 (.glb) e importe o .glb aqui. As texturas vão junto dentro dele.')), h('p', { class: 'hint' }, T('No Sketchfab dá pra baixar direto em glTF: no botão Download, escolha “glTF” em vez do formato original.'))), acts: [{ label: T('Entendi'), value: true, kind: 'pri' }] })
    return []
  }
  if (made.length && mods.length) {
    list = list.filter(f => !(deZip.has(f) && MODELO.ehTex(f.name) && MODELO.papel(f.name) !== 'cor'))
    list = list.filter(f => !/\.(txt|md|pdf|html?|url|blend|blend1|fbx|max|ma|mb|c4d|3ds|ztl|spp|sbsar|psd|dae|stl|ply|mtl|bin|ini|json|xml|nfo|rtf|docx?)$/i.test(f.name))
  }
  for (const f of list) {
    const type = kindOf(f.name)
    if (!type) {
      if (!deZip.has(f)) toast(`A Rune ainda não sabe usar “${f.name}”.`, 'err')
      continue
    }
    if (f.size > 25 * 1024 * 1024) {
      toast(`“${f.name}” é grande demais (máx. 25 MB).`, 'err')
      continue
    }
    const base = f.name.replace(/\.[^.]+$/, '')
    const a = { id: R.uid('a'), type, name: uniqueName(base, ED.P.assets.map(x => x.name)) }
    try {
      if (type === 'model') a.src = await f.text()
      else if (type === 'image') {
        a.frames = [/\.(tga|tiff?|dds|psd)$/i.test(f.name) ? await MODELO.imageURL(f) : await readURL(f)]
        a.fps = 8
        if (!a.frames[0]) throw new Error('img')
      } else a.src = await readURL(f)
    } catch (err) {
      toast(`Não deu pra ler “${f.name}”.`, 'err')
      continue
    }
    ED.P.assets.push(a)
    await ED.A.add(a)
    made.push(a)
  }
  if (made.length) {
    assetsChanged()
    refresh('assets')
    touch()
    toast(made.length === 1 ? `“${made[0].name}” importado.` : `${made.length} recursos importados.`, 'ok')
    logC(`Importado: ${made.map(a => a.name).join(', ')}`, 'info')
  }
  return made
}
function thumbOf (a) {
  if (!a) return null
  if (a.type === 'image' && a.frames && a.frames[0]) return h('img', { src: a.frames[0], alt: '' })
  if (a.type === 'font' && a.pixel) return h('img', { src: a.pixel.img, alt: '', style: { imageRendering: 'pixelated', objectFit: 'contain' } })
  if (a.type === 'font') {
    const s = h('span', { style: { fontFamily: ED.A.family(a.id) } }, 'Aa')
    return s
  }
  if (a.type === 'audio' && a.src && !pastaRecurso(a.src)) return ondaThumb(a)
  return ic(ASSET_IC[a.type] || 'image')
}
const ONDAS = new Map()
function ondaThumb (a) {
  const cv = h('canvas', { class: 'onda', width: 168, height: 96 })
  const box = h('div', { class: 'onda-box' }, cv, h('span', { class: 'onda-t' }))
  const pinta = d => {
    if (!d) {
      box.replaceChildren(ic('audio'))
      return
    }
    const g = cv.getContext('2d')
    const W = cv.width
    const H = cv.height
    const gr = g.createLinearGradient(0, 0, W, 0)
    gr.addColorStop(0, '#7ef3ff')
    gr.addColorStop(1, '#b23cf0')
    g.fillStyle = gr
    const n = d.picos.length
    const bw = W / n
    d.picos.forEach((v, i) => {
      const a2 = Math.max(1, v * (H / 2 - 4))
      g.fillRect(i * bw + 0.5, H / 2 - a2, Math.max(1, bw - 1), a2 * 2)
    })
    box.lastChild.textContent = d.dur >= 60 ? Math.floor(d.dur / 60) + ':' + String(Math.round(d.dur % 60)).padStart(2, '0') : d.dur.toFixed(d.dur < 10 ? 1 : 0) + 's'
  }
  const ja = ONDAS.get(a.id + ':' + a.src.length)
  if (ja && !(ja instanceof Promise)) pinta(ja)
  else {
    const pr = ja || fetch(a.src).then(r => r.arrayBuffer()).then(buf => new OfflineAudioContext(1, 1, 22050).decodeAudioData(buf)).then(b => {
      const ch = b.getChannelData(0)
      const n = 42
      const passo = Math.max(1, Math.floor(ch.length / n))
      const picos = []
      let max = 0
      for (const i of Array.from({ length: n }, (x, k) => k)) {
        let m = 0
        const fim = Math.min(ch.length, (i + 1) * passo)
        let j = i * passo
        while (j < fim) {
          const v = Math.abs(ch[j])
          if (v > m) m = v
          j += 8
        }
        picos.push(m)
        if (m > max) max = m
      }
      const d = { picos: picos.map(v => max ? Math.pow(v / max, 0.8) : 0), dur: b.duration }
      ONDAS.set(a.id + ':' + a.src.length, d)
      return d
    }).catch(() => {
      ONDAS.set(a.id + ':' + a.src.length, null)
      return null
    })
    ONDAS.set(a.id + ':' + a.src.length, pr)
    pr.then(pinta)
  }
  return box
}
function pickAsset (at, type, cur, cb) {
  const el = h('div', { class: 'pop' })
  const list = assetsOf(type)
  el.append(h('div', { class: 'mh' }, type === 'image' ? 'Escolha uma imagem' : type === 'audio' ? 'Escolha um som' : type === 'font' ? 'Escolha uma fonte' : 'Escolha um modelo'))
  if (type === 'image') {
    const g = h('div', { class: 'agrid' })
    g.append(h('button', {
      title: 'Nenhuma',
      onclick: () => {
        closePop()
        cb('')
      }
    }, 'nenhuma'))
    for (const a of list) {
      g.append(h('button', {
        title: a.name,
        style: cur === a.id ? { borderColor: 'var(--cy)' } : null,
        onclick: () => {
          closePop()
          cb(a.id)
        }
      }, thumbOf(a)))
    }
    el.append(g)
  } else {
    el.append(h('button', {
      class: 'mi',
      onclick: () => {
        closePop()
        cb('')
      }
    }, ic('x'), 'Nenhum'))
    for (const a of list) {
      el.append(h('button', {
        class: 'mi' + (cur === a.id ? ' hl' : ''),
        onclick: () => {
          closePop()
          cb(a.id)
        }
      }, ic(ASSET_IC[a.type]), h('span', null, a.name)))
    }
  }
  el.append(h('hr'))
  el.append(h('button', {
    class: 'mi',
    onclick: async () => {
      closePop()
      const made = await pickFiles(type === 'image' ? 'image/*' : type === 'audio' ? 'audio/*' : type === 'font' ? '.ttf,.otf,.woff,.woff2' : '.obj')
      const a = made.find(x => x.type === type)
      if (a) cb(a.id)
    }
  }, ic('import'), 'Importar do computador…'))
  if (type === 'image') {
    el.append(h('button', {
      class: 'mi',
      onclick: () => {
        closePop()
        ATELIE.newArt(id => cb(id))
      }
    }, ic('pencil'), 'Desenhar no Ateliê…'))
  }
  openPop(el, at)
}
async function fonteArquivo () {
  const made = await pickFiles('.ttf,.otf,.woff,.woff2')
  return made.find(x => x.type === 'font') || null
}
async function fonteInstalada () {
  if (!window.queryLocalFonts) {
    toast(T('Este navegador não deixa ver as fontes instaladas. Use “Importar arquivo de fonte”.'), 'err', 6000)
    return null
  }
  let lista = []
  try {
    lista = await window.queryLocalFonts()
  } catch (err) {
    toast(T('A Rune precisa da sua permissão pra ver as fontes instaladas no computador.'), 'err', 6000)
    return null
  }
  const fam = new Map()
  for (const f of lista) {
    const atual = fam.get(f.family)
    const boa = /^(regular|normal|book|roman|medium)$/i.test(f.style || '')
    if (!atual || (boa && !/^(regular|normal|book|roman)$/i.test(atual.style || ''))) fam.set(f.family, f)
  }
  const nomes = Array.from(fam.keys()).sort((a, b) => a.localeCompare(b))
  if (!nomes.length) {
    toast(T('Não achei fontes instaladas.'), 'err')
    return null
  }
  let escolhida = null
  const caixa = h('div', { class: 'fontes-pc' })
  const busca = h('input', { class: 'in', placeholder: T('Procurar fonte…'), spellcheck: 'false' })
  const desenha = () => {
    caixa.innerHTML = ''
    const q = busca.value.trim().toLowerCase()
    for (const n of nomes.filter(x => !q || x.toLowerCase().includes(q)).slice(0, 400)) {
      const b = h('button', { class: 'fonte-pc' + (escolhida === n ? ' on' : ''), title: n }, h('span', { style: { fontFamily: `"${n}"` } }, n), h('small', null, 'Aa Bb Çç 123'))
      b.onclick = () => {
        escolhida = n
        for (const x of caixa.children) x.classList.toggle('on', x === b)
      }
      b.ondblclick = () => {
        escolhida = n
        const ok = document.querySelector('#modalWrap .acts .pri')
        if (ok) ok.click()
      }
      caixa.append(b)
    }
  }
  busca.oninput = desenha
  desenha()
  setTimeout(() => busca.focus(), 50)
  const ok = await modal({ title: T('Fontes instaladas no computador'), body: h('div', { class: 'imp-mod' }, busca, caixa, h('p', { class: 'hint' }, T('A fonte escolhida vai junto pro jogo exportado, então funciona em qualquer computador.'))), wide: true, acts: [{ label: T('Cancelar'), value: false }, { label: T('Usar esta fonte'), value: true, kind: 'pri' }] })
  if (!ok || !escolhida) return null
  try {
    const blob = await fam.get(escolhida).blob()
    const a = { id: R.uid('a'), type: 'font', name: uniqueName(escolhida, ED.P.assets.map(x => x.name)), src: await readURL(new Blob([blob], { type: 'font/ttf' })) }
    ED.P.assets.push(a)
    await ED.A.add(a)
    assetsChanged()
    refresh('assets')
    touch()
    toast(`“${escolhida}” ${T('importada.')}`, 'ok')
    return a
  } catch (err) {
    toast(`${T('Não deu pra usar a fonte')} “${escolhida}”.`, 'err')
    return null
  }
}
function opcoesFonteExtra () {
  return [['__arquivo', '＋ ' + T('Importar arquivo de fonte (.ttf, .otf)…')]].concat(window.queryLocalFonts ? [['__instalada', '＋ ' + T('Fonte instalada no computador…')]] : [])
}
function pickFiles (accept) {
  return new Promise(res => {
    const inp = $('#fileIn')
    inp.accept = accept || ''
    inp.value = ''
    inp.onchange = async () => {
      const made = await importFiles(inp.files)
      inp.value = ''
      res(made)
    }
    inp.click()
  })
}

const LOGS = []
function logC (msg, kind) {
  const t = new Date()
  const line = { t: `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`, msg: String(msg), kind: kind || 'info' }
  LOGS.push(line)
  if (LOGS.length > 600) LOGS.shift()
  if (CONSOLE.el) CONSOLE.add(line)
}
