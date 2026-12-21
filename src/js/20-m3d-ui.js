/* ===== 3D viewer (DOM): canvas + turn/zoom + numbered parts + notes ===== */
const M3V = (() => {
  const ST = new WeakMap(), live = new Set(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const parseRGB = s => {
    s = (s || '').trim(); let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    m = s.match(/rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/); return m ? [+m[1], +m[2], +m[3]] : null;
  };
  const legIdx = S => S.parts.map((p, i) => i).filter(i => S.parts[i].leg !== false && S.parts[i].anchor);

  function html(id) {
    const L = SCN.LIST[id], c = L.ctl, alt = SCN.ALT[id] || L.t;
    const ctl = c.type === 'toggle'
      ? `<div class="seg" role="group" aria-label="${esc(L.t)}: view">${c.labels.map((l, i) => `<button type="button" class="${(i === 1) === !!c.def ? 'on' : ''}" data-a="m3Tog" data-v="${i}">${esc(l)}</button>`).join('')}</div>`
      : `<div class="m3-steps"><button type="button" class="btn sm" data-a="m3Step" data-d="-1" aria-label="Previous stage">◀</button><input type="range" class="m3-range" min="0" max="${c.labels.length - 1}" step="1" value="${c.def}" data-i="m3Range" aria-label="${esc(L.t)}: stage"><button type="button" class="btn sm" data-a="m3Step" data-d="1" aria-label="Next stage">▶</button></div><div class="m3-sn"><b></b><span class="tiny muted"></span></div>`;
    const tl = (d, g, t) => `<button type="button" data-a="m3Rot" data-d="${d}" aria-label="${t}">${g}</button>`;
    return `<figure class="m3" data-scene="${id}"><div class="m3-ctl">${ctl}</div>
      <div class="m3-cv"><canvas tabindex="0" role="img" aria-label="${esc(alt)}"></canvas></div>
      <div class="m3-tools" role="group" aria-label="Turn and zoom the model">${tl('l', '◀', 'Turn left')}${tl('r', '▶', 'Turn right')}${tl('u', '▲', 'Tilt up')}${tl('d', '▼', 'Tilt down')}${tl('zi', '+', 'Zoom in')}${tl('zo', '−', 'Zoom out')}${tl('reset', '⟲', 'Reset the view')}</div>
      <div class="m3-info" aria-live="polite"></div><ol class="m3-leg"></ol>
      <figcaption class="tiny faint">Simplified teaching model, not to scale; real bodies vary. Drag to turn, pinch or use + / − to zoom.${typeof srcLine === 'function' ? '<br>' + srcLine(SCN.SRC[id]) : ''}</figcaption></figure>`;
  }

  function build(v) {
    v.S = SCN.make(v.id, v.opt);
    const c = v.L.ctl; if (c.type === 'steps') v.stage = v.opt[c.k] | 0;
    v.sel = v.selId ? v.S.parts.findIndex(p => p.id === v.selId) : -1; if (v.sel < 0) v.selId = null;
  }
  function size(v) {
    const r = v.cv.getBoundingClientRect(); if (r.width < 10 || r.height < 10) return false;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1); v.w = r.width; v.h = r.height; v.dpr = dpr;
    v.cv.width = Math.round(r.width * dpr); v.cv.height = Math.round(r.height * dpr);
    const cs = getComputedStyle(v.el); v.bg = parseRGB(cs.getPropertyValue('--card')) || [250, 250, 250]; v.acc = (cs.getPropertyValue('--accent') || '#d4447c').trim() || '#d4447c';
    return true;
  }
  function schedule(v) { if (!v.raf && v.ctx) v.raf = requestAnimationFrame(() => draw(v)); }
  function drop(v) { if (v.raf) cancelAnimationFrame(v.raf); v.raf = 0; if (v.ro) v.ro.disconnect(); live.delete(v); ST.delete(v.el); }

  function draw(v) {
    v.raf = 0; if (!v.el.isConnected) return drop(v);
    const { ctx, S } = v; if (!ctx || !S || !v.w) return;
    const cam = { yaw: v.yaw, pitch: v.pitch, zoom: v.zoom * (S.zoom0 || 1), w: v.w, h: v.h, px: v.px, py: v.py }, R = v.R = M3D.project(S, cam), { sx, sy } = R, T = S.T, tp = S.tp;
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); ctx.clearRect(0, 0, v.w, v.h); ctx.lineJoin = 'round';
    const sg = v.sel >= 0 ? S.parts[v.sel].grp : null;
    for (let i = 0; i < R.n; i++) {
      const t = R.order[i], pi = tp[t], p = S.parts[pi], a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], st = sg == null ? 0 : p.grp === sg ? 2 : 1, col = M3D.rgba(S, pi, R.q[i], st, v.bg);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx[a], sy[a]); ctx.lineTo(sx[b], sy[b]); ctx.lineTo(sx[c], sy[c]); ctx.closePath(); ctx.fill();
      if ((p.a == null ? 1 : p.a) > 0.85 && st !== 1) { ctx.strokeStyle = col; ctx.lineWidth = 0.7; ctx.stroke(); }
    }
    const mk = M3D.marks(S, cam); v.mk = mk; ctx.font = '700 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    legIdx(S).forEach((pi, n) => {
      const m = mk[pi], on = pi === v.sel; ctx.beginPath(); ctx.arc(m.x, m.y, 10, 0, 6.2832);
      ctx.fillStyle = on ? v.acc : 'rgba(24,24,34,.86)'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(String(n + 1), m.x, m.y + 0.5);
    });
  }

  function info(v) {
    const S = v.S, id = v.id, el = v.el, I = SCN.INFO[id] || {}; let h;
    if (v.sel >= 0) { const p = S.parts[v.sel], n = legIdx(S).indexOf(v.sel); h = `<b>${n >= 0 ? n + 1 + '. ' : ''}${esc(p.name)}</b><p>${esc(I[p.id] || '')}</p>`; }
    else if (v.L.ctl.type === 'steps') { const st = (SCN.STAGE[id] || [])[v.stage]; h = `<b>${esc(v.L.ctl.labels[v.stage])}</b><p>${esc(st ? st.x : '')}</p>`; }
    else h = `<b>${esc(v.L.t)}</b><p>${id === 'breast' ? esc(SCN.BREAST_NOTE) : 'Drag the model to turn it. Tap a numbered part, or choose it from the list, to read about it.'}</p>`;
    el.querySelector('.m3-info').innerHTML = h;
    el.querySelector('.m3-leg').innerHTML = legIdx(S).map((pi, n) => `<li><button type="button" class="m3-lg${pi === v.sel ? ' on' : ''}" data-a="m3Pick" data-p="${esc(S.parts[pi].id)}" aria-pressed="${pi === v.sel}"><b>${n + 1}</b><span>${esc(S.parts[pi].name)}</span></button></li>`).join('');
    const c = v.L.ctl;
    if (c.type === 'steps') { const sn = el.querySelector('.m3-sn'); sn.firstChild.textContent = c.labels[v.stage]; sn.lastChild.textContent = `${v.stage + 1} of ${c.labels.length}`; const r = el.querySelector('.m3-range'); if (+r.value !== v.stage) r.value = v.stage; }
    else el.querySelectorAll('.seg button').forEach((b, i) => b.classList.toggle('on', (i === 1) === !!v.opt[c.k]));
  }
  function select(v, id) { v.selId = id && v.selId !== id ? id : null; v.sel = v.selId ? v.S.parts.findIndex(p => p.id === v.selId) : -1; info(v); schedule(v); }
  function rebuild(v) { build(v); info(v); schedule(v); }

  function tap(v, e) {
    const r = v.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!v.R) return;
    let hit = null; if (v.mk) legIdx(v.S).forEach(pi => { const m = v.mk[pi]; if (Math.hypot(m.x - x, m.y - y) <= 15) hit = v.S.parts[pi].id; });
    if (!hit) { const pi = M3D.pick(v.S, v.R, x, y); hit = pi >= 0 ? v.S.parts[pi].grp : null; }
    if (hit) { if (!v.S.parts.some(p => p.id === hit)) hit = v.S.parts.find(p => p.grp === hit).id; select(v, hit); } else if (v.selId) select(v, v.selId);
  }
  function bind(v) {
    const cv = v.cv, dist = () => { const a = [...v.ptr.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (_) { } v.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (v.ptr.size === 1) { v.moved = 0; v.t0 = Date.now(); } if (v.ptr.size === 2) { v.d0 = dist(); v.z0 = v.zoom; v.moved = 99; } });
    cv.addEventListener('pointermove', e => {
      const p = v.ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; v.moved += Math.abs(dx) + Math.abs(dy);
      if (v.ptr.size === 2) v.zoom = clamp(v.z0 * dist() / v.d0, 0.6, 3); else { v.yaw += dx * 0.01; v.pitch = clamp(v.pitch + dy * 0.01, -1.4, 1.4); }
      schedule(v);
    });
    cv.addEventListener('pointerup', e => { if (!v.ptr.delete(e.pointerId)) return; if (v.moved < 8 && Date.now() - v.t0 < 700 && !v.ptr.size) tap(v, e); });
    cv.addEventListener('pointercancel', e => { v.ptr.delete(e.pointerId); });
    cv.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); v.zoom = clamp(v.zoom * (e.deltaY < 0 ? 1.08 : 0.92), 0.6, 3); schedule(v); }, { passive: false });
    cv.addEventListener('keydown', e => {
      const k = e.key, s = 0.12;
      if (k === 'ArrowLeft') v.yaw -= s; else if (k === 'ArrowRight') v.yaw += s; else if (k === 'ArrowUp') v.pitch = clamp(v.pitch - s, -1.4, 1.4); else if (k === 'ArrowDown') v.pitch = clamp(v.pitch + s, -1.4, 1.4);
      else if (k === '+' || k === '=') v.zoom = clamp(v.zoom * 1.1, 0.6, 3); else if (k === '-') v.zoom = clamp(v.zoom / 1.1, 0.6, 3); else if (k === 'Escape' && v.selId) { select(v, v.selId); } else return;
      e.preventDefault(); schedule(v);
    });
  }

  function mount(root) {
    root.querySelectorAll('.m3').forEach(el => {
      if (ST.has(el)) return; const id = el.dataset.scene, L = SCN.LIST[id]; if (!L) return;
      const v = { el, id, L, cv: el.querySelector('canvas'), yaw: L.yaw, pitch: L.pitch, zoom: 1, px: 0, py: 0, sel: -1, selId: null, opt: { [L.ctl.k]: L.ctl.def }, ptr: new Map(), stage: 0 };
      v.ctx = v.cv.getContext && v.cv.getContext('2d'); ST.set(el, v); live.add(v); build(v); info(v);
      if (!v.ctx) { el.classList.add('m3-off'); return; }
      bind(v); if (size(v)) schedule(v);
      if (window.ResizeObserver) { v.ro = new ResizeObserver(() => { if (size(v)) schedule(v); }); v.ro.observe(v.cv); } else addEventListener('resize', () => { if (size(v)) schedule(v); });
    });
  }
  function unmount(root) { root.querySelectorAll('.m3').forEach(el => { const v = ST.get(el); if (v) drop(v); }); }
  const of = el => { const f = el.closest('.m3'); return f && ST.get(f); };
  const api = { html, mount, unmount, of, live: () => live.size, state: el => ST.get(el) };

  A.m3Rot = el => {
    const v = of(el); if (!v) return; const d = el.dataset.d, s = 0.2;
    if (d === 'l') v.yaw -= s; else if (d === 'r') v.yaw += s; else if (d === 'u') v.pitch = clamp(v.pitch - s, -1.4, 1.4); else if (d === 'd') v.pitch = clamp(v.pitch + s, -1.4, 1.4);
    else if (d === 'zi') v.zoom = clamp(v.zoom * 1.2, 0.6, 3); else if (d === 'zo') v.zoom = clamp(v.zoom / 1.2, 0.6, 3); else if (d === 'reset') { v.yaw = v.L.yaw; v.pitch = v.L.pitch; v.zoom = 1; v.px = v.py = 0; }
    schedule(v);
  };
  A.m3Tog = el => { const v = of(el); if (!v) return; v.opt[v.L.ctl.k] = el.dataset.v === '1'; rebuild(v); };
  A.m3Step = el => { const v = of(el); if (!v) return; const c = v.L.ctl; v.opt[c.k] = clamp(v.stage + (+el.dataset.d), 0, c.labels.length - 1); rebuild(v); };
  INP.m3Range = el => { const v = of(el); if (!v) return; v.opt[v.L.ctl.k] = clamp(+el.value | 0, 0, v.L.ctl.labels.length - 1); rebuild(v); };
  A.m3Pick = el => { const v = of(el); if (v) select(v, el.dataset.p); };
  return api;
})();
