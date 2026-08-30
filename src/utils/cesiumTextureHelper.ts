import * as THREE from 'three';
import { CURRENT_SURVEY_LOCATION, getCesiumTokenInfo } from '../config/cesium';

/**
 * Creates high-fidelity geospatial textures representing Cesium Ion World Imagery,
 * Bhu-Naksha Cadastral survey overlays, and LiDAR elevation relief.
 */
export function createCesiumBasemapTexture(
  mode: 'cesium-satellite' | 'cesium-dark' | 'bhu-naksha' | 'lidar-elevation',
  opacity: number = 1.0
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = 64;
    fallbackCanvas.height = 64;
    return new THREE.CanvasTexture(fallbackCanvas);
  }

  const w = canvas.width;
  const h = canvas.height;

  if (mode === 'cesium-satellite') {
    // 1. High-Resolution Photogrammetry & Satellite Earth Base
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w * 0.7);
    bgGrad.addColorStop(0, '#132029');
    bgGrad.addColorStop(0.4, '#0e1a22');
    bgGrad.addColorStop(0.8, '#091217');
    bgGrad.addColorStop(1, '#050a0d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle Satellite Terrain Land Parcels & Road Networks
    ctx.strokeStyle = 'rgba(40, 60, 75, 0.45)';
    ctx.lineWidth = 14;
    // Primary Arterial Roads (Mindspace IT Corridor Highway)
    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    ctx.lineTo(w, h * 0.32);
    ctx.moveTo(w * 0.72, 0);
    ctx.lineTo(w * 0.68, h);
    ctx.stroke();

    // Secondary Access Roads & Driveways
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.2, h * 0.29);
    ctx.lineTo(w * 0.2, h * 0.85);
    ctx.lineTo(w * 0.69, h * 0.85);
    ctx.moveTo(w * 0.35, h * 0.29);
    ctx.lineTo(w * 0.35, h * 0.75);
    ctx.lineTo(w * 0.69, h * 0.75);
    ctx.stroke();

    // Satellite Agricultural / Urban Parcel Quads (Realistic Cesium World Imagery look)
    const parcelColors = [
      'rgba(24, 38, 48, 0.6)',
      'rgba(18, 30, 38, 0.7)',
      'rgba(28, 44, 56, 0.55)',
      'rgba(15, 26, 33, 0.8)',
      'rgba(20, 35, 45, 0.65)',
    ];

    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const px = i * (w / 8);
        const py = j * (h / 8);
        const pw = w / 8 - 8;
        const ph = h / 8 - 8;
        ctx.fillStyle = parcelColors[(i * 3 + j * 7) % parcelColors.length];
        ctx.fillRect(px + 4, py + 4, pw, ph);

        // Micro-textures / Roof outlines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 12, py + 12, pw - 24, ph - 24);
      }
    }

    // Georeferenced Survey Boundary (Plot 42/B - Mindspace)
    const centerBoxX = w * 0.32;
    const centerBoxY = h * 0.36;
    const centerBoxW = w * 0.36;
    const centerBoxH = h * 0.32;

    // Highlighted Project Cadastral Parcel
    ctx.fillStyle = 'rgba(0, 240, 255, 0.06)';
    ctx.fillRect(centerBoxX, centerBoxY, centerBoxW, centerBoxH);

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.8)';
    ctx.lineWidth = 6;
    ctx.setLineDash([16, 8]);
    ctx.strokeRect(centerBoxX, centerBoxY, centerBoxW, centerBoxH);
    ctx.setLineDash([]);

    // Survey Corner Coordinates & Labels
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 22px "Space Grotesk", monospace';
    ctx.fillText('CESIUM ION WORLD IMAGERY (ASSET 2) • EPSG:32643', centerBoxX + 16, centerBoxY + 36);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = '18px monospace';
    ctx.fillText(`LAT: ${CURRENT_SURVEY_LOCATION.latitude}° N | LON: ${CURRENT_SURVEY_LOCATION.longitude}° E`, centerBoxX + 16, centerBoxY + 64);
    ctx.fillText(`CADASTRE: CSN-88219 (PLOT 42/B)`, centerBoxX + 16, centerBoxY + 90);

    // Water feature (Durgam Cheruvu Lake boundary nearby)
    const lakeGrad = ctx.createLinearGradient(w * 0.75, 0, w, h * 0.4);
    lakeGrad.addColorStop(0, 'rgba(8, 51, 68, 0.85)');
    lakeGrad.addColorStop(1, 'rgba(12, 74, 96, 0.7)');
    ctx.fillStyle = lakeGrad;
    ctx.beginPath();
    ctx.ellipse(w * 0.88, h * 0.22, w * 0.16, h * 0.14, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('DURGAM CHERUVU WATER BODY', w * 0.76, h * 0.22);

  } else if (mode === 'bhu-naksha') {
    // 2. Bhu-Naksha Official Cadastral Survey Scheme
    ctx.fillStyle = '#06131a';
    ctx.fillRect(0, 0, w, h);

    // Cadastral Survey Grid
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
    ctx.lineWidth = 2;
    const step = w / 16;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Survey Parcels (Khasra / Survey Number polygons)
    const plots = [
      { name: 'Plot 41/A (Commercial)', x: 0.15 * w, y: 0.15 * h, w: 0.25 * w, h: 0.25 * h, csn: 'CSN-88218' },
      { name: 'Plot 42/B (Subject High-Rise)', x: 0.35 * w, y: 0.35 * h, w: 0.32 * w, h: 0.32 * h, csn: 'CSN-88219', active: true },
      { name: 'Plot 43/C (Residential)', x: 0.68 * w, y: 0.2 * h, w: 0.24 * w, h: 0.3 * h, csn: 'CSN-88220' },
      { name: 'Plot 44/D (Civic Amenity)', x: 0.2 * w, y: 0.65 * h, w: 0.4 * w, h: 0.25 * h, csn: 'CSN-88221' },
      { name: 'Plot 45/E (Buffer Zone)', x: 0.65 * w, y: 0.6 * h, w: 0.28 * w, h: 0.3 * h, csn: 'CSN-88222' },
    ];

    plots.forEach((p) => {
      if (p.active) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 6;
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
        ctx.lineWidth = 3;
      }
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      ctx.fillStyle = p.active ? '#34d399' : '#94a3b8';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(p.name, p.x + 16, p.y + 36);
      ctx.font = '18px monospace';
      ctx.fillText(p.csn, p.x + 16, p.y + 64);
    });

  } else if (mode === 'lidar-elevation') {
    // 3. LiDAR Elevation DEM Heatmap
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.3, '#312e81');
    grad.addColorStop(0.6, '#047857');
    grad.addColorStop(0.85, '#d97706');
    grad.addColorStop(1, '#dc2626');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Contour Elevation Rings
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    for (let r = 80; r < w * 0.8; r += 70) {
      ctx.beginPath();
      ctx.ellipse(w * 0.48, h * 0.52, r, r * 0.75, Math.PI / 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('CESIUM WORLD TERRAIN (ASSET 1) • LiDAR CONTOUR ELEVATION', 40, 50);
    ctx.font = '18px monospace';
    ctx.fillText('MSL DATUM: +520m to +565m • CONTOUR INTERVAL: 2.5m', 40, 80);

  } else {
    // 4. Cesium Cyber Dark PostGIS Vector Grid
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.12)';
    ctx.lineWidth = 2;
    const gridStep = w / 32;
    for (let x = 0; x <= w; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Coordinates Marks
    ctx.fillStyle = 'rgba(0, 240, 255, 0.4)';
    ctx.font = '16px monospace';
    ctx.fillText('CESIUM ION POSTGIS GRID [EPSG:32643]', 30, 40);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Creates 3D Cesium OSM Surrounding Buildings (Asset 96188)
 */
export function createSurroundingBuildingsGroup(): THREE.Group {
  const group = new THREE.Group();

  const surroundingConfigs = [
    // North-West Office Park (Cyber Towers)
    { x: -32, z: -26, w: 16, d: 14, h: 28, label: 'Cyber Tower Annex', color: 0x0284c7 },
    // North-East Tech Park (Raheja Mindspace)
    { x: 30, z: -28, w: 18, d: 16, h: 36, label: 'Mindspace Building 12', color: 0x0369a1 },
    // South-West Commercial Hub
    { x: -30, z: 24, w: 14, d: 18, h: 22, label: 'Inorbit Galleria', color: 0x0891b2 },
    // South-East Residential Tower
    { x: 32, z: 26, w: 16, d: 16, h: 42, label: 'My Home Bhooja Tower', color: 0x0e7490 },
    // West Hotel
    { x: -42, z: -4, w: 12, d: 14, h: 20, label: 'The Westin Mindspace', color: 0x075985 },
    // East Data Center
    { x: 42, z: 2, w: 14, d: 12, h: 16, label: 'CtrlS Tier-4 DC', color: 0x0c4a6e },
  ];

  surroundingConfigs.forEach((b) => {
    const bGroup = new THREE.Group();
    const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
    
    // Photogrammetry Ghost Material
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0f1d2e,
      roughness: 0.5,
      metalness: 0.6,
      transparent: true,
      opacity: 0.45,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(b.x, b.h / 2, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bGroup.add(mesh);

    // Cyan wireframe edge outlines for Cesium 3D Tiles look
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
    });
    const wireframe = new THREE.LineSegments(edgeGeo, edgeMat);
    wireframe.position.set(b.x, b.h / 2, b.z);
    bGroup.add(wireframe);

    group.add(bGroup);
  });

  return group;
}
