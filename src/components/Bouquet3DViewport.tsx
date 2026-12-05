import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BouquetMetrics } from '../utils/bloomSequence';
import { createBouquetScene } from '../three/bouquetScene';
import { BouquetCanvas } from './BouquetCanvas';

interface Bouquet3DViewportProps {
  metrics: BouquetMetrics;
  isPlaying: boolean;
  selectedFlowerId: string | null;
  onSelectFlower: (id: string) => void;
  forgiven?: boolean;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Bouquet3DViewport: React.FC<Bouquet3DViewportProps> = ({
  metrics,
  isPlaying,
  selectedFlowerId,
  onSelectFlower,
  forgiven = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const selectedFlowerRef = useRef(selectedFlowerId);
  selectedFlowerRef.current = selectedFlowerId;

  const onSelectFlowerRef = useRef(onSelectFlower);
  onSelectFlowerRef.current = onSelectFlower;

  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x140b0e, 0);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    canvas.setAttribute(
      'aria-label',
      'Interactive 3D bouquet of blooming white lilies and realistic layered roses for Nidhi',
    );
    container.innerHTML = '';
    container.appendChild(canvas);

    const bouquetHandle = createBouquetScene(renderer, isSoftwareGl);
    const { scene, camera, interactables, updateFromMetrics } = bouquetHandle;

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0.16, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.8;
    controls.maxDistance = 7.4;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.update();

    const syncSize = () => {
      const width = Math.max(240, container.clientWidth);
      const height = Math.max(240, container.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    syncSize();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let elapsedSec = 0;
    let lastPerfTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const drawCurrentFrame = () => {
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - lastPerfTime) / 1000));
      lastPerfTime = now;
      if (!isSoftwareGl || isPlayingRef.current) {
        elapsedSec += dt;
      }

      controls.update();
      updateFromMetrics(metricsRef.current, selectedFlowerRef.current, elapsedSec);
      renderer.render(scene, camera);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        drawCurrentFrame();
        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || !isSoftwareGl || isPlayingRef.current)) {
            if (isSoftwareGl && isPlayingRef.current) {
              requestRender();
            } else if (!isSoftwareGl) {
              requestRender();
            } else if (renderDirty) {
              requestRender();
            }
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    requestRenderRef.current = requestRender;
    requestRender();

    // Raycasting for clicking 3D roses and lilies
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return;

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const flowerId = hits[0].object.userData?.flowerId;
        if (typeof flowerId === 'string') {
          onSelectFlowerRef.current(flowerId);
          requestRender();
        }
      }
    };

    let lastHoverCheck = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const handleControlsChange = () => {
      requestRender();
    };

    const handleResize = () => {
      syncSize();
      requestRender();
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };

    const handleContextRestored = () => {
      setWebglUnavailable(false);
      requestRender();
    };

    controls.addEventListener('change', handleControlsChange);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver?.disconnect();
      controls.removeEventListener('change', handleControlsChange);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      bouquetHandle.dispose();
      renderer.dispose();
      requestRenderRef.current = null;
    };
  }, []);

  // Trigger render whenever metrics, playing state, or selected flower updates
  useEffect(() => {
    requestRenderRef.current?.();
  }, [metrics, isPlaying, selectedFlowerId]);

  if (webglUnavailable) {
    return (
      <BouquetCanvas
        metrics={metrics}
        selectedFlowerId={selectedFlowerId}
        onSelectFlower={onSelectFlower}
        forgiven={forgiven}
      />
    );
  }

  return (
    <div
      data-testid="bouquet-stage"
      data-stage={metrics.stage}
      data-engine="threejs"
      className="relative flex flex-col items-center justify-center w-full max-w-[560px] mx-auto select-none"
    >
      {/* Subtle warm radial background halo behind 3D canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full blur-3xl transition-opacity duration-700"
        style={{
          opacity: 0.28 + metrics.glowIntensity * 0.38 + (forgiven ? 0.18 : 0),
          background:
            'radial-gradient(circle at 50% 45%, rgba(232,146,162,0.32), rgba(184,41,74,0.14) 50%, transparent 74%)',
        }}
      />

      {/* Dedicated isolated WebGL mount container */}
      <div
        ref={mountRef}
        className="relative w-full h-[340px] sm:h-[430px] lg:h-[520px] cursor-grab active:cursor-grabbing"
      />

      <p className="mt-1 text-center text-[11px] tracking-wide text-[#BFAAB0]">
        Drag to rotate 3D bouquet · Tap any rose or lily
      </p>
    </div>
  );
};
