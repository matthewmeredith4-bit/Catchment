# Libraries kept in the repo

Nothing is loaded from another site at run time.

| File | What | Version | Licence |
| --- | --- | --- | --- |
| `three.min.js` | Three.js, the 3D library behind the low-poly board. The classic (non-module) build, because a module cannot be loaded by a page opened straight from disk (`file://`). | r160.1 (npm `three@0.160.1`, `build/three.min.js`) | MIT (see `THREE-LICENSE`) |

To update: `npm pack three@<version>`, copy `build/three.min.js` here, run the full check suite and `node v1/checks/perf.js`. Releases after r160 no longer ship the classic build.

## Data used to build the model (not shipped as a library)

`v1/terrain.json` (the height of the land on a 1 km grid, 48 KB) is made by `node v1/tools/make_terrain.js` from the open **Terrain Tiles** set on the AWS Open Data registry (Mapzen's terrarium tiles, zoom 8). For this area the tiles are built from SRTM (NASA / USGS, public domain) and EU-DEM (produced using Copernicus data and information funded by the European Union). The tiles themselves are not kept in the repo. It is scenery only: no game figure comes from it.
