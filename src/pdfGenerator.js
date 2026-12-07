const fs = require('fs');
const path = require('path');
const { app } = require('electron');
const { safeRich, escapeText } = require('./richText');
const { cueFieldSettings } = require('./cueFields');
const { actionNameMap, displayAction } = require('./actionNames');
const { gelColor, gelName } = require('./gelColors');
const { printColors } = require('./printColors');
const { characterLabel } = require('./characterNames');
const { irisSizeList, irisPic, irisFigureSVG } = require('./irisSizes');

// Page Setup → Iris pictures: each iris size's stick figure and circle, with its button label, for a sheet's
// header (Show Settings → Iris Sizes). Sizes without a circle are left out; '' when none have one.
function irisKeyHTML(show) {
  const items = irisSizeList(show && show.iris_sizes).map(s => ({ s, pic: irisPic(s) })).filter(x => x.pic);
  if (!items.length) return '';
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<div class="iris-key">${items.map(({ s, pic }) =>
    `<div class="iris-key-item">${irisFigureSVG(pic)}<div class="iris-key-label">${esc(s.label || s.value)}</div></div>`).join('')}</div>`;
}
const IRIS_KEY_CSS = `
  .iris-key { display: flex; align-items: flex-end; gap: 3px; flex-shrink: 0; }
  .iris-key-item { display: flex; flex-direction: column; align-items: center; }
  .iris-key-label { font-size: 6.5pt; font-weight: 700; color: #1a1a1a; line-height: 1; margin-top: 2px; white-space: nowrap; }
`;
const { withGaps } = require('./frames');

// Style rules that hide the cue fields a show has unticked under "Show on print"
function hiddenFieldCSS(cueFields, selectors) {
  const f = cueFieldSettings(cueFields);
  return Object.entries(selectors)
    .filter(([key]) => key === 'intIris' ? (!f.intensity.print && !f.iris.print) : f[key] && !f[key].print)
    .map(([, sel]) => `${sel} { display: none !important; }`).join('\n');
}

// Background for a highlighted When or Notes line
function lineHighlightCSS(color) {
  if (color === 'yellow') return 'background:rgba(200,160,0,0.30);border-radius:3px;';
  if (color === 'red') return 'background:rgba(200,60,60,0.25);border-radius:3px;';
  return '';
}

// "When" text; a linked w/LQ always shows the cue's current LQ number
function whenText(sc, cue) {
  const desc = safeRich(sc.description);
  if (!sc.with_lq) return desc;
  return ['w/ LQ', escapeText(cue.lq_number), desc].filter(Boolean).join(' ');
}

function actionIconSVG(action, size = 28) {
  const s = size;
  const icons = {
    'Pick Up': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><polygon points="16,4 24,20 8,20" fill="#3B6D11"/><polygon points="16,14 22,26 10,26" fill="#639922" opacity="0.5"/></svg>`,
    'Increase': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><polygon points="16,5 23,18 9,18" fill="#3B6D11"/></svg>`,
    'Decrease': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><polygon points="16,27 23,14 9,14" fill="#A32D2D"/></svg>`,
    'Fade Out': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><polygon points="16,28 24,12 8,12" fill="#A32D2D"/><polygon points="16,18 22,6 10,6" fill="#E24B4A" opacity="0.5"/></svg>`,
    'Fade In Place': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="none" stroke="#A32D2D" stroke-width="2"/><polygon points="16,27 23,14 9,14" fill="#A32D2D"/></svg>`,
    'Bump Up': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><rect x="5" y="4" width="22" height="5" rx="1.5" fill="#3B6D11"/><polygon points="16,11 25,22 19.5,22 19.5,28 12.5,28 12.5,22 7,22" fill="#3B6D11"/></svg>`,
    'Bump Out': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><rect x="5" y="23" width="22" height="5" rx="1.5" fill="#A32D2D"/><polygon points="16,21 25,10 19.5,10 19.5,4 12.5,4 12.5,10 7,10" fill="#A32D2D"/></svg>`,
    'Swap To': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="8" cy="23" r="3.5" fill="#185FA5" opacity="0.4"/><circle cx="24" cy="23" r="3.5" fill="#185FA5"/><path d="M9 17 Q16 4 22.5 14.5" fill="none" stroke="#185FA5" stroke-width="2.25" stroke-linecap="round"/><polygon points="19.5,14.5 25,17.5 24.5,11.5" fill="#185FA5"/></svg>`,
    'Slide To': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><line x1="6" y1="16" x2="26" y2="16" stroke="#185FA5" stroke-width="2.5" stroke-linecap="round"/><polygon points="22,10 30,16 22,22" fill="#185FA5"/><polygon points="10,10 2,16 10,22" fill="#185FA5"/></svg>`,
    'Stay With': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="8" fill="none" stroke="#185FA5" stroke-width="2.25"/><circle cx="16" cy="16" r="3" fill="#185FA5"/><line x1="16" y1="3" x2="16" y2="6.5" stroke="#185FA5" stroke-width="2.25" stroke-linecap="round"/><line x1="16" y1="25.5" x2="16" y2="29" stroke="#185FA5" stroke-width="2.25" stroke-linecap="round"/><line x1="3" y1="16" x2="6.5" y2="16" stroke="#185FA5" stroke-width="2.25" stroke-linecap="round"/><line x1="25.5" y1="16" x2="29" y2="16" stroke="#185FA5" stroke-width="2.25" stroke-linecap="round"/></svg>`,
    'Iris In': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="none" stroke="#6A2C9E" stroke-width="2"/><line x1="8" y1="16" x2="11" y2="16" stroke="#6A2C9E" stroke-width="2" stroke-linecap="round"/><polygon points="10,12.5 14.5,16 10,19.5" fill="#6A2C9E"/><line x1="24" y1="16" x2="21" y2="16" stroke="#6A2C9E" stroke-width="2" stroke-linecap="round"/><polygon points="22,12.5 17.5,16 22,19.5" fill="#6A2C9E"/></svg>`,
    'Iris Out': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="none" stroke="#6A2C9E" stroke-width="2"/><line x1="8" y1="16" x2="24" y2="16" stroke="#6A2C9E" stroke-width="2" stroke-linecap="round"/><polygon points="10,12 6,16 10,20" fill="#6A2C9E"/><polygon points="22,12 26,16 22,20" fill="#6A2C9E"/></svg>`,
    'Iris/Fade Up': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="18" r="9" fill="none" stroke="#6A2C9E" stroke-width="2"/><polygon points="16,4 22,14 10,14" fill="#3B6D11"/></svg>`,
    'Iris/Fade Down': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="14" r="9" fill="none" stroke="#6A2C9E" stroke-width="2"/><polygon points="16,28 22,18 10,18" fill="#A32D2D"/></svg>`,
    'Iris/Fade Out': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="9" fill="none" stroke="#6A2C9E" stroke-width="2"/><line x1="9" y1="16" x2="11.5" y2="16" stroke="#A32D2D" stroke-width="2" stroke-linecap="round"/><polygon points="10.5,12.5 14.5,16 10.5,19.5" fill="#A32D2D"/><line x1="23" y1="16" x2="20.5" y2="16" stroke="#A32D2D" stroke-width="2" stroke-linecap="round"/><polygon points="21.5,12.5 17.5,16 21.5,19.5" fill="#A32D2D"/></svg>`,
    'Up & Out': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><polygon points="16,4 22,14 10,14" fill="#3B6D11"/><polygon points="16,28 22,18 10,18" fill="#A32D2D"/></svg>`,
    'Dump & Restore': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><polygon points="10,4 22,4 16,14" fill="#A32D2D"/><polygon points="16,18 22,28 10,28" fill="#3B6D11"/></svg>`,
    'Bump Color': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><rect x="9" y="8" width="14" height="16" rx="2" fill="none" stroke="#BA7517" stroke-width="1.5"/><rect x="12" y="11" width="3" height="10" fill="#639922"/><rect x="16" y="11" width="3" height="10" fill="#E24B4A"/></svg>`,
    'Roll Color': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><rect x="9" y="8" width="14" height="16" rx="2" fill="none" stroke="#BA7517" stroke-width="1.5"/><rect x="9" y="8" width="3.5" height="16" rx="1" fill="#E24B4A"/><rect x="12.5" y="8" width="3.5" height="16" fill="#EF9F27"/><rect x="16" y="8" width="3.5" height="16" fill="#639922"/><rect x="19.5" y="8" width="3.5" height="16" rx="1" fill="#185FA5"/></svg>`,
    'Ballyhoo': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="10.5" cy="16" r="7.5" fill="none" stroke="#D85A30" stroke-width="2.25"/><circle cx="21.5" cy="16" r="7.5" fill="none" stroke="#D85A30" stroke-width="2.25"/></svg>`,
    'Green Circle': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="#3B6D11"/></svg>`,
    'Red Circle': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="#A32D2D"/></svg>`,
    'Yellow Circle': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="#E0B000"/></svg>`,
    'Blue Circle': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="#185FA5"/></svg>`,
    'Purple Circle': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="10" fill="#6A2C9E"/></svg>`,
    'Off': `<svg width="${s}" height="${s}" viewBox="0 0 32 32"><line x1="8" y1="8" x2="24" y2="24" stroke="#999" stroke-width="2.5" stroke-linecap="round"/><line x1="24" y1="8" x2="8" y2="24" stroke="#999" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  };
  // A custom action with no image: an empty space the icon's size
  return icons[action] || `<svg width="${s}" height="${s}" viewBox="0 0 32 32"></svg>`;
}
function getActionIconHTML(action, size, customActions) {
  const custom = (customActions || []).find(a => a.name === action);
  if (custom?.builtinIcon) return actionIconSVG(custom.builtinIcon, size);   // one of SpotPlot's own symbols
  if (custom?.icon) {
    try {
      const fs = require('fs');
      const data = fs.readFileSync(custom.icon);
      const ext = custom.icon.split('.').pop().toLowerCase();
      const src = `data:image/${ext};base64,${data.toString('base64')}`;
      return `<img src="${src}" style="width:${size}px;height:${size}px;object-fit:contain;" />`;
    } catch(e) {}
  }
  return actionIconSVG(action, size);
}

// Cue ids where a spot's color (frames or NC) differs from the last color it had.
// Off cues and cues with no color set are skipped; the spot's first color is highlighted too.
// "F1,F2" → "F1+2": frames in number order, the F written once
function framesText(activeFrames) {
  const frames = (activeFrames || '').split(',').map(f => f.trim()).filter(Boolean)
    .sort((a, b) => (parseInt(a.slice(1)) || 0) - (parseInt(b.slice(1)) || 0));
  return frames.map((f, i) => i > 0 && /^F\d+$/.test(f) ? f.slice(1) : f).join('+');
}

// A spot with no action in a cue (or "Tracked", which means the same: it carries on as it was)
// prints without an action word, in grey, so readers' eyes skip to the cues that need them
const QUIET_GREY = '#8a8a8a';
const isQuiet = (sc) => !!sc && sc.action !== 'Off' && (!sc.action || sc.action === 'Tracked');

// The cues where a spot's iris size changes (its first size counts too); the rest print grey
function irisChangeCues(orderedCues, spotCuesForSpot) {
  const changed = new Set();
  let last = null;
  for (const cue of orderedCues) {
    const sc = spotCuesForSpot.find(x => x.cue_id === cue.id);
    if (!sc || sc.action === 'Off' || !sc.frame_size) continue;
    if (sc.frame_size !== last) changed.add(cue.id);
    last = sc.frame_size;
  }
  return changed;
}

function colorChangeCues(orderedCues, spotCuesForSpot) {
  const changed = new Set();
  let last = null;
  for (const cue of orderedCues) {
    const sc = spotCuesForSpot.find(x => x.cue_id === cue.id);
    if (!sc || sc.action === 'Off') continue;
    const frames = (sc.active_frames || '').split(',').filter(Boolean).sort().join(',');
    const color = sc.no_color ? 'NC' : frames;
    if (!color) continue;
    if (color !== last) changed.add(cue.id); // the spot's first color counts as a change too
    last = color;
  }
  return changed;
}
const COLOR_CHANGE_BG = '#FFE45C'; // yellow highlighter

// Small gray T· (spot cue / tracking number) under the LQ, for operators to reference
// Under the LQ: the T· number and the script page, each on its own line when switched on (narrow columns stay tidy)
const trackHTML = (cue, show, showPage = false) =>
  (show && cue.track_number != null ? `<div class="track-num">T·${cue.track_number}</div>` : '') +
  (showPage && cue.page ? `<div class="track-num" style="white-space:nowrap">pg ${cue.page}</div>` : '');

// Act breaks print as a header even with no cues of their own on a sheet ("Act One" at the top), in their
// place in the scene order, like the cue list. Call the result before each cue's scene header to get the
// act breaks that come before that cue's scene, and once more at the end with null for any left after.
// With a cue range (edges false), only act breaks between the first and last printed cue are shown.
function emptyActBreaks(scenes, printedCues, { edges = true } = {}) {
  const order = new Map(scenes.map((s, i) => [s.id, i]));
  const pos = (c) => order.get(c.scene_id) ?? Infinity;
  const used = new Set(printedCues.map(c => c.scene_id));
  let pending = scenes.filter(s => s.act_break && !used.has(s.id));
  if (!edges && printedCues.length) {
    const lo = pos(printedCues[0]), hi = pos(printedCues[printedCues.length - 1]);
    pending = pending.filter(s => order.get(s.id) > lo && order.get(s.id) < hi);
  }
  return (cue) => {
    const limit = cue ? pos(cue) : Infinity;
    const before = pending.filter(s => order.get(s.id) < limit || !cue);
    pending = pending.filter(s => !before.includes(s));
    return before;
  };
}
// Act breaks print as a bigger, centered title on a light grey bar (or the show's own colors from Page Setup) with a thin black
// box all the way round, drawn inside the cell so the page margin never cuts it; scenes print as black bars
const actBreakCSS = (show) => {
  const { actBar, actText } = printColors(show && show.print_colors);
  return `background:${actBar};color:${actText};border:none;box-shadow:inset 0 0 0 1.5px #000;font-size:12pt;font-weight:800;letter-spacing:0.14em;text-align:center;padding:6px 10px;`;
};
const sceneRowHTML = (show, scene, colspan) => `
          <tr class="scene-row">
            <td colspan="${colspan}"${scene.act_break ? ` style="${actBreakCSS(show)}"` : ''}>${scene.label || scene.song || ''}${scene.label && scene.song ? ' · ' + scene.song : ''}</td>
          </tr>
        `;

function buildSpotSheetHTML({ cueFields, show, spot, colorSlots, cues, spotCues, characters, scenes, label, numSpots, hideOff, hideTracked, rangeStart, rangeEnd, customActions, showTracks = true, irisPictures = false }) {
  const pageFields = cueFieldSettings(cueFields);
  const pagePrint = pageFields.page.print;
  const actionNames = actionNameMap(show && show.action_names);
  const isLandscape = false;
  let logoHTML = '<div class="header-logo-placeholder">LOGO</div>';
  if (show.logo_path) {
    try {
      const logoData = fs.readFileSync(show.logo_path);
      const ext = show.logo_path.split('.').pop().toLowerCase();
      const mimeType = ext === 'png' ? 'image/png' : ext === 'svg' ? 'image/svg+xml' : 'image/jpeg';
      const base64 = logoData.toString('base64');
      logoHTML = `<img src="data:${mimeType};base64,${base64}" style="height:64px;width:auto;max-width:128px;object-fit:contain;flex-shrink:0;align-self:flex-start;" />`;
    } catch(e) {
      console.error('Could not load logo:', e);
    }
  }
  const sceneMap = {};
  scenes.forEach(s => { sceneMap[s.id] = s; });
  const charMap = {};
  characters.forEach(c => { charMap[c.id] = c; });

const sceneOrderMap = {};
  scenes.forEach((s, i) => { sceneOrderMap[s.id] = i; });
  
  let sortedCues = [...cues].sort((a, b) => {
    const sceneA = sceneOrderMap[a.scene_id] ?? 999;
    const sceneB = sceneOrderMap[b.scene_id] ?? 999;
    if (sceneA !== sceneB) return sceneA - sceneB;
    return a.sort_order - b.sort_order;
  });
  const colorChanged = colorChangeCues(sortedCues, spotCues.filter(x => x.spot_id === spot.id));
  const irisChanged = irisChangeCues(sortedCues, spotCues.filter(x => x.spot_id === spot.id));

  if (rangeStart !== null && rangeStart !== undefined) {
    sortedCues = sortedCues.filter(c => c.track_number >= rangeStart);
  }
  if (rangeEnd !== null && rangeEnd !== undefined) {
    sortedCues = sortedCues.filter(c => c.track_number <= rangeEnd);
  }
  // hideOff: true / 'all' hides every Off cue; 'unnoted' keeps Off cues that have a note
  if (hideOff) {
    sortedCues = sortedCues.filter(c => {
      const sc = spotCues.find(sc => sc.cue_id === c.id && sc.spot_id === spot.id);
      if (!sc) return false;
      return sc.action !== 'Off' || (hideOff === 'unnoted' && pageFields.notes.print && !!safeRich(sc.notes));
    });
  }

  if (hideTracked) {
    sortedCues = sortedCues.filter(c => {
      const sc = spotCues.find(sc => sc.cue_id === c.id && sc.spot_id === spot.id);
      return sc && !isQuiet(sc);
    });
  }

  // Gel numbers only in the header (names live on the Color Load sheet)
  // A removed frame keeps its place as an empty slot (src/frames.js)
  const gelFramesHTML = withGaps(colorSlots).map(slot => `
    <div class="gel-slot"${slot.gap ? ' style="opacity:0.35;border-style:dashed;"' : ''}>
      <span class="gel-num">${slot.gap ? '&nbsp;' : (slot.gel_number || '—')}</span>
      <span class="gel-label">F${slot.slot_number}</span>
    </div>
  `).join('');

  const permSlot = colorSlots.find(s => s.is_permanent);
  const permHTML = permSlot && permSlot.gel_number ? `
    <div class="gel-slot perm">
      <span class="gel-num">${permSlot.gel_number}</span>
      <span class="gel-label">PERM</span>
    </div>
  ` : '';

  let rowsHTML = '';
  let currentSceneId = 'NONE';
  const isRange = (rangeStart !== null && rangeStart !== undefined) || (rangeEnd !== null && rangeEnd !== undefined);
  const actBreaksBefore = emptyActBreaks(scenes, sortedCues, { edges: !isRange });

  for (const cue of sortedCues) {
    const sc = spotCues.find(sc => sc.cue_id === cue.id && sc.spot_id === spot.id);
    if (!sc) continue;

    if (cue.scene_id !== currentSceneId) {
      currentSceneId = cue.scene_id;
      for (const act of actBreaksBefore(cue)) rowsHTML += sceneRowHTML(show, act, 9);
      const scene = sceneMap[cue.scene_id];
      if (scene) rowsHTML += sceneRowHTML(show, scene, 9);
    }

    const charText = escapeText(characterLabel(sc, charMap));
    const activeFrames = framesText(sc.active_frames);
    const isOff = sc.action === 'Off';
    const quiet = isQuiet(sc);
    // A note on an Off cue fills the row (it's the cue's regular note; left out when Notes don't print)
    const offNote = isOff && pageFields.notes.print ? safeRich(sc.notes) : '';

    const isIgnored = sc.ignored === 1;
    const highlight = sc.highlight;
    let rowStyle = '';
    if (isIgnored) rowStyle = 'background: rgba(180,40,40,0.08);';
    if (highlight === 'yellow') rowStyle = 'background: rgba(200,160,0,0.15);';
    if (highlight === 'red') rowStyle = 'background: rgba(200,60,60,0.15);';
    if (isIgnored) rowStyle += 'position:relative;'; // IGNORE is centered on the whole row, like scene titles

        rowsHTML += `
      <tr class="${isOff ? 'off-row' : quiet ? 'quiet-row' : ''}" style="${rowStyle}">
        <td class="lq-cell">${cue.lq_number || '—'}${trackHTML(cue, showTracks, pagePrint)}</td>
        ${isIgnored ? `
          <td colspan="7" style="padding:0;">
            <table style="width:100%;opacity:0.2;">
              <tr>
                <td class="action-cell">
                  ${sc.action && !quiet ? `<div class="action-inner">${getActionIconHTML(sc.action, 34, customActions)}<span class="action-name">${displayAction(sc.action, actionNames)}</span></div>` : ''}
                </td>
                <td class="char-cell">${charText}</td>
                <td class="int-iris-cell">
                  <div class="int-val" style="font-size:11pt;font-weight:700;">${sc.intensity || ''}</div>
                  <div class="iris-val" style="font-size:10pt;">${sc.frame_size || ''}</div>
                </td>
                <td class="frames-cell"${colorChanged.has(cue.id) ? ` style="background:${COLOR_CHANGE_BG}"` : ''}>${sc.no_color ? 'NC' : (activeFrames || '')}</td>
                <td class="time-cell">${sc.fade_time ? sc.fade_time + 's' : ''}</td>
                <td class="when-cell" style="${lineHighlightCSS(sc.when_highlight)}">${whenText(sc, cue)}</td>
                <td class="notes-cell" style="${lineHighlightCSS(sc.notes_highlight)}">${safeRich(sc.notes)}</td>
              </tr>
            </table>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20pt;font-weight:900;color:#1a1a1a;letter-spacing:0.3em;padding-left:0.3em;">— IGNORE —</div>
          </td>
        ` : isOff ? (pageFields.action.print ? `
          <td class="action-cell off-word">Off</td>
          <td colspan="6" class="off-note"><span style="${lineHighlightCSS(sc.notes_highlight)}">${offNote}</span></td>
        ` : `
          <td colspan="7" class="off-note"><span class="off-word">Off</span>${offNote ? ` &nbsp;<span style="${lineHighlightCSS(sc.notes_highlight)}">${offNote}</span>` : ''}</td>
        `) : `
        <td class="action-cell">
          ${sc.action && !quiet ? `
            <div class="action-inner">
              ${getActionIconHTML(sc.action, 34, customActions)}
              <span class="action-name">${displayAction(sc.action, actionNames)}</span>
            </div>
          ` : '<span class="empty">—</span>'}
        </td>
        <td class="char-cell">${charText || '—'}</td>
        <td class="int-iris-cell">
          <div class="int-val" style="font-size:11pt;font-weight:700;color:#1a1a1a;">${sc.intensity || '—'}</div>
          <div class="iris-val" style="font-size:10pt;color:${irisChanged.has(cue.id) ? '#333' : QUIET_GREY};">${sc.frame_size || '—'}</div>
        </td>
        <td class="frames-cell" style="${colorChanged.has(cue.id) ? `background:${COLOR_CHANGE_BG}` : `color:${QUIET_GREY}`}">${sc.no_color ? 'NC' : (activeFrames || '—')}</td>
        <td class="time-cell">${sc.fade_time ? sc.fade_time + 's' : '—'}</td>
        <td class="when-cell" style="${lineHighlightCSS(sc.when_highlight)}">${whenText(sc, cue)}</td>
        <td class="notes-cell" style="${lineHighlightCSS(sc.notes_highlight)}">${safeRich(sc.notes)}</td>
        `}
      </tr>
    `;
  }
  for (const act of actBreaksBefore(null)) rowsHTML += sceneRowHTML(show, act, 9);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
  
  @page {
    size: ${isLandscape ? '11in 8.5in' : '8.5in 11in'};
    margin: 0.45in 0.4in 0.4in 0.4in;
  }

  body {
    font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif;
    font-size: 12pt;
    color: #1a1a1a;
    background: white;
  }
  /* No action / tracked: everything in it grey (see isQuiet) */
  .quiet-row td, .quiet-row td *, .quiet-cell, .quiet-cell * { color: ${QUIET_GREY} !important; }


  .header {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 14px;
    padding-bottom: 12px;
    border-bottom: 2.5px solid #1a1a1a;
  }
  .header-top { display: flex; align-items: flex-start; gap: 14px; }
  .header-top .header-main { min-width: 0; padding-top: 2px; }
  .header-spot-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .header-spot-row .spot-card { flex-shrink: 1; min-width: 0; margin-top: 0; }
  .header-spot-row .spot-operator, .header-spot-row .spot-meta { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .header-spot-row .spot-details { min-width: 0; }
  .header-spot-row .spot-number { white-space: nowrap; }
  .header-spot-row .gel-frames { flex-shrink: 0; gap: 4px; }
  .header-spot-row .gel-slot { min-width: 42px; padding: 3px 5px; }
  .header-spot-row .spot-card { padding: 6px 10px; gap: 8px; }
  .header-spot-row .spot-number { padding-right: 8px; }
  .header-spot-row .iris-key { gap: 1px; }

  .header-logo-placeholder {
    width: 64px;
    height: 64px;
    background: #f0f0f0;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 8pt;
    color: #999;
    flex-shrink: 0;
    align-self: flex-start;
  }

  .header-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .show-title {
    font-size: 22pt;
    font-weight: 800;
    letter-spacing: -0.5px;
    line-height: 1;
  }

  .header-team {
    font-size: 8.5pt;
    color: #555;
    line-height: 1.5;
  }

  .spot-card {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    background: #f5f5f5;
    border: 1.5px solid #ddd;
    border-radius: 8px;
    padding: 6px 12px;
    margin-top: 2px;
  }

  .spot-number {
    font-size: 16pt;
    font-weight: 800;
    color: #1a1a1a;
    padding-right: 10px;
    border-right: 1.5px solid #ccc;
  }

  .spot-details {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .spot-operator {
    font-size: 11pt;
    font-weight: 700;
    color: #1a1a1a;
  }

  .spot-meta {
    font-size: 8pt;
    color: #666;
  }

  .header-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    flex-shrink: 0;
  }

  .print-label {
    font-size: 14pt;
    font-weight: 800;
    color: #1a1a1a;
  }

${IRIS_KEY_CSS}
  .print-date {
    font-size: 8.5pt;
    color: #888;
  }

  .gel-frames {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .gel-slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: #f5f5f5;
    border: 1px solid #ddd;
    border-radius: 5px;
    padding: 3px 7px;
    min-width: 46px;
    max-width: 80px;
    overflow: hidden;
  }

  .gel-slot.perm {
    background: #fffbe6;
    border-color: #f0c040;
  }

  .gel-label {
    font-size: 7pt;
    color: #888;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .gel-num {
    font-size: 9.5pt;
    font-weight: 700;
    color: #1a1a1a;
  }

  .gel-name {
    font-size: 7pt;
    color: #555;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 74px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12pt;
  }

  thead th {
    font-size: 8pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: #555;
    padding: 5px 7px;
    border-bottom: 1.5px solid #1a1a1a;
    text-align: left;
    white-space: nowrap;
  }

  tbody tr {
    border-bottom: 0.75px solid #e0e0e0;
    /* A cue never splits across pages: if it doesn't fit, the whole cue moves to the next page */
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* Keep a scene title with its first cue */
  tr.scene-row {
    break-after: avoid;
    page-break-after: avoid;
  }

  tbody tr:nth-child(even) {
    background: #fafafa;
  }

  tbody td {
    padding: 8px 7px;
    vertical-align: middle;
    line-height: 1.3;
  }

  .scene-row td {
    background: #1a1a1a;
    color: white;
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 5px 10px;
    text-align: center;
  }

  .off-row td {
    background: #f2f2f2;
    color: #bbb;
  }

  .off-row .action-inner {
    opacity: 0.35;
  }

  .off-row td.off-word, .off-row .off-word { font-size: 11pt; font-weight: 600; color: #aaa; }
  .off-row td.off-note { text-align: center; vertical-align: middle; font-size: 11pt; font-weight: 600; color: #1a1a1a; }

  .lq-cell {
    font-size: 16pt;
    font-weight: 800;
    color: #1a1a1a;
    width: 56px;
    white-space: nowrap;
  }

  .track-num { font-size: 7pt; font-weight: 600; color: #9a9a9a; line-height: 1.2; margin-top: 1px; }

  .action-cell {
    width: 130px;
  }

  .action-inner {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .action-name {
    font-size: 11pt;
    font-weight: 700;
    color: #1a1a1a;
  }

  .char-cell {
    font-size: 13pt;
    font-weight: 800;
    color: #1a1a1a;
    width: 120px;
  }

  .int-iris-cell {
    width: 72px;
    vertical-align: middle;
  }

  .frames-cell {
    font-size: 10pt;
    color: #333;
    width: 72px;
  }

  .time-cell {
    font-size: 11pt;
    font-weight: 700;
    width: 44px;
    color: #1a1a1a;
  }

  .when-cell {
    font-size: 10pt;
    color: #333;
    width: 120px;
  }

  .notes-cell {
    font-size: 10pt;
    color: #555;
    font-style: italic;
    min-width: 140px;
  }

  .empty { color: #ccc; }
  ${hiddenFieldCSS(cueFields, {
    action: '.action-cell, th.col-action', character: '.char-cell, th.col-char',
    intensity: '.int-val', iris: '.iris-val', intIris: '.int-iris-cell, th.col-intiris',
    color: '.frames-cell, th.col-color', time: '.time-cell, th.col-time',
    when: '.when-cell, th.col-when', notes: '.notes-cell, th.col-notes',
  })}
</style>
</head>
<body>
<div class="header">
  <div class="header-top">
    ${logoHTML}
    <div class="header-main">
      <div class="show-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${show.title}</div>
      <div class="header-team" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
        ${[
          show.designer ? `LD: ${show.designer}` : '',
          show.associate_ld ? `Assoc: ${show.associate_ld}` : '',
          show.assistant_ld ? `Asst: ${show.assistant_ld}` : '',
        ].filter(Boolean).join(' &nbsp;·&nbsp; ')}
      </div>
    </div>
    <div class="header-right">
      <div class="print-label">${label || 'Spot Sheet'}</div>
      <div class="print-date">${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
    </div>
  </div>
  <!-- One row under the logo: the spot, the iris pictures (when on) and the color load -->
  <div class="header-spot-row">
    <div class="spot-card">
      <div class="spot-number">SPOT ${spot.spot_number}</div>
      <div class="spot-details">
        <div class="spot-operator">${spot.operator_name || 'Operator TBD'}</div>
        <div class="spot-meta">${[spot.location, spot.fixture_type].filter(Boolean).join(' · ')}</div>
      </div>
    </div>
    ${irisPictures ? irisKeyHTML(show) : ''}
    <div class="gel-frames" style="flex-wrap:nowrap;padding:1px 2px 1px 1px;"><!-- padding keeps the last frame's border from being clipped -->
      ${gelFramesHTML}
      ${permHTML}
    </div>
  </div>
</div>

  <table>
    <thead>
<tr>
        <th>LQ</th>
        <th class="col-action">Action</th>
        <th class="col-char">Character</th>
        <th class="col-intiris">${(() => { const f = cueFieldSettings(cueFields); return f.intensity.print && f.iris.print ? 'Int / Iris' : f.intensity.print ? 'Int' : 'Iris'; })()}</th>
        <th class="col-color">Color</th>
        <th class="col-time">Time</th>
        <th class="col-when">When</th>
        <th class="col-notes">Notes</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHTML}
    </tbody>
  </table>
</body>
</html>`;
}

function buildCallerSheetHTML({ cueFields, show, spots, colorSlotsBySpot, cues, spotCuesBySpot, characters, scenes, label, customActions, showTracks = true, rangeStart = null, rangeEnd = null, paper = 'letter', irisPictures = false }) {
  let logoBase64 = '';
  if (show.logo_path) {
    try {
      const fs = require('fs');
      const data = fs.readFileSync(show.logo_path);
      const ext = show.logo_path.split('.').pop().toLowerCase();
      const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
      logoBase64 = `data:${mime};base64,${data.toString('base64')}`;
    } catch(e) {}
  }
  const isLandscape = spots.length > 2;
  const sceneMap = {};
  scenes.forEach(s => { sceneMap[s.id] = s; });
  const charMap = {};
  characters.forEach(c => { charMap[c.id] = c; });

  const sceneOrderMap = {};
  scenes.forEach((s, i) => { sceneOrderMap[s.id] = i; });
  
  let sortedCues = [...cues].sort((a, b) => {
    const sceneA = sceneOrderMap[a.scene_id] ?? 999;
    const sceneB = sceneOrderMap[b.scene_id] ?? 999;
    if (sceneA !== sceneB) return sceneA - sceneB;
    return a.sort_order - b.sort_order;
  });
  const colorChangedBySpot = {};
  for (const spot of spots) colorChangedBySpot[spot.id] = colorChangeCues(sortedCues, spotCuesBySpot[spot.id] || []);
  const irisChangedBySpot = {};
  for (const spot of spots) irisChangedBySpot[spot.id] = irisChangeCues(sortedCues, spotCuesBySpot[spot.id] || []);
  // A T· range (Print Setup): only those cues, after color changes are worked out on the whole show
  const isRange = rangeStart != null || rangeEnd != null;
  if (rangeStart != null) sortedCues = sortedCues.filter(cue => cue.track_number >= rangeStart);
  if (rangeEnd != null) sortedCues = sortedCues.filter(cue => cue.track_number <= rangeEnd);
  const printFields = cueFieldSettings(cueFields);
  // Tighter sheet when each spot gets under ~2.8in across (4+ spots on Letter; 5+ on Legal):
  // short iris names, smaller action words, a one-row color load
  const pageWidthIn = paper === 'legal' ? 14 : 11;
  // The LQ column is as wide as the longest LQ ("In *15"), so no LQ spills out of it. Past about seven
  // characters it stops growing and the LQ wraps instead
  const longestLQ = Math.max(1, ...cues.map(c => String(c.lq_number || '').length));
  const lqW = Math.max(48, Math.min(84, Math.ceil(longestLQ * 10.5 + 10)));
  const compact = (pageWidthIn - 0.7 - 0.5) / Math.max(1, spots.length) < 2.8;
  // Rough width of the iris / color / time strip (px): padding and divider, gray label, bold value.
  // If it's wider than the spot's column, the strip is scaled down to fit instead of being cut off
  const spotColPx = ((pageWidthIn - 0.7) * 96 - (lqW + 11)) / Math.max(1, spots.length) - 18;
  const detailsZoom = (items) => {
    const est = 2 + items.reduce((w, html) => {
      const lbl = (html.match(/<span class="lbl">([^<]*)<\/span>/) || [])[1] || '';
      const val = html.replace(/<span class="lbl">[^<]*<\/span>/, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, 'x');
      return w + 22 + lbl.length * 6.5 + val.length * 7.4;
    }, 0);
    return est > spotColPx ? ` style="zoom:${Math.max(0.7, spotColPx / est).toFixed(3)}"` : '';
  };
  // Character names stay on one line: a name too long for the row gets smaller type (down to 10pt,
  // or 8pt on a tight sheet), and only a name too long even then wraps. Widths are rough estimates (px)
  const nameFit = (actionText, charText, intensity, quiet) => {
    const plain = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, 'x');
    const base = compact ? 11 : 13, min = compact ? 8 : 10;
    const fixed = (quiet ? 0 : (compact ? 28 : 36)) + plain(actionText).length * (compact ? 5.8 : 7.2) + 10
      + (intensity ? (compact ? 12 : 16) + String(intensity).length * (compact ? 10.5 : 13) : 0);
    const room = spotColPx - fixed;
    const name = plain(charText || '—');
    const width = (pt) => name.length * pt * 1.333 * 0.56;
    if (width(base) <= room) return 'white-space:nowrap;';
    const pt = base * room / width(base);
    return pt >= min ? `white-space:nowrap;font-size:${pt.toFixed(1)}pt;` : `font-size:${min}pt;`;
  };
  const irisShort = {};
  for (const size of irisSizeList(show && show.iris_sizes)) irisShort[size.value] = size.label || size.value;
  const irisText = (value) => compact ? (irisShort[value] || value) : value;
  const actionNames = actionNameMap(show && show.action_names);

  const spotsHeaderHTML = spots.map(spot => {
    const slots = withGaps(colorSlotsBySpot[spot.id] || []);   // a removed frame keeps its place, empty
    const perm = (colorSlotsBySpot[spot.id] || []).find(s => s.is_permanent && (s.gel_number || s.gel_name));
    // A frame with two gels (R3313+R132) stacks them so all six frames and the permanent stay on one line
    const gelNum = (n) => String(n).includes('+')
      ? `<span class="gel-num double">${String(n).split('+').map(escapeText).join('<br>+')}</span>`
      : `<span class="gel-num">${escapeText(n)}</span>`;
    const gelHTML = slots.map(slot => `
      <div class="gel-slot"${slot.gap ? ' style="opacity:0.35;border-style:dashed;"' : ''}>
        <span class="gel-label">F${slot.slot_number}</span>
        ${slot.gap ? '<span class="gel-num">&nbsp;</span>' : gelNum(slot.gel_number || '—')}
      </div>
    `).join('') + (perm ? `
      <div class="gel-slot perm">
        <span class="gel-label">PERM</span>
        ${gelNum(perm.gel_number || perm.gel_name)}
      </div>` : '');
    return `
      <div class="spot-header-card">
        <div class="spot-header-top">
          <span class="spot-number">SPOT ${spot.spot_number}</span>
          <span class="spot-operator">${spot.operator_name || 'TBD'}</span>
          ${spot.location || spot.fixture_type ? `<span class="spot-meta">${[spot.location, spot.fixture_type].filter(Boolean).map(t => `<span>${escapeText(t)}</span>`).join('')}</span>` : ''}
        </div>
        <div class="gel-frames">${gelHTML}</div>
      </div>
    `;
  }).join('');

  const colSpan = spots.length;

  let rowsHTML = '';
  let currentSceneId = 'NONE';
  const actBreaksBefore = emptyActBreaks(scenes, sortedCues, { edges: !isRange });

  for (const cue of sortedCues) {
    if (cue.scene_id !== currentSceneId) {
      currentSceneId = cue.scene_id;
      for (const act of actBreaksBefore(cue)) rowsHTML += `<tbody class="scene">${sceneRowHTML(show, act, colSpan + 1)}</tbody>`;
      const scene = sceneMap[cue.scene_id];
      if (scene) rowsHTML += `<tbody class="scene">${sceneRowHTML(show, scene, colSpan + 1)}</tbody>`;
    }

    // Each cue is three table rows (action / iris-color-time / When-Note), so those line up across every spot
    // even when one spot's character wraps or one spot has no iris or color. Off and Tracked spots span all three.
    // If any active spot has a When or a Note, every active spot gets both (empty where it has none).
    const rowSCs = spots.map(spot => (spotCuesBySpot[spot.id] || []).find(x => x.cue_id === cue.id)).filter(x => x && x.action !== 'Off' && !isQuiet(x));
    const rowHasSay = rowSCs.some(x => (printFields.when.print && whenText(x, cue)) || (printFields.notes.print && safeRich(x.notes)));
    const cells = [[], [], []];
    for (const spot of spots) {
      const spotCues = spotCuesBySpot[spot.id] || [];
      const sc = spotCues.find(sc => sc.cue_id === cue.id);
      const isOff = !sc || sc.action === 'Off';
      const charText = sc ? escapeText(characterLabel(sc, charMap)) : '';
      const activeFrames = sc ? framesText(sc.active_frames) : '';

      if (isOff) {
        const offNote = sc && printFields.notes.print ? safeRich(sc.notes) : '';
        cells[0].push(`
          <td rowspan="3" class="spot-cell off-cell">
            <div class="off-inner">
              <span class="off-label">Off</span>
            </div>
            ${offNote ? `<div class="off-note"><span style="${lineHighlightCSS(sc.notes_highlight)}">${offNote}</span></div>` : ''}
          </td>`);
        continue;
      }
      const isIgnored = sc.ignored === 1;
      let cellStyle = '';
      if (sc.highlight === 'yellow') cellStyle = 'background:rgba(200,160,0,0.15);';
      if (sc.highlight === 'red') cellStyle = 'background:rgba(200,60,60,0.15);';
      if (isIgnored) cellStyle = 'background:rgba(220,220,220,0.3);';
      const dim = isIgnored ? 'opacity:0.2;filter:grayscale(1);' : '';
      const quiet = isQuiet(sc);

      const actionHTML = `<div class="action-inner caller-action" style="margin-bottom:0;">
                ${quiet ? '' : getActionIconHTML(sc.action, 30, customActions)}
                <span class="action-name">${quiet ? '—' : (displayAction(sc.action, actionNames) || '—')}</span>
                <span class="char-name" style="margin-left:4px;${nameFit(quiet ? '—' : displayAction(sc.action, actionNames), charText, sc.intensity, quiet)}">${charText || '—'}</span>
                <div class="intensity-badge" style="margin-left:auto;">${sc.intensity ? `<span style="font-size:11pt;font-weight:400;color:#666;margin-right:1.5pt;">@</span>${sc.intensity}` : ''}</div>
              </div>`;
      // Iris / color / time in one strip (no labels: the values speak for themselves); fields hidden on print are left out entirely
      const colorText = sc.no_color ? 'NC' : activeFrames;
      // A change is highlighted yellow; the same color as before prints grey
      const colorHL = colorChangedBySpot[spot.id].has(cue.id) ? `background:${COLOR_CHANGE_BG};` : `color:${QUIET_GREY};`;
      const items = [
        printFields.iris.print && sc.frame_size ? `<span class="detail-badge iris"${irisChangedBySpot[spot.id].has(cue.id) ? '' : ` style="color:${QUIET_GREY}"`}>${escapeText(irisText(sc.frame_size))}</span>` : '',
        printFields.color.print && colorText ? `<span class="detail-badge color" style="${colorHL}">${colorText}</span>` : '',
        printFields.time.print && sc.fade_time ? `<span class="detail-badge time">${sc.fade_time}s</span>` : '',
      ].filter(Boolean);
      // Each value stays on one line, so a long strip (Head & Shoulders + color + time) shrinks to fit the column
      const detailsHTML = items.length ? `<div class="cue-details"${detailsZoom(items)}>${items.join('')}</div>` : '';
      // When and Notes share one box, one labeled row each
      const when = whenText(sc, cue), note = safeRich(sc.notes);
      const showWhen = printFields.when.print && (quiet ? !!when : rowHasSay);
      const showNote = printFields.notes.print && (quiet ? !!note : rowHasSay);
      const sayRows = [
        showWhen ? `<div class="say-row when-text" style="${when ? lineHighlightCSS(sc.when_highlight) : ''}"><span class="lbl">When</span><span>${when || '&nbsp;'}</span></div>` : '',
        showNote ? `<div class="say-row notes-text" style="${note ? lineHighlightCSS(sc.notes_highlight) : ''}"><span class="lbl">Note</span><span>${note || '&nbsp;'}</span></div>` : '',
      ].filter(Boolean);
      const sayHTML = sayRows.length ? `<div class="say-box">${sayRows.join('')}</div>` : '';
      const ignoreHTML = isIgnored ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:14pt;font-weight:900;color:#1a1a1a;letter-spacing:0.2em;padding-left:0.2em;z-index:2;">— IGNORE —</div>` : '';

      if (quiet || isIgnored) {   // Tracked: its own short layout. Ignored: IGNORE laid over the whole box, centered
        cells[0].push(`
          <td rowspan="3" class="spot-cell${quiet ? ' quiet-cell' : ''}" style="${cellStyle}position:relative;">${ignoreHTML}
            <div style="${dim}">${actionHTML}${detailsHTML}${sayHTML}</div>
          </td>`);
      } else {
        cells[0].push(`<td class="spot-cell sec-a" style="${cellStyle}"><div style="${dim}">${actionHTML}</div></td>`);
        cells[1].push(`<td class="spot-cell sec-d" style="${cellStyle}"><div style="${dim}">${detailsHTML}</div></td>`);
        cells[2].push(`<td class="spot-cell sec-s" style="${cellStyle}"><div style="${dim}">${sayHTML}</div></td>`);
      }
    }

    rowsHTML += `
      <tbody class="cue">
        <tr class="cue-row"><td rowspan="3" class="lq-cell">${cue.lq_number || '—'}${trackHTML(cue, showTracks, printFields.page.print)}</td>${cells[0].join('')}</tr>
        <tr class="cue-row">${cells[1].join('')}</tr>
        <tr class="cue-row">${cells[2].join('')}</tr>
      </tbody>
    `;
  }
  for (const act of actBreaksBefore(null)) rowsHTML += `<tbody class="scene">${sceneRowHTML(show, act, colSpan + 1)}</tbody>`;

  const spotColHeaders = spots.map(spot => `
    <th class="spot-col-header" style="width:calc((100% - ${lqW}px) / ${spots.length})">SPOT ${spot.spot_number} · ${spot.operator_name || 'TBD'}</th>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @page {
    size: ${isLandscape ? '11in 8.5in' : '8.5in 11in'};
    margin: 0.3in 0.3in 0.3in 0.3in;
  }

  body {
    font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif;
    font-size: 11pt;
    color: #1a1a1a;
    background: white;
  }
  /* No action / tracked: everything in it grey (see isQuiet) */
  .quiet-row td, .quiet-row td *, .quiet-cell, .quiet-cell * { color: ${QUIET_GREY} !important; }


  .header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .header-logo {
    height: 52px;
    width: auto;
    max-width: 104px;
    object-fit: contain;
    flex-shrink: 0;
    align-self: flex-start;
  }

  .header-logo-placeholder {
    width: 52px;
    height: 52px;
    background: #f0f0f0;
    border-radius: 6px;
    flex-shrink: 0;
  }

  .header-main { flex: 1; }

  .show-title {
    font-size: 18pt;
    font-weight: 800;
    letter-spacing: -0.5px;
    line-height: 1;
    margin-bottom: 2px;
  }

  .header-team {
    font-size: 8pt;
    color: #555;
  }

  .header-right { text-align: right; flex-shrink: 0; }

  .print-label {
    font-size: 13pt;
    font-weight: 800;
    color: #1a1a1a;
  }

${IRIS_KEY_CSS}
  .print-date {
    font-size: 8pt;
    color: #888;
    margin-top: 2px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11pt;
    table-layout: fixed;
  }

  thead th {
    font-size: 8pt;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #fff;
    background: #1a1a1a;
    padding: 5px 8px;
    text-align: left;
  }

  thead th:first-child {
    width: ${lqW}px;
    text-align: center;
  }

  thead th.spot-col-header {
    width: calc((100% - ${lqW}px) / ${spots.length});
    border-left: 2px solid #444;
  }

  tbody tr:last-child {
    border-bottom: 1.5px solid #d0d0d0;
  }

  /* Keep a scene title with its first cue */
  tr.scene-row {
    break-after: avoid;
    page-break-after: avoid;
  }

  tbody:nth-of-type(even) tr { background: #f8f8f8; }
  /* A cue's three rows stay together on one page; a scene title stays with its first cue */
  tbody.cue { break-inside: avoid; page-break-inside: avoid; }
  tbody.scene { break-after: avoid; page-break-after: avoid; }

  .lq-cell {
    font-size: 13pt;
    font-weight: 900;
    color: #1a1a1a;
    width: ${lqW}px;
    min-width: ${lqW}px;
    max-width: ${lqW}px;
    padding: 5px 4px;
    vertical-align: middle;
    text-align: center;
    border-right: 2px solid #1a1a1a;
    overflow-wrap: anywhere;
  }

  .track-num { font-size: 7pt; font-weight: 600; color: #9a9a9a; line-height: 1.2; margin-top: 1px; }

  .spot-cell {
    padding: 5px 8px;
    vertical-align: top;
    border-left: 2px solid #ddd;
  }

  tr.cue-row {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  /* An active spot's three parts: no padding between them, so they read as one box */
  .spot-cell.sec-a { padding-bottom: 0; }
  .spot-cell.sec-d { padding-top: 0; padding-bottom: 0; }
  .spot-cell.sec-s { padding-top: 0; }

  /* An Off spot: a darker cell and a big OFF, easy to spot on paper */
  .off-cell {
    background: #e4e4e4;
    vertical-align: middle;
    text-align: center;
  }

  .off-inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .off-label {
    font-size: 20pt;
    font-weight: 900;
    color: #444;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }

  .off-note { margin-top: 4px; font-size: 10.5pt; font-weight: 600; color: #1a1a1a; text-align: center; }

  .cell-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 4px;
  }

  .action-char { flex: 1; }

  .action-inner {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 2px;
  }

  .action-name {
    font-size: 11pt;
    font-weight: 800;
    color: #1a1a1a;
    line-height: 1;
  }

  .char-name {
    font-size: 13pt;
    font-weight: 900;
    color: #1a1a1a;
    line-height: 1;
    vertical-align: middle;
  }

  .intensity-badge {
    font-size: 16pt;
    font-weight: 900;
    color: #1a1a1a;
    white-space: nowrap;
    padding-left: 4px;
    line-height: 1;
    display: flex;
    align-items: center;
    gap: 2px;
  }

  /* Small gray caps label in front of a value */
  .spot-cell .lbl {
    font-size: 6.5pt;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #8a8a8a;
    font-style: normal;
  }

  /* Iris / color / time: one white strip, items split by hairlines.
     Only a color change gets a fill, so it pops. */
  /* Action word, character and intensity sit on the same bottom line, even when one wraps */
  .caller-action { align-items: last baseline; }
  .caller-action > svg, .caller-action > img { align-self: flex-end; margin-bottom: -7px; flex-shrink: 0; width: 30px; height: 30px; }
  /* Four or more spots */
  .caller-action .action-name { white-space: nowrap; }
  .compact .caller-action { gap: 4px; flex-wrap: wrap; row-gap: 0; }
  .compact .caller-action > svg, .compact .caller-action > img { width: 24px; height: 24px; margin-bottom: -5px; }
  .compact .action-name { font-size: 8.5pt; }
  .compact .char-name { font-size: 11pt; margin-left: 2px !important; }
  .compact .intensity-badge { font-size: 13pt; padding-left: 2px; }
  .compact .spot-header-card { justify-self: stretch; margin: 0 4px; max-width: none; padding: 4px 5px; }
  .compact .gel-frames { flex-wrap: nowrap; gap: 2px; }
  .compact .gel-slot { flex: 1 1 auto; min-width: 0; padding: 1px 2px; }
  .compact .gel-num { font-size: 7pt; white-space: nowrap; letter-spacing: -0.2px; }
  .compact .gel-label { font-size: 5pt; }

  .cue-details {
    display: inline-flex;
    margin-top: 4px;
    background: #fff;
    border: 1px solid #bdbdbd;
    border-radius: 6px;
    overflow: hidden;
    max-width: 100%;
  }

  .detail-badge {
    display: flex;
    align-items: baseline;
    gap: 5px;
    white-space: nowrap;   /* "Head & Shoulders" stays on one line */
    padding: 1px 8px;
    font-size: 10.5pt;
    font-weight: 800;
    color: #1a1a1a;
  }

  .detail-badge + .detail-badge { border-left: 1px solid #dcdcdc; }

  /* When / Notes: one white box, a labeled row each */
  .say-box {
    margin-top: 4px;
    background: #fff;
    border: 1px solid #bdbdbd;
    border-radius: 6px;
    overflow: hidden;
  }

  .say-row {
    display: grid;
    grid-template-columns: 36px 1fr;
    align-items: baseline;
    padding: 1px 8px;
    font-size: 10pt;
    border-radius: 0 !important;
  }

  .say-row + .say-row { border-top: 1px solid #e3e3e3; }

  .when-text { font-weight: 700; color: #1a1a1a; }
  .notes-text { font-weight: 400; color: #333; }

  .scene-row td {
    background: #1a1a1a;
    color: white;
    font-size: 9pt;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 5px 10px;
    text-align: center;
  }

  /* Each spot's color load sits centered over its own column (first column = LQ) */
  .spots-header-row {
    display: grid;
    grid-template-columns: ${lqW}px repeat(${spots.length}, 1fr);
    column-gap: 0;
    margin-top: 4px;
    padding-bottom: 6px;
    margin-bottom: 6px;
    border-bottom: 3px solid #1a1a1a;
  }

  .spot-header-card {
    justify-self: center;
    max-width: calc(100% - 8px);
    background: #f5f5f5;
    border: 1.5px solid #ddd;
    border-radius: 6px;
    padding: 5px 8px;
  }

  /* SPOT 1 and the operator on the left; location and fixture stacked small on the right of the same line */
  .spot-header-top {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 3px;
  }

  /* SPOT 1 underlined, close under the letters, so the number stands out next to the operator */
  .spot-number { font-size: 13pt; font-weight: 900; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 1.5px; }
  .spot-operator { font-size: 10pt; font-weight: 600; color: #444; }
  .spot-meta { margin-left: auto; padding-left: 8px; display: flex; flex-direction: column; align-items: flex-end; font-size: 6.5pt; line-height: 1.15; color: #888; min-width: 0; }
  .spot-meta span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  /* Every spot's color load sits on the same line, even when a spot has no location or fixture */
  .spot-header-card { align-self: start; }

  .gel-frames { display: flex; gap: 3px; flex-wrap: nowrap; align-items: stretch; }

  .gel-slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: white;
    border: 0.75px solid #ddd;
    border-radius: 3px;
    padding: 2px 4px;
    min-width: 32px;
  }

  .gel-slot { flex: 0 1 auto; min-width: 0; justify-content: center; }
  .gel-num { white-space: nowrap; line-height: 1.15; text-align: center; }
  .gel-num.double { font-size: 6.5pt; line-height: 1.05; }
  /* The permanent frame: dark, set a little apart from the six frames */
  .gel-slot.perm { border-color: #1a1a1a; background: #1a1a1a; margin-left: 3px; }
  .gel-label { font-size: 6pt; color: #aaa; font-weight: 700; }
  .gel-slot.perm .gel-label { color: #bbb; }
  .gel-slot.perm .gel-num { color: #fff; max-width: 1.1in; overflow: hidden; text-overflow: ellipsis; }
  .gel-num { font-size: 8pt; font-weight: 800; color: #1a1a1a; }
  .gel-name { font-size: 6pt; color: #777; text-align: center; white-space: nowrap; overflow: hidden; max-width: 44px; text-overflow: ellipsis; }
  ${hiddenFieldCSS(cueFields, {
    action: '.spot-cell .action-inner > svg, .spot-cell .action-inner > img, .spot-cell .action-name',
    character: '.spot-cell .char-name', intensity: '.spot-cell .intensity-badge',
    iris: '.spot-cell .detail-badge.iris', color: '.spot-cell .detail-badge.color', time: '.spot-cell .detail-badge.time',
    when: '.spot-cell .when-text', notes: '.spot-cell .notes-text',
  })}
</style>
</head>
<body class="${compact ? 'compact' : ''}">
  <div class="header">
    ${show.logo_path ? `<img class="header-logo" src="${logoBase64}" />` : `<div class="header-logo-placeholder"></div>`}
    <div class="header-main">
      <div class="show-title">${show.title}</div>
      <div class="header-team" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
        ${[
          show.designer ? `LD: ${show.designer}` : '',
          show.associate_ld ? `Assoc: ${show.associate_ld}` : '',
          show.assistant_ld ? `Asst: ${show.assistant_ld}` : '',
        ].filter(Boolean).join(' &nbsp;·&nbsp; ')}
      </div>
    </div>
    ${irisPictures ? irisKeyHTML(show) : ''}
    <div class="header-right">
      <div class="print-label">${label || 'Caller Sheet'}</div>
      <div class="print-date">${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
    </div>
  </div>
  <div class="spots-header-row">
    <div></div>
    ${spotsHeaderHTML}
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:${lqW}px">LQ</th>
        ${spotColHeaders}
      </tr>
    </thead>
    ${rowsHTML}
  </table>
</body>
</html>`;
}

// ---------- Color Load: a column per spot, the permanent frame on top, then its frames down ----------
// Every column has the same rows, so Frame 1 lines up across spots. A frame with two or more gels splits
// into stacked bands, each with its own color, number and name, joined by a "+". The permanent row only
// prints when some spot has a permanent gel. Up to 6 spots fit on a landscape page (4 portrait); more
// spots carry on to the next page. landscape / paper come from Print Setup, to fill the page's height.
function buildColorLoadHTML({ show, spots, colorSlotsBySpot, label, landscape = spots.length > 2, paper = 'letter' }) {
  const logo = imageDataURL(show.logo_path);
  const getGelColor = (gelNum) => (!gelNum ? '#ececec' : gelColor(gelNum) || '#FFFFFF');
  const isDark = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (r * 0.299 + g * 0.587 + b * 0.114) < 140;
  };
  const permFor = (sp) => (colorSlotsBySpot[sp.id] || []).find(s => s.is_permanent && (s.gel_number || s.gel_name));
  const anyPerm = spots.some(permFor);
  const framesFor = (sp) => withGaps((colorSlotsBySpot[sp.id] || []).filter(s => !s.is_permanent));
  const rows = Math.max(1, ...spots.map(sp => framesFor(sp).length));

  // One gel band: its color, the gel number (a "+" in front of every gel after the first) and its name
  const band = (num, name, plus) => {
    const bg = getGelColor(num);
    const dark = isDark(bg);
    return `<div class="cl-band" style="background:${bg};">
      <div class="cl-gel" style="color:${dark ? '#fff' : '#1a1a1a'};">${escapeText(num || '—')}</div>
      <div class="cl-name" style="color:${dark ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.55)'};">${escapeText(name || (num ? '' : 'Empty'))}</div>
    </div>`;
  };
  // One frame row: the label on the left, the gel band(s) and a checkbox on the right
  const frameRow = (rowLabel, slot, cls = '') => {
    const nums = (slot.gel_number || '').split('+').map(x => x.trim()).filter(Boolean);
    const names = (slot.gel_name || '').split(' + ');
    const bands = nums.length > 1
      ? nums.map((n, i) => band(n, (names.length === nums.length && names[i]) || gelName(n), i > 0)).join('')
      : band(slot.gel_number, slot.gel_name, false);
    // A black "+" sits centered on the line between two gels, near the right (drawn, so it centers exactly)
    const pluses = nums.length > 1 ? nums.slice(1).map((_, i) => `<div class="cl-plus" style="top:${((i + 1) / nums.length) * 100}%;"><svg viewBox="0 0 14 14" width="14" height="14"><rect x="5.5" y="0" width="3" height="14" fill="#1a1a1a"/><rect x="0" y="5.5" width="14" height="3" fill="#1a1a1a"/></svg></div>`).join('') : '';
    return `<div class="cl-row ${cls}${nums.length > 1 ? ' multi' : ''}">
      <div class="cl-label">${rowLabel}</div>
      <div class="cl-bands">${bands}${pluses}</div>
      <div class="cl-side"><div class="cl-check"></div></div>
    </div>`;
  };

  const column = (spot) => {
    const perm = permFor(spot);
    const frames = framesFor(spot);
    const cells = [];
    if (anyPerm) cells.push(perm ? frameRow('Perm', perm, 'perm') : '<div class="cl-row perm none"><div class="cl-label">Perm</div><div class="cl-none">None</div></div>');
    for (let i = 0; i < rows; i++) {
      const f = frames[i];
      if (!f) cells.push('<div class="cl-row blank"></div>');   // this spot has fewer frames than others
      else if (f.gap) cells.push(`<div class="cl-row removed"><div class="cl-label">F${f.slot_number}</div><div class="cl-none">Removed</div></div>`);
      else cells.push(frameRow('F' + f.slot_number, f));
    }
    const meta = [spot.location, spot.fixture_type].filter(Boolean).map(escapeText).join(' · ');
    return `<div class="cl-col">
      <div class="cl-head"><div><span class="cl-num">SPOT ${spot.spot_number}</span> <span class="cl-op">${escapeText(spot.operator_name || 'TBD')}</span></div>
        <div class="cl-meta">${meta || '&nbsp;'}</div></div>
      ${cells.join('')}
    </div>`;
  };

  const perPage = landscape ? 6 : 4;
  const pages = [];
  for (let i = 0; i < Math.max(1, spots.length); i += perPage) pages.push(spots.slice(i, i + perPage));
  const pageH = landscape ? 8.5 : (paper === 'legal' ? 14 : 11);
  const bodyH = pageH - parseFloat(PAGE_MARGINS.color.top) - parseFloat(PAGE_MARGINS.color.bottom) - 0.05;
  const cols = Math.min(perPage, Math.max(1, spots.length));
  const team = [show.designer ? 'LD: ' + show.designer : '', show.associate_ld ? 'Assoc: ' + show.associate_ld : '', show.assistant_ld ? 'Asst: ' + show.assistant_ld : ''].filter(Boolean).map(escapeText).join(' · ');
  const header = `<div class="header">
    ${logo ? `<img style="height:56px;width:auto;max-width:112px;object-fit:contain;flex-shrink:0;" src="${logo}" />` : ''}
    <div class="header-left">
      <div class="show-title">${escapeText(show.title)}</div>
      ${team ? `<div class="header-team">${team}</div>` : ''}
    </div>
    <div class="header-right">
      <div class="print-label">${escapeText(label || 'Color Load')}</div>
      <div class="print-sub">All Spots Color Load</div>
      <div class="print-sub">${printDate()}</div>
    </div>
  </div>`;

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><style>${SIMPLE_SHEET_CSS}
  .cl-page { height: ${bodyH}in; display: flex; flex-direction: column; break-after: page; page-break-after: always; }
  .cl-page:last-child { break-after: auto; page-break-after: auto; }
  .cl-grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: 10px; }
  .cl-col { display: grid; grid-template-rows: auto ${anyPerm ? '1.15fr ' : ''}repeat(${rows}, 1fr); row-gap: 4px; background: #fff; border: 1.5px solid #ddd; border-radius: 10px; overflow: hidden; min-height: 0; }
  .cl-head { background: #1a1a1a; color: #fff; padding: 8px 10px; min-width: 0; }
  .cl-head > div:first-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cl-num { font-size: 14pt; font-weight: 800; }
  .cl-op { font-size: 11pt; font-weight: 600; }
  .cl-meta { font-size: 8pt; color: #aaa; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Each frame is its own small tile with a thin outline and a little space around it, so a color clearly
     belongs to one frame (white gels too); a split frame's gels are only a thin dashed line apart */
  .cl-row { position: relative; display: flex; min-height: 0; min-width: 0; margin: 0 4px; border: 1px solid #c9c9c9; border-radius: 5px; overflow: hidden; }
  .cl-col > .cl-row:last-child { margin-bottom: 4px; }
  .cl-head { margin-bottom: 0; }
  .cl-col > .cl-head + .cl-row { margin-top: 4px; }
  .cl-col > * { min-width: 0; }
  /* The frame label and the checkbox sit in plain strips at each side, so a split frame's bands stay clear */
  .cl-label { width: 30px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: #f4f4f4; font-size: 7.5pt; font-weight: 800; color: #888; text-transform: uppercase; }
  /* The checkbox sits over the gel's color at the right edge */
  .cl-side { position: absolute; right: 0; top: 0; bottom: 0; width: 32px; display: flex; align-items: center; justify-content: center; }
  .cl-bands { position: relative; flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .cl-band { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 3px 36px 3px 10px; min-height: 0; min-width: 0; overflow: hidden; }
  .multi .cl-band { padding-right: 62px; }
  .cl-gel { font-size: ${cols > 3 && !landscape ? '13pt' : '15pt'}; font-weight: 800; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cl-name { font-size: 7.5pt; line-height: 1.2; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .multi .cl-gel { font-size: 12pt; }
  .multi .cl-band + .cl-band { border-top: 1px dashed rgba(0,0,0,0.25); }
  .cl-plus { position: absolute; right: 38px; transform: translateY(-50%); width: 14px; height: 14px; display: block; z-index: 1; }
  .cl-plus svg { display: block; }
  .cl-check { width: 15px; height: 15px; border: 1.5px solid rgba(0,0,0,0.4); border-radius: 3px; background: #fff; }
  .cl-row.perm { border: 2.5px solid #1a1a1a; }
  .cl-row.perm.none, .cl-row.removed { border: 1px dashed #c9c9c9; background: #fff; }
  .cl-row.removed { }
  .cl-none { align-self: center; padding-left: 10px; font-size: 9pt; color: #aaa; }
  .cl-row.perm.none .cl-label, .cl-row.removed .cl-label { background: none; }
  .cl-row.blank { border: none; }
</style></head>
<body>
${pages.map(group => `<div class="cl-page">${header}<div class="cl-grid">${group.map(column).join('')}</div></div>`).join('')}
</body></html>`;
}

function buildSpotNotesHTML({ show, spots, cues, scenes, spotCues, characters, label }) {
  const pagePrint = cueFieldSettings(show.cue_fields).page.print;
  const actionNames = actionNameMap(show.action_names);
  let logoBase64 = '';
  if (show.logo_path) {
    try {
      const fs = require('fs');
      const data = fs.readFileSync(show.logo_path);
      const ext = show.logo_path.split('.').pop().toLowerCase();
      const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
      logoBase64 = `data:${mime};base64,${data.toString('base64')}`;
    } catch(e) {}
  }
  const sceneMap = {};
  scenes.forEach(s => { sceneMap[s.id] = s; });
  const charMap = {};
  characters.forEach(c => { charMap[c.id] = c; });
  const sceneOrderMap = {};
  scenes.forEach((s, i) => { sceneOrderMap[s.id] = i; });

  const notesForSpot = (spotId) => {
    return spotCues
      .filter(sc => sc.spot_id === spotId && sc.spot_note && sc.spot_note.trim())
      .map(sc => {
        const cue = cues.find(c => c.id === sc.cue_id);
        return { sc, cue };
      })
      .filter(({ cue }) => cue)
      .sort((a, b) => {
        const sceneA = sceneOrderMap[a.cue?.scene_id] ?? 999;
        const sceneB = sceneOrderMap[b.cue?.scene_id] ?? 999;
        if (sceneA !== sceneB) return sceneA - sceneB;
        return (a.cue?.sort_order || 0) - (b.cue?.sort_order || 0);
      });
  };

  // Notes for all spots (kept on the cue) come first, in their own section, on every spot's printout
  const allSpotsNotes = cues.filter(c => c.all_spots_note && c.all_spots_note.trim())
    .sort((a, b) => ((sceneOrderMap[a.scene_id] ?? 999) - (sceneOrderMap[b.scene_id] ?? 999)) || ((a.sort_order || 0) - (b.sort_order || 0)));
  const allSpotsHTML = allSpotsNotes.length ? `
      <div class="spot-section">
        <div class="spot-header">ALL SPOTS</div>
        ${allSpotsNotes.map(cue => {
          const scene = sceneMap[cue.scene_id];
          return `
            <div class="note-card ${cue.all_spots_note_checked ? 'checked' : ''}">
              <div class="note-meta">
                <span class="lq">LQ ${cue.lq_number || '—'}</span>
                <span class="track">T·${cue.track_number}</span>
                ${pagePrint && cue.page ? `<span class="track">pg ${cue.page}</span>` : ''}
                ${scene ? `<span class="scene">${scene.label || scene.song || ''}</span>` : ''}
                ${cue.all_spots_note_checked ? `<span class="done-badge">GIVEN</span>` : ''}
              </div>
              <div class="note-text">${cue.all_spots_note}</div>
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

  const spotsHTML = allSpotsHTML + spots.map(spot => {
    const notes = notesForSpot(spot.id);
    if (notes.length === 0) return '';
    return `
      <div class="spot-section">
        <div class="spot-header">SPOT ${spot.spot_number} · ${spot.operator_name || 'TBD'}</div>
        ${notes.map(({ sc, cue }) => {
          const scene = sceneMap[cue.scene_id];
          const charText = escapeText(characterLabel(sc, charMap));
          return `
            <div class="note-card ${sc.note_checked ? 'checked' : ''}">
              <div class="note-meta">
                <span class="lq">LQ ${cue.lq_number || '—'}</span>
                <span class="track">T·${cue.track_number}</span>
                ${pagePrint && cue.page ? `<span class="track">pg ${cue.page}</span>` : ''}
                ${scene ? `<span class="scene">${scene.label || scene.song || ''}</span>` : ''}
                ${sc.action ? `<span class="action">${displayAction(sc.action, actionNames)}</span>` : ''}
                ${charText ? `<span class="char">${charText}</span>` : ''}
                ${sc.note_checked ? `<span class="done-badge">GIVEN</span>` : ''}
              </div>
              <div class="note-text">${sc.spot_note}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: 8.5in 11in; margin: 0.5in; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; font-size: 11pt; color: #1a1a1a; background: white; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 2.5px solid #1a1a1a; }
  .show-title { font-size: 20pt; font-weight: 800; }
  .header-right { text-align: right; }
  .print-label { font-size: 13pt; font-weight: 800; }
  .print-date { font-size: 8pt; color: #888; margin-top: 2px; }
  .spot-section { margin-bottom: 24px; }
  .spot-header { font-size: 11pt; font-weight: 800; color: #fff; background: #1a1a1a; text-transform: uppercase; letter-spacing: 0.06em; padding: 6px 10px; margin-bottom: 10px; }
  .note-card { padding: 12px 14px; border: 1px solid #ddd; border-radius: 8px; margin-bottom: 8px; }
  .note-card.checked { background: #f9f9f9; opacity: 0.7; }
  .note-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
  .lq { font-size: 14pt; font-weight: 800; }
  .track { font-size: 9pt; color: #888; }
  .scene { font-size: 9pt; font-weight: 700; color: #555; text-transform: uppercase; letter-spacing: 0.04em; }
  .action { font-size: 9pt; color: #555; background: #f0f0f0; padding: 1px 6px; border-radius: 4px; }
  .char { font-size: 10pt; font-weight: 700; }
  .done-badge { font-size: 8pt; font-weight: 800; color: #1D9E75; background: #e8f8f0; padding: 1px 6px; border-radius: 4px; margin-left: auto; }
  .note-text { font-size: 12pt; line-height: 1.5; color: #1a1a1a; white-space: pre-wrap; }
  .note-card.checked .note-text { text-decoration: line-through; color: #888; }
</style>
</head>
<body>
  <div class="header">
    <div style="display:flex;align-items:flex-start;gap:12px;flex:1;">
      ${logoBase64 ? `<img style="height:52px;width:auto;max-width:104px;object-fit:contain;flex-shrink:0;" src="${logoBase64}" />` : ''}
      <div>
        <div class="show-title">${show.title}</div>
      <div style="font-size:8.5pt;color:#555;margin-top:3px;">${[show.designer ? 'LD: ' + show.designer : '', show.associate_ld ? 'Assoc: ' + show.associate_ld : '', show.assistant_ld ? 'Asst: ' + show.assistant_ld : ''].filter(Boolean).join(' · ')}</div>
    </div>
    </div>
    <div class="header-right">
      <div class="print-label">${label ? escapeText(label) + ' — ' : ''}Spot Notes</div>
      <div class="print-date">${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
    </div>
  </div>
  ${spotsHTML}
</body>
</html>`;
}

// Cast grid: photo, character, performer and costume notes for every character, with the standard show header
function buildCharactersHTML({ show, characters, label, showCostumeNotes, paper = 'letter', landscape = false }) {
  const fs = require('fs');
  const imageData = (filePath) => {
    if (!filePath) return '';
    try {
      const ext = filePath.split('.').pop().toLowerCase();
      const mime = { png: 'image/png', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp' }[ext] || 'image/jpeg';
      return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
    } catch(e) { return ''; }
  };
  const logo = imageData(show.logo_path);
  const initials = name => (String(name || '').match(/[\p{L}\p{N}]+/gu) || ['?']).slice(0, 2).map(w => w[0].toUpperCase()).join('');

  // Always one page: choose the column count whose cells come out closest to a portrait card,
  // then size text to the cell. The content area is the paper minus margins (0.8in across, ~0.95in down).
  const pageW = landscape ? (paper === 'legal' ? 14 : 11) : 8.5, pageH = landscape ? 8.5 : (paper === 'legal' ? 14 : 11);
  const GAP = 10, GRID_W = (pageW - 0.8) * 96, GRID_H = (pageH - 0.95) * 96 - 96; // minus ~1in for the header
  const n = Math.max(characters.length, 1);
  let best = null;
  for (let cols = 1; cols <= 12; cols++) {
    const rows = Math.ceil(n / cols);
    const cellW = (GRID_W - GAP * (cols - 1)) / cols;
    const cellH = (GRID_H - GAP * (rows - 1)) / rows;
    const emptyCells = cols * rows - n; // prefer grids without a ragged last row
    const score = Math.abs(Math.log((cellW / cellH) / 0.62)) + emptyCells / (cols * rows);
    if (!best || score < best.score) best = { cols, rows, cellW, cellH, score };
  }
  const k = Math.max(0.55, Math.min(1, best.cellW / 170));
  // Every card's bottom part is the same height: costume notes get two lines' worth of space, and a
  // longer note gets smaller type to fit in it (no JavaScript in the print window, so it's measured here).
  const notePt = Math.max(6, 8 * k), LINE = 1.35, PX = 96 / 72;
  const noteBoxPx = 2 * notePt * PX * LINE;
  const noteTextW = best.cellW - 2 * Math.round(9 * k) - 3;
  const linesAt = (text, pt) => {
    const perLine = Math.max(1, Math.floor(noteTextW / (pt * PX * 0.53)));
    let lines = 1, used = 0;
    for (const w of String(text).split(/\s+/).filter(Boolean)) {
      const len = Math.min(w.length, perLine);
      if (used && used + 1 + len > perLine) { lines++; used = len; } else used += (used ? 1 : 0) + len;
    }
    return lines;
  };
  const noteFit = (text) => {
    let pt = notePt;
    while (pt > 4.5 && linesAt(text, pt) * pt * PX * LINE > noteBoxPx + 0.5) pt -= 0.25;
    return { pt, lines: Math.max(1, Math.floor((noteBoxPx + 0.5) / (pt * PX * LINE))) };
  };

  const cardsHTML = characters.map(c => {
    const fit = c.costume_notes ? noteFit(c.costume_notes) : null;
    const photo = imageData(c.photo_path);
    return `
      <div class="card">
        ${photo ? `<img class="photo" src="${photo}" />` : `<div class="photo placeholder">${escapeText(initials(c.name))}</div>`}
        <div class="card-body">
          <div class="char-name">${escapeText(c.name)}</div>
          <div class="actor-name">${c.actor_name ? escapeText(c.actor_name) : '&nbsp;'}</div>
          ${showCostumeNotes ? (c.costume_notes
            ? `<div class="costume"><span class="costume-label">Costume</span><div class="costume-text" style="font-size:${fit.pt.toFixed(2)}pt;-webkit-line-clamp:${fit.lines}">${escapeText(c.costume_notes)}</div></div>`
            : '<div class="costume empty-note"><span class="costume-label">&nbsp;</span><div class="costume-text"></div></div>') : ''}
        </div>
      </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: 8.5in 11in; margin: 0.5in 0.4in 0.4in 0.4in; }
  html, body { height: ${(pageH - 0.95).toFixed(2)}in; overflow: hidden; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; font-size: 11pt; color: #1a1a1a; background: white; display: flex; flex-direction: column; }

  .header { flex-shrink: 0; display: flex; align-items: flex-start; gap: 12px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 2.5px solid #1a1a1a; }
  .header-left { flex: 1; }
  .show-title { font-size: 22pt; font-weight: 800; letter-spacing: -0.5px; line-height: 1; margin-bottom: 4px; }
  .header-team { font-size: 8.5pt; color: #555; margin-bottom: 2px; }
  .header-right { text-align: right; flex-shrink: 0; }
  .print-label { font-size: 14pt; font-weight: 800; color: #1a1a1a; }
  .print-sub { font-size: 8.5pt; color: #888; margin-top: 2px; }

  .grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(${best.cols}, 1fr); grid-template-rows: repeat(${best.rows}, 1fr); gap: ${GAP}px; padding: 1px 2px 2px 1px; }
  .card { min-height: 0; display: flex; flex-direction: column; border: 1.5px solid #ddd; border-radius: ${Math.round(10 * k)}px; overflow: hidden; background: #fff; }
  .photo { display: block; width: 100%; flex: 1; min-height: 0; object-fit: cover; background: #f0f0f0; }
  .placeholder { display: flex; align-items: center; justify-content: center; font-size: ${(28 * k).toFixed(1)}pt; font-weight: 800; color: #c8c8c8; }
  .card-body { flex-shrink: 0; padding: ${Math.round(7 * k)}px ${Math.round(9 * k)}px ${Math.round(9 * k)}px; }
  .char-name { font-size: ${Math.max(7, 12 * k).toFixed(1)}pt; font-weight: 800; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .actor-name { font-size: ${Math.max(6.5, 9 * k).toFixed(1)}pt; color: #555; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .costume { margin-top: ${Math.round(5 * k)}px; padding-top: ${Math.round(5 * k)}px; border-top: 1px solid #eee; }
  .costume.empty-note { border-top-color: transparent; }
  .costume-text { height: ${noteBoxPx.toFixed(1)}px; font-size: ${notePt.toFixed(1)}pt; color: #333; line-height: ${LINE}; display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
  .costume-label { display: block; font-size: ${Math.max(5.5, 6.5 * k).toFixed(1)}pt; font-weight: 700; color: #999; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 1px; }
  .empty { color: #999; font-size: 11pt; padding: 40px 0; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    ${logo ? `<img style="height:56px;width:auto;max-width:112px;object-fit:contain;flex-shrink:0;" src="${logo}" />` : ''}
    <div class="header-left">
      <div class="show-title">${escapeText(show.title)}</div>
      <div class="header-team">${[show.designer ? 'LD: ' + show.designer : '', show.associate_ld ? 'Assoc: ' + show.associate_ld : '', show.assistant_ld ? 'Asst: ' + show.assistant_ld : ''].filter(Boolean).map(escapeText).join(' · ')}</div>
    </div>
    <div class="header-right">
      <div class="print-label">${escapeText(label || 'Characters')}</div>
      <div class="print-sub">Characters &amp; Cast · ${characters.length}</div>
      <div class="print-sub">${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
    </div>
  </div>
  ${characters.length ? `<div class="grid">${cardsHTML}</div>` : '<div class="empty">No characters yet. Add them on the Characters screen.</div>'}
</body>
</html>`;
}

// ---------- Shared pieces for the action key, scene list and cover pages ----------

// Built-in actions in the same order as the cue list's action menu
const BUILTIN_ACTIONS = ['Pick Up', 'Increase', 'Decrease', 'Fade Out', 'Fade In Place', 'Bump Up', 'Bump Out', 'Swap To', 'Slide To', 'Stay With',
  'Iris In', 'Iris Out', 'Iris/Fade Up', 'Iris/Fade Down', 'Iris/Fade Out', 'Up & Out', 'Dump & Restore', 'Bump Color', 'Roll Color', 'Ballyhoo', 'Off'];

function imageDataURL(filePath) {
  if (!filePath) return '';
  try {
    const ext = filePath.split('.').pop().toLowerCase();
    const mime = { png: 'image/png', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp' }[ext] || 'image/jpeg';
    return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
  } catch (e) { return ''; }
}

const printDate = () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

// The show's lighting team (and producer) as [role, name] pairs, filled-in ones only
function showTeam(show) {
  return [['Producer', show.producer], ['Lighting Designer', show.designer], ['Associate LD', show.associate_ld], ['Assistant LD', show.assistant_ld],
    ['Production Electrician', show.production_electrician], ['Programmer', show.programmer]].filter(([, name]) => name);
}

// Actions used anywhere in the show, in action-menu order, then custom actions
function actionsUsed(spotCues, customActions) {
  const used = new Set(spotCues.map(sc => sc.action).filter(a => a && a !== 'Tracked'));
  const order = [...BUILTIN_ACTIONS, ...(customActions || []).map(a => a.name)];
  return [...order.filter(a => used.has(a)), ...[...used].filter(a => !order.includes(a))];
}

// The header used by the action key and scene list (same look as the other one-page sheets)
const SIMPLE_SHEET_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; font-size: 11pt; color: #1a1a1a; background: white; }
  .header { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 2.5px solid #1a1a1a; }
  .header-left { flex: 1; }
  .show-title { font-size: 22pt; font-weight: 800; letter-spacing: -0.5px; line-height: 1; margin-bottom: 4px; }
  .header-team { font-size: 8.5pt; color: #555; margin-bottom: 2px; }
  .header-right { text-align: right; flex-shrink: 0; }
  .print-label { font-size: 14pt; font-weight: 800; color: #1a1a1a; }
  .print-sub { font-size: 8.5pt; color: #888; margin-top: 2px; }
  .section-title { font-size: 8pt; font-weight: 700; color: #888; text-transform: uppercase; letter-spacing: 0.08em; margin: 4px 0 8px; }
  .empty { color: #999; font-size: 11pt; padding: 40px 0; text-align: center; }`;

function simpleHeaderHTML(show, label, kindName, sub) {
  const logo = imageDataURL(show.logo_path);
  const team = [show.designer ? 'LD: ' + show.designer : '', show.associate_ld ? 'Assoc: ' + show.associate_ld : '', show.assistant_ld ? 'Asst: ' + show.assistant_ld : ''].filter(Boolean).map(escapeText).join(' · ');
  return `
  <div class="header">
    ${logo ? `<img style="height:56px;width:auto;max-width:112px;object-fit:contain;flex-shrink:0;" src="${logo}" />` : ''}
    <div class="header-left">
      <div class="show-title">${escapeText(show.title)}</div>
      ${team ? `<div class="header-team">${team}</div>` : ''}
    </div>
    <div class="header-right">
      <div class="print-label">${escapeText(label || kindName)}</div>
      <div class="print-sub">${escapeText(sub)}</div>
      <div class="print-sub">${printDate()}</div>
    </div>
  </div>`;
}

// ---------- Action key: every action symbol and what it's called ----------
function buildActionKeyHTML({ show, label, customActions, usedOnly, spotCues, landscape = false }) {
  const used = new Set(actionsUsed(spotCues, customActions));
  const builtins = BUILTIN_ACTIONS.filter(a => !usedOnly || used.has(a));
  const customs = (customActions || []).filter(a => !usedOnly || used.has(a.name));
  const card = (name, custom) => `
    <div class="key-card">
      <div class="key-icon">${getActionIconHTML(name, 40, customActions)}</div>
      <div class="key-name">${escapeText(displayAction(name, actionNameMap(show.action_names)))}</div>
    </div>`;
  const total = builtins.length + customs.length;
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><style>${SIMPLE_SHEET_CSS}
  .key-grid { display: grid; grid-template-columns: repeat(${landscape ? 4 : 3}, 1fr); gap: 8px; margin-bottom: 18px; }
  .key-card { display: flex; align-items: center; gap: 12px; padding: 9px 12px; border: 1.5px solid #e2e2e2; border-radius: 10px; break-inside: avoid; }
  .key-icon { width: 40px; height: 40px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
  .key-name { font-size: 11.5pt; font-weight: 700; line-height: 1.2; }
</style></head>
<body>
  ${simpleHeaderHTML(show, label, 'Action Key', (usedOnly ? 'Actions in this show' : 'Action symbols') + ' · ' + total)}
  ${!total ? '<div class="empty">No actions used in this show yet.</div>' : ''}
  ${builtins.length ? `<div class="section-title">${usedOnly ? 'Actions' : 'Built-in actions'}</div><div class="key-grid">${builtins.map(a => card(a, false)).join('')}</div>` : ''}
  ${customs.length ? `<div class="section-title">This show's custom actions</div><div class="key-grid">${customs.map(a => card(a.name, true)).join('')}</div>` : ''}
</body></html>`;
}

// ---------- Scene list: every scene in order with its song, cues, LQ / T· range and script pages ----------
function buildSceneListHTML({ show, label, scenes, cues }) {
  const range = (vals) => {
    const v = vals.filter(x => x !== null && x !== undefined && String(x).trim() !== '');
    if (!v.length) return '—';
    return v[0] === v[v.length - 1] ? escapeText(v[0]) : `${escapeText(v[0])}–${escapeText(v[v.length - 1])}`;
  };
  let n = 0;
  const { actBar, actText } = printColors(show.print_colors);
  const rows = scenes.map(sc => {
    const sceneCues = cues.filter(c => c.scene_id === sc.id);
    if (sc.act_break) {
      // An act's own cues (before its first scene, like Preshow) fill the same columns as a scene's
      const has = sceneCues.length > 0;
      return `<tr class="act"><td></td><td colspan="2">${escapeText(sc.label)}${sc.song ? ` <span class="song">${escapeText(sc.song)}</span>` : ''}</td>
        <td class="c">${has ? sceneCues.length : ''}</td>
        <td class="c">${has ? range(sceneCues.map(c => c.lq_number)) : ''}</td>
        <td class="c">${has ? range(sceneCues.map(c => c.track_number)) : ''}</td>
        <td class="c">${has ? range(sceneCues.map(c => c.page)) : ''}</td></tr>`;
    }
    n++;
    return `<tr>
      <td class="num">${n}</td>
      <td class="scene">${escapeText(sc.label)}</td>
      <td class="song">${escapeText(sc.song || '')}</td>
      <td class="c">${sceneCues.length || '—'}</td>
      <td class="c">${range(sceneCues.map(c => c.lq_number))}</td>
      <td class="c">${range(sceneCues.map(c => c.track_number))}</td>
      <td class="c">${range(sceneCues.map(c => c.page))}</td>
    </tr>`;
  }).join('');
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><style>${SIMPLE_SHEET_CSS}
  table { width: 100%; border-collapse: collapse; }
  thead th { font-size: 7.5pt; font-weight: 700; color: #888; text-transform: uppercase; letter-spacing: 0.06em; text-align: left; padding: 0 8px 6px; border-bottom: 1.5px solid #1a1a1a; }
  thead th.c { text-align: center; }
  td { padding: 8px; border-bottom: 1px solid #e6e6e6; font-size: 10.5pt; vertical-align: top; }
  tr { break-inside: avoid; }
  td.num { width: 30px; color: #999; font-weight: 700; font-size: 9pt; }
  td.scene { font-weight: 800; }
  td.song { color: #555; }
  td.c { text-align: center; white-space: nowrap; font-variant-numeric: tabular-nums; }
  tr.act td { background: ${actBar}; color: ${actText}; font-weight: 800; font-size: 9.5pt; text-transform: uppercase; letter-spacing: 0.05em; padding: 6px 8px; border-bottom: none; }
  tr.act .song { text-transform: none; letter-spacing: 0; font-weight: 600; margin-left: 6px; }
  tr.act td.c { text-transform: none; letter-spacing: 0; font-size: 10.5pt; }
</style></head>
<body>
  ${simpleHeaderHTML(show, label, 'Scene List', `${n} scene${n === 1 ? '' : 's'} · ${cues.length} cue${cues.length === 1 ? '' : 's'}`)}
  ${scenes.length ? `<table>
    <thead><tr><th></th><th>Scene</th><th>Song</th><th class="c">Cues</th><th class="c">LQ</th><th class="c">T·</th><th class="c">Pages</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>` : '<div class="empty">No scenes yet. Add them on the Scenes screen.</div>'}
</body></html>`;
}

// ---------- Cover page for the caller sheet and spot sheets ----------
// Its own first page, top to bottom: the label and date (small), the show name, the logo, the theatre
// and producer; each spot (number, operator and position, the fixture in gray) with its color load in
// one row; a key to the action symbols used in the show; and the lighting team, centered at the very
// bottom (only the roles that have a name). On a landscape page (caller sheet with 3+ spots) the show name, logo, theatre and producer
// sit in a left column beside the spots and key. Every class starts with "cv-" so it can't clash with
// the sheet it's added to. pageHeightIn is the sheet's printable height.
function coverPageHTML({ show, label, sheetName, spots, colorSlotsBySpot, spotCues, customActions, pageHeightIn, landscape }) {
  const logo = imageDataURL(show.logo_path);
  const team = showTeam(show).filter(([role]) => role !== 'Producer');
  const keyActions = actionsUsed(spotCues, customActions);
  const single = spots.length === 1;
  const swatch = (gelNum) => (!gelNum ? '#ececec' : gelColor(gelNum) || '#FFFFFF');
  const dark = (hex) => { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return (r * 0.299 + g * 0.587 + b * 0.114) < 140; };
  // One frame: its color (several gels stack as bands), the frame label and the full gel number
  const frame = (labelText, gelNumber, perm) => {
    const nums = (gelNumber || '').split('+').map(x => x.trim()).filter(Boolean);
    const bands = nums.length ? nums.map(n => swatch(n)) : [swatch('')];
    const d = nums.length === 1 && dark(bands[0]);
    // Several gels: each gel's color as its own band, stacked behind the text
    const bandsHTML = bands.length > 1 ? `<div class="cv-bands">${bands.map(c => `<div style="background:${c};"></div>`).join('')}</div>` : '';
    return `<div class="cv-frame${perm ? ' cv-perm' : ''}" style="background:${bands[0]};">${bandsHTML}
      <div class="cv-frame-label" style="color:${d ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.5)'}">${labelText}</div>
      <div class="cv-frame-gel" style="color:${d ? '#fff' : '#1a1a1a'}">${nums.length ? nums.map(escapeText).join('+<wbr>') : '—'}</div>
    </div>`;
  };
  // Every spot's frames sit on one shared grid: a column per frame number (and one for PERM), the same
  // width for every spot, so Frame 1 lines up with Frame 1. A spot missing a frame leaves that space empty.
  const most = Math.max(0, ...spots.map(sp => withGaps(colorSlotsBySpot[sp.id] || []).length));
  const frameNumbers = Array.from({ length: most }, (_, i) => i + 1);
  const permFor = (sp) => (colorSlotsBySpot[sp.id] || []).find(sl => sl.is_permanent && (sl.gel_number || sl.gel_name));
  const anyPerm = spots.some(permFor);
  const columns = frameNumbers.length + (anyPerm ? 1 : 0);
  const spotBlocks = spots.map(spot => {
    const slots = colorSlotsBySpot[spot.id] || [];
    const perm = permFor(spot);
    const own = withGaps(slots);   // a removed frame (below this spot's last) shows as an empty frame
    const cells = frameNumbers.map(n => { const sl = own.find(x => x.slot_number === n); return !sl ? '<div></div>' : sl.gap ? `<div style="opacity:0.35">${frame('F' + n, '', false)}</div>` : frame('F' + n, sl.gel_number, false); });
    if (anyPerm) cells.push(perm ? frame('PERM', perm.gel_number, true) : '<div></div>');
    const title = [`Spot ${spot.spot_number}`, spot.operator_name, spot.location].filter(Boolean).map(escapeText).join(' · ');
    return `<div class="cv-spot">
      <div class="cv-spot-title">${title}</div>
      ${spot.fixture_type ? `<div class="cv-spot-fixture">${escapeText(spot.fixture_type)}</div>` : ''}
      <div class="cv-frames">${cells.join('')}</div>
    </div>`;
  }).join('');
  const identity = `
    <div class="cv-title">${escapeText(show.title)}</div>
    ${logo ? `<div class="cv-logo-box"><img class="cv-logo" src="${logo}" /></div>` : ''}
    ${show.theatre ? `<div class="cv-theatre">${escapeText(show.theatre)}</div>` : ''}
    ${show.producer ? `<div class="cv-producer">${escapeText(show.producer)}</div>` : ''}`;
  const sheetLine = single ? '' : `<div class="cv-sheet-name">${escapeText(sheetName)}</div>`;
  const meta = `<div class="cv-meta">${label ? `<span class="cv-label">${escapeText(label)}</span>` : ''}<span class="cv-date">${printDate()}</span></div>`;
  const teamHTML = team.length ? `<div class="cv-team-band">
    <hr class="cv-team-rule" />
    ${team.map(([role, name]) => `<div class="cv-team-line"><span class="cv-role">${role}:</span> ${escapeText(name)}</div>`).join('')}
  </div>` : '';
  // Landscape (the caller sheet): the label, date and sheet name stack with the show title and logo in the
  // left column, and the team goes under them, so the spots and action key have the right side to themselves
  const key = keyActions.length ? `<div class="cv-key">
      <div class="cv-section">Action key</div>
      <div class="cv-key-grid">${keyActions.map(a => `<div class="cv-key-item">${getActionIconHTML(a, 22, customActions)}<span>${escapeText(displayAction(a, actionNameMap(show.action_names)))}</span></div>`).join('')}</div>
    </div>` : '';
  return `
<style>
  .cv-page { height: ${pageHeightIn}in; overflow: hidden; display: flex; flex-direction: column; break-after: page; page-break-after: always;
    font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; color: #1a1a1a;
    border: 2.5px solid #1a1a1a; border-radius: 14px; padding: ${landscape ? '0.22in 0.3in' : '0.3in 0.32in'};
    /* kept a few pixels inside the printable area so the PDF never trims the border's right edge */
    width: calc(100% - 6px); margin: 0 auto; }
  .cv-top { flex: 1 1 auto; min-height: 0; display: flex; ${landscape ? 'flex-direction: row; gap: 0.35in;' : 'flex-direction: column;'} }
  .cv-identity { display: flex; flex-direction: column; align-items: center; text-align: center; min-height: 0; ${landscape ? 'width: 3.4in; flex-shrink: 0; justify-content: center;' : 'flex: 1 1 auto;'} }
  .cv-main { display: flex; flex-direction: column; min-width: 0; ${landscape ? 'flex: 1; justify-content: center;' : ''} }
  .cv-meta { display: flex; justify-content: center; align-items: center; gap: 10px; margin-bottom: 8px; min-height: 22px; }
  .cv-label { font-size: 13pt; font-weight: 800; color: #1a1a1a; }   /* like the label in the sheets' headers */
  .cv-date { font-size: 9pt; color: #888; }
  .cv-title { font-size: ${landscape ? '30pt' : '38pt'}; font-weight: 800; letter-spacing: -1px; line-height: 1.1;
    text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 7px; }
  .cv-logo-box { flex: 1 1 auto; min-height: 1.2in; max-height: ${landscape ? '3.4in' : pageHeightIn > 11 ? '6.2in' : '3.6in'}; width: 100%; display: flex; justify-content: center; margin: 12px 0; }   /* taller logo on Legal */
  .cv-logo { height: 100%; max-width: 100%; object-fit: contain; }
  .cv-theatre { font-size: 13pt; font-weight: 600; color: #333; }
  .cv-producer { font-size: 11pt; color: #666; margin-top: 3px; }
  .cv-sheet-name { font-size: 16pt; font-weight: 800; text-align: center; margin: ${landscape ? '0 0 10px' : '16px 0 4px'}; }
  .cv-spots { display: flex; flex-direction: column; gap: ${single ? '0' : '10px'}; margin-top: ${single && !landscape ? '18px' : '6px'}; }
  .cv-spot { text-align: ${landscape ? 'left' : 'center'}; }
  .cv-spot-title { font-size: ${single ? '19pt' : '13pt'}; font-weight: 800; color: #1a1a1a; line-height: 1.15; }
  .cv-spot-fixture { font-size: ${single ? '12pt' : '10pt'}; color: #888; margin-top: 2px; }
  .cv-frames { display: grid; grid-template-columns: repeat(${Math.max(columns, 1)}, minmax(0, 1fr)); gap: 5px; margin-top: ${single ? '10px' : '6px'}; }
  .cv-frame { position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: center; border-radius: 6px; border: 1px solid rgba(0,0,0,0.12); padding: ${single ? '7px 8px' : '4px 6px'}; text-align: center; }
  .cv-perm { border: 2px solid #C8A26B; }
  .cv-bands { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .cv-bands > div { flex: 1; }
  .cv-frame-label, .cv-frame-gel { position: relative; }
  .cv-frame-label { font-size: 7pt; font-weight: 700; letter-spacing: 0.04em; }
  .cv-frame-gel { font-size: ${single ? '12pt' : '9.5pt'}; font-weight: 800; line-height: 1.15; overflow-wrap: normal; }
  .cv-section { font-size: 7.5pt; font-weight: 700; color: #888; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 7px; }
  .cv-key { margin-top: ${single ? '20px' : '14px'}; }
  .cv-key-grid { display: grid; grid-template-columns: repeat(${landscape ? 4 : 4}, 1fr); gap: 6px 10px; }
  .cv-key-item { display: flex; align-items: center; gap: 6px; font-size: 8.5pt; font-weight: 600; min-width: 0; }
  .cv-key-item svg, .cv-key-item img { flex-shrink: 0; }
  .cv-team-band { flex-shrink: 0; margin-top: auto; padding-top: 14px; text-align: center; }
  .cv-team-rule { width: 2.2in; border: none; border-top: 1px solid #c8c8c8; margin: 0 auto 10px; }
  .cv-team-line { font-size: 11pt; line-height: 1.6; color: #1a1a1a; font-weight: 400; }
  .cv-team-line .cv-role { color: #8a8a8a; }
  ${landscape ? `.cv-identity .cv-meta { margin-bottom: 4px; }
  .cv-identity .cv-team-band { margin-top: 0; padding-top: 12px; }
  .cv-identity .cv-team-line { font-size: 9.5pt; line-height: 1.5; }
  .cv-identity .cv-team-rule { width: 1.6in; margin-bottom: 8px; }` : ''}
  /* No logo: no empty logo space. The title grows a little and the title and spots sit together,
     centered on the page (portrait), instead of the title alone at the top */
  .cv-nologo .cv-top { justify-content: center; ${landscape ? '' : 'gap: 0.45in;'} }
  .cv-nologo .cv-identity { ${landscape ? '' : 'flex: 0 0 auto;'} }
  .cv-nologo .cv-title { font-size: ${landscape ? '34pt' : '46pt'}; text-underline-offset: 9px; }
  .cv-nologo .cv-theatre { font-size: ${landscape ? '14pt' : '16pt'}; margin-top: 14px; }
  .cv-nologo .cv-producer { font-size: 12pt; margin-top: 4px; }
  .cv-nologo .cv-main { ${landscape ? '' : 'flex: 0 0 auto;'} }
</style>
<div class="cv-page${logo ? '' : ' cv-nologo'}">
  ${landscape ? '' : meta}
  <div class="cv-top">
    <div class="cv-identity">${landscape ? meta + sheetLine : ''}${identity}${landscape ? teamHTML : ''}</div>
    <div class="cv-main">
      ${landscape ? '' : sheetLine}
      <div class="cv-spots">${spotBlocks}</div>
      ${key}
    </div>
  </div>
  ${landscape ? '' : teamHTML}
</div>`;
}

// Puts a cover page in front of a sheet's own pages
function withCoverPage(sheetHTML, coverHTML) {
  return sheetHTML.replace(/<body([^>]*)>/, (m) => m + coverHTML);
}

// Page margins per sheet type (the sheets' HTML is laid out for these)
const PAGE_MARGINS = {
  spot: { top: '0.5in', right: '0.4in', bottom: '0.4in', left: '0.4in' },
  caller: { top: '0.4in', right: '0.35in', bottom: '0.35in', left: '0.35in' },
  color: { top: '0.5in', right: '0.4in', bottom: '0.4in', left: '0.4in' },
  notes: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' },
  characters: { top: '0.5in', right: '0.4in', bottom: '0.4in', left: '0.4in' },
  actions: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' },
  scenes: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' },
};

function countPages(pdf) {
  return (Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
}

module.exports = { buildSpotSheetHTML, buildCallerSheetHTML, buildColorLoadHTML, buildSpotNotesHTML, buildCharactersHTML, buildActionKeyHTML, buildSceneListHTML, coverPageHTML, withCoverPage, countPages, PAGE_MARGINS };
