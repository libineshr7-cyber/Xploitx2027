/**
 * XPLOITX 2027 — 3D Cyber Arena Core Centerpiece
 * Procedural Three.js Titanium X-Monolith & Kinetic Gimbal Arena
 * Light, fast (60fps), zero external model downloads, 100% offline-ready
 */

(function () {
  'use strict';

  function initCyberCore() {
    const container = document.getElementById('cyber-core-canvas-container');
    if (!container) return;

    // Check if Three.js is loaded
    if (typeof THREE === 'undefined') {
      console.warn('Three.js not loaded, skipping 3D core initialization.');
      return;
    }

    const width = container.clientWidth || 550;
    const height = container.clientHeight || 550;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 8.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Root Assembly Group
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // 1. Lighting System (Obsidian & Electric Lime)
    const ambientLight = new THREE.AmbientLight(0x0e141a, 2.5);
    scene.add(ambientLight);

    // Key Light - Electric Lime (#B8FF36)
    const limeLight = new THREE.PointLight(0xB8FF36, 4.5, 25);
    limeLight.position.set(4, 5, 4);
    scene.add(limeLight);

    // Fill Light - Subtle Cyan/Electric Blue (#287BFF)
    const blueLight = new THREE.PointLight(0x287BFF, 3.2, 25);
    blueLight.position.set(-5, -4, 3);
    scene.add(blueLight);

    // Rim Light - Ice White (#F4F6F8)
    const rimLight = new THREE.DirectionalLight(0xF4F6F8, 2.0);
    rimLight.position.set(0, 6, -5);
    scene.add(rimLight);

    // 2. Central Dimensional Titanium "X" Monolith
    const xGroup = new THREE.Group();

    // Metallic Titanium Material
    const titaniumMaterial = new THREE.MeshStandardMaterial({
      color: 0x181F26,
      metalness: 0.92,
      roughness: 0.22,
      wireframe: false
    });

    // Electric Lime Emissive Accent Material
    const limeEmissiveMaterial = new THREE.MeshStandardMaterial({
      color: 0xB8FF36,
      emissive: 0xB8FF36,
      emissiveIntensity: 0.6,
      metalness: 0.5,
      roughness: 0.2
    });

    // Cross bars forming the "X"
    const barGeo = new THREE.BoxGeometry(0.55, 3.8, 0.55);
    
    // Diagonal 1
    const bar1 = new THREE.Mesh(barGeo, titaniumMaterial);
    bar1.rotation.z = Math.PI / 4;
    xGroup.add(bar1);

    // Diagonal 2
    const bar2 = new THREE.Mesh(barGeo, titaniumMaterial);
    bar2.rotation.z = -Math.PI / 4;
    xGroup.add(bar2);

    // Central Core Prism (Inner Glowing Octahedron)
    const coreOctaGeo = new THREE.OctahedronGeometry(0.72, 0);
    const coreOcta = new THREE.Mesh(coreOctaGeo, limeEmissiveMaterial);
    xGroup.add(coreOcta);

    // Corner Bevel Caps on the "X"
    const capGeo = new THREE.BoxGeometry(0.65, 0.2, 0.65);
    const capOffsets = [
      { x: 1.34, y: 1.34, r: Math.PI / 4 },
      { x: -1.34, y: -1.34, r: Math.PI / 4 },
      { x: 1.34, y: -1.34, r: -Math.PI / 4 },
      { x: -1.34, y: 1.34, r: -Math.PI / 4 }
    ];
    capOffsets.forEach(pos => {
      const cap = new THREE.Mesh(capGeo, limeEmissiveMaterial);
      cap.position.set(pos.x, pos.y, 0);
      cap.rotation.z = pos.r;
      xGroup.add(cap);
    });

    coreGroup.add(xGroup);

    // 3. Kinetic Gimbal Arena Rings (Outer Orbital Cages)
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: 0x222B35,
      metalness: 0.88,
      roughness: 0.35,
      wireframe: false
    });

    // Ring 1 (Torus)
    const ring1Geo = new THREE.TorusGeometry(2.4, 0.04, 16, 80);
    const ring1 = new THREE.Mesh(ring1Geo, ringMaterial);
    coreGroup.add(ring1);

    // Ring 2 (Torus with segmented teeth)
    const ring2Geo = new THREE.TorusGeometry(3.0, 0.035, 16, 90);
    const ring2 = new THREE.Mesh(ring2Geo, ringMaterial);
    ring2.rotation.x = Math.PI / 3;
    coreGroup.add(ring2);

    // Ring 3 (Outer Thin Ring with Lime Accents)
    const ring3Geo = new THREE.TorusGeometry(3.6, 0.025, 16, 100);
    const ring3 = new THREE.Mesh(ring3Geo, ringMaterial);
    ring3.rotation.y = Math.PI / 4;
    coreGroup.add(ring3);

    // Orbiting Satellite Node Nodes
    const nodeGroup = new THREE.Group();
    const nodeGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, limeEmissiveMaterial);
      node.position.set(Math.cos(angle) * 3.0, Math.sin(angle) * 3.0, 0);
      nodeGroup.add(node);
    }
    ring2.add(nodeGroup);

    // 4. Floating Cyber Particle Aura
    const particleCount = 180;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const colorLime = new THREE.Color(0xB8FF36);
    const colorWhite = new THREE.Color(0xF4F6F8);
    const colorBlue = new THREE.Color(0x287BFF);

    for (let i = 0; i < particleCount; i++) {
      const radius = 2.2 + Math.random() * 3.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;

      positions[i * 3] = radius * Math.cos(theta) * Math.cos(phi);
      positions[i * 3 + 1] = radius * Math.sin(phi);
      positions[i * 3 + 2] = radius * Math.sin(theta) * Math.cos(phi);

      const r = Math.random();
      const pColor = r > 0.6 ? colorLime : (r > 0.3 ? colorWhite : colorBlue);
      colors[i * 3] = pColor.r;
      colors[i * 3 + 1] = pColor.g;
      colors[i * 3 + 2] = pColor.b;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    coreGroup.add(particles);

    // 5. Mouse Parallax & Interaction
    let targetRotX = 0;
    let targetRotY = 0;
    let isVisible = true;

    function onMouseMove(e) {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetRotY = x * 0.45;
      targetRotX = -y * 0.35;
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true });

    // Intersection Observer to stop rendering when scrolled out of view
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        isVisible = entry.isIntersecting;
      });
    }, { threshold: 0.05 });
    observer.observe(container);

    // 6. Responsive Resize Handling
    function onResize() {
      if (!container) return;
      const w = container.clientWidth || 550;
      const h = container.clientHeight || 550;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize, { passive: true });

    // 7. Animation Loop (Silky 60fps)
    let clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      if (!isVisible) return;

      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Continuous Slow Rotation
      xGroup.rotation.y += 0.45 * delta;
      xGroup.rotation.x = Math.sin(elapsed * 0.6) * 0.15;
      coreOcta.rotation.y -= 1.2 * delta;
      coreOcta.rotation.z += 0.8 * delta;

      // Gimbal Rings Multi-Axis Kinetic Motion
      ring1.rotation.z += 0.35 * delta;
      ring2.rotation.y += 0.4 * delta;
      ring3.rotation.x -= 0.25 * delta;

      // Particle Field Gentle Drift
      particles.rotation.y = elapsed * 0.05;

      // Smooth Mouse Parallax Lerp
      coreGroup.rotation.y += (targetRotY - coreGroup.rotation.y) * 0.05;
      coreGroup.rotation.x += (targetRotX - coreGroup.rotation.x) * 0.05;

      // Gentle floating levitation
      coreGroup.position.y = Math.sin(elapsed * 1.2) * 0.12;

      renderer.render(scene, camera);
    }

    animate();
  }

  // Self-initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCyberCore);
  } else {
    initCyberCore();
  }
})();
