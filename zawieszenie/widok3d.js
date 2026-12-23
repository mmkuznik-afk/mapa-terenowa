// Zawieszenie CR-V II – widok 3D (three.js, licencja MIT, pliki w lib/).
// Własny kod. Pomysły (widok rozstrzelony, przekrój, izolacja części, ruch zawieszenia) wzorowane na projektach
// Suspension Lab i mc-pherson, bez kopiowania ich kodu (oba nie mają licencji).
// Model jest SCHEMATEM: wymiary przybliżone, w metrach. Oś x: na zewnątrz auta (lewa strona), y: w górę, z: do przodu auta.
import * as THREE from 'three';
import {OrbitControls} from './lib/OrbitControls.js';

const Z = window.ZAW;
const UP = new THREE.Vector3(0, 1, 0);
const v = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- materiały ---------- */
const DS = THREE.DoubleSide;
const mat = (c, m = .5, r = .5, x = {}) => new THREE.MeshStandardMaterial({color: c, metalness: m, roughness: r, side: DS, ...x});
const M = {
  stal: mat(0x9ca6b0, .75, .35), lak: mat(0x34383c, .35, .55), guma: mat(0x1c1d1f, 0, .9), gumaj: mat(0x3b3e41, 0, .85),
  ocynk: mat(0xd8d2bd, .8, .3), chrom: mat(0xf1f3f5, 1, .12), zel: mat(0x6f7275, .55, .7), sprez: mat(0x2f6fc0, .4, .35),
  ham: mat(0xc23a2c, .3, .45), klocek: mat(0x4a4038, .1, .9), tarcza: mat(0xb9bdc2, .85, .3), naped: mat(0x8b9096, .7, .4),
  oslona: mat(0x222325, 0, .8), opona: mat(0x232425, 0, .88), felga: mat(0xc9cdd2, .9, .25), amor: mat(0x2f3439, .5, .45),
  olej: mat(0xc99a2a, .1, .3), smar: mat(0x8a6d2e, .1, .6), kable: mat(0x2f56b0, .1, .6),
};
const MSTAT = new THREE.MeshStandardMaterial({color: 0xbfb8a6, metalness: .1, roughness: .8, transparent: true, opacity: .28, depthWrite: false, side: DS});
const MSTAT2 = mat(0x8e959c, .6, .45);

/* ---------- bryły pomocnicze ---------- */
const msh = (g, m) => new THREE.Mesh(g, m);
function naOsi(o, a, b) { o.position.copy(a); o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); return o; }
function walec(a, b, r1, m, r2 = r1, seg = 20) { const L = a.distanceTo(b), g = new THREE.CylinderGeometry(r2, r1, L, seg); g.translate(0, L / 2, 0); return naOsi(msh(g, m), a, b); }
function profil(a, b, pts, m, seg = 36) { const L = a.distanceTo(b); return naOsi(msh(new THREE.LatheGeometry(pts.map(([r, t]) => new THREE.Vector2(r, t * L)), seg), m), a, b); }
function rura(a, b, ro, ri, m, seg = 28) { return profil(a, b, [[ri, 0], [ro, 0], [ro, 1], [ri, 1], [ri, 0]], m, seg); }
function kula(p, r, m, seg = 16) { const o = msh(new THREE.SphereGeometry(r, seg, Math.round(seg * .7)), m); o.position.copy(p); return o; }
function skrz(p, sx, sy, sz, m) { const o = msh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.copy(p); return o; }
function belka(a, b, w, h, m) { const L = a.distanceTo(b), g = new THREE.BoxGeometry(w, L, h); g.translate(0, L / 2, 0); return naOsi(msh(g, m), a, b); }
function nakr(p, dir, s, h, m = M.ocynk) { const d = dir.clone().normalize(); const g = new THREE.Group();
  g.add(walec(p, p.clone().addScaledVector(d, h), s, m, s, 6)); g.add(rura(p.clone().addScaledVector(d, -h * .15), p, s * 1.15, s * .45, m, 20)); return g; }
function sruba(a, b, r, m = M.ocynk, zNak = true) { const g = new THREE.Group(), d = b.clone().sub(a).normalize();
  g.add(walec(a, b, r, M.stal, r, 12)); g.add(nakr(a.clone().addScaledVector(d, -r * 1.4), d, r * 1.75, r * 1.3, m));
  if (zNak) g.add(nakr(b.clone().addScaledVector(d, -r * 2.6), d, r * 1.7, r * 1.4, m)); return g; }
class Helisa extends THREE.Curve { constructor(R, L, n) { super(); this.R = R; this.L = L; this.n = n; }
  getPoint(t, o = new THREE.Vector3()) { const a = t * this.n * 2 * Math.PI, y = this.L * (t - .78 / (2 * Math.PI) * Math.sin(2 * Math.PI * t)); return o.set(this.R * Math.cos(a), y, this.R * Math.sin(a)); } }
function sprezyna(a, b, R, drut, zw, m = M.sprez) { const L = a.distanceTo(b); return naOsi(msh(new THREE.TubeGeometry(new Helisa(R, L, zw), Math.round(zw * 44), drut, 8, false), m), a, b); }
function harmonijka(a, b, r1, r2, n, m = M.oslona) { const pts = []; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), r = r1 + (r2 - r1) * t; pts.push([i % 2 ? r * .82 : r, t]); } pts.unshift([.002, 0]); pts.push([.002, 1]); return profil(a, b, pts, m, 24); }
function tuleja(p, dir, ro, L, ri = ro * .38) { const d = dir.clone().normalize(), a = p.clone().addScaledVector(d, -L / 2), b = p.clone().addScaledVector(d, L / 2), g = new THREE.Group();
  g.add(rura(a, b, ro, ro * .9, M.stal)); g.add(rura(a.clone().addScaledVector(d, .002), b.clone().addScaledVector(d, -.002), ro * .9, ri * 1.25, M.guma)); g.add(rura(a.clone().addScaledVector(d, -.004), b.clone().addScaledVector(d, .004), ri * 1.25, ri * .7, M.stal)); return g; }
function przegub(p, dir, rObud = .024, dlSw = .06) { // przegub kulowy: obudowa, kula, sworzeń, osłona
  const d = dir.clone().normalize(), g = new THREE.Group();
  const ob = msh(new THREE.SphereGeometry(rObud, 18, 12, 0, Math.PI * 2, 0, Math.PI * .62), M.lak); naOsi(ob, p, p.clone().addScaledVector(d, -1)); g.add(ob);
  g.add(kula(p, rObud * .62, M.chrom, 14));
  g.add(walec(p, p.clone().addScaledVector(d, dlSw), rObud * .32, M.stal, rObud * .26, 12));
  g.add(profil(p.clone().addScaledVector(d, rObud * .3), p.clone().addScaledVector(d, rObud * 1.4), [[.001, 0], [rObud * .95, 0], [rObud * .8, .5], [rObud * .45, 1], [.001, 1]], M.guma, 18));
  return g; }
function zawleczka(p, dir) { const o = msh(new THREE.TorusGeometry(.006, .0013, 6, 14, Math.PI * 1.4), M.smar); o.position.copy(p); o.quaternion.setFromUnitVectors(v(0, 0, 1), dir.clone().normalize()); return o; }
function plyta(punkty, y, t, m) { // płaska blacha w poziomie: punkty [x,z]
  const s = new THREE.Shape(punkty.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, {depth: t, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 2}); g.rotateX(-Math.PI / 2); g.translate(0, y - t / 2, 0); return msh(g, m); }
const grupa = (...o) => { const g = new THREE.Group(); o.flat().forEach(x => x && g.add(x)); return g; };

/* ---------- elementy wspólne przodu i tyłu (oś koła wzdłuż x, środek koła W) ---------- */
const WY = .33;
const naKole = (x, r, kat) => v(x, WY + r * Math.cos(kat), r * Math.sin(kat));
function kolo() { const a = v(.668, WY, 0), b = v(.888, WY, 0), g = new THREE.Group();
  g.add(profil(a, b, [[.205, 0], [.29, .01], [.322, .05], [.333, .14], [.335, .5], [.333, .86], [.322, .95], [.29, .99], [.205, 1], [.212, .96], [.29, .95], [.316, .86], [.318, .5], [.316, .14], [.29, .05], [.212, .04], [.205, 0]], M.opona, 56));
  for (const x of [.72, .76, .80, .84]) { const t = msh(new THREE.TorusGeometry(.334, .0035, 6, 56), M.guma); t.rotation.y = Math.PI / 2; t.position.set(x, WY, 0); g.add(t); }
  g.add(profil(a, b, [[.196, 0], [.209, 0], [.212, .02], [.2, .06], [.19, .12], [.188, .7], [.2, .94], [.212, .98], [.209, 1], [.196, 1], [.18, .7], [.18, .12], [.196, 0]], M.felga, 56));
  g.add(rura(v(.662, WY, 0), v(.674, WY, 0), .182, .033, M.felga, 48));
  for (let i = 0; i < 5; i++) { const k = i * 2 * Math.PI / 5 + .3; g.add(belka(naKole(.676, .07, k), naKole(.69, .18, k), .03, .012, M.felga)); }
  for (let i = 0; i < 5; i++) g.add(nakr(naKole(.674, .057, i * 2 * Math.PI / 5), v(1, 0, 0), .011, .018));
  return g; }
function tarcza() { const g = new THREE.Group();
  g.add(rura(v(.630, WY, 0), v(.638, WY, 0), .141, .086, M.tarcza, 56)); g.add(rura(v(.648, WY, 0), v(.656, WY, 0), .141, .086, M.tarcza, 56));
  for (let i = 0; i < 36; i++) { const k = i * Math.PI / 18; g.add(belka(naKole(.643, .09, k), naKole(.643, .138, k), .009, .003, M.zel)); }
  g.add(rura(v(.607, WY, 0), v(.612, WY, 0), .086, .036, M.tarcza, 40)); g.add(rura(v(.612, WY, 0), v(.630, WY, 0), .086, .081, M.tarcza, 40));
  return g; }
const KAT_ZAC = -.96; // zacisk z tyłu u góry tarczy
function zacisk() { const g = new THREE.Group(), w = new THREE.Group(); w.position.set(0, WY, 0); w.rotation.x = KAT_ZAC;
  const L = (x, r, z = 0) => v(x, r, z);
  w.add(skrz(L(.672, .125), .026, .05, .085, M.ham)); w.add(skrz(L(.645, .153), .078, .018, .075, M.ham));
  w.add(rura(L(.598, .123), L(.628, .123), .033, .027, M.ham)); w.add(walec(L(.596, .123), L(.601, .123), .033, M.ham));
  w.add(walec(L(.606, .123), L(.629, .123), .026, M.chrom));
  w.add(skrz(L(.6345, .118), .008, .046, .085, M.klocek)); w.add(skrz(L(.6515, .118), .008, .046, .085, M.klocek));
  w.add(skrz(L(.6295, .118), .003, .05, .09, M.stal)); w.add(skrz(L(.6565, .118), .003, .05, .09, M.stal));
  w.add(skrz(L(.611, .1), .02, .022, .15, M.lak));
  for (const z of [-.065, .065]) { w.add(walec(L(.592, .1, z), L(.618, .1, z), .007, M.stal)); w.add(harmonijka(L(.598, .1, z), L(.612, .1, z), .01, .01, 2, M.guma)); }
  w.add(walec(L(.6, .148, .025), L(.6, .166, .025), .004, M.ocynk)); w.add(nakr(L(.6, .15, .025), v(0, 1, 0), .006, .005));
  g.add(w); return g; }
const BANJO = (() => { const c = Math.cos(KAT_ZAC), s = Math.sin(KAT_ZAC), y = .14, z = -.02; return v(.598, WY + y * c - z * s, y * s + z * c); })();
function piasta() { const g = new THREE.Group();
  g.add(rura(v(.595, WY, 0), v(.607, WY, 0), .072, .019, M.stal, 40));
  for (let i = 0; i < 5; i++) g.add(walec(naKole(.59, .057, i * 2 * Math.PI / 5), naKole(.668, .057, i * 2 * Math.PI / 5), .006, M.ocynk, .006, 10));
  g.add(rura(v(.54, WY, 0), v(.6, WY, 0), .019, .013, M.stal)); return g; }
function lozysko() { const g = new THREE.Group();
  g.add(rura(v(.545, WY, 0), v(.59, WY, 0), .043, .037, M.chrom, 36)); g.add(rura(v(.545, WY, 0), v(.59, WY, 0), .025, .0195, M.chrom, 36));
  for (const x of [.556, .579]) for (let i = 0; i < 11; i++) g.add(kula(naKole(x, .031, i * 2 * Math.PI / 11), .0055, M.stal, 10));
  return g; }
const pierscien = () => rura(v(.538, WY, 0), v(.542, WY, 0), .047, .040, M.lak, 32);
const nakPol = () => grupa(rura(v(.607, WY, 0), v(.611, WY, 0), .03, .012, M.ocynk), nakr(v(.611, WY, 0), v(1, 0, 0), .024, .016));
function polos(x0) { const g = new THREE.Group();
  g.add(rura(v(x0, WY, 0), v(x0 + .075, WY, 0), .05, .044, M.naped)); g.add(walec(v(x0 - .02, WY, 0), v(x0, WY, 0), .03, M.naped));
  for (let i = 0; i < 3; i++) g.add(kula(naKole(x0 + .045, .03, i * 2 * Math.PI / 3), .014, M.chrom, 10));
  g.add(harmonijka(v(x0 + .072, WY, 0), v(x0 + .16, WY, 0), .046, .02, 5));
  g.add(walec(v(x0 + .15, WY, 0), v(.41, WY, 0), .0145, M.naped, .0145, 16));
  g.add(harmonijka(v(.4, WY, 0), v(.49, WY, 0), .02, .046, 5));
  g.add(profil(v(.485, WY, 0), v(.545, WY, 0), [[.03, 0], [.046, .15], [.05, .45], [.04, .85], [.022, 1], [.02, 1], [.036, .8], [.044, .45], [.04, .15], [.026, 0]], M.naped, 32));
  for (let i = 0; i < 6; i++) g.add(kula(naKole(.515, .028, i * Math.PI / 3), .009, M.chrom, 10));
  g.add(walec(v(.54, WY, 0), v(.612, WY, 0), .0125, M.naped, .0125, 14)); return g; }
function obudowaLozyska() { return rura(v(.54, WY, 0), v(.595, WY, 0), .076, .043, M.zel, 36); }

/* ---------- PRZÓD ---------- */
const Sb = v(.53, .56, 0), St = v(.45, 1.10, .02), OSK = St.clone().sub(Sb).normalize(), DLK = Sb.distanceTo(St);
const A = t => Sb.clone().addScaledVector(OSK, t * DLK);
const HB = A(.35).add(v(0, 0, -.036));
const P3 = {
  kam: {kier: v(1.08, .5, 1.3), cel: v(.36, .52, 0), odl: 2.25},
  tlo() { const g = new THREE.Group();
    g.add(skrz(v(.43, 1.085, .02), .34, .014, .32, MSTAT));
    g.add(skrz(v(.06, .23, -.07), .32, .07, .55, MSTAT));
    g.add(walec(v(-.12, .40, -.14), v(.1, .40, -.14), .03, MSTAT2)); g.add(walec(v(.1, .40, -.14), v(.36, .40, -.14), .009, MSTAT2));
    g.add(harmonijka(v(.09, .40, -.14), v(.17, .40, -.14), .022, .014, 5));
    g.add(skrz(v(-.08, .34, .02), .14, .2, .26, MSTAT));
    g.add(skrz(v(.05, .1, -.05), .03, .035, .04, MSTAT2));
    return g; },
  cz: {
    kolo: {b: kolo, ex: [.5, 0, 0], lab: [.78, .66, 0]},
    nakPol: {b: nakPol, ex: [.32, .12, .06], lab: [.62, WY, 0]},
    zacisk: {b: zacisk, ex: [.1, .32, -.12], lab: [.66, .45, -.11]},
    tarcza: {b: tarcza, ex: [.36, 0, 0], lab: [.65, .47, .06]},
    przewod: {b() { const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([HB, HB.clone().add(v(.04, -.05, -.05)), v(.6, .5, -.15), BANJO]), 40, .0045, 8), M.guma));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([HB.clone().add(v(0, -.01, 0)), v(.5, .62, -.07), v(.53, .48, -.08), v(.553, .40, -.068)]), 30, .002, 6), M.kable));
        g.add(skrz(HB, .016, .02, .012, M.stal)); g.add(walec(v(.548, .40, -.068), v(.56, .39, -.068), .006, M.gumaj));
        return g; }, ex: [0, .15, -.25], lab: [.51, .75, -.04]},
    lacznik: {b() { const a = v(.38, .225, .06), b = v(.38, .11, .06);
        return grupa(walec(a, b, .006, M.stal), przegub(a, v(0, -1, 0), .012, .02), przegub(b, v(0, 1, 0), .012, .02), nakr(a.clone().add(v(0, .008, 0)), UP, .007, .007), nakr(b.clone().add(v(0, -.016, 0)), UP, .007, .007)); },
      ex: [0, -.2, -.08], lab: [.38, .17, .06]},
    koncowka: {b() { const p = v(.5, .405, -.14);
        return grupa(walec(v(.36, .40, -.14), v(.47, .40, -.14), .011, M.stal), nakr(v(.38, .40, -.14), v(1, 0, 0), .013, .01), przegub(p, UP, .02, .05),
          nakr(v(.5, .445, -.14), UP, .011, .01), zawleczka(v(.5, .462, -.14), v(1, 0, 0))); }, ex: [-.12, 0, -.12], lab: [.43, .40, -.14]},
    nakSworz: {b: () => grupa(nakr(v(.56, .185, 0), v(0, -1, 0), .012, .012), zawleczka(v(.56, .168, 0), v(0, 0, 1))), ex: [0, -.15, 0], lab: [.56, .17, 0]},
    sruby: {b: () => grupa(sruba(Sb.clone().add(v(0, -.025, .045)), Sb.clone().add(v(0, -.025, -.05)), .0065), sruba(Sb.clone().add(v(0, -.085, .045)), Sb.clone().add(v(0, -.085, -.05)), .0065)),
      ex: [0, 0, .25], lab: [.53, .53, .05]},
    zwrotnica: {b() { const g = new THREE.Group();
        g.add(obudowaLozyska()); g.add(skrz(v(.532, .515, 0), .034, .17, .04, M.zel));
        g.add(walec(v(.55, .38, 0), v(.532, .45, 0), .028, M.zel)); g.add(walec(v(.555, .29, 0), v(.56, .24, 0), .026, M.zel, .022));
        g.add(walec(v(.55, .35, -.03), v(.5, .425, -.14), .016, M.zel)); g.add(rura(v(.5, .41, -.14), v(.5, .44, -.14), .02, .008, M.zel));
        for (const [p, q] of [[v(.57, .39, -.05), v(.605, .43, -.075)], [v(.57, .3, -.07), v(.605, .33, -.145)]]) g.add(walec(p, q, .011, M.zel));
        g.add(przegub(v(.56, .235, 0), v(0, -1, 0), .025, .06));
        return g; }, ex: [.32, -.1, -.34], lab: [.55, .27, .03]},
    piasta: {b: piasta, ex: [.22, 0, 0], lab: [.6, .4, 0], par: 'zwrotnica'},
    lozysko: {b: lozysko, ex: [-.18, 0, 0], lab: [.57, .37, 0], par: 'zwrotnica'},
    pierscien: {b: pierscien, ex: [-.28, .03, 0], lab: [.54, .38, 0], par: 'zwrotnica'},
    polos: {b: () => polos(.05), ex: [-.05, -.24, -.32], lab: [.27, .345, 0]},
    nakGorne: {b() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const k = i * 2.094 + .5; g.add(nakr(v(.45 + .05 * Math.cos(k), 1.093, .02 + .05 * Math.sin(k)), UP, .009, .009)); } return g; },
      ex: [0, .18, 0], lab: [.5, 1.1, .02]},
    mocGorne: {b() { const g = new THREE.Group(), a = A(.905), b = A(.975);
        g.add(profil(a, b, [[.02, 0], [.07, 0], [.072, .3], [.058, 1], [.02, 1]], M.gumaj, 36)); g.add(rura(b, A(.985), .074, .02, M.lak, 36));
        for (let i = 0; i < 3; i++) { const k = i * 2.094 + .5; const p = v(.45 + .05 * Math.cos(k), 1.07, .02 + .05 * Math.sin(k)); g.add(walec(p, p.clone().add(v(0, .04, 0)), .004, M.stal, .004, 8)); }
        return g; }, ex: [0, 0, 0], lab: [.39, 1.06, .02], par: 'amort'},
    nakTlocz: {b: () => nakr(A(.995), OSK, .011, .01), ex: [0, 0, 0], lab: [.45, 1.105, .02], par: 'amort'},
    gniazdo: {b: () => grupa(profil(A(.855), A(.885), [[.02, 0], [.088, 0], [.09, .6], [.06, 1], [.02, 1]], M.lak, 40), rura(A(.848), A(.856), .08, .03, M.guma, 36)),
      ex: [0, 0, 0], lab: [.39, 1.02, .02], par: 'amort'},
    sprezyna: {b: () => sprezyna(A(.35), A(.85), .072, .0065, 5.5), ex: [0, 0, 0], lab: [.56, .85, .02], par: 'amort'},
    oslona: {b: () => grupa(harmonijka(A(.56), A(.79), .028, .032, 9), walec(A(.79), A(.84), .021, M.guma, .016)), ex: [0, 0, 0], lab: [.47, .9, .05], par: 'amort'},
    amort: {b() { const g = new THREE.Group(), kor = new THREE.Group(), tl = new THREE.Group();
        kor.add(rura(A(0), A(.55), .027, .024, M.amor, 28)); kor.add(rura(A(.02), A(.53), .02, .018, M.stal, 24));
        kor.add(walec(A(.02), A(.06), .02, M.zel)); kor.add(walec(A(.06), A(.45), .0175, M.olej, .0175, 16));
        kor.add(profil(A(.31), A(.345), [[.026, 0], [.03, 0], [.086, .7], [.088, 1], [.026, 1]], M.lak, 40));
        for (const z of [-.028, .028]) kor.add(belka(A(-.16).add(v(0, 0, z)), A(.02).add(v(0, 0, z)), .07, .006, M.lak));
        kor.add(skrz(A(-.01), .06, .01, .062, M.lak));
        tl.add(walec(A(.42), A(1.0), .011, M.chrom, .011, 16)); tl.add(walec(A(.43), A(.46), .0178, M.ocynk));
        g.add(kor, tl); g.userData.korpus = kor; return g; },
      ex: [-.16, -.32, .12], lab: [.51, .7, .04]},
    wahacz: {b() { const g = new THREE.Group();
        g.add(plyta([[.12, .1], [.2, .03], [.52, .035], [.585, .02], [.585, -.03], [.5, -.05], [.3, -.12], [.24, -.27], [.18, -.25], [.2, -.1], [.12, .06]], .22, .014, M.lak));
        g.add(tuleja(v(.12, .22, .12), v(0, 0, 1), .028, .06)); g.add(tuleja(v(.21, .22, -.26), UP, .036, .045));
        g.add(plyta([[.15, -.22], [.27, -.22], [.27, -.3], [.15, -.3]], .248, .006, M.lak));
        g.add(rura(v(.56, .2, 0), v(.56, .235, 0), .03, .014, M.lak));
        return g; }, ex: [0, -.22, -.2], lab: [.35, .23, -.06]},
    srubaWah: {b: () => sruba(v(.12, .22, .165), v(.12, .22, .07), .007), ex: [0, 0, .3], lab: [.12, .22, .16]},
    stab: {b() { const k = new THREE.CatmullRomCurve3([v(-.15, .1, -.05), v(.18, .1, -.05), v(.32, .105, .02), v(.38, .11, .06)]);
        return grupa(new THREE.Mesh(new THREE.TubeGeometry(k, 40, .011, 10), M.lak), rura(v(.03, .1, -.05), v(.07, .1, -.05), .02, .011, M.guma)); },
      ex: [0, -.18, -.2], lab: [.15, .1, -.05]},
  },
  m3: {sworzen: {wahacz: [0, -.05, 0]}},
  ugiecie: {sztywne: ['kolo', 'nakPol', 'zacisk', 'tarcza', 'zwrotnica', 'piasta', 'lozysko', 'pierscien', 'sruby', 'nakSworz', 'koncowka'],
    pol: ['przewod'], korpus: 'amort', sprez: {id: 'sprezyna', gora: A(.85), dl: A(.85).y - A(.35).y},
    obr: [{id: 'wahacz', os: [v(.12, .22, .12), v(.21, .22, -.26)], p: v(.56, .22, 0)}, {id: 'polos', os: [v(.09, WY, -.1), v(.09, WY, .1)], p: v(.6, WY, 0)}],
    przes: {lacznik: .6}},
};
const LEWO = v(-.79, 0, .62);
P3.skret = {os: [v(.56, .22, 0), A(1)], cz: ['kolo', 'nakPol', 'zacisk', 'tarcza', 'zwrotnica', 'piasta', 'lozysko', 'pierscien', 'sruby', 'przewod', 'amort', 'sprezyna', 'oslona', 'gniazdo', 'nakTlocz'],
  drazek: {id: 'koncowka', p: v(.5, .425, -.14)}};
P3.obrot = {os: [v(0, WY, 0), v(1, WY, 0)], cz: ['kolo', 'nakPol', 'tarcza', 'piasta', 'polos']};
const rozb = {oslona: [.08, .1], sprezyna: [.17, .02], gniazdo: [.15, .27], mocGorne: [.18, .36], nakTlocz: [.2, .44]};
P3.m3.rozbiorka = Object.fromEntries(Object.entries(rozb).map(([id, [s, y]]) => [id, LEWO.clone().multiplyScalar(s).add(v(0, y, 0)).toArray()]));
P3.m3.sworzen = {wahacz: [0, -.05, 0]};

/* ---------- TYŁ ---------- */
const AmB = v(.52, .24, -.09), AmT = v(.44, .79, -.12), OSA = AmT.clone().sub(AmB).normalize(), DLA = AmB.distanceTo(AmT);
const B = t => AmB.clone().addScaledVector(OSA, t * DLA);
const T3 = {
  kam: {kier: v(1.08, .5, -1.3), cel: v(.36, .45, 0), odl: 2.1},
  tlo() { const g = new THREE.Group();
    g.add(skrz(v(.33, .575, 0), .3, .014, .3, MSTAT)); g.add(skrz(v(.44, .8, -.12), .2, .014, .2, MSTAT));
    g.add(skrz(v(.04, .56, 0), .3, .07, .16, MSTAT)); g.add(skrz(v(.0, .2, 0), .26, .07, .2, MSTAT));
    g.add(skrz(v(.42, .36, .62), .08, .12, .08, MSTAT)); g.add(skrz(v(.03, .07, .1), .03, .035, .04, MSTAT2));
    if (Z.stan().w4) g.add(skrz(v(-.08, WY, 0), .18, .2, .22, MSTAT));
    return g; },
  cz: {
    kolo: {b: kolo, ex: [.5, 0, 0], lab: [.78, .66, 0]},
    nakPol: {b: nakPol, ex: [.32, .12, 0], lab: [.62, WY, 0]},
    zacisk: {b: zacisk, ex: [.1, .32, .05], lab: [.66, .45, -.11]},
    tarcza: {b: tarcza, ex: [.36, 0, 0], lab: [.65, .47, -.06]},
    przewod: {b() { const h = v(.44, .52, -.16), g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([h, v(.52, .5, -.17), v(.59, .46, -.15), BANJO]), 30, .0045, 8), M.guma));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([h, v(.5, .45, -.1), v(.553, .40, -.068)]), 24, .002, 6), M.kable));
        g.add(skrz(h, .016, .02, .012, M.stal)); g.add(walec(v(.548, .40, -.068), v(.56, .39, -.068), .006, M.gumaj)); return g; }, ex: [0, .15, .12], lab: [.47, .52, -.16]},
    lacznik: {b() { const a = v(.3, .215, .05), b = v(.3, .125, .07);
        return grupa(walec(a, b, .006, M.stal), przegub(a, v(0, -1, 0), .012, .02), przegub(b, v(0, 1, 0), .012, .02)); }, ex: [0, -.2, .05], lab: [.3, .17, .06]},
    nakAm: {b: () => grupa(nakr(v(.42, .808, -.12), UP, .008, .008), nakr(v(.46, .808, -.12), UP, .008, .008)), ex: [0, .15, 0], lab: [.44, .81, -.12]},
    mocAm: {b: () => grupa(profil(B(.93), B(.985), [[.012, 0], [.045, 0], [.047, .5], [.04, 1], [.012, 1]], M.gumaj, 30), walec(v(.42, .79, -.12), v(.42, .81, -.12), .004, M.stal), walec(v(.46, .79, -.12), v(.46, .81, -.12), .004, M.stal)),
      ex: [0, 0, 0], lab: [.44, .77, -.12], par: 'amort'},
    amort: {b() { const g = new THREE.Group(), kor = new THREE.Group(), tl = new THREE.Group();
        kor.add(rura(B(.04), B(.6), .025, .022, M.amor)); kor.add(rura(B(.06), B(.58), .018, .016, M.stal)); kor.add(walec(B(.08), B(.5), .0155, M.olej, .0155, 14));
        kor.add(tuleja(AmB, v(0, 0, 1), .018, .035));
        tl.add(walec(B(.48), B(.97), .01, M.chrom, .01, 14)); tl.add(walec(B(.49), B(.52), .016, M.ocynk)); tl.add(harmonijka(B(.6), B(.85), .024, .026, 8));
        g.add(kor, tl); g.userData.korpus = kor; return g; }, ex: [-.05, .02, .48], lab: [.49, .5, -.1]},
    srubaAm: {b: () => sruba(AmB.clone().add(v(0, 0, -.035)), AmB.clone().add(v(0, 0, .035)), .006), ex: [0, 0, -.14], lab: [.52, .24, -.13]},
    sprezyna: {b: () => sprezyna(v(.32, .24, 0), v(.32, .56, 0), .06, .0075, 6), ex: [0, -.04, .5], lab: [.32, .42, -.06]},
    podkl: {b: () => rura(v(.32, .558, 0), v(.32, .568, 0), .068, .02, M.guma, 32), ex: [0, 0, 0], lab: [.32, .565, -.06], par: 'sprezyna'},
    wahGorny: {b: () => grupa(belka(v(.18, .55, 0), v(.53, .52, 0), .022, .03, M.lak), tuleja(v(.18, .55, 0), v(0, 0, 1), .024, .05), tuleja(v(.53, .52, 0), v(0, 0, 1), .018, .04)),
      ex: [0, .24, .18], lab: [.35, .54, 0]},
    srubyWG: {b: () => grupa(sruba(v(.18, .55, -.04), v(.18, .55, .045), .007), sruba(v(.53, .52, -.035), v(.53, .52, .04), .006)), ex: [0, .12, .1], lab: [.18, .55, -.04]},
    wahDolny: {b: () => grupa(plyta([[.1, .035], [.55, .03], [.55, -.03], [.1, -.035]], .21, .012, M.lak), profil(v(.32, .215, 0), v(.32, .24, 0), [[.02, 0], [.07, 0], [.072, 1], [.064, 1], [.02, .3]], M.lak, 36),
        tuleja(v(.1, .21, 0), v(0, 0, 1), .028, .06), tuleja(v(.55, .215, 0), v(0, 0, 1), .02, .045)), ex: [0, -.22, .18], lab: [.22, .21, -.04]},
    srubaWD1: {b: () => sruba(v(.1, .21, -.045), v(.1, .21, .045), .008), ex: [0, 0, -.14], lab: [.1, .21, -.05]},
    srubaWD2: {b: () => sruba(v(.55, .215, -.035), v(.55, .215, .035), .0065), ex: [0, 0, -.14], lab: [.55, .215, -.04]},
    zwrotnica: {b: () => grupa(obudowaLozyska(), walec(v(.55, .38, 0), v(.53, .52, 0), .026, M.zel), walec(v(.55, .28, 0), v(.55, .215, 0), .024, M.zel),
        walec(v(.55, .3, -.03), AmB, .018, M.zel), walec(v(.56, .32, .03), v(.54, .3, .08), .02, M.zel),
        walec(v(.57, .39, -.05), v(.605, .43, -.075), .011, M.zel), walec(v(.57, .3, -.07), v(.605, .33, -.145), .011, M.zel)),
      ex: [.3, -.06, .36], lab: [.55, .27, -.03]},
    wahWzd: {b: () => grupa(belka(v(.54, .3, .08), v(.43, .36, .6), .016, .05, M.lak), tuleja(v(.43, .36, .6), v(1, 0, 0), .03, .05)), ex: [-.05, 0, .35], lab: [.49, .33, .34]},
    srubaWzd: {b: () => sruba(v(.515, .3, .08), v(.57, .3, .08), .0065), ex: [.15, 0, 0], lab: [.54, .3, .08]},
    piasta: {b: () => grupa(piasta(), lozysko()), ex: [.22, 0, 0], lab: [.6, .4, 0], par: 'zwrotnica'},
    polos: {b: () => polos(.02), ex: [0, -.22, .32], lab: [.25, .345, 0], w4: 1},
    stab: {b: () => grupa(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-.15, .11, .1), v(.2, .11, .1), v(.3, .125, .07)]), 30, .009, 10), M.lak), rura(v(.01, .11, .1), v(.05, .11, .1), .018, .009, M.guma)),
      ex: [0, -.18, .18], lab: [.12, .11, .1]},
  },
  m3: {sprezyna: {wahDolny: [0, -.07, 0]}},
  ugiecie: {sztywne: ['kolo', 'nakPol', 'zacisk', 'tarcza', 'zwrotnica', 'piasta', 'srubaWD2', 'srubaWzd', 'srubaAm'], pol: ['przewod'], korpus: 'amort',
    sprez: {id: 'sprezyna', gora: v(.32, .56, 0), dl: .32, wsp: .49},
    obr: [{id: 'wahGorny', os: [v(.18, .55, -.1), v(.18, .55, .1)], p: v(.53, .52, 0)}, {id: 'wahDolny', os: [v(.1, .21, -.1), v(.1, .21, .1)], p: v(.55, .215, 0)},
      {id: 'wahWzd', os: [v(.3, .36, .6), v(.6, .36, .6)], p: v(.54, .3, .08)}, {id: 'polos', os: [v(.06, WY, -.1), v(.06, WY, .1)], p: v(.6, WY, 0)}],
    przes: {lacznik: .5}},
};

T3.obrot = {os: [v(0, WY, 0), v(1, WY, 0)], cz: ['kolo', 'nakPol', 'tarcza', 'piasta', 'polos']};

/* ---------- scena ---------- */
const kont = document.getElementById('widok3d'), cv = document.getElementById('c3d'), etyk = document.getElementById('etyk3d');
let renderer;
try { renderer = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true}); }
catch (e) { Z.bez3d && Z.bez3d(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.localClippingEnabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scena = new THREE.Scene();
scena.add(new THREE.HemisphereLight(0xffffff, 0x5a5448, 1.6));
const sw1 = new THREE.DirectionalLight(0xffffff, 2.2); sw1.position.set(2, 3, 2); scena.add(sw1);
const sw2 = new THREE.DirectionalLight(0xffffff, .9); sw2.position.set(-1.5, 1.5, -2); scena.add(sw2);
const podl = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshStandardMaterial({color: 0x9c968a, roughness: 1, transparent: true, opacity: .35}));
podl.rotation.x = -Math.PI / 2; podl.position.set(.4, -.001, 0); scena.add(podl);
const siatka = new THREE.GridHelper(2.4, 24, 0x8a8478, 0x8a8478); siatka.material.transparent = true; siatka.material.opacity = .25; siatka.position.set(.4, 0, 0); scena.add(siatka);
const kamera = new THREE.PerspectiveCamera(40, 1, .02, 20);
const ster = new OrbitControls(kamera, cv);
ster.enableDamping = true; ster.dampingFactor = .12; ster.minDistance = .25; ster.maxDistance = 4.5; ster.maxPolarAngle = Math.PI * .92;
ster.addEventListener('change', () => potrzeba());
const przekroj = new THREE.Plane(v(0, 0, -1), 0);

let D = null, korzen = null, czesci = {}, bazaUg = 0, nrRys = 0, aktywny = false;
const stan3 = {przek: false, izol: false, ug: 0, anim: null, t: 0};

function zbuduj() {
  const s = Z.stan(); D = s.os === 'P' ? P3 : T3;
  if (korzen) { scena.remove(korzen); korzen.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== MSTAT && o.material !== MSTAT2 && !Object.values(M).includes(o.material)) o.material.dispose(); }); }
  korzen = new THREE.Group(); czesci = {};
  korzen.add(D.tlo());
  for (const id in D.cz) { const d = D.cz[id]; if (d.w4 && !s.w4) continue;
    const root = new THREE.Group(), ruch = new THREE.Group(), wyn = d.b(), geo = new THREE.Group();
    geo.add(wyn); geo.userData.korpus = wyn.userData.korpus;
    ruch.add(geo); root.add(ruch); root.userData = {id, ruch, geo, cel: v(0, 0, 0)};
    geo.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.userData.id = id; o.userData.mat0 = {e: o.material.emissive.getHex()}; } });
    korzen.add(root); czesci[id] = root; }
  scena.add(korzen);
  przekroj.normal.set(0, 0, D === P3 ? -1 : 1);
  ustawPrzekroj(); widokStartowy(); odswiez(true);
}
function widokStartowy() { const asp = kamera.aspect || 1, k = D.kam.odl * Math.max(1, Math.pow(.95 / asp, .75));
  kamera.position.copy(D.kam.cel).addScaledVector(D.kam.kier.clone().normalize(), k); ster.target.copy(D.kam.cel); ster.update(); potrzeba(); }

// przesunięcia części po k krokach: część zdejmowana w kroku jedzie wzdłuż swojego wektora,
// część zamocowana na innej (par) jedzie z nią, dopóki sama nie zostanie zdjęta
function cele(kroki, k) { const s = Z.stan(), defs = Z.czesci2d(), poz = {}, zdj = {};
  for (const id in czesci) poz[id] = v(0, 0, 0);
  for (let i = 0; i < k; i++) { const st = kroki[i], m3 = (D.m3 && D.m3[st.id]) || {}, ruchy = {};
    for (const id of st.cz) if (D.cz[id]) ruchy[id] = m3[id] || D.cz[id].ex;
    for (const id in m3) ruchy[id] = m3[id];
    for (const id in czesci) { let m = ruchy[id]; const par = (D.cz[id] && D.cz[id].par) || (defs[id] && defs[id].par); if (!m && par && !zdj[id]) m = ruchy[par]; if (m) poz[id].add(v(...m)); }
    for (const id of st.cz) zdj[id] = true; }
  return {poz, zdj}; }

function odswiez(natych) {
  if (!D || !aktywny) return;
  const s = Z.stan(), {poz, zdj} = cele(s.kroki, s.k), akt = new Set(s.pods || (s.ostatni ? s.ostatni.cz : []));
  for (const id in czesci) { const r = czesci[id]; r.userData.cel.copy(poz[id]); if (natych) r.position.copy(poz[id]);
    const zd = !!zdj[id], wyb = s.wybrana === id, ak = akt.has(id), duch = (zd && !ak) || (stan3.izol && s.wybrana && !wyb);
    r.visible = !(zd && s.ukryj && !ak);
    r.userData.geo.traverse(o => { if (!o.isMesh) return; const m = o.material;
      m.transparent = duch; m.opacity = duch ? (stan3.izol && s.wybrana && !wyb ? .07 : .2) : 1; m.depthWrite = !duch;
      m.emissive.setHex(wyb ? 0x08387a : ak ? 0x6a2c00 : o.userData.mat0.e); m.needsUpdate = true; }); }
  const zl = s.k === 0 && !stan3.anim; document.getElementById('ug3d').disabled = !zl; if (!zl && stan3.ug) { stan3.ug = 0; document.getElementById('ug3d').value = 0; }
  zastosujRuch(); etykiety(); potrzeba();
}

/* ---------- ugięcie zawieszenia (tylko po złożeniu) ---------- */
function zerujRuch() { for (const id in czesci) { const r = czesci[id].userData.ruch; r.position.set(0, 0, 0); r.quaternion.identity(); r.scale.set(1, 1, 1);
    r.children[0].position.set(0, 0, 0); const k = r.children[0].userData.korpus; if (k) k.position.set(0, 0, 0); } }
function obrocWokol(id, p1, p2, kat) { const c = czesci[id]; if (!c) return; const os = p2.clone().sub(p1).normalize(), r = c.userData.ruch;
  r.position.copy(p1); r.quaternion.setFromAxisAngle(os, kat); r.children[0].position.copy(p1).negate(); }
function skrec(kat) { const S = D.skret; if (!S) return; const [p1, p2] = S.os;
  for (const id of S.cz) obrocWokol(id, p1, p2, kat);
  const d = czesci[S.drazek.id]; if (d) { const q = new THREE.Quaternion().setFromAxisAngle(p2.clone().sub(p1).normalize(), kat);
    const nowy = S.drazek.p.clone().sub(p1).applyQuaternion(q).add(p1); d.userData.ruch.position.set(nowy.x - S.drazek.p.x, 0, 0); } }
function obroc(kat) { const O = D.obrot; for (const id of O.cz) obrocWokol(id, O.os[0], O.os[1], kat); }
function zastosujRuch() { zerujRuch(); const a = stan3.anim, t = stan3.t;
  if (a === 'ug') ugnij(Math.sin(t * 2.2) * .05); else if (a === 'skret') skrec(Math.sin(t * 1.4) * .5); else if (a === 'obrot') obroc(-t * 3); else ugnij(stan3.ug); }
function ugnij(dy) { const U = D.ugiecie;
  if (!dy) return;
  for (const id of U.sztywne) if (czesci[id]) czesci[id].userData.ruch.position.y = dy;
  for (const id of U.pol) if (czesci[id]) czesci[id].userData.ruch.position.y = dy * .5;
  for (const id in U.przes) if (czesci[id]) czesci[id].userData.ruch.position.y = dy * U.przes[id];
  const am = czesci[U.korpus]; if (am) am.userData.geo.userData.korpus.position.y = dy;
  const sp = czesci[U.sprez.id]; if (sp) { const r = sp.userData.ruch, g = U.sprez.gora, sc = (U.sprez.dl - dy * (U.sprez.wsp || 1)) / U.sprez.dl;
    r.position.copy(g); r.children[0].position.copy(g).negate(); r.scale.set(1, sc, 1); }
  for (const o of U.obr) { const c = czesci[o.id]; if (!c) continue; const [p1, p2] = o.os, os = p2.clone().sub(p1).normalize();
    const pr = o.p.clone().sub(p1), ram = pr.clone().sub(os.clone().multiplyScalar(pr.dot(os))).length();
    let kat = Math.asin(Math.max(-.9, Math.min(.9, dy / ram)));
    const q = new THREE.Quaternion().setFromAxisAngle(os, kat); if (pr.clone().applyQuaternion(q).y < pr.y === dy > 0) { kat = -kat; q.setFromAxisAngle(os, kat); }
    const r = c.userData.ruch; r.position.copy(p1); r.quaternion.copy(q); r.children[0].position.copy(p1).negate(); }
}

/* ---------- przekrój ---------- */
function ustawPrzekroj() { if (!korzen) return; korzen.traverse(o => { if (o.isMesh && o.material !== MSTAT && o.material !== MSTAT2) o.material.clippingPlanes = stan3.przek ? [przekroj] : null; }); potrzeba(); }

/* ---------- podpisy ---------- */
const wp = new THREE.Vector3();
function etykiety() { const s = Z.stan(), defs = Z.czesci2d(), {zdj} = cele(s.kroki, s.k), akt = new Set(s.pods || (s.ostatni ? s.ostatni.cz : []));
  let h = ''; for (const id in czesci) { const pok = akt.has(id) || s.wybrana === id || (s.podpisy === 'wsz' && !zdj[id]); if (!pok || !czesci[id].visible) continue;
    h += `<div class="l3${s.wybrana === id ? ' wyb' : ''}" data-id="${id}">${(defs[id] && defs[id].n || id).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]))}</div>`; }
  etyk.innerHTML = h; pozEtyk(); }
function pozEtyk() { const W = cv.clientWidth, H = cv.clientHeight;
  for (const el of etyk.children) { const c = czesci[el.dataset.id]; if (!c) continue; const l = D.cz[el.dataset.id].lab;
    wp.set(l[0], l[1], l[2]); c.userData.ruch.children[0].localToWorld(wp); wp.project(kamera);
    const pol = el.offsetWidth / 2 + 4, x = Math.max(pol, Math.min(W - pol, (wp.x + 1) / 2 * W)), y = Math.max(28, Math.min(H - 4, (1 - wp.y) / 2 * H)); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-130%)`; el.style.display = wp.z < 1 ? '' : 'none'; } }

/* ---------- pętla rysowania (tylko gdy coś się zmienia: oszczędza baterię) ---------- */
let czeka = false, ost = 0;
function potrzeba() { if (!czeka && aktywny) { if (!ruchTrwa) ost = performance.now(); czeka = true; requestAnimationFrame(klatka); } }
let ruchTrwa = false;
function klatka(t) { czeka = false; const dt = Math.min(.3, (t - ost) / 1000 || .016); ost = t; let ruch = false; const wsp = 1 - Math.exp(-dt * 4.5);
  for (const id in czesci) { const r = czesci[id], c = r.userData.cel; if (r.position.distanceToSquared(c) > 1e-8) { if (r.position.distanceToSquared(c) < 2e-7) r.position.copy(c); else { r.position.lerp(c, wsp); ruch = true; } } }
  if (stan3.anim) { stan3.t += dt; zastosujRuch(); }
  const zm = ster.update();
  renderer.render(scena, kamera); pozEtyk();
  ruchTrwa = ruch || zm || !!stan3.anim; if (ruchTrwa) potrzeba(); }
function rozmiar() { const w = kont.clientWidth, h = kont.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); potrzeba(); }
new ResizeObserver(rozmiar).observe(kont);

/* ---------- dotknięcie części ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let start = null;
cv.addEventListener('pointerdown', e => { start = {x: e.clientX, y: e.clientY, t: performance.now()}; });
cv.addEventListener('pointerup', e => { if (!start) return; const d = Math.hypot(e.clientX - start.x, e.clientY - start.y), dt = performance.now() - start.t; start = null;
  if (d > 7 || dt > 500) return; const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, kamera); const lista = []; for (const id in czesci) if (czesci[id].visible) lista.push(czesci[id]);
  const s = Z.stan(); const traf = ray.intersectObjects(lista, true).filter(h => !stan3.przek || przekroj.distanceToPoint(h.point) >= 0)
    .filter(h => !(stan3.izol && s.wybrana && h.object.userData.id !== s.wybrana && h.object.material.opacity < .5));
  const pelne = traf.find(h => h.object.material.opacity > .5) || traf[0]; if (pelne) Z.pokazCzesc(pelne.object.userData.id); });

/* ---------- przyciski ---------- */
const $ = id => document.getElementById(id);
$('bPrzek').onclick = () => { stan3.przek = !stan3.przek; $('bPrzek').textContent = 'Przekrój: ' + (stan3.przek ? 'wł.' : 'wył.'); $('bPrzek').classList.toggle('on', stan3.przek); ustawPrzekroj(); };
$('bIzol').onclick = () => { stan3.izol = !stan3.izol; $('bIzol').textContent = 'Tylko wybrana: ' + (stan3.izol ? 'wł.' : 'wył.'); $('bIzol').classList.toggle('on', stan3.izol);
  if (stan3.izol && !Z.stan().wybrana) $('ug3dInfo').textContent = 'Dotknij części, żeby ją wybrać.'; odswiez(); };
$('bStart').onclick = widokStartowy;
$('ug3d').oninput = e => { stan3.ug = +e.target.value / 1000; $('ug3dInfo').textContent = stan3.ug ? `${stan3.ug > 0 ? 'ugięcie' : 'odbicie'} ${Math.abs(e.target.value)} mm` : ''; zastosujRuch(); potrzeba(); };

window.W3 = {_dbg: () => Object.fromEntries(Object.entries(czesci).map(([id, c]) => { const bb = new THREE.Box3().setFromObject(c); return [id, bb.min.toArray().map(x => +x.toFixed(2)).concat(bb.max.toArray().map(x => +x.toFixed(2)))]; })),
  pokaz(on) { aktywny = on; if (on) { if (!D || D !== (Z.stan().os === 'P' ? P3 : T3)) zbuduj(); rozmiar(); odswiez(); } },
  przebuduj() { D = null; if (aktywny) zbuduj(); },
  odswiez: () => odswiez(),
  lekcja({ruch, przek}) { stan3.anim = (ruch === 'skret' && !D.skret) ? 'ug' : (ruch || null); stan3.t = 0;
    if (przek !== null && przek !== undefined && przek !== stan3.przek) $('bPrzek').click();
    if (stan3.anim) { stan3.ug = 0; $('ug3d').value = 0; $('ug3dInfo').textContent = ''; }
    odswiez(); },
};
Z.gotowe3d && Z.gotowe3d();
