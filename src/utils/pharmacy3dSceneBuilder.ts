import * as THREE from 'three';
import {
  FLOOR_MARKERS,
  GRID_9X4_COLUMNS,
  getShelfSectionOffsetRatio,
  getUnitZoneColor,
  isGlassDisplayUnit,
  isGridCabinetUnit,
  type AisleId,
  type CompartmentType,
  type FloorMarkerConfig,
  type Furniture3DType,
  type Furniture3DUnit,
  type Pharmacy3DLayoutConfig,
  type Vector3Tuple,
} from '../data/pharmacy3dLayout';
import type { Zone } from '../data/pharmacyData';

export interface CompartmentMedDensity {
  total: number;
  gauche: number;
  milieu: number;
  droite: number;
}

export interface BuiltCompartment {
  key: string;
  unitId: string;
  unitType: Furniture3DType;
  compartmentType: CompartmentType;
  compartmentIndex: number;
  /** 1-based column (1..4 left-to-right when facing cabinet) for 9×4 grid cabinets */
  colonne?: number;
  hitMesh: THREE.Mesh;
  visualMaterial: THREE.MeshStandardMaterial;
  highlightFrame: THREE.LineSegments;
  highlightFrameMat: THREE.LineBasicMaterial;
  highlightGlowMesh: THREE.Mesh;
  highlightGlowMat: THREE.MeshBasicMaterial;
  localCenter: THREE.Vector3;
  slotWidth: number;
  slotHeight: number;
  slotDepth: number;
  supportTopY: number;
  frontZ: number;
  zoneColorHex: string;
  focusDistance: number;
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  baseOpacity: number;
  baseTransparent: boolean;
  baseDepthWrite: boolean;
  hasMeds: boolean;
}

export interface SmartWallSegment {
  id: string;
  isLeftBackroom: boolean;
  isPartition: boolean;
  planePoint: THREE.Vector3;
  inwardNormal: THREE.Vector3;
  worldBox: THREE.Box3;
  materials: THREE.MeshStandardMaterial[];
  edgeMaterials: THREE.LineBasicMaterial[];
  meshes: THREE.Mesh[];
  currentOpacity: number;
  targetOpacity: number;
}

export interface BuiltFurnitureUnit {
  unitId: string;
  aisle: AisleId;
  group: THREE.Group;
  worldCenter: THREE.Vector3;
  worldBox: THREE.Box3;
  rotationY: number;
  structuralMaterials: THREE.Material[];
  edgeMaterials: THREE.LineBasicMaterial[];
  contactShadowMaterial: THREE.MeshBasicMaterial | null;
  levelBadgeMaterials: THREE.MeshBasicMaterial[];
  levelBadgeGroup: THREE.Group | null;
  compartments: BuiltCompartment[];
  currentOpacity: number;
  targetOpacity: number;
  isCameraOccluded: boolean;
}

export interface BuiltPharmacyScene {
  root: THREE.Group;
  unitsById: Map<string, BuiltFurnitureUnit>;
  compartmentsByKey: Map<string, BuiltCompartment>;
  interactables: THREE.Mesh[];
  smartWalls: SmartWallSegment[];
  medBoxesMesh: THREE.InstancedMesh;
  updateMedicationBoxes: (
    densityByCompartment: Record<string, CompartmentMedDensity>
  ) => void;
  syncInstancedBoxVisibility: (hiddenUnitIds: Set<string> | null) => void;
  dispose: () => void;
}

export function makeCompartmentKey(
  unitId: string,
  compartmentType: CompartmentType,
  compartmentIndex: number,
  colonne?: number
): string {
  if (colonne !== undefined) {
    return `${unitId}:${compartmentType}:${compartmentIndex}:col:${colonne}`;
  }
  return `${unitId}:${compartmentType}:${compartmentIndex}`;
}

function configureCrispCanvasTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyGradientTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isDark) {
    // Deep crisp obsidian-navy (#0B111A) without dull gray wash
    grad.addColorStop(0.0, '#070C14');
    grad.addColorStop(0.45, '#0B111A');
    grad.addColorStop(0.85, '#0E1624');
    grad.addColorStop(1.0, '#0B111A');
  } else {
    // Clean architectural light studio (#F6F7F9)
    grad.addColorStop(0.0, '#E9EEF4');
    grad.addColorStop(0.42, '#F2F4F7');
    grad.addColorStop(0.78, '#F6F7F9');
    grad.addColorStop(1.0, '#F6F7F9');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Layered soft rounded-rect ambient occlusion shadow so rectangular furniture
  // bases are grounded evenly along corners and edges
  const layers: Array<{ inset: number; radius: number; alpha: number }> = [
    { inset: 10, radius: 34, alpha: 0.05 },
    { inset: 18, radius: 28, alpha: 0.09 },
    { inset: 26, radius: 22, alpha: 0.14 },
    { inset: 34, radius: 16, alpha: 0.2 },
    { inset: 42, radius: 12, alpha: 0.28 },
    { inset: 48, radius: 8, alpha: 0.36 },
  ];

  for (const layer of layers) {
    const s = 256 - layer.inset * 2;
    ctx.beginPath();
    ctx.roundRect(layer.inset, layer.inset, s, s, layer.radius);
    ctx.fillStyle = `rgba(2, 6, 23, ${layer.alpha})`;
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createArchitecturalFloorTexture(
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Architectural matte terrazzo-slate floor tuned for high contrast in Light (#F6F7F9) & Dark (#0B111A)
  ctx.fillStyle = isDark ? '#111A28' : '#D5DDE7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural tile checkerboard tonal variation
  const tileSize = 128;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.028)' : 'rgba(15,23,42,0.036)';
        ctx.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
      }
    }
  }

  // Deterministic subtle stone micro-grain for tactile realism
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.022)' : 'rgba(30,41,59,0.04)';
  for (let i = 0; i < 420; i++) {
    const x = (i * 197 + 31) % 512;
    const y = (i * 353 + 73) % 512;
    const sz = (i % 3) + 1;
    ctx.fillRect(x, y, sz, sz);
  }

  // Crisp architectural tile grout lines
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.18)' : 'rgba(51,65,85,0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += tileSize) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Faint secondary sub-grid lines for architectural scale precision
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.07)' : 'rgba(51,65,85,0.10)';
  ctx.lineWidth = 1;
  for (let i = tileSize / 2; i < 512; i += tileSize) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = configureCrispCanvasTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 8.5);
  return tex;
}

function createFloorPlaqueTexture(
  marker: FloorMarkerConfig,
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.clearRect(0, 0, 512, 160);

  // Rounded architectural floor badge
  const pad = 8;
  const r = 24;
  const w = 512 - pad * 2;
  const h = 160 - pad * 2;

  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, r);
  ctx.fillStyle = isDark ? 'rgba(13, 21, 34, 0.94)' : 'rgba(255, 255, 255, 0.96)';
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = marker.accentColor;
  ctx.stroke();

  // Left accent bar
  ctx.beginPath();
  ctx.roundRect(pad + 14, pad + 18, 12, h - 36, 6);
  ctx.fillStyle = marker.accentColor;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const mainText = marker.arrowDirection === 'back' ? `▲  ${marker.text}  ▲` : marker.text;

  ctx.font = '800 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
  ctx.fillText(mainText, 256 + 6, marker.subtext ? 62 : 82);

  if (marker.subtext) {
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
    ctx.fillText(marker.subtext, 256 + 6, 114);
  }

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function createUnitHeaderTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 768, 128);

  // Subtle top highlight & crisp bottom divider
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 0, 768, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 122, 768, 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, 384, subtitle ? 47 : 65, 720);

  if (subtitle) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(subtitle, 384, 95, 720);
  }

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function createNumberBadgeTexture(
  label: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 84, 16);
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 38px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 50, 224);

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function createLevelIndexBadgeTexture(
  levelNum: number,
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 128, 128);

  // Discreet rounded square level marker for cabinet vertical stiles
  ctx.beginPath();
  ctx.roundRect(12, 12, 104, 104, 24);
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.68)' : 'rgba(51, 65, 85, 0.42)';
  ctx.stroke();

  ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
  ctx.font = '800 62px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(levelNum), 64, 67);

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function createPharmacyCrossTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.clearRect(0, 0, 256, 256);

  // Soft white circular emblem
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#047857';
  ctx.stroke();

  // Classic pharmacy green cross
  ctx.fillStyle = '#047857';
  ctx.beginPath();
  ctx.roundRect(102, 54, 52, 148, 10);
  ctx.roundRect(54, 102, 148, 52, 10);
  ctx.fill();

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function createTableauxHeaderTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  const grad = ctx.createLinearGradient(0, 0, 768, 144);
  grad.addColorStop(0, '#DC2626');
  grad.addColorStop(1, '#991B1B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 144);

  // Subtle top highlight & bottom bordeaux trim
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 0, 768, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.fillRect(0, 136, 768, 8);

  // Left circular padlock badge
  const cx = 76;
  const cy = 72;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Padlock shackle
  ctx.beginPath();
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 7;
  ctx.arc(cx, cy - 8, 13, Math.PI, 0, false);
  ctx.stroke();

  // Padlock body
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.roundRect(cx - 20, cy - 6, 40, 30, 6);
  ctx.fill();

  // Keyhole
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy + 6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 2, cy + 8, 4, 9);

  // Title & subtitle
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, 384 + 28, 52, 598);

  ctx.fillStyle = 'rgba(254, 226, 226, 0.95)';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle || 'Zone réglementée · Registre', 384 + 28, 102, 598);

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function createPadlockBadgeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.clearRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.roundRect(14, 14, 228, 228, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#DC2626';
  ctx.stroke();

  // Padlock shackle
  ctx.beginPath();
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 16;
  ctx.arc(128, 92, 32, Math.PI, 0, false);
  ctx.stroke();

  // Padlock body
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.roundRect(74, 96, 108, 84, 16);
  ctx.fill();

  // Keyhole
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(128, 130, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(122, 134, 12, 24);

  // Label
  ctx.fillStyle = '#991B1B';
  ctx.font = '800 32px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TABLEAUX', 128, 212);

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function createFridgeHeaderTexture(
  title: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  const grad = ctx.createLinearGradient(0, 0, 768, 0);
  grad.addColorStop(0, '#0284C7');
  grad.addColorStop(0.65, '#0EA5E9');
  grad.addColorStop(1, '#0369A1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 144);

  // Top ice-blue sheen
  ctx.fillStyle = 'rgba(224, 242, 254, 0.34)';
  ctx.fillRect(0, 0, 768, 8);

  // Snowflake emblem on left
  const sx = 72;
  const sy = 72;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.moveTo(0, -20);
    ctx.lineTo(-9, -28);
    ctx.moveTo(0, -20);
    ctx.lineTo(9, -28);
    ctx.stroke();
  }
  ctx.restore();

  // Digital temperature display box on right (+4.2 °C)
  ctx.beginPath();
  ctx.roundRect(768 - 178, 30, 152, 84, 14);
  ctx.fillStyle = '#0B192C';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7DD3FC';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38BDF8';
  ctx.font = '800 36px "IBM Plex Mono", monospace';
  ctx.fillText('4.2°C', 768 - 102, 64);
  ctx.fillStyle = '#BAE6FD';
  ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('2 – 8 °C', 768 - 102, 98);

  // Center title & subtitle
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, 384 - 22, 54, 448);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Chaîne du froid · Médical', 384 - 22, 102, 448);

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

function addArchitecturalEdges(
  mesh: THREE.Mesh,
  color: number,
  opacity: number,
  edgeMaterials: THREE.LineBasicMaterial[],
  geometriesToDispose: THREE.BufferGeometry[]
): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 25);
  geometriesToDispose.push(edges);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  edgeMaterials.push(mat);
  const line = new THREE.LineSegments(edges, mat);
  mesh.add(line);
}

function createMedCartonTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // High-brightness neutral carton base so InstancedMesh per-instance color tints cleanly
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle top/bottom carton bevel shading
  const topGrad = ctx.createLinearGradient(0, 0, 0, 26);
  topGrad.addColorStop(0, 'rgba(255,255,255,0.45)');
  topGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 128, 26);

  const botGrad = ctx.createLinearGradient(0, 100, 0, 128);
  botGrad.addColorStop(0, 'rgba(15,23,42,0)');
  botGrad.addColorStop(1, 'rgba(15,23,42,0.16)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 100, 128, 28);

  // Crisp pharmaceutical white band across middle of carton
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 44, 128, 34);
  ctx.fillStyle = 'rgba(15,23,42,0.12)';
  ctx.fillRect(0, 43, 128, 2);
  ctx.fillRect(0, 78, 128, 2);

  // Minimal printed label bars inside the band for close-up legibility
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.fillRect(14, 53, 62, 6);
  ctx.fillStyle = 'rgba(15,23,42,0.18)';
  ctx.fillRect(14, 64, 42, 4);

  // Crisp outer carton fold border
  ctx.strokeStyle = 'rgba(15,23,42,0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

/**
 * Builds the entire architectural 3D pharmacy scene from data-driven configuration.
 */
export function buildPharmacy3DScene(params: {
  layout: Pharmacy3DLayoutConfig;
  zonesById: Record<string, Zone>;
  medsDensityByCompartment: Record<string, CompartmentMedDensity>;
  isDark: boolean;
  maxAnisotropy: number;
  enableShadows: boolean;
}): BuiltPharmacyScene {
  const {
    layout,
    zonesById,
    medsDensityByCompartment,
    isDark,
    maxAnisotropy,
    enableShadows,
  } = params;

  const root = new THREE.Group();
  const unitsById = new Map<string, BuiltFurnitureUnit>();
  const compartmentsByKey = new Map<string, BuiltCompartment>();
  const interactables: THREE.Mesh[] = [];

  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texturesToDispose.push(t);
    return t;
  };

  // ---------------------------------------------------------------------------
  // 1. Architectural Presentation Base, Floor & Low Perimeter Walls
  // ---------------------------------------------------------------------------
  const floorWidth = 14.4;
  const floorDepth = 12.6;
  const floorCenterX = -1.1;
  const floorCenterZ = -0.15;

  // Presentation plinth slab underneath floor (architectural diorama edge)
  const baseSlabGeo = trackGeo(new THREE.BoxGeometry(floorWidth + 0.55, 0.28, floorDepth + 0.55));
  const baseSlabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x0f172a : 0x94a3b8,
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const baseSlab = new THREE.Mesh(baseSlabGeo, baseSlabMat);
  baseSlab.position.set(floorCenterX, -0.15, floorCenterZ);
  baseSlab.receiveShadow = enableShadows;
  root.add(baseSlab);

  // Main concrete-gray architectural tiled floor
  const floorTex = trackTex(createArchitecturalFloorTexture(isDark, maxAnisotropy));
  const floorGeo = trackGeo(new THREE.PlaneGeometry(floorWidth, floorDepth));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.03,
    })
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(floorCenterX, 0, floorCenterZ);
  floorMesh.receiveShadow = enableShadows;
  root.add(floorMesh);

  // Tinted architectural floor zones (Comptoir, Parapharmacie, Entrée arrière, Allées 1-2, Tableaux & Frigo)
  const floorZones: Array<{ x: number; z: number; w: number; d: number; color: string }> = [
    { x: 0.0, z: 4.15, w: 5.55, d: 2.55, color: '#65A30D' }, // Comptoir
    { x: -4.75, z: 3.1, w: 2.15, d: 4.55, color: '#BE185D' }, // Parapharmacie
    { x: 0.0, z: 1.4, w: 1.65, d: 2.2, color: '#0F766E' }, // Entrée arrière
    { x: -3.0, z: -2.95, w: 2.15, d: 4.55, color: '#1D4ED8' }, // Allée 1
    { x: 0.0, z: -2.95, w: 2.15, d: 4.55, color: '#047857' }, // Allée 2
    { x: -5.45, z: -2.15, w: 1.9, d: 1.85, color: '#DC2626' }, // Armoire Tableaux
    { x: -5.45, z: -4.18, w: 1.9, d: 1.9, color: '#0284C7' }, // Frigo (2–8 °C)
  ];

  for (const zonePad of floorZones) {
    const sGeo = trackGeo(new THREE.PlaneGeometry(zonePad.w, zonePad.d));
    const zoneCol = new THREE.Color(zonePad.color);
    const sMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: zoneCol,
        transparent: true,
        opacity: isDark ? 0.2 : 0.13,
        roughness: 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const sMesh = new THREE.Mesh(sGeo, sMat);
    sMesh.rotation.x = -Math.PI / 2;
    sMesh.position.set(zonePad.x, 0.006, zonePad.z);
    sMesh.receiveShadow = enableShadows;
    root.add(sMesh);

    // Subtle colored hairline border around each floor zone
    const borderEdges = trackGeo(new THREE.EdgesGeometry(sGeo));
    const borderMat = trackMat(
      new THREE.LineBasicMaterial({
        color: zoneCol,
        transparent: true,
        opacity: isDark ? 0.42 : 0.34,
        depthWrite: false,
      })
    );
    const borderLine = new THREE.LineSegments(borderEdges, borderMat);
    borderLine.rotation.x = -Math.PI / 2;
    borderLine.position.set(zonePad.x, 0.008, zonePad.z);
    root.add(borderLine);
  }

  // Smart "dollhouse" perimeter walls: each segment has dedicated materials & inward normal
  // so any exterior wall sitting between the camera and the pharmacy smoothly turns translucent (~0.08)
  const wallSpecs: Array<{
    id: string;
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    inwardNormal: [number, number, number];
    isLeftBackroom?: boolean;
    isPartition?: boolean;
  }> = [
    // Back wall spanning behind Tableaux & Frigo + Allées 1, 2, 3
    { id: 'wall-back', x: -1.26, z: -5.58, w: 11.1, h: 0.55, d: 0.18, inwardNormal: [0, 0, 1] },
    // Front left wall behind Parapharmacie
    { id: 'wall-front-left', x: -5.85, z: 3.025, w: 0.18, h: 0.55, d: 4.95, inwardNormal: [1, 0, 0] },
    // Stepped backroom left wall behind Tableaux & Frigo (leaves a clean 1.34m corridor)
    {
      id: 'wall-backroom-left',
      x: -6.72,
      z: -2.52,
      w: 0.18,
      h: 0.55,
      d: 6.3,
      inwardNormal: [1, 0, 0],
      isLeftBackroom: true,
    },
    // Right wall bounding Allée 3
    { id: 'wall-right', x: 4.2, z: -1.8, w: 0.18, h: 0.55, d: 7.7, inwardNormal: [-1, 0, 0] },
    // Low separation stub connecting stepped left wall to Allée 1 front behind Parapharmacie
    {
      id: 'wall-partition-stub',
      x: -5.01,
      z: 0.55,
      w: 3.42,
      h: 0.42,
      d: 0.16,
      inwardNormal: [0, 0, -1],
      isLeftBackroom: true,
      isPartition: true,
    },
  ];

  const smartWalls: SmartWallSegment[] = [];
  for (const w of wallSpecs) {
    const segWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x1e2b3e : 0xe4eaf1,
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const segCapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x334560 : 0x9aa8ba,
        roughness: 0.48,
        metalness: 0.15,
      })
    );
    const segEdgeMaterials: THREE.LineBasicMaterial[] = [];

    const geo = trackGeo(new THREE.BoxGeometry(w.w, w.h, w.d));
    const mesh = new THREE.Mesh(geo, segWallMat);
    mesh.position.set(w.x, w.h / 2, w.z);
    mesh.receiveShadow = enableShadows;
    mesh.castShadow = enableShadows;
    addArchitecturalEdges(
      mesh,
      isDark ? 0x64748b : 0x475569,
      0.56,
      segEdgeMaterials,
      geometriesToDispose
    );
    root.add(mesh);

    const capGeo = trackGeo(new THREE.BoxGeometry(w.w + 0.04, 0.04, w.d + 0.04));
    const cap = new THREE.Mesh(capGeo, segCapMat);
    cap.position.set(w.x, w.h + 0.02, w.z);
    root.add(cap);

    // Slightly expanded world box for clean line-of-sight intersection tests
    const worldBox = new THREE.Box3(
      new THREE.Vector3(w.x - w.w / 2 - 0.08, 0, w.z - w.d / 2 - 0.08),
      new THREE.Vector3(w.x + w.w / 2 + 0.08, w.h + 0.12, w.z + w.d / 2 + 0.08)
    );

    smartWalls.push({
      id: w.id,
      isLeftBackroom: Boolean(w.isLeftBackroom),
      isPartition: Boolean(w.isPartition),
      planePoint: new THREE.Vector3(w.x, w.h / 2, w.z),
      inwardNormal: new THREE.Vector3(...w.inwardNormal).normalize(),
      worldBox,
      materials: [segWallMat, segCapMat],
      edgeMaterials: segEdgeMaterials,
      meshes: [mesh, cap],
      currentOpacity: 1,
      targetOpacity: 1,
    });
  }

  // Central passage ("Entrée arrière") architectural portal jambs framing the doorway
  const jambMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x334155 : 0xdbeafe,
      roughness: 0.6,
      metalness: 0.08,
    })
  );
  const jambGeo = trackGeo(new THREE.BoxGeometry(0.14, 2.25, 0.66));
  const leftJamb = new THREE.Mesh(jambGeo, jambMat);
  leftJamb.position.set(-0.95, 1.125, 1.4);
  leftJamb.castShadow = enableShadows;
  root.add(leftJamb);

  const rightJamb = new THREE.Mesh(jambGeo, jambMat);
  rightJamb.position.set(0.95, 1.125, 1.4);
  rightJamb.castShadow = enableShadows;
  root.add(rightJamb);

  // Subtle architectural overhead lintel beam across the central passage
  const lintelGeo = trackGeo(new THREE.BoxGeometry(2.04, 0.16, 0.66));
  const lintelTex = trackTex(
    createUnitHeaderTexture(
      'ENTRÉE ARRIÈRE',
      'Allées 1·2·3 · Tableaux & Frigo',
      '#0F766E',
      maxAnisotropy
    )
  );
  const lintelSideMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 })
  );
  const lintelFrontMat = trackMat(
    new THREE.MeshStandardMaterial({ map: lintelTex, color: 0xffffff, roughness: 0.5 })
  );
  const lintelMesh = new THREE.Mesh(lintelGeo, [
    lintelSideMat,
    lintelSideMat,
    lintelSideMat,
    lintelSideMat,
    lintelFrontMat,
    lintelFrontMat,
  ]);
  lintelMesh.position.set(0, 2.17, 1.4);
  lintelMesh.castShadow = enableShadows;
  root.add(lintelMesh);

  // Floor visual markers ("Comptoir", "Entrée arrière", "Parapharmacie", "Allée 1 / 2 / 3")
  for (const marker of FLOOR_MARKERS) {
    const tex = trackTex(createFloorPlaqueTexture(marker, isDark, maxAnisotropy));
    const geo = trackGeo(new THREE.PlaneGeometry(marker.width, marker.depth));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        transparent: true,
        roughness: 0.75,
        metalness: 0.0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = marker.rotationY;
    mesh.position.set(marker.position.x, marker.position.y, marker.position.z);
    mesh.renderOrder = 2;
    root.add(mesh);
  }

  // Shared geometries, contact shadow texture & cached discreet level badge textures (1..7)
  const contactShadowTex = trackTex(createContactShadowTexture());
  const levelBadgeGeo = trackGeo(new THREE.PlaneGeometry(0.068, 0.068));
  const levelBadgeTexCache = new Map<number, THREE.CanvasTexture>();
  const getLevelBadgeTex = (levelNum: number): THREE.CanvasTexture => {
    const existing = levelBadgeTexCache.get(levelNum);
    if (existing) return existing;
    const tex = trackTex(createLevelIndexBadgeTexture(levelNum, isDark, maxAnisotropy));
    levelBadgeTexCache.set(levelNum, tex);
    return tex;
  };
  const handleBarGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.024, 0.022));
  const handlePostGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.02, 0.022));

  // Dedicated invisible Raycaster-only material for full-volume compartment hitboxes
  // (`mesh.visible = true` + `material.visible = false` => hit by Raycaster, 0 GPU overdraw)
  const invisibleHitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      visible: false,
    })
  );

  // Single GPU InstancedMesh (1 draw call) for 1000+ medication cartons across all shelves, grid cells & drawers
  const MAX_MED_BOX_INSTANCES = 2600;
  const medCartonTex = trackTex(createMedCartonTexture(maxAnisotropy));
  const medCartonGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const medCartonMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: medCartonTex,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.04,
    })
  );
  const medBoxesMesh = new THREE.InstancedMesh(
    medCartonGeo,
    medCartonMat,
    MAX_MED_BOX_INSTANCES
  );
  medBoxesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  medBoxesMesh.count = 0;
  medBoxesMesh.castShadow = enableShadows;
  medBoxesMesh.receiveShadow = enableShadows;
  medBoxesMesh.frustumCulled = false;
  root.add(medBoxesMesh);

  // Pre-allocated scratch buffers for zero-GC InstancedMesh updates & visibility sync
  const instanceUnitIds: string[] = new Array(MAX_MED_BOX_INSTANCES).fill('');
  const instanceBaseMatrices = new Float32Array(MAX_MED_BOX_INSTANCES * 16);
  let activeInstanceCount = 0;
  const scratchDummy = new THREE.Object3D();
  const scratchMat4 = new THREE.Matrix4();
  const scratchZeroMat4 = new THREE.Matrix4().makeScale(0, 0, 0);
  const scratchColor = new THREE.Color();
  const scratchBaseZoneCol = new THREE.Color();
  const scratchWhite = new THREE.Color(0xffffff);
  const scratchSlate = new THREE.Color(0x0f172a);
  const scratchLocalPos = new THREE.Vector3();
  const scratchWorldPos = new THREE.Vector3();

  // Helper to build a realistic chrome pull handle with 2 mounting standoffs
  const createChromeHandle = (
    scaleX: number,
    mat: THREE.Material,
    facingDir: 1 | -1
  ): THREE.Group => {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(handleBarGeo, mat);
    bar.scale.x = scaleX;
    bar.position.z = facingDir * 0.02;
    g.add(bar);

    const postOffset = 0.11 * scaleX;
    const leftPost = new THREE.Mesh(handlePostGeo, mat);
    leftPost.position.set(-postOffset, 0, facingDir * 0.008);
    g.add(leftPost);

    const rightPost = new THREE.Mesh(handlePostGeo, mat);
    rightPost.position.set(postOffset, 0, facingDir * 0.008);
    g.add(rightPost);
    return g;
  };

  // ---------------------------------------------------------------------------
  // 2. Build Each Data-Driven Furniture Unit (Multi-Part Architectural Group)
  // ---------------------------------------------------------------------------
  for (const unit of layout.units) {
    const unitGroup = new THREE.Group();
    unitGroup.position.set(unit.position.x, unit.position.y, unit.position.z);
    unitGroup.rotation.y = unit.rotationY;

    const structuralMaterials: THREE.Material[] = [];
    const edgeMaterials: THREE.LineBasicMaterial[] = [];
    const levelBadgeMaterials: THREE.MeshBasicMaterial[] = [];
    const compartments: BuiltCompartment[] = [];

    const levelBadgeGroup = new THREE.Group();
    levelBadgeGroup.visible = false;
    unitGroup.add(levelBadgeGroup);

    const addSideLevelBadge = (levelNum: number, x: number, y: number, z: number) => {
      const mat = trackMat(
        new THREE.MeshBasicMaterial({
          map: getLevelBadgeTex(levelNum),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      levelBadgeMaterials.push(mat);
      const badge = new THREE.Mesh(levelBadgeGeo, mat);
      badge.position.set(x, y, z);
      badge.renderOrder = 8;
      levelBadgeGroup.add(badge);
    };

    const zoneHex = getUnitZoneColor(unit, zonesById);
    const zoneColor = new THREE.Color(zoneHex);
    const linkedZoneName = zonesById[unit.zoneId]?.nomCourt ?? unit.shortLabel;

    const { width: W, height: H, depth: D } = unit.dimensions;
    // Crisp slate-blue architectural contour color
    const edgeColorHex = isDark ? 0x64748b : 0x475569;

    // Grounded soft ambient-occlusion contact shadow directly beneath each furniture plinth
    const contactShadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: isDark ? 0.62 : 0.42,
        depthWrite: false,
      })
    );
    const contactShadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(W + 0.44, D + 0.44)),
      contactShadowMat
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.004, 0);
    contactShadow.renderOrder = 1;
    unitGroup.add(contactShadow);

    const isGridCab = isGridCabinetUnit(unit);
    const isGlassGridCab = isGridCab && unit.id === 'arriere-gauche-arriere';
    const isGlassShelfCab = !isGridCab && isGlassDisplayUnit(unit.type, unit);
    const usesGlassShelves = isGlassShelfCab || isGlassGridCab;

    // Satin architectural carcass & shelves
    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x2f3e56 : usesGlassShelves || unit.type === 'counter' ? 0xffffff : 0xf9fbfd,
        roughness: 0.56,
        metalness: 0.05,
        envMapIntensity: isDark ? 0.65 : 0.85,
      })
    );
    structuralMaterials.push(bodyMat);

    // Deeper cabinet back panel than the shelves so every horizontal tier reads immediately
    const innerBackMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x131c2b : usesGlassShelves ? 0xdbe3ee : 0xcbd5e1,
        roughness: 0.88,
        metalness: 0.02,
        envMapIntensity: 0.35,
      })
    );
    structuralMaterials.push(innerBackMat);

    const plinthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x090e18 : 0x334155,
        roughness: 0.82,
        metalness: 0.12,
      })
    );
    structuralMaterials.push(plinthMat);

    // Recessed dark shadow-gap material between stacked green drawers
    const darkRevealMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x070c14 : 0x1e293b,
        roughness: 0.9,
        metalness: 0.05,
      })
    );
    structuralMaterials.push(darkRevealMat);

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: zoneColor,
        roughness: 0.42,
        metalness: 0.08,
      })
    );
    structuralMaterials.push(accentMat);

    // Chromed metallic handles catching soft reflections from RoomEnvironment
    const handleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.12,
        metalness: 0.96,
        envMapIntensity: isDark ? 1.35 : 1.45,
      })
    );
    structuralMaterials.push(handleMat);

    // Apple-green satin lacquer palette (#7CB342 / #8BC34A)
    const appleGreenIdleHex = isDark ? 0x689f38 : 0x8bc34a;
    const appleGreenPopulatedHex = isDark ? 0x558b2f : 0x7cb342;

    // Helper to register an interactive compartment (shelf / drawer / counter unit)
    // Creates a dedicated invisible full-volume hitbox Mesh covering the entire useful space
    const registerCompartment = (opts: {
      compartmentType: CompartmentType;
      compartmentIndex: number;
      colonne?: number;
      visualMaterial: THREE.MeshStandardMaterial;
      baseColor: THREE.Color;
      baseOpacity: number;
      baseTransparent: boolean;
      baseDepthWrite: boolean;
      hitSize: [number, number, number];
      hitPos: [number, number, number];
      frameSize: [number, number, number];
      framePos: [number, number, number];
      slotWidth: number;
      slotHeight: number;
      slotDepth: number;
      supportTopY: number;
      frontZ: number;
      focusDistance: number;
      hasMeds: boolean;
    }) => {
      const key = makeCompartmentKey(
        unit.id,
        opts.compartmentType,
        opts.compartmentIndex,
        opts.colonne
      );

      // Dedicated invisible selection hitbox spanning the entire useful compartment volume
      const hitMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(...opts.hitSize)),
        invisibleHitboxMat
      );
      hitMesh.position.set(...opts.hitPos);
      hitMesh.userData = {
        unitId: unit.id,
        compartmentType: opts.compartmentType,
        compartmentIndex: opts.compartmentIndex,
        colonne: opts.colonne,
        compartmentKey: key,
      };
      unitGroup.add(hitMesh);
      interactables.push(hitMesh);

      // Crisp primary outline wireframe
      const frameBoxGeo = trackGeo(new THREE.BoxGeometry(...opts.frameSize));
      const frameEdgesGeo = trackGeo(new THREE.EdgesGeometry(frameBoxGeo));
      const highlightFrameMat = trackMat(
        new THREE.LineBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0,
          depthTest: true,
        })
      );
      const highlightFrame = new THREE.LineSegments(frameEdgesGeo, highlightFrameMat);
      highlightFrame.position.set(...opts.framePos);
      highlightFrame.visible = false;
      highlightFrame.renderOrder = 6;
      unitGroup.add(highlightFrame);

      // Secondary luminous translucent glow shell around selected / found compartment
      const glowGeo = trackGeo(
        new THREE.BoxGeometry(
          opts.frameSize[0] + 0.032,
          opts.frameSize[1] + 0.024,
          opts.frameSize[2] + 0.032
        )
      );
      const highlightGlowMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.FrontSide,
        })
      );
      const highlightGlowMesh = new THREE.Mesh(glowGeo, highlightGlowMat);
      highlightGlowMesh.position.set(...opts.framePos);
      highlightGlowMesh.visible = false;
      highlightGlowMesh.renderOrder = 5;
      unitGroup.add(highlightGlowMesh);

      const built: BuiltCompartment = {
        key,
        unitId: unit.id,
        unitType: unit.type,
        compartmentType: opts.compartmentType,
        compartmentIndex: opts.compartmentIndex,
        colonne: opts.colonne,
        hitMesh,
        visualMaterial: opts.visualMaterial,
        highlightFrame,
        highlightFrameMat,
        highlightGlowMesh,
        highlightGlowMat,
        localCenter: new THREE.Vector3(...opts.framePos),
        slotWidth: opts.slotWidth,
        slotHeight: opts.slotHeight,
        slotDepth: opts.slotDepth,
        supportTopY: opts.supportTopY,
        frontZ: opts.frontZ,
        zoneColorHex: zoneHex,
        focusDistance: opts.focusDistance,
        baseColor: opts.baseColor.clone(),
        baseEmissive: new THREE.Color(0x000000),
        baseOpacity: opts.baseOpacity,
        baseTransparent: opts.baseTransparent,
        baseDepthWrite: opts.baseDepthWrite,
        hasMeds: opts.hasMeds,
      };
      compartments.push(built);
      compartmentsByKey.set(key, built);
    };

    // -------------------------------------------------------------------------
    // CASE A: Main Counter (`comptoir`) — 4 caissons côte à côte,
    //         seul le 3e caisson (vert pomme) contient 4 tiroirs empilés cliquables
    // -------------------------------------------------------------------------
    if (unit.type === 'counter') {
      const plinthH = 0.1;
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.08, plinthH, D - 0.1)),
        plinthMat
      );
      plinth.position.set(0, plinthH / 2, 0);
      plinth.castShadow = enableShadows;
      plinth.receiveShadow = enableShadows;
      unitGroup.add(plinth);

      // Counter top white architectural slab
      const topMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isDark ? 0x475569 : 0xf8fafc,
          roughness: 0.32,
          metalness: 0.08,
        })
      );
      structuralMaterials.push(topMat);

      const topSlab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W + 0.12, 0.07, D + 0.14)),
        topMat
      );
      topSlab.position.set(0, H - 0.035, 0);
      topSlab.castShadow = enableShadows;
      topSlab.receiveShadow = enableShadows;
      addArchitecturalEdges(topSlab, edgeColorHex, 0.55, edgeMaterials, geometriesToDispose);
      unitGroup.add(topSlab);

      // Subtle apple-green accent strip along front top edge
      const counterTrimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x7cb342,
          roughness: 0.42,
          metalness: 0.08,
        })
      );
      structuralMaterials.push(counterTrimMat);
      const frontTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W + 0.13, 0.045, 0.045)),
        counterTrimMat
      );
      frontTrim.position.set(0, H - 0.095, D / 2 + 0.05);
      unitGroup.add(frontTrim);

      // 4 side-by-side caissons across W: bays 0, 1, 3 are white decorative (caisse/matériel);
      // bay 2 (3rd caisson) is the active apple-green module with 4 stacked drawers
      const bayCount = 4;
      const gap = 0.04;
      const cellW = (W - gap * (bayCount + 1)) / bayCount;
      const bodyH = H - plinthH - 0.08;
      const activeBayIndex = 2; // 3rd caisson

      // Decorative POS / caisse material for white counter bays
      const posMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isDark ? 0x0f172a : 0x334155,
          roughness: 0.45,
          metalness: 0.18,
        })
      );
      structuralMaterials.push(posMat);
      const posScreenMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 0.35,
          roughness: 0.25,
        })
      );
      structuralMaterials.push(posScreenMat);

      for (let i = 0; i < bayCount; i++) {
        const cx = -W / 2 + gap + cellW / 2 + i * (cellW + gap);
        const cy = plinthH + bodyH / 2;

        if (i !== activeBayIndex) {
          // Purely decorative white caisson (caisse / matériel, NOT interactive)
          const decoMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(cellW, bodyH, D - 0.02)),
            bodyMat
          );
          decoMesh.position.set(cx, cy, 0);
          decoMesh.castShadow = enableShadows;
          decoMesh.receiveShadow = enableShadows;
          addArchitecturalEdges(decoMesh, edgeColorHex, 0.45, edgeMaterials, geometriesToDispose);
          unitGroup.add(decoMesh);

          // Decorative front Pharmacy cross on the 2nd white bay (i === 1)
          if (i === 1) {
            const crossTex = trackTex(createPharmacyCrossTexture(maxAnisotropy));
            const crossMat = trackMat(
              new THREE.MeshStandardMaterial({
                map: crossTex,
                color: 0xffffff,
                transparent: true,
                roughness: 0.4,
              })
            );
            structuralMaterials.push(crossMat);
            const crossMesh = new THREE.Mesh(
              trackGeo(new THREE.PlaneGeometry(0.36, 0.36)),
              crossMat
            );
            crossMesh.position.set(cx, plinthH + bodyH * 0.52, D / 2 + 0.005);
            unitGroup.add(crossMesh);
          }

          // Subtle caisse / POS equipment silhouettes on counter top above bays 0 and 1
          if (i === 0 || i === 1) {
            const stand = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.08)),
              posMat
            );
            stand.position.set(cx, H + 0.06, -0.04);
            unitGroup.add(stand);

            const monitor = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.34, 0.22, 0.035)),
              posMat
            );
            monitor.position.set(cx, H + 0.18, -0.02);
            monitor.rotation.x = -0.15;
            unitGroup.add(monitor);

            const screen = new THREE.Mesh(
              trackGeo(new THREE.PlaneGeometry(0.3, 0.18)),
              posScreenMat
            );
            screen.position.set(cx, H + 0.18, -0.04);
            screen.rotation.y = Math.PI;
            screen.rotation.x = 0.15;
            unitGroup.add(screen);
          }

          // Subtle scanner/card terminal on bay 3
          if (i === 3) {
            const terminal = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.14, 0.07, 0.18)),
              posMat
            );
            terminal.position.set(cx - 0.15, H + 0.035, 0.08);
            unitGroup.add(terminal);
          }

          continue;
        }

        // ACTIVE 3RD BAY: Apple-green module split into 4 stacked horizontal drawers (top -> bottom)
        const frameSideW = 0.035;
        const innerBayW = cellW - frameSideW * 2;
        const baySideGeo = trackGeo(new THREE.BoxGeometry(frameSideW, bodyH, D - 0.01));

        const bayLeftSide = new THREE.Mesh(baySideGeo, bodyMat);
        bayLeftSide.position.set(cx - cellW / 2 + frameSideW / 2, cy, 0);
        addArchitecturalEdges(bayLeftSide, edgeColorHex, 0.62, edgeMaterials, geometriesToDispose);
        unitGroup.add(bayLeftSide);

        const bayRightSide = new THREE.Mesh(baySideGeo, bodyMat);
        bayRightSide.position.set(cx + cellW / 2 - frameSideW / 2, cy, 0);
        addArchitecturalEdges(bayRightSide, edgeColorHex, 0.62, edgeMaterials, geometriesToDispose);
        unitGroup.add(bayRightSide);

        // Recessed dark core behind the 4 stacked drawers creates crisp dark interstices between levels
        const darkCore = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerBayW - 0.006, bodyH - 0.008, D - 0.03)),
          darkRevealMat
        );
        darkCore.position.set(cx, cy, 0);
        unitGroup.add(darkCore);

        // Top identification badge above the 3rd green bay
        const moduleBadgeTex = trackTex(
          createNumberBadgeTexture('Module Vert', '#65A30D', maxAnisotropy)
        );
        const moduleBadgeMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: moduleBadgeTex,
            color: 0xffffff,
            roughness: 0.48,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          })
        );
        structuralMaterials.push(moduleBadgeMat);
        const topModulePlate = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.74, 0.25)),
          moduleBadgeMat
        );
        topModulePlate.rotation.x = -Math.PI / 2;
        topModulePlate.position.set(cx, H + 0.006, 0.06);
        unitGroup.add(topModulePlate);

        const stackedCount = Math.max(1, unit.drawersCount); // 4 stacked drawers
        const drawerGapY = 0.028; // Crisp dark reveal gap between the 4 drawers
        const drawerH = (bodyH - drawerGapY * (stackedCount + 1)) / stackedCount;
        const topDrawerStartY = plinthH + bodyH - drawerGapY - drawerH / 2;

        for (let d = 0; d < stackedCount; d++) {
          const compIdx = d + 1; // 1 (top) to 4 (bottom)
          const key = makeCompartmentKey(unit.id, 'unit', compIdx);
          const medCount = medsDensityByCompartment[key]?.total ?? 0;
          const hasMeds = medCount > 0;
          const dy = topDrawerStartY - d * (drawerH + drawerGapY);

          const baseCol = new THREE.Color(
            hasMeds ? appleGreenPopulatedHex : appleGreenIdleHex
          );

          // Satin lacquer finish on apple-green drawer faces
          const drawerMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              color: baseCol,
              roughness: 0.3,
              metalness: 0.05,
              clearcoat: 0.38,
              clearcoatRoughness: 0.26,
            })
          );

          const drawerMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(innerBayW - 0.01, drawerH, D + 0.02)),
            drawerMat
          );
          drawerMesh.position.set(cx, dy, 0);
          drawerMesh.castShadow = enableShadows;
          drawerMesh.receiveShadow = enableShadows;
          addArchitecturalEdges(
            drawerMesh,
            isDark ? 0x1a2e05 : 0x2f4b0c,
            0.82,
            edgeMaterials,
            geometriesToDispose
          );
          unitGroup.add(drawerMesh);

          // Chromed horizontal pull handles with standoffs on BOTH pharmacist (-Z) & front (+Z) faces
          const handleScaleX = Math.min(1.45, (innerBayW * 0.44) / 0.28);
          const frontHandle = createChromeHandle(handleScaleX, handleMat, 1);
          frontHandle.position.set(cx + 0.04, dy + drawerH * 0.14, D / 2 + 0.01);
          unitGroup.add(frontHandle);

          const backHandle = createChromeHandle(handleScaleX, handleMat, -1);
          backHandle.position.set(cx - 0.04, dy + drawerH * 0.14, -D / 2 - 0.01);
          unitGroup.add(backHandle);

          // Crisp numbered label ("T1".."T4") on front & back of each stacked drawer
          const drawerBadgeTex = trackTex(
            createNumberBadgeTexture(`T${compIdx}`, '#3F6212', maxAnisotropy)
          );
          const drawerBadgeMat = trackMat(
            new THREE.MeshStandardMaterial({
              map: drawerBadgeTex,
              color: 0xffffff,
              roughness: 0.45,
            })
          );
          structuralMaterials.push(drawerBadgeMat);

          const frontBadge = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(0.22, 0.086)),
            drawerBadgeMat
          );
          frontBadge.position.set(cx - innerBayW * 0.32, dy, D / 2 + 0.013);
          unitGroup.add(frontBadge);

          const backBadge = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(0.22, 0.086)),
            drawerBadgeMat
          );
          backBadge.rotation.y = Math.PI;
          backBadge.position.set(cx + innerBayW * 0.32, dy, -D / 2 - 0.013);
          unitGroup.add(backBadge);

          registerCompartment({
            compartmentType: 'unit',
            compartmentIndex: compIdx,
            visualMaterial: drawerMat,
            baseColor: baseCol,
            baseOpacity: 1.0,
            baseTransparent: false,
            baseDepthWrite: true,
            hitSize: [innerBayW + 0.04, drawerH + drawerGapY * 0.9, D + 0.1],
            hitPos: [cx, dy, 0],
            frameSize: [innerBayW + 0.036, drawerH + 0.02, D + 0.06],
            framePos: [cx, dy, 0],
            slotWidth: innerBayW,
            slotHeight: drawerH,
            slotDepth: D,
            supportTopY: dy - drawerH * 0.2,
            frontZ: D / 2 + 0.018,
            focusDistance: 1.55,
            hasMeds,
          });
        }
      }
    } else if (unit.type === 'tableaux_cabinet') {
      // -----------------------------------------------------------------------
      // CASE E: Armoire Tableaux — Crimson/Bordeaux regulated cabinet with padlock
      //         emblem, brushed-metal lock escutcheon & 4–5 clickable shelves
      // -----------------------------------------------------------------------
      const plinthH = 0.1;
      const headerH = 0.24;
      const sideThickness = 0.065;
      const backThickness = 0.045;
      const innerW = W - sideThickness * 2;
      const innerD = D - backThickness;
      const carcassH = H - plinthH - headerH;
      const carcassCenterY = plinthH + carcassH / 2;

      const crimsonTrimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xb91c1c,
          roughness: 0.36,
          metalness: 0.14,
        })
      );
      structuralMaterials.push(crimsonTrimMat);

      const lockMetalMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.2,
          metalness: 0.9,
        })
      );
      structuralMaterials.push(lockMetalMat);

      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.04, plinthH, D - 0.05)),
        plinthMat
      );
      plinth.position.set(0, plinthH / 2, -0.015);
      plinth.castShadow = enableShadows;
      plinth.receiveShadow = enableShadows;
      unitGroup.add(plinth);

      // Subtle crimson safety floor plinth trim strip
      const plinthRedTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.02, 0.026, 0.02)),
        crimsonTrimMat
      );
      plinthRedTrim.position.set(0, 0.025, D / 2 - 0.015);
      unitGroup.add(plinthRedTrim);

      // Outer carcass (sides + back)
      const sideGeo = trackGeo(new THREE.BoxGeometry(sideThickness, carcassH, D));
      const leftSide = new THREE.Mesh(sideGeo, bodyMat);
      leftSide.position.set(-W / 2 + sideThickness / 2, carcassCenterY, 0);
      leftSide.castShadow = enableShadows;
      leftSide.receiveShadow = enableShadows;
      addArchitecturalEdges(leftSide, edgeColorHex, 0.55, edgeMaterials, geometriesToDispose);
      unitGroup.add(leftSide);

      const rightSide = new THREE.Mesh(sideGeo, bodyMat);
      rightSide.position.set(W / 2 - sideThickness / 2, carcassCenterY, 0);
      rightSide.castShadow = enableShadows;
      rightSide.receiveShadow = enableShadows;
      addArchitecturalEdges(rightSide, edgeColorHex, 0.55, edgeMaterials, geometriesToDispose);
      unitGroup.add(rightSide);

      // Vertical crimson-bordeaux front frame accent strips along left and right stiles
      const frontStileTrimGeo = trackGeo(new THREE.BoxGeometry(0.024, carcassH, 0.022));
      const leftTrim = new THREE.Mesh(frontStileTrimGeo, crimsonTrimMat);
      leftTrim.position.set(-W / 2 + sideThickness / 2, carcassCenterY, D / 2 + 0.008);
      unitGroup.add(leftTrim);

      const rightTrim = new THREE.Mesh(frontStileTrimGeo, crimsonTrimMat);
      rightTrim.position.set(W / 2 - sideThickness / 2, carcassCenterY, D / 2 + 0.008);
      unitGroup.add(rightTrim);

      // 3D brushed-metal lock escutcheon + chrome cylinder keyhole on the right vertical frame
      const lockPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.048, 0.13, 0.018)),
        lockMetalMat
      );
      lockPlate.position.set(W / 2 - sideThickness / 2, plinthH + carcassH * 0.54, D / 2 + 0.016);
      unitGroup.add(lockPlate);

      const lockCylinder = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 16)),
        handleMat
      );
      lockCylinder.rotation.x = Math.PI / 2;
      lockCylinder.position.set(
        W / 2 - sideThickness / 2,
        plinthH + carcassH * 0.55,
        D / 2 + 0.028
      );
      unitGroup.add(lockCylinder);

      // Crisp procedural padlock emblem badge mounted on front top-right stile
      const padlockTex = trackTex(createPadlockBadgeTexture(maxAnisotropy));
      const padlockMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: padlockTex,
          color: 0xffffff,
          transparent: true,
          roughness: 0.35,
        })
      );
      structuralMaterials.push(padlockMat);
      const padlockBadge = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.18, 0.18)),
        padlockMat
      );
      padlockBadge.position.set(W / 2 - 0.14, H - headerH - 0.13, D / 2 + 0.024);
      unitGroup.add(padlockBadge);

      // Back panel
      const backPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(innerW, carcassH, backThickness)),
        innerBackMat
      );
      backPanel.position.set(0, carcassCenterY, -D / 2 + backThickness / 2);
      backPanel.castShadow = enableShadows;
      backPanel.receiveShadow = enableShadows;
      addArchitecturalEdges(backPanel, edgeColorHex, 0.42, edgeMaterials, geometriesToDispose);
      unitGroup.add(backPanel);

      // Crimson / Bordeaux Top Header with Padlock emblem
      const tableauxHeaderTex = trackTex(
        createTableauxHeaderTexture(unit.name, linkedZoneName, maxAnisotropy)
      );
      const tableauxHeaderLabelMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tableauxHeaderTex,
          color: 0xffffff,
          roughness: 0.38,
          metalness: 0.06,
        })
      );
      structuralMaterials.push(tableauxHeaderLabelMat);

      const headerGeo = trackGeo(new THREE.BoxGeometry(W + 0.05, headerH, D + 0.05));
      const headerMesh = new THREE.Mesh(headerGeo, [
        crimsonTrimMat,
        crimsonTrimMat,
        tableauxHeaderLabelMat, // Top face readable from Global / Top view
        crimsonTrimMat,
        tableauxHeaderLabelMat, // Front face (+Z)
        crimsonTrimMat,
      ]);
      headerMesh.position.set(0, H - headerH / 2, 0);
      headerMesh.castShadow = enableShadows;
      headerMesh.receiveShadow = enableShadows;
      addArchitecturalEdges(headerMesh, 0x7f1d1d, 0.5, edgeMaterials, geometriesToDispose);
      unitGroup.add(headerMesh);

      // 4 or 5 internal clickable shelves (TOP-TO-BOTTOM: Étagère 1..N)
      const shelvesCount = Math.max(1, unit.shelvesCount);
      const shelvesStartY = plinthH + 0.025;
      const shelvesEndY = H - headerH - 0.025;
      const shelfSlotH = (shelvesEndY - shelvesStartY) / shelvesCount;

      for (let s = 0; s < shelvesCount; s++) {
        const shelfIdx = s + 1;
        const key = makeCompartmentKey(unit.id, 'shelf', shelfIdx);
        const medCount = medsDensityByCompartment[key]?.total ?? 0;
        const hasMeds = medCount > 0;

        const boardThickness = 0.028;
        const slotTopY = shelvesEndY - s * shelfSlotH;
        const slotBottomY = slotTopY - shelfSlotH;
        const slotCenterY = (slotTopY + slotBottomY) / 2;

        const board = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW, boardThickness, innerD)),
          bodyMat
        );
        board.position.set(0, slotBottomY + boardThickness / 2, backThickness / 2);
        board.castShadow = enableShadows;
        board.receiveShadow = enableShadows;
        addArchitecturalEdges(board, edgeColorHex, 0.55, edgeMaterials, geometriesToDispose);
        unitGroup.add(board);

        // Distinctive crimson front shelf lip
        const lipMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: hasMeds ? 0xdc2626 : isDark ? 0x991b1b : 0xb91c1c,
            roughness: 0.36,
            metalness: 0.14,
          })
        );
        structuralMaterials.push(lipMat);
        const lip = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW, boardThickness + 0.008, 0.022)),
          lipMat
        );
        lip.position.set(0, slotBottomY + boardThickness / 2, D / 2 + 0.007);
        unitGroup.add(lip);

        const baseCol = hasMeds
          ? new THREE.Color(0xdc2626).lerp(new THREE.Color(isDark ? 0x1e293b : 0xffffff), 0.74)
          : new THREE.Color(isDark ? 0x261d24 : 0xfef2f2);
        const idleOpacity = hasMeds ? 0.34 : 0.14;

        const bayMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: baseCol,
            roughness: 0.65,
            metalness: 0.04,
            transparent: true,
            opacity: idleOpacity,
            depthWrite: false,
          })
        );

        const bayH = Math.max(0.08, shelfSlotH - boardThickness - 0.015);
        const bayMesh = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW - 0.04, bayH, innerD - 0.05)),
          bayMat
        );
        bayMesh.position.set(0, slotCenterY + boardThickness * 0.35, backThickness / 2 + 0.01);
        addArchitecturalEdges(bayMesh, 0xb91c1c, 0.28, edgeMaterials, geometriesToDispose);
        unitGroup.add(bayMesh);

        // Discreet shelf number on the left vertical stile (revealed when zoomed in)
        addSideLevelBadge(shelfIdx, -W / 2 + sideThickness / 2, slotCenterY, D / 2 + 0.024);

        registerCompartment({
          compartmentType: 'shelf',
          compartmentIndex: shelfIdx,
          visualMaterial: bayMat,
          baseColor: baseCol,
          baseOpacity: idleOpacity,
          baseTransparent: true,
          baseDepthWrite: false,
          hitSize: [innerW + 0.02, shelfSlotH, innerD + 0.09],
          hitPos: [0, slotCenterY, backThickness / 2 + 0.03],
          frameSize: [innerW + 0.025, shelfSlotH + 0.012, innerD + 0.05],
          framePos: [0, slotCenterY + boardThickness * 0.2, backThickness / 2 + 0.01],
          slotWidth: innerW - 0.06,
          slotHeight: bayH,
          slotDepth: innerD - 0.06,
          supportTopY: slotBottomY + boardThickness,
          frontZ: D / 2 - 0.13,
          focusDistance: 2.15,
          hasMeds,
        });
      }
    } else if (unit.type === 'fridge') {
      // -----------------------------------------------------------------------
      // CASE F: Medical Pharmacy Fridge (2–8 °C) — Clean white insulated body,
      //         glacier-blue/cyan header with +4.2°C readout, cool illuminated
      //         interior, clickable clayettes (1..4) & translucent glass door
      // -----------------------------------------------------------------------
      const plinthH = 0.12;
      const headerH = 0.26;
      const sideThickness = 0.075;
      const backThickness = 0.06;
      const innerW = W - sideThickness * 2;
      const innerD = D - backThickness;
      const carcassH = H - plinthH - headerH;
      const carcassCenterY = plinthH + carcassH / 2;

      // Crisp clean medical-white insulated body
      const fridgeBodyMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: isDark ? 0x2b394f : 0xffffff,
          roughness: 0.26,
          metalness: 0.06,
          clearcoat: 0.55,
          clearcoatRoughness: 0.2,
        })
      );
      structuralMaterials.push(fridgeBodyMat);

      // Cool illuminated interior liner (subtle cyan cold glow)
      const fridgeInteriorMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isDark ? 0x0e2a45 : 0xe0f2fe,
          emissive: new THREE.Color(0x0ea5e9),
          emissiveIntensity: isDark ? 0.22 : 0.14,
          roughness: 0.32,
          metalness: 0.05,
        })
      );
      structuralMaterials.push(fridgeInteriorMat);

      // Subtle vertical interior cold-chain LED light strips
      const coldLedMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: new THREE.Color(0x38bdf8),
          emissiveIntensity: isDark ? 1.15 : 0.85,
          roughness: 0.2,
        })
      );
      structuralMaterials.push(coldLedMat);

      const glacierCyanMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          roughness: 0.34,
          metalness: 0.12,
        })
      );
      structuralMaterials.push(glacierCyanMat);

      // Ventilated lower compressor base grille
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.02, plinthH, D - 0.04)),
        plinthMat
      );
      plinth.position.set(0, plinthH / 2, -0.01);
      plinth.castShadow = enableShadows;
      plinth.receiveShadow = enableShadows;
      unitGroup.add(plinth);

      // Subtle glacier-cyan vent stripe on fridge base
      const ventStripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.16, 0.022, 0.016)),
        glacierCyanMat
      );
      ventStripe.position.set(0, plinthH * 0.5, D / 2 - 0.015);
      unitGroup.add(ventStripe);

      // Insulated white side walls + top floor & bottom insulated deck
      const sideGeo = trackGeo(new THREE.BoxGeometry(sideThickness, carcassH, D));
      const leftSide = new THREE.Mesh(sideGeo, fridgeBodyMat);
      leftSide.position.set(-W / 2 + sideThickness / 2, carcassCenterY, 0);
      leftSide.castShadow = enableShadows;
      leftSide.receiveShadow = enableShadows;
      addArchitecturalEdges(leftSide, 0x0284c7, 0.45, edgeMaterials, geometriesToDispose);
      unitGroup.add(leftSide);

      const rightSide = new THREE.Mesh(sideGeo, fridgeBodyMat);
      rightSide.position.set(W / 2 - sideThickness / 2, carcassCenterY, 0);
      rightSide.castShadow = enableShadows;
      rightSide.receiveShadow = enableShadows;
      addArchitecturalEdges(rightSide, 0x0284c7, 0.45, edgeMaterials, geometriesToDispose);
      unitGroup.add(rightSide);

      // Cool illuminated interior back panel & bottom interior floor
      const backPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(innerW, carcassH, backThickness)),
        fridgeInteriorMat
      );
      backPanel.position.set(0, carcassCenterY, -D / 2 + backThickness / 2);
      backPanel.castShadow = enableShadows;
      backPanel.receiveShadow = enableShadows;
      unitGroup.add(backPanel);

      const bottomDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(innerW, 0.035, innerD)),
        fridgeInteriorMat
      );
      bottomDeck.position.set(0, plinthH + 0.0175, backThickness / 2);
      unitGroup.add(bottomDeck);

      // Twin slim vertical interior cold LED strips on left & right inner jambs
      const ledStripGeo = trackGeo(new THREE.BoxGeometry(0.018, carcassH - 0.08, 0.022));
      const leftLed = new THREE.Mesh(ledStripGeo, coldLedMat);
      leftLed.position.set(-innerW / 2 + 0.012, carcassCenterY, D / 2 - 0.06);
      unitGroup.add(leftLed);

      const rightLed = new THREE.Mesh(ledStripGeo, coldLedMat);
      rightLed.position.set(innerW / 2 - 0.012, carcassCenterY, D / 2 - 0.06);
      unitGroup.add(rightLed);

      // Glacier-Blue / Cyan Medical Header with digital 4.2°C readout
      const fridgeHeaderTex = trackTex(createFridgeHeaderTexture(unit.name, maxAnisotropy));
      const fridgeHeaderLabelMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: fridgeHeaderTex,
          color: 0xffffff,
          roughness: 0.34,
          metalness: 0.06,
        })
      );
      structuralMaterials.push(fridgeHeaderLabelMat);

      const headerGeo = trackGeo(new THREE.BoxGeometry(W + 0.04, headerH, D + 0.04));
      const headerMesh = new THREE.Mesh(headerGeo, [
        glacierCyanMat,
        glacierCyanMat,
        fridgeHeaderLabelMat, // Top face readable from Global / Top view
        glacierCyanMat,
        fridgeHeaderLabelMat, // Front face (+Z)
        glacierCyanMat,
      ]);
      headerMesh.position.set(0, H - headerH / 2, 0);
      headerMesh.castShadow = enableShadows;
      headerMesh.receiveShadow = enableShadows;
      addArchitecturalEdges(headerMesh, 0x0369a1, 0.5, edgeMaterials, geometriesToDispose);
      unitGroup.add(headerMesh);

      // Clickable internal clayettes (Clayette 1..N, TOP-TO-BOTTOM)
      const shelvesCount = Math.max(1, unit.shelvesCount);
      const shelvesStartY = plinthH + 0.045;
      const shelvesEndY = H - headerH - 0.035;
      const shelfSlotH = (shelvesEndY - shelvesStartY) / shelvesCount;

      const clayetteGlassMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: isDark ? 0x7dd3fc : 0xe0f2fe,
          roughness: 0.08,
          metalness: 0.14,
          clearcoat: 1.0,
          transparent: true,
          opacity: isDark ? 0.42 : 0.52,
          depthWrite: false,
        })
      );
      structuralMaterials.push(clayetteGlassMat);

      const clayetteRimMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x0ea5e9,
          emissive: new THREE.Color(0x0284c7),
          emissiveIntensity: isDark ? 0.38 : 0.22,
          roughness: 0.12,
          metalness: 0.3,
          clearcoat: 0.9,
        })
      );
      structuralMaterials.push(clayetteRimMat);

      for (let s = 0; s < shelvesCount; s++) {
        const clayetteIdx = s + 1;
        const key = makeCompartmentKey(unit.id, 'shelf', clayetteIdx);
        const medCount = medsDensityByCompartment[key]?.total ?? 0;
        const hasMeds = medCount > 0;

        const rackThickness = 0.02;
        const slotTopY = shelvesEndY - s * shelfSlotH;
        const slotBottomY = slotTopY - shelfSlotH;
        const slotCenterY = (slotTopY + slotBottomY) / 2;

        // Tempered glass / metallic cold-chain clayette board
        const clayetteBoard = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW - 0.02, rackThickness, innerD - 0.04)),
          clayetteGlassMat
        );
        clayetteBoard.position.set(0, slotBottomY + rackThickness / 2, backThickness / 2 - 0.01);
        addArchitecturalEdges(clayetteBoard, 0x38bdf8, 0.62, edgeMaterials, geometriesToDispose);
        unitGroup.add(clayetteBoard);

        // Luminous glacier-cyan front clayette rim
        const clayetteRim = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW - 0.018, rackThickness + 0.008, 0.02)),
          clayetteRimMat
        );
        clayetteRim.position.set(0, slotBottomY + rackThickness / 2, D / 2 - 0.03);
        unitGroup.add(clayetteRim);

        // Airy interactive highlight bay inside each clayette
        const baseCol = hasMeds
          ? new THREE.Color(0x0ea5e9).lerp(new THREE.Color(isDark ? 0x0f172a : 0xffffff), 0.64)
          : new THREE.Color(isDark ? 0x0c4a6e : 0xe0f2fe);
        const idleOpacity = hasMeds ? (isDark ? 0.28 : 0.18) : 0.07;

        const bayMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: baseCol,
            roughness: 0.5,
            metalness: 0.05,
            transparent: true,
            opacity: idleOpacity,
            depthWrite: false,
          })
        );

        const bayH = Math.max(0.08, shelfSlotH - rackThickness - 0.015);
        const bayMesh = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW - 0.05, bayH, innerD - 0.07)),
          bayMat
        );
        bayMesh.position.set(0, slotCenterY + rackThickness * 0.3, backThickness / 2 - 0.01);
        unitGroup.add(bayMesh);

        // Discreet clayette number on the left door stile (revealed when zoomed in)
        addSideLevelBadge(clayetteIdx, -W / 2 + 0.038, slotCenterY, D / 2 + 0.042);

        registerCompartment({
          compartmentType: 'shelf',
          compartmentIndex: clayetteIdx,
          visualMaterial: bayMat,
          baseColor: baseCol,
          baseOpacity: idleOpacity,
          baseTransparent: true,
          baseDepthWrite: false,
          hitSize: [innerW + 0.04, shelfSlotH, innerD + 0.1],
          hitPos: [0, slotCenterY, backThickness / 2 + 0.03],
          frameSize: [innerW + 0.025, shelfSlotH + 0.012, innerD + 0.03],
          framePos: [0, slotCenterY + rackThickness * 0.18, backThickness / 2 - 0.01],
          slotWidth: innerW - 0.08,
          slotHeight: bayH,
          slotDepth: innerD - 0.08,
          supportTopY: slotBottomY + rackThickness,
          frontZ: D / 2 - 0.16,
          focusDistance: 2.15,
          hasMeds,
        });
      }

      // Outer Translucent Glazed Medical Fridge Door Frame + Vertical Chrome Handle
      // (NOT registered in interactables so pointer clicks pass cleanly to each clayette inside!)
      const doorZ = D / 2 + 0.018;
      const frameThick = 0.055;
      const frameDepth = 0.034;

      const doorFrameMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: isDark ? 0x334155 : 0xf1f5f9,
          roughness: 0.24,
          metalness: 0.15,
          clearcoat: 0.65,
          envMapIntensity: 1.15,
        })
      );
      structuralMaterials.push(doorFrameMat);

      const topRail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.02, frameThick, frameDepth)),
        doorFrameMat
      );
      topRail.position.set(0, H - headerH - frameThick / 2, doorZ);
      addArchitecturalEdges(topRail, 0x0284c7, 0.55, edgeMaterials, geometriesToDispose);
      unitGroup.add(topRail);

      const bottomRail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.02, frameThick, frameDepth)),
        doorFrameMat
      );
      bottomRail.position.set(0, plinthH + frameThick / 2, doorZ);
      addArchitecturalEdges(bottomRail, 0x0284c7, 0.55, edgeMaterials, geometriesToDispose);
      unitGroup.add(bottomRail);

      const stileH = carcassH - frameThick * 2;
      const stileGeo = trackGeo(new THREE.BoxGeometry(frameThick, stileH, frameDepth));

      const leftDoorStile = new THREE.Mesh(stileGeo, doorFrameMat);
      leftDoorStile.position.set(-W / 2 + frameThick / 2 + 0.01, carcassCenterY, doorZ);
      addArchitecturalEdges(leftDoorStile, 0x0284c7, 0.55, edgeMaterials, geometriesToDispose);
      unitGroup.add(leftDoorStile);

      const rightDoorStile = new THREE.Mesh(stileGeo, doorFrameMat);
      rightDoorStile.position.set(W / 2 - frameThick / 2 - 0.01, carcassCenterY, doorZ);
      addArchitecturalEdges(rightDoorStile, 0x0284c7, 0.55, edgeMaterials, geometriesToDispose);
      unitGroup.add(rightDoorStile);

      // Translucent glazed medical glass door pane with soft RoomEnvironment reflections
      const doorGlassMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: isDark ? 0xbae6fd : 0xe0f2fe,
          roughness: 0.05,
          metalness: 0.12,
          reflectivity: 0.95,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          envMapIntensity: isDark ? 1.45 : 1.65,
          transparent: true,
          opacity: isDark ? 0.17 : 0.2,
          depthWrite: false,
        })
      );
      structuralMaterials.push(doorGlassMat);

      const doorGlassPane = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(W - frameThick * 2 - 0.02, stileH)),
        doorGlassMat
      );
      doorGlassPane.position.set(0, carcassCenterY, doorZ + 0.004);
      doorGlassPane.renderOrder = 3;
      unitGroup.add(doorGlassPane);

      // Tall vertical brushed-chrome refrigerator pull handle on right stile
      const fridgeHandleBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.026, 0.56, 0.024)),
        handleMat
      );
      fridgeHandleBar.position.set(W / 2 - frameThick / 2 - 0.01, carcassCenterY + 0.08, doorZ + 0.044);
      unitGroup.add(fridgeHandleBar);

      const fridgeHandleStandoffGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.024, 0.032));
      const topStandoff = new THREE.Mesh(fridgeHandleStandoffGeo, handleMat);
      topStandoff.position.set(W / 2 - frameThick / 2 - 0.01, carcassCenterY + 0.31, doorZ + 0.024);
      unitGroup.add(topStandoff);

      const botStandoff = new THREE.Mesh(fridgeHandleStandoffGeo, handleMat);
      botStandoff.position.set(W / 2 - frameThick / 2 - 0.01, carcassCenterY - 0.15, doorZ + 0.024);
      unitGroup.add(botStandoff);
    } else {
      // -----------------------------------------------------------------------
      // CASE B, C, D: Shelving / Drawer Cabinets (Back blocks, Parapharmacy, 5 Placards)
      // -----------------------------------------------------------------------
      const plinthH = 0.1;
      const headerH = 0.2;
      const sideThickness = 0.055;
      const backThickness = 0.04;

      // 1. Recessed plinth base
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - 0.04, plinthH, D - 0.06)),
        plinthMat
      );
      plinth.position.set(0, plinthH / 2, -0.02);
      plinth.castShadow = enableShadows;
      plinth.receiveShadow = enableShadows;
      unitGroup.add(plinth);

      // 2. Outer Carcass (Left side, Right side, Back panel)
      const carcassH = H - plinthH - headerH;
      const carcassCenterY = plinthH + carcassH / 2;

      const sideGeo = trackGeo(new THREE.BoxGeometry(sideThickness, carcassH, D));
      const leftSide = new THREE.Mesh(sideGeo, bodyMat);
      leftSide.position.set(-W / 2 + sideThickness / 2, carcassCenterY, 0);
      leftSide.castShadow = enableShadows;
      leftSide.receiveShadow = enableShadows;
      addArchitecturalEdges(leftSide, edgeColorHex, 0.5, edgeMaterials, geometriesToDispose);
      unitGroup.add(leftSide);

      const rightSide = new THREE.Mesh(sideGeo, bodyMat);
      rightSide.position.set(W / 2 - sideThickness / 2, carcassCenterY, 0);
      rightSide.castShadow = enableShadows;
      rightSide.receiveShadow = enableShadows;
      addArchitecturalEdges(rightSide, edgeColorHex, 0.5, edgeMaterials, geometriesToDispose);
      unitGroup.add(rightSide);

      const backPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(W - sideThickness * 2, carcassH, backThickness)),
        innerBackMat
      );
      backPanel.position.set(0, carcassCenterY, -D / 2 + backThickness / 2);
      backPanel.castShadow = enableShadows;
      backPanel.receiveShadow = enableShadows;
      addArchitecturalEdges(backPanel, edgeColorHex, 0.4, edgeMaterials, geometriesToDispose);
      unitGroup.add(backPanel);

      // 3. Top Colored Zone Cornice / Header with Nameplate
      const headerTex = trackTex(
        createUnitHeaderTexture(unit.name, linkedZoneName, zoneHex, maxAnisotropy)
      );
      const headerLabelMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: headerTex,
          color: 0xffffff,
          roughness: 0.42,
          metalness: 0.05,
        })
      );
      structuralMaterials.push(headerLabelMat);

      const headerGeo = trackGeo(new THREE.BoxGeometry(W + 0.04, headerH, D + 0.04));
      const headerMesh = new THREE.Mesh(headerGeo, [
        accentMat,
        accentMat,
        headerLabelMat, // Top face readable from Top / Global view!
        accentMat,
        headerLabelMat, // Front face (+Z) readable in aisle / front view!
        accentMat,
      ]);
      headerMesh.position.set(0, H - headerH / 2, 0);
      headerMesh.castShadow = enableShadows;
      headerMesh.receiveShadow = enableShadows;
      addArchitecturalEdges(headerMesh, 0x0f172a, 0.35, edgeMaterials, geometriesToDispose);
      unitGroup.add(headerMesh);

      const innerW = W - sideThickness * 2;
      const innerD = D - backThickness;

      // 4. Bottom Apple-Green Drawers Section (Back blocks: 2 drawers, Parapharmacy: 4 or 5 drawers)
      const hasDrawers = unit.drawersCount > 0;
      const drawersSectionH = hasDrawers ? 0.56 : 0;

      if (hasDrawers) {
        const drawerGap = 0.03;
        const drawerW = (innerW - drawerGap * (unit.drawersCount + 1)) / unit.drawersCount;
        const drawerH = drawersSectionH - 0.055;
        const drawerY = plinthH + drawersSectionH / 2;

        // Recessed dark reveal backing behind bottom drawers for crisp shadow seams
        const drawerBackCore = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW - 0.008, drawersSectionH - 0.012, innerD - 0.04)),
          darkRevealMat
        );
        drawerBackCore.position.set(0, drawerY, backThickness / 2 - 0.01);
        unitGroup.add(drawerBackCore);

        // White divider plateau ledge directly above the green drawers (forms Niveau 1 Plateau bas)
        const ledge = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW, 0.045, D + 0.03)),
          bodyMat
        );
        ledge.position.set(0, plinthH + drawersSectionH + 0.0225, 0.015);
        ledge.castShadow = enableShadows;
        ledge.receiveShadow = enableShadows;
        addArchitecturalEdges(ledge, edgeColorHex, 0.68, edgeMaterials, geometriesToDispose);
        unitGroup.add(ledge);

        for (let d = 0; d < unit.drawersCount; d++) {
          const drawerIdx = d + 1;
          const key = makeCompartmentKey(unit.id, 'drawer', drawerIdx);
          const medCount = medsDensityByCompartment[key]?.total ?? 0;
          const hasMeds = medCount > 0;
          const dx = -innerW / 2 + drawerGap + drawerW / 2 + d * (drawerW + drawerGap);

          // Apple-green satin drawer fronts (#8BC34A / #7CB342)
          const baseCol = new THREE.Color(
            hasMeds ? appleGreenPopulatedHex : appleGreenIdleHex
          );

          const drawerMat = trackMat(
            new THREE.MeshPhysicalMaterial({
              color: baseCol,
              roughness: 0.3,
              metalness: 0.05,
              clearcoat: 0.36,
              clearcoatRoughness: 0.26,
            })
          );

          const drawerMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(drawerW, drawerH, innerD - 0.015)),
            drawerMat
          );
          drawerMesh.position.set(dx, drawerY, backThickness / 2 + 0.014);
          drawerMesh.castShadow = enableShadows;
          drawerMesh.receiveShadow = enableShadows;
          addArchitecturalEdges(
            drawerMesh,
            isDark ? 0x1a2e05 : 0x2f4b0c,
            0.78,
            edgeMaterials,
            geometriesToDispose
          );
          unitGroup.add(drawerMesh);

          // Chromed metallic horizontal drawer pull handle with standoffs
          const handleScaleX = Math.min(1.05, (drawerW * 0.52) / 0.28);
          const handle = createChromeHandle(handleScaleX, handleMat, 1);
          handle.position.set(dx, drawerY + drawerH * 0.24, D / 2 + 0.008);
          unitGroup.add(handle);

          // Drawer number badge (T1..T5)
          const badgeTex = trackTex(createNumberBadgeTexture(`T${drawerIdx}`, '#3F6212', maxAnisotropy));
          const badgeMat = trackMat(
            new THREE.MeshStandardMaterial({
              map: badgeTex,
              color: 0xffffff,
              roughness: 0.45,
            })
          );
          structuralMaterials.push(badgeMat);
          const badgeW = Math.min(0.28, drawerW * 0.46);
          const badgeMesh = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(badgeW, badgeW * 0.4)),
            badgeMat
          );
          badgeMesh.position.set(dx, drawerY - drawerH * 0.14, D / 2 + 0.02);
          unitGroup.add(badgeMesh);

          registerCompartment({
            compartmentType: 'drawer',
            compartmentIndex: drawerIdx,
            visualMaterial: drawerMat,
            baseColor: baseCol,
            baseOpacity: 1.0,
            baseTransparent: false,
            baseDepthWrite: true,
            hitSize: [drawerW + drawerGap * 0.9, drawersSectionH, innerD + 0.1],
            hitPos: [dx, drawerY, backThickness / 2 + 0.04],
            frameSize: [drawerW + 0.036, drawerH + 0.036, innerD + 0.04],
            framePos: [dx, drawerY, backThickness / 2 + 0.014],
            slotWidth: drawerW,
            slotHeight: drawerH,
            slotDepth: innerD,
            supportTopY: drawerY + drawerH * 0.24,
            frontZ: D / 2 + 0.022,
            focusDistance: 1.75,
            hasMeds,
          });
        }
      }

      // 5. Upper Shelves Section
      //    - For Parapharmacy & Back Blocks (`isGlassShelfCab`):
      //      6 levels BOTTOM-to-TOP: Niveau 1 (Plateau bas white deck) + Étagères 2..6 (5 blue-tinted translucent glass shelves)
      //    - For Tall Aisle Placards (`aisle_cabinet`):
      //      6 or 7 white shelves numbered TOP-to-BOTTOM (Étagère 1..6/7)
      const shelvesCount = Math.max(0, unit.shelvesCount);
      if (shelvesCount > 0) {
        const shelvesStartY = plinthH + (hasDrawers ? drawersSectionH + 0.045 : 0.02);
        const shelvesEndY = H - headerH - 0.02;
        const totalShelvesH = shelvesEndY - shelvesStartY;
        const shelfSlotH = totalShelvesH / shelvesCount;

        // Blue-tinted translucent architectural glass material catching RoomEnvironment studio sheen
        const glassMat = usesGlassShelves
          ? trackMat(
              new THREE.MeshPhysicalMaterial({
                color: isDark ? 0x7dd3fc : 0xbae6fd,
                roughness: 0.05,
                metalness: 0.12,
                reflectivity: 0.95,
                clearcoat: 1.0,
                clearcoatRoughness: 0.04,
                envMapIntensity: isDark ? 1.4 : 1.65,
                transparent: true,
                opacity: isDark ? 0.38 : 0.46,
                depthWrite: false,
              })
            )
          : null;
        if (glassMat) structuralMaterials.push(glassMat);

        // Bright glossy polished cyan-ice front glass edge for sharp shelf legibility
        const glassEdgeMat = usesGlassShelves
          ? trackMat(
              new THREE.MeshPhysicalMaterial({
                color: isDark ? 0x38bdf8 : 0x38bdf8,
                emissive: new THREE.Color(0x0284c7),
                emissiveIntensity: isDark ? 0.28 : 0.16,
                roughness: 0.06,
                metalness: 0.28,
                clearcoat: 1.0,
                envMapIntensity: 1.4,
                transparent: true,
                opacity: 0.92,
                depthWrite: false,
              })
            )
          : null;
        if (glassEdgeMat) structuralMaterials.push(glassEdgeMat);

        if (isGridCab) {
          // Grid Cabinets:
          // - 9×4 placards (36 clickable cells): 3 internal vertical dividers + 9 top-to-bottom shelves
          // - 7×4 Collyres rear block (`arriere-gauche-arriere`, 28 clickable cells):
          //   open glass shelves 1..6 + white bottom plateau 7, WITHOUT opaque vertical dividers
          // Columns 1..4 ordered LEFT-TO-RIGHT when facing the cabinet (-X = Col 1 .. +X = Col 4)
          const dividerThick = isGlassGridCab ? 0 : 0.026;
          const colCount = GRID_9X4_COLUMNS;
          const colWidth = (innerW - (colCount - 1) * dividerThick) / colCount;
          const colStep = colWidth + dividerThick;
          if (!isGlassGridCab) {
            const dividerGeo = trackGeo(
              new THREE.BoxGeometry(dividerThick, totalShelvesH, innerD + 0.006)
            );
            for (const mx of [-colStep, 0, colStep]) {
              const divider = new THREE.Mesh(dividerGeo, bodyMat);
              divider.position.set(mx, shelvesStartY + totalShelvesH / 2, backThickness / 2 - 0.002);
              divider.castShadow = enableShadows;
              divider.receiveShadow = enableShadows;
              addArchitecturalEdges(
                divider,
                edgeColorHex,
                0.56,
                edgeMaterials,
                geometriesToDispose
              );
              unitGroup.add(divider);
            }
          }

          // Numeric column markers 1..4 along top cornice lower edge (1 left -> 4 right)
          for (let colIdx = 1; colIdx <= colCount; colIdx++) {
            const colX = (colIdx - 2.5) * colStep;
            addSideLevelBadge(colIdx, colX, H - headerH + 0.012, D / 2 + 0.026);
          }

          const boardThickness = 0.022;
          for (let s = 0; s < shelvesCount; s++) {
            const shelfIdx = s + 1; // 1 = top shelf .. shelvesCount = bottom shelf (7 or 9)
            const slotTopY = shelvesEndY - s * shelfSlotH;
            const slotBottomY = slotTopY - shelfSlotH;
            const slotCenterY = (slotTopY + slotBottomY) / 2;
            const isFineGlassShelf = isGlassGridCab && shelfIdx < shelvesCount;
            const currentBoardThick = isFineGlassShelf
              ? 0.018
              : isGlassGridCab
              ? 0.028
              : boardThickness;

            let shelfHasAnyMed = false;
            for (let colIdx = 1; colIdx <= colCount; colIdx++) {
              const cellKey = makeCompartmentKey(unit.id, 'shelf', shelfIdx, colIdx);
              if ((medsDensityByCompartment[cellKey]?.total ?? 0) > 0) {
                shelfHasAnyMed = true;
                break;
              }
            }

            if (isFineGlassShelf && glassMat && glassEdgeMat) {
              // Shelves 1..6 on arriere-gauche-arriere: fine translucent glass board + cyan front glass rim
              const glassBoard = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW - 0.008, currentBoardThick, innerD)),
                glassMat
              );
              glassBoard.position.set(0, slotBottomY + currentBoardThick / 2, backThickness / 2);
              addArchitecturalEdges(
                glassBoard,
                0x38bdf8,
                0.55,
                edgeMaterials,
                geometriesToDispose
              );
              unitGroup.add(glassBoard);

              const glassRim = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW - 0.006, currentBoardThick + 0.005, 0.016)),
                glassEdgeMat
              );
              glassRim.position.set(0, slotBottomY + currentBoardThick / 2, D / 2 + 0.005);
              unitGroup.add(glassRim);
            } else {
              // Level 7 bottom white plateau on arriere-gauche-arriere (or all shelves on 9×4 placards)
              const board = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW, currentBoardThick, innerD)),
                bodyMat
              );
              board.position.set(0, slotBottomY + currentBoardThick / 2, backThickness / 2);
              board.castShadow = enableShadows;
              board.receiveShadow = enableShadows;
              addArchitecturalEdges(board, edgeColorHex, 0.58, edgeMaterials, geometriesToDispose);
              unitGroup.add(board);

              const lipMat = trackMat(
                new THREE.MeshStandardMaterial({
                  color: shelfHasAnyMed ? zoneColor : isDark ? 0x475569 : 0x94a3b8,
                  roughness: 0.4,
                  metalness: 0.12,
                })
              );
              structuralMaterials.push(lipMat);
              const lip = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW, currentBoardThick + 0.005, 0.018)),
                lipMat
              );
              lip.position.set(0, slotBottomY + currentBoardThick / 2, D / 2 + 0.006);
              unitGroup.add(lip);
            }

            // Numeric shelf markers 1..7 (or 1..9) along both outer vertical stiles (top -> bottom)
            addSideLevelBadge(shelfIdx, -W / 2 + sideThickness / 2, slotCenterY, D / 2 + 0.016);
            addSideLevelBadge(shelfIdx, W / 2 - sideThickness / 2, slotCenterY, D / 2 + 0.016);

            const bayH = Math.max(0.06, shelfSlotH - currentBoardThick - 0.012);
            const bayCenterY = slotCenterY + currentBoardThick * 0.25;

            for (let colIdx = 1; colIdx <= colCount; colIdx++) {
              const colX = (colIdx - 2.5) * colStep;
              const cellKey = makeCompartmentKey(unit.id, 'shelf', shelfIdx, colIdx);
              const cellCount = medsDensityByCompartment[cellKey]?.total ?? 0;
              const hasMeds = cellCount > 0;

              const baseCol = hasMeds
                ? zoneColor.clone().lerp(new THREE.Color(isDark ? 0x1e293b : 0xffffff), 0.72)
                : new THREE.Color(isDark ? 0x1e293b : isGlassGridCab ? 0xe0f2fe : 0xf1f5f9);
              const idleOpacity = isGlassGridCab
                ? hasMeds
                  ? isDark
                    ? 0.14
                    : 0.08
                  : 0.02
                : hasMeds
                ? 0.34
                : 0.12;

              const bayMat = trackMat(
                new THREE.MeshStandardMaterial({
                  color: baseCol,
                  roughness: 0.7,
                  metalness: 0.04,
                  transparent: true,
                  opacity: idleOpacity,
                  depthWrite: false,
                })
              );

              const bayMesh = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(colWidth - 0.022, bayH, innerD - 0.045)),
                bayMat
              );
              bayMesh.position.set(colX, bayCenterY, backThickness / 2 + 0.01);
              if (!isGlassGridCab) {
                addArchitecturalEdges(
                  bayMesh,
                  edgeColorHex,
                  0.28,
                  edgeMaterials,
                  geometriesToDispose
                );
              }
              unitGroup.add(bayMesh);

              registerCompartment({
                compartmentType: 'shelf',
                compartmentIndex: shelfIdx,
                colonne: colIdx,
                visualMaterial: bayMat,
                baseColor: baseCol,
                baseOpacity: idleOpacity,
                baseTransparent: true,
                baseDepthWrite: false,
                hitSize: [colWidth + dividerThick * 0.65, shelfSlotH, innerD + 0.12],
                hitPos: [colX, slotCenterY, backThickness / 2 + 0.04],
                frameSize: [colWidth + 0.008, shelfSlotH - 0.004, innerD + 0.045],
                framePos: [colX, slotCenterY + currentBoardThick * 0.16, backThickness / 2 + 0.01],
                slotWidth: colWidth - 0.028,
                slotHeight: bayH,
                slotDepth: innerD - 0.05,
                supportTopY: slotBottomY + currentBoardThick,
                frontZ: D / 2 - 0.12,
                focusDistance: unit.id === 'arriere-gauche-arriere' ? 1.45 : 1.58,
                hasMeds,
              });
            }
          }
        } else {
          // Subtle vertical structural mullions on standard tall aisle cabinets
          if (unit.type === 'aisle_cabinet') {
            const mullionGeo = trackGeo(new THREE.BoxGeometry(0.032, totalShelvesH, innerD * 0.85));
            for (const mx of [-innerW / 6, innerW / 6]) {
              const mullion = new THREE.Mesh(mullionGeo, bodyMat);
              mullion.position.set(mx, shelvesStartY + totalShelvesH / 2, backThickness / 2 - 0.02);
              addArchitecturalEdges(
                mullion,
                edgeColorHex,
                0.42,
                edgeMaterials,
                geometriesToDispose
              );
              unitGroup.add(mullion);
            }
          }

          for (let s = 0; s < shelvesCount; s++) {
            const shelfIdx = s + 1;
            const key = makeCompartmentKey(unit.id, 'shelf', shelfIdx);
            const medCount = medsDensityByCompartment[key]?.total ?? 0;
            const hasMeds = medCount > 0;

            if (isGlassShelfCab) {
              // BOTTOM-TO-TOP: s = 0 => Niveau 1 (Plateau bas), s = 1..5 => Étagères 2..6 (glass)
              const slotBottomY = shelvesStartY + s * shelfSlotH;
              const slotTopY = slotBottomY + shelfSlotH;
              const slotCenterY = (slotTopY + slotBottomY) / 2;
              const glassThickness = 0.02;
              const isBasePlateau = shelfIdx === 1;

              if (!isBasePlateau && glassMat && glassEdgeMat) {
                // Translucent blue-tinted glass shelf board
                const glassBoard = new THREE.Mesh(
                  trackGeo(new THREE.BoxGeometry(innerW - 0.01, glassThickness, innerD)),
                  glassMat
                );
                glassBoard.position.set(0, slotBottomY + glassThickness / 2, backThickness / 2);
                addArchitecturalEdges(
                  glassBoard,
                  0x38bdf8,
                  0.55,
                  edgeMaterials,
                  geometriesToDispose
                );
                unitGroup.add(glassBoard);

                // Polished bright cyan front glass tranche/rim
                const glassRim = new THREE.Mesh(
                  trackGeo(new THREE.BoxGeometry(innerW - 0.008, glassThickness + 0.006, 0.018)),
                  glassEdgeMat
                );
                glassRim.position.set(0, slotBottomY + glassThickness / 2, D / 2 + 0.005);
                unitGroup.add(glassRim);
              }

              // Airy interactive highlight bay volume (transparent when idle so glass shelves stay crystal clear)
              const idleCol = hasMeds
                ? zoneColor.clone().lerp(new THREE.Color(isDark ? 0x1e293b : 0xffffff), 0.68)
                : new THREE.Color(isDark ? 0x334155 : 0xe0f2fe);
              const idleOpacity = hasMeds ? (isDark ? 0.22 : 0.14) : 0.04;

              const bayMat = trackMat(
                new THREE.MeshStandardMaterial({
                  color: idleCol,
                  roughness: 0.6,
                  metalness: 0.04,
                  transparent: true,
                  opacity: idleOpacity,
                  depthWrite: false,
                })
              );

              const floorOffset = isBasePlateau ? 0.004 : glassThickness + 0.004;
              const bayH = Math.max(0.08, shelfSlotH - floorOffset - 0.012);
              const bayCenterY = slotBottomY + floorOffset + bayH / 2;

              const bayMesh = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW - 0.04, bayH, innerD - 0.04)),
                bayMat
              );
              bayMesh.position.set(0, bayCenterY, backThickness / 2 + 0.01);
              unitGroup.add(bayMesh);

              // Discreet shelf level number on both outer stiles (revealed when zoomed in)
              addSideLevelBadge(shelfIdx, -W / 2 + sideThickness / 2, slotCenterY, D / 2 + 0.014);
              addSideLevelBadge(shelfIdx, W / 2 - sideThickness / 2, slotCenterY, D / 2 + 0.014);

              registerCompartment({
                compartmentType: 'shelf',
                compartmentIndex: shelfIdx,
                visualMaterial: bayMat,
                baseColor: idleCol,
                baseOpacity: idleOpacity,
                baseTransparent: true,
                baseDepthWrite: false,
                // Full useful compartment hitbox (covers glass board + entire open box space + slight front lip)
                hitSize: [innerW + 0.02, shelfSlotH, innerD + 0.1],
                hitPos: [0, slotCenterY, backThickness / 2 + 0.04],
                frameSize: [innerW + 0.025, shelfSlotH + 0.01, innerD + 0.05],
                framePos: [0, slotCenterY, backThickness / 2 + 0.01],
                slotWidth: innerW - 0.06,
                slotHeight: bayH,
                slotDepth: innerD - 0.06,
                supportTopY: slotBottomY + (isBasePlateau ? 0.002 : glassThickness),
                frontZ: D / 2 - 0.13,
                focusDistance: unit.type === 'parapharmacy' ? 2.15 : 1.85,
                hasMeds,
              });
            } else {
              // Standard Tall Aisle Placards: TOP-TO-BOTTOM (Étagère 1 top .. Étagère 6/7 bottom)
              const boardThickness = 0.03;
              const slotTopY = shelvesEndY - s * shelfSlotH;
              const slotBottomY = slotTopY - shelfSlotH;
              const slotCenterY = (slotTopY + slotBottomY) / 2;

              const board = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW, boardThickness, innerD)),
                bodyMat
              );
              board.position.set(0, slotBottomY + boardThickness / 2, backThickness / 2);
              board.castShadow = enableShadows;
              board.receiveShadow = enableShadows;
              addArchitecturalEdges(
                board,
                edgeColorHex,
                0.58,
                edgeMaterials,
                geometriesToDispose
              );
              unitGroup.add(board);

              const lipMat = trackMat(
                new THREE.MeshStandardMaterial({
                  color: hasMeds ? zoneColor : isDark ? 0x475569 : 0x94a3b8,
                  roughness: 0.4,
                  metalness: 0.12,
                })
              );
              structuralMaterials.push(lipMat);
              const lip = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW, boardThickness + 0.006, 0.02)),
                lipMat
              );
              lip.position.set(0, slotBottomY + boardThickness / 2, D / 2 + 0.007);
              unitGroup.add(lip);

              const baseCol = hasMeds
                ? zoneColor.clone().lerp(new THREE.Color(isDark ? 0x1e293b : 0xffffff), 0.72)
                : new THREE.Color(isDark ? 0x1e293b : 0xf1f5f9);
              const idleOpacity = hasMeds ? 0.34 : 0.14;

              const bayMat = trackMat(
                new THREE.MeshStandardMaterial({
                  color: baseCol,
                  roughness: 0.7,
                  metalness: 0.04,
                  transparent: true,
                  opacity: idleOpacity,
                  depthWrite: false,
                })
              );

              const bayH = Math.max(0.08, shelfSlotH - boardThickness - 0.015);
              const bayMesh = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW - 0.04, bayH, innerD - 0.05)),
                bayMat
              );
              bayMesh.position.set(0, slotCenterY + boardThickness * 0.35, backThickness / 2 + 0.01);
              addArchitecturalEdges(bayMesh, edgeColorHex, 0.3, edgeMaterials, geometriesToDispose);
              unitGroup.add(bayMesh);

              // Discreet shelf level number on both outer vertical stiles (revealed when zoomed in)
              addSideLevelBadge(shelfIdx, -W / 2 + sideThickness / 2, slotCenterY, D / 2 + 0.014);
              addSideLevelBadge(shelfIdx, W / 2 - sideThickness / 2, slotCenterY, D / 2 + 0.014);

              registerCompartment({
                compartmentType: 'shelf',
                compartmentIndex: shelfIdx,
                visualMaterial: bayMat,
                baseColor: baseCol,
                baseOpacity: idleOpacity,
                baseTransparent: true,
                baseDepthWrite: false,
                hitSize: [innerW + 0.02, shelfSlotH, innerD + 0.1],
                hitPos: [0, slotCenterY, backThickness / 2 + 0.04],
                frameSize: [innerW + 0.025, shelfSlotH + 0.012, innerD + 0.05],
                framePos: [0, slotCenterY + boardThickness * 0.2, backThickness / 2 + 0.01],
                slotWidth: innerW - 0.06,
                slotHeight: bayH,
                slotDepth: innerD - 0.06,
                supportTopY: slotBottomY + boardThickness,
                frontZ: D / 2 - 0.13,
                focusDistance: 1.9,
                hasMeds,
              });
            }
          }
        }
      }
    }

    // Compute world bounding box of the furniture unit for fast smart-camera occlusion checks
    const absCos = Math.abs(Math.cos(unit.rotationY));
    const absSin = Math.abs(Math.sin(unit.rotationY));
    const halfWorldX = (W * absCos + D * absSin) * 0.5;
    const halfWorldZ = (W * absSin + D * absCos) * 0.5;
    const worldBox = new THREE.Box3(
      new THREE.Vector3(
        unit.position.x - halfWorldX,
        unit.position.y,
        unit.position.z - halfWorldZ
      ),
      new THREE.Vector3(
        unit.position.x + halfWorldX,
        unit.position.y + H,
        unit.position.z + halfWorldZ
      )
    );

    // Record native opacity/transparent/depthWrite on structuralMaterials so glass panes restore accurately
    for (const mat of structuralMaterials) {
      if (mat.userData.origOpacity === undefined) {
        mat.userData.origOpacity = mat.opacity;
        mat.userData.origTransparent = mat.transparent;
        mat.userData.origDepthWrite = mat.depthWrite;
      }
    }

    root.add(unitGroup);
    unitGroup.updateMatrixWorld(true);
    unitsById.set(unit.id, {
      unitId: unit.id,
      aisle: unit.aisle,
      group: unitGroup,
      worldCenter: new THREE.Vector3(unit.position.x, unit.dimensions.height * 0.5, unit.position.z),
      worldBox,
      rotationY: unit.rotationY,
      structuralMaterials,
      edgeMaterials,
      contactShadowMaterial: contactShadowMat,
      levelBadgeMaterials,
      levelBadgeGroup: levelBadgeMaterials.length > 0 ? levelBadgeGroup : null,
      compartments,
      currentOpacity: 1,
      targetOpacity: 1,
      isCameraOccluded: false,
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Single InstancedMesh Medication Carton Populator (1 draw call, 1000+ meds)
  // ---------------------------------------------------------------------------
  let lastHiddenKey = '';

  const updateMedicationBoxes = (
    densityByCompartment: Record<string, CompartmentMedDensity>
  ) => {
    // First pass: calculate total desired boxes across all compartments so 1000+ meds
    // scale cleanly inside MAX_MED_BOX_INSTANCES without truncating any shelf.
    const shelfPlans: Array<{
      comp: BuiltCompartment;
      unit: BuiltFurnitureUnit;
      counts: [number, number, number]; // [gauche, milieu, droite] or [0, cellTotal, 0] for grid cells
      isGridCell: boolean;
    }> = [];
    const drawerPlans: Array<{
      comp: BuiltCompartment;
      unit: BuiltFurnitureUnit;
      chipCount: number;
    }> = [];

    let totalDesired = 0;

    for (const comp of compartmentsByKey.values()) {
      const unit = unitsById.get(comp.unitId);
      if (!unit) continue;
      const density = densityByCompartment[comp.key];
      const total = density?.total ?? 0;
      const hasMeds = total > 0;
      const isGridCell = comp.colonne !== undefined;

      // Keep compartment idle tint in sync when meds are added/moved live
      if (comp.hasMeds !== hasMeds) {
        comp.hasMeds = hasMeds;
        if (comp.compartmentType === 'shelf') {
          const isGlass =
            !isGridCell &&
            (comp.unitType === 'parapharmacy' || comp.unitType === 'back_block');
          const isFridge = comp.unitType === 'fridge';
          const isTableaux = comp.unitType === 'tableaux_cabinet';
          if (isFridge) {
            comp.baseColor.copy(
              hasMeds
                ? new THREE.Color(0x0ea5e9).lerp(
                    new THREE.Color(isDark ? 0x0f172a : 0xffffff),
                    0.64
                  )
                : new THREE.Color(isDark ? 0x0c4a6e : 0xe0f2fe)
            );
            comp.baseOpacity = hasMeds ? (isDark ? 0.28 : 0.18) : 0.07;
          } else if (isTableaux) {
            comp.baseColor.copy(
              hasMeds
                ? new THREE.Color(0xdc2626).lerp(
                    new THREE.Color(isDark ? 0x1e293b : 0xffffff),
                    0.74
                  )
                : new THREE.Color(isDark ? 0x261d24 : 0xfef2f2)
            );
            comp.baseOpacity = hasMeds ? 0.34 : 0.14;
          } else if (isGlass) {
            comp.baseColor.copy(
              hasMeds
                ? new THREE.Color(comp.zoneColorHex).lerp(
                    new THREE.Color(isDark ? 0x1e293b : 0xffffff),
                    0.68
                  )
                : new THREE.Color(isDark ? 0x334155 : 0xe0f2fe)
            );
            comp.baseOpacity = hasMeds ? (isDark ? 0.22 : 0.14) : 0.04;
          } else {
            comp.baseColor.copy(
              hasMeds
                ? new THREE.Color(comp.zoneColorHex).lerp(
                    new THREE.Color(isDark ? 0x1e293b : 0xffffff),
                    0.72
                  )
                : new THREE.Color(isDark ? 0x1e293b : 0xf1f5f9)
            );
            comp.baseOpacity = hasMeds ? 0.34 : isGridCell ? 0.12 : 0.14;
          }
          comp.visualMaterial.color.copy(comp.baseColor);
          comp.visualMaterial.opacity = comp.baseOpacity;
        } else {
          const nextHex = hasMeds
            ? isDark
              ? 0x558b2f
              : 0x7cb342
            : isDark
            ? 0x689f38
            : 0x8bc34a;
          comp.baseColor.setHex(nextHex);
          comp.visualMaterial.color.copy(comp.baseColor);
        }
      }

      if (!hasMeds) continue;

      if (comp.compartmentType === 'shelf') {
        if (isGridCell) {
          const usableCellW = Math.max(0.24, comp.slotWidth - 0.04);
          const maxPerRow = Math.max(2, Math.floor(usableCellW / 0.125));
          const maxPerCell = maxPerRow * 2;
          const plannedCell = Math.min(maxPerCell, Math.max(2, Math.round(total * 1.35)));
          totalDesired += plannedCell;
          shelfPlans.push({ comp, unit, counts: [0, plannedCell, 0], isGridCell: true });
        } else {
          const thirdWidth = Math.max(0.28, comp.slotWidth / 3 - 0.06);
          const maxPerRowPerThird = Math.max(2, Math.floor(thirdWidth / 0.135));
          const maxPerThird = maxPerRowPerThird * 2; // front + back row for dense shelves (30–80 meds)

          const rawCounts: [number, number, number] = [
            density.gauche,
            density.milieu,
            density.droite,
          ];
          // Map real medication count in each section to visible box count (min 2 boxes if >= 1 med)
          const planned: [number, number, number] = [
            rawCounts[0] > 0 ? Math.min(maxPerThird, Math.max(2, Math.round(rawCounts[0] * 1.15))) : 0,
            rawCounts[1] > 0 ? Math.min(maxPerThird, Math.max(2, Math.round(rawCounts[1] * 1.15))) : 0,
            rawCounts[2] > 0 ? Math.min(maxPerThird, Math.max(2, Math.round(rawCounts[2] * 1.15))) : 0,
          ];
          totalDesired += planned[0] + planned[1] + planned[2];
          shelfPlans.push({ comp, unit, counts: planned, isGridCell: false });
        }
      } else {
        const chipCount = comp.compartmentType === 'unit' ? Math.min(3, total) : 1;
        totalDesired += chipCount;
        drawerPlans.push({ comp, unit, chipCount });
      }
    }

    const scaleRatio =
      totalDesired > MAX_MED_BOX_INSTANCES
        ? MAX_MED_BOX_INSTANCES / totalDesired
        : 1;

    let idx = 0;
    const sections: Array<'gauche' | 'milieu' | 'droite'> = ['gauche', 'milieu', 'droite'];

    // Write shelf & grid-cell cartons
    for (const plan of shelfPlans) {
      const { comp, unit, counts, isGridCell } = plan;
      const unitGroup = unit.group;
      scratchBaseZoneCol.set(comp.zoneColorHex);
      const thirdSpan = isGridCell ? comp.slotWidth : comp.slotWidth / 3;
      const usableBandW = isGridCell
        ? Math.max(0.22, comp.slotWidth - 0.04)
        : Math.max(0.24, thirdSpan - 0.08);
      const maxFrontRow = Math.max(2, Math.floor(usableBandW / (isGridCell ? 0.125 : 0.135)));
      const maxBoxH = Math.max(0.058, comp.slotHeight * 0.66);

      for (let sIdx = 0; sIdx < 3; sIdx++) {
        const rawTarget = counts[sIdx];
        if (rawTarget <= 0) continue;
        const boxCount = Math.max(1, Math.floor(rawTarget * scaleRatio));
        const sectionKey = sections[sIdx];
        const bandCenterX = isGridCell
          ? comp.localCenter.x
          : comp.slotWidth * getShelfSectionOffsetRatio(sectionKey);

        for (let b = 0; b < boxCount && idx < MAX_MED_BOX_INSTANCES; b++) {
          const row = b < maxFrontRow ? 0 : 1;
          const colInRow = row === 0 ? b : b - maxFrontRow;
          const countInThisRow =
            row === 0
              ? Math.min(boxCount, maxFrontRow)
              : Math.min(boxCount - maxFrontRow, maxFrontRow);

          const hash =
            (comp.compartmentIndex * 31 + (comp.colonne ?? 1) * 13 + sIdx * 17 + b * 23) % 100;
          const boxW = Math.min(
            usableBandW / Math.max(1, countInThisRow) - 0.012,
            (isGridCell ? 0.095 : 0.105) + (hash % 4) * 0.012
          );
          const clampedBoxW = Math.max(0.06, boxW);
          const boxH = Math.min(maxBoxH, (isGridCell ? 0.066 : 0.078) + ((hash * 7) % 5) * 0.013);
          const boxD = Math.min(comp.slotDepth * 0.36, 0.088 + (hash % 3) * 0.012);

          const rowSpan = Math.min(
            usableBandW - clampedBoxW,
            Math.max(0, (countInThisRow - 1) * (clampedBoxW + 0.024))
          );
          const localX =
            bandCenterX +
            (countInThisRow <= 1
              ? 0
              : -rowSpan / 2 + (colInRow / (countInThisRow - 1)) * rowSpan);
          const localY = comp.supportTopY + boxH / 2 + 0.002;
          const localZ =
            row === 0
              ? comp.frontZ + ((hash % 3) - 1) * 0.012
              : comp.frontZ - Math.min(0.14, comp.slotDepth * 0.38);

          scratchLocalPos.set(localX, localY, localZ);
          scratchWorldPos.copy(scratchLocalPos).applyMatrix4(unitGroup.matrixWorld);

          scratchDummy.position.copy(scratchWorldPos);
          scratchDummy.rotation.set(0, unit.rotationY + ((hash % 5) - 2) * 0.035, 0);
          scratchDummy.scale.set(clampedBoxW, boxH, boxD);
          scratchDummy.updateMatrix();

          medBoxesMesh.setMatrixAt(idx, scratchDummy.matrix);
          scratchDummy.matrix.toArray(instanceBaseMatrices, idx * 16);
          instanceUnitIds[idx] = unit.unitId;

          // Subtle 3-tone variation coherently derived from the unit's zone color
          const tone = (b + sIdx) % 3;
          scratchColor.copy(scratchBaseZoneCol);
          if (tone === 1) {
            scratchColor.lerp(scratchWhite, 0.28);
          } else if (tone === 2) {
            scratchColor.lerp(scratchSlate, 0.18);
          }
          medBoxesMesh.setColorAt(idx, scratchColor);
          idx += 1;
        }
      }
    }

    // Write sleek drawer indicator cartons flush on drawer faces inside the SAME InstancedMesh
    for (const plan of drawerPlans) {
      const { comp, unit, chipCount } = plan;
      const unitGroup = unit.group;
      scratchBaseZoneCol.set(
        comp.compartmentType === 'unit' ? '#047857' : comp.zoneColorHex
      );

      for (let c = 0; c < chipCount && idx < MAX_MED_BOX_INSTANCES; c++) {
        const localX =
          comp.compartmentType === 'unit'
            ? comp.localCenter.x + comp.slotWidth * 0.28 - c * 0.09
            : comp.localCenter.x + comp.slotWidth * 0.28;
        const localY =
          comp.compartmentType === 'unit'
            ? comp.supportTopY
            : comp.supportTopY;
        const localZ = comp.frontZ;

        scratchLocalPos.set(localX, localY, localZ);
        scratchWorldPos.copy(scratchLocalPos).applyMatrix4(unitGroup.matrixWorld);

        scratchDummy.position.copy(scratchWorldPos);
        scratchDummy.rotation.set(0, unit.rotationY, 0);
        scratchDummy.scale.set(0.075, 0.042, 0.016);
        scratchDummy.updateMatrix();

        medBoxesMesh.setMatrixAt(idx, scratchDummy.matrix);
        scratchDummy.matrix.toArray(instanceBaseMatrices, idx * 16);
        instanceUnitIds[idx] = unit.unitId;
        medBoxesMesh.setColorAt(idx, scratchBaseZoneCol);
        idx += 1;
      }
    }

    activeInstanceCount = idx;
    lastHiddenKey = '';
    medBoxesMesh.count = activeInstanceCount;
    medBoxesMesh.instanceMatrix.needsUpdate = true;
    if (medBoxesMesh.instanceColor) {
      medBoxesMesh.instanceColor.needsUpdate = true;
    }
  };

  const syncInstancedBoxVisibility = (hiddenUnitIds: Set<string> | null) => {
    const nextKey =
      !hiddenUnitIds || hiddenUnitIds.size === 0
        ? ''
        : Array.from(hiddenUnitIds).sort().join(',');
    if (nextKey === lastHiddenKey) return;
    lastHiddenKey = nextKey;

    for (let i = 0; i < activeInstanceCount; i++) {
      const uid = instanceUnitIds[i];
      if (hiddenUnitIds && hiddenUnitIds.has(uid)) {
        medBoxesMesh.setMatrixAt(i, scratchZeroMat4);
      } else {
        scratchMat4.fromArray(instanceBaseMatrices, i * 16);
        medBoxesMesh.setMatrixAt(i, scratchMat4);
      }
    }
    medBoxesMesh.instanceMatrix.needsUpdate = true;
  };

  // Populate initial cartons in 1 single draw call
  updateMedicationBoxes(medsDensityByCompartment);

  const dispose = () => {
    for (const g of geometriesToDispose) g.dispose();
    for (const m of materialsToDispose) m.dispose();
    for (const t of texturesToDispose) t.dispose();
  };

  return {
    root,
    unitsById,
    compartmentsByKey,
    interactables,
    smartWalls,
    medBoxesMesh,
    updateMedicationBoxes,
    syncInstancedBoxVisibility,
    dispose,
  };
}

export interface GuidancePathVisuals {
  group: THREE.Group;
  update: (elapsedSec: number) => void;
  dispose: () => void;
}

function createFloorChevronTexture(
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.clearRect(0, 0, 256, 128);

  // Soft translucent base corridor glow
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 128);
  bgGrad.addColorStop(0, 'rgba(6, 182, 212, 0.0)');
  bgGrad.addColorStop(0.2, isDark ? 'rgba(16, 185, 129, 0.28)' : 'rgba(5, 150, 105, 0.22)');
  bgGrad.addColorStop(0.5, isDark ? 'rgba(34, 211, 238, 0.42)' : 'rgba(6, 182, 212, 0.30)');
  bgGrad.addColorStop(0.8, isDark ? 'rgba(16, 185, 129, 0.28)' : 'rgba(5, 150, 105, 0.22)');
  bgGrad.addColorStop(1, 'rgba(6, 182, 212, 0.0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 256, 128);

  // Draw 2 crisp forward-pointing chevrons across 256px logical tile width
  const drawChevron = (offsetX: number, alpha: number) => {
    ctx.beginPath();
    ctx.moveTo(offsetX + 18, 22);
    ctx.lineTo(offsetX + 76, 64);
    ctx.lineTo(offsetX + 18, 106);
    ctx.lineTo(offsetX + 46, 106);
    ctx.lineTo(offsetX + 106, 64);
    ctx.lineTo(offsetX + 46, 22);
    ctx.closePath();

    const chevGrad = ctx.createLinearGradient(offsetX + 18, 0, offsetX + 106, 0);
    chevGrad.addColorStop(0, `rgba(16, 185, 129, ${alpha * 0.7})`);
    chevGrad.addColorStop(1, `rgba(34, 211, 238, ${alpha})`);
    ctx.fillStyle = chevGrad;
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = `rgba(236, 253, 245, ${alpha * 0.85})`;
    ctx.stroke();
  };

  drawChevron(0, 0.96);
  drawChevron(128, 0.96);

  const tex = configureCrispCanvasTexture(canvas, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createFloatingLabelTexture(params: {
  title: string;
  subtitle: string;
  accentColor: string;
  isDark: boolean;
  maxAnisotropy: number;
}): THREE.CanvasTexture {
  const { title, subtitle, accentColor, isDark, maxAnisotropy } = params;
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  ctx.clearRect(0, 0, 640, 192);

  const cardX = 16;
  const cardY = 10;
  const cardW = 640 - 32;
  const cardH = 144;
  const r = 24;

  // Drop shadow behind floating card
  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 23, 0.42)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, r);
  ctx.fillStyle = isDark ? '#0B111A' : '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Crisp glowing border
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, r);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#10B981';
  ctx.stroke();

  // Zone color left stripe
  ctx.beginPath();
  ctx.roundRect(cardX + 14, cardY + 18, 14, cardH - 36, 7);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Pointer triangle pointing down toward the compartment
  ctx.beginPath();
  ctx.moveTo(640 / 2 - 18, cardY + cardH - 2);
  ctx.lineTo(640 / 2 + 18, cardY + cardH - 2);
  ctx.lineTo(640 / 2, cardY + cardH + 26);
  ctx.closePath();
  ctx.fillStyle = '#10B981';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // Medication title
  ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
  ctx.fillText(title, cardX + 44, cardY + 52, cardW - 68);

  // Compartment subtitle
  ctx.font = '700 28px "IBM Plex Mono", monospace';
  ctx.fillStyle = isDark ? '#34D399' : '#047857';
  ctx.fillText(subtitle, cardX + 44, cardY + 104, cardW - 68);

  return configureCrispCanvasTexture(canvas, maxAnisotropy);
}

/**
 *Smoothly rounds sharp 90-degree corners of floor waypoints via quadratic fillets
 * so the floor guidance ribbon bends organically around aisles and portals.
 */
function smoothFloorWaypoints(waypoints: Vector3Tuple[]): THREE.Vector3[] {
  if (waypoints.length <= 2) {
    return waypoints.map((p) => new THREE.Vector3(p.x, p.y, p.z));
  }
  const result: THREE.Vector3[] = [];
  result.push(new THREE.Vector3(waypoints[0].x, waypoints[0].y, waypoints[0].z));

  for (let i = 1; i < waypoints.length - 1; i++) {
    const prev = new THREE.Vector3(waypoints[i - 1].x, waypoints[i - 1].y, waypoints[i - 1].z);
    const curr = new THREE.Vector3(waypoints[i].x, waypoints[i].y, waypoints[i].z);
    const next = new THREE.Vector3(waypoints[i + 1].x, waypoints[i + 1].y, waypoints[i + 1].z);

    const dIn = curr.distanceTo(prev);
    const dOut = next.distanceTo(curr);
    const fillet = Math.min(0.42, dIn * 0.35, dOut * 0.35);

    if (fillet < 0.05) {
      result.push(curr);
      continue;
    }

    const pEnter = curr.clone().lerp(prev, fillet / dIn);
    const pExit = curr.clone().lerp(next, fillet / dOut);
    const pMid = pEnter.clone().multiplyScalar(0.25).addScaledVector(curr, 0.5).addScaledVector(pExit, 0.25);

    result.push(pEnter, pMid, pExit);
  }

  const last = waypoints[waypoints.length - 1];
  result.push(new THREE.Vector3(last.x, last.y, last.z));
  return result;
}

function buildFloorRibbonGeometry(
  points: THREE.Vector3[],
  halfWidth: number,
  yOffset: number
): { geometry: THREE.BufferGeometry; totalLength: number } {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accumLen = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (i > 0) {
      accumLen += p.distanceTo(points[i - 1]);
    }

    const dir = new THREE.Vector3();
    if (i === 0) {
      dir.subVectors(points[1], p);
    } else if (i === points.length - 1) {
      dir.subVectors(p, points[i - 1]);
    } else {
      const d1 = new THREE.Vector3().subVectors(p, points[i - 1]).normalize();
      const d2 = new THREE.Vector3().subVectors(points[i + 1], p).normalize();
      dir.addVectors(d1, d2);
      if (dir.lengthSq() < 1e-5) {
        dir.copy(d2);
      }
    }
    dir.y = 0;
    dir.normalize();

    // Perpendicular vector on XZ floor plane
    const perpX = -dir.z;
    const perpZ = dir.x;

    // Account for corner miter widening subtly
    const leftX = p.x + perpX * halfWidth;
    const leftZ = p.z + perpZ * halfWidth;
    const rightX = p.x - perpX * halfWidth;
    const rightZ = p.z - perpZ * halfWidth;

    positions.push(leftX, p.y + yOffset, leftZ);
    positions.push(rightX, p.y + yOffset, rightZ);

    uvs.push(accumLen, 0);
    uvs.push(accumLen, 1);

    if (i < points.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, totalLength: Math.max(0.5, accumLen) };
}

/**
 * Builds the animated emerald/cyan floor guidance path from the Comptoir to the target cabinet,
 * an optional section-exact pulsing 3D shelf marker (Gauche / Milieu / Droite),
 * plus a crisp floating Sprite badge anchored directly over that exact third/drawer.
 */
export function buildGuidancePathVisuals(params: {
  waypoints: Vector3Tuple[];
  targetWorldPos: Vector3Tuple;
  targetNormal: Vector3Tuple;
  labelTitle: string;
  labelSubtitle: string;
  accentColor: string;
  isDark: boolean;
  maxAnisotropy: number;
  sectionHighlight?: {
    center: Vector3Tuple;
    size: Vector3Tuple;
    rotationY: number;
  };
}): GuidancePathVisuals {
  const {
    waypoints,
    targetWorldPos,
    targetNormal,
    labelTitle,
    labelSubtitle,
    accentColor,
    isDark,
    maxAnisotropy,
    sectionHighlight,
  } = params;

  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  let chevronTex: THREE.CanvasTexture | null = null;
  let endRingMesh: THREE.Mesh | null = null;
  let endRingMat: THREE.MeshBasicMaterial | null = null;
  let sectionGroup: THREE.Group | null = null;
  let sectionWireMat: THREE.LineBasicMaterial | null = null;
  let sectionFillMat: THREE.MeshBasicMaterial | null = null;
  let sectionBarMat: THREE.MeshBasicMaterial | null = null;

  if (waypoints.length >= 2) {
    const smoothPts = smoothFloorWaypoints(waypoints);

    // Subtle soft wider floor under-glow ribbon
    const { geometry: glowGeo } = buildFloorRibbonGeometry(smoothPts, 0.34, -0.004);
    geometries.push(glowGeo);
    const glowMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0x10b981 : 0x059669,
      transparent: true,
      opacity: isDark ? 0.24 : 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(glowMat);
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.renderOrder = 3;
    group.add(glowMesh);

    // Crisp animated chevron ribbon
    const { geometry: pathGeo } = buildFloorRibbonGeometry(smoothPts, 0.22, 0.0);
    geometries.push(pathGeo);
    chevronTex = createFloorChevronTexture(isDark, maxAnisotropy);
    chevronTex.repeat.set(1.25, 1);
    textures.push(chevronTex);

    const pathMat = new THREE.MeshBasicMaterial({
      map: chevronTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(pathMat);
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    pathMesh.renderOrder = 4;
    group.add(pathMesh);

    // Start ring at Comptoir
    const startPt = waypoints[0];
    const startRingGeo = new THREE.RingGeometry(0.16, 0.25, 28);
    geometries.push(startRingGeo);
    const startRingMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(startRingMat);
    const startRing = new THREE.Mesh(startRingGeo, startRingMat);
    startRing.rotation.x = -Math.PI / 2;
    startRing.position.set(startPt.x, startPt.y + 0.002, startPt.z);
    startRing.renderOrder = 4;
    group.add(startRing);

    // Destination pulsing ring right in front of the target cabinet
    const endPt = waypoints[waypoints.length - 1];
    const endRingGeo = new THREE.RingGeometry(0.22, 0.34, 32);
    geometries.push(endRingGeo);
    endRingMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(endRingMat);
    endRingMesh = new THREE.Mesh(endRingGeo, endRingMat);
    endRingMesh.rotation.x = -Math.PI / 2;
    endRingMesh.position.set(endPt.x, endPt.y + 0.003, endPt.z);
    endRingMesh.renderOrder = 5;
    group.add(endRingMesh);
  }

  // Section-exact pulsing 3D marker on the Gauche / Milieu / Droite third of the shelf
  if (sectionHighlight) {
    sectionGroup = new THREE.Group();
    sectionGroup.position.set(
      sectionHighlight.center.x,
      sectionHighlight.center.y,
      sectionHighlight.center.z
    );
    sectionGroup.rotation.y = sectionHighlight.rotationY;

    const { x: sw, y: sh, z: sd } = sectionHighlight.size;
    const secBoxGeo = new THREE.BoxGeometry(sw, sh, sd);
    const secEdgesGeo = new THREE.EdgesGeometry(secBoxGeo);
    geometries.push(secBoxGeo, secEdgesGeo);

    sectionFillMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(sectionFillMat);
    const fillMesh = new THREE.Mesh(secBoxGeo, sectionFillMat);
    fillMesh.renderOrder = 9;
    sectionGroup.add(fillMesh);

    sectionWireMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.96,
      depthTest: false,
    });
    materials.push(sectionWireMat);
    const wireMesh = new THREE.LineSegments(secEdgesGeo, sectionWireMat);
    wireMesh.renderOrder = 10;
    sectionGroup.add(wireMesh);

    // Bright luminous bar along the front lip of the exact shelf third
    const barGeo = new THREE.BoxGeometry(sw + 0.02, 0.028, 0.032);
    geometries.push(barGeo);
    sectionBarMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    materials.push(sectionBarMat);
    const barMesh = new THREE.Mesh(barGeo, sectionBarMat);
    barMesh.position.set(0, -sh / 2 + 0.014, sd / 2 + 0.018);
    barMesh.renderOrder = 11;
    sectionGroup.add(barMesh);

    group.add(sectionGroup);
  }

  // Floating 3D Sprite Label directly in front & slightly above the exact section/compartment
  const labelTex = createFloatingLabelTexture({
    title: labelTitle,
    subtitle: labelSubtitle,
    accentColor,
    isDark,
    maxAnisotropy,
  });
  textures.push(labelTex);

  const spriteMat = new THREE.SpriteMaterial({
    map: labelTex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  materials.push(spriteMat);

  const sprite = new THREE.Sprite(spriteMat);
  const baseLabelY = targetWorldPos.y + 0.34;
  sprite.position.set(
    targetWorldPos.x + targetNormal.x * 0.42,
    baseLabelY,
    targetWorldPos.z + targetNormal.z * 0.42
  );
  sprite.scale.set(1.42, 0.426, 1);
  sprite.renderOrder = 25;
  group.add(sprite);

  const update = (elapsedSec: number) => {
    if (chevronTex) {
      chevronTex.offset.x = -(elapsedSec * 1.15) % 1;
    }
    const wave = 0.5 + 0.5 * Math.sin(elapsedSec * 4.5);
    if (endRingMesh && endRingMat) {
      const s = 0.92 + wave * 0.24;
      endRingMesh.scale.set(s, s, 1);
      endRingMat.opacity = 0.55 + wave * 0.4;
    }
    if (sectionGroup && sectionFillMat && sectionWireMat && sectionBarMat) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 5.0);
      sectionFillMat.opacity = 0.16 + pulse * 0.2;
      sectionWireMat.opacity = 0.72 + pulse * 0.28;
      sectionBarMat.opacity = 0.75 + pulse * 0.25;
      const scaleBreath = 1 + pulse * 0.025;
      sectionGroup.scale.set(scaleBreath, scaleBreath, scaleBreath);
    }
    sprite.position.y = baseLabelY + Math.sin(elapsedSec * 2.8) * 0.024;
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return { group, update, dispose };
}
