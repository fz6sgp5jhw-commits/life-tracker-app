// Loads the two big libraries, once each, only when something on the page needs them.
// Shared by the lesson viewers (embed.js) and the Lab (lab-app.js), so a page that uses both loads each library once.
// Both come from jsDelivr at pinned versions: an artifact may load scripts only from its allowed CDNs.

const OCL_URL = 'https://cdn.jsdelivr.net/npm/openchemlib@9.25.2/dist/openchemlib.js';
const MOL3D_URL = 'https://cdn.jsdelivr.net/npm/3dmol@2.5.5/build/3Dmol-min.js';
export const HERE = new URL('./', import.meta.url).href;

let oclP, resP, mol3dP;
// T1 (2026-12-12): inside the app, use Molecule Lab's own copy (same version, already cached, works offline);
// anywhere else (the published hub) fall back to jsDelivr.
const LOCAL = new URL('../../tools/molecule-lab/', import.meta.url).href;
export const ocl = () => (oclP ||= import(LOCAL + 'openchemlib.js').catch(() => import(OCL_URL)));
// OpenChemLib's force-field tables: needed for 3D shapes and for the engine's face checks
export const resources = (OCL) => (resP ||= OCL.Resources.registerFromUrl(LOCAL + 'resources.json').catch(() => OCL.Resources.registerFromUrl(HERE + 'resources.json')).catch((e) => console.warn('resources', e)));
export const mol3d = () => (mol3dP ||= new Promise((ok, bad) => {
  if (window.$3Dmol) return ok(window.$3Dmol);
  const s = document.createElement('script');
  s.src = LOCAL + '3Dmol-min.js'; s.onload = () => ok(window.$3Dmol);
  s.onerror = () => { const c = document.createElement('script'); c.src = MOL3D_URL; c.onload = () => ok(window.$3Dmol); c.onerror = () => bad(new Error('3Dmol did not load')); document.head.appendChild(c); };
  document.head.appendChild(s);
}));

// The mechanism viewer's look (.mv-*), added once to a page or a shadow root: pass document.head or the shadow root
export function addViewerStyles(into) {
  if (into.querySelector('link[data-lab-css="viewers"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = HERE + 'viewers.css';
  link.dataset.labCss = 'viewers';
  into.appendChild(link);
}
