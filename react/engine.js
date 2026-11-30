/* Renders the board and implements pan / zoom / navigation */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const vp = $("#viewport"), board = $("#board");
  const STORE = { view: "reactCS.view", done: "reactCS.done", wheel: "reactCS.wheel", theme: "reactCS.theme" };
  const TOPBAR = 58, MIN_S = 0.04, MAX_S = 5, FAR_S = 0.42;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

  /* ---------------- rendering ---------------- */
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const inline = s => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>");

  const KW = new Set("const let var function return if else for of in new import from export default async await try catch finally throw class extends static type interface typeof null undefined true false while switch case break this".split(" "));
  const RE_JS = /(\{\/\*[\s\S]*?\*\/\}|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w.]*|\/>)|([A-Za-z_$][\w$]*)|(\b\d[\d_.]*\b)/g;
  const RE_SH = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(npm|npx|pnpm|yarn|cd|git)\b/g;

  function highlight(code, lang) {
    const re = lang === "bash" ? RE_SH : RE_JS;
    re.lastIndex = 0;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const t = m[0];
      let cls = "";
      if (m[1]) cls = "c";
      else if (m[2]) cls = "s";
      else if (lang === "bash") cls = "k";
      else if (m[3]) cls = "t";
      else if (m[4]) {
        if (KW.has(t)) cls = "k";
        else if (/^use[A-Z]/.test(t) || t === "use") cls = "h";
        else if (code[re.lastIndex] === "(") cls = "f";
        else if (/^[A-Z]/.test(t)) cls = "C";
      } else if (m[5]) cls = "n";
      out += cls ? `<span class="tk-${cls}">${esc(t)}</span>` : esc(t);
      last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  const CODES = [];
  function block(b) {
    switch (b.k) {
      case "p": return `<p>${inline(b.s)}</p>`;
      case "h": return `<h4>${inline(b.s)}</h4>`;
      case "ul": return `<ul>${b.a.map(x => `<li>${inline(x)}</li>`).join("")}</ul>`;
      case "ol": return `<ol>${b.a.map(x => `<li>${inline(x)}</li>`).join("")}</ol>`;
      case "tip": return `<div class="tip">${inline(b.s)}</div>`;
      case "warn": return `<div class="warn">${inline(b.s)}</div>`;
      case "raw": return b.s;
      case "table":
        return `<table class="tb"><thead><tr>${b.h.map(x => `<th>${inline(x)}</th>`).join("")}</tr></thead><tbody>${
          b.rows.map(r => `<tr>${r.map(x => `<td>${inline(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
      case "code":
        CODES.push(b.s);
        return `<div class="code"><span class="lang">${esc(b.lang)}</span><button class="copy" data-ci="${CODES.length - 1}" title="Copy code">Copy</button><pre>${highlight(b.s, b.lang)}</pre></div>`;
    }
    return "";
  }
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const stages = window.CS.stages;
  const CARDS = [];
  let n = 0;
  const pad2 = i => String(i).padStart(2, "0");

  board.innerHTML = `
    <div class="hero">
      <svg class="hero-logo" viewBox="-11.5 -10.23 23 20.46"><circle r="2.05" fill="currentColor"/><g stroke="currentColor" stroke-width="1" fill="none"><ellipse rx="11" ry="4.2"/><ellipse rx="11" ry="4.2" transform="rotate(60)"/><ellipse rx="11" ry="4.2" transform="rotate(120)"/></g></svg>
      <h1>React Cheat Sheet</h1>
      <p class="hero-sub">Every core React concept on one giant board, in learning order — from JSX to Server Components. Zoom out to see the map, zoom in to read.</p>
      <div class="path">${stages.map((s, i) =>
        `${i ? '<span class="arrow">→</span>' : ""}<button class="pill" style="--c:${s.color}" data-goto="stage-${s.id}"><b>${pad2(i + 1)}</b>${esc(s.title)}</button>`).join("")}</div>
      <div class="howto"><span><b>Scroll / pinch</b> zoom</span><span><b>Drag</b> pan</span><span><b>Double-click</b> card to focus</span><span><b>N / P</b> next / previous concept</span><span><b>/</b> search</span></div>
    </div>
    <div class="stages">${stages.map((s, i) => `
      <section class="stage${s.full ? " full" : ""}" id="stage-${s.id}" style="--c:${s.color}">
        <div class="stage-head">
          <div class="stage-num">${pad2(i + 1)}</div>
          <div><div class="stage-title">${esc(s.title)}</div><div class="stage-sub">${esc(s.sub)}</div></div>
          <div class="stage-meta">${s.cards.length} concepts · ${esc(s.meta)}</div>
        </div>
        <div class="cols">${'<div class="col"></div>'.repeat(s.cols)}</div>
      </section>`).join("")}
    </div>
    <div class="footer">React 19.2 era · Official docs: react.dev · Made for learning — keep zooming 🔍</div>`;

  // masonry: drop each card (in order) into the currently shortest column
  const tmp = document.createElement("div");
  stages.forEach(s => {
    const stageEl = document.getElementById("stage-" + s.id);
    const cols = [...stageEl.querySelectorAll(".col")];
    s.cards.forEach(c => {
      n++;
      const id = "c-" + slug(c.t);
      tmp.innerHTML = `<article class="card" id="${id}" data-title="#${n} ${esc(c.t)}">
        <header><span class="num">#${n}</span><h3>${inline(c.t)}</h3><button class="chk" title="Mark as learned">✓</button></header>
        <div class="body">${c.b.map(block).join("")}</div></article>`;
      const el = tmp.firstElementChild;
      const col = cols.reduce((a, b) => (b.offsetHeight < a.offsetHeight ? b : a));
      col.appendChild(el);
      CARDS.push({ id, n, el, title: c.t, stage: s, text: el.textContent.toLowerCase() });
    });
  });

  /* ---------------- view transform ---------------- */
  let X = 0, Y = 0, S = 1, raf = 0, idleT = 0;
  const zoomPct = $("#zoomPct");

  function apply() {
    board.style.transform = `translate(${X}px,${Y}px) scale(${S})`;
    zoomPct.textContent = Math.round(S * 100) + "%";
    const far = S < FAR_S;
    board.classList.toggle("far", far);
    if (far) board.style.setProperty("--farfs", Math.min(62, 15 / S).toFixed(1) + "px");
    board.classList.add("moving");
    clearTimeout(idleT);
    idleT = setTimeout(() => { board.classList.remove("moving"); save(STORE.view, { X, Y, S }); }, 180);
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawMini(); });
  }
  function zoomAt(cx, cy, f) {
    const ns = clamp(S * f, MIN_S, MAX_S), k = ns / S;
    X = cx - (cx - X) * k; Y = cy - (cy - Y) * k; S = ns;
    apply();
  }
  const center = () => ({ x: innerWidth / 2, y: (innerHeight + TOPBAR) / 2 });

  let anim = 0;
  const stopAnim = () => { if (anim) cancelAnimationFrame(anim); anim = 0; };
  function animateTo(tx, ty, ts, dur = 700) {
    stopAnim();
    const c = center(), s0 = S, s1 = ts;
    const b0 = { x: (c.x - X) / S, y: (c.y - Y) / S }, b1 = { x: (c.x - tx) / ts, y: (c.y - ty) / ts };
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      S = Math.exp(Math.log(s0) + (Math.log(s1) - Math.log(s0)) * e);
      X = c.x - (b0.x + (b1.x - b0.x) * e) * S;
      Y = c.y - (b0.y + (b1.y - b0.y) * e) * S;
      apply();
      anim = t < 1 ? requestAnimationFrame(step) : 0;
    };
    anim = requestAnimationFrame(step);
  }
  // element rect in untransformed board coordinates
  function rectOf(el) {
    const r = el.getBoundingClientRect();
    return { x: (r.left - X) / S, y: (r.top - Y) / S, w: r.width / S, h: r.height / S };
  }
  function flyToRect(r, { pad = 40, max = 1.2, readable = false } = {}) {
    const vw = innerWidth, vh = innerHeight - TOPBAR;
    let s = Math.min((vw - 2 * pad) / r.w, (vh - 2 * pad) / r.h, max);
    if (readable && s < 0.85) s = Math.min((vw - 2 * pad) / r.w, max); // fit width, align top
    s = clamp(s, MIN_S, MAX_S);
    const tx = (vw - r.w * s) / 2 - r.x * s;
    const ty = r.h * s > vh - 2 * pad ? TOPBAR + pad - r.y * s : TOPBAR + (vh - r.h * s) / 2 - r.y * s;
    animateTo(tx, ty, s);
  }
  const boardRect = () => ({ x: 0, y: 0, w: board.offsetWidth, h: board.offsetHeight });
  const fitAll = () => flyToRect(boardRect(), { pad: 16, max: 1 });

  let focused = null;
  function focusCard(c) {
    if (focused) focused.el.classList.remove("focus");
    focused = c;
    c.el.classList.add("focus");
    setTimeout(() => c.el.classList.remove("focus"), 1600);
    flyToRect(rectOf(c.el), { readable: true });
  }

  /* ---------------- pointer: pan & pinch ---------------- */
  const pts = new Map();
  let moved = 0, captured = false, suppressClick = false, pinch = null;
  const mid = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };

  vp.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    stopAnim(); hideToast();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { moved = 0; captured = false; }
    if (pts.size === 2) { pinch = mid(); vp.setPointerCapture(e.pointerId); }
  });
  vp.addEventListener("pointermove", e => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4 && !captured) { captured = true; vp.setPointerCapture(e.pointerId); vp.classList.add("dragging"); }
      if (captured) { X += dx; Y += dy; apply(); }
    } else if (pts.size === 2 && pinch) {
      const m = mid();
      moved += 10;
      X += m.x - pinch.x; Y += m.y - pinch.y;
      zoomAt(m.x, m.y, pinch.d ? m.d / pinch.d : 1);
      pinch = m;
    }
  });
  const end = e => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size < 2) pinch = null;
    if (pts.size === 0) {
      vp.classList.remove("dragging");
      if (moved > 4) suppressClick = true;
      captured = false;
    }
  };
  vp.addEventListener("pointerup", end);
  vp.addEventListener("pointercancel", end);
  vp.addEventListener("click", e => { if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
  vp.addEventListener("pointerdown", () => { suppressClick = false; }, true);

  /* ---------------- wheel / trackpad ---------------- */
  let wheelMode = load(STORE.wheel, "zoom");
  const wheelBtn = $("#wheelBtn");
  const setWheel = m => { wheelMode = m; save(STORE.wheel, m); wheelBtn.textContent = "Wheel: " + (m === "zoom" ? "Zoom" : "Pan"); };
  setWheel(wheelMode);
  wheelBtn.onclick = () => setWheel(wheelMode === "zoom" ? "pan" : "zoom");

  vp.addEventListener("wheel", e => {
    e.preventDefault(); stopAnim(); hideToast();
    let dx = e.deltaX, dy = e.deltaY;
    if (e.deltaMode === 1) { dx *= 16; dy *= 16; } else if (e.deltaMode === 2) { dx *= innerWidth; dy *= innerHeight; }
    if (e.ctrlKey || e.metaKey) return zoomAt(e.clientX, e.clientY, Math.exp(-clamp(dy, -60, 60) * 0.012)); // pinch
    if (e.shiftKey) { X -= dx || dy; if (dx) Y -= dy; return apply(); }
    if (wheelMode === "zoom") {
      if (dx) { X -= dx; apply(); }
      zoomAt(e.clientX, e.clientY, Math.exp(-clamp(dy, -120, 120) * 0.0022));
    } else { X -= dx; Y -= dy; apply(); }
  }, { passive: false });

  // Safari trackpad pinch
  let gScale = 1;
  vp.addEventListener("gesturestart", e => { e.preventDefault(); gScale = 1; });
  vp.addEventListener("gesturechange", e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.scale / gScale); gScale = e.scale; });
  vp.addEventListener("gestureend", e => e.preventDefault());

  /* ---------------- clicks on the board ---------------- */
  let done = new Set(load(STORE.done, []));
  function renderDone() {
    CARDS.forEach(c => {
      const d = done.has(c.id);
      c.el.classList.toggle("done", d);
      c.el.dataset.title = (d ? "✓ " : "") + "#" + c.n + " " + c.title;
      const t = tocItems.get(c.id); if (t) t.classList.toggle("done", d);
    });
    $("#progTxt").textContent = `${done.size}/${CARDS.length} learned`;
    $("#barFill").style.width = (100 * done.size / CARDS.length) + "%";
    drawMini();
  }

  board.addEventListener("click", e => {
    const copy = e.target.closest(".copy");
    if (copy) return copyText(CODES[+copy.dataset.ci], copy);
    const chk = e.target.closest(".chk");
    if (chk) {
      const id = chk.closest(".card").id;
      done.has(id) ? done.delete(id) : done.add(id);
      save(STORE.done, [...done]);
      return renderDone();
    }
    const go = e.target.closest("[data-goto]");
    if (go) flyToRect(rectOf(document.getElementById(go.dataset.goto)), { pad: 30, max: 1 });
  });
  vp.addEventListener("dblclick", e => {
    if (e.target.closest("button")) return;
    const el = e.target.closest(".card");
    if (el) focusCard(CARDS.find(c => c.el === el));
    else {
      const st = e.target.closest(".stage-head");
      st ? flyToRect(rectOf(st.parentElement), { pad: 30, max: 1 }) : fitAll();
    }
  });

  function copyText(text, btn) {
    const ok = () => { btn.textContent = "Copied ✓"; btn.classList.add("ok"); setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("ok"); }, 1300); };
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch {}
      ta.remove();
    };
    navigator.clipboard ? navigator.clipboard.writeText(text).then(ok, fallback) : fallback();
  }

  /* ---------------- TOC ---------------- */
  const toc = $("#toc"), tocItems = new Map();
  toc.innerHTML = stages.map(s => `<div class="ts" style="--c:${s.color}" data-stage="stage-${s.id}">${esc(s.title)}</div>` +
    CARDS.filter(c => c.stage === s).map(c => `<button class="tc" data-id="${c.id}"><i>#${c.n}</i>${inline(c.title)}</button>`).join("")).join("");
  toc.querySelectorAll(".tc").forEach(b => tocItems.set(b.dataset.id, b));
  toc.addEventListener("click", e => {
    const b = e.target.closest(".tc");
    if (b) { const c = CARDS.find(x => x.id === b.dataset.id); cur = CARDS.indexOf(c); focusCard(c); if (innerWidth < 900) toc.classList.remove("open"); return; }
    const s = e.target.closest(".ts");
    if (s) flyToRect(rectOf(document.getElementById(s.dataset.stage)), { pad: 30, max: 1 });
  });
  $("#tocBtn").onclick = () => toc.classList.toggle("open");

  /* ---------------- next / prev ---------------- */
  let cur = -1;
  const step = d => { cur = clamp(cur + d, 0, CARDS.length - 1); focusCard(CARDS[cur]); };
  $("#nextBtn").onclick = () => step(1);
  $("#prevBtn").onclick = () => step(-1);

  /* ---------------- search ---------------- */
  const q = $("#q"), hitCount = $("#hitCount");
  let hits = [], hitI = -1;
  function search() {
    const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    CARDS.forEach(c => c.el.classList.remove("hit"));
    hits = words.length ? CARDS.filter(c => words.every(w => c.text.includes(w) || c.title.toLowerCase().includes(w))) : [];
    hits.forEach(c => c.el.classList.add("hit"));
    board.classList.toggle("searching", words.length > 0);
    hitI = -1;
    hitCount.textContent = words.length ? `${hits.length} found` : "";
    drawMini();
  }
  q.addEventListener("input", search);
  q.addEventListener("keydown", e => {
    if (e.key === "Enter" && hits.length) {
      hitI = (hitI + (e.shiftKey ? -1 : 1) + hits.length) % hits.length;
      hitCount.textContent = `${hitI + 1}/${hits.length}`;
      focusCard(hits[hitI]);
    } else if (e.key === "Escape") { q.value = ""; search(); q.blur(); }
  });

  /* ---------------- zoom buttons, theme, help ---------------- */
  const zoomBy = f => { const c = center(); stopAnim(); zoomAt(c.x, c.y, f); };
  $("#zoomIn").onclick = () => zoomBy(1.25);
  $("#zoomOut").onclick = () => zoomBy(0.8);
  $("#fitBtn").onclick = fitAll;
  $("#oneBtn").onclick = () => { const c = center(); const bx = (c.x - X) / S, by = (c.y - Y) / S; animateTo(c.x - bx, c.y - by, 1); };

  const setTheme = t => { document.documentElement.dataset.theme = t; save(STORE.theme, t); requestAnimationFrame(() => drawMini()); };
  setTheme(load(STORE.theme, "dark"));
  $("#themeBtn").onclick = () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

  const help = $("#help");
  $("#helpBtn").onclick = () => (help.hidden = false);
  $("#helpClose").onclick = () => (help.hidden = true);
  help.addEventListener("click", e => { if (e.target === help) help.hidden = true; });

  const toast = $("#toast");
  function hideToast() { toast.classList.add("hide"); }
  setTimeout(hideToast, 9000);

  /* ---------------- keyboard ---------------- */
  addEventListener("keydown", e => {
    if (e.target.matches("input, textarea")) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === "=" || e.key === "+" || e.key === "-" || e.key === "0")) e.preventDefault();
    const k = e.key;
    if (k === "+" || k === "=") zoomBy(1.25);
    else if (k === "-" || k === "_") zoomBy(0.8);
    else if (k === "0" || k === "f") fitAll();
    else if (k === "1") $("#oneBtn").click();
    else if (k === "n" || k === "N") step(1);
    else if (k === "p" || k === "P") step(-1);
    else if (k === "t" || k === "T") toc.classList.toggle("open");
    else if (k === "w" || k === "W") wheelBtn.click();
    else if (k === "/") { e.preventDefault(); q.focus(); }
    else if (k === "?") help.hidden = !help.hidden;
    else if (k === "Escape") { help.hidden = true; toc.classList.remove("open"); }
    else if (k.startsWith("Arrow")) {
      const d = e.shiftKey ? 400 : 120;
      stopAnim();
      if (k === "ArrowLeft") X += d; if (k === "ArrowRight") X -= d;
      if (k === "ArrowUp") Y += d; if (k === "ArrowDown") Y -= d;
      apply();
    } else return;
    hideToast();
  });

  /* ---------------- minimap ---------------- */
  const mmWrap = $("#minimap"), mm = $("#mm"), ctx = mm.getContext("2d");
  let mmS = 1, layout = null;
  function measure() {
    const b = boardRect();
    const maxW = 200, maxH = 230;
    mmS = Math.min(maxW / b.w, maxH / b.h);
    const dpr = devicePixelRatio || 1;
    mm.style.width = b.w * mmS + "px"; mm.style.height = b.h * mmS + "px";
    mm.width = Math.round(b.w * mmS * dpr); mm.height = Math.round(b.h * mmS * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout = {
      stages: stages.map(s => ({ color: s.color, r: rectOf(document.getElementById("stage-" + s.id)) })),
      cards: CARDS.map(c => ({ c, r: rectOf(c.el) })),
    };
  }
  function drawMini() {
    if (!layout) return;
    const w = mm.width, h = mm.height;
    ctx.clearRect(0, 0, w, h);
    const light = document.documentElement.dataset.theme === "light";
    ctx.fillStyle = light ? "#f6f8fb" : "#080d18"; ctx.fillRect(0, 0, w, h);
    const searching = board.classList.contains("searching");
    layout.stages.forEach(({ color, r }) => { ctx.fillStyle = color + "22"; ctx.fillRect(r.x * mmS, r.y * mmS, r.w * mmS, r.h * mmS); });
    layout.cards.forEach(({ c, r }) => {
      const hit = c.el.classList.contains("hit");
      ctx.fillStyle = searching ? (hit ? "#fbbf24" : c.stage.color + "33") : done.has(c.id) ? "#34d399" : c.stage.color + "aa";
      ctx.fillRect(r.x * mmS, r.y * mmS, Math.max(1, r.w * mmS), Math.max(1, r.h * mmS));
    });
    // current viewport
    const vx = -X / S * mmS, vy = (TOPBAR - Y) / S * mmS, vw = innerWidth / S * mmS, vh = (innerHeight - TOPBAR) / S * mmS;
    ctx.strokeStyle = light ? "#0f172a" : "#ffffff"; ctx.lineWidth = 1.5;
    ctx.fillStyle = light ? "rgba(15,23,42,.08)" : "rgba(255,255,255,.08)";
    ctx.fillRect(vx, vy, vw, vh); ctx.strokeRect(vx, vy, vw, vh);
  }
  function mmJump(e) {
    const r = mm.getBoundingClientRect();
    const bx = (e.clientX - r.left) / mmS, by = (e.clientY - r.top) / mmS, c = center();
    X = c.x - bx * S; Y = c.y - by * S; apply();
  }
  let mmDrag = false;
  mmWrap.addEventListener("pointerdown", e => { mmDrag = true; mmWrap.setPointerCapture(e.pointerId); stopAnim(); mmJump(e); });
  mmWrap.addEventListener("pointermove", e => mmDrag && mmJump(e));
  mmWrap.addEventListener("pointerup", () => (mmDrag = false));
  mmWrap.addEventListener("wheel", e => { e.preventDefault(); const c = center(); zoomAt(c.x, c.y, Math.exp(-clamp(e.deltaY, -120, 120) * 0.0022)); }, { passive: false });

  /* ---------------- init ---------------- */
  apply(); // identity transform so measurements are in board coordinates
  measure();
  renderDone();
  const saved = load(STORE.view, null);
  if (saved && isFinite(saved.S) && saved.S > 0) { X = saved.X; Y = saved.Y; S = clamp(saved.S, MIN_S, MAX_S); apply(); }
  else {
    // first visit: fit the sheet's width and start at the top (hero + stage 01)
    const b = boardRect(), s = (innerWidth - 32) / b.w;
    S = s; X = 16; Y = TOPBAR + 16; apply();
  }
  addEventListener("resize", () => drawMini());
  if (document.fonts) document.fonts.ready.then(() => {
    const keep = { X, Y, S };
    X = 0; Y = 0; S = 1; board.style.transform = "none";
    measure();
    ({ X, Y, S } = keep); apply();
  });
})();
