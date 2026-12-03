'use strict';
/* =====================================================================
   15r. CIRCUITS OVALIA 3 · 1re série (lot 6), côté jeu
   - tunnels : la lumière baisse quand la caméra entre dans un tunnel (et remonte en douceur à la sortie)
   - Hyper Max : le décor des nouveaux lieux ajoute des petits détails ; changer de niveau reconstruit le décor à la course suivante
   ===================================================================== */
{
  const G = Game;
  const st = G.setTrack;
  G.setTrack = function (id) {
    const mx = this.lookLevel() >= 4; WORLD_MAX = mx;
    if (mx !== !!this.worldMax) { this.worldMax = mx; this.worldLevel = null; }          // force la reconstruction du décor
    return st.apply(this, arguments);
  };
  const wl = G.weatherLook;
  G.weatherLook = function (dt) {
    wl.apply(this, arguments);
    if (!Feat.tun.length || !this.hemi) { this._tunK = 1; return; }
    if (this._wl === 0) { this._hemiB = this.hemi.intensity; this._sunB = this.sun.intensity; }          // intensités de base, recalculées toutes les 0,1 s
    if (this._hemiB == null) return;
    const cam = this.camera, q = this._tq || (this._tq = {}), p = this.player;
    let inT = false;
    if (cam) { Track.project(cam.position.x, cam.position.z, q, p && p.pj ? p.pj.s : undefined); inT = trackTunnel(q.s) && Math.abs(q.lat) < Track.HW + 8 && cam.position.y < Track.elevAt(q.s) + 7; }
    const k = this._tunK == null ? 1 : this._tunK, tg = inT ? 0.22 : 1;
    this._tunK = k + (tg - k) * Math.min(1, (dt || 0.016) * 5);
    this.hemi.intensity = this._hemiB * (0.35 + 0.65 * this._tunK); this.sun.intensity = this._sunB * this._tunK;
  };
}
