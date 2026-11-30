// Loads the engine files in order (Node). The browser page loads the same list as script tags.
const C = require('./ns');
C.FILES = ['ns.js', 'rng.js', 'figmap.js', 'bank.js', 'streams.js', 'bucket.js', 'core.js', 'nodes/population.js', 'nodes/bucket.js'];
C.FILES.slice(1).forEach(f => require('./' + f));
module.exports = C;
