"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const MODEL = "/characters/xiaomei/home-neo-chinese-v2.glb";

function subscribeMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function motionAllowed() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const STILL = "/characters/xiaomei/home-neo-chinese-v1.webp";

/** 减少动效时不装 WebGL，首屏继续用静帧。 */
export function HomeFigureStage() {
  const allow = useSyncExternalStore(subscribeMotion, motionAllowed, () => false);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!allow) return;
    const root = rootRef.current;
    const canvas = root?.querySelector("canvas");
    if (!root || !canvas) return;

    let disposed = false;
    let cleanup = () => {};

    const boot = async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
        const { MeshoptDecoder } = await import("meshoptimizer");
        if (disposed) return;
        await MeshoptDecoder.ready;
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        });
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.AgXToneMapping;
        renderer.toneMappingExposure = 1.32;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
        const controls = new OrbitControls(camera, canvas);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.enablePan = false;
        controls.enableZoom = false;
        controls.rotateSpeed = 0.85;
        canvas.style.touchAction = "pan-y";

        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.add(new THREE.Mesh(
          new THREE.BoxGeometry(12, 9, 12),
          new THREE.MeshBasicMaterial({ color: 0x16141c, side: THREE.BackSide })
        ));
        const ceilingWarmPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(6, 4),
          new THREE.MeshBasicMaterial({ color: 0xf2d7b6 })
        );
        ceilingWarmPanel.position.set(0.6, 4.2, 2.0);
        ceilingWarmPanel.rotation.x = 1.35;
        const backCoolPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(8, 5),
          new THREE.MeshBasicMaterial({ color: 0x8fb4d8 })
        );
        backCoolPanel.position.set(0, 2.2, -5.5);
        envScene.add(ceilingWarmPanel, backCoolPanel);
        const environment = pmrem.fromScene(envScene, 0.03).texture;
        scene.environment = environment;
        scene.environmentIntensity = 0.4;

        const key = new THREE.DirectionalLight(0xffe8d2, 0.95);
        key.position.set(1.45, 3.55, 3.85);
        const fill = new THREE.DirectionalLight(0xd5e2f4, 0.28);
        fill.position.set(-2.9, 1.7, 2.1);
        const rim = new THREE.DirectionalLight(0x9ec4ff, 0.58);
        rim.position.set(-0.85, 2.5, -3.7);
        const bounce = new THREE.DirectionalLight(0xffe8dc, 0.16);
        bounce.position.set(0.15, -1.6, 1.6);
        scene.add(key, fill, rim, bounce, new THREE.HemisphereLight(0xf0e4d6, 0x121018, 0.38));

        const shadowCanvas = document.createElement("canvas");
        shadowCanvas.width = 64;
        shadowCanvas.height = 64;
        const shadowContext = shadowCanvas.getContext("2d");
        if (shadowContext) {
          const gradient = shadowContext.createRadialGradient(32, 32, 2, 32, 32, 32);
          gradient.addColorStop(0, "rgba(0,0,0,0.38)");
          gradient.addColorStop(1, "rgba(0,0,0,0)");
          shadowContext.fillStyle = gradient;
          shadowContext.fillRect(0, 0, 64, 64);
        }
        const shadowMap = new THREE.CanvasTexture(shadowCanvas);
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })
        );
        shadow.rotation.x = -Math.PI / 2;
        scene.add(shadow);

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const gltf = await loader.loadAsync(MODEL);
        if (disposed) return;
        const model = gltf.scene;
        model.traverse((node) => {
          const material = (node as { material?: unknown }).material;
          const list = Array.isArray(material) ? material : material ? [material] : [];
          for (const item of list) {
            if (item && typeof item === "object" && "envMapIntensity" in item) {
              (item as { envMapIntensity: number }).envMapIntensity = 0.4;
            }
          }
        });
        scene.add(model);

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const homeTarget = new THREE.Vector3(center.x, box.min.y + size.y * 0.52, center.z);
        const distance = size.y * 2.28;
        const homePosition = new THREE.Vector3(homeTarget.x, homeTarget.y + size.y * 0.02, homeTarget.z + distance);
        camera.position.copy(homePosition);
        controls.target.copy(homeTarget);
        controls.minPolarAngle = Math.PI / 2 - 0.32;
        controls.maxPolarAngle = Math.PI / 2 + 0.2;
        controls.update();

        shadow.position.set(center.x, box.min.y + 0.004, center.z);
        shadow.scale.set(Math.max(size.x, size.z) * 1.35, Math.max(size.x, size.z) * 0.72, 1);

        const fit = () => {
          const width = root.clientWidth;
          const height = root.clientHeight;
          if (width < 2 || height < 2) return;
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 500 ? 1.5 : 2));
          renderer.setSize(width, height, false);
        };
        fit();
        const observer = new ResizeObserver(fit);
        observer.observe(root);

        let looping = false;
        let dragging = false;
        let told = false;
        let reset: { from: typeof homePosition; fromTarget: typeof homeTarget; started: number } | null = null;

        const paint = () => {
          if (reset) {
            const t = Math.min(1, (performance.now() - reset.started) / 480);
            const eased = 1 - (1 - t) ** 3;
            camera.position.lerpVectors(reset.from, homePosition, eased);
            controls.target.lerpVectors(reset.fromTarget, homeTarget, eased);
            if (t >= 1) reset = null;
          }
          const changed = controls.update();
          renderer.render(scene, camera);
          const turn = Math.abs(controls.getAzimuthalAngle());
          root.dataset.azimuth = controls.getAzimuthalAngle().toFixed(3);
          if (!told && turn > 0.08) {
            told = true;
            setMoved(true);
          }
          if (!changed && !reset && !dragging) {
            renderer.setAnimationLoop(null);
            looping = false;
          }
        };
        const startLoop = () => {
          if (looping || disposed) return;
          looping = true;
          renderer.setAnimationLoop(paint);
        };
        paint();

        controls.addEventListener("start", () => {
          dragging = true;
          startLoop();
        });
        controls.addEventListener("end", () => {
          dragging = false;
          startLoop();
        });
        const onLost = (event: Event) => {
          event.preventDefault();
          setReady(false);
          renderer.setAnimationLoop(null);
        };
        canvas.addEventListener("webglcontextlost", onLost);

        const onHide = () => {
          if (document.hidden) {
            renderer.setAnimationLoop(null);
            looping = false;
            return;
          }
          startLoop();
        };
        document.addEventListener("visibilitychange", onHide);

        resetRef.current = () => {
          reset = {
            from: camera.position.clone(),
            fromTarget: controls.target.clone(),
            started: performance.now(),
          };
          setMoved(false);
          startLoop();
        };
        setReady(true);

        cleanup = () => {
          renderer.setAnimationLoop(null);
          controls.dispose();
          observer.disconnect();
          canvas.removeEventListener("webglcontextlost", onLost);
          document.removeEventListener("visibilitychange", onHide);
          scene.traverse((node) => {
            const mesh = node as { geometry?: { dispose: () => void }; material?: unknown };
            mesh.geometry?.dispose();
            const material = mesh.material;
            const list = Array.isArray(material) ? material : material ? [material] : [];
            for (const item of list) {
              const textured = item as {
                dispose: () => void;
                map?: { dispose: () => void } | null;
                normalMap?: { dispose: () => void } | null;
                roughnessMap?: { dispose: () => void } | null;
                metalnessMap?: { dispose: () => void } | null;
                emissiveMap?: { dispose: () => void } | null;
              };
              textured.map?.dispose();
              textured.normalMap?.dispose();
              textured.roughnessMap?.dispose();
              textured.metalnessMap?.dispose();
              textured.emissiveMap?.dispose();
              textured.dispose();
            }
          });
          envScene.traverse((node) => {
            const mesh = node as { geometry?: { dispose: () => void }; material?: { dispose?: () => void } };
            mesh.geometry?.dispose();
            mesh.material?.dispose?.();
          });
          environment.dispose();
          shadowMap.dispose();
          pmrem.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        };
      } catch {
        if (!disposed) setReady(false);
      }
    };

    void boot();
    return () => {
      disposed = true;
      resetRef.current = null;
      cleanup();
    };
  }, [allow]);

  return (
    <div className="group relative w-fit max-w-full">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={STILL}
        alt={ready ? "" : "小莓"}
        aria-hidden={ready}
        width={1920}
        height={2560}
        decoding="async"
        fetchPriority="high"
        className={`portrait-still h-auto max-h-64 w-auto min-w-0 max-w-full object-contain sm:max-h-72 lg:max-h-[52vh] lg:w-full lg:max-w-full ${ready ? "invisible" : ""}`}
      />
      {allow ? (
    <div ref={rootRef} className="absolute inset-0" data-figure-stage={ready ? "ready" : "loading"} data-azimuth="0">
      <canvas
        className={`h-full w-full bg-transparent transition-opacity duration-300 ${ready ? "cursor-grab opacity-100 active:cursor-grabbing" : "pointer-events-none opacity-0"}`}
        aria-label="小莓手办，拖动可旋转"
        onDoubleClick={() => resetRef.current?.()}
      />
      <p className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[11px] text-lab-ink-tertiary/80 sm:opacity-0 sm:group-hover:opacity-100">
        拖动旋转
      </p>
      {moved ? (
        <button
          type="button"
          aria-label="转回正面"
          onClick={() => resetRef.current?.()}
          className="absolute top-1 right-1 inline-flex size-11 items-center justify-center rounded-full text-lab-ink-subtle/80 outline-none hover:text-lab-ink focus-visible:ring-2 focus-visible:ring-lab-primary"
        >
          <RotateCcw className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
      ) : null}
    </div>
  );
}
