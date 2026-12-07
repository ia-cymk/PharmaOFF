import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Crosshair,
  Edit3,
  Eye,
  EyeOff,
  Layers,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  buildGuidanceRouteInfo,
  formatCompact3DLocationBadge,
  formatCompartmentName,
  formatFull3DLocation,
  getCameraPresetForUnit,
  getCameraViewForUnit,
  getFocusedUnitIds,
  getUnitZoneColor,
  isGlassDisplayUnit,
  resolveMedication3DLocation,
  type AisleId,
  type CameraPresetId,
  type CompartmentType,
  type Fallback3DTarget,
  type Furniture3DUnit,
  type Pharmacy3DLayoutConfig,
  type Vector3Tuple,
} from '../data/pharmacy3dLayout';
import type { Medication, Zone } from '../data/pharmacyData';
import {
  buildGuidancePathVisuals,
  buildPharmacy3DScene,
  createSkyGradientTexture,
  makeCompartmentKey,
  type BuiltCompartment,
  type BuiltPharmacyScene,
  type GuidancePathVisuals,
} from '../utils/pharmacy3dSceneBuilder';
import { searchMedications } from '../utils/fuzzySearch';

export interface SelectedCompartmentState {
  unitId: string;
  compartmentType: CompartmentType;
  compartmentIndex: number;
}

export interface PlaceMedication3DPrefill {
  zoneId: string;
  emplacementExact: string;
  furniture3dId: string;
  compartmentType: CompartmentType;
  compartmentIndex: number;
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
const _scratchZoomVec = new THREE.Vector3();
const _scratchClampDelta = new THREE.Vector3();
const _scratchRayDir = new THREE.Vector3();
const _scratchRayHit = new THREE.Vector3();
const _scratchToWall = new THREE.Vector3();
const _scratchWallRay = new THREE.Ray();
const _pharmacyInteriorCenter = new THREE.Vector3(-1.1, 1.0, -0.3);

const CAMERA_MIN_DISTANCE = 0.55;
const CAMERA_MAX_DISTANCE = 24.0;
const CAMERA_GLIDE_MS = 450;
const CAMERA_ZOOM_STEP_MS = 230;
const HOLD_ZOOM_DELAY_MS = 140;
const TAP_MAX_MOVE_PX = 6;

const TARGET_BOUNDS = {
  minX: -6.8,
  maxX: 4.4,
  minY: 0.2,
  maxY: 2.6,
  minZ: -5.6,
  maxZ: 5.2,
} as const;

interface CameraTransitionState {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  startTime: number | null;
  durationMs: number;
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
  distanceScale = 1.0
): { position: Vector3Tuple; target: Vector3Tuple } {
  unitGroup.updateMatrixWorld(true);
  _scratchWorldCenter.copy(comp.localCenter).applyMatrix4(unitGroup.matrixWorld);

  const tx = _scratchWorldCenter.x;
  const ty = _scratchWorldCenter.y;
  const tz = _scratchWorldCenter.z;

  // Exact outward front normal of the shelf face
  const nx = Math.sin(unit.rotationY);
  const nz = Math.cos(unit.rotationY);
  const baseDist = Math.max(0.9, comp.focusDistance * distanceScale);

  const target = clampTargetTuple({ x: tx, y: ty, z: tz });

  if (unit.type === 'aisle_cabinet') {
    // True face-on framing along outward normal (+X for left/right-outer faces, -X for right-inner faces)
    const isOpenRightFace = unit.aisle === 'allee-3';
    const faceDist = isOpenRightFace
      ? THREE.MathUtils.clamp(baseDist * 0.92, 1.45, 2.55)
      : THREE.MathUtils.clamp(baseDist * 0.78, 1.38, 2.25);
    return {
      position: {
        x: THREE.MathUtils.clamp(tx + nx * faceDist, -6.4, 4.45),
        y: Math.max(0.48, ty + 0.06),
        z: tz + nz * faceDist,
      },
      target,
    };
  }

  if (unit.type === 'tableaux_cabinet' || unit.type === 'fridge') {
    // Narrow corridor behind Placard 1-Gauche: exact face-on along +X normal
    const corridorDist = THREE.MathUtils.clamp(baseDist * 0.88, 1.45, 2.45);
    return {
      position: {
        x: tx + nx * corridorDist,
        y: Math.max(0.55, ty + 0.08),
        z: tz + nz * corridorDist,
      },
      target,
    };
  }

  if (unit.type === 'parapharmacy') {
    const faceDist = THREE.MathUtils.clamp(baseDist * 0.96, 1.65, 2.85);
    return {
      position: {
        x: tx + nx * faceDist,
        y: Math.max(0.55, ty + 0.08),
        z: tz + nz * faceDist,
      },
      target,
    };
  }

  if (unit.type === 'counter') {
    const faceDist = THREE.MathUtils.clamp(baseDist, 1.25, 2.2);
    return {
      position: {
        x: tx + nx * faceDist,
        y: Math.max(0.58, ty + 0.14),
        z: tz + nz * faceDist,
      },
      target,
    };
  }

  // Back-counter glass blocks (Arrière-Gauche / Arrière-Droite)
  const faceDist = THREE.MathUtils.clamp(baseDist * 0.94, 1.6, 2.75);
  return {
    position: {
      x: tx + nx * faceDist,
      y: Math.max(0.56, ty + 0.08),
      z: tz + nz * faceDist,
    },
    target,
  };
}

/**
 * Progressive zoom factor that slows down smoothly as the camera gets close
 * to a shelf for surgical precision.
 */
function computeProgressiveStepFactor(currentDist: number, direction: -1 | 1): number {
  const proximityT = THREE.MathUtils.clamp(
    (currentDist - CAMERA_MIN_DISTANCE) / 3.2,
    0.22,
    1.0
  );
  // Far away: ~26% zoom step; very close: ~10% precision micro-step
  const inStep = THREE.MathUtils.lerp(0.9, 0.74, proximityT);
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
  onUpdateUnitSortingRule,
  onOpenStructureModal,
  isDark,
}: Pharmacy3DMapProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const search3dInputRef = useRef<HTMLInputElement | null>(null);
  const search3dContainerRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [search3dQuery, setSearch3dQuery] = useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [internalHighlightedMed, setInternalHighlightedMed] = useState<Medication | null>(null);

  const [activePreset, setActivePreset] = useState<CameraPresetId>('global');
  const [isolatedAisle, setIsolatedAisle] = useState<AisleId | null>(null);
  const [isolationEnabled, setIsolationEnabled] = useState<boolean>(true);
  const [selectedCompartment, setSelectedCompartment] =
    useState<SelectedCompartmentState | null>(null);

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

  // Map every medication to its resolved 3D compartment key & unitId
  const { medsByCompartment, medsByUnit, medCountsByCompartment } = useMemo(() => {
    const byComp: Record<string, Medication[]> = {};
    const byUnit: Record<string, Medication[]> = {};
    const counts: Record<string, number> = {};

    for (const med of medications) {
      const resolved = resolveMedication3DLocation(med, layout);
      if (!resolved) continue;
      const key = makeCompartmentKey(
        resolved.unitId,
        resolved.compartmentType,
        resolved.compartmentIndex
      );
      if (!byComp[key]) byComp[key] = [];
      byComp[key].push(med);
      counts[key] = (counts[key] ?? 0) + 1;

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
    };
  }, [medications, layout]);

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
        resolvedHighlight.compartmentIndex
      );
      return {
        kind: 'medication' as const,
        key: `med:${activeHighlightedMedication.id}:${resolvedHighlight.unitId}:${resolvedHighlight.compartmentType}:${resolvedHighlight.compartmentIndex}`,
        medication: activeHighlightedMedication,
        unit,
        unitId: resolvedHighlight.unitId,
        compartmentType: resolvedHighlight.compartmentType,
        compartmentIndex: resolvedHighlight.compartmentIndex,
        displayName:
          activeHighlightedMedication.dosage &&
          activeHighlightedMedication.dosage !== 'Standard'
            ? `${activeHighlightedMedication.nomCommercial} ${activeHighlightedMedication.dosage}`
            : activeHighlightedMedication.nomCommercial,
        spriteSubtitle: formatCompartmentName(
          unit,
          resolvedHighlight.compartmentType,
          resolvedHighlight.compartmentIndex
        ),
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
        fallbackTarget.compartmentIndex
      );
      return {
        kind: 'fallback' as const,
        key: `fallback:${fallbackTarget.query}:${fallbackTarget.unitId}:${fallbackTarget.compartmentType}:${fallbackTarget.compartmentIndex}`,
        fallback: fallbackTarget,
        unit,
        unitId: fallbackTarget.unitId,
        compartmentType: fallbackTarget.compartmentType,
        compartmentIndex: fallbackTarget.compartmentIndex,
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
    transition: CameraTransitionState | null;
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
  // During active medication guidance, isolate ONLY the target unit so opposing cabinets become light ghost glass
  const focusedUnitIds = useMemo(() => {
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
  }, [isolationEnabled, activePreset, layout, isolatedAisle, selectedCompartment, activeGuidance]);

  // Automatically fade the left backroom wall + separation stub when inspecting Tableaux & Frigo
  const shouldFadeLeftWall = useMemo(() => {
    if (!isolationEnabled) return false;
    return (
      activePreset === 'tableaux-frigo' ||
      isolatedAisle === 'tableaux-frigo' ||
      selectedCompartment?.unitId === 'tableaux' ||
      selectedCompartment?.unitId === 'frigo' ||
      activeGuidance?.unitId === 'tableaux' ||
      activeGuidance?.unitId === 'frigo'
    );
  }, [isolationEnabled, activePreset, isolatedAisle, selectedCompartment, activeGuidance]);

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

  // Smoothly focus camera directly face-to-face onto a specific compartment (double-tap, Focus button, search)
  const focusCompartment = useCallback(
    (
      unitId: string,
      compartmentType: CompartmentType,
      compartmentIndex: number,
      distanceScale = 1.0,
      durationMs = CAMERA_GLIDE_MS
    ) => {
      const unit = layoutRef.current.units.find((u) => u.id === unitId);
      if (!unit) return;

      const engine = engineRef.current;
      const key = makeCompartmentKey(unitId, compartmentType, compartmentIndex);
      const builtComp = engine?.built?.compartmentsByKey.get(key);
      const builtUnit = engine?.built?.unitsById.get(unitId);

      if (builtComp && builtUnit) {
        const closeView = computeCompartmentFocusView(
          unit,
          builtComp,
          builtUnit.group,
          distanceScale
        );
        animateCameraTo(closeView.position, closeView.target, durationMs);
      } else {
        const unitView = getCameraViewForUnit(unit);
        animateCameraTo(unitView.position, unitView.target, durationMs);
      }
    },
    [animateCameraTo]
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

    setSelectedCompartment({
      unitId: activeGuidance.unitId,
      compartmentType: activeGuidance.compartmentType,
      compartmentIndex: activeGuidance.compartmentIndex,
    });
    setActivePreset(getCameraPresetForUnit(activeGuidance.unit));
    setIsolatedAisle(activeGuidance.unit.aisle);
    setIsolationEnabled(true);
    setIsEditingRule(false);

    focusCompartment(
      activeGuidance.unitId,
      activeGuidance.compartmentType,
      activeGuidance.compartmentIndex,
      1.18,
      CAMERA_GLIDE_MS
    );
  }, [activeGuidance, focusCompartment]);

  const handleSelectQuick3DResult = useCallback(
    (medication: Medication) => {
      setSearch3dQuery(medication.nomCommercial);
      setIsSearchDropdownOpen(false);
      search3dInputRef.current?.blur();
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

  // Select a camera preset from the horizontal bar
  const handleSelectCameraPreset = useCallback(
    (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setActivePreset(presetId);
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
    [animateCameraTo]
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

  // Focus button on the right-side floating touch bar
  const handleFocusSelected = useCallback(() => {
    const targetComp =
      selectedCompartment ??
      (activeGuidance
        ? {
            unitId: activeGuidance.unitId,
            compartmentType: activeGuidance.compartmentType,
            compartmentIndex: activeGuidance.compartmentIndex,
          }
        : null);

    if (targetComp) {
      const unit = unitsById[targetComp.unitId];
      if (unit) {
        setIsolationEnabled(true);
        setIsolatedAisle(unit.aisle);
        setActivePreset(getCameraPresetForUnit(unit));
      }
      focusCompartment(
        targetComp.unitId,
        targetComp.compartmentType,
        targetComp.compartmentIndex,
        1.0,
        CAMERA_GLIDE_MS
      );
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
    activePreset,
    handleSelectCameraPreset,
  ]);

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
    renderer.domElement.style.overscrollBehavior = 'contain';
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

    // Camera positioned at Vue globale initially (near = 0.05 prevents close-up geometry clipping)
    const globalPreset = CAMERA_PRESETS[0];
    const camera = new THREE.PerspectiveCamera(42, initWidth / initHeight, 0.05, 90);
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
        const isFaded = focusedSet !== null && !focusedSet.has(builtUnit.unitId);

        // Ghost glass (opacity 0.12, depthWrite false) for non-targeted units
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
          m.opacity = isFaded ? Math.min(0.12, origOpacity * 0.45) : origOpacity;
          m.depthWrite = isFaded ? false : Boolean(m.userData.origDepthWrite);
          if (changed) {
            m.needsUpdate = true;
          }
        }

        // Preserve crisp architectural wireframe edges on ghosted furniture for spatial landmarks
        for (const edgeMat of builtUnit.edgeMaterials) {
          if (edgeMat.userData.origOpacity === undefined) {
            edgeMat.userData.origOpacity = edgeMat.opacity;
          }
          const origEdgeOpacity =
            typeof edgeMat.userData.origOpacity === 'number'
              ? edgeMat.userData.origOpacity
              : 0.65;
          edgeMat.opacity = isFaded ? (darkTheme ? 0.25 : 0.22) : origEdgeOpacity;
        }

        if (builtUnit.contactShadowMaterial) {
          const baseShadowOpacity = darkTheme ? 0.62 : 0.44;
          builtUnit.contactShadowMaterial.opacity = isFaded ? 0.04 : baseShadowOpacity;
        }

        for (const comp of builtUnit.compartments) {
          const isPulsing = comp.key === pulsingKey;
          const isSelected = comp.key === selectedKey;
          const mat = comp.visualMaterial;
          const prevTransparent = mat.transparent;
          const isAiryGlassBay = comp.baseTransparent && comp.baseOpacity < 0.35;

          if (isFaded && !isSelected && !isPulsing) {
            mat.transparent = true;
            mat.opacity = Math.min(0.12, comp.baseOpacity);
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
     * 2. Zoom-in reveal of discreet numeric level badges (1, 2, 3...) on furniture stiles
     */
    const updateDynamicSceneElements = (dt: number): boolean => {
      const engine = engineRef.current;
      if (!engine?.built) return false;

      let stillAnimating = false;
      const { smartWalls, unitsById: builtUnits } = engine.built;

      // Precompute camera -> target and camera -> interior-center rays once
      _scratchRayDir.copy(controls.target).sub(camera.position);
      const distToTarget = _scratchRayDir.length();
      const hasTargetRay = distToTarget > 0.05;
      if (hasTargetRay) {
        _scratchWallRay.origin.copy(camera.position);
        _scratchWallRay.direction.copy(_scratchRayDir).divideScalar(distToTarget);
      }

      const wallLerp = isSoftwareGl ? 1 : Math.min(1, dt * 11);

      for (const wall of smartWalls) {
        let obstructed = false;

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

        // Rule D: Exterior wall sits between camera and pharmacy interior center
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
            // Restore target ray for subsequent walls
            if (hasTargetRay) {
              _scratchRayDir.copy(controls.target).sub(camera.position);
              _scratchWallRay.direction.copy(_scratchRayDir).divideScalar(distToTarget);
            }
          }
        }

        wall.targetOpacity = obstructed ? 0.08 : 1.0;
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

      // Discreet numeric level markers (1, 2, 3...) appear smoothly when zooming in on a unit
      const focusedSet = engine.focusedUnitIds;
      const selectedUnitId = engine.selectedKey ? engine.selectedKey.split(':')[0] : null;
      const pulsingUnitId = engine.pulsingKey ? engine.pulsingKey.split(':')[0] : null;

      for (const builtUnit of builtUnits.values()) {
        if (!builtUnit.levelBadgeGroup || builtUnit.levelBadgeMaterials.length === 0) continue;

        const isUnitFaded = focusedSet !== null && !focusedSet.has(builtUnit.unitId);
        if (isUnitFaded) {
          builtUnit.levelBadgeGroup.visible = false;
          continue;
        }

        const camDist = camera.position.distanceTo(builtUnit.worldCenter);
        const isPriority =
          builtUnit.unitId === selectedUnitId || builtUnit.unitId === pulsingUnitId;
        const fadeStart = isPriority ? 7.6 : 6.0;
        const fadeFull = 3.5;
        const rawT = THREE.MathUtils.clamp((fadeStart - camDist) / (fadeStart - fadeFull), 0, 1);
        const alpha = rawT * rawT * (3 - 2 * rawT) * 0.94;

        builtUnit.levelBadgeGroup.visible = alpha > 0.02;
        if (builtUnit.levelBadgeGroup.visible) {
          for (const badgeMat of builtUnit.levelBadgeMaterials) {
            badgeMat.opacity = alpha;
          }
        }
      }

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
              (currentDist - CAMERA_MIN_DISTANCE) / 3.2,
              0.2,
              1.0
            );
            const zoomRate = THREE.MathUtils.lerp(0.55, 1.55, proximityT);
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

        const dampingChanged = controls.update();
        clampControlsTarget(controls, camera);
        if (dampingChanged && !isSoftwareGl) {
          needsMoreFrames = true;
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
      transition: null,
      continuousZoomDir: 0,
      focusedUnitIds: null,
      fadeLeftWall: false,
      selectedKey: null,
      pulsingKey: null,
      syncVisualStates,
      pulseActive: false,
    };

    const onControlChange = () => {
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
      if (engineRef.current) {
        engineRef.current.transition = null;
        engineRef.current.continuousZoomDir = 0;
      }
    };
    controls.addEventListener('change', onControlChange);
    controls.addEventListener('start', onControlStart);
    renderer.domElement.addEventListener('wheel', onWheelCancel, { passive: true });

    // Strict mobile anti-misclick raycasting:
    // Triggers ONLY on pointerup when a SINGLE finger/pointer was placed AND moved < 6px
    const raycaster = new THREE.Raycaster();
    const activePointers = new Set<number>();
    let downPointerId: number | null = null;
    let multiTouchOccurred = false;
    let downX = 0;
    let downY = 0;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    let lastTapKey: string | null = null;

    const onPointerDown = (e: PointerEvent) => {
      // Any screen touch immediately interrupts active camera transition
      if (engineRef.current) {
        engineRef.current.transition = null;
        engineRef.current.continuousZoomDir = 0;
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
    };

    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      downPointerId = null;
      if (activePointers.size === 0) {
        multiTouchOccurred = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasTrackedSingle =
        downPointerId === e.pointerId && !multiTouchOccurred && activePointers.size === 1;
      activePointers.delete(e.pointerId);

      if (activePointers.size === 0) {
        multiTouchOccurred = false;
        downPointerId = null;
      }

      if (!wasTrackedSingle) return;

      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist >= TAP_MAX_MOVE_PX) return; // Moved >= 6px: orbit/pan gesture, never select

      const engine = engineRef.current;
      if (!engine?.built) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(engine.built.interactables, false);
      if (hits.length === 0) return;

      // Prioritize opaque focused units over 12%-opacity ghosted background units
      const focusedSet = engine.focusedUnitIds;
      const chosenHit =
        hits.find((h) => {
          const uid = h.object.userData?.unitId as string | undefined;
          return !focusedSet || (uid && focusedSet.has(uid));
        }) ?? hits[0];

      const { unitId, compartmentType, compartmentIndex } = chosenHit.object.userData as {
        unitId?: string;
        compartmentType?: CompartmentType;
        compartmentIndex?: number;
      };

      if (!unitId || !compartmentType || !compartmentIndex) return;

      const compKey = makeCompartmentKey(unitId, compartmentType, compartmentIndex);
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
      setSelectedCompartment({ unitId, compartmentType, compartmentIndex });
      setIsEditingRule(false);

      if (isDoubleTap && unit) {
        setIsolationEnabled(true);
        setIsolatedAisle(unit.aisle);
        setActivePreset(getCameraPresetForUnit(unit));

        const builtComp = engine.built.compartmentsByKey.get(compKey);
        const builtUnit = engine.built.unitsById.get(unitId);
        if (builtComp && builtUnit) {
          const closeView = computeCompartmentFocusView(unit, builtComp, builtUnit.group, 1.0);
          engine.transition = {
            startPos: camera.position.clone(),
            endPos: new THREE.Vector3(closeView.position.x, closeView.position.y, closeView.position.z),
            startTarget: controls.target.clone(),
            endTarget: new THREE.Vector3(closeView.target.x, closeView.target.y, closeView.target.z),
            startTime: null,
            durationMs: CAMERA_GLIDE_MS,
          };
          engine.requestRender();
        }
      } else if (unit && isolationEnabledRef.current) {
        setIsolatedAisle(unit.aisle);
        setActivePreset(getCameraPresetForUnit(unit));
      }
    };

    // Subtle pointer cursor on hover (desktop) + early drag check
    let lastHoverTs = 0;
    const onPointerMove = (e: PointerEvent) => {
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

      const engine = engineRef.current;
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

    // Responsive ResizeObserver (avoids redundant setSize clears and repaints immediately)
    let lastWidth = initWidth;
    let lastHeight = initHeight;
    const handleResize = () => {
      if (disposed || !mount) return;
      const w = Math.max(280, mount.clientWidth);
      const h = Math.max(260, mount.clientHeight);
      if (w === lastWidth && h === lastHeight) return;
      lastWidth = w;
      lastHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();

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

  // Rebuild architectural scene geometry whenever layout, zones, medication counts, or theme change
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
      medCountsByCompartment,
      isDark,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      enableShadows: !isSoftwareGl,
    });

    scene.add(built.root);
    engine.built = built;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    engine.syncVisualStates(performance.now() / 1000);
    engine.requestRender();
  }, [layout, zonesById, medCountsByCompartment, isDark]);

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
          selectedCompartment.compartmentIndex
        )
      : null;
    engine.pulsingKey = activeGuidance
      ? makeCompartmentKey(
          activeGuidance.unitId,
          activeGuidance.compartmentType,
          activeGuidance.compartmentIndex
        )
      : null;
    engine.pulseActive = Boolean(engine.pulsingKey || engine.guidanceVisual);

    engine.syncVisualStates(performance.now() / 1000);
    engine.requestRender();
  }, [focusedUnitIds, shouldFadeLeftWall, selectedCompartment, activeGuidance]);

  // Build / dispose animated glowing floor guidance path & floating 3D compartment label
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
      activeGuidance.compartmentIndex
    );
    const builtComp = engine.built.compartmentsByKey.get(compKey);
    const builtUnit = engine.built.unitsById.get(activeGuidance.unitId);

    const targetWorldPos: Vector3Tuple = {
      x: activeGuidance.unit.position.x,
      y: activeGuidance.unit.dimensions.height * 0.55,
      z: activeGuidance.unit.position.z,
    };

    if (builtComp && builtUnit) {
      builtUnit.group.updateMatrixWorld(true);
      _scratchWorldCenter.copy(builtComp.localCenter).applyMatrix4(builtUnit.group.matrixWorld);
      targetWorldPos.x = _scratchWorldCenter.x;
      targetWorldPos.y = _scratchWorldCenter.y;
      targetWorldPos.z = _scratchWorldCenter.z;
    }

    const fx = Math.sin(activeGuidance.unit.rotationY);
    const fz = Math.cos(activeGuidance.unit.rotationY);
    const routeWithTarget = buildGuidanceRouteInfo(
      activeGuidance.unit,
      activeGuidance.compartmentType,
      activeGuidance.compartmentIndex,
      targetWorldPos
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
        selectedCompartment.compartmentIndex
      )
    : null;

  const compartmentMeds = selectedCompKey ? medsByCompartment[selectedCompKey] ?? [] : [];
  const otherUnitMeds = useMemo(() => {
    if (!selectedUnit) return [];
    const allInUnit = medsByUnit[selectedUnit.id] ?? [];
    const inCompIds = new Set(compartmentMeds.map((m) => m.id));
    return allInUnit.filter((m) => !inCompIds.has(m.id));
  }, [selectedUnit, medsByUnit, compartmentMeds]);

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
    if (activeHighlightedMedication || fallbackTarget) {
      handleClearAllGuidance();
    }
  };

  const handleSelectCompartmentInUnit = (
    type: CompartmentType,
    index: number
  ) => {
    if (!selectedUnit) return;
    setSelectedCompartment({
      unitId: selectedUnit.id,
      compartmentType: type,
      compartmentIndex: index,
    });
    setIsEditingRule(false);
  };

  const showQuickDropdown =
    isSearchDropdownOpen && search3dQuery.trim().length >= 2;

  return (
    <div className="space-y-2.5" data-testid="pharmacy-3d-container">
      {/* Compact Floating 3D Quick Search Bar */}
      <div ref={search3dContainerRef} className="relative z-30">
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
                  const zone = zonesById[medication.zoneId] ?? (unit ? zonesById[unit.zoneId] : undefined);
                  const badgeText =
                    loc && unit
                      ? formatCompact3DLocationBadge(unit, loc.compartmentType, loc.compartmentIndex)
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

      {/* Compact Guidance Banner ("Depuis le comptoir") */}
      {activeGuidance && (
        <div
          role="status"
          data-testid="map3d-highlight-banner"
          className="flex flex-col gap-2 rounded-2xl border border-[#047857]/35 bg-white px-3.5 py-2.5 text-slate-900 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-emerald-500/40 dark:bg-[#131C2B] dark:text-slate-50"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#047857] dark:bg-emerald-950/70 dark:text-emerald-300">
              <Navigation className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="min-w-0 flex-1 truncate text-xs font-extrabold sm:text-sm">
              <span>{activeGuidance.displayName}</span>
              <span className="mx-1.5 text-[#047857] dark:text-emerald-400" aria-hidden="true">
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

      {/* Horizontal Camera Presets Bar */}
      <div
        role="toolbar"
        aria-label="Caméras préréglées de la maquette 3D"
        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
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

      {/* Main 3D Viewport Card */}
      <div
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#F6F7F9] shadow-xs dark:border-slate-800 dark:bg-[#0B111A]"
        data-active-preset={activePreset}
        data-isolated-aisle={isolatedAisle ?? 'none'}
        data-selected-compartment={selectedCompKey ?? 'none'}
      >
        {/* Top-Left & Top-Right Compact Static Controls (solid surfaces, zero backdrop-blur over WebGL, 375px safe) */}
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setIsolationEnabled((prev) => !prev);
            }}
            aria-pressed={isolationEnabled && focusedUnitIds !== null}
            className={`pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-xs transition-colors active:scale-[0.98] ${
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

          <button
            type="button"
            onClick={onOpenStructureModal}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 text-xs font-bold text-slate-900 shadow-xs transition-colors hover:bg-white active:scale-[0.98] dark:border-slate-700 dark:bg-[#131C2B]/95 dark:text-slate-100"
          >
            <SlidersHorizontal
              className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap sm:hidden">Structure</span>
            <span className="hidden whitespace-nowrap sm:inline">Ajuster structure</span>
          </button>
        </div>

        {/* Dedicated Empty WebGL Canvas Mount Container + Floating Controls */}
        <div className="relative">
          <div
            ref={canvasMountRef}
            data-testid="pharmacy-3d-canvas-host"
            className={`w-full touch-none overscroll-contain ${
              selectedUnit
                ? 'h-[40dvh] min-h-[300px] sm:h-[46dvh] sm:min-h-[340px] sm:max-h-[440px]'
                : 'h-[56dvh] min-h-[390px] sm:h-[62dvh] sm:max-h-[600px]'
            }`}
          />

          {/* Discreet Right-Side Vertical Floating 4-Button One-Hand Touch Toolbar (>= 44px targets) */}
          {!webglError && (
            <div
              role="toolbar"
              aria-label="Contrôles de zoom et caméra 3D"
              data-testid="map3d-zoom-controls"
              className={`absolute right-2.5 z-10 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-sm dark:border-slate-700 dark:bg-[#131C2B]/95 ${
                selectedUnit ? 'bottom-2.5' : 'top-1/2 -translate-y-1/2'
              }`}
            >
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
              <button
                type="button"
                onClick={handleFocusSelected}
                aria-label="Recentrer face à l'élément sélectionné"
                title="Focus face-à-face"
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
                onClick={() => handleSelectCameraPreset('global')}
                aria-label="Réinitialiser la vue globale"
                title="Reset — Vue globale"
                className="flex h-11 w-11 items-center justify-center text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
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

          {/* Subtle Bottom Orientation Hint (hidden when bottom sheet is open) */}
          {!selectedUnit && !webglError && (
            <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex justify-center pr-14 sm:pr-0">
              <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-center text-[11px] font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-[#131C2B]/95 dark:text-slate-300">
                <span className="sm:hidden">Pivoter · Maintenir +/− · Double-tap : focus</span>
                <span className="hidden sm:inline">
                  1 doigt : pivoter · 2 doigts ou +/− maintenu : zoom · Double-tap : focus face-à-face
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Compact Docked Bottom Sheet for Selected Shelf / Drawer / Unit (never hides the 3D shelf) */}
        {selectedUnit && selectedCompartment && (
          <section
            aria-label={`Détails ${selectedUnit.name}`}
            data-testid="map3d-bottom-sheet"
            className="border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-[#131C2B]"
          >
            {/* Colored Top Strip Header */}
            <div
              className="flex items-start justify-between gap-3 px-4 py-3 text-white"
              style={{
                backgroundColor: getUnitZoneColor(selectedUnit, zonesById),
                color: selectedZone?.couleurTexte ?? '#FFFFFF',
              }}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-white/90">
                  {selectedZone ? selectedZone.nom : selectedUnit.shortLabel}
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {formatCompartmentName(
                      selectedUnit,
                      selectedCompartment.compartmentType,
                      selectedCompartment.compartmentIndex
                    )}
                  </span>
                </p>
                <h2 className="truncate text-base font-extrabold tracking-tight">
                  {selectedUnit.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCloseSheet}
                aria-label="Fermer le panneau du meuble"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/20 text-white hover:bg-black/30"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              {/* Quick Compartment Switcher inside the selected furniture (great for mobile thumbs) */}
              <div className="flex flex-wrap items-center gap-1.5">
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
                          className={`min-h-[34px] rounded-lg border px-2.5 font-mono text-xs font-bold tabular-nums transition-colors ${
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
                          className={`min-h-[34px] rounded-lg border px-2.5 font-mono text-xs font-bold tabular-nums transition-colors ${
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
                          className={`min-h-[34px] rounded-lg border px-2.5 font-mono text-xs font-bold tabular-nums transition-colors ${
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

              {/* Editable Sorting Rule of this Furniture Unit */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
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

              {/* Medications in this exact compartment + Quick Add Button */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-slate-950 dark:text-white">
                    Médicaments dans{' '}
                    {formatCompartmentName(
                      selectedUnit,
                      selectedCompartment.compartmentType,
                      selectedCompartment.compartmentIndex
                    )}{' '}
                    ({compartmentMeds.length})
                  </h3>

                  <button
                    type="button"
                    onClick={() => {
                      const loc = formatFull3DLocation(
                        selectedUnit,
                        selectedCompartment.compartmentType,
                        selectedCompartment.compartmentIndex
                      );
                      onPlaceMedicationHere({
                        zoneId: selectedUnit.zoneId,
                        emplacementExact: loc,
                        furniture3dId: selectedUnit.id,
                        compartmentType: selectedCompartment.compartmentType,
                        compartmentIndex: selectedCompartment.compartmentIndex,
                      });
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#047857] px-3 text-xs font-bold text-white transition-transform hover:bg-[#065F46] active:scale-[0.98]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Placer un médicament ici</span>
                  </button>
                </div>

                {compartmentMeds.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Aucun médicament enregistré sur cet emplacement précis.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {compartmentMeds.map((med) => {
                      const isTarget = activeHighlightedMedication?.id === med.id;
                      return (
                        <button
                          key={med.id}
                          type="button"
                          onClick={() => onSelectMedication(med)}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                            isTarget
                              ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/50'
                              : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="truncate text-sm font-extrabold text-slate-950 dark:text-white">
                                {med.nomCommercial}
                              </span>
                              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                                {med.dosage}
                              </span>
                            </div>
                            <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-400">
                              {med.dci}
                            </p>
                          </div>
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Other medications in the same cabinet for quick awareness */}
                {otherUnitMeds.length > 0 && (
                  <div className="mt-3 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <p className="mb-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      Autres médicaments dans {selectedUnit.name} ({otherUnitMeds.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {otherUnitMeds.map((med) => (
                        <button
                          key={med.id}
                          type="button"
                          onClick={() => onSelectMedication(med)}
                          className="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {med.nomCommercial}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Compact Zone Legend Strip below the 3D scene */}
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
    </div>
  );
}
