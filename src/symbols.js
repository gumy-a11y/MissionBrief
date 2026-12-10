import L from 'leaflet';
import ms from 'milsymbol';
import { esc } from './util.js';
import { S } from './state.js';

/* Symbologie APP-6 (milsymbol) et graphismes tactiques */
const ECH = { equipe: 'A', groupe: 'B', section: 'D' };
const NUIT = () => S.mode === 'nuit';

function msIcon(sidc, label) {
  const n = NUIT(), o = { size: 26, uniqueDesignation: label || '', fill: true, outlineWidth: 3, outlineColor: n ? 'rgb(0,0,0)' : 'rgb(255,255,255)' };
  if (n) { o.monoColor = sidc[1] === 'H' ? '#ff4a3a' : '#e0a030'; o.infoColor = o.monoColor; }
  const s = new ms.Symbol(sidc, o); const a = s.getAnchor(), z = s.getSize();
  return L.divIcon({ className: 'ms', html: s.asSVG(), iconSize: [z.width, z.height], iconAnchor: [a.x, a.y] });
}
export function dest(lat, lng, brg, d) { const b = brg * Math.PI / 180; return [lat + d * Math.cos(b) / 111320, lng + d * Math.sin(b) / (111320 * Math.cos(lat * Math.PI / 180))]; }
export function bearing(a, b) { const dy = (b[0] - a[0]) * 111320, dx = (b[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180); return (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360; }
const glbl = (c, t, col) => L.marker(c, { interactive: false, icon: L.divIcon({ className: 'glbl', html: `<span style="color:${col}">${esc(t)}</span>`, iconSize: null }) });

export function layerFor(e) {
  const n = NUIT(), BLUE = n ? '#e0a030' : '#0a58b8', RED = n ? '#ff4a3a' : '#c4161c', BLK = n ? '#bdbdbd' : '#111', g = L.layerGroup(), k = e.kind;
  if (k === 'unit') { const sid = (e.side === 'eni' ? 'SHGPUCI----' : 'SFGPUCI----') + (ECH[e.echelon] || 'B') + '---'; g.addLayer(L.marker([e.lat, e.lng], { icon: msIcon(sid, e.label) })); }
  else if (k === 'chef') {
    if (e.role === 'adjoint') { g.addLayer(L.circleMarker([e.lat, e.lng], { radius: 6, color: BLUE, weight: 2, fillColor: '#fff', fillOpacity: 1 })); g.addLayer(glbl(dest(e.lat, e.lng, 0, 45), 'ADJ', BLUE)); }
    else g.addLayer(L.marker([e.lat, e.lng], { icon: msIcon('SFGPUCI---AB---', 'CDG') }));
  }
  else if (k === 'secteur') {
    const r = e.range || 600, wd = e.width || 60, b0 = (e.bearing || 0) - wd / 2, arc = [];
    for (let i = 0; i <= 12; i++) arc.push(dest(e.lat, e.lng, b0 + wd * i / 12, r));
    g.addLayer(L.polyline([arc[0], [e.lat, e.lng], arc[12]], { color: BLUE, weight: 2 })); g.addLayer(L.polyline(arc, { color: BLUE, weight: 2, dashArray: '7 6' }));
    g.addLayer(glbl(dest(e.lat, e.lng, e.bearing || 0, r * 0.84), e.label || 'Secteur', BLUE));
  }
  else if (k === 'axe' && e.points?.length > 1) {
    const col = e.side === 'eni' ? RED : BLUE, p = e.points, m = p.length, end = p[m - 1], br = bearing(p[m - 2], end);
    g.addLayer(L.polyline(p, { color: col, weight: 4, dashArray: e.side === 'eni' ? '10 7' : null }));
    g.addLayer(L.polygon([dest(end[0], end[1], br, 40), dest(end[0], end[1], br + 140, 70), dest(end[0], end[1], br - 140, 70)], { color: col, weight: 1, fillColor: col, fillOpacity: 1 }));
    g.addLayer(glbl(p[Math.floor((m - 1) / 2)], e.label || 'Axe', col));
  }
  else if (k === 'objectif') { const pts = []; for (let i = 0; i < 14; i++) pts.push(dest(e.lat, e.lng, i * 360 / 14, (i % 2 ? 115 : 140))); g.addLayer(L.polygon(pts, { color: BLK, weight: 2.5, fill: false })); g.addLayer(glbl([e.lat, e.lng], 'OBJ ' + (e.label || ''), BLK)); }
  else if (k === 'fuseau' && e.points?.length > 2) {
    const c = e.points.reduce((a, p) => [a[0] + p[0] / e.points.length, a[1] + p[1] / e.points.length], [0, 0]);
    g.addLayer(L.polygon(e.points, { color: BLUE, weight: 2.5, dashArray: '12 6', fillColor: BLUE, fillOpacity: 0.07, interactive: false })); g.addLayer(glbl(c, 'Fuseau ' + (e.label || ''), BLUE));
  }
  else if (k === 'limite' && e.points?.length > 1) { g.addLayer(L.polyline(e.points, { color: BLK, weight: 2.5, dashArray: '14 5 3 5' })); g.addLayer(glbl(e.points[Math.floor(e.points.length / 2)], e.label || 'Limite', BLK)); }
  else if (k === 'point') { g.addLayer(L.circleMarker([e.lat, e.lng], { radius: 9, color: BLK, weight: 2, fillColor: '#fff', fillOpacity: 0.9 })); g.addLayer(glbl(dest(e.lat, e.lng, 0, 55), e.label || 'Point', BLK)); }
  return g;
}

export const KIND_FR = { unit: 'Unité', chef: 'Chef', secteur: 'Secteur', axe: 'Axe', objectif: 'Objectif', limite: 'Limite', point: 'Point', fuseau: 'Fuseau' };
const ECH_FR = { equipe: 'équipe', groupe: 'groupe', section: 'section' };
export function elName(e) {
  if (e.kind === 'unit') return `${e.side === 'eni' ? 'ENI' : 'Ami'} · ${ECH_FR[e.echelon] || 'groupe'} · ${e.label || ''}`;
  if (e.kind === 'chef') return e.role === 'adjoint' ? 'Adjoint' : 'Chef de groupe';
  return `${KIND_FR[e.kind]} · ${e.label || ''}`;
}
export function countByType(els) {
  const cnt = {};
  els.forEach((e) => { const n = e.kind === 'unit' ? (e.side === 'eni' ? 'ENI' : 'Unités amies') : e.kind === 'chef' ? 'Chefs' : e.kind === 'fuseau' ? 'Fuseaux amis' : KIND_FR[e.kind] + 's'; cnt[n] = (cnt[n] || 0) + 1; });
  return cnt;
}
