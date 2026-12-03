// Cue Defaults (Show Settings → Cue Defaults): starting values for a spot's intensity, time, iris size
// and color, stored on the show as JSON in shows.cue_defaults:
//   { intensity, fade_time, frame_size, active_frames ("F1,F3"), no_color (0/1) }   ('' / 0 = no default)
//
// They're filled in when an action is picked for a spot in a cue, and only into boxes that are empty:
//   - Time: on any action. An action with its own time still wins (Bump Up → 0).
//   - Intensity, iris and color: only when the spot is coming out of Off (no earlier cue, or the cue
//     before left it off), so a spot that's already up keeps tracking its look. An action that ends
//     at Out still wins (Fade Out → Out).
//   - Actions that bring the spot up (Pick Up, Bump Up, Up & Out) always set the intensity: the show's
//     default if it has one, otherwise Full.
//   - Picking Off clears the box, and coming back from Off starts clean (only a note written while it was
//     Off stays), so nothing from before Off comes back.
//   - A time the last action filled in (Bump Up → 0) goes when the action changes, so the default time
//     fills in again. A different time, typed by hand, stays.
//   - An Out left by an action that ends the spot goes when the action changes, unless the new one ends at
//     Out too (Fade In Place…) or is Up & Out, which keeps it.

const INTENSITIES = ['Full', '90%', '80%', '75%', '70%', '60%', '50%', '40%', '30%', '25%', '20%', '10%', 'Glow', 'Out'];
const TIMES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Custom'];
// Actions that leave the spot off at the end of the cue
const ENDS_OFF = ['Off', 'Fade Out', 'Bump Out', 'Fade In Place', 'Up & Out', 'Iris/Fade Out'];

function cueDefaults(json) {
  let saved = {};
  try { saved = (typeof json === 'string' ? JSON.parse(json) : json) || {}; } catch (e) { saved = {}; }
  return {
    intensity: saved.intensity || '',
    fade_time: saved.fade_time === null || saved.fade_time === undefined ? '' : String(saved.fade_time),
    frame_size: saved.frame_size || '',
    active_frames: saved.active_frames || '',
    no_color: saved.no_color ? 1 : 0,
  };
}

// The fields to set when action `a` ({ name, intensityDefault?, timeDefault? }) is picked for spot cue `sc`.
// fromOff: the spot is coming out of Off. frames: the frames this spot has, e.g. ['F1', 'F2', ...].
// prev: the action it had before, like `a`.
const CLEARED = { character_id: null, custom_character: null, extra_characters: null, frame_size: '', intensity: '', fade_time: '',
  active_frames: '', no_color: 0, description: '', with_lq: 0, when_highlight: null };
const CLEARED_BY_OFF = { ...CLEARED, notes: '', notes_highlight: null, highlight: null };
const blank = (v) => v === null || v === undefined || v === '' || v === 0;
const changes = (sc, values) => Object.fromEntries(Object.entries(values).filter(([f, v]) => blank(v) && !blank(sc[f])));

function fieldsForPick(a, sc, { defaults, fromOff, frames = [], prev = null }) {
  const out = {};
  let keepOut = false;
  if (!a || a.name === 'Tracked') return out;
  if (a.name === 'Off') return sc.action === 'Off' ? out : changes(sc, CLEARED_BY_OFF);
  if (sc.action === 'Off') {
    Object.assign(out, changes(sc, CLEARED));
    sc = { ...sc, ...CLEARED };
  } else if (prev && prev.name !== a.name) {
    if (!blank(prev.timeDefault) && String(sc.fade_time) === String(prev.timeDefault)) {
      out.fade_time = '';
      sc = { ...sc, fade_time: '' };
    }
    if (ENDS_OFF.includes(prev.name) && sc.intensity === 'Out') {
      if (a.name === 'Up & Out') keepOut = true;
      else {
        out.intensity = '';
        sc = { ...sc, intensity: '' };
      }
    }
  }
  const d = defaults || cueDefaults(null);
  if (a.timeDefault !== null && a.timeDefault !== undefined) out.fade_time = a.timeDefault;
  else if (!sc.fade_time && d.fade_time) out.fade_time = d.fade_time;
  if (keepOut) { /* stays Out */ }
  else if (a.intensityDefault === 'Full') out.intensity = d.intensity || 'Full';
  else if (a.intensityDefault) out.intensity = a.intensityDefault;
  else if (fromOff && !sc.intensity && d.intensity) out.intensity = d.intensity;
  if (fromOff && !sc.frame_size && d.frame_size) out.frame_size = d.frame_size;
  if (fromOff && !sc.active_frames && !sc.no_color) {
    if (d.no_color) out.no_color = 1;
    else {
      const have = new Set(frames);
      const pick = d.active_frames.split(',').filter(f => f && have.has(f)).join(',');
      if (pick) out.active_frames = pick;
    }
  }
  return out;
}

module.exports = { INTENSITIES, TIMES, ENDS_OFF, cueDefaults, fieldsForPick };
