import { useState, useMemo, useCallback } from "react";

/* ── constants ── */
const C = { bg:"#f8f9fc",card:"#fff",brd:"#e2e8f0",acc:"#0891b2",red:"#dc2626",warn:"#d97706",grn:"#059669",txt:"#1e293b",mut:"#64748b",dim:"#94a3b8",inp:"#f1f5f9",ib:"#cbd5e1",off:"#cbd5e1" };
const editBg = "#f0f4ff";
const editBrd = "1.5px dashed #c7d2fe";
const editHover = "#dbeafe";
const nameStyle = { background: editBg, borderBottom: editBrd, borderTop: "none", borderLeft: "none", borderRight: "none", borderRadius: "3px 3px 0 0", outline: "none", padding: "2px 4px", fontFamily: "monospace", transition: "all .15s" };
const selStyle = { padding: "2px 4px", fontSize: 10, fontFamily: "monospace", border: `1px solid ${editBrd.split(" ")[2]}`, borderRadius: 3, background: editBg, outline: "none", cursor: "pointer", fontWeight: 700 };
const RC = ["#0891b2","#7c3aed","#ea580c","#059669","#e11d48","#ca8a04"];
const SC = ["#1e40af","#166534","#1e3a5f","#1e40af","#166534","#1e3a5f"];
const SBG = ["#dbeafe","#d1fae5","#e0f2fe","#dbeafe","#d1fae5","#e0f2fe"];
const NW = 27;
const WL = ["2-Mar","9-Mar","16-Mar","23-Mar","30-Mar","6-Apr","13-Apr","20-Apr","27-Apr","4-May","11-May","18-May","25-May","1-Jun","8-Jun","15-Jun","22-Jun","29-Jun","6-Jul","13-Jul","20-Jul","27-Jul","3-Aug","10-Aug","17-Aug","24-Aug","31-Aug"];
const WP = ["—","—","—","—","—","—","—","40%","50%","60%","70%","70%","80%","90%","100%","100%","100%","100%","100%","100%","100%","100%","100%","100%","100%","100%","100%"];

/* ── initial data ── */
const mkSKUs = () => [
  { id:"s1",name:"BA-S35NC",pv:560000,on:true,vol:[0,0,0,0,0,0,0,3136,3920,4704,5488,5488,6272,7056,7840,7840,7840,7840,7840,7840,7840,7840,7840,7840,7840,7840,7840] },
  { id:"s2",name:"BP-S35NC",pv:980000,on:true,vol:[0,0,0,0,0,0,0,5488,6860,8232,9604,9604,10976,12348,13720,13720,13720,13720,13720,13720,13720,13720,13720,13720,13720,13720,13720] },
  { id:"s3",name:"PNM-S35NC",pv:12460000,on:true,vol:[0,0,0,0,0,0,0,69776,87220,104664,122108,122108,139552,156936,174440,174440,174440,174440,174440,174440,174440,174440,174440,174440,174440,174440,174440] },
  { id:"s4",name:"BA-S60NC",pv:630000,on:true,vol:[0,0,0,0,0,0,0,3528,4410,5292,6174,6174,7056,7938,8820,8820,8820,8820,8820,8820,8820,8820,8820,8820,8820,8820,8820] },
  { id:"s5",name:"BP-S60NC",pv:1050000,on:true,vol:[0,0,0,0,0,0,0,5880,7350,8820,10290,10290,11760,13230,14700,14700,14700,14700,14700,14700,14700,14700,14700,14700,14700,14700,14700] },
  { id:"s6",name:"PNM-S60NC",pv:13320000,on:true,vol:[0,0,0,0,0,0,0,108192,135240,162288,189336,189336,216384,243432,270480,270480,270480,270480,270480,270480,270480,270480,270480,270480,270480,270480,270480] },
];
const mkRMs = () => [
  { id:"rm1",name:"Top web 60ml (50002390)",u:"CM",stock:0,lt:4,sf:1.5,scrap:20 },
  { id:"rm2",name:"Top web 35ml (50002372)",u:"CM",stock:0,lt:4,sf:1.5,scrap:20 },
  { id:"rm3",name:"Bottom Web (50002370)",u:"CM",stock:0,lt:4,sf:1.5,scrap:20 },
];
const mkBOM = () => ({
  s1:{},s2:{},s3:{rm2:2.54,rm3:2.54},
  s4:{},s5:{},s6:{rm1:3.65,rm3:3.65},
});
const mkPOs = () => ({
  rm1:[{q:5000000,w:1,lt:4,on:true},{q:400000,w:1,lt:4,on:true},{q:500000,w:16,lt:4,on:true}],
  rm2:[{q:5000000,w:1,lt:4,on:true},{q:400000,w:1,lt:4,on:true},{q:500000,w:16,lt:4,on:true}],
  rm3:[{q:5000000,w:1,lt:4,on:true},{q:400000,w:1,lt:4,on:true},{q:500000,w:16,lt:4,on:true}],
});

/* ── initial validations (PQ) ── */
const mkVals = () => ({
  s3: { qty: 0, w: 1, on: false },
  s6: { qty: 0, w: 1, on: false },
});

/* ── simulation ── */
function sim(rms, skus, bom, pos, vals) {
  return rms.map(rm => {
    const wcs = Array.from({ length: NW }, (_, w) => {
      let c = 0;
      skus.forEach(s => {
        if (!s.on) return;
        let weekVol = s.vol[w] || 0;
        const v = vals[s.id];
        if (v && v.on && v.w === w + 1) weekVol += (v.qty || 0);
        c += weekVol * (bom[s.id]?.[rm.id] || 0) * (1 + (rm.scrap || 0) / 100);
      });
      return c;
    });
    const avg = wcs.reduce((a, b) => a + b, 0) / NW;
    const plist = pos[rm.id] || [];
    let inv = rm.stock, so = 0;
    const data = [];
    for (let w = 0; w < NW; w++) {
      plist.forEach(p => { if (p.on !== false && (p.w + (p.lt || 0)) === w + 1) inv += p.q; });
      const wc = wcs[w];
      const rop = wc * rm.lt * rm.sf;
      inv -= wc;
      if (inv < 0) { so++; inv = 0; }
      data.push({ wk: w + 1, inv: Math.round(inv), rop: Math.round(rop), wc: Math.round(wc) });
    }
    return { data, so, avg, wcs };
  });
}

/* ── helpers ── */
function fN(n) { if (n >= 1e6) return (n / 1e6).toFixed(1) + "M"; if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "k"; return n.toLocaleString(); }

function Toggle({ on, fn, color, sm }) {
  const w = sm ? 30 : 36, h = sm ? 17 : 20, d = sm ? 12 : 14;
  return (
    <div onClick={fn} style={{ width: w, height: h, borderRadius: h / 2, background: on ? color : C.off, cursor: "pointer", position: "relative", transition: "background .2s", flexShrink: 0 }}>
      <div style={{ width: d, height: d, borderRadius: "50%", background: "#fff", position: "absolute", top: (h - d) / 2, left: on ? w - d - (h - d) / 2 : (h - d) / 2, transition: "left .2s", boxShadow: "0 1px 2px rgba(0,0,0,.2)" }} />
    </div>
  );
}

function Cell({ val, onSave, fmt, color, w: wd }) {
  const [ed, setEd] = useState(false);
  const [dr, setDr] = useState("");
  const display = fmt ? fmt(val) : String(val);
  if (ed) return (
    <input type="text" autoFocus value={dr}
      onChange={e => setDr(e.target.value)}
      onBlur={() => { setEd(false); onSave(dr); }}
      onKeyDown={e => e.key === "Enter" && e.target.blur()}
      style={{ width: wd || 70, padding: "2px 5px", fontSize: 11, fontFamily: "monospace", border: `2px solid ${color || C.acc}`, borderRadius: 3, textAlign: "right", outline: "none", background: "#fff" }}
    />
  );
  return (
    <div onClick={() => { setDr(String(val)); setEd(true); }}
      style={{ padding: "2px 5px", borderRadius: 3, cursor: "pointer", fontWeight: 600, color: color || C.txt, minHeight: 20, display: "flex", alignItems: "center", justifyContent: "flex-end", background: "#f0f4ff", borderBottom: "1.5px dashed #c7d2fe", transition: "all .15s" }}
      onMouseEnter={e => { e.currentTarget.style.background = "#dbeafe"; e.currentTarget.style.borderBottomColor = "#818cf8"; }}
      onMouseLeave={e => { e.currentTarget.style.background = "#f0f4ff"; e.currentTarget.style.borderBottomColor = "#c7d2fe"; }}>
      {display}
    </div>
  );
}

function KPI({ label, value, unit, bad }) {
  const c = bad === 2 ? C.red : bad === 1 ? C.warn : C.grn;
  return (
    <div style={{ padding: "10px 12px", background: `${c}08`, borderRadius: 8, borderLeft: `3px solid ${c}` }}>
      <div style={{ fontSize: 9, color: C.mut, textTransform: "uppercase", letterSpacing: 1, fontFamily: "monospace" }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color: c, fontFamily: "monospace" }}>{value}<span style={{ fontSize: 10, fontWeight: 400, marginLeft: 2 }}>{unit}</span></div>
    </div>
  );
}

/* ── Ramp-Up Grid ── */
function RampGrid({ skus, set }) {
  const tots = useMemo(() => { const t = Array(NW).fill(0); skus.forEach(s => { if (s.on) s.vol.forEach((v, i) => { t[i] += v; }); }); return t; }, [skus]);
  return (
    <div style={{ overflowX: "auto", maxHeight: 400, border: `1px solid ${C.brd}`, borderRadius: 8 }}>
      <table style={{ borderCollapse: "collapse", fontSize: 11, fontFamily: "monospace", minWidth: "100%" }}>
        <thead style={{ position: "sticky", top: 0, zIndex: 2 }}>
          <tr style={{ background: "#1e293b" }}>
            <th style={{ padding: "6px 10px", color: "#fff", fontWeight: 700, textAlign: "left", position: "sticky", left: 0, zIndex: 3, background: "#1e293b", minWidth: 150, fontSize: 10 }}>ESTIMATED VOLUMES</th>
            <th style={{ padding: "6px 8px", color: "#94a3b8", fontWeight: 600, textAlign: "right", minWidth: 75, fontSize: 10 }}>Prev Vol</th>
            {WL.map((l, i) => <th key={i} style={{ padding: "4px 6px", color: "#fff", fontWeight: 600, textAlign: "right", minWidth: 72, fontSize: 9 }}><div>{WP[i]}</div><div style={{ color: "#94a3b8", fontWeight: 400 }}>{l}</div></th>)}
          </tr>
        </thead>
        <tbody>
          {skus.map((s, si) => (
            <tr key={s.id} style={{ background: s.on ? SBG[si % 6] : "#f8f9fa" }}>
              <td style={{ padding: "5px 10px", borderBottom: `1px solid ${C.brd}`, position: "sticky", left: 0, zIndex: 1, background: s.on ? SBG[si % 6] : "#f8f9fa" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Toggle on={s.on} fn={() => set(p => p.map((x, i) => i === si ? { ...x, on: !x.on } : x))} color={SC[si % 6]} sm />
                  <input type="text" value={s.name} onChange={e => set(p => p.map((x, i) => i === si ? { ...x, name: e.target.value } : x))}
                    style={{ ...nameStyle, fontWeight: 700, fontSize: 11, color: s.on ? SC[si % 6] : C.off, width: 100 }} />
                </div>
              </td>
              <td style={{ padding: "5px 8px", textAlign: "right", borderBottom: `1px solid ${C.brd}`, color: C.mut, fontWeight: 600 }}>{fN(s.pv)}</td>
              {s.vol.map((v, wi) => (
                <td key={wi} style={{ padding: "2px 3px", borderBottom: `1px solid ${C.brd}`, textAlign: "right" }}>
                  <Cell val={v} fmt={fN} onSave={d => { const n = parseInt(d.replace(/,/g, "")); set(p => p.map((x, i) => { if (i !== si) return x; const nv = [...x.vol]; nv[wi] = isNaN(n) ? 0 : Math.max(0, n); return { ...x, vol: nv }; })); }} w="100%" />
                </td>
              ))}
            </tr>
          ))}
          <tr style={{ background: "#f1f5f9", fontWeight: 800 }}>
            <td style={{ padding: "5px 10px", borderTop: `2px solid ${C.brd}`, position: "sticky", left: 0, zIndex: 1, background: "#f1f5f9", fontSize: 10 }}>TOTAL</td>
            <td style={{ borderTop: `2px solid ${C.brd}` }}></td>
            {tots.map((t, i) => <td key={i} style={{ padding: "5px 4px", borderTop: `2px solid ${C.brd}`, textAlign: "right" }}>{fN(t)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* ── BOM Matrix ── */
function BOMGrid({ skus, rms, bom, setBom, uRM }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: "monospace" }}>
        <thead><tr>
          <th style={{ padding: "6px 8px", textAlign: "left", color: C.dim, fontSize: 9, borderBottom: `1px solid ${C.brd}` }}>BOM QTY / FG piece</th>
          {rms.map((r, i) => (
            <th key={r.id} style={{ padding: "6px 4px", textAlign: "center", borderBottom: `1px solid ${C.brd}`, minWidth: 110 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 3 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: RC[i % 6], flexShrink: 0 }} />
                <input type="text" value={r.name} onChange={e => uRM(i, "name", e.target.value)}
                  style={{ ...nameStyle, fontSize: 10, color: C.mut, fontWeight: 600, width: "100%", textAlign: "center" }} />
              </div>
              <select value={r.u} onChange={e => uRM(i, "u", e.target.value)}
                style={{ ...selStyle, marginTop: 2, fontSize: 9, color: C.dim }}>
                <option value="CM">CM</option><option value="M">M</option>
              </select>
            </th>
          ))}
        </tr></thead>
        <tbody>
          {skus.map((s, si) => (
            <tr key={s.id} style={{ background: s.on ? "transparent" : C.inp, opacity: s.on ? 1 : .4 }}>
              <td style={{ padding: "5px 8px", borderBottom: `1px solid ${C.brd}`, fontWeight: 600, color: SC[si % 6] }}>{s.name}</td>
              {rms.map((r, ri) => {
                const v = bom[s.id]?.[r.id] || 0;
                return (
                  <td key={r.id} style={{ padding: "3px 4px", borderBottom: `1px solid ${C.brd}`, textAlign: "center" }}>
                    <Cell val={v} fmt={x => x > 0 ? (x < 0.01 ? x.toFixed(4) : x < 1 ? x.toFixed(3) : String(x)) : "—"}
                      color={v > 0 ? C.txt : C.dim} w={60}
                      onSave={d => { const n = parseFloat(d); setBom(p => { const nx = { ...p, [s.id]: { ...p[s.id] } }; if (isNaN(n) || n === 0) delete nx[s.id][r.id]; else nx[s.id][r.id] = n; return nx; }); }} />
                  </td>
                );
              })}
            </tr>
          ))}
          <tr style={{ background: `${C.warn}08`, borderTop: `2px solid ${C.brd}` }}>
            <td style={{ padding: "6px 8px", fontWeight: 700, fontSize: 10, color: C.warn }}>SCRAP %</td>
            {rms.map((r, i) => (
              <td key={r.id} style={{ padding: "4px 4px", textAlign: "center" }}>
                <Cell val={r.scrap || 0} fmt={x => x + "%"} color={C.warn} w={55}
                  onSave={d => { const n = parseFloat(d.replace("%", "")); uRM(i, "scrap", isNaN(n) ? 0 : Math.max(0, Math.min(100, n))); }} />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* ── PO Schedule ── */
function POGrid({ rms, pos, setPos, uRM }) {
  return (
    <div>
      {rms.map((rm, ri) => {
        const col = RC[ri % 6];
        const list = pos[rm.id] || [];
        return (
          <div key={rm.id} style={{ marginBottom: 14, background: C.card, border: `1px solid ${C.brd}`, borderRadius: 8, overflow: "hidden" }}>
            <div style={{ padding: "8px 12px", borderBottom: `1px solid ${C.brd}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: `${col}06` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: col }} />
                <input type="text" value={rm.name} onChange={e => uRM(ri, "name", e.target.value)}
                  style={{ ...nameStyle, fontSize: 12, fontWeight: 700, color: C.txt, width: 200 }} />
                <select value={rm.u} onChange={e => uRM(ri, "u", e.target.value)}
                  style={{ ...selStyle, color: C.txt }}>
                  <option value="CM">CM</option><option value="M">M</option>
                </select>
              </div>
              <button onClick={() => setPos(p => ({ ...p, [rm.id]: [...(p[rm.id] || []), { q: 100000, w: 1, lt: 4, on: true }] }))}
                style={{ padding: "4px 12px", fontSize: 10, fontFamily: "monospace", fontWeight: 700, background: col, color: "#fff", border: "none", borderRadius: 5, cursor: "pointer" }}>+ PO</button>
            </div>
            {list.length === 0
              ? <div style={{ padding: 14, textAlign: "center", color: C.dim, fontSize: 11, fontFamily: "monospace" }}>No POs. Click "+ PO" to add.</div>
              : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: "monospace" }}>
                <thead><tr style={{ background: C.inp }}>
                  <th style={{ padding: "5px 6px", textAlign: "center", color: C.dim, fontSize: 9, width: 30 }}>ON</th>
                  <th style={{ padding: "5px 10px", textAlign: "left", color: C.dim, fontSize: 9 }}>PO #</th>
                  <th style={{ padding: "5px 10px", textAlign: "right", color: C.dim, fontSize: 9 }}>Qty ({rm.u})</th>
                  <th style={{ padding: "5px 10px", textAlign: "center", color: C.dim, fontSize: 9 }}>Order Date</th>
                  <th style={{ padding: "5px 10px", textAlign: "center", color: C.dim, fontSize: 9 }}>Lead Time</th>
                  <th style={{ padding: "5px 10px", textAlign: "center", color: C.dim, fontSize: 9 }}>Est. Arrival</th>
                  <th style={{ width: 30 }}></th>
                </tr></thead>
                <tbody>
                  {list.map((po, pi) => {
                    const arrWk = po.w + (po.lt || 0);
                    const arrLabel = arrWk >= 1 && arrWk <= NW ? WL[arrWk - 1] : arrWk > NW ? `S${arrWk} (outside)` : "—";
                    const arrColor = arrWk > NW ? C.warn : C.grn;
                    const isOn = po.on !== false;
                    const rowOpacity = isOn ? 1 : 0.4;
                    return (
                    <tr key={pi} style={{ borderBottom: `1px solid ${C.brd}`, opacity: rowOpacity, transition: "opacity .2s" }}>
                      <td style={{ padding: "3px 6px", textAlign: "center" }}>
                        <input type="checkbox" checked={isOn}
                          onChange={() => setPos(p => ({ ...p, [rm.id]: (p[rm.id] || []).map((x, i) => i === pi ? { ...x, on: !isOn } : x) }))}
                          style={{ cursor: "pointer", width: 16, height: 16, accentColor: col }} />
                      </td>
                      <td style={{ padding: "5px 10px", color: col, fontWeight: 700 }}>PO-{pi + 1}</td>
                      <td style={{ padding: "3px 10px", textAlign: "right" }}>
                        <Cell val={po.q} fmt={fN} color={C.txt} w={90}
                          onSave={d => { const n = parseFloat(d.replace(/,/g, "")); setPos(p => ({ ...p, [rm.id]: (p[rm.id] || []).map((x, i) => i === pi ? { ...x, q: isNaN(n) ? 0 : Math.max(0, n) } : x) })); }} />
                      </td>
                      <td style={{ padding: "3px 10px", textAlign: "center" }}>
                        <select value={po.w} onChange={e => { const n = parseInt(e.target.value); setPos(p => ({ ...p, [rm.id]: (p[rm.id] || []).map((x, i) => i === pi ? { ...x, w: n } : x) })); }}
                          style={{ ...selStyle, fontSize: 10, color: C.acc, minWidth: 90 }}>
                          {WL.map((lbl, wi) => <option key={wi} value={wi + 1}>{lbl}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: "3px 10px", textAlign: "center" }}>
                        <select value={po.lt || 4} onChange={e => { const n = parseInt(e.target.value); setPos(p => ({ ...p, [rm.id]: (p[rm.id] || []).map((x, i) => i === pi ? { ...x, lt: n } : x) })); }}
                          style={{ ...selStyle, fontSize: 10, color: C.mut, minWidth: 65 }}>
                          {Array.from({ length: 27 }, (_, i) => <option key={i} value={i + 1}>{i + 1} wks</option>)}
                        </select>
                      </td>
                      <td style={{ padding: "3px 10px", textAlign: "center", fontWeight: 700, fontSize: 10, color: isOn ? arrColor : C.off }}>
                        {arrLabel}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <span onClick={() => setPos(p => ({ ...p, [rm.id]: (p[rm.id] || []).filter((_, i) => i !== pi) }))}
                          style={{ cursor: "pointer", color: C.red, fontWeight: 700, fontSize: 14 }}>×</span>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            }
          </div>
        );
      })}
    </div>
  );
}

/* ── Chart ── */
function Chart({ res, rms, mx }) {
  const w = 820, h = 240, p = { t: 14, r: 14, b: 34, l: 52 };
  const cw = w - p.l - p.r, ch = h - p.t - p.b;
  const xT = []; for (let i = 1; i <= NW; i += 3) xT.push(i);
  const ys = Math.ceil(mx / 5 / 1000) * 1000 || 1000; const yT = []; for (let i = 0; i <= mx; i += ys) yT.push(i);
  const ln = pts => pts.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x},${pt.y}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", maxHeight: 280 }}>
      <rect x={p.l} y={p.t} width={cw} height={ch} fill="#fafbfe" rx="4" />
      {yT.map(v => { const y = p.t + ch - (v / mx) * ch; return (<g key={v}><line x1={p.l} y1={y} x2={p.l + cw} y2={y} stroke={C.brd} strokeWidth=".5" /><text x={p.l - 6} y={y + 3} textAnchor="end" fill={C.dim} fontSize="8" fontFamily="monospace">{v >= 1e6 ? (v / 1e6).toFixed(1) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "k" : v}</text></g>); })}
      {xT.map(wk => { const x = p.l + ((wk - 1) / (NW - 1)) * cw; return (<g key={wk}><line x1={x} y1={p.t} x2={x} y2={p.t + ch} stroke={C.brd} strokeWidth=".3" /><text x={x} y={h - 5} textAnchor="middle" fill={C.dim} fontSize="7" fontFamily="monospace">{WL[wk - 1] || "S" + wk}</text></g>); })}
      {res.map((r, i) => {
        if (r.avg === 0) return null;
        const col = RC[i % 6];
        const pts = r.data.map((d, j) => ({ x: p.l + (j / (NW - 1)) * cw, y: p.t + ch - (Math.max(d.inv, 0) / mx) * ch }));
        const area = pts.map((pt, j) => `${j === 0 ? "M" : "L"}${pt.x},${pt.y}`).join(" ") + ` L${pts[pts.length-1].x},${p.t+ch} L${pts[0].x},${p.t+ch} Z`;
        return (<g key={i}>
          <path d={area} fill={col} opacity=".08" />
          <path d={ln(pts)} fill="none" stroke={col} strokeWidth="2" opacity=".85" />
          {r.data.map((d, j) => d.inv > 0 ? <circle key={j} cx={p.l + (j / (NW - 1)) * cw} cy={p.t + ch - (d.inv / mx) * ch} r="2.5" fill={col} opacity=".6" /> : null)}
        </g>);
      })}
    </svg>
  );
}

/* ── MAIN ── */
export default function App() {
  const [skus, setSkus] = useState(mkSKUs);
  const [rms, setRms] = useState(mkRMs);
  const [bom, setBom] = useState(mkBOM);
  const [pos, setPos] = useState(mkPOs);
  const [vals, setVals] = useState(mkVals);
  const [tab, setTab] = useState("rampup");

  const uRM = useCallback((i, f, v) => {
    if (f === "u") {
      /* auto-convert CM <-> M */
      const old = rms[i].u;
      if (old === v) return;
      const fac = (old === "CM" && v === "M") ? 0.01 : (old === "M" && v === "CM") ? 100 : 1;
      setRms(p => p.map((x, j) => j !== i ? x : { ...x, u: v, stock: Math.round(x.stock * fac * 1e3) / 1e3 }));
      const rid = rms[i].id;
      setBom(p => { const n = { ...p }; Object.keys(n).forEach(k => { if (n[k][rid] != null) n[k] = { ...n[k], [rid]: Math.round(n[k][rid] * fac * 1e5) / 1e5 }; }); return n; });
      setPos(p => { if (!p[rid]) return p; return { ...p, [rid]: p[rid].map(po => ({ ...po, q: Math.round(po.q * fac * 1e3) / 1e3 })) }; });
    } else {
      setRms(p => p.map((x, j) => j === i ? { ...x, [f]: v } : x));
    }
  }, [rms]);

  const addRM = () => { const id = "rm" + Date.now(); setRms(p => [...p, { id, name: "New Material", u: "CM", stock: 0, lt: 4, sf: 1.5, scrap: 0 }]); setPos(p => ({ ...p, [id]: [{ q: 100000, w: 1, lt: 4, on: true }] })); };
  const delRM = i => { const id = rms[i].id; setRms(p => p.filter((_, j) => j !== i)); setBom(p => { const n = { ...p }; Object.keys(n).forEach(k => { const b = { ...n[k] }; delete b[id]; n[k] = b; }); return n; }); setPos(p => { const n = { ...p }; delete n[id]; return n; }); };

  const res = useMemo(() => sim(rms, skus, bom, pos, vals), [rms, skus, bom, pos, vals]);
  const actR = res.filter(r => r.avg > 0);
  const mx = useMemo(() => { let m = 0; res.forEach(r => r.data.forEach(d => { if (d.inv > m) m = d.inv; })); return Math.max(m, 1000); }, [res]);
  const totSO = actR.reduce((s, r) => s + r.so, 0);
  const risk = actR.filter(r => r.so > 0).length;

  const TABS = [["rampup", "📊 Ramp-Up"], ["val", "🔬 Validations"], ["bom", "📋 BOM"], ["po", "📦 Purchase Orders"], ["sim", "📈 Simulation"]];

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.txt, fontFamily: "'Segoe UI',system-ui,sans-serif", padding: 14 }}>
      <style>{`
        input[type="range"]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#fff;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.3);border:2px solid #94a3b8}
        input[type="range"]::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#fff;cursor:pointer;border:2px solid #94a3b8}
        *{box-sizing:border-box}::selection{background:#0891b230}input::placeholder{color:${C.dim}}table td,table th{white-space:nowrap}
        input[type="text"]:hover{background:#dbeafe !important}
        select:hover{background:#dbeafe !important;border-color:#818cf8 !important}
      `}</style>

      <div style={{ textAlign: "center", marginBottom: 14 }}>
        <div style={{ fontSize: 9, letterSpacing: 4, color: C.dim, textTransform: "uppercase", fontFamily: "monospace" }}>Production Ramp-Up & Material Planning</div>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "2px 0", fontFamily: "monospace" }}>Inventory Simulator</h1>
        <div style={{ fontSize: 11, color: C.mut }}>{skus.filter(s => s.on).length} active SKUs • {rms.length} RM • {NW} weeks • CM↔M auto-conversion</div>
      </div>

      <div style={{ display: "flex", gap: 3 }}>
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} style={{ padding: "8px 16px", borderRadius: "8px 8px 0 0", border: `1px solid ${C.brd}`, borderBottom: tab === k ? "2px solid #0891b2" : `1px solid ${C.brd}`, background: tab === k ? C.card : C.bg, color: tab === k ? C.acc : C.mut, fontWeight: 700, fontSize: 11, fontFamily: "monospace", cursor: "pointer" }}>{l}</button>)}
      </div>

      <div style={{ background: C.card, border: `1px solid ${C.brd}`, borderRadius: "0 8px 8px 8px", padding: 16, boxShadow: "0 1px 3px rgba(0,0,0,.04)" }}>

        {tab === "rampup" && <>
          <div style={{ fontSize: 10, color: C.dim, fontFamily: "monospace", marginBottom: 10 }}>✎ Shaded fields are editable — click to change names, volumes. Toggle SKUs on/off.</div>
          <RampGrid skus={skus} set={setSkus} />
        </>}

        {tab === "val" && <>
          <div style={{ fontSize: 10, color: C.dim, fontFamily: "monospace", marginBottom: 10 }}>✎ PQ Validations — one-time quantities added to the ramp-up volume on the specified week.</div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, fontFamily: "monospace" }}>
              <thead>
                <tr style={{ background: "#1e293b" }}>
                  <th style={{ padding: "8px 12px", color: "#fff", fontWeight: 700, textAlign: "left", fontSize: 10, minWidth: 140 }}>SKU</th>
                  <th style={{ padding: "8px 12px", color: "#fff", fontWeight: 700, textAlign: "center", fontSize: 10, width: 40 }}>ON</th>
                  <th style={{ padding: "8px 12px", color: "#fff", fontWeight: 700, textAlign: "right", fontSize: 10, minWidth: 120 }}>PQ Qty (pcs)</th>
                  <th style={{ padding: "8px 12px", color: "#fff", fontWeight: 700, textAlign: "center", fontSize: 10, minWidth: 120 }}>PQ Date</th>
                  <th style={{ padding: "8px 12px", color: "#fff", fontWeight: 700, textAlign: "center", fontSize: 10, minWidth: 100 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {skus.map((s, si) => {
                  const v = vals[s.id] || { qty: 0, w: 1, on: false };
                  const isOn = v.on;
                  const hasBom = rms.some(r => bom[s.id]?.[r.id] > 0);
                  return (
                    <tr key={s.id} style={{ borderBottom: `1px solid ${C.brd}`, background: isOn ? `${SC[si % 6]}06` : "transparent", opacity: s.on ? 1 : 0.4 }}>
                      <td style={{ padding: "8px 12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <div style={{ width: 8, height: 8, borderRadius: "50%", background: SC[si % 6] }} />
                          <span style={{ fontWeight: 700, color: SC[si % 6] }}>{s.name}</span>
                          {!hasBom && <span style={{ fontSize: 8, padding: "1px 5px", borderRadius: 4, background: `${C.warn}15`, color: C.warn }}>no BOM</span>}
                        </div>
                      </td>
                      <td style={{ padding: "4px 12px", textAlign: "center" }}>
                        <input type="checkbox" checked={isOn}
                          onChange={() => setVals(p => ({ ...p, [s.id]: { ...v, on: !isOn } }))}
                          style={{ cursor: "pointer", width: 16, height: 16, accentColor: SC[si % 6] }} />
                      </td>
                      <td style={{ padding: "4px 12px", textAlign: "right" }}>
                        <Cell val={v.qty} fmt={fN} color={isOn ? C.txt : C.dim} w={100}
                          onSave={d => { const n = parseInt(d.replace(/,/g, "")); setVals(p => ({ ...p, [s.id]: { ...v, qty: isNaN(n) ? 0 : Math.max(0, n) } })); }} />
                      </td>
                      <td style={{ padding: "4px 12px", textAlign: "center" }}>
                        <select value={v.w} onChange={e => setVals(p => ({ ...p, [s.id]: { ...v, w: parseInt(e.target.value) } }))}
                          style={{ ...selStyle, fontSize: 10, color: isOn ? C.acc : C.dim, minWidth: 90 }}>
                          {WL.map((lbl, wi) => <option key={wi} value={wi + 1}>{lbl}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: "4px 12px", textAlign: "center" }}>
                        {isOn && v.qty > 0
                          ? <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 4, background: `${C.grn}15`, color: C.grn, fontWeight: 700 }}>PQ: {fN(v.qty)} pcs → {WL[v.w - 1]}</span>
                          : <span style={{ fontSize: 10, color: C.dim }}>—</span>
                        }
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {Object.values(vals).some(v => v.on && v.qty > 0) && (
            <div style={{ marginTop: 12, padding: 10, background: `${C.acc}06`, borderRadius: 8, border: `1px solid ${C.acc}20` }}>
              <div style={{ fontSize: 10, color: C.acc, fontWeight: 700, fontFamily: "monospace", marginBottom: 4 }}>PQ impact summary on RM consumption:</div>
              {rms.map((rm, ri) => {
                let extra = 0;
                skus.forEach(s => {
                  const v = vals[s.id];
                  if (v && v.on && v.qty > 0) extra += v.qty * (bom[s.id]?.[rm.id] || 0) * (1 + (rm.scrap || 0) / 100);
                });
                if (extra === 0) return null;
                return (
                  <div key={rm.id} style={{ fontSize: 10, color: C.txt, fontFamily: "monospace", marginTop: 2 }}>
                    <span style={{ color: RC[ri % 6], fontWeight: 700 }}>{rm.name}</span>: +{fN(Math.round(extra))} {rm.u} extra consumption from PQ
                  </div>
                );
              })}
            </div>
          )}
        </>}

        {tab === "bom" && <>
          <div style={{ fontSize: 10, color: C.dim, fontFamily: "monospace", marginBottom: 10 }}>✎ Shaded fields are editable — names, units (CM↔M auto-converts), and BOM Qty per cell.</div>
          <BOMGrid skus={skus} rms={rms} bom={bom} setBom={setBom} uRM={uRM} />
        </>}

        {tab === "po" && <>
          <div style={{ fontSize: 10, color: C.dim, fontFamily: "monospace", marginBottom: 10 }}>✎ Shaded fields are editable — names, units, Qty and arrival week. "+ PO" to add.</div>
          <POGrid rms={rms} pos={pos} setPos={setPos} uRM={uRM} />
        </>}

        {tab === "sim" && <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
            <KPI label="Stockout Wks" value={totSO} unit="sem" bad={totSO > 4 ? 2 : totSO > 1 ? 1 : 0} />
            <KPI label="RM at Risk" value={risk} unit={"/ " + actR.length} bad={risk > 1 ? 2 : risk > 0 ? 1 : 0} />
          </div>

          <div style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 6 }}>
              <div style={{ fontSize: 9, letterSpacing: 2, color: C.dim, textTransform: "uppercase", fontFamily: "monospace" }}>RM Inventory — Variable consumption by ramp-up</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {rms.map((r, i) => res[i].avg > 0 && (
                  <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 3 }}>
                    <div style={{ width: 10, height: 3, borderRadius: 2, background: RC[i % 6] }} />
                    <span style={{ fontSize: 9, color: C.mut, fontFamily: "monospace" }}>{r.name} ({r.u})</span>
                  </div>
                ))}
              </div>
            </div>
            {actR.length > 0 ? <Chart res={res} rms={rms} mx={mx} /> : <div style={{ padding: 30, textAlign: "center", color: C.dim }}>Enable SKUs and configure BOM</div>}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: rms.length <= 3 ? "1fr 1fr 1fr" : "1fr 1fr 1fr 1fr", gap: 10 }}>
            {rms.map((rm, idx) => {
              const r = res[idx], col = RC[idx % 6], dead = r.avg === 0;
              const used = skus.filter(s => s.on && bom[s.id]?.[rm.id] > 0);
              const npo = (pos[rm.id] || []).filter(p => p.on !== false).length;
              const npoTotal = (pos[rm.id] || []).length;
              return (
                <div key={rm.id} style={{ background: C.card, border: `1px solid ${dead ? C.off : C.brd}`, borderRadius: 8, overflow: "hidden", opacity: dead ? .45 : 1 }}>
                  <div style={{ padding: "8px 10px 6px", borderBottom: `1px solid ${C.brd}`, display: "flex", alignItems: "center", gap: 5 }}>
                    <div style={{ width: 7, height: 7, borderRadius: "50%", background: dead ? C.off : col, flexShrink: 0 }} />
                    <input type="text" value={rm.name} onChange={e => uRM(idx, "name", e.target.value)}
                      style={{ ...nameStyle, flex: 1, fontSize: 12, fontWeight: 700, color: dead ? C.off : C.txt, minWidth: 0 }} />
                    <select value={rm.u} onChange={e => uRM(idx, "u", e.target.value)}
                      style={{ ...selStyle, color: C.txt }}>
                      <option value="CM">CM</option><option value="M">M</option>
                    </select>
                    {rms.length > 1 && <span onClick={() => delRM(idx)} style={{ cursor: "pointer", fontSize: 13, color: C.dim }}>×</span>}
                  </div>
                  {used.length > 0 && <div style={{ padding: "3px 10px", display: "flex", gap: 3, flexWrap: "wrap" }}>
                    {used.map(s => { const si = skus.indexOf(s); return <span key={s.id} style={{ fontSize: 8, padding: "1px 5px", borderRadius: 6, background: `${SC[si % 6]}15`, color: SC[si % 6], fontFamily: "monospace", fontWeight: 600 }}>{s.name}</span>; })}
                  </div>}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 3, padding: "4px 10px" }}>
                    <div style={{ textAlign: "center", padding: 3, background: `${col}08`, borderRadius: 4 }}>
                      <div style={{ fontSize: 8, color: C.dim, textTransform: "uppercase" }}>Consumption/wk</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: col, fontFamily: "monospace" }}>{fN(Math.round(r.avg))} {rm.u}</div>
                    </div>
                    <div style={{ textAlign: "center", padding: 3, background: `${C.warn}08`, borderRadius: 4 }}>
                      <div style={{ fontSize: 8, color: C.dim, textTransform: "uppercase" }}>Stockout</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: r.so > 0 ? C.red : C.grn, fontFamily: "monospace" }}>{r.so > 0 ? r.so + " wks" : "✓"}</div>
                    </div>
                    <div style={{ textAlign: "center", padding: 3, background: `${C.acc}08`, borderRadius: 4 }}>
                      <div style={{ fontSize: 8, color: C.dim, textTransform: "uppercase" }}>POs</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: C.acc, fontFamily: "monospace" }}>{npo}/{npoTotal}</div>
                    </div>
                  </div>
                  <div style={{ padding: "6px 10px 10px", fontSize: 11 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <span style={{ color: C.mut }}>Initial Stock</span>
                      <Cell val={rm.stock} fmt={fN} color={col} w={90} onSave={d => { const n = parseFloat(d.replace(/,/g, "")); uRM(idx, "stock", isNaN(n) ? 0 : Math.max(0, n)); }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <span style={{ color: C.mut }}>Lead Time</span>
                      <Cell val={rm.lt} fmt={v => v + " wks"} color={col} w={60} onSave={d => { const n = parseInt(d); uRM(idx, "lt", isNaN(n) ? 1 : Math.max(1, Math.min(24, n))); }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ color: C.mut }}>Safety Factor</span>
                      <Cell val={rm.sf} fmt={v => v + "x"} color={col} w={60} onSave={d => { const n = parseFloat(d); uRM(idx, "sf", isNaN(n) ? 1 : Math.max(1, Math.min(3, n))); }} />
                    </div>
                  </div>
                </div>
              );
            })}
            <div onClick={addRM} style={{ background: C.bg, border: `2px dashed ${C.brd}`, borderRadius: 8, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", minHeight: 180 }}
              onMouseEnter={e => e.currentTarget.style.borderColor = C.acc} onMouseLeave={e => e.currentTarget.style.borderColor = C.brd}>
              <div style={{ fontSize: 24, color: C.dim }}>+</div>
              <div style={{ fontSize: 10, color: C.dim, fontFamily: "monospace" }}>Add Material</div>
            </div>
          </div>
        </>}
      </div>

      <div style={{ textAlign: "center", marginTop: 12, fontSize: 8, color: C.dim, fontFamily: "monospace" }}>
        Consumption = Σ(Ramp-up Vol × BOM Qty) • Scheduled POs • CM↔M auto-converts BOM + Stock + POs
      </div>
    </div>
  );
}
