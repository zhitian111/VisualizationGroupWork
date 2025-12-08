// polygonChart.js - Final clean implementation WITH TITLE
(function () {
  // Module state
  const state = {
    container: null,
    svg: null,
    titleEl: null,
    datasets: { 1: null, 2: null },
    titles: { 1: '', 2: '' },
    current: null,
    tooltipEl: null,
    colors: [
      'rgba(255,82,82,0.45)',   // bright red
      'rgba(0,176,255,0.45)',   // bright blue
      'rgba(255,193,7,0.45)',   // yellow
      'rgba(0,230,118,0.45)',   // bright green
      'rgba(156,39,176,0.45)',  // purple
      'rgba(255,87,34,0.45)',   // orange
      // --- TokyoNight 风格扩展亮色（rgba, alpha=0.45） ---
      "rgba(122,162,247,0.45)",
      "rgba(187,154,247,0.45)",
      "rgba(158,206,106,0.45)",
      "rgba(224,175,104,0.45)",
      "rgba(247,118,142,0.45)",
      "rgba(137,221,255,0.45)",
      "rgba(255,158,100,0.45)",
      "rgba(192,202,245,0.45)",
      "rgba(180,249,248,0.45)",
      "rgba(42,195,222,0.45)",
      "rgba(245,169,127,0.45)",
      "rgba(198,160,246,0.45)",
      "rgba(138,173,244,0.45)",
      "rgba(166,218,149,0.45)",
      "rgba(238,212,159,0.45)",
      "rgba(245,189,230,0.45)",
      "rgba(125,196,228,0.45)",
      "rgba(145,215,227,0.45)",
      "rgba(110,115,141,0.45)",
      "rgba(165,173,203,0.45)"


    ],
    hoverAlpha: 0.80,
    baseAlpha: 0.45,
    framePadding: 20,
    viewBox: { width: 700, height: 500 }
  };

  // Utility: convert 'rgba(r,g,b,a)' -> {r,g,b,a}
  function rgbaToObj(rgba) {
    const m = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] !== undefined ? +m[4] : 1 };
  }
  // Utility: build rgba string
  function rgbaStr(o, alpha) {
    return `rgba(${o.r},${o.g},${o.b},${alpha})`;
  }

  // Create container & svg
  function createContainerIfNeeded() {
    if (state.container) return;

    // container
    const c = document.createElement('div');
    c.id = 'polygon-chart-container';
    c.style.cssText = `
      position: fixed;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      z-index: 2147483647;
      width: 70vw;
      height: 70vh;
      max-width: 1000px;
      max-height: 800px;
      border-radius: 18px;
      overflow: hidden;
      background: rgba(255,255,255,0.08);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1.5px solid rgba(255,255,255,0.18);
      box-shadow: 0 14px 40px rgba(0,0,0,0.35);
      opacity: 0;
      transition: opacity .28s ease;
      pointer-events: auto;
      display: flex;
      flex-direction: column;
    `;

    // close button
    const close = document.createElement('button');
    close.innerHTML = '✕';
    close.style.cssText = `
      position: absolute;
      right: 12px;
      top: 10px;
      z-index: 2147483648;
      background: rgba(0,0,0,0.25);
      color: #fff;
      border: none;
      width: 36px;
      height: 36px;
      border-radius: 18px;
      cursor: pointer;
      font-size: 18px;
      line-height: 36px;
      display:flex;
      align-items:center;
      justify-content:center;
    `;
    close.onclick = () => hide();
    c.appendChild(close);

    // Title element
    const title = document.createElement('div');
    title.id = 'polygon-chart-title';
    title.style.cssText = `
      width: 100%;
      text-align: center;
      font-size: 22px;
      font-weight: 700;
      color: #0b0b0b;
      padding: 10px 0 4px 0;
      pointer-events: none;
      user-select: none;
    `;
    c.appendChild(title);
    state.titleEl = title;

    // SVG
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${state.viewBox.width} ${state.viewBox.height}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.flex = '1';
    c.appendChild(svg);

    document.body.appendChild(c);
    state.container = c;
    state.svg = svg;

    // Tooltip
    const tip = document.createElement('div');
    tip.id = 'polygon-tooltip';
    tip.style.cssText = `
      position: fixed;
      padding: 8px 12px;
      background: rgba(0,0,0,0.85);
      color: #fff;
      border-radius: 6px;
      font-size: 13px;
      pointer-events: none;
      opacity: 0;
      transition: opacity .12s;
      z-index: 2147483650;
      white-space: nowrap;
    `;
    document.body.appendChild(tip);
    state.tooltipEl = tip;

    window.addEventListener('resize', () => {
      if (state.current) renderDataset(state.datasets[state.current]);
    });
  }

  // Compute bounds
  function computeBounds(dataset) {
    if (!dataset || dataset.length === 0) {
      return { minX: 0, maxX: 1, minY: 0, maxY: 1 };
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    dataset.forEach(item => {
      const pts = item[0] || [];
      pts.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      });
    });
    if (minX === maxX) maxX = minX + 1;
    if (minY === maxY) maxY = minY + 1;
    return { minX, maxX, minY, maxY };
  }

// Normalize & scale points AND shrink to avoid touching edges
function normalizePoints(points, vbWidth, vbHeight, bounds) {
  const pad = state.framePadding;
  const innerW = vbWidth - pad * 2;
  const innerH = vbHeight - pad * 2;

  const dataW = bounds.maxX - bounds.minX;
  const dataH = bounds.maxY - bounds.minY;

  const scale = Math.min(innerW / dataW, innerH / dataH);

  const usedW = dataW * scale;
  const usedH = dataH * scale;
  const offsetX = pad + (innerW - usedW) / 2;
  const offsetY = pad + (innerH - usedH) / 2;

  // === 第一步：归一化点 ===
  let scaled = points.map(p => ({
    x: (p.x - bounds.minX) * scale + offsetX,
    y: (p.y - bounds.minY) * scale + offsetY
  }));

  // === 第二步：向中心点缩小（避免多边形贴边重叠） ===
  const cx = scaled.reduce((s, p) => s + p.x, 0) / scaled.length;
  const cy = scaled.reduce((s, p) => s + p.y, 0) / scaled.length;

  const shrinkRatio = 0.990;  // 缩小 99.5%，你可以调成 0.992 ~ 0.998

  scaled = scaled.map(p => ({
    x: (p.x - cx) * shrinkRatio + cx,
    y: (p.y - cy) * shrinkRatio + cy
  }));

  return scaled;
}


  // Render
  function renderDataset(dataset) {
    if (!state.svg) return;
    const svg = state.svg;

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    // Frame
    const vbW = state.viewBox.width;
    const vbH = state.viewBox.height;
    const pad = state.framePadding;
    const frame = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    frame.setAttribute('x', pad);
    frame.setAttribute('y', pad);
    frame.setAttribute('rx', 14);
    frame.setAttribute('ry', 14);
    frame.setAttribute('width', vbW - pad * 2);
    frame.setAttribute('height', vbH - pad * 2);
    frame.setAttribute('fill', 'rgba(255,255,255,0.06)');
    frame.setAttribute('stroke', 'rgba(255,255,255,0.12)');
    frame.setAttribute('stroke-width', '1.2');
    svg.appendChild(frame);

    if (!dataset || dataset.length === 0) return;
    const bounds = computeBounds(dataset);

    let colorIndex = 0;

    dataset.forEach(item => {
      const pts = item[0] || [];
      const label = item[1] || '';
      const tip = item[2] || '';

      const scaled = normalizePoints(pts, vbW, vbH, bounds);

      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      const ptsAttr = scaled.map(p => `${p.x},${p.y}`).join(' ');
      poly.setAttribute('points', ptsAttr);

      const baseColor = state.colors[colorIndex % state.colors.length];
      colorIndex++;

      const colObj = rgbaToObj(baseColor) || { r: 120, g: 160, b: 220, a: state.baseAlpha };
      const fillColor = rgbaStr(colObj, state.baseAlpha);
      const hoverColor = rgbaStr(colObj, state.hoverAlpha);
      const strokeColor = rgbaStr(colObj, Math.min(1, (colObj.a || 1) + 0.45));

      poly.setAttribute('fill', fillColor);
      poly.setAttribute('stroke', strokeColor);
      poly.setAttribute('stroke-width', '2');
      poly.style.transition = 'fill .12s, transform .28s, opacity .28s';
      poly.style.opacity = '0';

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.appendChild(poly);

      const cx = scaled.reduce((s, p) => s + p.x, 0) / (scaled.length || 1);
      const cy = scaled.reduce((s, p) => s + p.y, 0) / (scaled.length || 1);

      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.textContent = label;
      txt.setAttribute('x', cx);
      txt.setAttribute('y', cy);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('dominant-baseline', 'middle');
      txt.style.fontSize = '16px';
      txt.style.fill = '#0b0b0b';
      txt.style.opacity = '0';
      txt.style.pointerEvents = 'none';
      g.appendChild(txt);

      svg.appendChild(g);

      requestAnimationFrame(() => {
        poly.style.opacity = '1';
        txt.style.opacity = '1';
      });

      g.addEventListener('mouseenter', ev => {
        poly.setAttribute('fill', hoverColor);
        poly.setAttribute('stroke-width', '3.2');
        showTooltip(tip, ev);
      });
      g.addEventListener('mousemove', ev => moveTooltip(ev));
      g.addEventListener('mouseleave', () => {
        poly.setAttribute('fill', fillColor);
        poly.setAttribute('stroke-width', '2');
        hideTooltip();
      });
    });
  }

  // ----- 替换为：showTooltip -----
  function showTooltip(content, ev) {
    if (!state.tooltipEl || !content) return;
    // 内容与显示
    state.tooltipEl.innerText = content;
    state.tooltipEl.style.display = 'block';    // 先确保可见（用于获得尺寸）
    // 小延迟再显示透明度以便 transition
    requestAnimationFrame(() => {
      state.tooltipEl.style.opacity = '1';
    });
    // 位置（优先使用事件位置）
    if (ev && ev.pageX !== undefined) {
      state.tooltipEl.style.left = (ev.pageX + 12) + 'px';
      state.tooltipEl.style.top = (ev.pageY + 12) + 'px';
    } else {
      const rect = state.container ? state.container.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      state.tooltipEl.style.left = (rect.left + rect.width / 2) + 'px';
      state.tooltipEl.style.top = (rect.top + rect.height / 2) + 'px';
    }
  }

  // ----- 替换为：moveTooltip -----
  function moveTooltip(ev) {
    if (!state.tooltipEl) return;
    // 更新位置（不修改 display/opacity）
    state.tooltipEl.style.left = (ev.pageX + 12) + 'px';
    state.tooltipEl.style.top = (ev.pageY + 12) + 'px';
  }

  function hideTooltip() {
    if (!state.tooltipEl) return;
    state.tooltipEl.style.opacity = '0';
    state.tooltipEl.style.pointerEvents = 'none';
  
    // // 在下一帧执行 display none，避免延迟导致抖动
    // requestAnimationFrame(() => {
    //   if (state.tooltipEl.style.opacity === '0') {
    //     state.tooltipEl.style.display = 'none';
    //   }
    // });
  }
  


  // Public API
  function setData1(data, name = '') {
    state.datasets[1] = data;
    state.titles[1] = name;
  }
  function setData2(data, name = '') {
    state.datasets[2] = data;
    state.titles[2] = name;
  }

  function showType(type) {
    if (![1, 2].includes(type)) return;
    createContainerIfNeeded();
    state.current = type;

    state.titleEl.innerText = state.titles[type] || '';

    requestAnimationFrame(() => state.container.style.opacity = '1',
    state.container.style.display = "flex",
    state.container.style.pointerEvents = "auto");
    renderDataset(state.datasets[type]);
  }
  function hide() {
    if (!state.container) return;
  
    // 先淡出
    state.container.style.opacity = '0';
  
    // 完全禁用容器的鼠标事件，避免遮挡页面
    state.container.style.pointerEvents = "none";
  
    // 在下一帧将容器隐藏（视觉更自然）
    requestAnimationFrame(() => {
      state.container.style.display = "none";
    });
  
    state.current = null;
  
    // 隐藏 tooltip
    if (state.tooltipEl) {
      state.tooltipEl.style.opacity = '0';
      state.tooltipEl.style.display = 'none';
    }
  
    // 清空图形
    try {
      if (state.svg) {
        while (state.svg.firstChild) {
          state.svg.removeChild(state.svg.firstChild);
        }
      }
    } catch (e) {
      console.warn('polygonChart hide() clear svg error', e);
    }
  }
  
  


  window.PolygonChart = {
    setData1,
    setData2,
    show1: () => showType(1),
    show2: () => showType(2),
    hide
  };
})();
