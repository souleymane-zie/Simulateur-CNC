/* Effets sonores synthétisés (Web Audio), sans fichier son.
   SON.maj(e) à chaque image : e = { on, rpm, v (mm/min), coupe, arros, tourne, alarmes, outil }.
   Les navigateurs n'autorisent le son qu'après un geste : le contexte naît au premier toucher. */
const SON = (() => {
  let ctx = null, M = null, actif = true, V = {}, bruit = null, prec = { alarmes: 0, outil: null, tourne: false }, dernierCran = 0;
  try { actif = localStorage.getItem('simu-son') !== '0'; } catch {}
  const t0 = () => ctx.currentTime;
  const vers = (p, x, tc = .06) => p.setTargetAtTime(x, t0(), tc);
  function cree() {
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext; if (!AC) return false;
    ctx = new AC(); M = ctx.createGain(); M.gain.value = actif ? .6 : 0; M.connect(ctx.destination);
    bruit = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const gain = (dest = M) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(dest); return g; };
    const filtre = (type, f, q = .7, dest) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
    const souffle = dest => { const s = ctx.createBufferSource(); s.buffer = bruit; s.loop = true; s.loopStart = Math.random(); s.connect(dest); s.start(); return s; };
    const osc = (type, f, dest) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(); return o; };
    // Armoire électrique sous tension : léger ronflement de ventilateur
    V.armoire = gain(); souffle(filtre('lowpass', 260, .7, V.armoire));
    // Broche : moteur (dent de scie filtrée + harmonique) et souffle du ventilateur
    V.broche = gain(); V.bF = filtre('lowpass', 900, 1, V.broche); V.b1 = osc('sawtooth', 60, V.bF); V.b2 = osc('triangle', 120, V.bF);
    V.vent = gain(); V.vF = filtre('bandpass', 400, .8, V.vent); souffle(V.vF);
    // Axes : sifflement des servomoteurs et roulement des vis à billes
    V.axe = gain(); V.a1 = osc('sine', 300, V.axe); V.vis = gain(); souffle(filtre('lowpass', 350, .7, V.vis));
    // Coupe : bruit dans une bande qui suit la vitesse de broche
    V.coupe = gain(); V.cF = filtre('bandpass', 2500, 1.5, V.coupe); souffle(V.cF);
    // Arrosage : ruissellement
    V.arros = gain(); souffle(filtre('highpass', 1200, .5, filtre('lowpass', 5000, .5, V.arros)));
    return true;
  }
  function eveil() { if (!ctx && !cree()) return; if (ctx.state === 'suspended') ctx.resume(); }
  addEventListener('pointerdown', eveil, true); addEventListener('keydown', eveil, true);
  // Sons courts
  function rafale(duree, f, type, vol, q = 1) {
    if (!ctx || !actif) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bruit; b.type = type; b.frequency.value = f; b.Q.value = q;
    s.connect(b); b.connect(g); g.connect(M); g.gain.setValueAtTime(vol, t0()); g.gain.exponentialRampToValueAtTime(.0005, t0() + duree); s.start(t0(), Math.random()); s.stop(t0() + duree + .02);
  }
  function ton(f, debut, duree, vol, type = 'square', f2 = f) {
    if (!ctx || !actif) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = t0() + debut; o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + duree);
    o.connect(g); g.connect(M); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.setValueAtTime(vol, t + duree * .7); g.gain.linearRampToValueAtTime(0, t + duree); o.start(t); o.stop(t + duree + .02);
  }
  const clic = () => rafale(.025, 2600, 'highpass', .35);
  const cran = () => { const n = performance.now(); if (n - dernierCran < 25) return; dernierCran = n; rafale(.012, 4000, 'highpass', .18); };
  const bip = () => { [0, .22, .44].forEach(d => ton(1050, d, .14, .09)); };
  const urgence = () => { ton(110, 0, .18, .35, 'sine', 45); rafale(.12, 600, 'lowpass', .4); };
  const verrou = () => { ton(160, 0, .08, .3, 'sine', 70); rafale(.06, 900, 'lowpass', .35); };
  const pneumatique = () => { rafale(.45, 3000, 'bandpass', .25, .6); setTimeout(verrou, 380); };
  // Touches et sélecteurs : clic à l'appui
  addEventListener('pointerdown', e => { const c = /** @type {Element} */ (e.target); if (c.closest('#op button, #clav button, #soft button, #sLab span, #pan button, .kb')) { if (c.closest('#urg')) urgence(); else clic(); } }, true);
  function maj(e) {
    if (!ctx || ctx.state !== 'running') return;
    const on = actif && e.on, rpm = on ? e.rpm || 0 : 0, v = on ? Math.min(15000, e.v || 0) : 0;
    vers(V.armoire.gain, on ? .025 : 0, .3);
    if (rpm > 0) { const f = 55 + rpm / 28; vers(V.b1.frequency, f, .4); vers(V.b2.frequency, f * 2.01, .4); vers(V.bF.frequency, 500 + rpm / 6, .4); vers(V.vF.frequency, 300 + rpm / 10, .4); }
    vers(V.broche.gain, rpm > 0 ? .05 + Math.min(.07, rpm / 60000) : 0, .35); vers(V.vent.gain, rpm > 0 ? .03 + Math.min(.05, rpm / 80000) : 0, .4);
    const bouge = v > 1 || e.tourne;
    if (bouge) vers(V.a1.frequency, e.tourne ? 140 : 160 + v / 12, .05);
    vers(V.axe.gain, bouge ? .04 : 0, .04); vers(V.vis.gain, bouge ? .06 + Math.min(.06, v / 100000) : 0, .04);
    if (on && e.coupe && rpm > 0) { vers(V.cF.frequency, 1500 + rpm / 3, .05); vers(V.coupe.gain, .06 + .09 * Math.random(), .02); } else vers(V.coupe.gain, 0, .05);
    vers(V.arros.gain, on && e.arros ? .07 : 0, .2);
    if (e.alarmes > prec.alarmes && actif) bip();
    if (prec.tourne && !e.tourne) verrou();
    if (prec.outil !== null && e.outil !== prec.outil && !e.tourne && on) pneumatique();
    prec = { alarmes: e.alarmes, outil: e.outil, tourne: !!e.tourne };
  }
  function bascule() { actif = !actif; try { localStorage.setItem('simu-son', actif ? '1' : '0'); } catch {} eveil(); if (M) vers(M.gain, actif ? .6 : 0, .05); return actif; }
  return { maj, cran, bip, bascule, get actif() { return actif; } };
})();
export default SON;
