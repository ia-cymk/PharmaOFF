import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent as ReactFormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDownAZ,
  ArrowRightLeft,
  ArrowUpZA,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Edit3,
  Eye,
  EyeOff,
  Footprints,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Orbit,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  GRID_9X4_COLUMNS,
  GRID_9X4_SHELVES,
  buildGuidanceRouteInfo,
  formatCompact3DLocationBadge,
  formatCompactGridCellLabel,
  formatCompartmentName,
  formatFull3DLocation,
  formatGridCellLabel,
  formatShelfSectionLabel,
  getCameraPresetForUnit,
  getCameraViewForUnit,
  getFocusedUnitIds,
  getGridCabinetShelvesCount,
  getShelfSectionOffsetRatio,
  getUnitZoneColor,
  isGlassDisplayUnit,
  isGridCabinetUnit,
  resolveMedication3DLocation,
  sanitizeColonne,
  sanitizeShelfSection,
  type AisleId,
  type CameraPresetId,
  type CompartmentType,
  type Fallback3DTarget,
  type Furniture3DUnit,
  type Pharmacy3DLayoutConfig,
  type ShelfSection,
  type Vector3Tuple,
} from '../data/pharmacy3dLayout';
import type { Medication, Zone } from '../data/pharmacyData';
import type { QuickMedicationInput } from '../utils/pharmacyStorage';
import {
  buildGuidancePathVisuals,
  buildPharmacy3DScene,
  createSkyGradientTexture,
  makeCompartmentKey,
  type BuiltCompartment,
  type BuiltPharmacyScene,
  type CompartmentMedDensity,
  type GuidancePathVisuals,
} from '../utils/pharmacy3dSceneBuilder';
import { searchMedications } from '../utils/fuzzySearch';

export interface SelectedCompartmentState {
  unitId: string;
  compartmentType: CompartmentType;
  compartmentIndex: number;
  colonne?: number;
}

export interface PlaceMedication3DPrefill {
  zoneId: string;
  emplacementExact: string;
  furniture3dId: string;
  compartmentType: CompartmentType;
  compartmentIndex: number;
  colonne?: number;
  sectionEtagere?: ShelfSection;
}

interface Pharmacy3DMapProps {
  layout: Pharmacy3DLayoutConfig;
  zones: Zone[];
  medications: Medication[];
  highlightedMedication: Medication | null;
  fallbackTarget?: Fallback3DTarget | null;
  onHighlightMedication?: (medication: Medication) => void;
  onAddFallbackMedication?: (query: string, zoneId: string) => void;
  onClearHighlight: () => void;
  onSelectMedication: (medication: Medication) => void;
  onPlaceMedicationHere: (prefill: PlaceMedication3DPrefill) => void;
  onQuickBatchAddMedication?: (input: QuickMedicationInput) => Medication | void;
  onMoveMedicationToCompartment?: (
    medicationId: string,
    destination: PlaceMedication3DPrefill
  ) => void;
  onUpdateUnitSortingRule: (unitId: string, nextRule: string) => void;
  onOpenStructureModal: () => void;
  isDark: boolean;
}

// Pre-allocated scratch helpers outside render loop (zero GC)
const _highlightColor = new THREE.Color('#10B981');
const _pulseColor = new THREE.Color('#F59E0B');
const _selectedEmissive = new THREE.Color('#059669');
const _pulseEmissive = new THREE.Color('#D97706');
const _zeroEmissive = new THREE.Color(0x000000);
const _pointerNdc = new THREE.Vector2();
const _scratchWorldCenter = new THREE.Vector3();
const _scratchSectionLocal = new THREE.Vector3();
const _scratchZoomVec = new THREE.Vector3();
const _scratchClampDelta = new THREE.Vector3();
const _scratchRayDir = new THREE.Vector3();
const _scratchRayHit = new THREE.Vector3();
const _scratchToWall = new THREE.Vector3();
const _scratchWallRay = new THREE.Ray();
const _scratchCamForward = new THREE.Vector3();
const _scratchClosestPt = new THREE.Vector3();
const _scratchToClosest = new THREE.Vector3();
const _scratchHiddenUnitIds = new Set<string>();
const _pharmacyInteriorCenter = new THREE.Vector3(-1.1, 1.0, -0.3);

const ORBIT_FOV = 42;
const WALK_FOV = 62;
const WALK_EYE_HEIGHT = 1.6;
const WALK_PLAYER_RADIUS = 0.2;
const WALK_MAX_PITCH = THREE.MathUtils.degToRad(65);
const WALK_SPEED = 2.65;
const WALK_LOOK_SENSITIVITY = 0.0046;
const WALK_GLIDE_MS = 480;
const JOYSTICK_MAX_RADIUS_PX = 36;
const JOYSTICK_DEADZONE = 0.08;

const CAMERA_MIN_DISTANCE = 0.45;
const CAMERA_MAX_DISTANCE = 24.0;
const CAMERA_NEAR_PLANE = 0.04;
const CAMERA_OCCLUSION_FRONT_DIST = 0.8;
const CAMERA_GLIDE_MS = 450;
const CAMERA_ZOOM_STEP_MS = 230;
const HOLD_ZOOM_DELAY_MS = 140;
const TAP_MAX_MOVE_PX = 8;
const TAP_MAX_DURATION_MS = 280;

function triggerHapticFeedback(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(12);
    }
  } catch {
    // Ignore on browsers without vibration support (iOS Safari / desktop)
  }
}

const TARGET_BOUNDS = {
  minX: -6.8,
  maxX: 4.4,
  minY: 0.2,
  maxY: 2.6,
  minZ: -5.6,
  maxZ: 5.2,
} as const;

const WALK_FLOOR_BOUNDS = {
  minX: -6.62,
  maxX: 4.1,
  minZ: -5.48,
  maxZ: 5.45,
} as const;

export type NavigationMode = 'orbit' | 'walk';

interface WalkPose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
}

interface WalkTransitionState {
  startX: number;
  endX: number;
  startZ: number;
  endZ: number;
  startYaw: number;
  endYaw: number;
  startPitch: number;
  endPitch: number;
  startTime: number | null;
  durationMs: number;
}

interface Collider2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Behind the counter, facing straight toward the central "Entrée arrière" passage
const WALK_START_POSE: WalkPose = {
  x: 0.0,
  z: 2.65,
  yaw: 0,
  pitch: -0.05,
};

interface CameraTransitionState {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  startTime: number | null;
  durationMs: number;
}

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(start: number, end: number, t: number): number {
  return start + normalizeAngle(end - start) * t;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/**
 * Automatically extracts 2D (X/Z) collision boxes from all pharmacy furniture units,
 * exterior/partition walls, and Entrée arrière doorway jambs.
 */
function buildWalkColliders(
  layout: Pharmacy3DLayoutConfig,
  built: BuiltPharmacyScene | null
): Collider2D[] {
  const colliders: Collider2D[] = [];

  for (const unit of layout.units) {
    const cos = Math.abs(Math.cos(unit.rotationY));
    const sin = Math.abs(Math.sin(unit.rotationY));
    const halfX = (unit.dimensions.width * cos + unit.dimensions.depth * sin) / 2;
    const halfZ = (unit.dimensions.width * sin + unit.dimensions.depth * cos) / 2;
    colliders.push({
      minX: unit.position.x - halfX,
      maxX: unit.position.x + halfX,
      minZ: unit.position.z - halfZ,
      maxZ: unit.position.z + halfZ,
    });
  }

  // Exact wall boxes from smartWalls (removing the 0.08 line-of-sight expansion padding)
  if (built) {
    for (const wall of built.smartWalls) {
      const minX = wall.worldBox.min.x + 0.08;
      const maxX = wall.worldBox.max.x - 0.08;
      const minZ = wall.worldBox.min.z + 0.08;
      const maxZ = wall.worldBox.max.z - 0.08;
      if (maxX > minX && maxZ > minZ) {
        colliders.push({ minX, maxX, minZ, maxZ });
      }
    }
  }

  // Central "Entrée arrière" portal jambs (leaving the 1.76m central doorway completely free)
  colliders.push(
    { minX: -1.02, maxX: -0.88, minZ: 1.07, maxZ: 1.73 },
    { minX: 0.88, maxX: 1.02, minZ: 1.07, maxZ: 1.73 }
  );

  return colliders;
}

/**
 * Resolves circle-vs-AABB penetration over 3 passes so the player smoothly slides
 * along furniture edges and corners without clipping or snagging.
 */
function pushOutCircleAABB(
  x: number,
  z: number,
  radius: number,
  colliders: Collider2D[]
): { x: number; z: number } {
  let px = THREE.MathUtils.clamp(
    x,
    WALK_FLOOR_BOUNDS.minX + radius,
    WALK_FLOOR_BOUNDS.maxX - radius
  );
  let pz = THREE.MathUtils.clamp(
    z,
    WALK_FLOOR_BOUNDS.minZ + radius,
    WALK_FLOOR_BOUNDS.maxZ - radius
  );

  const rSq = radius * radius;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const box = colliders[i];
      const closestX = Math.max(box.minX, Math.min(px, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < rSq) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          px += (dx / dist) * overlap;
          pz += (dz / dist) * overlap;
        } else {
          const penLeft = px - box.minX;
          const penRight = box.maxX - px;
          const penBack = pz - box.minZ;
          const penFront = box.maxZ - pz;
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) px = box.minX - radius;
          else if (minPen === penRight) px = box.maxX + radius;
          else if (minPen === penBack) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }

    px = THREE.MathUtils.clamp(
      px,
      WALK_FLOOR_BOUNDS.minX + radius,
      WALK_FLOOR_BOUNDS.maxX - radius
    );
    pz = THREE.MathUtils.clamp(
      pz,
      WALK_FLOOR_BOUNDS.minZ + radius,
      WALK_FLOOR_BOUNDS.maxZ - radius
    );
  }

  return { x: px, z: pz };
}

function resolveWalkStep(
  curX: number,
  curZ: number,
  moveX: number,
  moveZ: number,
  radius: number,
  colliders: Collider2D[]
): { x: number; z: number } {
  const stepLen = Math.hypot(moveX, moveZ);
  const steps = stepLen > radius * 0.55 ? Math.ceil(stepLen / (radius * 0.55)) : 1;
  let px = curX;
  let pz = curZ;
  const sx = moveX / steps;
  const sz = moveZ / steps;
  for (let s = 0; s < steps; s++) {
    const next = pushOutCircleAABB(px + sx, pz + sz, radius, colliders);
    px = next.x;
    pz = next.z;
  }
  return { x: px, z: pz };
}

function computeWalkPoseLookingAt(
  standX: number,
  standZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  colliders: Collider2D[]
): WalkPose {
  const safe = pushOutCircleAABB(standX, standZ, WALK_PLAYER_RADIUS, colliders);
  const dx = targetX - safe.x;
  const dy = targetY - WALK_EYE_HEIGHT;
  const dz = targetZ - safe.z;
  const horizDist = Math.max(0.1, Math.hypot(dx, dz));
  return {
    x: safe.x,
    z: safe.z,
    yaw: normalizeAngle(Math.atan2(-dx, -dz)),
    pitch: THREE.MathUtils.clamp(Math.atan2(dy, horizDist), -WALK_MAX_PITCH, WALK_MAX_PITCH),
  };
}

function computeWalkPoseForPreset(
  presetId: CameraPresetId,
  colliders: Collider2D[]
): WalkPose {
  switch (presetId) {
    case 'comptoir':
      return computeWalkPoseLookingAt(0.45, 2.38, 0.59, 0.88, 3.85, colliders);
    case 'parapharmacie':
      return computeWalkPoseLookingAt(-3.65, 3.1, -5.35, 1.32, 3.1, colliders);
    case 'allee-1':
      return computeWalkPoseLookingAt(-3.0, -0.55, -3.0, 1.44, -3.4, colliders);
    case 'allee-2':
      return computeWalkPoseLookingAt(0.0, -0.55, 0.0, 1.44, -3.4, colliders);
    case 'allee-3':
      return computeWalkPoseLookingAt(3.15, -2.25, 1.8, 1.4, -3.15, colliders);
    case 'tableaux-frigo':
      return computeWalkPoseLookingAt(-5.05, -2.55, -6.14, 1.36, -3.05, colliders);
    default: {
      const safe = pushOutCircleAABB(
        WALK_START_POSE.x,
        WALK_START_POSE.z,
        WALK_PLAYER_RADIUS,
        colliders
      );
      return { ...WALK_START_POSE, x: safe.x, z: safe.z };
    }
  }
}

function computeWalkPoseForCompartment(
  unit: Furniture3DUnit,
  comp: BuiltCompartment | undefined,
  unitGroup: THREE.Group | undefined,
  colliders: Collider2D[]
): WalkPose {
  let tx = unit.position.x;
  let ty = unit.dimensions.height * 0.55;
  let tz = unit.position.z;

  if (comp && unitGroup) {
    unitGroup.updateMatrixWorld(true);
    _scratchWorldCenter.copy(comp.localCenter).applyMatrix4(unitGroup.matrixWorld);
    tx = _scratchWorldCenter.x;
    ty = _scratchWorldCenter.y;
    tz = _scratchWorldCenter.z;
  }

  let standX = tx;
  let standZ = tz;

  if (unit.type === 'counter') {
    // Pharmacist standing behind the counter facing the 3rd green drawer bay
    standX = THREE.MathUtils.clamp(tx, -2.0, 2.0);
    standZ = unit.position.z - unit.dimensions.depth / 2 - 0.85;
  } else if (unit.type === 'back_block') {
    const fz = Math.cos(unit.rotationY);
    standX = THREE.MathUtils.clamp(
      tx,
      unit.position.x - unit.dimensions.width / 2 + 0.25,
      unit.position.x + unit.dimensions.width / 2 - 0.25
    );
    standZ = unit.position.z + fz * (unit.dimensions.depth / 2 + 0.92);
  } else if (unit.type === 'parapharmacy') {
    standX = unit.position.x + unit.dimensions.depth / 2 + 1.25;
    standZ = THREE.MathUtils.clamp(tz, 1.3, 4.9);
  } else if (unit.type === 'tableaux_cabinet' || unit.type === 'fridge') {
    standX = -5.08;
    standZ = THREE.MathUtils.clamp(tz, -4.85, -1.55);
  } else if (unit.type === 'aisle_cabinet') {
    if (unit.aisle === 'allee-3') {
      standX = 3.15;
    } else if (unit.aisle === 'allee-1') {
      standX = -3.0;
    } else {
      standX = 0.0;
    }
    standZ = THREE.MathUtils.clamp(tz, -4.85, -1.35);
  } else {
    const nx = Math.sin(unit.rotationY);
    const nz = Math.cos(unit.rotationY);
    standX = tx + nx * 1.15;
    standZ = tz + nz * 1.15;
  }

  return computeWalkPoseLookingAt(standX, standZ, tx, ty, tz, colliders);
}

/**
 * Keeps OrbitControls target cleanly inside the pharmacy footprint and prevents
 * camera clipping below the floor so users can never get lost in empty space.
 */
function clampControlsTarget(controls: OrbitControls, camera: THREE.PerspectiveCamera): void {
  const tx = controls.target.x;
  const ty = controls.target.y;
  const tz = controls.target.z;

  const cx = THREE.MathUtils.clamp(tx, TARGET_BOUNDS.minX, TARGET_BOUNDS.maxX);
  const cy = THREE.MathUtils.clamp(ty, TARGET_BOUNDS.minY, TARGET_BOUNDS.maxY);
  const cz = THREE.MathUtils.clamp(tz, TARGET_BOUNDS.minZ, TARGET_BOUNDS.maxZ);

  if (cx !== tx || cy !== ty || cz !== tz) {
    _scratchClampDelta.set(cx - tx, cy - ty, cz - tz);
    controls.target.set(cx, cy, cz);
    camera.position.add(_scratchClampDelta);
  }

  if (camera.position.y < 0.24) {
    camera.position.y = 0.24;
  }
}

function clampTargetTuple(target: Vector3Tuple): Vector3Tuple {
  return {
    x: THREE.MathUtils.clamp(target.x, TARGET_BOUNDS.minX, TARGET_BOUNDS.maxX),
    y: THREE.MathUtils.clamp(target.y, TARGET_BOUNDS.minY, TARGET_BOUNDS.maxY),
    z: THREE.MathUtils.clamp(target.z, TARGET_BOUNDS.minZ, TARGET_BOUNDS.maxZ),
  };
}

/**
 * Computes a direct face-to-face architectural elevation view aligned with the
 * outward normal of the chosen shelf/face (including both opposing faces of
 * Placard 2-Droite and the narrow Tableaux & Frigo corridor).
 */
function computeCompartmentFocusView(
  unit: Furniture3DUnit,
  comp: BuiltCompartment,
  unitGroup: THREE.Group,
  distanceScale = 1.0,
  section?: ShelfSection
): { position: Vector3Tuple; target: Vector3Tuple } {
  unitGroup.updateMatrixWorld(true);
  const isGridCell = comp.colonne !== undefined;
  const sectionOffsetX =
    !isGridCell && comp.compartmentType === 'shelf' && section
      ? comp.slotWidth * getShelfSectionOffsetRatio(section)
      : 0;
  _scratchSectionLocal.set(
    comp.localCenter.x + sectionOffsetX,
    comp.localCenter.y,
    comp.localCenter.z
  );
  _scratchWorldCenter.copy(_scratchSectionLocal).applyMatrix4(unitGroup.matrixWorld);

  const tx = _scratchWorldCenter.x;
  const ty = _scratchWorldCenter.y;
  const tz = _scratchWorldCenter.z;

  // Exact outward front normal of the shelf face
  const nx = Math.sin(unit.rotationY);
  const nz = Math.cos(unit.rotationY);
  const baseDist = Math.max(0.72, comp.focusDistance * distanceScale);

  const target = clampTargetTuple({ x: tx, y: ty, z: tz });

  if (unit.type === 'aisle_cabinet') {
    const isOpenRightFace = unit.aisle === 'allee-3';
    const faceDist = isGridCell
      ? isOpenRightFace
        ? THREE.MathUtils.clamp(baseDist * 0.95, 1.0, 2.05)
        : THREE.MathUtils.clamp(baseDist * 0.92, 0.95, 1.9)
      : isOpenRightFace
      ? THREE.MathUtils.clamp(baseDist * 0.88, 1.05, 2.55)
      : THREE.MathUtils.clamp(baseDist * 0.76, 1.0, 2.25);
    return {
      position: {
        x: THREE.MathUtils.clamp(tx + nx * faceDist, -6.4, 4.45),
        y: Math.max(0.45, ty + 0.05),
        z: tz + nz * faceDist,
      },
      target,
    };
  }

  if (unit.type === 'tableaux_cabinet' || unit.type === 'fridge') {
    const corridorDist = THREE.MathUtils.clamp(baseDist * 0.84, 1.05, 2.45);
    return {
      position: {
        x: tx + nx * corridorDist,
        y: Math.max(0.5, ty + 0.06),
        z: tz + nz * corridorDist,
      },
      target,
    };
  }

  if (unit.type === 'parapharmacy') {
    const faceDist = THREE.MathUtils.clamp(baseDist * 0.9, 1.15, 2.85);
    return {
      position: {
        x: tx + nx * faceDist,
        y: Math.max(0.5, ty + 0.06),
        z: tz + nz * faceDist,
      },
      target,
    };
  }

  if (unit.type === 'counter') {
    const faceDist = THREE.MathUtils.clamp(baseDist * 0.92, 0.95, 2.2);
    return {
      position: {
        x: tx + nx * faceDist,
        y: Math.max(0.55, ty + 0.12),
        z: tz + nz * faceDist,
      },
      target,
    };
  }

  // Back-counter glass blocks (Arrière-Gauche / Arrière-Droite)
  const faceDist = THREE.MathUtils.clamp(baseDist * 0.9, 1.1, 2.75);
  return {
    position: {
      x: tx + nx * faceDist,
      y: Math.max(0.52, ty + 0.06),
      z: tz + nz * faceDist,
    },
    target,
  };
}

/**
 * Progressive zoom factor that scales dynamically with distance:
 * very fine micro-steps close to a shelf, brisk steps in global overview.
 */
function computeProgressiveStepFactor(currentDist: number, direction: -1 | 1): number {
  const proximityT = THREE.MathUtils.clamp(
    (currentDist - CAMERA_MIN_DISTANCE) / 5.5,
    0.0,
    1.0
  );
  // Close to shelf (~0.45-1.2m): ~8% micro-step; Global view: ~28% brisk step
  const inStep = THREE.MathUtils.lerp(0.92, 0.72, proximityT);
  return direction < 0 ? inStep : 1 / inStep;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Pharmacy3DMap({
  layout,
  zones,
  medications,
  highlightedMedication,
  fallbackTarget = null,
  onHighlightMedication,
  onAddFallbackMedication,
  onClearHighlight,
  onSelectMedication,
  onPlaceMedicationHere,
  onQuickBatchAddMedication,
  onMoveMedicationToCompartment,
  onUpdateUnitSortingRule,
  onOpenStructureModal,
  isDark,
}: Pharmacy3DMapProps) {
  const fullscreenContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const search3dInputRef = useRef<HTMLInputElement | null>(null);
  const search3dContainerRef = useRef<HTMLDivElement | null>(null);
  const batchNameInputRef = useRef<HTMLInputElement | null>(null);
  const joystickPadRef = useRef<HTMLDivElement | null>(null);
  const joystickKnobRef = useRef<HTMLDivElement | null>(null);
  const joystickPointerIdRef = useRef<number | null>(null);
  const nativeFullscreenRef = useRef<boolean>(false);
  const savedOrbitViewRef = useRef<{ position: Vector3Tuple; target: Vector3Tuple } | null>(null);
  const focusZoomLevelRef = useRef<{ compKey: string; level: 'unit' | 'shelf' } | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [search3dQuery, setSearch3dQuery] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [internalHighlightedMed, setInternalHighlightedMed] = useState<Medication | null>(null);

  const [navigationMode, setNavigationMode] = useState<NavigationMode>('orbit');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('global');
  const [isolatedAisle, setIsolatedAisle] = useState<AisleId | null>(null);
  const [isolationEnabled, setIsolationEnabled] = useState<boolean>(true);
  const [selectedCompartment, setSelectedCompartment] =
    useState<SelectedCompartmentState | null>(null);

  // Scalable Bottom Sheet state (Aperçu compact vs Déplier en grand + filtre/tri + ajout en série + déplacer ici)
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [sheetMode, setSheetMode] = useState<'list' | 'batch-add' | 'move-here'>('list');
  const [sheetSearchQuery, setSheetSearchQuery] = useState('');
  const [sheetSortOrder, setSheetSortOrder] = useState<'asc' | 'desc'>('asc');
  const [sheetSectionFilter, setSheetSectionFilter] = useState<'all' | ShelfSection>('all');
  const [showWholeUnitMeds, setShowWholeUnitMeds] = useState(false);

  // Batch Add form state
  const [batchNom, setBatchNom] = useState('');
  const [batchDosage, setBatchDosage] = useState('');
  const [batchDci, setBatchDci] = useState('');
  const [batchSection, setBatchSection] = useState<ShelfSection>('milieu');
  const [batchColonne, setBatchColonne] = useState<1 | 2 | 3 | 4>(1);
  const [batchEtagere, setBatchEtagere] = useState<number>(1);
  const [batchAddedCount, setBatchAddedCount] = useState(0);
  const [batchLastAdded, setBatchLastAdded] = useState<string | null>(null);

  // Move-here picker state
  const [moveSearchQuery, setMoveSearchQuery] = useState('');
  const [moveSection, setMoveSection] = useState<ShelfSection>('milieu');
  const [moveColonne, setMoveColonne] = useState<1 | 2 | 3 | 4>(1);
  const [moveEtagere, setMoveEtagere] = useState<number>(1);
  const [lastMovedLabel, setLastMovedLabel] = useState<string | null>(null);

  // Inline sorting rule editor inside Bottom Sheet
  const [isEditingRule, setIsEditingRule] = useState(false);
  const [ruleDraft, setRuleDraft] = useState('');

  const activeHighlightedMedication = highlightedMedication ?? internalHighlightedMed;

  const zonesById = useMemo(
    () => Object.fromEntries(zones.map((z) => [z.id, z])),
    [zones]
  );

  const unitsById = useMemo(
    () => Object.fromEntries(layout.units.map((u) => [u.id, u])),
    [layout.units]
  );

  // Quick 3D search dropdown results (triggered from 2 characters, max 5 results)
  const quickSearchResults = useMemo(() => {
    if (search3dQuery.trim().length < 2) return [];
    return searchMedications(medications, search3dQuery, 'all').slice(0, 5);
  }, [medications, search3dQuery]);

  // Close 3D quick search dropdown when tapping outside
  useEffect(() => {
    const handleOutsidePointer = (event: PointerEvent) => {
      if (
        search3dContainerRef.current &&
        !search3dContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointer);
    return () => document.removeEventListener('pointerdown', handleOutsidePointer);
  }, []);

  // Map every medication to its resolved 3D compartment key, unitId, and section density (Gauche/Milieu/Droite)
  const {
    medsByCompartment,
    medsByUnit,
    medCountsByCompartment,
    medsDensityByCompartment,
  } = useMemo(() => {
    const byComp: Record<string, Medication[]> = {};
    const byUnit: Record<string, Medication[]> = {};
    const counts: Record<string, number> = {};
    const density: Record<string, CompartmentMedDensity> = {};

    for (const med of medications) {
      const resolved = resolveMedication3DLocation(med, layout);
      if (!resolved) continue;
      const key = makeCompartmentKey(
        resolved.unitId,
        resolved.compartmentType,
        resolved.compartmentIndex,
        resolved.colonne
      );
      if (!byComp[key]) byComp[key] = [];
      byComp[key].push(med);
      counts[key] = (counts[key] ?? 0) + 1;

      if (!density[key]) {
        density[key] = { total: 0, gauche: 0, milieu: 0, droite: 0 };
      }
      density[key].total += 1;
      const sec = sanitizeShelfSection(resolved.sectionEtagere) ?? 'milieu';
      density[key][sec] += 1;

      if (!byUnit[resolved.unitId]) byUnit[resolved.unitId] = [];
      byUnit[resolved.unitId].push(med);
    }

    for (const key of Object.keys(byComp)) {
      byComp[key].sort((a, b) => a.nomCommercial.localeCompare(b.nomCommercial, 'fr'));
    }
    for (const key of Object.keys(byUnit)) {
      byUnit[key].sort((a, b) => a.nomCommercial.localeCompare(b.nomCommercial, 'fr'));
    }

    return {
      medsByCompartment: byComp,
      medsByUnit: byUnit,
      medCountsByCompartment: counts,
      medsDensityByCompartment: density,
    };
  }, [medications, layout]);

  const medsDensityRef = useRef(medsDensityByCompartment);
  medsDensityRef.current = medsDensityByCompartment;

  // Resolved pulsing target when arriving via "Voir en 3D" or quick 3D search
  const resolvedHighlight = useMemo(() => {
    if (!activeHighlightedMedication) return null;
    return resolveMedication3DLocation(activeHighlightedMedication, layout);
  }, [activeHighlightedMedication, layout]);

  // Unified guidance target (either a real medication or a fallback rule cabinet)
  const activeGuidance = useMemo(() => {
    if (activeHighlightedMedication && resolvedHighlight) {
      const unit = unitsById[resolvedHighlight.unitId];
      if (!unit) return null;
      const zone = zonesById[activeHighlightedMedication.zoneId] ?? zonesById[unit.zoneId];
      const route = buildGuidanceRouteInfo(
        unit,
        resolvedHighlight.compartmentType,
        resolvedHighlight.compartmentIndex,
        undefined,
        undefined,
        resolvedHighlight.colonne
      );
      const section =
        resolvedHighlight.compartmentType === 'shelf' && resolvedHighlight.colonne === undefined
          ? resolvedHighlight.sectionEtagere
          : undefined;
      const compLabel = formatCompartmentName(
        unit,
        resolvedHighlight.compartmentType,
        resolvedHighlight.compartmentIndex,
        resolvedHighlight.colonne
      );
      return {
        kind: 'medication' as const,
        key: `med:${activeHighlightedMedication.id}:${resolvedHighlight.unitId}:${resolvedHighlight.compartmentType}:${resolvedHighlight.compartmentIndex}:${resolvedHighlight.colonne ?? 'std'}:${section ?? 'milieu'}`,
        medication: activeHighlightedMedication,
        unit,
        unitId: resolvedHighlight.unitId,
        compartmentType: resolvedHighlight.compartmentType,
        compartmentIndex: resolvedHighlight.compartmentIndex,
        colonne: resolvedHighlight.colonne,
        sectionEtagere: section,
        displayName:
          activeHighlightedMedication.dosage &&
          activeHighlightedMedication.dosage !== 'Standard'
            ? `${activeHighlightedMedication.nomCommercial} ${activeHighlightedMedication.dosage}`
            : activeHighlightedMedication.nomCommercial,
        spriteSubtitle: section
          ? `${compLabel} · ${formatShelfSectionLabel(section)}`
          : compLabel,
        accentColor: zone?.couleur ?? getUnitZoneColor(unit, zonesById),
        route,
      };
    }

    if (fallbackTarget) {
      const unit = unitsById[fallbackTarget.unitId];
      if (!unit) return null;
      const zone = zonesById[fallbackTarget.zoneId] ?? zonesById[unit.zoneId];
      const route = buildGuidanceRouteInfo(
        unit,
        fallbackTarget.compartmentType,
        fallbackTarget.compartmentIndex,
        undefined,
        undefined,
        fallbackTarget.colonne
      );
      return {
        kind: 'fallback' as const,
        key: `fallback:${fallbackTarget.query}:${fallbackTarget.unitId}:${fallbackTarget.compartmentType}:${fallbackTarget.compartmentIndex}:${fallbackTarget.colonne ?? 'std'}`,
        fallback: fallbackTarget,
        unit,
        unitId: fallbackTarget.unitId,
        compartmentType: fallbackTarget.compartmentType,
        compartmentIndex: fallbackTarget.compartmentIndex,
        colonne: fallbackTarget.colonne,
        sectionEtagere: undefined as ShelfSection | undefined,
        displayName: fallbackTarget.query,
        spriteSubtitle: fallbackTarget.reason,
        accentColor: zone?.couleur ?? getUnitZoneColor(unit, zonesById),
        route,
      };
    }

    return null;
  }, [activeHighlightedMedication, resolvedHighlight, fallbackTarget, unitsById, zonesById]);

  // Mutable refs for Three.js engine (prevents canvas teardown on React state updates)
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    skyTexture: THREE.CanvasTexture | null;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    built: BuiltPharmacyScene | null;
    guidanceVisual: GuidancePathVisuals | null;
    isSoftwareGl: boolean;
    isDark: boolean;
    requestRender: () => void;
    syncCanvasSize: () => void;
    navigationMode: NavigationMode;
    transition: CameraTransitionState | null;
    walkTransition: WalkTransitionState | null;
    walkPose: WalkPose;
    walkColliders: Collider2D[];
    walkPressedKeys: Set<string>;
    joystickInput: { x: number; y: number };
    continuousZoomDir: -1 | 0 | 1;
    focusedUnitIds: Set<string> | null;
    fadeLeftWall: boolean;
    selectedKey: string | null;
    pulsingKey: string | null;
    syncVisualStates: (elapsedSec?: number) => void;
    pulseActive: boolean;
  } | null>(null);

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const isolationEnabledRef = useRef(isolationEnabled);
  isolationEnabledRef.current = isolationEnabled;

  const navigationModeRef = useRef(navigationMode);
  navigationModeRef.current = navigationMode;

  // Hold-to-zoom state for floating +/- buttons
  const holdZoomRef = useRef<{
    timerId: number | null;
    activeDir: -1 | 0 | 1;
    isHolding: boolean;
    pointerId: number | null;
    lastPointerHandledTs: number;
  }>({
    timerId: null,
    activeDir: 0,
    isHolding: false,
    pointerId: null,
    lastPointerHandledTs: 0,
  });

  // Compute which units are currently opaque (null = all opaque)
  // In Walk mode, keep all furniture 100% opaque for realistic first-person immersion
  const focusedUnitIds = useMemo(() => {
    if (navigationMode === 'walk') return null;
    if (!isolationEnabled) return null;
    if (
      (activePreset === 'global' || activePreset === 'top') &&
      !isolatedAisle &&
      !selectedCompartment &&
      !activeGuidance
    ) {
      return null;
    }
    if (activeGuidance && activePreset !== 'global' && activePreset !== 'top') {
      return new Set([activeGuidance.unitId]);
    }
    const focusedUnit =
      selectedCompartment?.unitId ?? (isolatedAisle ? null : activeGuidance?.unitId ?? null);
    return getFocusedUnitIds(layout, isolatedAisle, focusedUnit);
  }, [
    navigationMode,
    isolationEnabled,
    activePreset,
    layout,
    isolatedAisle,
    selectedCompartment,
    activeGuidance,
  ]);

  // Automatically fade the left backroom wall + separation stub when inspecting Tableaux & Frigo in Orbit mode
  const shouldFadeLeftWall = useMemo(() => {
    if (navigationMode === 'walk') return false;
    if (!isolationEnabled) return false;
    return (
      activePreset === 'tableaux-frigo' ||
      isolatedAisle === 'tableaux-frigo' ||
      selectedCompartment?.unitId === 'tableaux' ||
      selectedCompartment?.unitId === 'frigo' ||
      activeGuidance?.unitId === 'tableaux' ||
      activeGuidance?.unitId === 'frigo'
    );
  }, [
    navigationMode,
    isolationEnabled,
    activePreset,
    isolatedAisle,
    selectedCompartment,
    activeGuidance,
  ]);

  const pendingCameraViewRef = useRef<{
    position: Vector3Tuple;
    target: Vector3Tuple;
  } | null>(null);

  const animateCameraTo = useCallback(
    (position: Vector3Tuple, target: Vector3Tuple, durationMs = CAMERA_GLIDE_MS) => {
      const clampedTarget = clampTargetTuple(target);
      const clampedPos: Vector3Tuple = {
        x: position.x,
        y: Math.max(0.24, position.y),
        z: position.z,
      };
      const engine = engineRef.current;
      if (!engine) {
        pendingCameraViewRef.current = { position: clampedPos, target: clampedTarget };
        return;
      }
      pendingCameraViewRef.current = null;
      engine.continuousZoomDir = 0;
      engine.transition = {
        startPos: engine.camera.position.clone(),
        endPos: new THREE.Vector3(clampedPos.x, clampedPos.y, clampedPos.z),
        startTarget: engine.controls.target.clone(),
        endTarget: new THREE.Vector3(clampedTarget.x, clampedTarget.y, clampedTarget.z),
        startTime: null,
        durationMs: Math.max(120, durationMs),
      };
      engine.requestRender();
    },
    []
  );

  const animateWalkTo = useCallback((targetPose: WalkPose, durationMs = WALK_GLIDE_MS) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.transition = null;
    engine.continuousZoomDir = 0;
    const safe = pushOutCircleAABB(
      targetPose.x,
      targetPose.z,
      WALK_PLAYER_RADIUS,
      engine.walkColliders
    );
    const clampedPitch = THREE.MathUtils.clamp(targetPose.pitch, -WALK_MAX_PITCH, WALK_MAX_PITCH);
    const normYaw = normalizeAngle(targetPose.yaw);
    if (durationMs <= 0) {
      engine.walkTransition = null;
      engine.walkPose.x = safe.x;
      engine.walkPose.z = safe.z;
      engine.walkPose.yaw = normYaw;
      engine.walkPose.pitch = clampedPitch;
    } else {
      engine.walkTransition = {
        startX: engine.walkPose.x,
        endX: safe.x,
        startZ: engine.walkPose.z,
        endZ: safe.z,
        startYaw: engine.walkPose.yaw,
        endYaw: normYaw,
        startPitch: engine.walkPose.pitch,
        endPitch: clampedPitch,
        startTime: null,
        durationMs: Math.max(120, durationMs),
      };
    }
    engine.requestRender();
  }, []);

  const resetJoystickVisual = useCallback(() => {
    joystickPointerIdRef.current = null;
    if (joystickKnobRef.current) {
      joystickKnobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    if (engineRef.current) {
      engineRef.current.joystickInput.x = 0;
      engineRef.current.joystickInput.y = 0;
    }
  }, []);

  // Switch instantaneously between Orbit mode (OrbitControls, FOV 42°) and Walk mode (y=1.60, FOV 62°)
  const handleSetNavigationMode = useCallback(
    (nextMode: NavigationMode, options?: { skipOrbitRestore?: boolean }) => {
      if (navigationModeRef.current === nextMode) return;
      const engine = engineRef.current;

      navigationModeRef.current = nextMode;
      setNavigationMode(nextMode);
      resetJoystickVisual();

      if (!engine) return;

      engine.walkPressedKeys.clear();
      engine.transition = null;
      engine.walkTransition = null;
      engine.continuousZoomDir = 0;

      if (nextMode === 'walk') {
        // Save current orbit camera view so returning to Orbit feels seamless
        savedOrbitViewRef.current = {
          position: {
            x: engine.camera.position.x,
            y: engine.camera.position.y,
            z: engine.camera.position.z,
          },
          target: {
            x: engine.controls.target.x,
            y: engine.controls.target.y,
            z: engine.controls.target.z,
          },
        };
        engine.navigationMode = 'walk';
        engine.controls.enabled = false;
        engine.camera.fov = WALK_FOV;
        engine.camera.updateProjectionMatrix();

        // Start behind the counter facing the Entrée arrière passage
        const startSafe = pushOutCircleAABB(
          WALK_START_POSE.x,
          WALK_START_POSE.z,
          WALK_PLAYER_RADIUS,
          engine.walkColliders
        );
        engine.walkPose = {
          x: startSafe.x,
          z: startSafe.z,
          yaw: WALK_START_POSE.yaw,
          pitch: WALK_START_POSE.pitch,
        };
        engine.camera.position.set(engine.walkPose.x, WALK_EYE_HEIGHT, engine.walkPose.z);
        engine.camera.rotation.order = 'YXZ';
        engine.camera.rotation.set(engine.walkPose.pitch, engine.walkPose.yaw, 0, 'YXZ');
        engine.requestRender();
      } else {
        engine.navigationMode = 'orbit';
        engine.camera.fov = ORBIT_FOV;
        engine.camera.updateProjectionMatrix();
        engine.camera.rotation.order = 'XYZ';
        engine.controls.enabled = true;

        if (!options?.skipOrbitRestore) {
          const restoreView = savedOrbitViewRef.current ?? {
            position: CAMERA_PRESETS[0].position,
            target: CAMERA_PRESETS[0].target,
          };
          // Put OrbitControls target in front of the current eye position before gliding out smoothly
          const lookDist = 2.0;
          const lookX = engine.walkPose.x - Math.sin(engine.walkPose.yaw) * lookDist;
          const lookZ = engine.walkPose.z - Math.cos(engine.walkPose.yaw) * lookDist;
          engine.controls.target.set(
            THREE.MathUtils.clamp(lookX, TARGET_BOUNDS.minX, TARGET_BOUNDS.maxX),
            1.15,
            THREE.MathUtils.clamp(lookZ, TARGET_BOUNDS.minZ, TARGET_BOUNDS.maxZ)
          );
          engine.controls.update();
          animateCameraTo(restoreView.position, restoreView.target, CAMERA_GLIDE_MS);
        } else {
          engine.requestRender();
        }
      }
    },
    [animateCameraTo, resetJoystickVisual]
  );

  // Smoothly focus camera directly face-to-face onto a specific compartment (Orbit OR Walk mode)
  const focusCompartment = useCallback(
    (
      unitId: string,
      compartmentType: CompartmentType,
      compartmentIndex: number,
      distanceScale = 1.0,
      durationMs = CAMERA_GLIDE_MS,
      section?: ShelfSection,
      colonne?: number
    ) => {
      const unit = layoutRef.current.units.find((u) => u.id === unitId);
      if (!unit) return;

      const engine = engineRef.current;
      const key = makeCompartmentKey(unitId, compartmentType, compartmentIndex, colonne);
      const builtComp = engine?.built?.compartmentsByKey.get(key);
      const builtUnit = engine?.built?.unitsById.get(unitId);

      // In Walk mode, glide smoothly to a clear standing spot right in front of the targeted shelf/drawer
      if (navigationModeRef.current === 'walk' && engine) {
        const walkTarget = computeWalkPoseForCompartment(
          unit,
          builtComp,
          builtUnit?.group,
          engine.walkColliders
        );
        animateWalkTo(walkTarget, Math.max(WALK_GLIDE_MS, durationMs));
        return;
      }

      if (builtComp && builtUnit) {
        const closeView = computeCompartmentFocusView(
          unit,
          builtComp,
          builtUnit.group,
          distanceScale,
          section
        );
        animateCameraTo(closeView.position, closeView.target, durationMs);
      } else {
        const unitView = getCameraViewForUnit(unit);
        animateCameraTo(unitView.position, unitView.target, durationMs);
      }
    },
    [animateCameraTo, animateWalkTo]
  );

  // Trigger camera glide, isolation, and selection when activeGuidance changes ("Voir en 3D" / search / fallback)
  const lastFocusedGuidanceKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!activeGuidance) {
      lastFocusedGuidanceKeyRef.current = null;
      return;
    }
    if (lastFocusedGuidanceKeyRef.current === activeGuidance.key) {
      return;
    }
    lastFocusedGuidanceKeyRef.current = activeGuidance.key;
    triggerHapticFeedback();

    setSelectedCompartment({
      unitId: activeGuidance.unitId,
      compartmentType: activeGuidance.compartmentType,
      compartmentIndex: activeGuidance.compartmentIndex,
      colonne: activeGuidance.colonne,
    });
    setActivePreset(getCameraPresetForUnit(activeGuidance.unit));
    if (navigationModeRef.current !== 'walk') {
      setIsolatedAisle(activeGuidance.unit.aisle);
      setIsolationEnabled(true);
    }
    setIsEditingRule(false);
    focusZoomLevelRef.current = {
      compKey: makeCompartmentKey(
        activeGuidance.unitId,
        activeGuidance.compartmentType,
        activeGuidance.compartmentIndex,
        activeGuidance.colonne
      ),
      level: 'shelf',
    };

    focusCompartment(
      activeGuidance.unitId,
      activeGuidance.compartmentType,
      activeGuidance.compartmentIndex,
      0.95,
      CAMERA_GLIDE_MS,
      activeGuidance.sectionEtagere,
      activeGuidance.colonne
    );
  }, [activeGuidance, focusCompartment]);

  const handleSelectQuick3DResult = useCallback(
    (medication: Medication) => {
      setSearch3dQuery(medication.nomCommercial);
      setIsSearchDropdownOpen(false);
      search3dInputRef.current?.blur();
      triggerHapticFeedback();
      // Force re-focus even if selecting the same medication again
      lastFocusedGuidanceKeyRef.current = null;
      if (onHighlightMedication) {
        onHighlightMedication(medication);
      } else {
        setInternalHighlightedMed(medication);
      }
    },
    [onHighlightMedication]
  );

  const handleClear3DSearchAndFocus = useCallback(() => {
    setSearch3dQuery('');
    setIsSearchDropdownOpen(false);
    search3dInputRef.current?.focus();
  }, []);

  const handleClearAllGuidance = useCallback(() => {
    setInternalHighlightedMed(null);
    lastFocusedGuidanceKeyRef.current = null;
    onClearHighlight();
  }, [onClearHighlight]);

  // Select a camera preset from the horizontal bar (stays in Walk mode for walkable aisle shortcuts!)
  const handleSelectCameraPreset = useCallback(
    (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setActivePreset(presetId);

      if (navigationModeRef.current === 'walk') {
        if (presetId === 'global' || presetId === 'top') {
          // Aerial overview presets switch cleanly back to Orbit mode
          setIsolatedAisle(null);
          setIsolationEnabled(false);
          setSelectedCompartment(null);
          handleSetNavigationMode('orbit', { skipOrbitRestore: true });
          animateCameraTo(preset.position, preset.target, CAMERA_GLIDE_MS);
          return;
        }
        const engine = engineRef.current;
        const walkPose = computeWalkPoseForPreset(presetId, engine?.walkColliders ?? []);
        animateWalkTo(walkPose, WALK_GLIDE_MS);
        return;
      }

      setIsolatedAisle(preset.isolateAisle);
      if (preset.isolateAisle !== null) {
        setIsolationEnabled(true);
      } else {
        // Global & Top views restore full 100% opacity across all furniture
        setIsolationEnabled(false);
        setSelectedCompartment(null);
      }
      animateCameraTo(preset.position, preset.target, CAMERA_GLIDE_MS);
    },
    [animateCameraTo, animateWalkTo, handleSetNavigationMode]
  );

  // Fullscreen management (CSS fixed inset-0 guaranteed on iOS Safari / PWA / iframe + silent native API)
  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    try {
      const docEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (typeof docEl.requestFullscreen === 'function') {
        const result = docEl.requestFullscreen();
        if (result && typeof result.catch === 'function') {
          result.catch(() => {
            // Silent fallback to CSS fullscreen
          });
        }
      } else if (typeof docEl.webkitRequestFullscreen === 'function') {
        docEl.webkitRequestFullscreen();
      }
    } catch {
      // Silent fallback to CSS fullscreen
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
        const result = doc.exitFullscreen();
        if (result && typeof result.catch === 'function') {
          result.catch(() => {
            // Ignore exitFullscreen rejection
          });
        }
      } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
        doc.webkitExitFullscreen();
      }
    } catch {
      // Silent fallback
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

  // Synchronize native fullscreenchange, lock background scroll in fullscreen, & handle Escape key
  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    const onFullscreenChange = () => {
      const activeEl = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      if (activeEl) {
        nativeFullscreenRef.current = true;
      } else if (nativeFullscreenRef.current) {
        nativeFullscreenRef.current = false;
        setIsFullscreen(false);
      }
      window.requestAnimationFrame(() => {
        engineRef.current?.syncCanvasSize();
      });
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) {
      window.requestAnimationFrame(() => {
        engineRef.current?.syncCanvasSize();
      });
      return;
    }

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDownEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isEditableElement(event.target)) return;
      event.preventDefault();
      exitFullscreen();
    };
    window.addEventListener('keydown', onKeyDownEscape);

    const raf1 = window.requestAnimationFrame(() => {
      engineRef.current?.syncCanvasSize();
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.removeEventListener('keydown', onKeyDownEscape);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isFullscreen, exitFullscreen]);

  // Exit native fullscreen cleanly if the component unmounts while in fullscreen
  useEffect(() => {
    return () => {
      try {
        if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          document.exitFullscreen().catch(() => {});
        }
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  // Desktop keyboard walking controls (ZQSD AZERTY, WASD QWERTY, Arrow keys) — ignored inside search/inputs
  useEffect(() => {
    const WALK_KEYS = new Set([
      'z',
      'q',
      's',
      'd',
      'w',
      'a',
      'arrowup',
      'arrowdown',
      'arrowleft',
      'arrowright',
    ]);

    const onKeyDown = (event: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine || engine.navigationMode !== 'walk') return;
      if (isEditableElement(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const key = event.key.toLowerCase();
      if (!WALK_KEYS.has(key)) return;

      if (key.startsWith('arrow')) {
        event.preventDefault();
      }
      engine.walkTransition = null;
      if (!engine.walkPressedKeys.has(key)) {
        engine.walkPressedKeys.add(key);
        engine.requestRender();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const key = event.key.toLowerCase();
      if (engine.walkPressedKeys.has(key)) {
        engine.walkPressedKeys.delete(key);
      }
    };

    const onWindowBlur = () => {
      const engine = engineRef.current;
      if (engine) {
        engine.walkPressedKeys.clear();
        engine.joystickInput.x = 0;
        engine.joystickInput.y = 0;
      }
      resetJoystickVisual();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [resetJoystickVisual]);

  // Virtual joystick touch/pointer handlers (smooth proportional movement, supports multi-touch look simultaneously)
  const updateJoystickFromClientPoint = useCallback((clientX: number, clientY: number) => {
    const pad = joystickPadRef.current;
    const engine = engineRef.current;
    if (!pad || !engine) return;

    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > JOYSTICK_MAX_RADIUS_PX) {
      const scale = JOYSTICK_MAX_RADIUS_PX / dist;
      dx *= scale;
      dy *= scale;
    }

    if (joystickKnobRef.current) {
      joystickKnobRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0px)`;
    }

    const normX = dx / JOYSTICK_MAX_RADIUS_PX;
    const normY = -dy / JOYSTICK_MAX_RADIUS_PX; // Up = forward (+1)
    const normMag = Math.hypot(normX, normY);

    if (normMag < JOYSTICK_DEADZONE) {
      engine.joystickInput.x = 0;
      engine.joystickInput.y = 0;
    } else {
      const scaled = (normMag - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE);
      engine.joystickInput.x = (normX / normMag) * scaled;
      engine.joystickInput.y = (normY / normMag) * scaled;
      engine.walkTransition = null;
      engine.requestRender();
    }
  }, []);

  const handleJoystickPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.stopPropagation();
      event.preventDefault();
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      joystickPointerIdRef.current = event.pointerId;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      updateJoystickFromClientPoint(event.clientX, event.clientY);
    },
    [updateJoystickFromClientPoint]
  );

  const handleJoystickPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (joystickPointerIdRef.current !== event.pointerId) return;
      event.stopPropagation();
      event.preventDefault();
      updateJoystickFromClientPoint(event.clientX, event.clientY);
    },
    [updateJoystickFromClientPoint]
  );

  const handleJoystickPointerEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (joystickPointerIdRef.current !== event.pointerId) return;
      event.stopPropagation();
      resetJoystickVisual();
    },
    [resetJoystickVisual]
  );

  // Surgical progressive single-tap zoom (slows automatically when very close to a shelf)
  const handleProgressiveStepZoom = useCallback(
    (direction: -1 | 1) => {
      const engine = engineRef.current;
      if (!engine) return;
      const basePos = engine.transition?.endPos ?? engine.camera.position;
      const baseTarget = engine.transition?.endTarget ?? engine.controls.target;
      _scratchZoomVec.copy(basePos).sub(baseTarget);
      const currentDist = _scratchZoomVec.length();
      if (currentDist < 0.001) return;

      const scaleFactor = computeProgressiveStepFactor(currentDist, direction);
      const nextDist = THREE.MathUtils.clamp(
        currentDist * scaleFactor,
        CAMERA_MIN_DISTANCE,
        CAMERA_MAX_DISTANCE
      );
      _scratchZoomVec.multiplyScalar(nextDist / currentDist).add(baseTarget);

      animateCameraTo(
        { x: _scratchZoomVec.x, y: Math.max(0.24, _scratchZoomVec.y), z: _scratchZoomVec.z },
        { x: baseTarget.x, y: baseTarget.y, z: baseTarget.z },
        CAMERA_ZOOM_STEP_MS
      );
    },
    [animateCameraTo]
  );

  // Stop any continuous press-and-hold zoom cleanly
  const stopHoldZoom = useCallback(
    (triggerTapIfShort = false) => {
      const hold = holdZoomRef.current;
      if (hold.timerId !== null) {
        window.clearTimeout(hold.timerId);
        hold.timerId = null;
      }
      const prevDir = hold.activeDir;
      const wasHolding = hold.isHolding;
      hold.activeDir = 0;
      hold.isHolding = false;
      hold.pointerId = null;

      if (engineRef.current) {
        engineRef.current.continuousZoomDir = 0;
      }

      if (prevDir !== 0) {
        hold.lastPointerHandledTs = performance.now();
      }

      if (triggerTapIfShort && !wasHolding && prevDir !== 0) {
        handleProgressiveStepZoom(prevDir);
      }
    },
    [handleProgressiveStepZoom]
  );

  const handleZoomButtonClick = useCallback(
    (direction: -1 | 1) => {
      // Ignore the trailing click after pointerup; handle synthetic/keyboard clicks
      if (performance.now() - holdZoomRef.current.lastPointerHandledTs < 400) {
        return;
      }
      handleProgressiveStepZoom(direction);
    },
    [handleProgressiveStepZoom]
  );

  const startHoldZoom = useCallback(
    (direction: -1 | 1, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      stopHoldZoom(false);

      const hold = holdZoomRef.current;
      hold.activeDir = direction;
      hold.isHolding = false;
      hold.pointerId = event.pointerId;

      hold.timerId = window.setTimeout(() => {
        hold.timerId = null;
        if (hold.activeDir !== direction) return;
        hold.isHolding = true;
        const engine = engineRef.current;
        if (engine) {
          engine.transition = null;
          engine.continuousZoomDir = direction;
          engine.requestRender();
        }
      }, HOLD_ZOOM_DELAY_MS);
    },
    [stopHoldZoom]
  );

  // Ensure hold-zoom stops if window loses focus or component unmounts
  useEffect(() => {
    const handleBlur = () => stopHoldZoom(false);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      stopHoldZoom(false);
    };
  }, [stopHoldZoom]);

  // Focus button on the right-side floating touch bar:
  // Smartly toggles between Vue Meuble (all levels visible) and Gros plan Étagère (full-frame shelf)
  const handleFocusSelected = useCallback(() => {
    const targetComp =
      selectedCompartment ??
      (activeGuidance
        ? {
            unitId: activeGuidance.unitId,
            compartmentType: activeGuidance.compartmentType,
            compartmentIndex: activeGuidance.compartmentIndex,
            colonne: activeGuidance.colonne,
          }
        : null);

    if (targetComp) {
      const unit = unitsById[targetComp.unitId];
      const compKey = makeCompartmentKey(
        targetComp.unitId,
        targetComp.compartmentType,
        targetComp.compartmentIndex,
        targetComp.colonne
      );

      if (navigationModeRef.current === 'walk') {
        if (unit) {
          setActivePreset(getCameraPresetForUnit(unit));
        }
        focusCompartment(
          targetComp.unitId,
          targetComp.compartmentType,
          targetComp.compartmentIndex,
          1.0,
          CAMERA_GLIDE_MS,
          undefined,
          targetComp.colonne
        );
        return;
      }

      if (unit) {
        setIsolationEnabled(true);
        setIsolatedAisle(unit.aisle);
        setActivePreset(getCameraPresetForUnit(unit));
      }

      const prevZoom = focusZoomLevelRef.current;
      const nextLevel: 'unit' | 'shelf' =
        prevZoom && prevZoom.compKey === compKey && prevZoom.level === 'shelf'
          ? 'unit'
          : 'shelf';
      focusZoomLevelRef.current = { compKey, level: nextLevel };
      triggerHapticFeedback();

      if (nextLevel === 'unit' && unit) {
        const unitView = getCameraViewForUnit(unit);
        animateCameraTo(unitView.position, unitView.target, CAMERA_GLIDE_MS);
      } else {
        focusCompartment(
          targetComp.unitId,
          targetComp.compartmentType,
          targetComp.compartmentIndex,
          0.82,
          CAMERA_GLIDE_MS,
          activeGuidance?.unitId === targetComp.unitId &&
            activeGuidance.compartmentIndex === targetComp.compartmentIndex
            ? activeGuidance.sectionEtagere
            : undefined,
          targetComp.colonne
        );
      }
      return;
    }

    if (navigationModeRef.current === 'walk') {
      const walkPresetId: CameraPresetId =
        activePreset === 'global' || activePreset === 'top' ? 'comptoir' : activePreset;
      handleSelectCameraPreset(walkPresetId);
      return;
    }

    // If nothing is selected yet, smoothly frame the active preset (or Comptoir & Arrière from Global)
    const fallbackPresetId: CameraPresetId = activePreset === 'global' ? 'comptoir' : activePreset;
    handleSelectCameraPreset(fallbackPresetId);
  }, [
    selectedCompartment,
    activeGuidance,
    unitsById,
    focusCompartment,
    animateCameraTo,
    activePreset,
    handleSelectCameraPreset,
  ]);

  // Reset view: in Walk mode returns behind counter facing Entrée arrière; in Orbit mode returns to Vue globale
  const handleResetView = useCallback(() => {
    if (navigationModeRef.current === 'walk') {
      setActivePreset('comptoir');
      animateWalkTo(WALK_START_POSE, WALK_GLIDE_MS);
      return;
    }
    handleSelectCameraPreset('global');
  }, [animateWalkTo, handleSelectCameraPreset]);

  // Initialize Three.js WebGLRenderer, Scene, Lights, RoomEnvironment & OrbitControls ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL indisponible sur ce navigateur.');
      return;
    }

    setWebglError(null);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.12 : 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initWidth = Math.max(300, mount.clientWidth || 640);
    const initHeight = Math.max(320, mount.clientHeight || 480);
    renderer.setSize(initWidth, initHeight, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.overscrollBehavior = 'none';
    renderer.domElement.style.userSelect = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialSkyTex = createSkyGradientTexture(isDark);
    scene.background = initialSkyTex;
    scene.fog = new THREE.Fog(isDark ? 0x0b111a : 0xf6f7f9, 24, 48);

    // Local 100% offline studio environment (RoomEnvironment + PMREM) for soft glass, fridge & chrome reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = isDark ? 0.58 : 0.86;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera positioned at Vue globale initially (near = 0.04 prevents close-up geometry clipping)
    const globalPreset = CAMERA_PRESETS[0];
    const camera = new THREE.PerspectiveCamera(
      ORBIT_FOV,
      initWidth / initHeight,
      CAMERA_NEAR_PLANE,
      90
    );
    camera.position.set(
      globalPreset.position.x,
      globalPreset.position.y,
      globalPreset.position.z
    );

    // Calibrated 3-Point Architectural Lighting Rig (separate tuning for Light #F6F7F9 & Dark #0B111A)
    const hemiLight = new THREE.HemisphereLight(
      isDark ? 0x93c5fd : 0xffffff,
      isDark ? 0x0d1524 : 0x9aa8bc,
      isDark ? 0.56 : 0.78
    );
    hemiLight.position.set(0, 14, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      isDark ? 0xf8fafc : 0xfff8ee,
      isDark ? 1.38 : 1.48
    );
    keyLight.position.set(7.5, 14.0, 9.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.radius = 3;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 36;
    const shadowBound = 10.0;
    keyLight.shadow.camera.left = -shadowBound;
    keyLight.shadow.camera.right = shadowBound;
    keyLight.shadow.camera.top = shadowBound;
    keyLight.shadow.camera.bottom = -shadowBound;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      isDark ? 0x60a5fa : 0xcbdcf5,
      isDark ? 0.44 : 0.48
    );
    rimLight.position.set(-7.5, 6.8, -8.5);
    scene.add(rimLight);

    // OrbitControls tuned for surgical close-up inspection on mobile touch + desktop
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(
      globalPreset.target.x,
      globalPreset.target.y,
      globalPreset.target.z
    );
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 1.15;
    controls.panSpeed = 0.8;
    controls.zoomToCursor = true;
    controls.minPolarAngle = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04; // Never clip below floor
    controls.minDistance = CAMERA_MIN_DISTANCE;
    controls.maxDistance = CAMERA_MAX_DISTANCE;
    controls.screenSpacePanning = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    clampControlsTarget(controls, camera);
    controls.update();

    const syncAdaptiveZoomSpeed = () => {
      const dist = camera.position.distanceTo(controls.target);
      const distT = THREE.MathUtils.clamp((dist - CAMERA_MIN_DISTANCE) / 6.5, 0, 1);
      // Ultra-fine surgical zoom close to a shelf (0.36), fast & responsive in global view (1.45)
      controls.zoomSpeed = THREE.MathUtils.lerp(0.36, 1.45, distT);
    };
    syncAdaptiveZoomSpeed();

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastFrameTime = performance.now();

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl && gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyUnitOpacityFactor = (
      builtUnit: BuiltPharmacyScene['unitsById'] extends Map<string, infer U> ? U : never,
      opacityFactor: number,
      darkTheme: boolean,
      selectedKey: string | null,
      pulsingKey: string | null
    ) => {
      const isFaded = opacityFactor < 0.99;

      for (const mat of builtUnit.structuralMaterials) {
        const m = mat as THREE.MeshStandardMaterial;
        if (m.userData.origTransparent === undefined) {
          m.userData.origTransparent = m.transparent;
          m.userData.origOpacity = m.opacity;
          m.userData.origDepthWrite = m.depthWrite;
        }
        const origOpacity =
          typeof m.userData.origOpacity === 'number' ? m.userData.origOpacity : 1.0;
        const nextTransparent = isFaded ? true : Boolean(m.userData.origTransparent);
        const changed = m.transparent !== nextTransparent;
        m.transparent = nextTransparent;
        m.opacity = isFaded ? Math.min(origOpacity, origOpacity * opacityFactor) : origOpacity;
        m.depthWrite = isFaded ? false : Boolean(m.userData.origDepthWrite);
        if (changed) {
          m.needsUpdate = true;
        }
      }

      for (const edgeMat of builtUnit.edgeMaterials) {
        if (edgeMat.userData.origOpacity === undefined) {
          edgeMat.userData.origOpacity = edgeMat.opacity;
        }
        const origEdgeOpacity =
          typeof edgeMat.userData.origOpacity === 'number'
            ? edgeMat.userData.origOpacity
            : 0.65;
        edgeMat.opacity = isFaded
          ? origEdgeOpacity * (0.28 + 0.72 * opacityFactor)
          : origEdgeOpacity;
      }

      if (builtUnit.contactShadowMaterial) {
        const baseShadowOpacity = darkTheme ? 0.62 : 0.44;
        builtUnit.contactShadowMaterial.opacity = isFaded
          ? baseShadowOpacity * Math.max(0.08, opacityFactor)
          : baseShadowOpacity;
      }

      for (const comp of builtUnit.compartments) {
        const isPulsing = comp.key === pulsingKey;
        const isSelected = comp.key === selectedKey;
        if (isPulsing || isSelected) continue;
        const mat = comp.visualMaterial;
        const prevTransparent = mat.transparent;
        if (isFaded) {
          mat.transparent = true;
          mat.opacity = Math.min(comp.baseOpacity, comp.baseOpacity * opacityFactor);
          mat.depthWrite = false;
        } else {
          mat.transparent = comp.baseTransparent;
          mat.opacity = comp.baseOpacity;
          mat.depthWrite = comp.baseDepthWrite;
        }
        if (mat.transparent !== prevTransparent) {
          mat.needsUpdate = true;
        }
      }
    };

    const syncVisualStates = (elapsedSec = 0) => {
      const engine = engineRef.current;
      if (!engine?.built) return;

      const { unitsById: builtUnits } = engine.built;
      const focusedSet = engine.focusedUnitIds;
      const selectedKey = engine.selectedKey;
      const pulsingKey = engine.pulsingKey;
      const darkTheme = engine.isDark;
      const pulseWave = 0.5 + 0.5 * Math.sin(elapsedSec * 5.2);

      for (const builtUnit of builtUnits.values()) {
        const isIsolatedOut = focusedSet !== null && !focusedSet.has(builtUnit.unitId);
        const unitOpacity = builtUnit.isCameraOccluded
          ? Math.min(builtUnit.currentOpacity, 0.1)
          : isIsolatedOut
          ? Math.min(builtUnit.currentOpacity, 0.12)
          : builtUnit.currentOpacity;

        applyUnitOpacityFactor(builtUnit, unitOpacity, darkTheme, selectedKey, pulsingKey);

        const isFaded = unitOpacity < 0.99;

        for (const comp of builtUnit.compartments) {
          const isPulsing = comp.key === pulsingKey;
          const isSelected = comp.key === selectedKey;
          const mat = comp.visualMaterial;
          const prevTransparent = mat.transparent;
          const isAiryGlassBay = comp.baseTransparent && comp.baseOpacity < 0.35;

          if (isFaded && !isSelected && !isPulsing) {
            mat.transparent = true;
            mat.opacity = Math.min(comp.baseOpacity, comp.baseOpacity * unitOpacity);
            mat.depthWrite = false;
            mat.color.copy(comp.baseColor);
            mat.emissive.copy(_zeroEmissive);
            mat.emissiveIntensity = 0;
            comp.highlightFrame.visible = false;
            comp.highlightGlowMesh.visible = false;
          } else if (isPulsing) {
            mat.transparent = isAiryGlassBay;
            mat.opacity = isAiryGlassBay ? 0.54 + pulseWave * 0.24 : 1.0;
            mat.depthWrite = !isAiryGlassBay;
            mat.color.copy(_highlightColor).lerp(_pulseColor, pulseWave * 0.65);
            mat.emissive.copy(_selectedEmissive).lerp(_pulseEmissive, pulseWave * 0.65);
            mat.emissiveIntensity = 0.5 + pulseWave * 0.5;
            comp.highlightFrame.visible = true;
            comp.highlightFrameMat.color.copy(_highlightColor).lerp(_pulseColor, pulseWave);
            comp.highlightFrameMat.opacity = 0.9 + pulseWave * 0.1;
            comp.highlightGlowMesh.visible = true;
            comp.highlightGlowMat.color.copy(_highlightColor).lerp(_pulseColor, pulseWave * 0.7);
            comp.highlightGlowMat.opacity = 0.28 + pulseWave * 0.26;
            const scalePulse = 1 + pulseWave * 0.028;
            comp.highlightGlowMesh.scale.set(scalePulse, scalePulse, scalePulse);
          } else if (isSelected) {
            mat.transparent = isAiryGlassBay;
            mat.opacity = isAiryGlassBay ? 0.56 : 1.0;
            mat.depthWrite = !isAiryGlassBay;
            mat.color.copy(_highlightColor);
            mat.emissive.copy(_selectedEmissive);
            mat.emissiveIntensity = 0.42;
            comp.highlightFrame.visible = true;
            comp.highlightFrameMat.color.copy(_highlightColor);
            comp.highlightFrameMat.opacity = 1.0;
            comp.highlightGlowMesh.visible = true;
            comp.highlightGlowMat.color.copy(_highlightColor);
            comp.highlightGlowMat.opacity = 0.26;
            comp.highlightGlowMesh.scale.set(1, 1, 1);
          } else {
            mat.color.copy(comp.baseColor);
            mat.emissive.copy(comp.baseEmissive);
            mat.emissiveIntensity = comp.baseEmissive.getHex() === 0 ? 0 : 0.22;
            mat.opacity = comp.baseOpacity;
            mat.transparent = comp.baseTransparent;
            mat.depthWrite = comp.baseDepthWrite;
            comp.highlightFrame.visible = false;
            comp.highlightGlowMesh.visible = false;
          }

          if (mat.transparent !== prevTransparent) {
            mat.needsUpdate = true;
          }
        }
      }
    };

    /**
     * Per-frame zero-GC update for:
     * 1. Dynamic "dollhouse" exterior & partition wall auto-transparency (~0.08)
     * 2. Smart camera-behind furniture occlusion (opacity 0.1, depthWrite false in narrow aisles)
     * 3. Zoom-in reveal of discreet numeric level badges (1, 2, 3...) on furniture stiles
     */
    const updateDynamicSceneElements = (dt: number): boolean => {
      const engine = engineRef.current;
      if (!engine?.built) return false;

      let stillAnimating = false;
      const { smartWalls, unitsById: builtUnits } = engine.built;

      const isWalkMode = engine.navigationMode === 'walk';

      // Precompute camera -> target ray & camera forward direction once (Orbit mode only)
      let distToTarget = 0;
      let hasTargetRay = false;
      if (!isWalkMode) {
        _scratchRayDir.copy(controls.target).sub(camera.position);
        distToTarget = _scratchRayDir.length();
        hasTargetRay = distToTarget > 0.05;
        if (hasTargetRay) {
          _scratchWallRay.origin.copy(camera.position);
          _scratchWallRay.direction.copy(_scratchRayDir).divideScalar(distToTarget);
        }
        camera.getWorldDirection(_scratchCamForward);
      }

      const wallLerp = isSoftwareGl ? 1 : Math.min(1, dt * 11);

      for (const wall of smartWalls) {
        let obstructed = false;

        if (!isWalkMode) {
          // Rule A: Left backroom focus override when inspecting Tableaux & Frigo
          if (wall.isLeftBackroom && engine.fadeLeftWall) {
            obstructed = true;
          }

          // Rule B: Exterior perimeter wall sits behind camera relative to its inward normal
          if (!obstructed && !wall.isPartition) {
            _scratchToWall.copy(camera.position).sub(wall.planePoint);
            const signedDist = _scratchToWall.dot(wall.inwardNormal);
            if (signedDist < 0.45) {
              obstructed = true;
            }
          }

          // Rule C: Ray from camera to controls.target passes through wall bounding box
          if (!obstructed && hasTargetRay) {
            const hit = _scratchWallRay.intersectBox(wall.worldBox, _scratchRayHit);
            if (hit) {
              const hitDist = hit.distanceTo(camera.position);
              if (hitDist > 0.02 && hitDist < distToTarget - 0.14) {
                obstructed = true;
              }
            }
          }

          // Rule D: Wall within 0.8 units in front of camera
          if (!obstructed) {
            wall.worldBox.clampPoint(camera.position, _scratchClosestPt);
            _scratchToClosest.copy(_scratchClosestPt).sub(camera.position);
            const closestDist = _scratchToClosest.length();
            if (
              closestDist < CAMERA_OCCLUSION_FRONT_DIST &&
              (closestDist < 0.12 ||
                _scratchToClosest.dot(_scratchCamForward) / closestDist > -0.15)
            ) {
              obstructed = true;
            }
          }

          // Rule E: Exterior wall sits between camera and pharmacy interior center
          if (!obstructed && !wall.isPartition) {
            _scratchRayDir.copy(_pharmacyInteriorCenter).sub(camera.position);
            const distToCenter = _scratchRayDir.length();
            if (distToCenter > 0.1) {
              _scratchWallRay.origin.copy(camera.position);
              _scratchWallRay.direction.copy(_scratchRayDir).divideScalar(distToCenter);
              const hit = _scratchWallRay.intersectBox(wall.worldBox, _scratchRayHit);
              if (hit) {
                const hitDist = hit.distanceTo(camera.position);
                if (hitDist > 0.02 && hitDist < distToCenter - 0.18) {
                  obstructed = true;
                }
              }
              // Restore target ray for subsequent walls/units
              if (hasTargetRay) {
                _scratchRayDir.copy(controls.target).sub(camera.position);
                _scratchWallRay.direction.copy(_scratchRayDir).divideScalar(distToTarget);
              }
            }
          }
        }

        // In Walk mode, all exterior & partition walls remain 100% opaque for realistic immersion
        wall.targetOpacity = isWalkMode ? 1.0 : obstructed ? 0.08 : 1.0;
        const diff = wall.targetOpacity - wall.currentOpacity;
        if (Math.abs(diff) > 0.004) {
          wall.currentOpacity += diff * wallLerp;
          stillAnimating = true;
        } else {
          wall.currentOpacity = wall.targetOpacity;
        }

        const isFadedWall = wall.currentOpacity < 0.99;
        for (const mat of wall.materials) {
          const prevTransparent = mat.transparent;
          mat.transparent = isFadedWall;
          mat.opacity = wall.currentOpacity;
          mat.depthWrite = !isFadedWall;
          if (mat.transparent !== prevTransparent) {
            mat.needsUpdate = true;
          }
        }
        for (const mesh of wall.meshes) {
          mesh.castShadow = !isSoftwareGl && wall.currentOpacity > 0.55;
        }
        for (const edgeMat of wall.edgeMaterials) {
          if (edgeMat.userData.origOpacity === undefined) {
            edgeMat.userData.origOpacity = edgeMat.opacity;
          }
          const origEdge =
            typeof edgeMat.userData.origOpacity === 'number' ? edgeMat.userData.origOpacity : 0.5;
          edgeMat.opacity = origEdge * (0.12 + 0.88 * wall.currentOpacity);
        }
      }

      // Smart camera-behind furniture occlusion & discreet zoom-reveal level markers
      const focusedSet = engine.focusedUnitIds;
      const selectedUnitId = engine.selectedKey ? engine.selectedKey.split(':')[0] : null;
      const pulsingUnitId = engine.pulsingKey ? engine.pulsingKey.split(':')[0] : null;
      const targetedUnitId = pulsingUnitId ?? selectedUnitId;

      _scratchHiddenUnitIds.clear();

      for (const builtUnit of builtUnits.values()) {
        let cameraOccluded = false;

        if (!isWalkMode && builtUnit.unitId !== targetedUnitId) {
          // Rule 1: Cabinet sits directly between camera and controls.target (e.g. opposing placard in Allée 1/2)
          if (hasTargetRay) {
            const hit = _scratchWallRay.intersectBox(builtUnit.worldBox, _scratchRayHit);
            if (hit) {
              const hitDist = hit.distanceTo(camera.position);
              if (hitDist > 0.02 && hitDist < distToTarget - 0.16) {
                cameraOccluded = true;
              }
            }
          }

          // Rule 2: Cabinet sits within < 0.8 units in front of the camera lens
          if (!cameraOccluded) {
            builtUnit.worldBox.clampPoint(camera.position, _scratchClosestPt);
            _scratchToClosest.copy(_scratchClosestPt).sub(camera.position);
            const closestDist = _scratchToClosest.length();
            if (
              closestDist < CAMERA_OCCLUSION_FRONT_DIST &&
              (closestDist < 0.14 ||
                _scratchToClosest.dot(_scratchCamForward) / closestDist > -0.15)
            ) {
              cameraOccluded = true;
            }
          }
        }

        builtUnit.isCameraOccluded = cameraOccluded;
        const isIsolatedOut =
          !isWalkMode && focusedSet !== null && !focusedSet.has(builtUnit.unitId);

        builtUnit.targetOpacity = isWalkMode
          ? 1.0
          : cameraOccluded
          ? 0.1
          : isIsolatedOut
          ? 0.12
          : 1.0;

        const uDiff = builtUnit.targetOpacity - builtUnit.currentOpacity;
        if (Math.abs(uDiff) > 0.004) {
          builtUnit.currentOpacity += uDiff * wallLerp;
          stillAnimating = true;
        } else {
          builtUnit.currentOpacity = builtUnit.targetOpacity;
        }

        applyUnitOpacityFactor(
          builtUnit,
          builtUnit.currentOpacity,
          engine.isDark,
          engine.selectedKey,
          engine.pulsingKey
        );

        if (builtUnit.currentOpacity <= 0.28) {
          _scratchHiddenUnitIds.add(builtUnit.unitId);
        }

        if (!builtUnit.levelBadgeGroup || builtUnit.levelBadgeMaterials.length === 0) continue;

        if (builtUnit.currentOpacity < 0.5) {
          builtUnit.levelBadgeGroup.visible = false;
          continue;
        }

        const camDist = camera.position.distanceTo(builtUnit.worldCenter);
        const isPriority =
          builtUnit.unitId === selectedUnitId || builtUnit.unitId === pulsingUnitId;
        const isGridUnit = builtUnit.compartments.some((c) => c.colonne !== undefined);
        const fadeStart = isGridUnit ? 8.8 : isPriority ? 7.6 : 6.0;
        const fadeFull = isGridUnit ? 4.8 : 3.5;
        const rawT = THREE.MathUtils.clamp((fadeStart - camDist) / (fadeStart - fadeFull), 0, 1);
        const alpha = rawT * rawT * (3 - 2 * rawT) * 0.94;

        builtUnit.levelBadgeGroup.visible = alpha > 0.02;
        if (builtUnit.levelBadgeGroup.visible) {
          for (const badgeMat of builtUnit.levelBadgeMaterials) {
            badgeMat.opacity = alpha;
          }
        }
      }

      // Sync InstancedMesh carton visibility cleanly (hides boxes on heavily ghosted/occluded units)
      engine.built.syncInstancedBoxVisibility(
        _scratchHiddenUnitIds.size > 0 ? _scratchHiddenUnitIds : null
      );

      return stillAnimating;
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;

        const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTime) / 1000));
        lastFrameTime = now;

        const engine = engineRef.current;
        let needsMoreFrames = false;

        if (engine?.navigationMode === 'walk') {
          if (engine.walkTransition) {
            const wt = engine.walkTransition;
            if (wt.startTime === null) {
              wt.startTime = now;
            }
            const elapsed = now - wt.startTime;
            const rawT = wt.durationMs > 0 ? Math.min(1, Math.max(0, elapsed / wt.durationMs)) : 1;
            const eased = 1 - Math.pow(1 - rawT, 3);

            engine.walkPose.x = THREE.MathUtils.lerp(wt.startX, wt.endX, eased);
            engine.walkPose.z = THREE.MathUtils.lerp(wt.startZ, wt.endZ, eased);
            engine.walkPose.yaw = lerpAngle(wt.startYaw, wt.endYaw, eased);
            engine.walkPose.pitch = THREE.MathUtils.lerp(wt.startPitch, wt.endPitch, eased);

            if (rawT >= 1) {
              engine.walkPose.x = wt.endX;
              engine.walkPose.z = wt.endZ;
              engine.walkPose.yaw = normalizeAngle(wt.endYaw);
              engine.walkPose.pitch = wt.endPitch;
              engine.walkTransition = null;
            } else {
              needsMoreFrames = true;
            }
          } else {
            const keys = engine.walkPressedKeys;
            const kbFwd =
              (keys.has('z') || keys.has('w') || keys.has('arrowup') ? 1 : 0) -
              (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
            const kbRight =
              (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
              (keys.has('q') || keys.has('a') || keys.has('arrowleft') ? 1 : 0);

            let inputFwd = kbFwd + engine.joystickInput.y;
            let inputRight = kbRight + engine.joystickInput.x;
            const mag = Math.hypot(inputFwd, inputRight);
            if (mag > 1) {
              inputFwd /= mag;
              inputRight /= mag;
            }

            if (mag > 0.03) {
              const yaw = engine.walkPose.yaw;
              const fwdX = -Math.sin(yaw);
              const fwdZ = -Math.cos(yaw);
              const rightX = Math.cos(yaw);
              const rightZ = -Math.sin(yaw);

              const moveX = (fwdX * inputFwd + rightX * inputRight) * WALK_SPEED * dt;
              const moveZ = (fwdZ * inputFwd + rightZ * inputRight) * WALK_SPEED * dt;

              const resolved = resolveWalkStep(
                engine.walkPose.x,
                engine.walkPose.z,
                moveX,
                moveZ,
                WALK_PLAYER_RADIUS,
                engine.walkColliders
              );
              engine.walkPose.x = resolved.x;
              engine.walkPose.z = resolved.z;
              needsMoreFrames = true;
            }
          }

          camera.position.set(engine.walkPose.x, WALK_EYE_HEIGHT, engine.walkPose.z);
          camera.rotation.order = 'YXZ';
          camera.rotation.set(engine.walkPose.pitch, engine.walkPose.yaw, 0, 'YXZ');
        } else {
          // Smooth cubic ease-out camera glide (~450ms) for presets, double-tap focus, & search
          if (engine?.transition) {
            const tr = engine.transition;
            if (tr.startTime === null) {
              tr.startTime = now;
            }
            const elapsed = now - tr.startTime;
            const rawT = tr.durationMs > 0 ? Math.min(1, Math.max(0, elapsed / tr.durationMs)) : 1;
            const eased = 1 - Math.pow(1 - rawT, 3);

            camera.position.lerpVectors(tr.startPos, tr.endPos, eased);
            controls.target.lerpVectors(tr.startTarget, tr.endTarget, eased);

            if (rawT >= 1) {
              camera.position.copy(tr.endPos);
              controls.target.copy(tr.endTarget);
              engine.transition = null;
            } else {
              needsMoreFrames = true;
            }
          }

          // Smooth continuous press-and-hold +/- zoom with automatic proximity deceleration
          if (engine && engine.continuousZoomDir !== 0) {
            _scratchZoomVec.copy(camera.position).sub(controls.target);
            const currentDist = _scratchZoomVec.length();
            if (currentDist > 0.001) {
              const proximityT = THREE.MathUtils.clamp(
                (currentDist - CAMERA_MIN_DISTANCE) / 5.5,
                0.0,
                1.0
              );
              const zoomRate = THREE.MathUtils.lerp(0.42, 1.68, proximityT);
              const nextDist = THREE.MathUtils.clamp(
                currentDist * Math.exp(engine.continuousZoomDir * zoomRate * dt),
                CAMERA_MIN_DISTANCE,
                CAMERA_MAX_DISTANCE
              );
              _scratchZoomVec.multiplyScalar(nextDist / currentDist).add(controls.target);
              camera.position.set(
                _scratchZoomVec.x,
                Math.max(0.24, _scratchZoomVec.y),
                _scratchZoomVec.z
              );
            }
            needsMoreFrames = true;
          }

          syncAdaptiveZoomSpeed();
          const dampingChanged = controls.update();
          clampControlsTarget(controls, camera);
          if (dampingChanged && !isSoftwareGl) {
            needsMoreFrames = true;
          }
        }

        // Update dynamic dollhouse walls & zoom-reveal level number badges
        if (updateDynamicSceneElements(dt)) {
          needsMoreFrames = true;
        }

        // Update pulse glow & animated 3D guidance path/sprite
        if (engine?.pulseActive && (engine.pulsingKey || engine.guidanceVisual)) {
          if (engine.pulsingKey) {
            syncVisualStates(now / 1000);
          }
          engine.guidanceVisual?.update(now / 1000);
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          if (disposed) return;
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    const pendingCam = pendingCameraViewRef.current;
    if (pendingCam) {
      pendingCameraViewRef.current = null;
      camera.position.set(
        pendingCam.position.x,
        Math.max(0.24, pendingCam.position.y),
        pendingCam.position.z
      );
      controls.target.set(
        pendingCam.target.x,
        pendingCam.target.y,
        pendingCam.target.z
      );
      clampControlsTarget(controls, camera);
      controls.update();
    }

    // Responsive ResizeObserver + orientationchange sync (immediate aspect/setSize on fullscreen & rotation)
    let lastWidth = initWidth;
    let lastHeight = initHeight;
    const handleResize = () => {
      if (disposed || !mount) return;
      const w = Math.max(240, mount.clientWidth);
      const h = Math.max(200, mount.clientHeight);
      if (w === lastWidth && h === lastHeight) return;
      lastWidth = w;
      lastHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
      requestRender();
    };

    engineRef.current = {
      scene,
      camera,
      renderer,
      controls,
      skyTexture: initialSkyTex,
      hemiLight,
      keyLight,
      rimLight,
      built: null,
      guidanceVisual: null,
      isSoftwareGl,
      isDark,
      requestRender,
      syncCanvasSize: handleResize,
      navigationMode: navigationModeRef.current,
      transition: null,
      walkTransition: null,
      walkPose: { ...WALK_START_POSE },
      walkColliders: buildWalkColliders(layoutRef.current, null),
      walkPressedKeys: new Set<string>(),
      joystickInput: { x: 0, y: 0 },
      continuousZoomDir: 0,
      focusedUnitIds: null,
      fadeLeftWall: false,
      selectedKey: null,
      pulsingKey: null,
      syncVisualStates,
      pulseActive: false,
    };

    const onControlChange = () => {
      if (engineRef.current?.navigationMode === 'walk') return;
      syncAdaptiveZoomSpeed();
      clampControlsTarget(controls, camera);
      requestRender();
    };
    const onControlStart = () => {
      if (engineRef.current) {
        engineRef.current.transition = null;
        engineRef.current.continuousZoomDir = 0;
      }
    };
    const onWheelCancel = () => {
      syncAdaptiveZoomSpeed();
      if (engineRef.current) {
        engineRef.current.transition = null;
        engineRef.current.continuousZoomDir = 0;
      }
    };
    controls.addEventListener('change', onControlChange);
    controls.addEventListener('start', onControlStart);
    renderer.domElement.addEventListener('wheel', onWheelCancel, { passive: true });

    // Strict mobile anti-misclick raycasting + Walk mode 1-finger / mouse look-drag:
    // Shelf selection triggers ONLY on pointerup when a SINGLE pointer moved < 8px AND lasted < 280ms
    const raycaster = new THREE.Raycaster();
    const activePointers = new Set<number>();
    let downPointerId: number | null = null;
    let multiTouchOccurred = false;
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let walkLookPointerId: number | null = null;
    let walkLookLastX = 0;
    let walkLookLastY = 0;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    let lastTapKey: string | null = null;

    const onPointerDown = (e: PointerEvent) => {
      const engine = engineRef.current;
      // Any screen touch immediately interrupts active camera transition
      if (engine) {
        engine.transition = null;
        engine.walkTransition = null;
        engine.continuousZoomDir = 0;
      }

      if (engine?.navigationMode === 'walk') {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        activePointers.add(e.pointerId);

        if (walkLookPointerId === null) {
          walkLookPointerId = e.pointerId;
          walkLookLastX = e.clientX;
          walkLookLastY = e.clientY;
          try {
            renderer.domElement.setPointerCapture(e.pointerId);
          } catch {
            // Ignore if pointer capture is unavailable
          }
        }

        if (activePointers.size > 1) {
          multiTouchOccurred = true;
          downPointerId = null;
          return;
        }

        multiTouchOccurred = false;
        downPointerId = e.pointerId;
        downX = e.clientX;
        downY = e.clientY;
        downTime = performance.now();
        return;
      }

      activePointers.add(e.pointerId);

      if (activePointers.size > 1) {
        // Multi-touch pinch/pan: invalidate tap selection for the entire gesture
        multiTouchOccurred = true;
        downPointerId = null;
        return;
      }

      // Fresh single-finger or primary-button gesture
      if (e.pointerType === 'mouse' && e.button !== 0) {
        downPointerId = null;
        return;
      }
      multiTouchOccurred = false;
      downPointerId = e.pointerId;
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (walkLookPointerId === e.pointerId) {
        walkLookPointerId = null;
      }
      downPointerId = null;
      if (activePointers.size === 0) {
        multiTouchOccurred = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasTrackedSingle =
        downPointerId === e.pointerId && !multiTouchOccurred && activePointers.size === 1;
      activePointers.delete(e.pointerId);

      if (walkLookPointerId === e.pointerId) {
        walkLookPointerId = null;
      }

      if (activePointers.size === 0) {
        multiTouchOccurred = false;
        downPointerId = null;
      }

      if (!wasTrackedSingle) return;

      const elapsedMs = performance.now() - downTime;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      // Require crisp short tap: < 8px movement AND < 280ms duration
      if (dist >= TAP_MAX_MOVE_PX || elapsedMs >= TAP_MAX_DURATION_MS) return;

      const engine = engineRef.current;
      if (!engine?.built) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(engine.built.interactables, false);
      if (hits.length === 0) return;

      // Prioritize opaque non-occluded units over semi-transparent camera-occluded or ghosted cabinets
      const focusedSet = engine.focusedUnitIds;
      const chosenHit =
        hits.find((h) => {
          const uid = h.object.userData?.unitId as string | undefined;
          if (!uid) return false;
          const bUnit = engine.built?.unitsById.get(uid);
          if (bUnit && (bUnit.isCameraOccluded || bUnit.currentOpacity < 0.45)) {
            return false;
          }
          return !focusedSet || focusedSet.has(uid);
        }) ??
        hits.find((h) => {
          const uid = h.object.userData?.unitId as string | undefined;
          const bUnit = uid ? engine.built?.unitsById.get(uid) : undefined;
          return !bUnit || !bUnit.isCameraOccluded;
        }) ??
        hits[0];

      const { unitId, compartmentType, compartmentIndex, colonne } = chosenHit.object.userData as {
        unitId?: string;
        compartmentType?: CompartmentType;
        compartmentIndex?: number;
        colonne?: number;
      };

      if (!unitId || !compartmentType || !compartmentIndex) return;

      triggerHapticFeedback();

      const compKey = makeCompartmentKey(unitId, compartmentType, compartmentIndex, colonne);
      const now = performance.now();
      const isDoubleTap =
        now - lastTapTime <= 380 &&
        (compKey === lastTapKey || Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) <= 28);

      if (isDoubleTap) {
        lastTapTime = 0;
        lastTapKey = null;
      } else {
        lastTapTime = now;
        lastTapX = e.clientX;
        lastTapY = e.clientY;
        lastTapKey = compKey;
      }

      const unit = layoutRef.current.units.find((u) => u.id === unitId);
      setSelectedCompartment({ unitId, compartmentType, compartmentIndex, colonne });
      setIsEditingRule(false);

      if (engine.navigationMode === 'walk') {
        if (unit) {
          setActivePreset(getCameraPresetForUnit(unit));
          if (isDoubleTap) {
            const builtComp = engine.built.compartmentsByKey.get(compKey);
            const builtUnit = engine.built.unitsById.get(unitId);
            const walkTarget = computeWalkPoseForCompartment(
              unit,
              builtComp,
              builtUnit?.group,
              engine.walkColliders
            );
            engine.walkTransition = {
              startX: engine.walkPose.x,
              endX: walkTarget.x,
              startZ: engine.walkPose.z,
              endZ: walkTarget.z,
              startYaw: engine.walkPose.yaw,
              endYaw: walkTarget.yaw,
              startPitch: engine.walkPose.pitch,
              endPitch: walkTarget.pitch,
              startTime: null,
              durationMs: WALK_GLIDE_MS,
            };
            engine.requestRender();
          }
        }
        return;
      }

      if (unit) {
        if (isDoubleTap) {
          setIsolationEnabled(true);
        }
        if (isDoubleTap || isolationEnabledRef.current) {
          setIsolatedAisle(unit.aisle);
        }
        setActivePreset(getCameraPresetForUnit(unit));

        const prevZoom = focusZoomLevelRef.current;
        const nextLevel: 'unit' | 'shelf' =
          isDoubleTap && prevZoom && prevZoom.compKey === compKey && prevZoom.level === 'shelf'
            ? 'unit'
            : 'shelf';
        focusZoomLevelRef.current = { compKey, level: nextLevel };

        const builtComp = engine.built.compartmentsByKey.get(compKey);
        const builtUnit = engine.built.unitsById.get(unitId);
        const targetView =
          nextLevel === 'unit'
            ? getCameraViewForUnit(unit)
            : builtComp && builtUnit
            ? computeCompartmentFocusView(
                unit,
                builtComp,
                builtUnit.group,
                builtComp.colonne !== undefined ? 0.88 : 0.85
              )
            : getCameraViewForUnit(unit);

        engine.transition = {
          startPos: camera.position.clone(),
          endPos: new THREE.Vector3(targetView.position.x, targetView.position.y, targetView.position.z),
          startTarget: controls.target.clone(),
          endTarget: new THREE.Vector3(targetView.target.x, targetView.target.y, targetView.target.z),
          startTime: null,
          durationMs: CAMERA_GLIDE_MS,
        };
        engine.requestRender();
      }
    };

    // Walk mode head-look drag + subtle desktop pointer cursor on hover + early drag check
    let lastHoverTs = 0;
    const onPointerMove = (e: PointerEvent) => {
      const engine = engineRef.current;

      if (engine?.navigationMode === 'walk' && walkLookPointerId === e.pointerId) {
        const dx = e.clientX - walkLookLastX;
        const dy = e.clientY - walkLookLastY;
        walkLookLastX = e.clientX;
        walkLookLastY = e.clientY;

        if (downPointerId === e.pointerId) {
          const dragDist = Math.hypot(e.clientX - downX, e.clientY - downY);
          if (dragDist >= TAP_MAX_MOVE_PX) {
            downPointerId = null;
          }
        }

        if (dx !== 0 || dy !== 0) {
          engine.walkPose.yaw = normalizeAngle(engine.walkPose.yaw + dx * WALK_LOOK_SENSITIVITY);
          engine.walkPose.pitch = THREE.MathUtils.clamp(
            engine.walkPose.pitch + dy * WALK_LOOK_SENSITIVITY,
            -WALK_MAX_PITCH,
            WALK_MAX_PITCH
          );
          requestRender();
        }
        return;
      }

      if (downPointerId === e.pointerId) {
        const dragDist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (dragDist >= TAP_MAX_MOVE_PX) {
          downPointerId = null;
        }
        return;
      }
      if (e.pointerType !== 'mouse' || activePointers.size > 0) return;
      const now = performance.now();
      if (now - lastHoverTs < 60) return;
      lastHoverTs = now;

      if (!engine?.built) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(engine.built.interactables, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setWebglError('Contexte WebGL interrompu. Touchez Réessayer ou passez au Plan 2D.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);
    window.addEventListener('orientationchange', handleResize);
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('resize', handleResize);

      controls.removeEventListener('change', onControlChange);
      controls.removeEventListener('start', onControlStart);
      controls.dispose();

      renderer.domElement.removeEventListener('wheel', onWheelCancel);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (engineRef.current?.guidanceVisual) {
        scene.remove(engineRef.current.guidanceVisual.group);
        engineRef.current.guidanceVisual.dispose();
        engineRef.current.guidanceVisual = null;
      }

      if (engineRef.current?.built) {
        scene.remove(engineRef.current.built.root);
        engineRef.current.built.dispose();
        engineRef.current.built = null;
      }

      if (engineRef.current?.skyTexture) {
        engineRef.current.skyTexture.dispose();
        engineRef.current.skyTexture = null;
      }

      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
    // Mount WebGL lifecycle once; theme & layout updates are handled cleanly below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild architectural scene geometry ONLY when layout, zones, or theme change
  // (Medication box density updates live via InstancedMesh with zero scene rebuild!)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const { scene, renderer, camera, isSoftwareGl, hemiLight, keyLight, rimLight } = engine;
    engine.isDark = isDark;

    // Update sky gradient background, horizon fog, exposure, env reflections & lighting for Light/Dark
    if (engine.skyTexture) {
      engine.skyTexture.dispose();
    }
    const nextSkyTex = createSkyGradientTexture(isDark);
    engine.skyTexture = nextSkyTex;
    scene.background = nextSkyTex;
    scene.fog = new THREE.Fog(isDark ? 0x0b111a : 0xf6f7f9, 24, 48);
    scene.environmentIntensity = isDark ? 0.58 : 0.86;
    renderer.toneMappingExposure = isDark ? 1.12 : 1.04;

    hemiLight.color.setHex(isDark ? 0x93c5fd : 0xffffff);
    hemiLight.groundColor.setHex(isDark ? 0x0d1524 : 0x9aa8bc);
    hemiLight.intensity = isDark ? 0.56 : 0.78;
    keyLight.color.setHex(isDark ? 0xf8fafc : 0xfff8ee);
    keyLight.intensity = isDark ? 1.38 : 1.48;
    rimLight.color.setHex(isDark ? 0x60a5fa : 0xcbdcf5);
    rimLight.intensity = isDark ? 0.44 : 0.48;

    if (engine.built) {
      scene.remove(engine.built.root);
      engine.built.dispose();
      engine.built = null;
    }

    const built = buildPharmacy3DScene({
      layout,
      zonesById,
      medsDensityByCompartment: medsDensityRef.current,
      isDark,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      enableShadows: !isSoftwareGl,
    });

    scene.add(built.root);
    engine.built = built;
    engine.walkColliders = buildWalkColliders(layout, built);
    const safeWalk = pushOutCircleAABB(
      engine.walkPose.x,
      engine.walkPose.z,
      WALK_PLAYER_RADIUS,
      engine.walkColliders
    );
    engine.walkPose.x = safeWalk.x;
    engine.walkPose.z = safeWalk.z;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    engine.syncVisualStates(performance.now() / 1000);
    engine.requestRender();
  }, [layout, zonesById, isDark]);

  // Fast live InstancedMesh carton update (<1ms) whenever medications are added, edited, or moved
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine?.built) return;
    engine.built.updateMedicationBoxes(medsDensityByCompartment);
    engine.syncVisualStates(performance.now() / 1000);
    engine.requestRender();
  }, [medsDensityByCompartment]);

  // Sync isolation, selection & pulsing visual states without rebuilding geometry
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    engine.focusedUnitIds = focusedUnitIds;
    engine.fadeLeftWall = shouldFadeLeftWall;
    engine.selectedKey = selectedCompartment
      ? makeCompartmentKey(
          selectedCompartment.unitId,
          selectedCompartment.compartmentType,
          selectedCompartment.compartmentIndex,
          selectedCompartment.colonne
        )
      : null;
    engine.pulsingKey = activeGuidance
      ? makeCompartmentKey(
          activeGuidance.unitId,
          activeGuidance.compartmentType,
          activeGuidance.compartmentIndex,
          activeGuidance.colonne
        )
      : null;
    engine.pulseActive = Boolean(engine.pulsingKey || engine.guidanceVisual);

    engine.syncVisualStates(performance.now() / 1000);
    engine.requestRender();
  }, [focusedUnitIds, shouldFadeLeftWall, selectedCompartment, activeGuidance]);

  // Build / dispose animated glowing floor guidance path, section-exact 3D marker & floating label
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    if (engine.guidanceVisual) {
      engine.scene.remove(engine.guidanceVisual.group);
      engine.guidanceVisual.dispose();
      engine.guidanceVisual = null;
    }

    if (!activeGuidance || !engine.built) {
      engine.pulseActive = Boolean(engine.pulsingKey);
      engine.requestRender();
      return;
    }

    const compKey = makeCompartmentKey(
      activeGuidance.unitId,
      activeGuidance.compartmentType,
      activeGuidance.compartmentIndex,
      activeGuidance.colonne
    );
    const builtComp = engine.built.compartmentsByKey.get(compKey);
    const builtUnit = engine.built.unitsById.get(activeGuidance.unitId);

    const targetWorldPos: Vector3Tuple = {
      x: activeGuidance.unit.position.x,
      y: activeGuidance.unit.dimensions.height * 0.55,
      z: activeGuidance.unit.position.z,
    };

    let sectionHighlight:
      | {
          center: Vector3Tuple;
          size: Vector3Tuple;
          rotationY: number;
        }
      | undefined;

    if (builtComp && builtUnit) {
      builtUnit.group.updateMatrixWorld(true);
      const isGridCell = builtComp.colonne !== undefined;
      const sectionOffsetX =
        !isGridCell && builtComp.compartmentType === 'shelf'
          ? builtComp.slotWidth * getShelfSectionOffsetRatio(activeGuidance.sectionEtagere)
          : 0;
      _scratchSectionLocal.set(
        builtComp.localCenter.x + sectionOffsetX,
        builtComp.localCenter.y,
        builtComp.localCenter.z
      );
      _scratchWorldCenter.copy(_scratchSectionLocal).applyMatrix4(builtUnit.group.matrixWorld);
      targetWorldPos.x = _scratchWorldCenter.x;
      targetWorldPos.y = _scratchWorldCenter.y;
      targetWorldPos.z = _scratchWorldCenter.z;

      if (builtComp.compartmentType === 'shelf') {
        sectionHighlight = {
          center: { ...targetWorldPos },
          size: {
            x: isGridCell
              ? Math.max(0.28, builtComp.slotWidth - 0.02)
              : Math.max(0.28, builtComp.slotWidth / 3 - 0.02),
            y: Math.max(0.14, builtComp.slotHeight),
            z: Math.max(0.2, builtComp.slotDepth + 0.04),
          },
          rotationY: activeGuidance.unit.rotationY,
        };
      }
    }

    const fx = Math.sin(activeGuidance.unit.rotationY);
    const fz = Math.cos(activeGuidance.unit.rotationY);
    const routeWithTarget = buildGuidanceRouteInfo(
      activeGuidance.unit,
      activeGuidance.compartmentType,
      activeGuidance.compartmentIndex,
      targetWorldPos,
      undefined,
      activeGuidance.colonne
    );

    const visual = buildGuidancePathVisuals({
      waypoints: routeWithTarget.waypoints,
      targetWorldPos,
      targetNormal: { x: fx, y: 0, z: fz },
      labelTitle: activeGuidance.displayName,
      labelSubtitle: activeGuidance.spriteSubtitle,
      accentColor: activeGuidance.accentColor,
      isDark,
      maxAnisotropy: engine.renderer.capabilities.getMaxAnisotropy(),
      sectionHighlight,
    });

    engine.scene.add(visual.group);
    engine.guidanceVisual = visual;
    engine.pulseActive = true;
    visual.update(performance.now() / 1000);
    engine.requestRender();
  }, [activeGuidance, layout, zonesById, isDark]);

  // Selected unit & compartment details for the Bottom Sheet
  const selectedUnit: Furniture3DUnit | null = selectedCompartment
    ? unitsById[selectedCompartment.unitId] ?? null
    : null;

  const selectedZone: Zone | null = selectedUnit
    ? zonesById[selectedUnit.zoneId] ?? null
    : null;

  const selectedCompKey = selectedCompartment
    ? makeCompartmentKey(
        selectedCompartment.unitId,
        selectedCompartment.compartmentType,
        selectedCompartment.compartmentIndex,
        selectedCompartment.colonne
      )
    : null;

  const isGridUnitSelected = Boolean(
    selectedUnit &&
      isGridCabinetUnit(selectedUnit) &&
      selectedCompartment?.compartmentType === 'shelf'
  );

  const selectedGridShelvesCount = isGridUnitSelected
    ? getGridCabinetShelvesCount(selectedUnit)
    : GRID_9X4_SHELVES;

  const selectedColonne = isGridUnitSelected
    ? sanitizeColonne(selectedCompartment?.colonne) ?? 1
    : undefined;

  const compartmentMeds = useMemo(
    () => (selectedCompKey ? medsByCompartment[selectedCompKey] ?? [] : []),
    [selectedCompKey, medsByCompartment]
  );

  const totalUnitMeds = useMemo(
    () => (selectedUnit ? medsByUnit[selectedUnit.id] ?? [] : []),
    [selectedUnit, medsByUnit]
  );

  const otherUnitMeds = useMemo(() => {
    if (!selectedUnit) return [];
    const allInUnit = medsByUnit[selectedUnit.id] ?? [];
    const inCompIds = new Set(compartmentMeds.map((m) => m.id));
    return allInUnit.filter((m) => !inCompIds.has(m.id));
  }, [selectedUnit, medsByUnit, compartmentMeds]);

  const isShelfSelected = selectedCompartment?.compartmentType === 'shelf';

  // Reset transient filters when switching compartments; sync prefilled grid selectors
  useEffect(() => {
    setSheetSearchQuery('');
    setSheetSectionFilter('all');
    setShowWholeUnitMeds(false);
    setBatchAddedCount(0);
    setBatchLastAdded(null);
    setLastMovedLabel(null);
    if (selectedCompartment) {
      setBatchColonne(sanitizeColonne(selectedCompartment.colonne) ?? 1);
      setBatchEtagere(selectedCompartment.compartmentIndex);
      setMoveColonne(sanitizeColonne(selectedCompartment.colonne) ?? 1);
      setMoveEtagere(selectedCompartment.compartmentIndex);
    }
    if (!selectedCompKey) {
      setSheetMode('list');
      setSheetExpanded(false);
    }
  }, [selectedCompKey, selectedCompartment]);

  // Keep Three.js canvas dimensions synced when Bottom Sheet opens, closes, or expands
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      engineRef.current?.syncCanvasSize();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [sheetExpanded, selectedCompKey]);

  const sectionCounts = useMemo(() => {
    const counts = { gauche: 0, milieu: 0, droite: 0 };
    for (const med of compartmentMeds) {
      const sec = sanitizeShelfSection(med.sectionEtagere) ?? 'milieu';
      counts[sec] += 1;
    }
    return counts;
  }, [compartmentMeds]);

  const displayedListBaseMeds =
    isGridUnitSelected && showWholeUnitMeds ? totalUnitMeds : compartmentMeds;

  const filteredCompartmentMeds = useMemo(() => {
    const q = sheetSearchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const filtered = displayedListBaseMeds.filter((med) => {
      if (isShelfSelected && !isGridUnitSelected && sheetSectionFilter !== 'all') {
        const medSec = sanitizeShelfSection(med.sectionEtagere) ?? 'milieu';
        if (medSec !== sheetSectionFilter) return false;
      }
      if (!q) return true;
      const haystack = `${med.nomCommercial} ${med.dci} ${med.dosage}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return haystack.includes(q);
    });

    return filtered.sort((a, b) => {
      const cmp = a.nomCommercial.localeCompare(b.nomCommercial, 'fr', {
        sensitivity: 'base',
      });
      return sheetSortOrder === 'asc' ? cmp : -cmp;
    });
  }, [
    displayedListBaseMeds,
    isShelfSelected,
    isGridUnitSelected,
    sheetSectionFilter,
    sheetSearchQuery,
    sheetSortOrder,
  ]);

  const movableMeds = useMemo(() => {
    if (sheetMode !== 'move-here' || !selectedCompKey) return [];
    const currentIds = new Set(compartmentMeds.map((m) => m.id));
    const candidates = medications.filter((m) => !currentIds.has(m.id));
    const trimmed = moveSearchQuery.trim();
    if (trimmed.length > 0) {
      return searchMedications(candidates, trimmed, 'all')
        .slice(0, 25)
        .map((r) => r.medication);
    }
    return candidates
      .slice()
      .sort((a, b) =>
        a.nomCommercial.localeCompare(b.nomCommercial, 'fr', { sensitivity: 'base' })
      )
      .slice(0, 25);
  }, [sheetMode, selectedCompKey, compartmentMeds, medications, moveSearchQuery]);

  const handleTargetMedicationIn3D = useCallback(
    (med: Medication) => {
      triggerHapticFeedback();
      lastFocusedGuidanceKeyRef.current = null;
      if (sheetExpanded) {
        setSheetExpanded(false);
      }
      if (onHighlightMedication) {
        onHighlightMedication(med);
      } else {
        setInternalHighlightedMed(med);
      }
    },
    [onHighlightMedication, sheetExpanded]
  );

  const handleOpenBatchAdd = () => {
    setSheetMode((prev) => {
      const next = prev === 'batch-add' ? 'list' : 'batch-add';
      if (next === 'batch-add') {
        if (selectedCompartment) {
          setBatchColonne(sanitizeColonne(selectedCompartment.colonne) ?? 1);
          setBatchEtagere(selectedCompartment.compartmentIndex);
        }
        window.requestAnimationFrame(() => batchNameInputRef.current?.focus());
      }
      return next;
    });
    setLastMovedLabel(null);
  };

  const handleOpenMoveHere = () => {
    setSheetMode((prev) => {
      const next = prev === 'move-here' ? 'list' : 'move-here';
      if (next === 'move-here' && selectedCompartment) {
        setMoveColonne(sanitizeColonne(selectedCompartment.colonne) ?? 1);
        setMoveEtagere(selectedCompartment.compartmentIndex);
      }
      return next;
    });
    setMoveSearchQuery('');
    setLastMovedLabel(null);
  };

  const handleBatchAddSubmit = (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = batchNom.trim();
    if (!trimmedName || !selectedUnit || !selectedCompartment || !onQuickBatchAddMedication) {
      return;
    }

    const targetIndex = isGridUnitSelected
      ? batchEtagere
      : selectedCompartment.compartmentIndex;
    const targetColonne = isGridUnitSelected ? batchColonne : undefined;
    const section: ShelfSection | undefined =
      isShelfSelected && !isGridUnitSelected ? batchSection : undefined;
    const emplacementExact = formatFull3DLocation(
      selectedUnit,
      selectedCompartment.compartmentType,
      targetIndex,
      section,
      targetColonne
    );

    onQuickBatchAddMedication({
      nomCommercial: trimmedName,
      dosage: batchDosage.trim() || 'Standard',
      dci: batchDci.trim() || undefined,
      zoneId: selectedUnit.zoneId,
      emplacementExact,
      furniture3dId: selectedUnit.id,
      compartmentType: selectedCompartment.compartmentType,
      compartmentIndex: targetIndex,
      colonne: targetColonne,
      sectionEtagere: section,
    });

    triggerHapticFeedback();
    setBatchAddedCount((prev) => prev + 1);
    setBatchLastAdded(
      targetColonne !== undefined
        ? `${trimmedName} (${formatCompactGridCellLabel(targetColonne, targetIndex)})`
        : trimmedName
    );
    setBatchNom('');
    window.requestAnimationFrame(() => {
      batchNameInputRef.current?.focus();
    });
  };

  const handleMoveMedicationHere = (med: Medication) => {
    if (!selectedUnit || !selectedCompartment || !onMoveMedicationToCompartment) return;
    const targetIndex = isGridUnitSelected
      ? moveEtagere
      : selectedCompartment.compartmentIndex;
    const targetColonne = isGridUnitSelected ? moveColonne : undefined;
    const section: ShelfSection | undefined =
      isShelfSelected && !isGridUnitSelected ? moveSection : undefined;
    const emplacementExact = formatFull3DLocation(
      selectedUnit,
      selectedCompartment.compartmentType,
      targetIndex,
      section,
      targetColonne
    );
    onMoveMedicationToCompartment(med.id, {
      zoneId: selectedUnit.zoneId,
      emplacementExact,
      furniture3dId: selectedUnit.id,
      compartmentType: selectedCompartment.compartmentType,
      compartmentIndex: targetIndex,
      colonne: targetColonne,
      sectionEtagere: section,
    });
    triggerHapticFeedback();
    setLastMovedLabel(
      targetColonne !== undefined
        ? `${med.nomCommercial} → ${formatCompactGridCellLabel(targetColonne, targetIndex)}`
        : med.nomCommercial
    );
  };

  const handleStartEditRule = () => {
    if (!selectedUnit) return;
    setRuleDraft(selectedUnit.sortingRule);
    setIsEditingRule(true);
  };

  const handleSaveRule = () => {
    if (!selectedUnit) return;
    const trimmed = ruleDraft.trim();
    if (trimmed) {
      onUpdateUnitSortingRule(selectedUnit.id, trimmed);
    }
    setIsEditingRule(false);
  };

  const handleCloseSheet = () => {
    setSelectedCompartment(null);
    setIsEditingRule(false);
    setSheetMode('list');
    setSheetExpanded(false);
    if (activeHighlightedMedication || fallbackTarget) {
      handleClearAllGuidance();
    }
  };

  const handleSelectCompartmentInUnit = (
    type: CompartmentType,
    index: number,
    colonne?: number
  ) => {
    if (!selectedUnit) return;
    triggerHapticFeedback();
    const resolvedCol = isGridCabinetUnit(selectedUnit) && type === 'shelf'
      ? sanitizeColonne(colonne) ?? selectedColonne ?? 1
      : undefined;
    setSelectedCompartment({
      unitId: selectedUnit.id,
      compartmentType: type,
      compartmentIndex: index,
      colonne: resolvedCol,
    });
    setIsEditingRule(false);
    if (resolvedCol !== undefined) {
      setBatchColonne(resolvedCol);
      setBatchEtagere(index);
      setMoveColonne(resolvedCol);
      setMoveEtagere(index);
      if (navigationModeRef.current === 'orbit') {
        focusCompartment(
          selectedUnit.id,
          type,
          index,
          0.88,
          CAMERA_GLIDE_MS,
          undefined,
          resolvedCol
        );
      }
    }
  };

  const showQuickDropdown =
    isSearchDropdownOpen && search3dQuery.trim().length >= 2;

  return (
    <div
      ref={fullscreenContainerRef}
      data-testid="pharmacy-3d-container"
      data-navigation-mode={navigationMode}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      style={
        isFullscreen
          ? {
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
              paddingLeft: 'env(safe-area-inset-left)',
              paddingRight: 'env(safe-area-inset-right)',
            }
          : undefined
      }
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F6F7F9] dark:bg-[#0B111A]'
          : 'space-y-2.5'
      }
    >
      {/* Top 3D Controls Stack (Search + Guidance Banner + Orbite|Marcher & Zone Shortcuts) */}
      <div
        className={
          isFullscreen
            ? 'shrink-0 space-y-1.5 border-b border-slate-200 bg-white px-2.5 pt-2 pb-1.5 shadow-xs dark:border-slate-800 dark:bg-[#131C2B]'
            : 'space-y-2.5'
        }
      >
        {/* Row 1: Compact Floating 3D Quick Search Bar (+ Exit Fullscreen button when in fullscreen) */}
        <div className="flex items-center gap-2">
          <div ref={search3dContainerRef} className="relative z-30 min-w-0 flex-1">
            <div className="relative flex items-center rounded-2xl border-2 border-slate-200 bg-white shadow-sm transition-colors focus-within:border-[#047857] dark:border-slate-700 dark:bg-[#131C2B] dark:focus-within:border-emerald-400">
              <label htmlFor="pharmacy-3d-quick-search" className="sr-only">
                Trouver un médicament en 3D
              </label>
              <Search
                className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                aria-hidden="true"
              />
              <input
                ref={search3dInputRef}
                id="pharmacy-3d-quick-search"
                data-testid="map3d-quick-search-input"
                type="search"
                inputMode="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={search3dQuery}
                onFocus={() => setIsSearchDropdownOpen(true)}
                onChange={(e) => {
                  setSearch3dQuery(e.target.value);
                  setIsSearchDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickSearchResults.length > 0) {
                    e.preventDefault();
                    handleSelectQuick3DResult(quickSearchResults[0].medication);
                  } else if (e.key === 'Escape') {
                    e.stopPropagation();
                    setIsSearchDropdownOpen(false);
                    search3dInputRef.current?.blur();
                  }
                }}
                placeholder="Trouver un médicament en 3D..."
                className="h-11 w-full bg-transparent px-3 text-sm font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
              />
              {search3dQuery.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear3DSearchAndFocus}
                  aria-label="Effacer et chercher le médicament suivant"
                  data-testid="map3d-quick-search-clear"
                  className="mr-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition-transform hover:bg-slate-800 active:scale-95 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Instant 5-Result Dropdown */}
            {showQuickDropdown && (
              <div
                role="listbox"
                aria-label="Résultats rapides en 3D"
                data-testid="map3d-quick-search-dropdown"
                className="absolute inset-x-0 top-full mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-[#131C2B]"
              >
                {quickSearchResults.length === 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    <span>Aucun médicament trouvé pour « {search3dQuery.trim()} »</span>
                    {onAddFallbackMedication && (
                      <button
                        type="button"
                        onClick={() => {
                          const q = search3dQuery.trim();
                          setIsSearchDropdownOpen(false);
                          search3dInputRef.current?.blur();
                          onAddFallbackMedication(q, 'general-az');
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#047857] px-2.5 text-xs font-bold text-white hover:bg-[#065F46]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ajouter</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {quickSearchResults.map(({ medication }, index) => {
                      const loc = resolveMedication3DLocation(medication, layout);
                      const unit = loc ? unitsById[loc.unitId] : undefined;
                      const zone =
                        zonesById[medication.zoneId] ??
                        (unit ? zonesById[unit.zoneId] : undefined);
                      const badgeText =
                        loc && unit
                          ? formatCompact3DLocationBadge(
                              unit,
                              loc.compartmentType,
                              loc.compartmentIndex,
                              loc.colonne
                            )
                          : medication.emplacementExact;

                      return (
                        <button
                          key={medication.id}
                          type="button"
                          role="option"
                          aria-selected={index === 0}
                          onClick={() => handleSelectQuick3DResult(medication)}
                          className="flex min-h-[52px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-emerald-50/70 active:bg-emerald-100/70 dark:hover:bg-emerald-950/40"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-1.5">
                              <span className="truncate text-sm font-extrabold text-slate-950 dark:text-white">
                                {medication.nomCommercial}
                              </span>
                              {medication.dosage && medication.dosage !== 'Standard' && (
                                <span className="shrink-0 font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                                  {medication.dosage}
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                              {medication.dci}
                            </p>
                          </div>

                          <span
                            className="shrink-0 rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold whitespace-nowrap shadow-xs"
                            style={{
                              backgroundColor: zone?.couleur ?? '#047857',
                              color: zone?.couleurTexte ?? '#FFFFFF',
                            }}
                          >
                            {badgeText}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {isFullscreen && (
            <button
              type="button"
              onClick={exitFullscreen}
              data-testid="map3d-exit-fullscreen-btn"
              aria-label="Quitter plein écran"
              title="Quitter plein écran (Échap)"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-900 px-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              <Minimize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden whitespace-nowrap sm:inline">Quitter plein écran</span>
              <span className="whitespace-nowrap sm:hidden">Quitter</span>
            </button>
          )}
        </div>

        {/* Compact Guidance Banner ("Depuis le comptoir") */}
        {activeGuidance && (
          <div
            role="status"
            data-testid="map3d-highlight-banner"
            className="flex flex-col gap-2 rounded-2xl border border-[#047857]/35 bg-white px-3.5 py-2 text-slate-900 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-emerald-500/40 dark:bg-[#131C2B] dark:text-slate-50"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#047857] dark:bg-emerald-950/70 dark:text-emerald-300">
                <Navigation className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="min-w-0 flex-1 truncate text-xs font-extrabold sm:text-sm">
                <span>{activeGuidance.displayName}</span>
                <span
                  className="mx-1.5 text-[#047857] dark:text-emerald-400"
                  aria-hidden="true"
                >
                  →
                </span>
                <span className="font-mono font-semibold text-slate-700 dark:text-emerald-200">
                  {activeGuidance.route.routeText}
                </span>
              </p>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-1.5">
              {activeGuidance.kind === 'medication' ? (
                <button
                  type="button"
                  onClick={() => onSelectMedication(activeGuidance.medication)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#047857] px-3 text-xs font-bold text-white transition-colors hover:bg-[#065F46] active:scale-[0.98]"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="whitespace-nowrap">Conseil</span>
                </button>
              ) : (
                onAddFallbackMedication && (
                  <button
                    type="button"
                    onClick={() =>
                      onAddFallbackMedication(
                        activeGuidance.fallback.query,
                        activeGuidance.fallback.zoneId
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#047857] px-3 text-xs font-bold text-white transition-colors hover:bg-[#065F46] active:scale-[0.98]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="whitespace-nowrap">Ajouter</span>
                  </button>
                )
              )}

              <button
                type="button"
                onClick={handleClear3DSearchAndFocus}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="whitespace-nowrap">Suivant</span>
              </button>

              <button
                type="button"
                onClick={handleClearAllGuidance}
                aria-label="Arrêter le guidage"
                title="Arrêter le guidage"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Row 2: Orbite | Marcher Mode Toggle + Horizontal Camera / Aisle Shortcuts Bar */}
        <div className="flex items-center gap-2">
          {/* Quick Orbite | Marcher Segmented Toggle */}
          <div
            role="group"
            aria-label="Mode de navigation 3D"
            data-testid="map3d-navigation-toggle"
            className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              type="button"
              data-testid="map3d-mode-orbit"
              aria-pressed={navigationMode === 'orbit'}
              onClick={() => handleSetNavigationMode('orbit')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-extrabold transition-colors active:scale-[0.98] ${
                navigationMode === 'orbit'
                  ? 'bg-slate-950 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Orbit className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Orbite</span>
            </button>
            <button
              type="button"
              data-testid="map3d-mode-walk"
              aria-pressed={navigationMode === 'walk'}
              onClick={() => handleSetNavigationMode('walk')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-extrabold transition-colors active:scale-[0.98] ${
                navigationMode === 'walk'
                  ? 'bg-[#047857] text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Footprints className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Marcher</span>
            </button>
          </div>

          <div
            role="toolbar"
            aria-label="Raccourcis de zones et caméras de la maquette 3D"
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
          >
            <span className="mr-0.5 hidden shrink-0 items-center gap-1 text-xs font-bold text-slate-500 sm:inline-flex dark:text-slate-400">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            {CAMERA_PRESETS.map((preset) => {
              const isActive = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectCameraPreset(preset.id)}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition-colors active:scale-[0.98] ${
                    isActive
                      ? 'border-slate-950 bg-slate-950 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#131C2B] dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 3D Viewport Card */}
      <div
        className={
          isFullscreen
            ? 'relative flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none bg-[#F6F7F9] dark:bg-[#0B111A]'
            : 'relative overflow-hidden overscroll-none rounded-2xl border border-slate-200 bg-[#F6F7F9] shadow-xs dark:border-slate-800 dark:bg-[#0B111A]'
        }
        data-active-preset={activePreset}
        data-isolated-aisle={isolatedAisle ?? 'none'}
        data-selected-compartment={selectedCompKey ?? 'none'}
      >
        {/* Dedicated Empty WebGL Canvas Mount Container + Floating Controls */}
        <div
          className={
            isFullscreen
              ? 'relative min-h-0 flex-1 touch-none overscroll-none select-none'
              : 'relative touch-none overscroll-none select-none'
          }
        >
          {/* Top-Left & Top-Right Compact Static Controls (solid surfaces, zero backdrop-blur over WebGL, 375px safe) */}
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2 select-none">
            {navigationMode === 'orbit' ? (
              <button
                type="button"
                onClick={() => {
                  setIsolationEnabled((prev) => !prev);
                }}
                aria-pressed={isolationEnabled && focusedUnitIds !== null}
                className={`pointer-events-auto inline-flex min-h-[44px] touch-none items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-xs transition-colors active:scale-[0.98] ${
                  isolationEnabled && focusedUnitIds !== null
                    ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                    : 'border-slate-200 bg-white/95 text-slate-800 hover:bg-white dark:border-slate-700 dark:bg-[#131C2B]/95 dark:text-slate-100'
                }`}
              >
                {isolationEnabled && focusedUnitIds !== null ? (
                  <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span className="whitespace-nowrap">
                  {isolationEnabled && focusedUnitIds !== null
                    ? 'Allée isolée'
                    : 'Isolation allée'}
                </span>
              </button>
            ) : (
              <div className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-white/95 px-2.5 text-[11px] font-bold text-[#047857] shadow-xs dark:border-emerald-400/40 dark:bg-[#131C2B]/95 dark:text-emerald-300">
                <Footprints className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">Visite 1re pers.</span>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenStructureModal}
              className="pointer-events-auto inline-flex min-h-[44px] touch-none items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 text-xs font-bold text-slate-900 shadow-xs transition-colors hover:bg-white active:scale-[0.98] dark:border-slate-700 dark:bg-[#131C2B]/95 dark:text-slate-100"
            >
              <SlidersHorizontal
                className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap sm:hidden">Structure</span>
              <span className="hidden whitespace-nowrap sm:inline">Ajuster structure</span>
            </button>
          </div>

          <div
            ref={canvasMountRef}
            data-testid="pharmacy-3d-canvas-host"
            className={`w-full touch-none overscroll-none select-none ${
              isFullscreen
                ? 'h-full'
                : selectedUnit && sheetExpanded
                ? 'h-[24dvh] min-h-[180px] sm:h-[30dvh]'
                : selectedUnit
                ? 'h-[40dvh] min-h-[290px] sm:h-[46dvh] sm:min-h-[340px] sm:max-h-[440px]'
                : 'h-[56dvh] min-h-[390px] sm:h-[62dvh] sm:max-h-[600px]'
            }`}
          />

          {/* Bottom-Left Semi-Transparent Virtual Touch Joystick (Mode Marche only) */}
          {navigationMode === 'walk' && !webglError && (
            <div
              ref={joystickPadRef}
              data-testid="map3d-walk-joystick"
              role="application"
              aria-label="Joystick de déplacement en mode Marche"
              onPointerDown={handleJoystickPointerDown}
              onPointerMove={handleJoystickPointerMove}
              onPointerUp={handleJoystickPointerEnd}
              onPointerCancel={handleJoystickPointerEnd}
              onLostPointerCapture={handleJoystickPointerEnd}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute bottom-3 left-3 z-20 flex h-[112px] w-[112px] touch-none overscroll-none select-none items-center justify-center rounded-full border-2 border-white/75 bg-slate-900/35 shadow-md dark:border-emerald-400/55 dark:bg-slate-950/55"
            >
              {/* Subtle cardinal direction markers */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 text-[9px] font-extrabold text-white/80"
              >
                ▲
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 text-[9px] font-extrabold text-white/80"
              >
                ▼
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2 text-[9px] font-extrabold text-white/80"
              >
                ◀
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 text-[9px] font-extrabold text-white/80"
              >
                ▶
              </span>

              {/* Draggable Inner Thumb Knob */}
              <div
                ref={joystickKnobRef}
                className="pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-[#047857]/90 text-white shadow-md will-change-transform dark:border-slate-950 dark:bg-emerald-500/90 dark:text-slate-950"
              >
                <Footprints className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
          )}

          {/* Discreet Right-Side Vertical Floating One-Hand Touch Toolbar (>= 44px targets, includes Plein Écran) */}
          {!webglError && (
            <div
              role="toolbar"
              aria-label="Contrôles de zoom, caméra et plein écran 3D"
              data-testid="map3d-zoom-controls"
              className={`absolute right-2.5 z-10 flex touch-none overscroll-none select-none flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-sm dark:border-slate-700 dark:bg-[#131C2B]/95 ${
                selectedUnit ? 'bottom-2.5' : 'top-1/2 -translate-y-1/2'
              }`}
            >
              {navigationMode === 'orbit' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleZoomButtonClick(-1)}
                    onPointerDown={(e) => startHoldZoom(-1, e)}
                    onPointerUp={() => stopHoldZoom(true)}
                    onPointerCancel={() => stopHoldZoom(false)}
                    onLostPointerCapture={() => stopHoldZoom(false)}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label="Zoom avant (maintenir pour zoom continu)"
                    title="Zoom avant (cliquer ou maintenir)"
                    className="flex h-11 w-11 select-none touch-none items-center justify-center border-b border-slate-200 text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200 dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleZoomButtonClick(1)}
                    onPointerDown={(e) => startHoldZoom(1, e)}
                    onPointerUp={() => stopHoldZoom(true)}
                    onPointerCancel={() => stopHoldZoom(false)}
                    onLostPointerCapture={() => stopHoldZoom(false)}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label="Zoom arrière (maintenir pour zoom continu)"
                    title="Zoom arrière (cliquer ou maintenir)"
                    className="flex h-11 w-11 select-none touch-none items-center justify-center border-b border-slate-200 text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200 dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleFocusSelected}
                aria-label={
                  navigationMode === 'walk'
                    ? 'Se placer devant l’étagère sélectionnée'
                    : "Recentrer face à l'élément sélectionné"
                }
                title={
                  navigationMode === 'walk'
                    ? 'Aller devant la sélection'
                    : 'Focus face-à-face'
                }
                className={`flex h-11 w-11 items-center justify-center border-b border-slate-200 transition-colors dark:border-slate-800 ${
                  selectedCompartment || resolvedHighlight
                    ? 'bg-emerald-50 text-[#047857] hover:bg-emerald-100 dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-900/70'
                    : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Crosshair className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label={
                  navigationMode === 'walk'
                    ? 'Revenir derrière le comptoir'
                    : 'Réinitialiser la vue globale'
                }
                title={
                  navigationMode === 'walk'
                    ? 'Reset — Derrière le comptoir'
                    : 'Reset — Vue globale'
                }
                className="flex h-11 w-11 items-center justify-center border-b border-slate-200 text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200 dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                data-testid="map3d-fullscreen-toggle"
                aria-pressed={isFullscreen}
                aria-label={isFullscreen ? 'Quitter plein écran' : 'Passer en plein écran'}
                title={isFullscreen ? 'Quitter plein écran (Échap)' : 'Plein écran'}
                className={`flex h-11 w-11 items-center justify-center transition-colors ${
                  isFullscreen
                    ? 'bg-[#047857] text-white hover:bg-[#065F46] dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400'
                    : 'text-slate-800 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          )}

          {/* Graceful WebGL Fallback */}
          {webglError && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#F6F7F9] p-6 text-center dark:bg-[#0B111A]">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{webglError}</p>
              <p className="max-w-sm text-xs text-slate-600 dark:text-slate-400">
                Utilisez le bouton « Plan 2D » en haut pour continuer à consulter les meubles et
                étagères sans WebGL.
              </p>
            </div>
          )}

          {/* Subtle Bottom Orientation Hint (never overlaps joystick or bottom sheet) */}
          {!selectedUnit && !webglError && (
            <div
              className={`pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex justify-center ${
                navigationMode === 'walk'
                  ? 'pl-[124px] pr-14 sm:pl-[124px] sm:pr-14'
                  : 'pr-14 sm:pr-0'
              }`}
            >
              <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-center text-[11px] font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-[#131C2B]/95 dark:text-slate-300">
                {navigationMode === 'walk' ? (
                  <>
                    <span className="sm:hidden">Glisser : regarder · Tap : étagère</span>
                    <span className="hidden sm:inline">
                      ZQSD / WASD / Flèches : marcher · Clic-glisser : regarder · Clic : étagère
                    </span>
                  </>
                ) : (
                  <>
                    <span className="sm:hidden">Pivoter · Maintenir +/− · Tap : case</span>
                    <span className="hidden sm:inline">
                      1 doigt : pivoter · 2 doigts ou +/− maintenu : zoom · Tap : focus case
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Scalable Docked Bottom Sheet (Aperçu compact vs Déplier en grand + 30–80 meds/niveau + Ajout en série + Déplacer ici) */}
        {selectedUnit && selectedCompartment && (
          <section
            aria-label={`Détails ${selectedUnit.name}`}
            data-testid="map3d-bottom-sheet"
            data-sheet-expanded={sheetExpanded ? 'true' : 'false'}
            className={`border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-[#131C2B] ${
              isFullscreen
                ? sheetExpanded
                  ? 'max-h-[70dvh] shrink-0 overflow-y-auto overscroll-contain'
                  : 'max-h-[38dvh] shrink-0 overflow-y-auto overscroll-contain'
                : ''
            }`}
          >
            {/* Sticky Header + Mobile Thumb Grab Bar */}
            <div className={isFullscreen ? 'sticky top-0 z-10' : ''}>
              <button
                type="button"
                onClick={() => setSheetExpanded((prev) => !prev)}
                data-testid="map3d-sheet-expand-handle"
                aria-expanded={sheetExpanded}
                aria-label={
                  sheetExpanded
                    ? 'Réduire le panneau en mode Aperçu'
                    : 'Déplier le panneau en grand'
                }
                className="flex min-h-[34px] w-full items-center justify-center gap-2 border-b border-slate-200/80 bg-slate-50 px-4 py-1 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-100 active:bg-slate-200 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <span
                  aria-hidden="true"
                  className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600"
                />
                <span>{sheetExpanded ? 'Mode Aperçu' : 'Déplier en grand'}</span>
                {sheetExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              {/* Colored Top Strip Header */}
              <div
                className="flex items-start justify-between gap-3 px-4 py-2.5 text-white"
                style={{
                  backgroundColor: getUnitZoneColor(selectedUnit, zonesById),
                  color: selectedZone?.couleurTexte ?? '#FFFFFF',
                }}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-white/90">
                    {selectedZone ? selectedZone.nom : selectedUnit.shortLabel}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      {formatCompartmentName(
                        selectedUnit,
                        selectedCompartment.compartmentType,
                        selectedCompartment.compartmentIndex,
                        selectedCompartment.colonne
                      )}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h2 className="truncate text-base font-extrabold tracking-tight">
                      {selectedUnit.name}
                    </h2>
                    <span
                      data-testid="map3d-compartment-count"
                      className="font-mono text-xs font-bold text-white/95 tabular-nums"
                    >
                      · {displayedListBaseMeds.length}{' '}
                      {displayedListBaseMeds.length > 1 ? 'médicaments' : 'médicament'}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSheetExpanded((prev) => !prev)}
                    aria-label={sheetExpanded ? 'Réduire le panneau' : 'Déplier en grand'}
                    title={sheetExpanded ? 'Mode Aperçu' : 'Déplier en grand'}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-black/20 text-white hover:bg-black/30"
                  >
                    {sheetExpanded ? (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseSheet}
                    aria-label="Fermer le panneau du meuble"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-black/20 text-white hover:bg-black/30"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-3.5 sm:p-4">
              {/* Quick Compartment Switcher: 9x4 Tactile Grid or Standard Strip */}
              {isGridUnitSelected && selectedColonne !== undefined ? (
                <div
                  data-testid="map3d-grid-cell-switcher"
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      Grille {selectedGridShelvesCount}×4 · Colonne (Gauche 1 → Droite 4) &amp; Étagère (Haut 1 → Bas {selectedGridShelvesCount})
                    </span>
                    <div
                      role="group"
                      aria-label="Portée d'affichage du meuble"
                      className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-950"
                    >
                      <button
                        type="button"
                        aria-pressed={!showWholeUnitMeds}
                        onClick={() => setShowWholeUnitMeds(false)}
                        className={`min-h-[30px] rounded-md px-2 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                          !showWholeUnitMeds
                            ? 'bg-[#047857] text-white dark:bg-emerald-500 dark:text-slate-950'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        Case {formatCompactGridCellLabel(selectedColonne, selectedCompartment.compartmentIndex)} ({compartmentMeds.length})
                      </button>
                      <button
                        type="button"
                        data-testid="map3d-view-whole-unit-btn"
                        aria-pressed={showWholeUnitMeds}
                        onClick={() => setShowWholeUnitMeds((prev) => !prev)}
                        className={`min-h-[30px] rounded-md px-2 text-[11px] font-bold tabular-nums transition-colors ${
                          showWholeUnitMeds
                            ? 'bg-slate-950 text-white dark:bg-emerald-500 dark:text-slate-950'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        Voir tout le meuble ({totalUnitMeds.length})
                      </button>
                    </div>
                  </div>

                  {/* Columns: rendered left-to-right [1, 2, 3, 4] matching facing the cabinet */}
                  <div
                    role="group"
                    aria-label="Colonne 1 à 4 de gauche à droite"
                    className="grid grid-cols-4 gap-1.5"
                  >
                    {([1, 2, 3, 4] as const).map((col) => {
                      const active = selectedColonne === col;
                      const count =
                        medCountsByCompartment[
                          makeCompartmentKey(
                            selectedUnit.id,
                            'shelf',
                            selectedCompartment.compartmentIndex,
                            col
                          )
                        ] ?? 0;
                      return (
                        <button
                          key={`grid-col-${col}`}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            handleSelectCompartmentInUnit(
                              'shelf',
                              selectedCompartment.compartmentIndex,
                              col
                            )
                          }
                          className={`min-h-[38px] rounded-lg border px-2 font-mono text-xs font-extrabold tabular-nums transition-colors ${
                            active
                              ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                          }`}
                        >
                          Col.{col}
                          {col === 1 ? ' (G)' : col === 4 ? ' (D)' : ''}
                          {count > 0 ? ` (${count})` : ''}
                        </button>
                      );
                    })}
                  </div>

                  {/* Shelves 1..7 or 1..9 top-to-bottom */}
                  <div
                    role="group"
                    aria-label={`Étagère 1 à ${selectedGridShelvesCount} de haut en bas`}
                    className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
                  >
                    {Array.from({ length: selectedGridShelvesCount }, (_, i) => i + 1).map((idx) => {
                      const active = selectedCompartment.compartmentIndex === idx;
                      const count =
                        medCountsByCompartment[
                          makeCompartmentKey(selectedUnit.id, 'shelf', idx, selectedColonne)
                        ] ?? 0;
                      return (
                        <button
                          key={`grid-shelf-${idx}`}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            handleSelectCompartmentInUnit('shelf', idx, selectedColonne)
                          }
                          className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 font-mono text-xs font-bold tabular-nums transition-colors ${
                            active
                              ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                          }`}
                        >
                          Ét.{idx}
                          {count > 0 ? ` (${count})` : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {selectedUnit.type === 'counter' &&
                    Array.from({ length: selectedUnit.drawersCount }, (_, i) => i + 1).map(
                      (idx) => {
                        const active =
                          selectedCompartment.compartmentType === 'unit' &&
                          selectedCompartment.compartmentIndex === idx;
                        const count =
                          medCountsByCompartment[
                            makeCompartmentKey(selectedUnit.id, 'unit', idx)
                          ] ?? 0;
                        return (
                          <button
                            key={`u-${idx}`}
                            type="button"
                            onClick={() => handleSelectCompartmentInUnit('unit', idx)}
                            className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 font-mono text-xs font-bold tabular-nums transition-colors ${
                              active
                                ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            Tir.{idx}
                            {count > 0 ? ` (${count})` : ''}
                          </button>
                        );
                      }
                    )}

                  {selectedUnit.shelvesCount > 0 &&
                    Array.from({ length: selectedUnit.shelvesCount }, (_, i) => i + 1).map(
                      (idx) => {
                        const active =
                          selectedCompartment.compartmentType === 'shelf' &&
                          selectedCompartment.compartmentIndex === idx;
                        const count =
                          medCountsByCompartment[
                            makeCompartmentKey(selectedUnit.id, 'shelf', idx)
                          ] ?? 0;
                        const shortShelfLabel =
                          selectedUnit.type === 'fridge'
                            ? `Cl.${idx}`
                            : isGlassDisplayUnit(selectedUnit.type) && idx === 1
                            ? 'Niv.1 Bas'
                            : `Ét.${idx}`;
                        return (
                          <button
                            key={`s-${idx}`}
                            type="button"
                            onClick={() => handleSelectCompartmentInUnit('shelf', idx)}
                            className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 font-mono text-xs font-bold tabular-nums transition-colors ${
                              active
                                ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            {shortShelfLabel}
                            {count > 0 ? ` (${count})` : ''}
                          </button>
                        );
                      }
                    )}

                  {selectedUnit.type !== 'counter' &&
                    selectedUnit.drawersCount > 0 &&
                    Array.from({ length: selectedUnit.drawersCount }, (_, i) => i + 1).map(
                      (idx) => {
                        const active =
                          selectedCompartment.compartmentType === 'drawer' &&
                          selectedCompartment.compartmentIndex === idx;
                        const count =
                          medCountsByCompartment[
                            makeCompartmentKey(selectedUnit.id, 'drawer', idx)
                          ] ?? 0;
                        return (
                          <button
                            key={`d-${idx}`}
                            type="button"
                            onClick={() => handleSelectCompartmentInUnit('drawer', idx)}
                            className={`min-h-[36px] shrink-0 rounded-lg border px-2.5 font-mono text-xs font-bold tabular-nums transition-colors ${
                              active
                                ? 'border-amber-600 bg-amber-600 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-slate-950'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            Tir.{idx}
                            {count > 0 ? ` (${count})` : ''}
                          </button>
                        );
                      }
                    )}
                </div>
              )}

              {/* Primary 3D-to-Database Action Bar: Ajout rapide en série · Déplacer ici · Fiche complète */}
              <div className="flex flex-wrap items-center gap-2">
                {onQuickBatchAddMedication && (
                  <button
                    type="button"
                    data-testid="map3d-batch-add-toggle"
                    onClick={handleOpenBatchAdd}
                    aria-pressed={sheetMode === 'batch-add'}
                    className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition-colors active:scale-[0.98] ${
                      sheetMode === 'batch-add'
                        ? 'bg-slate-950 text-white dark:bg-emerald-400 dark:text-slate-950'
                        : 'bg-[#047857] text-white hover:bg-[#065F46]'
                    }`}
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>+ Ajout rapide en série</span>
                  </button>
                )}

                {onMoveMedicationToCompartment && (
                  <button
                    type="button"
                    data-testid="map3d-move-here-toggle"
                    onClick={handleOpenMoveHere}
                    aria-pressed={sheetMode === 'move-here'}
                    className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors active:scale-[0.98] ${
                      sheetMode === 'move-here'
                        ? 'border-slate-950 bg-slate-950 text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Déplacer ici</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const sec: ShelfSection | undefined =
                      isShelfSelected && !isGridUnitSelected
                        ? sheetSectionFilter !== 'all'
                          ? sheetSectionFilter
                          : 'milieu'
                        : undefined;
                    const col = isGridUnitSelected ? selectedColonne : undefined;
                    const loc = formatFull3DLocation(
                      selectedUnit,
                      selectedCompartment.compartmentType,
                      selectedCompartment.compartmentIndex,
                      sec,
                      col
                    );
                    onPlaceMedicationHere({
                      zoneId: selectedUnit.zoneId,
                      emplacementExact: loc,
                      furniture3dId: selectedUnit.id,
                      compartmentType: selectedCompartment.compartmentType,
                      compartmentIndex: selectedCompartment.compartmentIndex,
                      colonne: col,
                      sectionEtagere: sec,
                    });
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Fiche complète</span>
                </button>
              </div>

              {/* MODE 1: Ultra-Fast Locked Batch Add Form ("Ajout rapide en série") */}
              {sheetMode === 'batch-add' && onQuickBatchAddMedication && (
                <form
                  onSubmit={handleBatchAddSubmit}
                  data-testid="map3d-batch-add-form"
                  className="space-y-3 rounded-xl border-2 border-[#047857]/35 bg-emerald-50/40 p-3.5 dark:border-emerald-500/40 dark:bg-emerald-950/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 text-xs font-extrabold text-[#047857] dark:text-emerald-300">
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        Verrouillé : {selectedUnit.shortLabel} ·{' '}
                        {isGridUnitSelected
                          ? formatGridCellLabel(batchColonne, batchEtagere)
                          : formatCompartmentName(
                              selectedUnit,
                              selectedCompartment.compartmentType,
                              selectedCompartment.compartmentIndex
                            )}
                      </span>
                    </div>
                    {batchAddedCount > 0 && (
                      <span className="font-mono text-[11px] font-bold text-[#047857] tabular-nums dark:text-emerald-300">
                        +{batchAddedCount} ajouté{batchAddedCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label
                        htmlFor="batch-med-nom"
                        className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        Nom commercial *
                      </label>
                      <input
                        ref={batchNameInputRef}
                        id="batch-med-nom"
                        data-testid="map3d-batch-nom-input"
                        type="text"
                        required
                        autoComplete="off"
                        value={batchNom}
                        onChange={(e) => setBatchNom(e.target.value)}
                        placeholder="Ex. Doliprane"
                        className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="batch-med-dosage"
                        className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        Dosage
                      </label>
                      <input
                        id="batch-med-dosage"
                        data-testid="map3d-batch-dosage-input"
                        type="text"
                        autoComplete="off"
                        value={batchDosage}
                        onChange={(e) => setBatchDosage(e.target.value)}
                        placeholder="Ex. 1000 mg"
                        className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="batch-med-dci"
                        className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300"
                      >
                        DCI (optionnel)
                      </label>
                      <input
                        id="batch-med-dci"
                        data-testid="map3d-batch-dci-input"
                        type="text"
                        autoComplete="off"
                        value={batchDci}
                        onChange={(e) => setBatchDci(e.target.value)}
                        placeholder="Ex. Paracétamol"
                        className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {isShelfSelected && isGridUnitSelected ? (
                    <div className="space-y-2">
                      <div>
                        <span className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Colonne (Gauche 1 → Droite 4)
                        </span>
                        <div
                          role="group"
                          aria-label="Colonne 1 à 4 (Gauche vers Droite)"
                          className="grid grid-cols-4 gap-1.5"
                        >
                          {([1, 2, 3, 4] as const).map((col) => {
                            const active = batchColonne === col;
                            return (
                              <button
                                key={`batch-col-${col}`}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setBatchColonne(col)}
                                className={`min-h-[40px] rounded-xl border font-mono text-xs font-extrabold tabular-nums transition-colors ${
                                  active
                                    ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                }`}
                              >
                                {col}
                                {col === 1 ? ' G' : col === 4 ? ' D' : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Étagère (Haut 1 → Bas {selectedGridShelvesCount})
                        </span>
                        <div
                          role="group"
                          aria-label={`Étagère 1 à ${selectedGridShelvesCount} (Haut vers Bas)`}
                          className={
                            selectedGridShelvesCount === 7
                              ? 'grid grid-cols-7 gap-1'
                              : 'grid grid-cols-9 gap-1'
                          }
                        >
                          {Array.from({ length: selectedGridShelvesCount }, (_, i) => i + 1).map((et) => {
                            const active = batchEtagere === et;
                            return (
                              <button
                                key={`batch-et-${et}`}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setBatchEtagere(et)}
                                className={`min-h-[38px] rounded-lg border font-mono text-xs font-extrabold tabular-nums transition-colors ${
                                  active
                                    ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                                }`}
                              >
                                {et}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : isShelfSelected ? (
                    <div>
                      <span className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Position sur l’étagère
                      </span>
                      <div
                        role="group"
                        aria-label="Position horizontale sur l'étagère"
                        className="grid grid-cols-3 gap-1.5"
                      >
                        {(['gauche', 'milieu', 'droite'] as const).map((sec) => {
                          const active = batchSection === sec;
                          return (
                            <button
                              key={sec}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setBatchSection(sec)}
                              className={`min-h-[42px] rounded-xl border text-xs font-extrabold transition-colors ${
                                active
                                  ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                              }`}
                            >
                              {formatShelfSectionLabel(sec)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <button
                      type="submit"
                      data-testid="map3d-batch-submit-btn"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#065F46] active:scale-[0.98]"
                    >
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Enregistrer + Suivant</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSheetMode('list')}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Terminer
                    </button>
                  </div>

                  {batchLastAdded && (
                    <p
                      role="status"
                      className="text-[11px] font-bold text-[#047857] dark:text-emerald-300"
                    >
                      Ajouté en 3D : {batchLastAdded}
                    </p>
                  )}
                </form>
              )}

              {/* MODE 2: 1-Tap Reassign Existing Medication Here ("Déplacer ici") */}
              {sheetMode === 'move-here' && onMoveMedicationToCompartment && (
                <div
                  data-testid="map3d-move-here-panel"
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Réaffecter un médicament vers cet emplacement
                    </span>
                    <button
                      type="button"
                      onClick={() => setSheetMode('list')}
                      className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                    >
                      Fermer
                    </button>
                  </div>

                  {isShelfSelected && isGridUnitSelected ? (
                    <div className="space-y-2">
                      <div
                        role="group"
                        aria-label="Colonne cible 1 à 4 (Gauche vers Droite)"
                        className="grid grid-cols-4 gap-1.5"
                      >
                        {([1, 2, 3, 4] as const).map((col) => {
                          const active = moveColonne === col;
                          return (
                            <button
                              key={`move-col-${col}`}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setMoveColonne(col)}
                              className={`min-h-[38px] rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${
                                active
                                  ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                              }`}
                            >
                              Col. {col}
                            </button>
                          );
                        })}
                      </div>
                      <div
                        role="group"
                        aria-label={`Étagère cible 1 à ${selectedGridShelvesCount} (Haut vers Bas)`}
                        className={
                          selectedGridShelvesCount === 7
                            ? 'grid grid-cols-7 gap-1'
                            : 'grid grid-cols-9 gap-1'
                        }
                      >
                        {Array.from({ length: selectedGridShelvesCount }, (_, i) => i + 1).map((et) => {
                          const active = moveEtagere === et;
                          return (
                            <button
                              key={`move-et-${et}`}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setMoveEtagere(et)}
                              className={`min-h-[36px] rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${
                                active
                                  ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                              }`}
                            >
                              {et}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : isShelfSelected ? (
                    <div
                      role="group"
                      aria-label="Section cible sur l'étagère"
                      className="grid grid-cols-3 gap-1.5"
                    >
                      {(['gauche', 'milieu', 'droite'] as const).map((sec) => {
                        const active = moveSection === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setMoveSection(sec)}
                            className={`min-h-[38px] rounded-lg border text-xs font-bold transition-colors ${
                              active
                                ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                            }`}
                          >
                            {formatShelfSectionLabel(sec)}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={moveSearchQuery}
                      onChange={(e) => setMoveSearchQuery(e.target.value)}
                      placeholder="Rechercher un produit existant (nom, DCI)..."
                      aria-label="Rechercher un médicament à déplacer ici"
                      className="h-10 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-8 text-xs font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>

                  {lastMovedLabel && (
                    <p
                      role="status"
                      className="text-[11px] font-bold text-[#047857] dark:text-emerald-300"
                    >
                      Déplacé ici : {lastMovedLabel}
                    </p>
                  )}

                  <div className="max-h-[210px] space-y-1.5 overflow-y-auto overscroll-contain pr-0.5">
                    {movableMeds.length === 0 ? (
                      <p className="py-3 text-center text-xs text-slate-500 dark:text-slate-400">
                        Aucun autre médicament trouvé.
                      </p>
                    ) : (
                      movableMeds.map((med) => (
                        <div
                          key={med.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-extrabold text-slate-950 dark:text-white">
                              {med.nomCommercial}{' '}
                              {med.dosage && med.dosage !== 'Standard' && (
                                <span className="font-mono font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                                  {med.dosage}
                                </span>
                              )}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {med.emplacementExact}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleMoveMedicationHere(med)}
                            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-[#047857] px-2.5 text-xs font-bold text-white hover:bg-[#065F46] active:scale-[0.98]"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Déplacer</span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* MODE 3: Scalable Medication List (optimized for 30–80 meds/level) */}
              {sheetMode === 'list' && (
                <div>
                  {/* Instant Filter Bar + A–Z Sort + Gauche/Milieu/Droite Filter whenever > 5 meds */}
                  {displayedListBaseMeds.length > 5 && (
                    <div
                      data-testid="map3d-sheet-filter-bar"
                      className="mb-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <div className="flex items-center gap-1.5">
                        <div className="relative min-w-0 flex-1">
                          <Search
                            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={sheetSearchQuery}
                            onChange={(e) => setSheetSearchQuery(e.target.value)}
                            placeholder={`Filtrer parmi ${displayedListBaseMeds.length} produits...`}
                            aria-label="Filtrer les médicaments de cette étagère"
                            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-2.5 pl-8 text-xs font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSheetSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
                          }
                          aria-label={
                            sheetSortOrder === 'asc'
                              ? 'Tri A vers Z (cliquer pour inverser)'
                              : 'Tri Z vers A (cliquer pour inverser)'
                          }
                          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        >
                          {sheetSortOrder === 'asc' ? (
                            <ArrowDownAZ className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowUpZA className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{sheetSortOrder === 'asc' ? 'A–Z' : 'Z–A'}</span>
                        </button>
                      </div>

                      {isShelfSelected && !isGridUnitSelected && (
                        <div
                          role="group"
                          aria-label="Filtrer par tiers d'étagère"
                          className="grid grid-cols-4 gap-1"
                        >
                          {(
                            [
                              { id: 'all', label: 'Tous', count: compartmentMeds.length },
                              { id: 'gauche', label: 'Gauche', count: sectionCounts.gauche },
                              { id: 'milieu', label: 'Milieu', count: sectionCounts.milieu },
                              { id: 'droite', label: 'Droite', count: sectionCounts.droite },
                            ] as const
                          ).map((tab) => {
                            const active = sheetSectionFilter === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setSheetSectionFilter(tab.id)}
                                className={`min-h-[34px] rounded-lg border px-1.5 text-[11px] font-bold tabular-nums transition-colors ${
                                  active
                                    ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                                }`}
                              >
                                {tab.label} ({tab.count})
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {displayedListBaseMeds.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      Aucun médicament enregistré sur cet emplacement précis.
                    </p>
                  ) : filteredCompartmentMeds.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      Aucun résultat pour ce filtre sur cette étagère.
                    </p>
                  ) : (
                    <div
                      className={`space-y-1.5 overflow-y-auto overscroll-contain pr-0.5 ${
                        sheetExpanded ? 'max-h-[52dvh]' : 'max-h-[220px]'
                      }`}
                    >
                      {filteredCompartmentMeds.map((med) => {
                        const isTarget = activeHighlightedMedication?.id === med.id;
                        const resolvedMedCell = isGridUnitSelected
                          ? resolveMedication3DLocation(med, layout)
                          : null;
                        const sectionLabel = isGridUnitSelected
                          ? resolvedMedCell && resolvedMedCell.colonne !== undefined
                            ? formatGridCellLabel(
                                resolvedMedCell.colonne,
                                resolvedMedCell.compartmentIndex
                              )
                            : null
                          : isShelfSelected
                          ? formatShelfSectionLabel(
                              sanitizeShelfSection(med.sectionEtagere) ?? 'milieu'
                            )
                          : null;
                        return (
                          <div
                            key={med.id}
                            className={`flex min-h-[50px] items-center justify-between gap-2 rounded-xl border p-1.5 transition-colors ${
                              isTarget
                                ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/50'
                                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/80'
                            }`}
                          >
                            {/* Tap left/main area to target & illuminate exact 3D shelf section / grid cell */}
                            <button
                              type="button"
                              onClick={() => handleTargetMedicationIn3D(med)}
                              className="min-w-0 flex-1 rounded-lg px-2 py-1 text-left focus:outline-none"
                              title="Localiser sur l'étagère 3D"
                            >
                              <div className="flex items-baseline gap-2">
                                <span className="truncate text-sm font-extrabold text-slate-950 dark:text-white">
                                  {med.nomCommercial}
                                </span>
                                {med.dosage && med.dosage !== 'Standard' && (
                                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                                    {med.dosage}
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-400">
                                <span>{med.dci}</span>
                                {sectionLabel && (
                                  <>
                                    <span className="mx-1.5 text-slate-400" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="font-mono font-bold text-[#047857] tabular-nums dark:text-emerald-400">
                                      {sectionLabel}
                                    </span>
                                  </>
                                )}
                              </p>
                            </button>

                            {/* Direct "Conseil" button opens the patient counseling sheet */}
                            <button
                              type="button"
                              onClick={() => onSelectMedication(med)}
                              aria-label={`Ouvrir la fiche conseil de ${med.nomCommercial}`}
                              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-[#047857] px-2.5 text-xs font-bold text-white transition-colors hover:bg-[#065F46] active:scale-[0.98]"
                            >
                              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>Conseil</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Editable Sorting Rule of this Furniture Unit */}
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
                        <Layers
                          className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>Règle de classement du meuble</span>
                      </div>
                      {!isEditingRule && (
                        <button
                          type="button"
                          onClick={handleStartEditRule}
                          className="inline-flex min-h-[30px] items-center gap-1 rounded-lg px-2 text-xs font-bold text-[#047857] hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                        >
                          <Edit3 className="h-3 w-3" aria-hidden="true" />
                          <span>Modifier</span>
                        </button>
                      )}
                    </div>

                    {isEditingRule ? (
                      <div className="mt-2 space-y-2">
                        <input
                          type="text"
                          aria-label="Règle de classement du meuble"
                          value={ruleDraft}
                          onChange={(e) => setRuleDraft(e.target.value)}
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingRule(false)}
                            className="min-h-[34px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveRule}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#047857] px-3 text-xs font-bold text-white hover:bg-[#065F46]"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Enregistrer</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                        {selectedUnit.sortingRule}
                      </p>
                    )}
                  </div>

                  {/* Other medications in the same cabinet for quick awareness */}
                  {!(isGridUnitSelected && showWholeUnitMeds) && otherUnitMeds.length > 0 && (
                    <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <p className="mb-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        Autres médicaments dans {selectedUnit.name} ({otherUnitMeds.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {otherUnitMeds.slice(0, 18).map((med) => {
                          const otherCell = isGridUnitSelected
                            ? resolveMedication3DLocation(med, layout)
                            : null;
                          return (
                            <button
                              key={med.id}
                              type="button"
                              onClick={() => handleTargetMedicationIn3D(med)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <span>{med.nomCommercial}</span>
                              {otherCell && otherCell.colonne !== undefined && (
                                <span className="font-mono text-[10px] font-bold text-[#047857] tabular-nums dark:text-emerald-400">
                                  {formatCompactGridCellLabel(
                                    otherCell.colonne,
                                    otherCell.compartmentIndex
                                  )}
                                </span>
                              )}
                            </button>
                          );
                        })}
                        {otherUnitMeds.length > 18 && (
                          <span className="inline-flex min-h-[34px] items-center px-1.5 font-mono text-[11px] font-bold text-slate-500 tabular-nums dark:text-slate-400">
                            +{otherUnitMeds.length - 18} autres
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Compact Zone Legend Strip below the 3D scene (hidden in fullscreen for max viewport) */}
      {!isFullscreen && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs font-medium text-slate-600 dark:text-slate-400">
          {zones.map((z) => (
            <span key={z.id} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: z.couleur }}
                aria-hidden="true"
              />
              <span>{z.nomCourt}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
