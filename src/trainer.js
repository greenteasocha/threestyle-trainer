// 3-style 練習の出題データ。手順表（data/）と記法の展開ルールは bld_simulator（greenteasocha/bld_simulator）由来。
// TABLES はビルド時に data/ から埋め込まれる。キューブのモデル（solved / parse / applyMv）は cube.js のものを使う。
const BLD = (() => {
const TABLES = /*TABLES*/;
// bld_simulator の表示と同じく X2' は X2 と書く
const normSeq = s => String(s).split(/\s+/).filter(Boolean).map(t => t.replace(/2'$/, '2')).join(' ');
// ---- コミュテータ記法（ufr.csv / uf.csv）----
function csvLine(line) { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(s => s.trim()); }
function loadTable(text) { const map = new Map(); const lines = text.split(/\r?\n/).filter(l => l.trim()); const head = csvLine(lines[0]); for (const l of lines.slice(1)) { const c = csvLine(l); if (!c[0]) continue; c.forEach((v, i) => { if (i && v && head[i]) map.set(`${c[0]} → ${head[i]}`, v); }); } return map; }
const inv = t => t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'";
const rev = seq => [...seq].reverse().map(inv);
// 展開の順は「:」→「/」→「,」。A:B = A B A'、A,B = A B A' B'、m/S = m S m2 S' m
function expandNotation(input) {
  const s = String(input).trim(); let i = s.indexOf(':');
  if (i >= 0) { const a = expandNotation(s.slice(0, i)), b = expandNotation(s.slice(i + 1)); return [...a, ...b, ...rev(a)]; }
  i = s.indexOf('/');
  if (i >= 0) { const m = s.slice(0, i).trim(); if (m && !/\s/.test(m)) { const b = expandNotation(s.slice(i + 1)); const d = m.replace(/['2]+$/, '') + '2'; return [m, ...b, d, ...rev(b), m]; } }
  i = s.indexOf(',');
  if (i >= 0) { const a = expandNotation(s.slice(0, i)), b = expandNotation(s.slice(i + 1)); return [...a, ...b, ...rev(a), ...rev(b)]; }
  return s.split(/\s+/).filter(Boolean);
}
// 2 つの手順が同じ動きか（センターの向きまで含めて比べる）
function run(str) { const S = solved(), p = parse(str); if (p.errors.length) throw new Error(p.errors.join(', ')); p.moves.forEach(m => applyMv(S, m)); return S; }
const effKey = s => JSON.stringify(run(s).map(c => [c.p, c.m]));
const sameEffect = (a, b) => { try { return effKey(a) === effKey(b); } catch { return false; } };
// ---- 出題：バッファ → a → b の手順。記法は展開して手順表と同じ動きになるものだけ付ける ----
const cache = {};
function cases(kind) {
  if (cache[kind]) return cache[kind];
  const algs = TABLES[kind === 'edge' ? 'uf_expanded' : 'ufr_expanded'], nt = loadTable(TABLES[kind === 'edge' ? 'uf_csv' : 'ufr_csv']), out = [];
  for (const a of Object.keys(algs)) for (const b of Object.keys(algs[a])) {
    const alg = normSeq(algs[a][b]); if (!alg) continue; const n = nt.get(`${a} → ${b}`);
    out.push({ a, b, alg, notation: n && sameEffect(expandNotation(n).join(' '), alg) ? n : null });
  }
  return (cache[kind] = out);
}
return { cornerCases: () => cases('corner'), edgeCases: () => cases('edge'), expandNotation };
})();
