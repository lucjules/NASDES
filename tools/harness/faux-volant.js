'use strict';
/* Un faux volant à retour de force, pour les bancs (docs/VOLANT.md) : il remplace navigator.hid et navigator.getGamepads.
   C'est une masse qui tourne : elle obéit aux ordres de 7 octets que le jeu envoie, elle a son frottement, ses butées, et des mains (ou pas).
   Le jeu lit ensuite sa position comme sur un vrai volant. Ce qu'il ne prouve pas : qu'un vrai volant comprend ces ordres.
   window.__V : x (−1 à gauche, 1 à droite) · f (force reçue, + : gauche) · mains (cible, ou null : lâché) · sens (−1 : volant qui pousse à l'envers)
     branche, accord (déjà autorisé), panne ('ouvrir', 'envoyer', 'clic'), id, pid, ordres (journal), pas(dt) : fait tourner le volant */
module.exports = (o) => `(() => { const O = ${JSON.stringify(o || {})}, ec = {}, nb = [];
  const V = window.__V = Object.assign({ x: 0, v: 0, f: 0, mains: null, sens: 1, branche: true, accord: false, panne: '', id: 'G29 Driving Force Racing Wheel (Vendor: 046d Product: c24f)', pid: 0xc24f, ordres: [], ressort: true, demandes: 0, filtres: null, axes: [0, 0, 0, 0], boutons: [], hid: true }, O);
  V.pas = (dt) => { const n = Math.max(1, Math.round(dt / 0.002)), h = dt / n; for (let i = 0; i < n; i++) {
    let a = -V.f * V.sens * 9 - V.v * 1.2; if (V.ressort) a -= V.x * 6; if (V.mains != null) a += (V.mains - V.x) * 420 - V.v * 34;          // des mains : fermes, mais elles cèdent un peu
    V.v += a * h; const fr = 1.1 * h; V.v = Math.abs(V.v) < fr ? 0 : V.v - Math.sign(V.v) * fr; V.x += V.v * h; if (Math.abs(V.x) > 1) { V.x = Math.sign(V.x); V.v = 0; } } V.axes[0] = V.x; };
  for (let i = 0; i < 17; i++) nb.push({ pressed: false, value: 0 });
  Object.defineProperty(navigator, 'getGamepads', { value: () => (V.branche ? [{ id: V.id, index: 0, connected: true, mapping: '', buttons: nb, axes: V.axes }] : [null]), configurable: true });
  const dev = V.dev = { vendorId: 0x046d, get productId() { return V.pid; }, productName: 'Faux volant', opened: false, oublie: false,
    collections: [{ usagePage: 1, usage: 4, outputReports: [{ reportId: 0, items: [{ reportSize: 8, reportCount: 7 }] }], children: [] }],
    async open() { if (V.panne === 'ouvrir') throw new DOMException('Failed to open the device.', 'NotAllowedError'); this.opened = true; }, async close() { this.opened = false; }, async forget() { V.accord = false; this.oublie = true; },
    sendReport(id, b) { if (V.panne === 'envoyer' || !this.opened) return Promise.reject(new DOMException('Failed to write the report.', 'NotAllowedError')); const d = Array.from(new Uint8Array(b.buffer || b)); V.ordres.push([id, ...d]); if (V.ordres.length > 4000) V.ordres.splice(0, 2000);
      if (d[0] === 0x11 && d[1] === 0x08) V.f = (d[2] - 128) / 127; else if (d[0] === 0x13) V.f = 0; else if (d[0] === 0xf5) V.ressort = false; else if (d[0] === 0x14) V.ressort = true; else V.inconnu = d; return V.lent ? new Promise((r) => setTimeout(r, V.lent)) : Promise.resolve(); } };
  const hid = { addEventListener: (n, f) => { (ec[n] = ec[n] || []).push(f); }, async getDevices() { return V.accord && V.branche ? [dev] : []; },
    async requestDevice(q) { V.demandes++; V.filtres = q.filters; if (V.panne === 'clic' || !(navigator.userActivation && navigator.userActivation.isActive)) throw new DOMException('Must be handling a user gesture to show a permission request.', 'SecurityError'); if (V.refus) return []; V.accord = true; return [dev]; } };
  Object.defineProperty(navigator, 'hid', { value: V.hid ? hid : undefined, configurable: true });
  V.evt = (n) => { for (const f of ec[n] || []) f({ device: dev }); }; V.manette = (on) => { V.branche = on; const e = new Event(on ? 'gamepadconnected' : 'gamepaddisconnected'); e.gamepad = { id: V.id }; window.dispatchEvent(e); };
})();`;
