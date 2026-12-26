# DJI Mini 4 Pro showcase

A static product showcase with a draggable 3D model, feature callouts, and LightCut videos. Open `index.html` directly or use the local preview server.

## Build and preview

Node.js is only needed for rebuilding and previewing. No package installation is required for normal site changes.

```powershell
node tools/site.cjs
node tools/site.cjs --check
node tools/serve-site.cjs
```

Open `http://127.0.0.1:4173`. The build updates CSS and JavaScript version queries in `index.html` and creates `dist/`. Publish the contents of `dist/` to a static host. The included `_headers` file provides revalidation rules for compatible hosts. Configure equivalent rules on other hosts.

## Project structure

- `index.html` contains the page content and feature dialog.
- `styles/` contains the page, diagram and LightCut styles.
- `scripts/` contains navigation, playback, scroll animations and the compiled 3D viewer.
- `assets/images/` contains the displayed images.
- `assets/video/` contains the landing and LightCut videos and posters.
- `assets/models/` contains the source drone model.
- `tools/visualization/` contains the editable viewer and its build script.
- `tools/video/prepare-dark-landing.js` can recreate the landing video from `dji-studio-source.webm` using FFmpeg.

## Rebuild the 3D viewer

The checked-in bundle includes the model and Draco decoder. To change the viewer source or model, install the optional build tools and rebuild.

```powershell
npm install --no-save --no-package-lock --prefix tools/visualization three@0.170.0 esbuild@0.24.2
node tools/site.cjs --viewer
node tools/site.cjs --check
```

Three.js is MIT licensed and Draco is Apache 2.0 licensed. License texts are in `tools/visualization/licenses/`.

## Media and references

The model and feature images originate from the [DJI Mini 4 Pro product page](https://www.dji.com/mini-4-pro). The supplied landing and LightCut clips are included in browser-compatible formats. Confirm permission to publish the imagery and model before deploying publicly.

Design references include [Aerium](https://dribbble.com/shots/27020703-Aerium-Futuristic-Smart-Home-Technology-Product-Website-Design) and [Drone Technology Website Design](https://dribbble.com/shots/27577205-Drone-Technology-Website-Design).