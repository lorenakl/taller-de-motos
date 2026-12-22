/* ============================================================================
   MotoTorque — Pure SVG Interactive Charts (No external library dependencies)
   Supports: Bar chart, Dual/Comparison bar chart, Donut chart with tooltips.
   ============================================================================ */
(function (global) {
  'use strict';

  const Utils = global.Moto.utils;

  function ensureTooltip(container) {
    let tip = container.querySelector('.chart-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tooltip';
      container.appendChild(tip);
    }
    return tip;
  }

  function attachHover(container, tip) {
    container.querySelectorAll('[data-tip-title]').forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        const title = el.getAttribute('data-tip-title') || '';
        const val = el.getAttribute('data-tip-value') || '';
        tip.innerHTML = '<strong>' + Utils.escapeHtml(title) + '</strong><br/>' + Utils.escapeHtml(val);
        tip.classList.add('visible');
      });
      el.addEventListener('mousemove', function (e) {
        const rect = container.getBoundingClientRect();
        tip.style.left = Math.min(rect.width - 70, Math.max(70, e.clientX - rect.left)) + 'px';
        tip.style.top = (e.clientY - rect.top - 8) + 'px';
      });
      el.addEventListener('mouseleave', function () {
        tip.classList.remove('visible');
      });
    });
  }

  const Charts = {
    /**
     * Renders a crisp responsive SVG bar chart.
     * data: [{ label, value, tooltipTitle?, secondary? }]
     */
    renderBarChart(container, data, opts) {
      if (!container) return;
      opts = opts || {};
      const containerW = container.clientWidth || 600;
      const isNarrow = containerW < 420;
      const width = Math.max(280, containerW);
      const height = isNarrow ? Math.min(opts.height || 235, 215) : (opts.height || 245);
      const padL = isNarrow ? 46 : 58;
      const padR = isNarrow ? 10 : 16;
      const padT = 16;
      const padB = 30;
      const innerW = width - padL - padR;
      const innerH = height - padT - padB;
      const hasSecondary = !!opts.hasSecondary;
      const color = opts.color || '#E0401A';
      const color2 = opts.color2 || '#1F2937';
      const fmt = opts.format || Utils.currencyShort;
      const fmtFull = opts.formatFull || Utils.currency;
      const labelFontSize = isNarrow ? 10 : 11;
      const maxLabels = isNarrow ? 5 : 8;

      let maxVal = 10;
      data.forEach(function (d) {
        if (d.value > maxVal) maxVal = d.value;
        if (hasSecondary && d.secondary > maxVal) maxVal = d.secondary;
      });
      maxVal = maxVal * 1.15;

      const ticks = 4;
      let gridSvg = '';
      for (let i = 0; i <= ticks; i++) {
        const val = (maxVal / ticks) * i;
        const y = padT + innerH - (innerH / ticks) * i;
        gridSvg +=
          '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (width - padR) + '" y2="' + y.toFixed(1) +
          '" stroke="#EEF0F3" stroke-width="1"/>' +
          '<text x="' + (padL - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" fill="#6B7280" font-size="' + labelFontSize + '" font-family="Inter, sans-serif">' +
          Utils.escapeHtml(fmt(val)) + '</text>';
      }

      const step = innerW / Math.max(1, data.length);
      const barGroupW = Math.min(hasSecondary ? 38 : 34, step * 0.68);
      let barsSvg = '';

      data.forEach(function (d, i) {
        const cx = padL + step * i + step / 2;
        const showLabel = data.length <= maxLabels || i % Math.ceil(data.length / maxLabels) === 0 || i === data.length - 1;

        if (hasSecondary) {
          const bw = Math.max(6, (barGroupW - 4) / 2);
          const h1 = Math.max(d.value > 0 ? 3 : 0, (d.value / maxVal) * innerH);
          const h2 = Math.max(d.secondary > 0 ? 3 : 0, (d.secondary / maxVal) * innerH);
          const y1 = padT + innerH - h1;
          const y2 = padT + innerH - h2;
          barsSvg +=
            '<rect x="' + (cx - bw - 1.5).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h1.toFixed(1) +
            '" rx="4" fill="' + color + '" style="cursor:pointer;transition:opacity 120ms"' +
            ' data-tip-title="' + Utils.escapeHtml((d.tooltipTitle || d.label) + ' · ' + (opts.label1 || 'Ingresos')) +
            '" data-tip-value="' + Utils.escapeHtml(fmtFull(d.value)) + '"/>' +
            '<rect x="' + (cx + 1.5).toFixed(1) + '" y="' + y2.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h2.toFixed(1) +
            '" rx="4" fill="' + color2 + '" style="cursor:pointer;transition:opacity 120ms"' +
            ' data-tip-title="' + Utils.escapeHtml((d.tooltipTitle || d.label) + ' · ' + (opts.label2 || 'Egresos')) +
            '" data-tip-value="' + Utils.escapeHtml(fmtFull(d.secondary)) + '"/>';
        } else {
          const h = Math.max(d.value > 0 ? 3 : 0, (d.value / maxVal) * innerH);
          const y = padT + innerH - h;
          const barFill = d.value > 0 ? color : '#E5E7EB';
          barsSvg +=
            '<rect x="' + (cx - barGroupW / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barGroupW.toFixed(1) + '" height="' + Math.max(h, 2).toFixed(1) +
            '" rx="5" fill="' + barFill + '" style="cursor:pointer;opacity:0.94"' +
            ' data-tip-title="' + Utils.escapeHtml(d.tooltipTitle || d.label) +
            '" data-tip-value="' + Utils.escapeHtml(fmtFull(d.value)) + '"/>';
        }

        if (showLabel) {
          barsSvg +=
            '<text x="' + cx.toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" fill="#6B7280" font-size="' + labelFontSize + '" font-family="Inter, sans-serif">' +
            Utils.escapeHtml(d.label) + '</text>';
        }
      });

      let legendHtml = '';
      if (hasSecondary) {
        legendHtml =
          '<div class="chart-legend">' +
          '<span class="chart-legend-item"><span class="chart-legend-swatch" style="background:' + color + '"></span>' + Utils.escapeHtml(opts.label1 || 'Ingresos') + '</span>' +
          '<span class="chart-legend-item"><span class="chart-legend-swatch" style="background:' + color2 + '"></span>' + Utils.escapeHtml(opts.label2 || 'Egresos') + '</span>' +
          '</div>';
      }

      container.innerHTML =
        '<svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" height="' + height + '" role="img" aria-label="Gráfica">' +
        gridSvg + barsSvg + '</svg>' + legendHtml;

      const tip = ensureTooltip(container);
      attachHover(container, tip);
    },

    /**
     * Renders a sleek SVG Donut chart.
     * segments: [{ label, value, color }]
     */
    renderDonutChart(container, segments, opts) {
      if (!container) return;
      opts = opts || {};
      const size = opts.size || 190;
      const stroke = opts.stroke || 26;
      const radius = (size - stroke) / 2;
      const cx = size / 2;
      const cy = size / 2;
      const circumference = 2 * Math.PI * radius;
      const total = segments.reduce(function (acc, s) { return acc + (Number(s.value) || 0); }, 0);
      const fmtFull = opts.formatFull || Utils.currency;

      let offset = 0;
      let arcs = '';
      if (total <= 0) {
        arcs = '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none" stroke="#E5E7EB" stroke-width="' + stroke + '"/>';
      } else {
        segments.forEach(function (seg) {
          const val = Number(seg.value) || 0;
          if (val <= 0) return;
          const pct = val / total;
          const dash = pct * circumference;
          arcs +=
            '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none"' +
            ' stroke="' + seg.color + '" stroke-width="' + stroke + '"' +
            ' stroke-dasharray="' + dash.toFixed(2) + ' ' + circumference.toFixed(2) + '"' +
            ' stroke-dashoffset="' + (-offset).toFixed(2) + '"' +
            ' transform="rotate(-90 ' + cx + ' ' + cy + ')" style="cursor:pointer"' +
            ' data-tip-title="' + Utils.escapeHtml(seg.label) + '"' +
            ' data-tip-value="' + Utils.escapeHtml(fmtFull(val) + ' (' + Math.round(pct * 100) + '%)') + '"/>';
          offset += dash;
        });
      }

      const legendItems = segments.map(function (seg) {
        const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
        return (
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:0.65rem;font-size:0.8125rem;padding:0.25rem 0">' +
          '<span style="display:inline-flex;align-items:center;gap:0.45rem;color:#374151;min-width:0">' +
          '<span style="width:9px;height:9px;border-radius:3px;background:' + seg.color + ';flex-shrink:0"></span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + Utils.escapeHtml(seg.label) + '</span></span>' +
          '<strong class="tabular" style="color:#111827;white-space:nowrap">' + pct + '%</strong>' +
          '</div>'
        );
      }).join('');

      container.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:center;gap:1.5rem;flex-wrap:wrap">' +
        '<div style="position:relative;width:' + size + 'px;height:' + size + 'px;flex-shrink:0">' +
        '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '">' + arcs + '</svg>' +
        '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center;padding:0 24px">' +
        '<span style="font-size:0.6875rem;color:#6B7280;font-weight:500">' + Utils.escapeHtml(opts.centerLabel || 'Total') + '</span>' +
        '<strong class="tabular" style="font-size:0.95rem;color:#111827;margin-top:2px">' + Utils.escapeHtml(opts.centerValue || fmtFull(total)) + '</strong>' +
        '</div></div>' +
        '<div style="flex:1;min-width:155px">' + legendItems + '</div>' +
        '</div>';

      const tip = ensureTooltip(container);
      attachHover(container, tip);
    }
  };

  global.Moto = global.Moto || {};
  global.Moto.charts = Charts;
})(window);
