// Release builds: take out notes left inside strings (CSS in the PDF templates, the Colors window script).
// Minifying already removes ordinary code comments; these live inside text, so it can't.
const { Compilation, sources } = require('webpack');

module.exports = class StripNotes {
  apply(compiler) {
    if (compiler.options.mode !== 'production') return;
    compiler.hooks.thisCompilation.tap('StripNotes', (compilation) => {
      compilation.hooks.processAssets.tap(
        { name: 'StripNotes', stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_TRANSFER },
        (assets) => {
          for (const name of Object.keys(assets)) {
            if (!name.endsWith('.js')) continue;
            const text = assets[name].source().toString();
            const out = text
              .replace(/\/\* [^*]*?\*\//g, '')
              .replace(/\\n[ \t]*\/\/ [^\\\n`]*/g, '');
            if (out !== text) compilation.updateAsset(name, new sources.RawSource(out));
          }
        }
      );
    });
  }
};
