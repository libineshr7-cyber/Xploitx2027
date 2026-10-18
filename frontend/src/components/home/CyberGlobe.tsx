import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface CyberGlobeProps {
  className?: string;
}

export const CyberGlobe: React.FC<CyberGlobeProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webGlSupported, setWebGlSupported] = useState<boolean>(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Check WebGL availability
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) {
      setWebGlSupported(false);
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
    camera.position.z = 240;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      renderer.setSize(canvas.clientWidth, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    } catch (e) {
      setWebGlSupported(false);
      return;
    }

    // Master Group for Parallax
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // 1. Core Wireframe Sphere
    const sphereRadius = 68;
    const sphereGeo = new THREE.IcosahedronGeometry(sphereRadius, 3);
    const wireframeGeo = new THREE.WireframeGeometry(sphereGeo);
    const wireframeMat = new THREE.LineBasicMaterial({
      color: 0x3985FF,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending
    });
    const wireframeMesh = new THREE.LineSegments(wireframeGeo, wireframeMat);
    globeGroup.add(wireframeMesh);

    // 2. Inner Glowing Core
    const innerGeo = new THREE.SphereGeometry(sphereRadius * 0.92, 24, 24);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x080A0D,
      wireframe: false
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    globeGroup.add(innerMesh);

    // 3. Global Network Nodes (Representing International Operatives)
    const nodeCoords = [
      // India / Asia
      { lat: 13.08, lon: 80.27 }, // Chennai (PEC)
      { lat: 28.61, lon: 77.20 }, // New Delhi
      { lat: 1.35, lon: 103.81 },  // Singapore
      { lat: 35.67, lon: 139.65 }, // Tokyo
      { lat: 25.20, lon: 55.27 },  // Dubai
      // Europe
      { lat: 51.50, lon: -0.12 },  // London
      { lat: 52.52, lon: 13.40 },  // Berlin
      { lat: 48.85, lon: 2.35 },   // Paris
      // Americas
      { lat: 40.71, lon: -74.00 }, // New York
      { lat: 37.77, lon: -122.41 },// San Francisco
      { lat: -23.55, lon: -46.63 },// Sao Paulo
      // Australia / Africa
      { lat: -33.86, lon: 151.20 },// Sydney
      { lat: -1.29, lon: 36.82 },  // Nairobi
    ];

    function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      const x = -(radius * Math.sin(phi) * Math.cos(theta));
      const z = radius * Math.sin(phi) * Math.sin(theta);
      const y = radius * Math.cos(phi);
      return new THREE.Vector3(x, y, z);
    }

    const nodePositions: THREE.Vector3[] = [];
    const nodeColors: number[] = [];

    nodeCoords.forEach((coord, idx) => {
      const pos = latLonToVector3(coord.lat, coord.lon, sphereRadius + 1.2);
      nodePositions.push(pos);
      // Chennai is key origin (green), others blue/red
      if (idx === 0) {
        nodeColors.push(0x36, 0xF5, 0x8B); // Emerald Green
      } else if (idx % 4 === 0) {
        nodeColors.push(0xFF, 0x40, 0x57); // Tactical Red
      } else {
        nodeColors.push(0x39, 0x85, 0xFF); // Cyan Blue
      }
    });

    const nodesGeo = new THREE.BufferGeometry();
    const posArray = new Float32Array(nodePositions.length * 3);
    const colArray = new Float32Array(nodePositions.length * 3);

    nodePositions.forEach((p, i) => {
      posArray[i * 3] = p.x;
      posArray[i * 3 + 1] = p.y;
      posArray[i * 3 + 2] = p.z;
      colArray[i * 3] = nodeColors[i * 3] / 255;
      colArray[i * 3 + 1] = nodeColors[i * 3 + 1] / 255;
      colArray[i * 3 + 2] = nodeColors[i * 3 + 2] / 255;
    });

    nodesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    nodesGeo.setAttribute('color', new THREE.BufferAttribute(colArray, 3));

    const nodesMat = new THREE.PointsMaterial({
      size: 4.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });

    const nodesMesh = new THREE.Points(nodesGeo, nodesMat);
    globeGroup.add(nodesMesh);

    // 4. Interconnecting Network Arcs (Connecting Nodes to Chennai)
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x36F58B,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending
    });

    const chennaiPos = nodePositions[0];
    const arcLinesGroup = new THREE.Group();

    nodePositions.slice(1).forEach((destPos) => {
      // Create a quadratic bezier curve arched above the sphere
      const midPoint = new THREE.Vector3().addVectors(chennaiPos, destPos).multiplyScalar(0.5);
      const distance = chennaiPos.distanceTo(destPos);
      const arcHeight = sphereRadius + distance * 0.22;
      midPoint.setLength(arcHeight);

      const curve = new THREE.QuadraticBezierCurve3(chennaiPos, midPoint, destPos);
      const points = curve.getPoints(24);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(points);
      const arcLine = new THREE.Line(arcGeo, lineMat);
      arcLinesGroup.add(arcLine);
    });

    globeGroup.add(arcLinesGroup);

    // 5. Equatorial & Orbital Data Rings
    const ringGeo1 = new THREE.RingGeometry(sphereRadius + 14, sphereRadius + 15, 64);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x36F58B,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const ringMesh1 = new THREE.Mesh(ringGeo1, ringMat1);
    ringMesh1.rotation.x = Math.PI * 0.42;
    globeGroup.add(ringMesh1);

    const ringGeo2 = new THREE.RingGeometry(sphereRadius + 22, sphereRadius + 22.8, 64);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x3985FF,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const ringMesh2 = new THREE.Mesh(ringGeo2, ringMat2);
    ringMesh2.rotation.x = -Math.PI * 0.35;
    ringMesh2.rotation.y = Math.PI * 0.2;
    globeGroup.add(ringMesh2);

    // 6. Atmospheric Ambient Particle Dust
    const particleCount = 280;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      const radius = 90 + Math.random() * 85;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      particlePositions[i] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i + 2] = radius * Math.cos(phi);
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x3985FF,
      size: 1.8,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    });
    const particleCloud = new THREE.Points(particleGeo, particleMat);
    scene.add(particleCloud);

    // Mouse Interaction / Parallax
    let targetRotationX = 0.2;
    let targetRotationY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      mouseX = x * 0.45;
      mouseY = y * 0.35;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Resize Handler
    const handleResize = () => {
      if (!canvas || !containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (!prefersReducedMotion) {
        // Continuous slow rotation
        globeGroup.rotation.y += delta * 0.18;
        ringMesh1.rotation.z += delta * 0.08;
        ringMesh2.rotation.z -= delta * 0.06;
        particleCloud.rotation.y -= delta * 0.04;
      }

      // Smooth mouse parallax damping
      targetRotationX += (mouseY - targetRotationX) * 0.04;
      targetRotationY += (mouseX - targetRotationY) * 0.04;

      globeGroup.rotation.x = 0.15 + targetRotationX * 0.6;
      camera.position.x += (targetRotationY * 30 - camera.position.x) * 0.05;
      camera.position.y += (-targetRotationX * 25 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      sphereGeo.dispose();
      wireframeGeo.dispose();
      wireframeMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      nodesGeo.dispose();
      nodesMat.dispose();
      lineMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    };
  }, []);

  if (!webGlSupported) {
    // Graceful CSS-only fallback when WebGL is unavailable
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <div className="relative w-72 h-72 rounded-full border border-[#3985FF]/20 radar-sweep flex items-center justify-center">
          <div className="w-56 h-56 rounded-full border border-[#36F58B]/30 flex items-center justify-center">
            <div className="w-40 h-40 rounded-full border border-[#3985FF]/40 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-[#36F58B] shadow-[0_0_15px_#36F58B] animate-ping" />
            </div>
          </div>
          <span className="absolute bottom-4 font-mono text-[10px] tracking-widest text-[#3985FF]/70">
            [SYS_RADAR_ACTIVE]
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D Global CTF Cyber Network Sphere"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="pointer-events-none absolute bottom-2 right-4 font-mono text-[11px] text-[#8C9BB0]/60 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#36F58B] animate-pulse" />
        <span>3D_GLOBAL_MATRIX // LIVE ROTATION</span>
      </div>
    </div>
  );
};
