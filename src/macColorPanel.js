// The Mac's own Colors window (wheel, sliders, crayons, eyedropper), for Electron, which has no way to
// open it. macOS's script runner shows it and reports each color picked; it stays open until it's closed
// here or by the person. One at a time.
const { spawn } = require('child_process');
const { isHex } = require('./printColors');

const SCRIPT = `
ObjC.import('AppKit');
function run(argv) {
  const hex = argv[0], parent = argv[2];
  const part = i => parseInt(hex.substr(i, 2), 16) / 255;
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);
  app.finishLaunching;
  const panel = $.NSColorPanel.sharedColorPanel;
  panel.setTitle($(argv[1])); panel.setShowsAlpha(false); panel.setHidesOnDeactivate(false); panel.setLevel(3);
  panel.setColor($.NSColor.colorWithSRGBRedGreenBlueAlpha(part(1), part(3), part(5), 1));
  panel.center; panel.makeKeyAndOrderFront(null); app.activateIgnoringOtherApps(true);
  const out = $.NSFileHandle.fileHandleWithStandardOutput;
  let last = hex, ticks = 0;
  while (panel.isVisible) {
    const ev = app.nextEventMatchingMaskUntilDateInModeDequeue(4294967295, $.NSDate.dateWithTimeIntervalSinceNow(0.1), $.NSDefaultRunLoopMode, true);
    if (!ev.isNil()) app.sendEvent(ev);
    // SpotPlot quit or crashed: don't stay behind
    if (++ticks % 10 === 0 && $.NSRunningApplication.runningApplicationWithProcessIdentifier(Number(parent)).isNil()) break;
    const c = panel.color.colorUsingColorSpace($.NSColorSpace.sRGBColorSpace);
    if (c.isNil()) continue;
    const h = '#' + [c.redComponent, c.greenComponent, c.blueComponent].map(v => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('');
    if (h !== last) { last = h; out.writeData($(h + '\\n').dataUsingEncoding($.NSUTF8StringEncoding)); }
  }
}`;

let child = null;

function closeColorPanel() {
  if (child) { const c = child; child = null; c.kill(); }
}

function openColorPanel({ color, title, onColor, onClose }) {
  closeColorPanel();
  const c = spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-e', SCRIPT, isHex(color) ? color.toLowerCase() : '#000000', String(title || 'Colors'), String(process.pid)], { stdio: ['ignore', 'pipe', 'ignore'] });
  child = c;
  let text = '';
  c.stdout.on('data', d => {
    text += d;
    const lines = text.split('\n');
    text = lines.pop();
    const picked = lines.filter(isHex).pop();
    if (picked && child === c) onColor(picked);
  });
  const done = () => { if (child === c) { child = null; onClose(); } };
  c.on('error', done);
  c.on('exit', done);
}

module.exports = { openColorPanel, closeColorPanel };
