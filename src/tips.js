// Text for the first-run tips (src/components/Tips.jsx), per screen, in the order they show.
// `target` matches a data-tour="…" attribute on that screen. Edit wording freely; changing an `id`
// makes that tip show again for everyone.

export const TIPS = {
  home: [
    { id: 'home-import', target: 'import-show', title: 'Open a shared show',
      body: 'Open a .spotplot file from your team, or bring in a FileMaker show.' },
  ],
  newShow: [
    { id: 'new-spot', target: 'spot-setup', title: 'Load each spot\'s colors',
      body: 'Type a gel number or name in each frame. × removes a frame the spot doesn\'t have.' },
  ],
  dashboard: [
    { id: 'dash-nav', target: 'show-nav', title: 'Everything for this show',
      body: 'The cue list, scenes, characters and spot notes. Print makes the paperwork.' },
    { id: 'dash-settings', target: 'show-settings', title: 'Show Settings',
      body: 'Spots, colors, iris sizes, custom actions, and what shows on the cue list and prints.' },
    { id: 'dash-export', target: 'export-show', title: 'Back up and share',
      body: 'Save the whole show as one .spotplot file to back up or share, or as a spreadsheet.' },
  ],
  cueList: [
    { id: 'cue-first', target: 'first-cue', title: 'Add your first cue',
      body: 'Each row is one spot cue, with a column for each spot.' },
    { id: 'cue-lq', target: 'cue-lq', title: 'One row per spot cue',
      body: 'Click to type the LQ, and pg for the script page. ⌘N adds a cue.' },
    { id: 'cue-action', target: 'cue-action', title: 'What the spot does',
      body: 'Pick an action, then the character. + adds another character.' },
    { id: 'cue-look', target: 'cue-look', title: 'Iris and color',
      body: 'Pick the iris, then click the color frames. NC means no color.' },
    { id: 'cue-wlq', target: 'cue-wlq', title: 'w/LQ',
      body: 'Makes When read "w/ LQ" and this cue\'s number.' },
    { id: 'cue-cell', target: 'cue-cell', title: 'Do more with a cue',
      body: 'Right-click a cue to copy, paste, highlight or insert. Drag one cue onto another to copy it. Double-click for spot notes.' },
    { id: 'cue-select', target: 'cue-lq', title: 'Select a whole cue',
      body: 'Click empty space in a cue. Then ⌘C / ⌘V, ⌘D to duplicate, ↑ ↓, or Tab through it.' },
    { id: 'cue-add', target: 'add-cue-end', title: 'Adding cues',
      body: 'Add a cue at the end, or hover between cues to insert one.' },
    { id: 'cue-notes', target: 'notes-toggle', title: 'Notes during a run',
      body: 'Jot notes during a run: type the LQ, pick the spot, press Return.' },
    { id: 'cue-scene', target: 'add-scene', title: 'Scenes and characters',
      body: 'Add a scene or character without leaving the cue list.' },
  ],
  print: [
    { id: 'print-options', target: 'print-label', title: 'Label and options',
      body: 'Add a label like "2-24 Dress Run" for the page header.' },
    { id: 'print-preview', target: 'print-preview', title: 'What you see is what prints',
      body: 'This is the real PDF, page breaks and all.' },
  ],
  // Show Settings: the sidebar tip first, then each section's tips the first time that section opens
  showSettings: [
    { id: 'settings-sections', target: 'settings-sections', title: 'Every setting for this show',
      body: 'Pick a section. Show Info has a Save button; the rest save as you go.' },
    { id: 'settings-frames', target: 'spot-frames', title: 'Color frames',
      body: 'Type a gel number or name. Hover a frame and click + for two gels in one frame.' },
    { id: 'settings-perm', target: 'spot-permanent', title: 'Permanent color',
      body: 'A gel that never leaves the fixture. Leave it empty for none. It prints as PERM.' },
    { id: 'settings-swap', target: 'swap-spots', title: 'Swap spots',
      body: 'Trades everything two spots do, in every cue.' },
    { id: 'settings-iris', target: 'iris-list', title: 'Your iris buttons',
      body: 'Your cue list\'s iris buttons. Drag ⠿ to reorder.' },
    { id: 'settings-iris-pic', target: 'iris-picture', title: 'Show the size',
      body: 'Click a figure, then drag the circle to show how much each size lights.' },
    { id: 'settings-iris-add', target: 'iris-add', title: 'Add your own sizes',
      body: 'A short label and a full name, like Ks for Knees.' },
    { id: 'settings-cue-fields', target: 'cue-fields', title: 'What shows where',
      body: 'Choose what shows on the cue list and on prints. Hiding deletes nothing.' },
    { id: 'settings-cue-defaults', target: 'cue-defaults', title: 'Starting values for new cues',
      body: 'A starting time, intensity, iris and color, filled in when you pick an action.' },
  ],
  characters: [
    { id: 'chars-add', target: 'add-character', title: 'Add the cast',
      body: 'Add the cast, with photos and costume notes so operators know who to pick up.' },
  ],
  scenes: [
    { id: 'scenes-add', target: 'add-scene-form', title: 'Scenes in show order',
      body: 'Add scenes in show order. They become headers in the cue list and on prints.' },
  ],
  spotNotes: [
    { id: 'notes-about', target: 'spot-notes', title: 'Notes for operators',
      body: 'Notes for each operator. The green ✓ moves a note to Given at the bottom.' },
  ],
};
