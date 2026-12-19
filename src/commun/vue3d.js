// VMC et tour — vue 3D : contexte, ressources communes, taille du dessin et gestes (mis en commun le 19/12/2026)
import RENDU from '../rendu.js';

const contexte = cv => cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });

/** Rendu, copeaux et jet d'arrosage ; null (avec un message dans `dro`) sans WebGL 2. */
function prepare(gl, dro) {
  if (!gl) { dro.textContent = 'Vue 3D indisponible : WebGL 2 absent.'; return null; }
  return { ctx: RENDU.init(gl), cop: new RENDU.Copeaux(gl), jet: new RENDU.Jet(gl) };
}

/** Ajuste la toile à sa taille affichée (écran haute densité jusqu'à 2) ; renvoie [W, H] ou null si elle est cachée. */
function taille(cv) {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H) return null;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  return [W, H];
}

/** Un doigt (ou la souris) tourne la caméra, deux doigts ou la molette zooment ; `pMin` : inclinaison la plus basse. */
function gestes(cv, cam, pMin, salir) {
  const pts = new Map(); let ec = 0;
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); ec = 0; });
  cv.addEventListener('pointermove', e => {
    const q = pts.get(e.pointerId); if (!q) return;
    if (pts.size === 1) { cam.y -= (e.clientX - q[0]) * .008; cam.p = Math.max(pMin, Math.min(1.57, cam.p + (e.clientY - q[1]) * .008)); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ec) cam.d = Math.max(.15, Math.min(4, cam.d * ec / n)); ec = n; }
    salir();
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { pts.delete(e.pointerId); ec = 0; });
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.d = Math.max(.15, Math.min(4, cam.d * Math.exp(e.deltaY * .001))); salir(); }, { passive: false });
}

/** Redessine quand la toile change de taille ; reconstruit tout si le navigateur rend le contexte WebGL perdu. */
function surveille(cv, salir, reconstruit) {
  new ResizeObserver(() => salir()).observe(cv);
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => reconstruit());
}

export { contexte, gestes, prepare, surveille, taille };
