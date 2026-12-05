# Libraries kept in the repo

Nothing is loaded from another site at run time.

| File | What | Version | Licence |
| --- | --- | --- | --- |
| `three.min.js` | Three.js, the 3D library behind the low-poly board. The classic (non-module) build, because a module cannot be loaded by a page opened straight from disk (`file://`). | r160.1 (npm `three@0.160.1`, `build/three.min.js`) | MIT (see `THREE-LICENSE`) |

To update: `npm pack three@<version>`, copy `build/three.min.js` here, run the full check suite and `node v1/checks/perf.js`. Releases after r160 no longer ship the classic build.
