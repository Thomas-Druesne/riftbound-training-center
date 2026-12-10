// Loads rules.js with its internal tables exposed (TRIG_FX, LEGEND_AB, AB_FLAGS, TRIGGER...), without editing it.
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '..', '..');
module.exports = function loadRules() {
  const file = path.join(ROOT, 'rules.js');
  const src = fs.readFileSync(file, 'utf8') + '\nObject.assign(module.exports, { TRIG_FX, LEGEND_AB, AB_FLAGS, TRIGGER, DATA_FIX });\n';
  const m = new Module(file, module);
  m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(src, file);
  return m.exports;
};
module.exports.ROOT = ROOT;
