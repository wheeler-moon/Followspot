const StripNotes = require('./webpack.stripNotes');

module.exports = {
  plugins: [new StripNotes()],
  entry: './src/main.js',
  module: {
    rules: require('./webpack.rules'),
  },
  output: {
    charset: true,
  },
};