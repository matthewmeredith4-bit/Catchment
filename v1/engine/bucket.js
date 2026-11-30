// A ward is a bucket: beds, of which some are staffed, patients in them, and a length of stay.
// Each day a patient has a 1-in-(length of stay) chance of going home, which gives the right average stay.
(function (C) {
'use strict';
C.makeBucket = function (beds, los) { return { beds, staffed: beds, occ: 0, los }; };
C.bucketFree = b => Math.max(0, Math.floor(b.staffed) - b.occ);
C.bucketAdmit = (b, n) => { const take = Math.min(n, C.bucketFree(b)); b.occ += take; return take; };
C.bucketDischarge = (b, rng) => { const out = rng.binomial(b.occ, 1 / b.los); b.occ -= out; return out; };
C.bucketFill = b => b.staffed > 0 ? b.occ / b.staffed : (b.occ > 0 ? 1 : 0);
})(typeof module !== 'undefined' ? require('./ns') : window.CatchmentV1);
