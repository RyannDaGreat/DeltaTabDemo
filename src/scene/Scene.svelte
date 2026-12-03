<!--
  Scene: three.js view of parsed dtab. Every change of `data` tweens the cubes from what is on screen
  to the new target over durationMs. Clicking a cube runs its `click` text as JavaScript with `cube` bound.
-->
<script>
  import { onMount } from "svelte";
  import * as THREE from "three";
  import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
  import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
  import { sceneFromData, blendCubes, easeInOut } from "./state.js";
  import { diceMaterials } from "./dice.js";
  import { cubeApi, stepParticles } from "./actions.js";

  let { data = null, durationMs = 500, active = true } = $props();

  const HDR_FILES = {
    studio: "studio_small_09_1k.hdr",
    sky: "kloofendal_48d_partly_cloudy_puresky_1k.hdr",
    night: "moonless_golf_1k.hdr",
  };
  const CAMERA_POSITION = [3.4, 2.5, 5.2]; // up and to the right, so three faces of a cube show
  const BACKGROUND_INTENSITY = { studio: 0.08, sky: 0.9, night: 1.6 }; // studio stays dark to match the page
  const CAMERA_FOV = 34;
  const BACKGROUND_BLUR = 0.35;
  const ROUNDING = 0.09; // dice corner radius, in cube widths
  const ROUNDING_SEGMENTS = 5;

  let host;
  let errors = $state([]);
  let actionError = $state("");
  let target = { cubes: [], background: "studio" };
  let from = [];
  let shown = [];
  let startTime = 0;
  let setBackground;

  $effect(() => {
    const scene = sceneFromData(data);
    errors = scene.errors;
    from = shown;
    target = scene;
    startTime = performance.now();
    setBackground?.(scene.background);
  });

  onMount(() => {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.toneMapping = THREE.NeutralToneMapping;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
    camera.position.set(...CAMERA_POSITION);
    camera.lookAt(0, 0, 0);
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(3, 6, 4);
    scene.add(sun);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const loader = new RGBELoader();
    const envCache = {};
    let wantedBackground = "studio";
    setBackground = (name) => {
      wantedBackground = name;
      if (envCache[name]) return applyEnv(name);
      loader.load(import.meta.env.BASE_URL + "hdr/" + HDR_FILES[name], (hdr) => {
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        envCache[name] = { background: hdr, env: pmrem.fromEquirectangular(hdr).texture };
        applyEnv(wantedBackground);
      });
    };
    function applyEnv(name) {
      if (name !== wantedBackground || !envCache[name]) return;
      scene.background = envCache[name].background;
      scene.environment = envCache[name].env;
      scene.backgroundBlurriness = BACKGROUND_BLUR;
      scene.backgroundIntensity = BACKGROUND_INTENSITY[name];
    }
    setBackground(target.background);

    const geometry = new RoundedBoxGeometry(1, 1, 1, ROUNDING_SEGMENTS, ROUNDING);
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const meshes = new Map(); // name -> {group, solid, wire, materials, lineMaterial, spin}
    const particles = [];

    function meshFor(name) {
      if (meshes.has(name)) return meshes.get(name);
      const materials = diceMaterials();
      const solid = new THREE.Mesh(geometry, materials);
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });
      const wire = new THREE.LineSegments(edges, lineMaterial);
      const group = new THREE.Group();
      group.add(solid, wire);
      group.userData.name = name;
      scene.add(group);
      const entry = { group, solid, wire, materials, lineMaterial, spin: { angle: 0, until: 0 } };
      meshes.set(name, entry);
      return entry;
    }

    function apply(cubes, now) {
      const alive = new Set(cubes.map((c) => c.name));
      for (const [name, m] of meshes) if (!alive.has(name)) (scene.remove(m.group), meshes.delete(name));
      for (const c of cubes) {
        const m = meshFor(c.name);
        m.group.position.set(...c.position);
        const spin = now < m.spin.until ? m.spin.angle * (1 - (m.spin.until - now) / m.spin.ms) : 0;
        m.group.rotation.set(...c.rotation.map(THREE.MathUtils.degToRad));
        m.group.rotateY(spin);
        m.group.scale.set(...c.size.map((s) => Math.max(s, 1e-4)));
        for (const mat of m.materials) mat.color.set(c.color);
        m.lineMaterial.color.set(c.color);
        m.solid.visible = !c.wireframe;
        m.wire.visible = c.wireframe;
      }
    }

    const raycaster = new THREE.Raycaster();
    async function onPointerDown(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects([...meshes.values()].map((m) => m.solid))[0];
      if (!hit) return;
      const name = hit.object.parent.userData.name;
      const cube = target.cubes.find((c) => c.name === name);
      if (!cube?.click) return;
      actionError = "";
      try {
        const run = new (Object.getPrototypeOf(async function () {}).constructor)("cube", cube.click);
        await run(cubeApi(meshes.get(name), scene, particles));
      } catch (e) {
        actionError = `${name}.click: ${e.message}`;
        console.error(e);
      }
    }
    renderer.domElement.addEventListener("pointerdown", onPointerDown);

    const resize = new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    resize.observe(host);

    let lastNow = performance.now();
    renderer.setAnimationLoop(() => {
      if (!active) return; // hidden: skip the frame entirely
      const now = performance.now();
      const t = easeInOut((now - startTime) / durationMs);
      shown = blendCubes(from, target.cubes, t);
      apply(shown, now);
      stepParticles(particles, scene, (now - lastNow) / 1000);
      lastNow = now;
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      resize.disconnect();
      renderer.dispose();
      host.removeChild(renderer.domElement);
      setBackground = undefined;
    };
  });
</script>

<div class="scene" bind:this={host}>
  {#if errors.length || actionError}
    <div class="errors glass">
      {#each [...errors, ...(actionError ? [actionError] : [])] as error}<div>{error}</div>{/each}
    </div>
  {/if}
</div>

<style>
  .scene {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }
  .scene :global(canvas) {
    display: block;
  }
  .errors {
    position: absolute;
    left: var(--space-m);
    bottom: var(--space-m);
    padding: var(--space-s) var(--space-m);
    color: var(--error);
    font-family: var(--font-mono);
    font-size: var(--small-font-size);
  }
</style>
