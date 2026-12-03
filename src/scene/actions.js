import * as THREE from "three";

const PARTICLE_COUNT = 36;
const PARTICLE_SPEED = 3.2;
const PARTICLE_LIFE_S = 1.1;
const GRAVITY = -6;
const SPIN_MS = 700;
const NOISE_NOTES_HZ = [523.25, 659.25, 783.99]; // C5 E5 G5

let audio;

/**
 * Command factory. The `cube` object a click script sees. Every method acts on the clicked cube.
 *
 * Args:
 *     mesh (object): Scene.svelte's mesh entry {group, materials, spin}
 *     scene (THREE.Scene): Where particles are added
 *     particles (object[]): Live particle list, stepped by stepParticles
 *
 * Returns:
 *     {emitParticles(count?), sleep(seconds), makeNoise(), spin(turns?)}
 */
export function cubeApi(mesh, scene, particles) {
  return {
    emitParticles(count = PARTICLE_COUNT) {
      const color = mesh.materials[0].color.clone();
      const geometry = new THREE.SphereGeometry(0.05, 8, 8);
      for (let i = 0; i < count; i++) {
        const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, transparent: true });
        const dot = new THREE.Mesh(geometry, material);
        dot.position.copy(mesh.group.position);
        const dir = new THREE.Vector3().randomDirection();
        dir.y = Math.abs(dir.y);
        particles.push({ dot, velocity: dir.multiplyScalar(PARTICLE_SPEED * (0.5 + Math.random() / 2)), age: 0 });
        scene.add(dot);
      }
    },
    sleep(seconds) {
      return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    },
    makeNoise() {
      audio ||= new AudioContext();
      const now = audio.currentTime;
      NOISE_NOTES_HZ.forEach((hz, i) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = "triangle";
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.25, now + i * 0.08 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.5);
        osc.connect(gain).connect(audio.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.55);
      });
    },
    spin(turns = 1) {
      mesh.spin = { angle: turns * Math.PI * 2, ms: SPIN_MS, until: performance.now() + SPIN_MS };
    },
  };
}

/**
 * Command (moves and removes particle meshes in the scene). Advances particles by dt seconds.
 */
export function stepParticles(particles, scene, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.velocity.y += GRAVITY * dt;
    p.dot.position.addScaledVector(p.velocity, dt);
    p.dot.material.opacity = Math.max(0, 1 - p.age / PARTICLE_LIFE_S);
    if (p.age >= PARTICLE_LIFE_S) {
      scene.remove(p.dot);
      p.dot.material.dispose();
      particles.splice(i, 1);
    }
  }
}
