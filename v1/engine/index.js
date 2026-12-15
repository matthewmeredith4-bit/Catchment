// Loads the engine files in order (Node). The browser page loads the same list as script tags.
const C = require('./ns');
C.FILES = ['ns.js', 'rng.js', 'figmap.js', 'bank.js', 'streams.js', 'bucket.js', 'era.js', 'core.js', 'costs.js', 'score.js', 'staff.js', 'change.js', 'nodes/population.js', 'nodes/bucket.js', 'nodes/hospital.js', 'nodes/ambulance.js', 'nodes/gp.js', 'nodes/social_care.js', 'nodes/waiting_list.js', 'nodes/mental_health.js', 'nodes/events.js', 'nodes/outbreak.js', 'covid_measures.js', 'plague1348.js', 'daily.js', 'crisis.js', 'nimode.js'];
C.FILES.slice(1).forEach(f => require('./' + f));
module.exports = C;
