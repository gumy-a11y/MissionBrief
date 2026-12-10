import L from 'leaflet';
import { esc } from './util.js';
import { T } from './data.js';

export const IGN = (l, f) => `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${l}&STYLE=normal&TILEMATRIXSET=PM&FORMAT=${f}&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`;
let ignOK = null;
export const isIGN = () => ignOK === true;
export function probeIGN() {
  return new Promise((r) => {
    if (ignOK !== null) return r(ignOK);
    const i = new Image();
    const t = setTimeout(() => { ignOK = false; r(false); }, 5000);
    i.onload = () => { clearTimeout(t); ignOK = true; r(true); };
    i.onerror = () => { clearTimeout(t); ignOK = false; r(false); };
    i.src = IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png').replace('{z}', '6').replace('{y}', '22').replace('{x}', '32');
  });
}
export const ignPlan = () => L.tileLayer(IGN('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'image/png'), { maxZoom: 19, attribution: '© IGN – Géoplateforme' });
export const ignOrtho = () => L.tileLayer(IGN('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg'), { maxZoom: 19, attribution: '© IGN – Géoplateforme' });

/* Relief fictif : collines gaussiennes + ondulations */
const HILLS = [[48.705, 4.262, 44, 700], [48.688, 4.232, 28, 620], [48.716, 4.226, 14, 900], [48.692, 4.285, 18, 800]];
function elev(lat, lng) {
  const x = (lng - 4.25) * 73480, y = (lat - 48.70) * 111320;
  let h = 138 + 0.0035 * x - 0.002 * y + 3.2 * Math.sin(x / 430 + 1.3) * Math.cos(y / 560) + 1.8 * Math.sin((x + y) / 260);
  for (const [la, ln, a, s] of HILLS) { const dx = (lng - ln) * 73480, dy = (lat - la) * 111320; h += a * Math.exp(-(dx * dx + dy * dy) / (2 * s * s)); }
  return h;
}
let TerrainLayer = null;
const terrainProto = {
  createTile(c) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d'); g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, 256, 256);
    const st = 4, n = 256 / st + 1, H = new Float32Array(n * n), o = c.scaleBy(L.point(256, 256));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const ll = this._map.unproject(o.add(L.point(i * st, j * st)), c.z); H[j * n + i] = elev(ll.lat, ll.lng); }
    const eq = c.z >= 15 ? 5 : c.z >= 13 ? 10 : 20;
    const segs = { min: new Path2D(), maj: new Path2D() };
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
      const c4 = [[i, j, H[j * n + i]], [i + 1, j, H[j * n + i + 1]], [i + 1, j + 1, H[(j + 1) * n + i + 1]], [i, j + 1, H[(j + 1) * n + i]]];
      const lo = Math.min(...c4.map((v) => v[2])), hi = Math.max(...c4.map((v) => v[2]));
      for (let lv = Math.ceil(lo / eq) * eq; lv < hi; lv += eq) {
        const pts = [];
        for (let k = 0; k < 4; k++) { const p = c4[k], q = c4[(k + 1) % 4]; if ((p[2] - lv) * (q[2] - lv) < 0) { const t = (lv - p[2]) / (q[2] - p[2]); pts.push([(p[0] + t * (q[0] - p[0])) * st, (p[1] + t * (q[1] - p[1])) * st]); } }
        const P = lv % (eq * 5) === 0 ? segs.maj : segs.min;
        for (let k = 0; k + 1 < pts.length; k += 2) { P.moveTo(pts[k][0], pts[k][1]); P.lineTo(pts[k + 1][0], pts[k + 1][1]); }
      }
    }
    g.lineCap = 'round'; g.strokeStyle = 'rgba(176,120,58,.6)'; g.lineWidth = 0.9; g.stroke(segs.min);
    g.strokeStyle = 'rgba(150,92,36,.9)'; g.lineWidth = 1.6; g.stroke(segs.maj);
    return cv;
  },
};
export function buildTerrain(map) {
  if (!TerrainLayer) TerrainLayer = L.GridLayer.extend(terrainProto);
  const pane = map.createPane('terrain'); pane.style.zIndex = 350; pane.classList.add('leaflet-terrain-pane');
  const lp = map.createPane('tlabels'); lp.style.zIndex = 640; lp.style.pointerEvents = 'none';
  const grp = L.layerGroup(); const o = { pane: 'terrain', interactive: false };
  grp.addLayer(new TerrainLayer({ pane: 'terrain', minZoom: 11, maxZoom: 18, attribution: "Terrain d'exercice fictif" }));
  grp.addLayer(L.polygon(T.garenne, { ...o, color: '#6f9a4a', weight: 1, fillColor: '#c9dfae', fillOpacity: 0.85 }));
  grp.addLayer(L.polygon(T.noir, { ...o, color: '#6f9a4a', weight: 1, fillColor: '#c9dfae', fillOpacity: 0.85 }));
  grp.addLayer(L.polyline(T.noue, { ...o, color: '#4a86d6', weight: 2.5 }));
  grp.addLayer(L.polyline(T.d12, { ...o, color: '#9a4b18', weight: 7 })); grp.addLayer(L.polyline(T.d12, { ...o, color: '#f3b23c', weight: 4.5 }));
  grp.addLayer(L.polyline(T.chem, { ...o, color: '#555', weight: 1.6, dashArray: '6 4' })); grp.addLayer(L.polyline(T.chem2, { ...o, color: '#555', weight: 1.6, dashArray: '6 4' }));
  const houses = (c, k, r) => {
    let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < k; i++) {
      const a = rnd() * 6.28, d = rnd() * r, la = c[0] + d * Math.sin(a) / 111320, ln = c[1] + d * Math.cos(a) / 73480, w = 12 + rnd() * 10;
      grp.addLayer(L.rectangle([[la - w / 222640, ln - w / 146960], [la + w / 222640, ln + w / 146960]], { ...o, color: '#444', weight: 0.5, fillColor: '#777', fillOpacity: 0.9 }));
    }
  };
  houses([48.712, 4.236], 26, 260); houses([48.692, 4.268], 12, 160); houses([48.7002, 4.2522], 4, 40);
  const lbl = (c, t, cl) => grp.addLayer(L.marker(c, { pane: 'tlabels', interactive: false, icon: L.divIcon({ className: 'tlbl ' + cl, html: esc(t), iconSize: null }) }));
  lbl([48.7145, 4.2335], 'Valmont', 'vil'); lbl([48.6905, 4.2705], 'La Ferté-Basse', 'vil'); lbl([48.6993, 4.2548], 'Ferme des Aulnes', '');
  lbl([48.7155, 4.2685], 'Bois de la Garenne', 'bois'); lbl([48.6875, 4.2335], 'Bois Noir', 'bois'); lbl([48.6945, 4.2525], 'Ruisseau de la Noue', 'eau');
  lbl([48.7055, 4.2620], '▲ 182', 'cote'); lbl([48.6905, 4.2380], '▲ 167', 'cote'); lbl([48.7008, 4.2402], 'Carrefour de la Croix', ''); lbl([48.7062, 4.2378], 'D12', '');
  return grp;
}
