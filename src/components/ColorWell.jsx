import React, { useState, useEffect, useRef } from 'react';
import useEscape from '../useEscape';
const { ipcRenderer } = window.require('electron');

// A color well like the one in Pages: click it for a grid of colors, or Show Colors… for the Mac's
// own Colors window (wheel, sliders, eyedropper).
const HUES = ['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#00c7be', '#32ade6', '#007aff', '#5856d6', '#af52de', '#ff2d55'];
const mix = (hex, target, amount) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.substr(i, 2), 16) * (1 - amount) + target * amount).toString(16).padStart(2, '0')).join('');
const GRID = [
  ['#ffffff', '#ebebeb', '#d6d6d6', '#c2c2c2', '#b0b0b0', '#919191', '#707070', '#4d4d4d', '#2b2b2b', '#000000'],
  ...[0.8, 0.5].map(a => HUES.map(h => mix(h, 255, a))),
  HUES,
  ...[0.3, 0.55, 0.75].map(a => HUES.map(h => mix(h, 0, a))),
];
const SWATCH = 22;
const WIDTH = SWATCH * 10 + 24, HEIGHT = SWATCH * GRID.length + 66;

export default function ColorWell({ value, onChange, title }) {
  const ref = useRef();
  const [pos, setPos] = useState(null);       // where the grid is, when it's open
  const [panelOpen, setPanelOpen] = useState(false);
  const change = useRef(onChange);
  change.current = onChange;
  const close = () => setPos(null);
  useEscape(close, !!pos);

  // The Mac's Colors window sends each color as it's picked. Leaving the screen closes it.
  useEffect(() => {
    if (!panelOpen) return;
    const onColor = (event, d) => { if (d.title === title) change.current(d.color); };
    const onClosed = (event, d) => { if (d.title === title) setPanelOpen(false); };
    ipcRenderer.on('color-panel-color', onColor);
    ipcRenderer.on('color-panel-closed', onClosed);
    return () => {
      ipcRenderer.removeListener('color-panel-color', onColor);
      ipcRenderer.removeListener('color-panel-closed', onClosed);
      ipcRenderer.send('color-panel-close', title);
    };
  }, [panelOpen]);

  const toggle = () => {
    if (pos) return close();
    const r = ref.current.getBoundingClientRect();
    const below = r.bottom + 6 + HEIGHT < window.innerHeight - 8;
    setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - WIDTH - 8)), top: below ? r.bottom + 6 : Math.max(8, r.top - HEIGHT - 6) });
  };

  return (
    <>
      <button ref={ref} title={title} aria-label={title} onClick={toggle} onKeyDown={e => { if (e.key === 'Enter') e.stopPropagation(); }}
        style={{ width: '44px', height: '24px', padding: '3px', background: 'rgba(255,255,255,0.10)', border: 'none', borderRadius: '6px', cursor: 'pointer', flexShrink: 0 }}>
        <span style={{ display: 'block', width: '100%', height: '100%', boxSizing: 'border-box', borderRadius: '4px', background: value, border: '1px solid rgba(255,255,255,0.25)' }} />
      </button>
      {pos && (
        <>
          <div onClick={close} style={{ position: 'fixed', inset: 0, zIndex: 100001 }} />
          <div onKeyDown={e => { if (e.key === 'Enter') e.stopPropagation(); }}
            style={{ position: 'fixed', ...pos, width: WIDTH, boxSizing: 'border-box', zIndex: 100002, padding: '11px', background: '#2A2A2A', border: '1px solid rgba(255,255,255,0.10)', borderRadius: '12px', boxShadow: '0 12px 32px rgba(0,0,0,0.45)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(10, ${SWATCH}px)`, borderRadius: '5px', overflow: 'hidden' }}>
              {GRID.flat().map((c, i) => (
                <button key={i} title={c} aria-label={c} onClick={() => { onChange(c); close(); }}
                  style={{ width: SWATCH, height: SWATCH, padding: 0, border: 'none', background: c, cursor: 'pointer',
                    boxShadow: c === value ? 'inset 0 0 0 2px #FFFFFF, inset 0 0 0 3px #000000' : 'none' }} />
              ))}
            </div>
            <button onClick={() => { close(); setPanelOpen(true); ipcRenderer.send('color-panel-open', { color: value, title }); }}
              style={{ width: '100%', height: '28px', marginTop: '12px', background: 'rgba(255,255,255,0.07)', border: 'none', borderRadius: '14px', color: '#FFFFFF', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
              Show Colors…
            </button>
          </div>
        </>
      )}
    </>
  );
}
