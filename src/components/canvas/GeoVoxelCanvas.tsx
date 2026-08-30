import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { VoxelUnit, LayerState, RoleType } from '../../types/gis';
import { MOCK_VOXEL_UNITS, MOCK_SUBSURFACE_UTILITIES } from '../../data/mockGisData';
import { 
  Maximize2, 
  Layers, 
  Eye, 
  RotateCcw, 
  Compass, 
  Box, 
  Sparkles,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  Crosshair,
  ShieldCheck,
  Globe,
  Map as MapIcon,
  Building2,
  Mountain,
  CheckCircle2,
  X
} from 'lucide-react';
import { createCesiumBasemapTexture, createSurroundingBuildingsGroup } from '../../utils/cesiumTextureHelper';
import { getCesiumTokenInfo, CURRENT_SURVEY_LOCATION } from '../../config/cesium';

interface GeoVoxelCanvasProps {
  units?: VoxelUnit[];
  selectedUnit: VoxelUnit | null;
  onSelectUnit: (unit: VoxelUnit | null) => void;
  hoveredUnit: VoxelUnit | null;
  setHoveredUnit: (unit: VoxelUnit | null) => void;
  layers: LayerState;
  activeFloorSlice: number | null; // null = all floors, or floor number
  isExploded: boolean;
  explodedOffset: number;
  currentRole: RoleType;
  onTriggerEncroachmentModal: () => void;
}

export const GeoVoxelCanvas: React.FC<GeoVoxelCanvasProps> = ({
  units,
  selectedUnit,
  onSelectUnit,
  hoveredUnit,
  setHoveredUnit,
  layers,
  activeFloorSlice,
  isExploded,
  explodedOffset,
  currentRole,
  onTriggerEncroachmentModal,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false });
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'top' | 'front' | 'sub'>('iso');
  const [fps, setFps] = useState<number>(60);
  const [isCesiumInfoOpen, setIsCesiumInfoOpen] = useState<boolean>(false);

  // References to three objects for interaction
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const groundMeshRef = useRef<THREE.Mesh | null>(null);
  const surroundingBuildingsRef = useRef<THREE.Group | null>(null);
  const voxelMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const layersGroupRef = useRef<{
    cadastralGroup: THREE.Group;
    lidarGroup: THREE.Points;
    utilityGroup: THREE.Group;
    cpuGroup: THREE.Group;
    encroachmentGroup: THREE.Group;
  } | null>(null);

  // Orbit controls state
  const orbitRef = useRef({
    isDragging: false,
    isPanning: false,
    prevMouseX: 0,
    prevMouseY: 0,
    theta: Math.PI / 4,
    phi: Math.PI / 3,
    radius: 48,
    target: new THREE.Vector3(0, 16, 0),
  });

  // Animated values
  const animValuesRef = useRef({
    currentExplosion: 0,
    targetExplosion: 0,
  });

  // Keep targetExplosion updated
  useEffect(() => {
    animValuesRef.current.targetExplosion = isExploded ? explodedOffset : 0;
  }, [isExploded, explodedOffset]);

  // Initialize Three.js scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f19);
    scene.fog = new THREE.FogExp2(0x0b0f19, 0.008);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xdcf0ff, 0.9);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x00f0ff, 1.4);
    dirLight.position.set(30, 60, 40);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 10;
    dirLight.shadow.camera.far = 150;
    const d = 35;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const amberLight = new THREE.DirectionalLight(0xf59e0b, 0.6);
    amberLight.position.set(-30, -10, -30);
    scene.add(amberLight);

    // Ground Grid & Coordinate Markers (Palantir Cyber Geospatial Base)
    const gridHelper = new THREE.GridHelper(90, 45, 0x00f0ff, 0x1e293b);
    gridHelper.position.y = -0.05;
    scene.add(gridHelper);

    // Cesium Ion Dynamic Geospatial Ground Mesh (Draped with High-Res Satellite / Cadastral Texture)
    const groundGeo = new THREE.PlaneGeometry(120, 120, 32, 32);
    const initialTexture = createCesiumBasemapTexture(layers.basemapMode || 'cesium-satellite', layers.cesiumSatelliteOpacity || 0.92);
    const groundMat = new THREE.MeshStandardMaterial({
      map: initialTexture,
      roughness: 0.7,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    scene.add(ground);
    groundMeshRef.current = ground;

    // Cesium OSM Surrounding 3D Buildings (Asset 96188)
    const surroundingGroup = createSurroundingBuildingsGroup();
    surroundingGroup.visible = layers.cesiumSurroundingBuildings;
    scene.add(surroundingGroup);
    surroundingBuildingsRef.current = surroundingGroup;

    // Cadastral Plot Boundary (Bhu-Naksha Green Vector Outline)
    const cadastralGroup = new THREE.Group();
    const plotBoundaryPoints = [
      new THREE.Vector3(-14, 0.05, -12),
      new THREE.Vector3(14, 0.05, -12),
      new THREE.Vector3(14, 0.05, 12),
      new THREE.Vector3(-14, 0.05, 12),
      new THREE.Vector3(-14, 0.05, -12),
    ];
    const plotLineGeo = new THREE.BufferGeometry().setFromPoints(plotBoundaryPoints);
    const plotLineMat = new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 2 });
    const plotLine = new THREE.Line(plotLineGeo, plotLineMat);
    cadastralGroup.add(plotLine);

    // Corner survey boundary beacons (Pillars with glowing halos)
    const cornerOffsets = [
      [-14, -12],
      [14, -12],
      [14, 12],
      [-14, 12],
    ];
    cornerOffsets.forEach(([px, pz], idx) => {
      const beaconGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.2, 8);
      const beaconMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x064e3b });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.set(px, 0.6, pz);
      cadastralGroup.add(beacon);

      // Pulse ring
      const ringGeo = new THREE.RingGeometry(0.4, 0.8, 16);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(px, 0.05, pz);
      cadastralGroup.add(ring);
    });
    scene.add(cadastralGroup);

    // 3D Building Floor Plates & Individual Apartment Voxels
    const voxelMap = new Map<string, THREE.Group>();
    const activeUnitsList = units && units.length > 0 ? units : MOCK_VOXEL_UNITS;

    activeUnitsList.forEach((unit) => {
      const unitGroup = new THREE.Group();
      unitGroup.userData = { unitId: unit.id, unitData: unit };

      const { width, depth, height } = unit.dimensions;
      const { x, y, z } = unit.relativePosition;

      // Base Voxel Box Geometry
      const boxGeo = new THREE.BoxGeometry(width, height, depth);
      
      // Determine initial material color
      let boxColor = 0x0284c7; // Default cyan/blue
      let emissiveColor = 0x082f49;
      let opacity = 0.65;

      if (unit.unitType === 'Common Property (CPU)') {
        boxColor = 0xf59e0b; // Amber for core
        emissiveColor = 0x78350f;
        opacity = 0.55;
      } else if (unit.unitType === 'Substation') {
        boxColor = 0x6366f1;
        emissiveColor = 0x312e81;
        opacity = 0.55;
      } else if (unit.hasEncroachment) {
        boxColor = 0xef4444; // Crimson warning
        emissiveColor = 0x7f1d1d;
        opacity = 0.8;
      }

      const boxMat = new THREE.MeshPhysicalMaterial({
        color: boxColor,
        emissive: emissiveColor,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: opacity,
        roughness: 0.2,
        metalness: 0.1,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
        transmission: 0.2, // Translucent glass effect
      });

      const mesh = new THREE.Mesh(boxGeo, boxMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      unitGroup.add(mesh);

      // Electric Cyan Wireframe Edge Outline
      const edges = new THREE.EdgesGeometry(boxGeo);
      const edgeMat = new THREE.LineBasicMaterial({
        color: unit.hasEncroachment ? 0xff4444 : 0x00f0ff,
        transparent: true,
        opacity: 0.75,
      });
      const wireframe = new THREE.LineSegments(edges, edgeMat);
      unitGroup.add(wireframe);

      // Window mullions / balcony aesthetic lines
      const mullionGeo = new THREE.BoxGeometry(width * 0.96, height * 0.9, 0.05);
      const mullionMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.25 });
      const mullionFront = new THREE.Mesh(mullionGeo, mullionMat);
      mullionFront.position.z = depth / 2 + 0.02;
      unitGroup.add(mullionFront);

      // Floor slab beneath unit
      const slabGeo = new THREE.BoxGeometry(width + 0.3, 0.2, depth + 0.3);
      const slabMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.y = -height / 2 - 0.1;
      unitGroup.add(slab);

      // Set world position
      unitGroup.position.set(x, y + height / 2, z);
      scene.add(unitGroup);
      voxelMap.set(unit.id, unitGroup);
    });

    voxelMeshesRef.current = voxelMap;

    // Central Structural Core / Common Elevator Shaft (CPU-CORE-02)
    const cpuGroup = new THREE.Group();
    const coreHeight = 44;
    const coreGeo = new THREE.BoxGeometry(4.4, coreHeight, 4.4);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 0.7,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.set(0, coreHeight / 2 - 6, 0);
    cpuGroup.add(coreMesh);

    // Glowing elevator shaft guide rails
    const railGeo = new THREE.BoxGeometry(0.15, coreHeight, 0.15);
    const railMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    [-1.8, 1.8].forEach((rx) => {
      [-1.8, 1.8].forEach((rz) => {
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(rx, coreHeight / 2 - 6, rz);
        cpuGroup.add(rail);
      });
    });
    scene.add(cpuGroup);

    // Sub-surface Utilities 3D Conduits
    const utilityGroup = new THREE.Group();
    MOCK_SUBSURFACE_UTILITIES.forEach((util) => {
      const curvePoints = util.pathCoordinates.map(
        (c) => new THREE.Vector3(c[0], c[1], c[2])
      );
      const curve = new THREE.CatmullRomCurve3(curvePoints);
      const tubeGeo = new THREE.TubeGeometry(curve, 32, util.diameterMm / 1000, 12, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(util.color),
        emissive: new THREE.Color(util.color),
        emissiveIntensity: 0.6,
        roughness: 0.3,
        metalness: 0.8,
        transparent: true,
        opacity: 0.85,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      utilityGroup.add(tubeMesh);

      // Pipe joint rings
      util.pathCoordinates.forEach((coord) => {
        const jointGeo = new THREE.SphereGeometry(util.diameterMm / 800, 16, 16);
        const jointMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const joint = new THREE.Mesh(jointGeo, jointMat);
        joint.position.set(coord[0], coord[1], coord[2]);
        utilityGroup.add(joint);
      });
    });
    scene.add(utilityGroup);

    // 3D LiDAR Point Cloud Particle System (Simulating Aerial Drone Survey)
    const lidarCount = 4500;
    const lidarPositions = new Float32Array(lidarCount * 3);
    const lidarColors = new Float32Array(lidarCount * 3);
    const cyanCol = new THREE.Color(0x00f0ff);
    const emeraldCol = new THREE.Color(0x10b981);
    const violetCol = new THREE.Color(0x818cf8);

    for (let i = 0; i < lidarCount; i++) {
      // Scatter points around the building envelope and surrounding terrain
      const u = Math.random();
      let px = 0, py = 0, pz = 0;
      let col = cyanCol;

      if (u < 0.6) {
        // Building facade envelope
        px = (Math.random() - 0.5) * 22;
        pz = (Math.random() - 0.5) * 18;
        py = Math.random() * 42;
        col = Math.random() > 0.5 ? cyanCol : emeraldCol;
      } else if (u < 0.85) {
        // Surrounding trees / landscape
        const angle = Math.random() * Math.PI * 2;
        const rad = 16 + Math.random() * 18;
        px = Math.cos(angle) * rad;
        pz = Math.sin(angle) * rad;
        py = Math.random() * 6;
        col = emeraldCol;
      } else {
        // High altitude aerial sensor flight path
        px = (Math.random() - 0.5) * 50;
        pz = (Math.random() - 0.5) * 50;
        py = 38 + Math.random() * 12;
        col = violetCol;
      }

      lidarPositions[i * 3] = px;
      lidarPositions[i * 3 + 1] = py;
      lidarPositions[i * 3 + 2] = pz;

      lidarColors[i * 3] = col.r;
      lidarColors[i * 3 + 1] = col.g;
      lidarColors[i * 3 + 2] = col.b;
    }

    const lidarGeo = new THREE.BufferGeometry();
    lidarGeo.setAttribute('position', new THREE.BufferAttribute(lidarPositions, 3));
    lidarGeo.setAttribute('color', new THREE.BufferAttribute(lidarColors, 3));

    const lidarMat = new THREE.PointsMaterial({
      size: 0.35,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });
    const lidarPoints = new THREE.Points(lidarGeo, lidarMat);
    scene.add(lidarPoints);

    // Encroachment Overlap 3D Conflict Highlight Box (Flat 402 cantilever into Elevator Shaft)
    const encroachmentGroup = new THREE.Group();
    const conflictGeo = new THREE.BoxGeometry(1.6, 3.0, 1.4);
    const conflictMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.8,
      wireframe: false,
    });
    const conflictMesh = new THREE.Mesh(conflictGeo, conflictMat);
    conflictMesh.position.set(2.0, 13.6 + 1.5, -1.8);
    encroachmentGroup.add(conflictMesh);

    // Warning marker beacon
    const beaconBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(conflictGeo),
      new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 })
    );
    beaconBox.position.copy(conflictMesh.position);
    encroachmentGroup.add(beaconBox);

    scene.add(encroachmentGroup);

    layersGroupRef.current = {
      cadastralGroup,
      lidarGroup: lidarPoints,
      utilityGroup,
      cpuGroup,
      encroachmentGroup,
    };

    // Camera preset initial positioning
    const updateCameraPos = () => {
      const { theta, phi, radius, target } = orbitRef.current;
      camera.position.x = target.x + radius * Math.sin(phi) * Math.sin(theta);
      camera.position.y = target.y + radius * Math.cos(phi);
      camera.position.z = target.z + radius * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(target);
    };
    updateCameraPos();

    // Mouse Interaction for Orbit Controls
    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        orbitRef.current.isDragging = true;
      } else if (e.button === 2) {
        orbitRef.current.isPanning = true;
      }
      orbitRef.current.prevMouseX = e.clientX;
      orbitRef.current.prevMouseY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - orbitRef.current.prevMouseX;
      const deltaY = e.clientY - orbitRef.current.prevMouseY;
      orbitRef.current.prevMouseX = e.clientX;
      orbitRef.current.prevMouseY = e.clientY;

      if (orbitRef.current.isDragging) {
        orbitRef.current.theta -= deltaX * 0.007;
        orbitRef.current.phi = Math.max(0.1, Math.min(Math.PI / 2 + 0.3, orbitRef.current.phi - deltaY * 0.007));
        updateCameraPos();
      } else if (orbitRef.current.isPanning) {
        const panSpeed = 0.035;
        orbitRef.current.target.y += deltaY * panSpeed;
        updateCameraPos();
      }

      // Raycasting for Hover state and Tooltip
      if (!orbitRef.current.isDragging && !orbitRef.current.isPanning) {
        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / container.clientWidth) * 2 - 1,
          -((e.clientY - rect.top) / container.clientHeight) * 2 + 1
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        const clickableMeshes: THREE.Mesh[] = [];
        voxelMeshesRef.current.forEach((grp) => {
          if (grp.visible) {
            grp.children.forEach((c) => {
              if (c instanceof THREE.Mesh && c.geometry.type === 'BoxGeometry') {
                clickableMeshes.push(c);
              }
            });
          }
        });

        const intersects = raycaster.intersectObjects(clickableMeshes, false);
        if (intersects.length > 0) {
          const hitMesh = intersects[0].object as THREE.Mesh;
          const parentGroup = hitMesh.parent;
          if (parentGroup && parentGroup.userData?.unitData) {
            const unit = parentGroup.userData.unitData as VoxelUnit;
            setHoveredUnit(unit);
            setTooltipPos({
              x: e.clientX - rect.left + 16,
              y: e.clientY - rect.top + 16,
              visible: true,
            });
            container.style.cursor = 'pointer';
            return;
          }
        }
        setHoveredUnit(null);
        setTooltipPos((prev) => ({ ...prev, visible: false }));
        container.style.cursor = 'default';
      }
    };

    const onMouseUp = () => {
      orbitRef.current.isDragging = false;
      orbitRef.current.isPanning = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitRef.current.radius = Math.max(12, Math.min(120, orbitRef.current.radius + e.deltaY * 0.05));
      updateCameraPos();
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / container.clientWidth) * 2 - 1,
        -((e.clientY - rect.top) / container.clientHeight) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      const clickableMeshes: THREE.Mesh[] = [];
      voxelMeshesRef.current.forEach((grp) => {
        if (grp.visible) {
          grp.children.forEach((c) => {
            if (c instanceof THREE.Mesh && c.geometry.type === 'BoxGeometry') {
              clickableMeshes.push(c);
            }
          });
        }
      });

      const intersects = raycaster.intersectObjects(clickableMeshes, false);
      if (intersects.length > 0) {
        const hitMesh = intersects[0].object as THREE.Mesh;
        const parentGroup = hitMesh.parent;
        if (parentGroup && parentGroup.userData?.unitData) {
          const unit = parentGroup.userData.unitData as VoxelUnit;
          onSelectUnit(unit);
        }
      }
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('contextmenu', onContextMenu);
    container.addEventListener('click', onClick);

    // AI Hand Gesture Controller: Orbit Rotation listener
    const onGestureRotateY = (e: Event) => {
      const customEvent = e as CustomEvent<{ deltaTheta: number }>;
      if (customEvent.detail && typeof customEvent.detail.deltaTheta === 'number') {
        orbitRef.current.theta += customEvent.detail.deltaTheta;
        updateCameraPos();
      }
    };
    window.addEventListener('gesture-rotate-y', onGestureRotateY);

    // Window resize handler with ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      if (!container || !renderer || !camera) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    });
    resizeObserver.observe(container);

    // Animation Loop
    let animationFrameId: number;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = performance.now();

    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsedTime = clock.getElapsedTime();

      // Measure FPS
      frameCount++;
      if (performance.now() - fpsTimer >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        fpsTimer = performance.now();
      }

      // Smooth Exploded View Interpolation
      const cur = animValuesRef.current.currentExplosion;
      const target = animValuesRef.current.targetExplosion;
      animValuesRef.current.currentExplosion += (target - cur) * 0.1;

      const currentExplodedDisplacement = animValuesRef.current.currentExplosion;

      // Update Voxel Positions for Slicer & Explosion
      voxelMeshesRef.current.forEach((grp) => {
        const unit = grp.userData.unitData as VoxelUnit;
        const baseY = unit.relativePosition.y + unit.dimensions.height / 2;
        
        // Floor explosion calculation (multiply displacement by floor index)
        const floorMultiplier = Math.max(0, unit.floor);
        grp.position.y = baseY + floorMultiplier * currentExplodedDisplacement;

        // Pulsing Encroachment Warning Mesh
        if (unit.hasEncroachment) {
          const pulse = (Math.sin(elapsedTime * 5) + 1) / 2;
          const boxMesh = grp.children[0] as THREE.Mesh;
          if (boxMesh && boxMesh.material instanceof THREE.MeshPhysicalMaterial) {
            boxMesh.material.emissiveIntensity = 0.4 + pulse * 0.8;
          }
        }
      });

      // Animate conflict marker
      if (encroachmentGroup) {
        const pulse = (Math.sin(elapsedTime * 6) + 1) / 2;
        conflictMesh.scale.set(1 + pulse * 0.08, 1 + pulse * 0.08, 1 + pulse * 0.08);
      }

      // Rotate LiDAR particles slowly for live-scanning effect
      if (lidarPoints && lidarPoints.visible) {
        lidarPoints.rotation.y = elapsedTime * 0.04;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('gesture-rotate-y', onGestureRotateY);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('contextmenu', onContextMenu);
      container.removeEventListener('click', onClick);

      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update Layers Visibility, Basemap Texture & Opacity
  useEffect(() => {
    if (!layersGroupRef.current) return;
    const { cadastralGroup, lidarGroup, utilityGroup, cpuGroup, encroachmentGroup } = layersGroupRef.current;

    cadastralGroup.visible = layers.cadastralBase;
    lidarGroup.visible = layers.lidarPointCloud;
    utilityGroup.visible = layers.subsurfaceUtilities;
    cpuGroup.visible = layers.commonPropertyUnits;
    encroachmentGroup.visible = true;

    // Update Surrounding 3D Buildings
    if (surroundingBuildingsRef.current) {
      surroundingBuildingsRef.current.visible = layers.cesiumSurroundingBuildings;
    }

    // Update Cesium Ground Basemap Texture
    if (groundMeshRef.current && groundMeshRef.current.material instanceof THREE.MeshStandardMaterial) {
      const newTexture = createCesiumBasemapTexture(
        layers.basemapMode || 'cesium-satellite',
        layers.cesiumSatelliteOpacity || 0.92
      );
      if (groundMeshRef.current.material.map) {
        groundMeshRef.current.material.map.dispose();
      }
      groundMeshRef.current.material.map = newTexture;
      groundMeshRef.current.material.needsUpdate = true;
    }

    // Update glass opacity & tax heatmap
    voxelMeshesRef.current.forEach((grp) => {
      const unit = grp.userData.unitData as VoxelUnit;
      const mesh = grp.children[0] as THREE.Mesh;
      const wireframe = grp.children[1] as THREE.LineSegments;

      if (mesh && mesh.material instanceof THREE.MeshPhysicalMaterial) {
        if (layers.taxDeficitHeatmap) {
          // Heatmap colors
          if (unit.taxStatus === 'DEFICIT_OVERDUE') {
            mesh.material.color.setHex(0xef4444);
            mesh.material.emissive.setHex(0x7f1d1d);
          } else if (unit.taxStatus === 'PENDING') {
            mesh.material.color.setHex(0xf59e0b);
            mesh.material.emissive.setHex(0x78350f);
          } else {
            mesh.material.color.setHex(0x10b981);
            mesh.material.emissive.setHex(0x064e3b);
          }
          mesh.material.opacity = 0.85;
        } else {
          // Normal mode
          if (unit.unitType === 'Common Property (CPU)') {
            mesh.material.color.setHex(0xf59e0b);
            mesh.material.opacity = layers.buildingGlassOpacity * 0.8;
          } else if (unit.hasEncroachment) {
            mesh.material.color.setHex(0xef4444);
            mesh.material.opacity = 0.85;
          } else {
            mesh.material.color.setHex(0x0284c7);
            mesh.material.opacity = layers.buildingGlassOpacity;
          }
        }
      }

      if (wireframe && wireframe.material instanceof THREE.LineBasicMaterial) {
        wireframe.visible = layers.wireframeMode || true;
      }
    });
  }, [layers]);

  // Update Floor Slicer Clipping / Isolation
  useEffect(() => {
    voxelMeshesRef.current.forEach((grp) => {
      const unit = grp.userData.unitData as VoxelUnit;
      if (activeFloorSlice === null) {
        grp.visible = true;
      } else {
        // Show up to the active slice or isolate
        grp.visible = unit.floor <= activeFloorSlice;
      }
    });
  }, [activeFloorSlice]);

  // Highlight selected and hovered units
  useEffect(() => {
    voxelMeshesRef.current.forEach((grp) => {
      const unit = grp.userData.unitData as VoxelUnit;
      const mesh = grp.children[0] as THREE.Mesh;
      const wireframe = grp.children[1] as THREE.LineSegments;

      const isSel = selectedUnit?.id === unit.id;
      const isHov = hoveredUnit?.id === unit.id;

      if (wireframe && wireframe.material instanceof THREE.LineBasicMaterial) {
        if (isSel) {
          wireframe.material.color.setHex(0x00f0ff);
          wireframe.material.linewidth = 3;
          wireframe.scale.set(1.02, 1.02, 1.02);
        } else if (isHov) {
          wireframe.material.color.setHex(0x38bdf8);
          wireframe.material.linewidth = 2;
          wireframe.scale.set(1.01, 1.01, 1.01);
        } else if (unit.hasEncroachment) {
          wireframe.material.color.setHex(0xff2222);
          wireframe.scale.set(1, 1, 1);
        } else {
          wireframe.material.color.setHex(0x0284c7);
          wireframe.scale.set(1, 1, 1);
        }
      }

      if (mesh && mesh.material instanceof THREE.MeshPhysicalMaterial) {
        if (isSel) {
          mesh.material.emissiveIntensity = 0.9;
          mesh.material.emissive.setHex(0x00f0ff);
        } else if (isHov) {
          mesh.material.emissiveIntensity = 0.6;
          mesh.material.emissive.setHex(0x0284c7);
        } else if (unit.hasEncroachment) {
          mesh.material.emissiveIntensity = 0.6;
          mesh.material.emissive.setHex(0x7f1d1d);
        } else {
          mesh.material.emissiveIntensity = 0.3;
          mesh.material.emissive.setHex(0x082f49);
        }
      }
    });
  }, [selectedUnit, hoveredUnit]);

  // Smooth Camera Preset Controller
  const setPreset = (type: 'iso' | 'top' | 'front' | 'sub') => {
    setCameraPreset(type);
    if (!cameraRef.current) return;

    if (type === 'iso') {
      orbitRef.current.theta = Math.PI / 4;
      orbitRef.current.phi = Math.PI / 3;
      orbitRef.current.radius = 48;
      orbitRef.current.target.set(0, 16, 0);
    } else if (type === 'top') {
      orbitRef.current.theta = 0;
      orbitRef.current.phi = 0.05;
      orbitRef.current.radius = 60;
      orbitRef.current.target.set(0, 0, 0);
    } else if (type === 'front') {
      orbitRef.current.theta = 0;
      orbitRef.current.phi = Math.PI / 2 - 0.05;
      orbitRef.current.radius = 45;
      orbitRef.current.target.set(0, 16, 0);
    } else if (type === 'sub') {
      orbitRef.current.theta = -Math.PI / 4;
      orbitRef.current.phi = Math.PI / 2 + 0.35; // Looking from below ground
      orbitRef.current.radius = 36;
      orbitRef.current.target.set(0, -2, 0);
    }

    const { theta, phi, radius, target } = orbitRef.current;
    cameraRef.current.position.x = target.x + radius * Math.sin(phi) * Math.sin(theta);
    cameraRef.current.position.y = target.y + radius * Math.cos(phi);
    cameraRef.current.position.z = target.z + radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.lookAt(target);
  };

  const handleZoom = (delta: number) => {
    if (!cameraRef.current) return;
    orbitRef.current.radius = Math.max(12, Math.min(100, orbitRef.current.radius + delta));
    const { theta, phi, radius, target } = orbitRef.current;
    cameraRef.current.position.x = target.x + radius * Math.sin(phi) * Math.sin(theta);
    cameraRef.current.position.y = target.y + radius * Math.cos(phi);
    cameraRef.current.position.z = target.z + radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.lookAt(target);
  };

  const handleResetView = () => {
    setPreset('iso');
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0F19]">
      {/* 3D WebGL Canvas Mount */}
      <div id="three-webgl-viewport" ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating 3D Voxel Tooltip */}
      {tooltipPos.visible && hoveredUnit && (
        <div
          ref={tooltipRef}
          className="absolute z-40 pointer-events-none transition-transform duration-75 ease-out"
          style={{
            transform: `translate3d(${tooltipPos.x}px, ${tooltipPos.y}px, 0)`,
          }}
        >
          <div className="glass-panel rounded p-3 min-w-[260px] text-xs shadow-2xl border border-cyan-500/30">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-semibold text-white text-sm flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-cyan-400" />
                {hoveredUnit.unitNumber}
              </span>
              {hoveredUnit.hasEncroachment ? (
                <span className="px-1.5 py-0.5 rounded bg-red-500/20 border border-red-500/50 text-red-300 text-[10px] font-mono font-bold animate-pulse flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  ENCROACHMENT
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3" />
                  RERA OK
                </span>
              )}
            </div>

            <div className="space-y-1 text-white/80 font-mono text-[11px]">
              <div className="flex justify-between text-white/50">
                <span>3D-ULPIN:</span>
                <span className="text-cyan-300 font-bold tracking-tight">
                  {hoveredUnit.ulpin3D.slice(-14)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Floor Level:</span>
                <span className="text-white font-medium">{hoveredUnit.floorLabel} ({hoveredUnit.plinthHeightM > 0 ? `+${hoveredUnit.plinthHeightM}m` : `${hoveredUnit.plinthHeightM}m`})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Carpet Area:</span>
                <span className="text-emerald-400 font-semibold">{hoveredUnit.carpetAreaSqFt} sq.ft</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Undivided Share:</span>
                <span className="text-amber-400">{hoveredUnit.undividedLandSharePct}%</span>
              </div>
            </div>

            <div className="mt-2 pt-2 border-t border-white/10 text-[10px] text-white/40 flex items-center justify-between">
              <span>Click voxel to inspect deed</span>
              <span className="text-cyan-400 underline">View Cadastre →</span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Top-Left Viewport Mode Badges */}
      <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2">
        <div className="glass-panel rounded px-3 py-1.5 flex items-center gap-3 text-xs text-white/80 shadow-lg border border-white/10">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-mono text-emerald-400 font-bold">LIVE 3D TWIN</span>
          </div>
          <span className="text-white/20">|</span>
          <span className="font-mono text-[11px] text-white/50">
            {fps} FPS • 48 VOXELS
          </span>
        </div>

        {/* Cesium Ion Map Streaming Pill */}
        <button
          id="btn-cesium-telemetry-badge"
          onClick={() => setIsCesiumInfoOpen(true)}
          className="glass-panel rounded px-2.5 py-1.5 flex items-center gap-2 text-xs text-cyan-300 border border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-500/10 transition-all shadow-lg cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
          <span className="font-mono text-[11px] flex items-center gap-1">
            <span className="text-white/70">Cesium Ion:</span>
            <strong className="text-cyan-300">
              {layers.basemapMode === 'cesium-satellite' ? 'World Imagery (Asset 2)' : layers.basemapMode === 'bhu-naksha' ? 'Bhu-Naksha Cadastre' : layers.basemapMode === 'lidar-elevation' ? 'LiDAR DEM (Asset 1)' : 'PostGIS Dark'}
            </strong>
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
        </button>

        {selectedUnit && (
          <div className="glass-panel rounded px-3 py-1.5 flex items-center gap-2 text-xs text-cyan-300 border border-cyan-500/40">
            <Crosshair className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
            <span>Target: <strong className="text-white font-mono">{selectedUnit.unitNumber}</strong></span>
            <button
              onClick={() => onSelectUnit(null)}
              className="ml-1 text-white/50 hover:text-white px-1 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Cesium Ion Telemetry Details Modal */}
      {isCesiumInfoOpen && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-xl max-w-md w-full p-5 border border-cyan-500/40 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white flex items-center gap-1.5 font-['Space_Grotesk']">
                    Cesium Ion 3D Geospatial Engine
                  </h3>
                  <p className="text-[10px] text-white/40 font-mono">
                    Token Auth & Global Tile Streaming
                  </p>
                </div>
              </div>
              <button
                id="btn-close-cesium-info"
                onClick={() => setIsCesiumInfoOpen(false)}
                className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded bg-white/5 border border-white/5 space-y-1">
                <div className="text-[10px] uppercase font-bold text-cyan-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  Authenticated Session
                </div>
                <div className="text-white/80 font-mono text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/40">Ion Account ID:</span>
                    <span className="text-white font-bold">{getCesiumTokenInfo().accountId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Issuer:</span>
                    <span className="text-emerald-400">{getCesiumTokenInfo().issuer}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Token Status:</span>
                    <span className="text-emerald-400 font-bold">Active & Verified (JWT HS256)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Masked Token:</span>
                    <span className="text-white/60 text-[10px]">{getCesiumTokenInfo().maskedToken}</span>
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded bg-white/5 border border-white/5 space-y-1">
                <div className="text-[10px] uppercase font-bold text-amber-400">
                  Georeferenced Survey Alignment
                </div>
                <div className="text-white/80 font-mono text-[11px] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/40">Cadastral Location:</span>
                    <span className="text-white">{CURRENT_SURVEY_LOCATION.plotName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Latitude / Longitude:</span>
                    <span className="text-cyan-300 font-bold">{CURRENT_SURVEY_LOCATION.latitude}° N, {CURRENT_SURVEY_LOCATION.longitude}° E</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Spatial CRS Datum:</span>
                    <span className="text-emerald-400 font-bold">{CURRENT_SURVEY_LOCATION.crs} ({CURRENT_SURVEY_LOCATION.utmZone})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/40">Ground MSL Elevation:</span>
                    <span className="text-white font-bold">+{CURRENT_SURVEY_LOCATION.altitudeMsl}m MSL</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsCesiumInfoOpen(false)}
                className="px-4 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Top-Right Camera Preset Controls & Quick Actions */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <div className="glass-panel rounded p-1 flex items-center gap-1 shadow-xl border border-white/10">
          <button
            id="camera-preset-iso"
            onClick={() => setPreset('iso')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
              cameraPreset === 'iso'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/30'
                : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            3D Iso
          </button>
          <button
            id="camera-preset-top"
            onClick={() => setPreset('top')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
              cameraPreset === 'top'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/30'
                : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            2D Top (Bhu-Naksha)
          </button>
          <button
            id="camera-preset-front"
            onClick={() => setPreset('front')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
              cameraPreset === 'front'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/30'
                : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            Elevation
          </button>
          <button
            id="camera-preset-sub"
            onClick={() => setPreset('sub')}
            className={`px-2.5 py-1 rounded text-xs font-medium transition-all ${
              cameraPreset === 'sub'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/30'
                : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            Sub-Surface
          </button>
        </div>

        {/* Quick Encroachment Simulation Button */}
        <button
          id="btn-simulate-encroachment"
          onClick={onTriggerEncroachmentModal}
          className="bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-semibold text-xs px-3 py-1.5 rounded shadow-lg shadow-red-950/60 border border-red-400/40 flex items-center gap-1.5 transition-all animate-pulse"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Simulate Illegal Construction</span>
        </button>
      </div>

      {/* Floating Right Viewport Floating Zoom & Reset Toolbar */}
      <div className="absolute right-4 bottom-14 z-20 flex flex-col gap-1.5 glass-panel rounded p-1.5 shadow-xl text-white/70 border border-white/10">
        <button
          id="btn-zoom-in"
          onClick={() => handleZoom(-10)}
          title="Zoom In"
          className="p-1.5 rounded hover:bg-white/10 hover:text-cyan-400 transition"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          id="btn-zoom-out"
          onClick={() => handleZoom(10)}
          title="Zoom Out"
          className="p-1.5 rounded hover:bg-white/10 hover:text-cyan-400 transition"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="h-px bg-white/10 my-0.5" />
        <button
          id="btn-reset-view"
          onClick={handleResetView}
          title="Reset Camera View"
          className="p-1.5 rounded hover:bg-white/10 hover:text-cyan-400 transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* 3D Navigation Guide Tip */}
      <div className="absolute bottom-3 left-4 z-10 text-[11px] text-white/40 font-mono flex items-center gap-3">
        <span>Left Drag: Orbit</span>
        <span>•</span>
        <span>Right Drag: Pan</span>
        <span>•</span>
        <span>Scroll: Zoom</span>
        <span>•</span>
        <span>Click Voxel: Inspect 3D-ULPIN</span>
      </div>
    </div>
  );
};
