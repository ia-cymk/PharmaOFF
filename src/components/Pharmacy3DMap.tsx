import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowRight,
  Camera,
  Check,
  Crosshair,
  Edit3,
  Eye,
  EyeOff,
  Layers,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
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
  type Furniture3DUnit,
  type Pharmacy3DLayoutConfig,
  type Vector3Tuple,
} from '../data/pharmacy3dLayout';
import type { Medication, Zone } from '../data/pharmacyData';
import {
  buildPharmacy3DScene,
  makeCompartmentKey,
  type BuiltPharmacyScene,
} from '../utils/pharmacy3dSceneBuilder';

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
  onClearHighlight,
  onSelectMedication,
  onPlaceMedicationHere,
  onUpdateUnitSortingRule,
  onOpenStructureModal,
  isDark,
}: Pharmacy3DMapProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const [activePreset, setActivePreset] = useState<CameraPresetId>('global');
  const [isolatedAisle, setIsolatedAisle] = useState<AisleId | null>(null);
  const [isolationEnabled, setIsolationEnabled] = useState<boolean>(true);
  const [selectedCompartment, setSelectedCompartment] =
    useState<SelectedCompartmentState | null>(null);

  // Inline sorting rule editor inside Bottom Sheet
  const [isEditingRule, setIsEditingRule] = useState(false);
  const [ruleDraft, setRuleDraft] = useState('');

  const zonesById = useMemo(
    () => Object.fromEntries(zones.map((z) => [z.id, z])),
    [zones]
  );

  const unitsById = useMemo(
    () => Object.fromEntries(layout.units.map((u) => [u.id, u])),
    [layout.units]
  );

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

  // Resolved pulsing target when arriving via "Voir en 3D"
  const resolvedHighlight = useMemo(() => {
    if (!highlightedMedication) return null;
    return resolveMedication3DLocation(highlightedMedication, layout);
  }, [highlightedMedication, layout]);

  // Mutable refs for Three.js engine (prevents canvas teardown on React state updates)
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    built: BuiltPharmacyScene | null;
    isSoftwareGl: boolean;
    requestRender: () => void;
    transitionTargetPos: THREE.Vector3 | null;
    transitionLookAt: THREE.Vector3 | null;
    focusedUnitIds: Set<string> | null;
    selectedKey: string | null;
    pulsingKey: string | null;
    syncVisualStates: (elapsedSec?: number) => void;
    pulseActive: boolean;
  } | null>(null);

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const isolationEnabledRef = useRef(isolationEnabled);
  isolationEnabledRef.current = isolationEnabled;

  // Compute which units are currently opaque (null = all opaque)
  const focusedUnitIds = useMemo(() => {
    if (!isolationEnabled) return null;
    if ((activePreset === 'global' || activePreset === 'top') && !isolatedAisle && !selectedCompartment) {
      return null;
    }
    const focusedUnit =
      selectedCompartment?.unitId ?? (isolatedAisle ? null : resolvedHighlight?.unitId ?? null);
    return getFocusedUnitIds(layout, isolatedAisle, focusedUnit);
  }, [isolationEnabled, activePreset, layout, isolatedAisle, selectedCompartment, resolvedHighlight]);

  const pendingCameraViewRef = useRef<{
    position: Vector3Tuple;
    target: Vector3Tuple;
  } | null>(null);

  const animateCameraTo = useCallback(
    (position: Vector3Tuple, target: Vector3Tuple) => {
      const engine = engineRef.current;
      if (!engine) {
        pendingCameraViewRef.current = { position, target };
        return;
      }
      pendingCameraViewRef.current = null;
      engine.transitionTargetPos = new THREE.Vector3(position.x, position.y, position.z);
      engine.transitionLookAt = new THREE.Vector3(target.x, target.y, target.z);
      engine.requestRender();
    },
    []
  );

  // Trigger camera glide, isolation, and selection when highlightedMedication changes ("Voir en 3D")
  useEffect(() => {
    if (!resolvedHighlight) return;
    const unit = unitsById[resolvedHighlight.unitId];
    if (!unit) return;

    setSelectedCompartment({
      unitId: resolvedHighlight.unitId,
      compartmentType: resolvedHighlight.compartmentType,
      compartmentIndex: resolvedHighlight.compartmentIndex,
    });
    setActivePreset(getCameraPresetForUnit(unit));
    setIsolatedAisle(unit.aisle);
    setIsolationEnabled(true);
    setIsEditingRule(false);

    const camView = getCameraViewForUnit(unit);
    animateCameraTo(camView.position, camView.target);
  }, [resolvedHighlight, unitsById, animateCameraTo]);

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
      animateCameraTo(preset.position, preset.target);
    },
    [animateCameraTo]
  );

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
    renderer.toneMappingExposure = 1.08;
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
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = isDark ? 0x0f172a : 0xeef2f7;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 19, 36);

    // Mandatory studio environment reflection map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Camera positioned at Vue globale initially
    const globalPreset = CAMERA_PRESETS[0];
    const camera = new THREE.PerspectiveCamera(42, initWidth / initHeight, 0.1, 80);
    camera.position.set(
      globalPreset.position.x,
      globalPreset.position.y,
      globalPreset.position.z
    );

    // 3-Point Architectural Lighting Rig (warm key + cool hemisphere fill + rim)
    const hemiLight = new THREE.HemisphereLight(
      isDark ? 0x93c5fd : 0xf0f7ff,
      isDark ? 0x1e293b : 0xcbd5e1,
      isDark ? 0.8 : 0.98
    );
    hemiLight.position.set(0, 14, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8ed, isDark ? 1.15 : 1.32);
    keyLight.position.set(7.5, 13.5, 9.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    const shadowBound = 9.5;
    keyLight.shadow.camera.left = -shadowBound;
    keyLight.shadow.camera.right = shadowBound;
    keyLight.shadow.camera.top = shadowBound;
    keyLight.shadow.camera.bottom = -shadowBound;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.42);
    rimLight.position.set(-8, 7, -9);
    scene.add(rimLight);

    // OrbitControls tuned for mobile touch + desktop mouse
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(
      globalPreset.target.x,
      globalPreset.target.y,
      globalPreset.target.z
    );
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.9;
    controls.panSpeed = 0.75;
    controls.minPolarAngle = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04; // Never clip below floor
    controls.minDistance = 2.4;
    controls.maxDistance = 20.0;
    controls.screenSpacePanning = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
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
      const pulseWave = 0.5 + 0.5 * Math.sin(elapsedSec * 5.2);

      for (const builtUnit of builtUnits.values()) {
        const isFaded = focusedSet !== null && !focusedSet.has(builtUnit.unitId);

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
          m.opacity = isFaded ? Math.min(0.15, origOpacity * 0.4) : origOpacity;
          m.depthWrite = isFaded ? false : Boolean(m.userData.origDepthWrite);
          if (changed) {
            m.needsUpdate = true;
          }
        }

        for (const edgeMat of builtUnit.edgeMaterials) {
          edgeMat.opacity = isFaded ? 0.12 : 0.48;
        }

        for (const comp of builtUnit.compartments) {
          const isPulsing = comp.key === pulsingKey;
          const isSelected = comp.key === selectedKey;
          const mat = comp.visualMaterial;
          const prevTransparent = mat.transparent;
          const isAiryGlassBay = comp.baseTransparent && comp.baseOpacity < 0.25;

          if (isFaded && !isSelected && !isPulsing) {
            mat.transparent = true;
            mat.opacity = Math.min(0.14, comp.baseOpacity);
            mat.depthWrite = false;
            mat.color.copy(comp.baseColor);
            mat.emissive.copy(_zeroEmissive);
            mat.emissiveIntensity = 0;
            comp.highlightFrame.visible = false;
          } else if (isPulsing) {
            mat.transparent = isAiryGlassBay;
            mat.opacity = isAiryGlassBay ? 0.46 + pulseWave * 0.24 : 1.0;
            mat.depthWrite = !isAiryGlassBay;
            mat.color.copy(_highlightColor).lerp(_pulseColor, pulseWave * 0.65);
            mat.emissive.copy(_selectedEmissive).lerp(_pulseEmissive, pulseWave * 0.65);
            mat.emissiveIntensity = 0.45 + pulseWave * 0.45;
            comp.highlightFrame.visible = true;
            comp.highlightFrameMat.color.copy(_highlightColor).lerp(_pulseColor, pulseWave);
            comp.highlightFrameMat.opacity = 0.85 + pulseWave * 0.15;
          } else if (isSelected) {
            mat.transparent = isAiryGlassBay;
            mat.opacity = isAiryGlassBay ? 0.48 : 1.0;
            mat.depthWrite = !isAiryGlassBay;
            mat.color.copy(_highlightColor);
            mat.emissive.copy(_selectedEmissive);
            mat.emissiveIntensity = 0.35;
            comp.highlightFrame.visible = true;
            comp.highlightFrameMat.color.copy(_highlightColor);
            comp.highlightFrameMat.opacity = 1.0;
          } else {
            mat.color.copy(comp.baseColor);
            mat.emissive.copy(_zeroEmissive);
            mat.emissiveIntensity = 0;
            mat.opacity = comp.baseOpacity;
            mat.transparent = comp.baseTransparent;
            mat.depthWrite = comp.baseDepthWrite;
            comp.highlightFrame.visible = false;
          }

          if (mat.transparent !== prevTransparent) {
            mat.needsUpdate = true;
          }
        }
      }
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

        const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTime) / 1000));
        lastFrameTime = now;
        const engine = engineRef.current;

        let needsMoreFrames = false;

        // Smooth camera damping toward preset or medication target
        if (engine?.transitionTargetPos && engine.transitionLookAt) {
          if (isSoftwareGl) {
            // Instant smooth arrival on software WebGL for responsive captures
            camera.position.copy(engine.transitionTargetPos);
            controls.target.copy(engine.transitionLookAt);
            engine.transitionTargetPos = null;
            engine.transitionLookAt = null;
          } else {
            const lambda = 7.5;
            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              engine.transitionTargetPos.x,
              lambda,
              dt
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              engine.transitionTargetPos.y,
              lambda,
              dt
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              engine.transitionTargetPos.z,
              lambda,
              dt
            );
            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              engine.transitionLookAt.x,
              lambda,
              dt
            );
            controls.target.y = THREE.MathUtils.damp(
              controls.target.y,
              engine.transitionLookAt.y,
              lambda,
              dt
            );
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              engine.transitionLookAt.z,
              lambda,
              dt
            );

            const posDist = camera.position.distanceTo(engine.transitionTargetPos);
            const tgtDist = controls.target.distanceTo(engine.transitionLookAt);
            if (posDist < 0.03 && tgtDist < 0.03) {
              camera.position.copy(engine.transitionTargetPos);
              controls.target.copy(engine.transitionLookAt);
              engine.transitionTargetPos = null;
              engine.transitionLookAt = null;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        const dampingChanged = controls.update();
        if (dampingChanged && !isSoftwareGl) {
          needsMoreFrames = true;
        }

        // Update pulse glow if a medication compartment is pulsing
        if (engine?.pulseActive && engine.pulsingKey) {
          syncVisualStates(now / 1000);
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
        pendingCam.position.y,
        pendingCam.position.z
      );
      controls.target.set(
        pendingCam.target.x,
        pendingCam.target.y,
        pendingCam.target.z
      );
      controls.update();
    }

    engineRef.current = {
      scene,
      camera,
      renderer,
      controls,
      built: null,
      isSoftwareGl,
      requestRender,
      transitionTargetPos: null,
      transitionLookAt: null,
      focusedUnitIds: null,
      selectedKey: null,
      pulsingKey: null,
      syncVisualStates,
      pulseActive: false,
    };

    // Cancel scripted camera glide immediately when user interacts
    const onControlStart = () => {
      if (engineRef.current) {
        engineRef.current.transitionTargetPos = null;
        engineRef.current.transitionLookAt = null;
      }
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Raycasting: tap/click detection (ignores orbit drags >= 8px)
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;
    let pointerActive = false;

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) {
        pointerActive = false;
        return;
      }
      pointerActive = true;
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerActive || !e.isPrimary) return;
      pointerActive = false;

      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 8) return; // Was an orbit drag, not a click/tap

      const engine = engineRef.current;
      if (!engine?.built) return;

      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(engine.built.interactables, false);
      if (hits.length === 0) return;

      // Prioritize opaque focused units over 15%-opacity background units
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

      const unit = layoutRef.current.units.find((u) => u.id === unitId);
      setSelectedCompartment({ unitId, compartmentType, compartmentIndex });
      setIsEditingRule(false);
      if (unit && isolationEnabledRef.current) {
        setIsolatedAisle(unit.aisle);
        setActivePreset(getCameraPresetForUnit(unit));
      }
    };

    // Subtle pointer cursor on hover (desktop)
    let lastHoverTs = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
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

      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (engineRef.current?.built) {
        scene.remove(engineRef.current.built.root);
        engineRef.current.built.dispose();
        engineRef.current.built = null;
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

    const { scene, renderer, camera, isSoftwareGl } = engine;
    const bgHex = isDark ? 0x0f172a : 0xeef2f7;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 19, 36);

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
    engine.selectedKey = selectedCompartment
      ? makeCompartmentKey(
          selectedCompartment.unitId,
          selectedCompartment.compartmentType,
          selectedCompartment.compartmentIndex
        )
      : null;
    engine.pulsingKey = resolvedHighlight
      ? makeCompartmentKey(
          resolvedHighlight.unitId,
          resolvedHighlight.compartmentType,
          resolvedHighlight.compartmentIndex
        )
      : null;
    engine.pulseActive = Boolean(engine.pulsingKey);

    engine.syncVisualStates(performance.now() / 1000);
    engine.requestRender();
  }, [focusedUnitIds, selectedCompartment, resolvedHighlight]);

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
    if (highlightedMedication) {
      onClearHighlight();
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

  return (
    <div className="space-y-3" data-testid="pharmacy-3d-container">
      {/* Active Medication 3D Guidance Banner */}
      {highlightedMedication && resolvedHighlight && (
        <div
          role="status"
          data-testid="map3d-highlight-banner"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#047857] bg-emerald-50 px-4 py-2.5 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-50"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <Crosshair
              className="mt-0.5 h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-300"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                Guidage 3D actif
              </p>
              <p className="break-words text-sm font-extrabold leading-snug">
                {highlightedMedication.nomCommercial}{' '}
                <span className="font-mono font-semibold">
                  → {resolvedHighlight.label}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClearHighlight();
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 text-xs font-bold text-emerald-950 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Arrêter le guidage</span>
          </button>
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
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition-colors active:scale-[0.98] ${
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
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#EEF2F7] shadow-xs dark:border-slate-800 dark:bg-[#0F172A]"
        data-active-preset={activePreset}
        data-isolated-aisle={isolatedAisle ?? 'none'}
        data-selected-compartment={selectedCompKey ?? 'none'}
      >
        {/* Top-Left & Top-Right Compact Static Controls (solid surfaces, zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (isolatedAisle || selectedCompartment) {
                  setIsolationEnabled((prev) => !prev);
                } else {
                  // If in global view, toggle isolation on Allée 1 as quick demo or stay global
                  setIsolationEnabled((prev) => !prev);
                }
              }}
              aria-pressed={isolationEnabled && focusedUnitIds !== null}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold shadow-xs transition-colors ${
                isolationEnabled && focusedUnitIds !== null
                  ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                  : 'border-slate-200 bg-white/95 text-slate-800 hover:bg-white dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100'
              }`}
            >
              {isolationEnabled && focusedUnitIds !== null ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">
                {isolationEnabled && focusedUnitIds !== null
                  ? 'Allée isolée (15%)'
                  : 'Isolation allée'}
              </span>
            </button>

            {(isolatedAisle !== null || selectedCompartment !== null) && (
              <button
                type="button"
                onClick={() => handleSelectCameraPreset('global')}
                aria-label="Réinitialiser la vue globale"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white/95 px-2.5 text-xs font-bold text-slate-800 shadow-xs hover:bg-white dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Vue globale</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenStructureModal}
            className="pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 text-xs font-bold text-slate-900 shadow-xs transition-colors hover:bg-white dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
          >
            <SlidersHorizontal
              className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">Ajuster structure</span>
          </button>
        </div>

        {/* Dedicated Empty WebGL Canvas Mount Container + Floating Controls */}
        <div className="relative">
          <div
            ref={canvasMountRef}
            data-testid="pharmacy-3d-canvas-host"
            className={`w-full ${
              selectedUnit
                ? 'h-[40dvh] min-h-[290px] sm:h-[46dvh] sm:min-h-[340px] sm:max-h-[440px]'
                : 'h-[56dvh] min-h-[370px] sm:h-[62dvh] sm:max-h-[600px]'
            }`}
          />

          {/* Graceful WebGL Fallback */}
          {webglError && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-100 p-6 text-center dark:bg-slate-900">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{webglError}</p>
              <p className="max-w-sm text-xs text-slate-600 dark:text-slate-400">
                Utilisez le bouton « Plan 2D » en haut pour continuer à consulter les meubles et
                étagères sans WebGL.
              </p>
            </div>
          )}

          {/* Subtle Bottom Orientation Hint (hidden when bottom sheet is open) */}
          {!selectedUnit && !webglError && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center">
              <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-center text-[11px] font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300">
                1 doigt : pivoter · 2 doigts : zoomer/déplacer · Touchez une étagère ou un tiroir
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
                        isGlassDisplayUnit(selectedUnit.type) && idx === 1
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
                      const isTarget = highlightedMedication?.id === med.id;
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
