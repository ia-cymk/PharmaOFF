import * as THREE from 'three';
import {
  FLOOR_MARKERS,
  getUnitZoneColor,
  type AisleId,
  type CompartmentType,
  type FloorMarkerConfig,
  type Furniture3DUnit,
  type Pharmacy3DLayoutConfig,
} from '../data/pharmacy3dLayout';
import type { Zone } from '../data/pharmacyData';

export interface BuiltCompartment {
  key: string;
  unitId: string;
  compartmentType: CompartmentType;
  compartmentIndex: number;
  hitMesh: THREE.Mesh;
  visualMaterial: THREE.MeshStandardMaterial;
  highlightFrame: THREE.LineSegments;
  highlightFrameMat: THREE.LineBasicMaterial;
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  baseOpacity: number;
  baseTransparent: boolean;
  baseDepthWrite: boolean;
  hasMeds: boolean;
}

export interface BuiltFurnitureUnit {
  unitId: string;
  aisle: AisleId;
  group: THREE.Group;
  structuralMaterials: THREE.Material[];
  edgeMaterials: THREE.LineBasicMaterial[];
  compartments: BuiltCompartment[];
}

export interface BuiltPharmacyScene {
  root: THREE.Group;
  unitsById: Map<string, BuiltFurnitureUnit>;
  compartmentsByKey: Map<string, BuiltCompartment>;
  interactables: THREE.Mesh[];
  dispose: () => void;
}

export function makeCompartmentKey(
  unitId: string,
  compartmentType: CompartmentType,
  compartmentIndex: number
): string {
  return `${unitId}:${compartmentType}:${compartmentIndex}`;
}

function createArchitecturalFloorTexture(
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#182234' : '#F4F6F9';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural tile checkerboard tint
  const tileSize = 128;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(15,23,42,0.022)';
        ctx.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
      }
    }
  }

  // Crisp architectural grout lines
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(148,163,184,0.28)';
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 8.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFloorPlaqueTexture(
  marker: FloorMarkerConfig,
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded architectural floor badge
  const pad = 8;
  const r = 24;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;

  ctx.beginPath();
  ctx.roundRect(pad, pad, w, h, r);
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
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
  ctx.fillText(mainText, canvas.width / 2 + 6, marker.subtext ? 62 : 82);

  if (marker.subtext) {
    ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
    ctx.fillText(marker.subtext, canvas.width / 2 + 6, 114);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createUnitHeaderTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top highlight stripe
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 0, canvas.width, 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(title, canvas.width / 2, subtitle ? 48 : 66, canvas.width - 40);

  if (subtitle) {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 95, canvas.width - 40);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createNumberBadgeTexture(
  label: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 84, 16);
  ctx.fill();

  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 36px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 50, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPharmacyCrossTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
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

/**
 * Builds the entire architectural 3D pharmacy scene from data-driven configuration.
 */
export function buildPharmacy3DScene(params: {
  layout: Pharmacy3DLayoutConfig;
  zonesById: Record<string, Zone>;
  medCountsByCompartment: Record<string, number>;
  isDark: boolean;
  maxAnisotropy: number;
  enableShadows: boolean;
}): BuiltPharmacyScene {
  const {
    layout,
    zonesById,
    medCountsByCompartment,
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
  const floorWidth = 13.4;
  const floorDepth = 12.6;
  const floorCenterX = -0.6;
  const floorCenterZ = -0.15;

  // Presentation plinth slab underneath floor
  const baseSlabGeo = trackGeo(new THREE.BoxGeometry(floorWidth + 0.5, 0.24, floorDepth + 0.5));
  const baseSlabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x1e293b : 0xdbe3ec,
      roughness: 0.82,
      metalness: 0.05,
    })
  );
  const baseSlab = new THREE.Mesh(baseSlabGeo, baseSlabMat);
  baseSlab.position.set(floorCenterX, -0.13, floorCenterZ);
  baseSlab.receiveShadow = enableShadows;
  root.add(baseSlab);

  // Main tiled floor
  const floorTex = trackTex(createArchitecturalFloorTexture(isDark, maxAnisotropy));
  const floorGeo = trackGeo(new THREE.PlaneGeometry(floorWidth, floorDepth));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(floorCenterX, 0, floorCenterZ);
  floorMesh.receiveShadow = enableShadows;
  root.add(floorMesh);

  // Subtle floor runner strips for the 3 back aisles + central passage
  const aisleStrips: Array<{ x: number; z: number; w: number; d: number; color: string }> = [
    { x: -3.0, z: -2.9, w: 1.1, d: 4.9, color: '#1D4ED8' },
    { x: 0.0, z: -2.9, w: 1.1, d: 4.9, color: '#047857' },
    { x: 2.55, z: -2.9, w: 1.1, d: 4.9, color: '#7E22CE' },
    { x: 0.0, z: 1.4, w: 1.55, d: 2.3, color: '#0F766E' },
  ];

  for (const strip of aisleStrips) {
    const sGeo = trackGeo(new THREE.PlaneGeometry(strip.w, strip.d));
    const sMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(strip.color),
        transparent: true,
        opacity: isDark ? 0.16 : 0.09,
        roughness: 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const sMesh = new THREE.Mesh(sGeo, sMat);
    sMesh.rotation.x = -Math.PI / 2;
    sMesh.position.set(strip.x, 0.006, strip.z);
    root.add(sMesh);
  }

  // Low architectural perimeter wall curbs (non-obstructive cutaway style)
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x263449 : 0xe8edf3,
      roughness: 0.85,
      metalness: 0.04,
    })
  );
  const wallCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isDark ? 0x3b4d68 : 0xcbd5e1,
      roughness: 0.55,
      metalness: 0.1,
    })
  );

  const wallSpecs: Array<{ x: number; z: number; w: number; h: number; d: number }> = [
    // Back wall behind the 3 aisles
    { x: -0.6, z: -5.58, w: 11.4, h: 0.55, d: 0.18 },
    // Left wall behind Parapharmacie & Allée 1
    { x: -5.85, z: -0.1, w: 0.18, h: 0.55, d: 11.15 },
    // Right wall behind Placard 3
    { x: 4.2, z: -1.8, w: 0.18, h: 0.55, d: 7.7 },
    // Low separation stub between Parapharmacie space and backroom Allée 1
    { x: -4.55, z: 0.55, w: 2.5, h: 0.42, d: 0.16 },
  ];

  const shellEdgeMaterials: THREE.LineBasicMaterial[] = [];
  for (const w of wallSpecs) {
    const geo = trackGeo(new THREE.BoxGeometry(w.w, w.h, w.d));
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(w.x, w.h / 2, w.z);
    mesh.receiveShadow = enableShadows;
    mesh.castShadow = enableShadows;
    addArchitecturalEdges(
      mesh,
      isDark ? 0x475569 : 0x94a3b8,
      0.5,
      shellEdgeMaterials,
      geometriesToDispose
    );
    root.add(mesh);

    const capGeo = trackGeo(new THREE.BoxGeometry(w.w + 0.04, 0.04, w.d + 0.04));
    const cap = new THREE.Mesh(capGeo, wallCapMat);
    cap.position.set(w.x, w.h + 0.02, w.z);
    root.add(cap);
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
    createUnitHeaderTexture('ENTRÉE ARRIÈRE', 'Accès Allées 1 · 2 · 3', '#0F766E', maxAnisotropy)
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

  // Shared metal pull handle geometry
  const handleGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.028, 0.036));
  const boxPropGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.11, 0.12));

  // ---------------------------------------------------------------------------
  // 2. Build Each Data-Driven Furniture Unit (Multi-Part Architectural Group)
  // ---------------------------------------------------------------------------
  for (const unit of layout.units) {
    const unitGroup = new THREE.Group();
    unitGroup.position.set(unit.position.x, unit.position.y, unit.position.z);
    unitGroup.rotation.y = unit.rotationY;

    const structuralMaterials: THREE.Material[] = [];
    const edgeMaterials: THREE.LineBasicMaterial[] = [];
    const compartments: BuiltCompartment[] = [];

    const zoneHex = getUnitZoneColor(unit, zonesById);
    const zoneColor = new THREE.Color(zoneHex);
    const linkedZoneName = zonesById[unit.zoneId]?.nomCourt ?? unit.shortLabel;

    const { width: W, height: H, depth: D } = unit.dimensions;
    const edgeColorHex = isDark ? 0x64748b : 0x64748b;

    const isGlassShelfCab = unit.type === 'parapharmacy' || unit.type === 'back_block';

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x293548 : isGlassShelfCab || unit.type === 'counter' ? 0xffffff : 0xf8fafc,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    structuralMaterials.push(bodyMat);

    const innerBackMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x1e293b : isGlassShelfCab ? 0xf8fafc : 0xeef2f6,
        roughness: 0.84,
        metalness: 0.02,
      })
    );
    structuralMaterials.push(innerBackMat);

    const plinthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x0f172a : 0x334155,
        roughness: 0.85,
        metalness: 0.08,
      })
    );
    structuralMaterials.push(plinthMat);

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: zoneColor,
        roughness: 0.45,
        metalness: 0.08,
      })
    );
    structuralMaterials.push(accentMat);

    const handleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.22,
        metalness: 0.82,
      })
    );
    structuralMaterials.push(handleMat);

    // Apple-green palette for bottom drawers & active counter green module
    const appleGreenIdleHex = isDark ? 0x689f38 : 0x8bc34a;
    const appleGreenPopulatedHex = isDark ? 0x558b2f : 0x7cb342;

    // Helper to register an interactive compartment (shelf / drawer / counter unit)
    const registerCompartment = (opts: {
      compartmentType: CompartmentType;
      compartmentIndex: number;
      hitMesh: THREE.Mesh;
      visualMaterial: THREE.MeshStandardMaterial;
      baseColor: THREE.Color;
      baseOpacity: number;
      baseTransparent: boolean;
      baseDepthWrite: boolean;
      frameSize: [number, number, number];
      framePos: [number, number, number];
      hasMeds: boolean;
    }) => {
      const key = makeCompartmentKey(unit.id, opts.compartmentType, opts.compartmentIndex);
      opts.hitMesh.userData = {
        unitId: unit.id,
        compartmentType: opts.compartmentType,
        compartmentIndex: opts.compartmentIndex,
        compartmentKey: key,
      };
      interactables.push(opts.hitMesh);

      // Crisp selection / pulse wireframe border around compartment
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
      unitGroup.add(highlightFrame);

      const built: BuiltCompartment = {
        key,
        unitId: unit.id,
        compartmentType: opts.compartmentType,
        compartmentIndex: opts.compartmentIndex,
        hitMesh: opts.hitMesh,
        visualMaterial: opts.visualMaterial,
        highlightFrame,
        highlightFrameMat,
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
        addArchitecturalEdges(bayLeftSide, edgeColorHex, 0.5, edgeMaterials, geometriesToDispose);
        unitGroup.add(bayLeftSide);

        const bayRightSide = new THREE.Mesh(baySideGeo, bodyMat);
        bayRightSide.position.set(cx + cellW / 2 - frameSideW / 2, cy, 0);
        addArchitecturalEdges(bayRightSide, edgeColorHex, 0.5, edgeMaterials, geometriesToDispose);
        unitGroup.add(bayRightSide);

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
        const drawerGapY = 0.022;
        const drawerH = (bodyH - drawerGapY * (stackedCount + 1)) / stackedCount;
        const topDrawerStartY = plinthH + bodyH - drawerGapY - drawerH / 2;

        for (let d = 0; d < stackedCount; d++) {
          const compIdx = d + 1; // 1 (top) to 4 (bottom)
          const key = makeCompartmentKey(unit.id, 'unit', compIdx);
          const hasMeds = (medCountsByCompartment[key] ?? 0) > 0;
          const dy = topDrawerStartY - d * (drawerH + drawerGapY);

          const baseCol = new THREE.Color(
            hasMeds ? appleGreenPopulatedHex : appleGreenIdleHex
          );

          const drawerMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: baseCol,
              roughness: 0.48,
              metalness: 0.06,
            })
          );

          const drawerMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(innerBayW, drawerH, D + 0.01)),
            drawerMat
          );
          drawerMesh.position.set(cx, dy, 0);
          drawerMesh.castShadow = enableShadows;
          drawerMesh.receiveShadow = enableShadows;
          addArchitecturalEdges(
            drawerMesh,
            isDark ? 0x365314 : 0x3f6212,
            0.75,
            edgeMaterials,
            geometriesToDispose
          );
          unitGroup.add(drawerMesh);

          // Brushed metallic horizontal pull handle on BOTH pharmacist (-Z) & front (+Z) faces
          const handleScaleX = Math.min(1.4, (innerBayW * 0.46) / 0.28);
          const backHandle = new THREE.Mesh(handleGeo, handleMat);
          backHandle.scale.set(handleScaleX, 0.85, 1);
          backHandle.position.set(cx, dy + drawerH * 0.14, -D / 2 - 0.022);
          unitGroup.add(backHandle);

          const frontHandle = new THREE.Mesh(handleGeo, handleMat);
          frontHandle.scale.set(handleScaleX, 0.85, 1);
          frontHandle.position.set(cx, dy + drawerH * 0.14, D / 2 + 0.022);
          unitGroup.add(frontHandle);

          // Crisp numbered label ("T1".."T4") on front & back of each stacked drawer
          const drawerBadgeTex = trackTex(
            createNumberBadgeTexture(`T${compIdx}`, '#3F6212', maxAnisotropy)
          );
          const drawerBadgeMat = trackMat(
            new THREE.MeshStandardMaterial({
              map: drawerBadgeTex,
              color: 0xffffff,
              roughness: 0.5,
            })
          );
          structuralMaterials.push(drawerBadgeMat);

          const frontBadge = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(0.24, 0.09)),
            drawerBadgeMat
          );
          frontBadge.position.set(cx - innerBayW * 0.31, dy, D / 2 + 0.01);
          unitGroup.add(frontBadge);

          const backBadge = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(0.24, 0.09)),
            drawerBadgeMat
          );
          backBadge.rotation.y = Math.PI;
          backBadge.position.set(cx + innerBayW * 0.31, dy, -D / 2 - 0.01);
          unitGroup.add(backBadge);

          registerCompartment({
            compartmentType: 'unit',
            compartmentIndex: compIdx,
            hitMesh: drawerMesh,
            visualMaterial: drawerMat,
            baseColor: baseCol,
            baseOpacity: 1.0,
            baseTransparent: false,
            baseDepthWrite: true,
            frameSize: [innerBayW + 0.04, drawerH + 0.018, D + 0.05],
            framePos: [cx, dy, 0],
            hasMeds,
          });
        }
      }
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

        // White divider plateau ledge directly above the green drawers (forms Niveau 1 Plateau bas)
        const ledge = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(innerW, 0.045, D + 0.03)),
          bodyMat
        );
        ledge.position.set(0, plinthH + drawersSectionH + 0.0225, 0.015);
        ledge.castShadow = enableShadows;
        ledge.receiveShadow = enableShadows;
        addArchitecturalEdges(ledge, edgeColorHex, 0.55, edgeMaterials, geometriesToDispose);
        unitGroup.add(ledge);

        for (let d = 0; d < unit.drawersCount; d++) {
          const drawerIdx = d + 1;
          const key = makeCompartmentKey(unit.id, 'drawer', drawerIdx);
          const hasMeds = (medCountsByCompartment[key] ?? 0) > 0;
          const dx = -innerW / 2 + drawerGap + drawerW / 2 + d * (drawerW + drawerGap);

          // Apple-green drawer fronts (#8BC34A / #7CB342)
          const baseCol = new THREE.Color(
            hasMeds ? appleGreenPopulatedHex : appleGreenIdleHex
          );

          const drawerMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: baseCol,
              roughness: 0.48,
              metalness: 0.06,
            })
          );

          const drawerMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(drawerW, drawerH, innerD - 0.02)),
            drawerMat
          );
          drawerMesh.position.set(dx, drawerY, backThickness / 2 + 0.01);
          drawerMesh.castShadow = enableShadows;
          drawerMesh.receiveShadow = enableShadows;
          addArchitecturalEdges(
            drawerMesh,
            isDark ? 0x365314 : 0x3f6212,
            0.65,
            edgeMaterials,
            geometriesToDispose
          );
          unitGroup.add(drawerMesh);

          // Brushed metallic horizontal drawer pull handle
          const handle = new THREE.Mesh(handleGeo, handleMat);
          handle.scale.x = Math.min(1.0, (drawerW * 0.54) / 0.28);
          handle.position.set(dx, drawerY + drawerH * 0.24, D / 2 + 0.024);
          unitGroup.add(handle);

          // Drawer number badge (T1..T5)
          const badgeTex = trackTex(createNumberBadgeTexture(`T${drawerIdx}`, '#3F6212', maxAnisotropy));
          const badgeMat = trackMat(
            new THREE.MeshStandardMaterial({
              map: badgeTex,
              color: 0xffffff,
              roughness: 0.5,
            })
          );
          structuralMaterials.push(badgeMat);
          const badgeW = Math.min(0.3, drawerW * 0.5);
          const badgeMesh = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(badgeW, badgeW * 0.4)),
            badgeMat
          );
          badgeMesh.position.set(dx, drawerY - drawerH * 0.16, D / 2 + 0.018);
          unitGroup.add(badgeMesh);

          registerCompartment({
            compartmentType: 'drawer',
            compartmentIndex: drawerIdx,
            hitMesh: drawerMesh,
            visualMaterial: drawerMat,
            baseColor: baseCol,
            baseOpacity: 1.0,
            baseTransparent: false,
            baseDepthWrite: true,
            frameSize: [drawerW + 0.035, drawerH + 0.035, innerD + 0.03],
            framePos: [dx, drawerY, backThickness / 2 + 0.01],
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

        // Shared translucent blue-tinted glass material for glass display shelves (no transmission pass)
        const glassMat = isGlassShelfCab
          ? trackMat(
              new THREE.MeshStandardMaterial({
                color: isDark ? 0x93c5fd : 0xcbeafe,
                roughness: 0.14,
                metalness: 0.12,
                transparent: true,
                opacity: isDark ? 0.36 : 0.44,
                depthWrite: false,
              })
            )
          : null;
        if (glassMat) structuralMaterials.push(glassMat);

        const glassEdgeMat = isGlassShelfCab
          ? trackMat(
              new THREE.MeshStandardMaterial({
                color: isDark ? 0x38bdf8 : 0x7dd3fc,
                roughness: 0.18,
                metalness: 0.18,
                transparent: true,
                opacity: 0.72,
                depthWrite: false,
              })
            )
          : null;
        if (glassEdgeMat) structuralMaterials.push(glassEdgeMat);

        // Subtle vertical structural mullions on tall aisle cabinets for architectural rhythm
        if (unit.type === 'aisle_cabinet') {
          const mullionGeo = trackGeo(new THREE.BoxGeometry(0.03, totalShelvesH, innerD * 0.85));
          for (const mx of [-innerW / 6, innerW / 6]) {
            const mullion = new THREE.Mesh(mullionGeo, bodyMat);
            mullion.position.set(mx, shelvesStartY + totalShelvesH / 2, backThickness / 2 - 0.02);
            unitGroup.add(mullion);
          }
        }

        for (let s = 0; s < shelvesCount; s++) {
          const shelfIdx = s + 1;
          const key = makeCompartmentKey(unit.id, 'shelf', shelfIdx);
          const medCount = medCountsByCompartment[key] ?? 0;
          const hasMeds = medCount > 0;

          if (isGlassShelfCab) {
            // BOTTOM-TO-TOP: s = 0 => Niveau 1 (Plateau bas), s = 1..5 => Étagères 2..6 (glass)
            const slotBottomY = shelvesStartY + s * shelfSlotH;
            const slotTopY = slotBottomY + shelfSlotH;
            const slotCenterY = (slotTopY + slotBottomY) / 2;
            const glassThickness = 0.018;
            const isBasePlateau = shelfIdx === 1;

            if (!isBasePlateau && glassMat && glassEdgeMat) {
              // Translucent blue-tinted glass shelf board
              const glassBoard = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW - 0.01, glassThickness, innerD)),
                glassMat
              );
              glassBoard.position.set(0, slotBottomY + glassThickness / 2, backThickness / 2);
              unitGroup.add(glassBoard);

              // Crisp cyan front glass rim so the 5 glass shelves read sharply from any angle
              const glassRim = new THREE.Mesh(
                trackGeo(new THREE.BoxGeometry(innerW - 0.01, glassThickness + 0.004, 0.016)),
                glassEdgeMat
              );
              glassRim.position.set(0, slotBottomY + glassThickness / 2, D / 2 + 0.004);
              unitGroup.add(glassRim);
            }

            // Airy interactive hit bay volume (transparent when idle so glass shelves stay crystal clear)
            const idleCol = hasMeds
              ? zoneColor.clone().lerp(new THREE.Color(isDark ? 0x1e293b : 0xffffff), 0.72)
              : new THREE.Color(isDark ? 0x334155 : 0xe0f2fe);
            const idleOpacity = hasMeds ? (isDark ? 0.22 : 0.16) : 0.05;

            const bayMat = trackMat(
              new THREE.MeshStandardMaterial({
                color: idleCol,
                roughness: 0.65,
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
            addArchitecturalEdges(
              bayMesh,
              isDark ? 0x475569 : 0x94a3b8,
              0.16,
              edgeMaterials,
              geometriesToDispose
            );
            unitGroup.add(bayMesh);

            // Stylized medicine box clusters sitting directly on plateau / glass shelf
            if (hasMeds) {
              const boxCount = Math.min(5, Math.max(2, medCount * 2));
              const propMat = trackMat(
                new THREE.MeshStandardMaterial({
                  color: zoneColor.clone().lerp(new THREE.Color(0xffffff), 0.22),
                  roughness: 0.42,
                  metalness: 0.05,
                })
              );
              structuralMaterials.push(propMat);
              const span = Math.min(innerW - 0.4, boxCount * 0.26);
              const supportTopY = slotBottomY + (isBasePlateau ? 0 : glassThickness);
              for (let b = 0; b < boxCount; b++) {
                const bx = -span / 2 + (boxCount === 1 ? 0 : (b / (boxCount - 1)) * span);
                const boxProp = new THREE.Mesh(boxPropGeo, propMat);
                const hScale = 0.7 + ((b * 37) % 5) * 0.1;
                boxProp.scale.set(0.82, Math.min(hScale, (bayH * 0.68) / 0.11), 0.85);
                boxProp.position.set(
                  bx,
                  supportTopY + (0.11 * boxProp.scale.y) / 2,
                  D / 2 - 0.13
                );
                unitGroup.add(boxProp);
              }
            }

            registerCompartment({
              compartmentType: 'shelf',
              compartmentIndex: shelfIdx,
              hitMesh: bayMesh,
              visualMaterial: bayMat,
              baseColor: idleCol,
              baseOpacity: idleOpacity,
              baseTransparent: true,
              baseDepthWrite: false,
              frameSize: [innerW + 0.02, shelfSlotH + 0.008, innerD + 0.04],
              framePos: [0, slotCenterY, backThickness / 2 + 0.01],
              hasMeds,
            });
          } else {
            // Tall Aisle Placards: TOP-TO-BOTTOM (Étagère 1 top .. Étagère 6/7 bottom)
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
            addArchitecturalEdges(board, edgeColorHex, 0.45, edgeMaterials, geometriesToDispose);
            unitGroup.add(board);

            const lipMat = trackMat(
              new THREE.MeshStandardMaterial({
                color: hasMeds ? zoneColor : isDark ? 0x475569 : 0xcbd5e1,
                roughness: 0.45,
                metalness: 0.1,
              })
            );
            structuralMaterials.push(lipMat);
            const lip = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(innerW, boardThickness + 0.004, 0.018)),
              lipMat
            );
            lip.position.set(0, slotBottomY + boardThickness / 2, D / 2 + 0.006);
            unitGroup.add(lip);

            const baseCol = hasMeds
              ? zoneColor.clone().lerp(new THREE.Color(isDark ? 0x1e293b : 0xffffff), 0.72)
              : new THREE.Color(isDark ? 0x1e293b : 0xf1f5f9);
            const idleOpacity = hasMeds ? 0.92 : 0.72;

            const bayMat = trackMat(
              new THREE.MeshStandardMaterial({
                color: baseCol,
                roughness: 0.72,
                metalness: 0.04,
                transparent: true,
                opacity: idleOpacity,
              })
            );

            const bayH = Math.max(0.08, shelfSlotH - boardThickness - 0.015);
            const bayMesh = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(innerW - 0.04, bayH, innerD - 0.05)),
              bayMat
            );
            bayMesh.position.set(0, slotCenterY + boardThickness * 0.35, backThickness / 2 + 0.01);
            addArchitecturalEdges(bayMesh, edgeColorHex, 0.25, edgeMaterials, geometriesToDispose);
            unitGroup.add(bayMesh);

            if (hasMeds) {
              const boxCount = Math.min(5, Math.max(2, medCount * 2));
              const propMat = trackMat(
                new THREE.MeshStandardMaterial({
                  color: zoneColor.clone().lerp(new THREE.Color(0xffffff), 0.25),
                  roughness: 0.42,
                  metalness: 0.05,
                })
              );
              structuralMaterials.push(propMat);
              const span = Math.min(innerW - 0.4, boxCount * 0.26);
              for (let b = 0; b < boxCount; b++) {
                const bx = -span / 2 + (boxCount === 1 ? 0 : (b / (boxCount - 1)) * span);
                const boxProp = new THREE.Mesh(boxPropGeo, propMat);
                const hScale = 0.75 + ((b * 37) % 5) * 0.12;
                boxProp.scale.set(0.85, Math.min(hScale, (bayH * 0.65) / 0.11), 0.9);
                boxProp.position.set(
                  bx,
                  slotBottomY + boardThickness + (0.11 * boxProp.scale.y) / 2,
                  D / 2 - 0.13
                );
                unitGroup.add(boxProp);
              }
            }

            registerCompartment({
              compartmentType: 'shelf',
              compartmentIndex: shelfIdx,
              hitMesh: bayMesh,
              visualMaterial: bayMat,
              baseColor: baseCol,
              baseOpacity: idleOpacity,
              baseTransparent: true,
              baseDepthWrite: false,
              frameSize: [innerW + 0.02, shelfSlotH + 0.01, innerD + 0.04],
              framePos: [0, slotCenterY + boardThickness * 0.2, backThickness / 2 + 0.01],
              hasMeds,
            });
          }
        }
      }
    }

    root.add(unitGroup);
    unitsById.set(unit.id, {
      unitId: unit.id,
      aisle: unit.aisle,
      group: unitGroup,
      structuralMaterials,
      edgeMaterials,
      compartments,
    });
  }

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
    dispose,
  };
}
