// @ts-nocheck
// 3D car explorer (home #car and /rules-2026/#car).
// Ported from the original <script type="module"> in index.html. The old module drew this scene
// and the Active Aero wind tunnel together; ia.md moves the wind tunnel to /rules-2026/ only, so
// the two scenes are now separate modules (aero3d.ts) that share one GLB download (threeLoader.ts).
// The car-scene logic itself is unchanged, including the reduced-motion fix: the render loop keeps
// running and only time-based motion is frozen / the camera snaps instead of easing.
import { loadThree, loadGltfOnce, trackVisibility } from './threeLoader';

export async function initCar3D(carHost) {
    if (!carHost) return;
    const modelStatus = carHost.querySelector('[data-model-status]');
    const setStatus = (text, warn = false) => {
        if (!modelStatus) return;
        modelStatus.hidden = !text;
        modelStatus.textContent = text;
        modelStatus.classList.toggle('text-amber-300', warn);
    };
    setStatus('กำลังโหลดโมเดลรถ 3D...');

    let THREE;
    try {
        ({ THREE } = await loadThree());
    } catch (error) {
        setStatus('โหลดโมเดลไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง', true);
        console.error('Unable to load three.js:', error);
        return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const visibility = trackVisibility(carHost);

    const carScene = new THREE.Scene();
    const carCamera = new THREE.PerspectiveCamera(31, 1, 0.1, 60);
    const carRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    carRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    carRenderer.outputColorSpace = THREE.SRGBColorSpace;
    carRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    carRenderer.toneMappingExposure = 1.2;
    carRenderer.setClearColor(0x080b10, 0);
    carRenderer.domElement.setAttribute('aria-hidden', 'true');
    Object.assign(carRenderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', cursor: 'grab' });
    carHost.prepend(carRenderer.domElement);

    carScene.add(new THREE.HemisphereLight(0xc9ecff, 0x10131b, 2.3));
    const carKeyLight = new THREE.DirectionalLight(0xffffff, 3.4);
    carKeyLight.position.set(3, 7, 5);
    carScene.add(carKeyLight);
    const carRimLight = new THREE.PointLight(0x24cfff, 22, 14);
    carRimLight.position.set(-2.5, 2.8, -2.2);
    carScene.add(carRimLight);
    const carFillLight = new THREE.PointLight(0xf0222b, 10, 10);
    carFillLight.position.set(2.2, 1.8, 3.5);
    carScene.add(carFillLight);

    const displayFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 22),
        new THREE.MeshStandardMaterial({ color: 0x0a0d13, metalness: 0.18, roughness: 0.85 })
    );
    displayFloor.rotation.x = -Math.PI / 2;
    displayFloor.position.y = 0.02;
    carScene.add(displayFloor);
    const carGrid = new THREE.GridHelper(18, 36, 0x214152, 0x172632);
    carGrid.position.y = 0.035;
    carGrid.material.transparent = true;
    carGrid.material.opacity = 0.32;
    carScene.add(carGrid);

    const displayCar = new THREE.Group();
    displayCar.rotation.y = -0.08;
    carScene.add(displayCar);
    const displayParts = {};
    displayParts.model = displayCar;

    const partViews = {
        'front-wing': { target: new THREE.Vector3(2.0, 0.52, 0), offset: new THREE.Vector3(1.45, 0.88, 2.65) },
        halo: { target: new THREE.Vector3(0.15, 1.16, 0), offset: new THREE.Vector3(1.25, 1.05, 2.8) },
        sidepod: { target: new THREE.Vector3(-0.05, 0.58, 0.46), offset: new THREE.Vector3(1.35, 0.82, 2.9) },
        engine: { target: new THREE.Vector3(-0.55, 0.78, 0), offset: new THREE.Vector3(1.15, 0.92, 2.7) },
        'rear-wing': { target: new THREE.Vector3(-1.82, 0.88, 0), offset: new THREE.Vector3(1.25, 0.92, 2.75) }
    };
    const hotspotAnchors = {
        'front-wing': new THREE.Vector3(2.22, 0.52, 0),
        halo: new THREE.Vector3(0.15, 1.5, 0),
        sidepod: new THREE.Vector3(-0.02, 0.62, 0.83),
        engine: new THREE.Vector3(-0.57, 0.95, 0.16),
        'rear-wing': new THREE.Vector3(-1.83, 1.12, 0)
    };

    let focusedPart = window.currentSelectedCarPart || null;
    let targetCameraPosition = new THREE.Vector3(4.8, 2.8, 6.3);
    let targetCameraLookAt = new THREE.Vector3(0, 0.65, 0);
    const currentCameraLookAt = targetCameraLookAt.clone();
    const focusLight = new THREE.PointLight(0xff3342, 0, 4.5);
    carScene.add(focusLight);
    let modelLoaded = false;

    const updateCarFocus = (key) => {
        focusedPart = partViews[key] ? key : null;
        const view = focusedPart ? partViews[focusedPart] : null;
        const target = view ? view.target.clone() : new THREE.Vector3(0, 0.65, 0);
        const offset = view ? view.offset.clone() : new THREE.Vector3(4.8, 2.15, 6.3);
        const aspectScale = carCamera.aspect < 1.35 ? 1.35 / carCamera.aspect : 1;
        if (view) offset.multiplyScalar(Math.max(1, aspectScale * 0.72));
        else offset.multiplyScalar(Math.max(0.76, aspectScale * 0.58));
        const rotatedTarget = target.applyAxisAngle(new THREE.Vector3(0, 1, 0), displayCar.rotation.y);
        targetCameraLookAt.copy(rotatedTarget);
        targetCameraPosition.copy(rotatedTarget).add(offset);
        focusLight.position.copy(rotatedTarget).add(new THREE.Vector3(0.25, 1.1, 1.35));
        focusLight.intensity = focusedPart ? 8 : 0;
        carHost.querySelectorAll('.car-part-btn').forEach((button) => {
            button.classList.toggle('ring-2', button.dataset.carPart === focusedPart);
            button.classList.toggle('ring-white', button.dataset.carPart === focusedPart);
            button.classList.toggle('scale-110', button.dataset.carPart === focusedPart);
        });
    };
    window.focusCarPart = updateCarFocus;
    updateCarFocus(focusedPart);
    carCamera.position.copy(targetCameraPosition);
    currentCameraLookAt.copy(targetCameraLookAt);

    loadGltfOnce(
        `${import.meta.env.BASE_URL}models/carv2.glb`,
        (event) => {
            if (!event.total) return;
            const progress = Math.round(event.loaded / event.total * 100);
            if (!modelLoaded) setStatus(`กำลังโหลดโมเดลรถ 3D... ${progress}%`);
        }
    ).then((gltf) => {
        const model = gltf.scene.clone(true);
        let bounds = new THREE.Box3().setFromObject(model);
        let size = bounds.getSize(new THREE.Vector3());
        if (size.z > size.x) model.rotation.y = Math.PI / 2;
        bounds.setFromObject(model);
        size = bounds.getSize(new THREE.Vector3());
        const modelScale = 4.4 / Math.max(size.x, size.y, size.z);
        model.scale.setScalar(modelScale);
        model.updateMatrixWorld(true);
        bounds.setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -bounds.min.y + 0.04, -center.z);
        model.updateMatrixWorld(true);
        displayCar.add(model);

        bounds = new THREE.Box3().setFromObject(displayCar);
        size = bounds.getSize(new THREE.Vector3());
        const min = bounds.min;
        const length = size.x;
        const height = size.y;
        const width = size.z;
        const point = (x, y, z = 0) => new THREE.Vector3(x, y, z);
        hotspotAnchors['front-wing'].copy(point(bounds.max.x - length * 0.035, min.y + height * 0.16));
        hotspotAnchors.halo.copy(point(length * 0.09, min.y + height * 0.88));
        hotspotAnchors.sidepod.copy(point(-length * 0.06, min.y + height * 0.32, width * 0.37));
        hotspotAnchors.engine.copy(point(-length * 0.2, min.y + height * 0.57));
        hotspotAnchors['rear-wing'].copy(point(bounds.min.x + length * 0.045, min.y + height * 0.66));

        partViews['front-wing'].target.copy(hotspotAnchors['front-wing']);
        partViews['front-wing'].offset.set(length * 0.28, height * 0.58, length * 0.55);
        partViews.halo.target.copy(hotspotAnchors.halo);
        partViews.halo.offset.set(length * 0.23, height * 0.55, length * 0.55);
        partViews.sidepod.target.copy(hotspotAnchors.sidepod);
        partViews.sidepod.offset.set(length * 0.25, height * 0.46, length * 0.58);
        partViews.engine.target.copy(hotspotAnchors.engine);
        partViews.engine.offset.set(length * 0.22, height * 0.55, length * 0.55);
        partViews['rear-wing'].target.copy(hotspotAnchors['rear-wing']);
        partViews['rear-wing'].offset.set(length * 0.24, height * 0.55, length * 0.58);

        model.traverse((object) => {
            if (!object.isMesh) return;
            object.frustumCulled = false;
        });
        modelLoaded = true;
        setStatus('');
        carHost.dataset.state = 'ready';
        carHost.querySelectorAll('.car-part-btn').forEach((button) => { button.hidden = false; });
        updateCarFocus(focusedPart);
    }).catch((error) => {
        setStatus(window.location.protocol === 'file:'
            ? 'เปิดผ่าน Live Server เพื่อโหลดไฟล์ GLB'
            : 'โหลดโมเดลไม่สำเร็จ ตรวจไฟล์ models/carv2.glb', true);
        carHost.dataset.state = 'error';
        console.error('Unable to load 3D model:', error);
    });

    const carRaycaster = new THREE.Raycaster();
    const carPointer = new THREE.Vector2();
    carRenderer.domElement.addEventListener('pointerup', (event) => {
        if (Math.abs(event.clientX - (carRenderer.domElement._downX ?? event.clientX)) > 6 || Math.abs(event.clientY - (carRenderer.domElement._downY ?? event.clientY)) > 6) return;
        const bounds = carRenderer.domElement.getBoundingClientRect();
        carPointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
        carPointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
        carRaycaster.setFromCamera(carPointer, carCamera);
        const hits = carRaycaster.intersectObjects(Object.values(displayParts), true);
        if (hits.length && window.selectCarPart) {
            let nearestKey = null;
            let nearestDistance = Infinity;
            for (const [key, anchor] of Object.entries(hotspotAnchors)) {
                const worldAnchor = anchor.clone().applyMatrix4(displayCar.matrixWorld);
                const distance = worldAnchor.distanceTo(hits[0].point);
                if (distance < nearestDistance) {
                    nearestKey = key;
                    nearestDistance = distance;
                }
            }
            if (nearestKey) window.selectCarPart(nearestKey);
        }
    });
    carRenderer.domElement.addEventListener('pointerdown', (event) => {
        carRenderer.domElement._downX = event.clientX;
        carRenderer.domElement._downY = event.clientY;
    });

    const carResizeObserver = new ResizeObserver(() => {
        const width = carHost.clientWidth;
        const height = carHost.clientHeight;
        if (!width || !height) return;
        carCamera.aspect = width / height;
        carCamera.updateProjectionMatrix();
        carRenderer.setSize(width, height, false);
        updateCarFocus(focusedPart);
    });
    carResizeObserver.observe(carHost);

    const mobileOffsets = {
        'front-wing': [-12, -5],
        halo: [7, -7],
        sidepod: [-10, 12],
        engine: [8, -9],
        'rear-wing': [-10, -12]
    };
    const updateHotspotPositions = () => {
        displayCar.updateMatrixWorld(true);
        for (const [key, anchor] of Object.entries(hotspotAnchors)) {
            const button = carHost.querySelector(`[data-car-part="${key}"]`);
            if (!button) continue;
            const position = anchor.clone().applyMatrix4(displayCar.matrixWorld).project(carCamera);
            const offset = carCamera.aspect < 1.35 ? mobileOffsets[key] : [0, 0];
            const x = (position.x * 0.5 + 0.5) * carHost.clientWidth + offset[0];
            const y = (-position.y * 0.5 + 0.5) * carHost.clientHeight + offset[1];
            const inView = modelLoaded && position.z < 1 && x > 14 && x < carHost.clientWidth - 14 && y > 38 && y < carHost.clientHeight - 25;
            button.style.left = `${x}px`;
            button.style.top = `${y}px`;
            button.classList.toggle('opacity-0', !inView);
            button.style.pointerEvents = inView ? 'auto' : 'none';
        }
    };

    // Keep rendering even with prefers-reduced-motion (e.g. Windows "Animation effects" off):
    // the model loads asynchronously, so a single frame would leave the canvas blank.
    // Reduced motion only freezes the time-based movement and snaps the camera instead of easing.
    const cameraEase = reduceMotion ? 1 : 0.08;
    const cameraFollow = reduceMotion ? 1 : 0.09;
    const animate = (now) => {
        requestAnimationFrame(animate); // schedule first so one bad frame can't stop the loop
        if (!visibility.visible) return; // off-screen: skip the work, keep the loop alive
        const seconds = reduceMotion ? 0 : now * 0.001;
        displayCar.rotation.y = -0.08 + Math.sin(seconds * 0.3) * 0.018;
        const focusTarget = focusedPart ? partViews[focusedPart].target : new THREE.Vector3(0, 0.65, 0);
        const focusOffset = focusedPart ? partViews[focusedPart].offset : new THREE.Vector3(4.8, 2.15, 6.3);
        const aspectScale = carCamera.aspect < 1.35 ? 1.35 / carCamera.aspect : 1;
        const zoomScale = focusedPart ? Math.max(1, aspectScale * 0.72) : Math.max(0.76, aspectScale * 0.58);
        const rotatedFocus = focusTarget.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), displayCar.rotation.y);
        const desiredPosition = rotatedFocus.clone().add(focusOffset.clone().multiplyScalar(zoomScale));
        targetCameraPosition.lerp(desiredPosition, cameraEase);
        targetCameraLookAt.lerp(rotatedFocus, cameraEase);
        carCamera.position.lerp(targetCameraPosition, cameraFollow);
        currentCameraLookAt.lerp(targetCameraLookAt, cameraFollow);
        carCamera.lookAt(currentCameraLookAt);
        updateHotspotPositions();
        carRenderer.render(carScene, carCamera);
    };
    requestAnimationFrame(animate);
}
