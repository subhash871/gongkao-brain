"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GALAXY_ARMS, type GalaxyArmId, type KnowledgeEdge, type KnowledgeStar } from "@/types/galaxy";

export type Mastery = "mastered" | "weak" | "unexplored";
export type MasteryMap = Record<string, Mastery>;
export interface GalaxyCanvas3DProps {
  stars: KnowledgeStar[];
  edges: KnowledgeEdge[];
  masteryMap: MasteryMap;
  selectedId: string | null;
  activeArm: GalaxyArmId | "all";
  activeTier?: 0 | 1 | 2 | 3 | 4;
  onSelectArm?: (arm: GalaxyArmId) => void;
  showLabels: boolean;
  showEdges: boolean;
  paused: boolean;
  resetKey: number;
  focusKey: number;
  onSelectStar: (id: string) => void;
}

const ringColors = { mastered: "#34d399", weak: "#fb6d64", unexplored: "#91c9ff" };
const edgeColors = { prerequisite: "#67d9ff", contrast: "#fbbf24", synergy: "#c8a0ff", advanced: "#34d399" };

export function starTier(star: KnowledgeStar): 1 | 2 | 3 | 4 {
  // Magnitude is authoritative when legacy records disagree with the new tier.
  const magnitudeTier = star.magnitude === 5 ? 1 : star.magnitude === 4 ? 2 : star.magnitude === 3 ? 3 : 4;
  return star.importanceTier === magnitudeTier ? star.importanceTier : magnitudeTier;
}
const bands = [[16, 30], [32, 50], [52, 72], [74, 92]] as const;
const spiralAngle = (r: number) => Math.log(1 + r / 92 * 5) * 1.35;
export function layoutStars(stars: KnowledgeStar[]) {
  const bounds = stars.map(star => bands[starTier(star) - 1]);
  const points = stars.map((star, i) => {
    const [lo, hi] = bounds[i];
    const r = lo + THREE.MathUtils.clamp(star.orbitRadius, 0, 1) * (hi - lo);
    const a = GALAXY_ARMS[star.arm].angleOffset + spiralAngle(r) + THREE.MathUtils.clamp(star.armTwist, -.22, .22);
    return new THREE.Vector3(Math.cos(a) * r, THREE.MathUtils.clamp(star.elevation * 15, -15, 15), Math.sin(a) * r);
  });
  const constrain = (p: THREE.Vector3, i: number) => {
    const r = THREE.MathUtils.clamp(Math.hypot(p.x, p.z), bounds[i][0], bounds[i][1]);
    const center = GALAXY_ARMS[stars[i].arm].angleOffset + spiralAngle(r);
    const delta = Math.atan2(Math.sin(Math.atan2(p.z, p.x) - center), Math.cos(Math.atan2(p.z, p.x) - center));
    const a = center + THREE.MathUtils.clamp(delta, -.28, .28);
    p.set(Math.cos(a) * r, THREE.MathUtils.clamp(p.y, -15, 15), Math.sin(a) * r);
  };
  const delta = new THREE.Vector3();
  for (let pass = 0; pass < 28; pass++) {
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
      delta.subVectors(points[i], points[j]);
      const distance = delta.length();
      if (distance >= 7.4) continue;
      if (distance < .0001) delta.set(Math.sin(i + j), .7, Math.cos(i - j)).normalize();
      else delta.divideScalar(distance);
      delta.multiplyScalar((7.4 - distance) * .48);
      points[i].add(delta); points[j].sub(delta);
      constrain(points[i], i); constrain(points[j], j);
    }
  }
  // Projection can reintroduce collisions at band boundaries. Deterministically
  // relocate only conflicting nodes, still inside their original arm and band.
  for (let i = 0; i < points.length; i++) {
    if (points.slice(0, i).every(p => p.distanceTo(points[i]) >= 7.2)) continue;
    const [lo, hi] = bounds[i];
    let best = points[i].clone(), bestDistance = 0;
    for (let k = 0; k < 4096; k++) {
      const r = lo + ((k * .61803398875) % 1) * (hi - lo);
      const a = GALAXY_ARMS[stars[i].arm].angleOffset + spiralAngle(r) + (((k * .41421356237) % 1) - .5) * .56;
      const candidate = new THREE.Vector3(Math.cos(a) * r, -15 + ((k * .73205080757) % 1) * 30, Math.sin(a) * r);
      const distance = Math.min(...points.slice(0, i).map(p => p.distanceTo(candidate)));
      if (distance > bestDistance) { best = candidate; bestDistance = distance; }
      if (distance >= 7.2) break;
    }
    points[i].copy(best);
  }
  return points;
}

export default function GalaxyCanvas3D(props: GalaxyCanvas3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  const [failure, setFailure] = useState(false);
  useEffect(() => { live.current = props; }, [props]);

  useEffect(() => {
    const host = hostRef.current;
    const labelLayer = labelRef.current;
    if (!host || !labelLayer) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); }
    catch { setFailure(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x060913, 0);
    host.prepend(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.style.cssText = "width:100%;height:100%;display:block;touch-action:none";
    canvas.setAttribute("aria-label", "三维知识星河，拖拽旋转，滚轮缩放；也可通过搜索和星名按钮选择知识点");
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 700);
    const galaxy = new THREE.Group();
    scene.add(galaxy);
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = textureCanvas.height = 128;
    const ctx = textureCanvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.12, "rgba(255,255,255,.85)");
    gradient.addColorStop(0.3, "rgba(255,255,255,.2)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(textureCanvas);
    const spikeCanvas = document.createElement("canvas");
    spikeCanvas.width = spikeCanvas.height = 256;
    const spikeCtx = spikeCanvas.getContext("2d")!;
    spikeCtx.translate(128, 128);
    for (let i = 0; i < 8; i++) {
      spikeCtx.save(); spikeCtx.rotate(i * Math.PI / 4);
      const length = i % 2 ? 73 : 124;
      const beam = spikeCtx.createLinearGradient(0, 0, length, 0);
      beam.addColorStop(0, "rgba(255,245,210,.95)"); beam.addColorStop(1, "rgba(170,220,255,0)");
      spikeCtx.fillStyle = beam; spikeCtx.beginPath(); spikeCtx.moveTo(0, -3); spikeCtx.lineTo(length, 0); spikeCtx.lineTo(0, 3); spikeCtx.fill(); spikeCtx.restore();
    }
    const spikeTexture = new THREE.CanvasTexture(spikeCanvas);
    const planetCanvas = document.createElement("canvas"); planetCanvas.width = 128; planetCanvas.height = 64;
    const planetCtx = planetCanvas.getContext("2d")!;
    for (let y = 0; y < 64; y++) { planetCtx.fillStyle = `hsl(${32 + Math.sin(y * .3) * 8},35%,${42 + Math.sin(y * .7) * 7 + Math.sin(y / 64 * Math.PI) * 30}%)`; planetCtx.fillRect(0, y, 128, 1); }
    const planetTexture = new THREE.CanvasTexture(planetCanvas);
    scene.add(new THREE.AmbientLight(0xc3d9ff, 1.4));
    const sun = new THREE.DirectionalLight(0xffe4bd, 3); sun.position.set(20, 40, 30); scene.add(sun);
    let seed = 1547;
    const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const arms = Object.values(GALAXY_ARMS);
    const dustPositions = new Float32Array(6500 * 3);
    const dustColors = new Float32Array(6500 * 3);
    for (let i = 0; i < 6500; i++) {
      const arm = arms[i % 7];
      const t = random();
      const r = 2 + t * 94;
      const angle = arm.angleOffset + Math.log(1 + t * 5) * 1.35 + (random() - .5) * .55;
      dustPositions.set([Math.cos(angle) * r, (random() - .5) * (10 - t * 6), Math.sin(angle) * r], i * 3);
      const color = new THREE.Color(t < .12 ? "#ffe6b8" : arm.color);
      if (t > .72) color.lerp(new THREE.Color("#527aac"), (t - .72) / .28);
      dustColors.set([color.r, color.g, color.b], i * 3);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    dustGeo.setAttribute("color", new THREE.BufferAttribute(dustColors, 3));
    galaxy.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: .65, map: texture, vertexColors: true, transparent: true, opacity: .72, blending: THREE.AdditiveBlending, depthWrite: false })));
    const backgroundGeo = new THREE.BufferGeometry();
    const backgroundPositions = new Float32Array(1000 * 3);
    for (let i = 0; i < 1000; i++) backgroundPositions.set([(random() - .5) * 400, (random() - .5) * 240, (random() - .5) * 400], i * 3);
    backgroundGeo.setAttribute("position", new THREE.BufferAttribute(backgroundPositions, 3));
    scene.add(new THREE.Points(backgroundGeo, new THREE.PointsMaterial({ size: .17, color: "#9eafce", transparent: true, opacity: .5 })));
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: "#ffe8ba", transparent: true, opacity: .65, blending: THREE.AdditiveBlending, depthWrite: false }));
    core.scale.set(28, 28, 1); galaxy.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: "#a9d4ff", opacity: .14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(44, 44, 1); galaxy.add(halo);
    const accretion = new THREE.Group(); galaxy.add(accretion);
    for (let i = 0; i < 2; i++) {
      const disk = new THREE.Mesh(new THREE.RingGeometry(3.6 + i, 5.1 + i * 1.3, 96), new THREE.MeshBasicMaterial({ color: i ? "#8dc6e8" : "#fbe4b0", side: THREE.DoubleSide, transparent: true, opacity: i ? .12 : .4, blending: THREE.AdditiveBlending, depthWrite: false }));
      disk.rotation.set(Math.PI / 2 + i * .24, i * .2, .3); accretion.add(disk);
    }
    const blackHole = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 16), new THREE.MeshBasicMaterial({ color: "#03060d" })); galaxy.add(blackHole);
    let hoveringRegion = false;
    const decorations: { label: HTMLButtonElement; point: THREE.Vector3; arm?: GalaxyArmId }[] = [];
    const addLabel = (text: string, point: THREE.Vector3, arm?: GalaxyArmId) => {
      const label = document.createElement("button"); label.type = "button"; label.textContent = text; label.className = "galaxy-star-label galaxy-region-label";
      if (arm) {
        label.style.color = GALAXY_ARMS[arm].color;
        label.onpointerenter = () => { hoveringRegion = true; };
        label.onpointerleave = () => { hoveringRegion = false; };
        label.onpointerdown = (ev) => { ev.stopPropagation(); live.current.onSelectArm?.(arm); };
        label.onclick = () => live.current.onSelectArm?.(arm);
      }
      else { label.disabled = true; label.style.pointerEvents = "none"; }
      labelLayer.appendChild(label); decorations.push({ label, point, arm });
    };
    [26, 48, 70, 92].forEach((r, i) => {
      const points = Array.from({ length: 193 }, (_, n) => new THREE.Vector3(Math.cos(n / 192 * Math.PI * 2) * r, 0, Math.sin(n / 192 * Math.PI * 2) * r));
      galaxy.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: i ? "#577897" : "#ddc18b", opacity: .18, transparent: true, depthWrite: false })));
      addLabel(["01 · 核心必考区", "02 · 旋臂骨干带", "03 · 细分专题带", "04 · 边疆拉分域"][i], new THREE.Vector3(-r, 0, 0));
    });
    arms.forEach((arm, i) => {
      const points = Array.from({ length: 100 }, (_, n) => { const r = 12 + n * .85; const a = arm.angleOffset + spiralAngle(r); return new THREE.Vector3(Math.cos(a) * r, -.7, Math.sin(a) * r); });
      galaxy.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: arm.color, opacity: .17, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
      const a = arm.angleOffset + spiralAngle(101);
      addLabel(`${["Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ", "Ⅵ", "Ⅶ"][i]} · ${arm.label.replace("星臂", "旋臂")}`, new THREE.Vector3(Math.cos(a) * 101, 2, Math.sin(a) * 101), arm.id);
    });
    const sphereGeometry = new THREE.SphereGeometry(1, 12, 8);
    const ringGeometry = new THREE.RingGeometry(1.35, 1.43, 40);
    const positions = layoutStars(props.stars);
    const nodes = props.stars.map((star, index) => {
      const group = new THREE.Group(); group.position.copy(positions[index]);
      const tier = starTier(star);
      const body = star.bodyType ?? (tier === 1 ? "stellar_core" : tier === 2 ? "blue_giant" : tier === 3 ? "ringed_planet" : "frontier_dwarf");
      const size = body === "stellar_core" ? .9 : body === "blue_giant" ? .8 : body === "frontier_dwarf" ? .28 : .58;
      const sphere = new THREE.Mesh(sphereGeometry, new THREE.MeshLambertMaterial({ color: body === "stellar_core" ? "#fff1d1" : body === "blue_giant" ? "#8bcaff" : "#f4f8ff", map: body === "ringed_planet" ? planetTexture : null, emissive: body === "ringed_planet" ? "#1c1510" : "#8597a8", emissiveIntensity: body === "ringed_planet" ? .2 : 1, transparent: true }));
      sphere.scale.setScalar(size); sphere.userData.id = star.id;
      const hit = new THREE.Mesh(sphereGeometry, new THREE.MeshBasicMaterial({ visible: false }));
      hit.scale.setScalar(Math.max(1, size * 2)); hit.userData.id = star.id;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: GALAXY_ARMS[star.arm].color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.scale.setScalar(size * (body === "blue_giant" ? 10 : 7));
      const ring = new THREE.Mesh(ringGeometry, new THREE.MeshBasicMaterial({ color: ringColors.unexplored, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false }));
      ring.scale.setScalar(size * 1.6);
      const ornaments = new THREE.Group();
      const ornamentMaterials: THREE.MeshBasicMaterial[] = [];
      const addRing = (inner: number, outer: number, color: string, tilt: number) => {
        const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }); ornamentMaterials.push(material);
        const mesh = new THREE.Mesh(new THREE.RingGeometry(inner * size, outer * size, 48), material); mesh.rotation.set(tilt, .4, .2); ornaments.add(mesh);
      };
      if (body === "stellar_core") { addRing(1.9, 2.02, "#f8dc91", .8); addRing(2.5, 2.58, "#83dded", -.8); }
      if (body === "blue_giant" || body === "main_star") addRing(1.9, 1.95, GALAXY_ARMS[star.arm].color, 1.1);
      if (body === "ringed_planet") { addRing(1.5, 2.75, "#d7bb85", 1.1); addRing(2.9, 3.05, "#a7c7db", 1.1); }
      const spikes = new THREE.Sprite(new THREE.SpriteMaterial({ map: spikeTexture, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); spikes.scale.setScalar(11); spikes.visible = body === "stellar_core";
      const beams = new THREE.Group();
      if (body === "pulsar") for (const sign of [-1, 1]) {
        const material = new THREE.MeshBasicMaterial({ color: "#a2e7ff", transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending }); ornamentMaterials.push(material);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(.45, 4, 8), material); beam.position.y = sign * 2; beam.rotation.z = sign > 0 ? Math.PI : 0; beams.add(beam);
      }
      beams.rotation.z = .35;
      group.add(sphere, glow, ring, hit, ornaments, spikes, beams); galaxy.add(group);
      const label = document.createElement("button");
      label.type = "button"; label.textContent = star.shortName;
      label.className = "galaxy-star-label"; label.setAttribute("aria-label", `探索${star.name}`);
      label.onpointerdown = (ev) => { ev.stopPropagation(); hovered = star.id; live.current.onSelectStar(star.id); };
      label.onclick = () => live.current.onSelectStar(star.id);
      label.onpointerenter = () => { hovered = star.id; };
      label.onpointerleave = () => { hovered = null; };
      labelLayer.appendChild(label);
      return { star, group, sphere, glow, ring, hit, label, world: new THREE.Vector3(), body, ornaments, ornamentMaterials, spikes, beams, size };
    });
    const byId = new Map(nodes.map(node => [node.star.id, node]));
    const filaments = props.edges.flatMap(edge => {
      const a = byId.get(edge.source), b = byId.get(edge.target);
      if (!a || !b) return [];
      const geo = new THREE.BufferGeometry().setFromPoints([a.group.position, b.group.position]);
      const line = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: "#95b0ce", transparent: true, opacity: .12, depthWrite: false }));
      galaxy.add(line); return [{ edge, line }];
    });
    let width = 1, height = 1, viewOffset = -1;
    const resize = new ResizeObserver(() => {
      width = Math.max(1, host.clientWidth); height = Math.max(1, host.clientHeight);
      renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
      viewOffset = -1;
    });
    resize.observe(host);
    const target = new THREE.Vector3(), desiredTarget = new THREE.Vector3();
    let radius = 145, desiredRadius = 145, theta = .2, phi = .7;
    let velocityX = 0, velocityY = 0, hovered: string | null = null;
    let dragging = false, pointerId = -1, lastX = 0, lastY = 0, moved = 0;
    let lastArm = props.activeArm;
    let lastSelection: string | null = null, lastReset = props.resetKey, lastFocus = props.focusKey;
    const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
    const pick = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / width * 2 - 1, -(event.clientY - rect.top) / height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(nodes.filter(n => n.group.visible).map(n => n.hit), false)[0];
      return hit ? String(hit.object.userData.id) : null;
    };
    const down = (e: PointerEvent) => { if (e.button !== 0) return; dragging = true; pointerId = e.pointerId; lastX = e.clientX; lastY = e.clientY; moved = 0; canvas.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (dragging && e.pointerId === pointerId) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        moved += Math.abs(dx) + Math.abs(dy); velocityX = -dx * .003; velocityY = -dy * .003;
        theta += velocityX; phi = THREE.MathUtils.clamp(phi + velocityY, .18, 1.45);
        lastX = e.clientX; lastY = e.clientY;
      } else { hovered = pick(e); canvas.style.cursor = hovered ? "pointer" : "grab"; }
    };
    const up = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false; if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      if (moved < 6) { const id = pick(e); if (id) live.current.onSelectStar(id); }
    };
    const cancel = () => { dragging = false; hovered = null; };
    const leave = () => { hovered = null; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); desiredRadius = THREE.MathUtils.clamp(desiredRadius * Math.exp(e.deltaY * .001), 22, 240); };
    const lost = (e: Event) => { e.preventDefault(); contextLost = true; setFailure(true); };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", cancel);
    canvas.addEventListener("pointerleave", leave); canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("webglcontextlost", lost);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, previous = performance.now(), contextLost = false;
    const projected = new THREE.Vector3();
    const animate = (time: number) => {
      if (contextLost) return;
      frame = requestAnimationFrame(animate);
      const dt = Math.min((time - previous) / 1000, .05); previous = time;
      if (document.hidden) return;
      const state = live.current;
      const nextOffset = state.selectedId && width >= 768 ? Math.min(270, width * .25) : 0;
      if (viewOffset !== nextOffset) {
        viewOffset = nextOffset;
        if (nextOffset) camera.setViewOffset(width, height, nextOffset, 0, width, height);
        else camera.clearViewOffset();
      }
      if (state.resetKey !== lastReset) {
        lastReset = state.resetKey; desiredTarget.set(0, 0, 0); desiredRadius = 145;
        theta = .2; phi = .7; velocityX = velocityY = 0; lastSelection = state.selectedId;
      }
      if (state.activeArm !== lastArm) {
        lastArm = state.activeArm;
        if (!state.selectedId) {
          desiredTarget.set(0, 0, 0);
          if (state.activeArm !== "all") { const members = nodes.filter(n => n.star.arm === state.activeArm); members.forEach(n => desiredTarget.add(n.group.getWorldPosition(n.world))); if (members.length) desiredTarget.divideScalar(members.length); }
          desiredRadius = state.activeArm === "all" ? 145 : 105;
        }
      }
      if (state.selectedId !== lastSelection || state.focusKey !== lastFocus) {
        lastFocus = state.focusKey;
        lastSelection = state.selectedId;
        const node = state.selectedId ? byId.get(state.selectedId) : null;
        if (node) { galaxy.updateMatrixWorld(true); node.group.getWorldPosition(desiredTarget); desiredRadius = 27; }
        else {
          desiredTarget.set(0, 0, 0); desiredRadius = 145;
          if (state.activeArm !== "all") {
            const members = nodes.filter(n => n.star.arm === state.activeArm);
            members.forEach(n => desiredTarget.add(n.group.getWorldPosition(n.world)));
            if (members.length) desiredTarget.divideScalar(members.length);
            desiredRadius = 105;
          }
        }
      }
      if (!dragging) { theta += velocityX; phi = THREE.MathUtils.clamp(phi + velocityY, .18, 1.45); velocityX *= .9; velocityY *= .9; }
      const smoothing = motion.matches ? 1 : 1 - Math.exp(-dt * 5);
      target.lerp(desiredTarget, smoothing); radius = THREE.MathUtils.lerp(radius, desiredRadius, smoothing);
      camera.position.set(target.x + radius * Math.sin(phi) * Math.sin(theta), target.y + radius * Math.cos(phi), target.z + radius * Math.sin(phi) * Math.cos(theta));
      camera.lookAt(target); camera.updateMatrixWorld();
      if (!state.paused && state.activeArm === "all" && !state.selectedId && !hovered && !hoveringRegion && !dragging && !motion.matches) galaxy.rotation.y += dt * .022;
      if (!state.paused && !motion.matches) accretion.rotation.y += dt * .08;
      galaxy.updateMatrixWorld(true);
      const active = hovered || state.selectedId;
      const neighbors = new Set<string>();
      if (active) for (const { edge } of filaments) { if (edge.source === active) neighbors.add(edge.target); if (edge.target === active) neighbors.add(edge.source); }
      for (const { edge, line } of filaments) {
        const highlighted = edge.source === active || edge.target === active;
        const a = byId.get(edge.source)!, b = byId.get(edge.target)!;
        line.visible = state.showEdges && (!state.activeTier || starTier(a.star) === state.activeTier && starTier(b.star) === state.activeTier) && (state.activeArm === "all" || a.star.arm === state.activeArm || b.star.arm === state.activeArm);
        line.material.color.set(highlighted ? edgeColors[edge.relation] : "#8ba8ce");
        line.material.opacity = highlighted ? .85 : active ? .045 : .13;
      }
      const occupied: { x: number; y: number; width: number }[] = [];
      const ordered = [...nodes].sort((a, b) => Number(b.star.id === active) - Number(a.star.id === active) || Number(neighbors.has(b.star.id)) - Number(neighbors.has(a.star.id)) || b.star.magnitude - a.star.magnitude);
      for (const node of ordered) {
        const { star, group, sphere, glow, ring, label } = node;
        const linked = star.id === active || neighbors.has(star.id);
        group.visible = state.activeArm === "all" || star.arm === state.activeArm || linked || star.id === state.selectedId;
        group.visible = group.visible && (!state.activeTier || starTier(star) === state.activeTier || star.id === state.selectedId);
        const opacity = active && !linked ? .22 : 1;
        sphere.material.opacity = opacity; glow.material.opacity = opacity * (node.body === "frontier_dwarf" && !linked && radius > 75 ? .35 : .8);
        node.spikes.material.opacity = opacity * .8;
        if (!state.paused && !motion.matches) node.ornaments.rotation.y += dt * .1;
        const pulse = motion.matches || state.paused ? 1 : .8 + Math.sin(time * .002 + group.position.x) * .2;
        node.beams.scale.y = pulse;
        if (node.body === "frontier_dwarf") glow.material.opacity *= pulse;
        node.ornamentMaterials.forEach(m => { m.opacity = opacity * (node.body === "pulsar" ? .2 * pulse : .45); });
        const mastery = state.masteryMap[star.id] ?? "unexplored";
        ring.material.color.set(ringColors[mastery]);
        ring.material.opacity = opacity * (mastery === "weak" && !motion.matches && !state.paused ? .45 + Math.sin(time * .003) * .25 : .7);
        ring.quaternion.copy(galaxy.quaternion).invert().multiply(camera.quaternion);
        group.getWorldPosition(node.world); projected.copy(node.world).project(camera);
        const x = (projected.x + 1) * width / 2, y = (1 - projected.y) * height / 2;
        const isCompact = width < 768;
        const labelSpacing = isCompact ? 44 : 30;
        const labelWidth = star.shortName.length * 11 + (isCompact ? 34 : 28);
        const candidate = group.visible && projected.z > -1 && projected.z < 1 && x > 15 && x < width - labelWidth - 12 && y > (isCompact ? 110 : 175) && y < height - (isCompact ? 96 : 75) && (state.showLabels || state.activeArm !== "all" || radius < 75 || starTier(star) === 1 || linked);
        const overlaps = occupied.some(p => x < p.x + p.width && x + labelWidth > p.x && Math.abs(p.y - y) < labelSpacing);
        const visible = candidate && !overlaps;
        label.style.display = visible ? (isCompact ? "inline-flex" : "block") : "none";
        if (visible) { occupied.push({ x, y, width: labelWidth }); label.style.transform = `translate3d(${x + 12}px,${y - 11}px,0)`; label.style.opacity = active && !linked ? ".45" : "1"; label.style.borderColor = linked ? GALAXY_ARMS[star.arm].color : "transparent"; }
        label.setAttribute("aria-pressed", String(star.id === state.selectedId));
      }
      for (const decoration of decorations) {
        projected.copy(decoration.point).applyMatrix4(galaxy.matrixWorld).project(camera);
        const x = (projected.x + 1) * width / 2, y = (1 - projected.y) * height / 2;
        const isCompact = width < 768;
        const labelSpacing = isCompact ? 44 : 30;
        const visible = !state.selectedId && radius > 85 && (!decoration.arm || state.activeArm === "all" || state.activeArm === decoration.arm) && projected.z > -1 && projected.z < 1 && x > 10 && x < width - 155 && y > (isCompact ? 110 : 160) && y < height - 100 && !occupied.some(p => Math.abs(p.x - x) < 155 && Math.abs(p.y - y) < labelSpacing);
        decoration.label.style.display = visible ? (isCompact ? "inline-flex" : "block") : "none";
        if (visible) { occupied.push({ x, y, width: 175 }); decoration.label.style.transform = `translate3d(${x}px,${y}px,0)`; }
      }
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame); resize.disconnect();
      canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("pointerleave", leave); canvas.removeEventListener("wheel", wheel); canvas.removeEventListener("webglcontextlost", lost);
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
      scene.traverse(obj => { if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line || obj instanceof THREE.Sprite) { if ("geometry" in obj) geometries.add(obj.geometry); const material = obj.material; if (Array.isArray(material)) material.forEach(m => materials.add(m)); else materials.add(material); } });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); texture.dispose(); spikeTexture.dispose(); planetTexture.dispose();
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
      decorations.forEach(d => { d.label.onclick = null; d.label.remove(); });
      nodes.forEach(n => { n.label.onclick = n.label.onpointerenter = n.label.onpointerleave = null; n.label.remove(); });
    };
  }, [props.stars, props.edges]);

  return <div ref={hostRef} className="absolute inset-0 overflow-hidden">
    <div ref={labelRef} className="pointer-events-none absolute inset-0" />
    {failure && <div role="status" className="absolute inset-0 flex items-center justify-center bg-[#080e1c]/90 p-8 text-center text-slate-300">当前设备无法显示 WebGL 星河。你仍可通过上方搜索和星臂列表探索全部知识详解。</div>}
    <style jsx global>{`.galaxy-star-label{position:absolute;left:0;top:0;pointer-events:auto;border:1px solid transparent;border-radius:6px;background:rgba(6,12,26,.76);padding:4px 8px;color:#dce9fc;font-size:11px;line-height:16px;white-space:nowrap;cursor:pointer;will-change:transform;backdrop-filter:blur(4px)}.galaxy-region-label{font-size:10px;letter-spacing:.12em;color:#8194ae;background:rgba(6,12,26,.42);border-color:rgba(130,170,210,.15);padding:6px 10px}.galaxy-star-label:hover,.galaxy-star-label:focus-visible{color:white;background:#1a2b47;outline:1px solid #91c9ff}@media (max-width:767px){.galaxy-star-label{min-height:36px;display:inline-flex;align-items:center;padding:6px 11px;font-size:12px;border-radius:999px}.galaxy-region-label{min-height:36px;padding:6px 12px}}`}</style>
  </div>;
}
