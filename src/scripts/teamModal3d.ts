// @ts-nocheck
// Team 3D viewer popup (section 4). Ported from the original <script type="module"> in index.html
// without changing its logic, including the earlier bug fixes:
//   - a load token per open/close so a slow load can't overwrite a newer team (or reopen a closed modal)
//   - an LRU cache of at most 3 parsed models, disposing evicted ones from GPU memory
//   - dispose of procedural / recoloured objects when they are removed
//   - the render loop stops when the modal closes
//   - close with Esc or by clicking the backdrop
// Stage (ข) additions: focus moves into the dialog, Tab is kept inside it, focus returns to the
// button that opened it, and a team without its own model (Racing Bulls) uses the recoloured
// default model directly instead of logging a "model undefined" warning.
// three is loaded only on the first open (dynamic import => separate chunk).
import teams from '../data/teams.json';

// Single source of truth: the cards and this viewer both read src/data/teams.json.
const team3DData = Object.fromEntries(teams.map((team) => [team.key, {
    title: team.title,
    pu: `เครื่องยนต์ ${team.pu}`,
    color: Number(team.color),
    accentColor: Number(team.accentColor),
    ringClass: `${team.ringClass} ${team.colorClass}`,
    drivers: team.drivers.map((driver) => ({ name: driver.name, no: driver.no })),
    modelPath: team.modelPath ?? undefined
}]));

let modalScene, modalCamera, modalRenderer, modalCarGroup, modalAnimId = null;
let isPointerDown = false, pointerX = 0, pointerY = 0;
let targetRotX = 0.2, targetRotY = 0.5, currentRotX = 0.2, currentRotY = 0.5;
let targetZoom = 5.2, currentZoom = 5.2;

const MODEL_DIR = `${import.meta.env.BASE_URL}models/`;
const DEFAULT_MODEL_FILE = 'carv2.glb';
const MODEL_CACHE_LIMIT = 3;           // keep at most N parsed models in GPU memory
const teamModelCache = new Map();      // file -> Promise<Object3D> (Map order = LRU order)
let modalInitPromise = null;           // ensures the renderer is only created once
let modalLoadToken = 0;                // increments on every open/close to drop stale loads
let isTeamModalOpen = false;
let modalTHREE = null, modalGLTFLoader = null;
let modalOpener = null;                // element to give focus back to when the dialog closes

function initTeamModal3D() {
    if (!modalInitPromise) {
        modalInitPromise = setupTeamModal3D().catch((err) => {
            modalInitPromise = null; // allow a retry on next open
            throw err;
        });
    }
    return modalInitPromise;
}

function disposeObject3D(root) {
    root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
        mats.forEach((mat) => {
            for (const value of Object.values(mat)) {
                if (value && value.isTexture) value.dispose();
            }
            mat.dispose();
        });
    });
}

function normalizeCarModel(model) {
    const THREE = modalTHREE;
    let bounds = new THREE.Box3().setFromObject(model);
    let size = bounds.getSize(new THREE.Vector3());
    if (size.z > size.x) model.rotation.y = Math.PI / 2;
    bounds.setFromObject(model);
    size = bounds.getSize(new THREE.Vector3());
    const modelScale = 4.2 / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(modelScale);
    model.updateMatrixWorld(true);
    bounds.setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.set(-center.x, -bounds.min.y, -center.z);
    return model;
}

// Loads a GLB once and reuses it; evicts (and frees GPU memory of) the least recently used model.
function loadCarModel(file) {
    if (teamModelCache.has(file)) {
        const cached = teamModelCache.get(file);
        teamModelCache.delete(file);
        teamModelCache.set(file, cached);
        return cached;
    }
    const promise = new Promise((resolve, reject) => {
        new modalGLTFLoader().load(MODEL_DIR + file, (gltf) => resolve(normalizeCarModel(gltf.scene)), undefined, reject);
    });
    promise.catch(() => teamModelCache.delete(file));
    teamModelCache.set(file, promise);

    while (teamModelCache.size > MODEL_CACHE_LIMIT) {
        const [oldFile, oldPromise] = teamModelCache.entries().next().value;
        teamModelCache.delete(oldFile);
        oldPromise.then((model) => {
            // Only free it if it is not currently displayed (directly or as a clone source).
            if (!model.parent) disposeObject3D(model);
        }).catch(() => {});
    }
    return promise;
}

function showModalModelNotice(text) {
    const viewport = document.getElementById('modal-3d-viewport');
    if (!viewport) return;
    let notice = document.getElementById('modal-3d-notice');
    if (!notice) {
        notice = document.createElement('div');
        notice.id = 'modal-3d-notice';
        notice.className = 'absolute top-14 left-3 right-3 z-10 mx-auto w-fit max-w-md rounded-lg border border-amber-500/40 bg-black/85 px-3 py-2 text-sm text-amber-300 pointer-events-none';
        viewport.appendChild(notice);
    }
    notice.textContent = text;
    notice.hidden = !text;
}

function clearModalCar() {
    showModalModelNotice('');
    if (!modalCarGroup) return;
    for (const child of [...modalCarGroup.children]) {
        modalCarGroup.remove(child);
        if (child.userData.disposeOnRemove) {
            disposeObject3D(child);
        } else if (child.userData.ownedMaterials) {
            child.userData.ownedMaterials.forEach((m) => m.dispose());
        }
    }
}

function startModalLoop() {
    if (modalAnimId === null && modalRenderer) modalAnimId = requestAnimationFrame(animateModal);
}

function stopModalLoop() {
    if (modalAnimId !== null) cancelAnimationFrame(modalAnimId);
    modalAnimId = null;
}

function animateModal() {
    modalAnimId = requestAnimationFrame(animateModal);

    currentRotX += (targetRotX - currentRotX) * 0.08;
    currentRotY += (targetRotY - currentRotY) * 0.08;
    currentZoom += (targetZoom - currentZoom) * 0.08;

    if (!isPointerDown) {
        targetRotY += 0.002;
    }

    if (modalCarGroup) {
        modalCarGroup.rotation.x = currentRotX;
        modalCarGroup.rotation.y = currentRotY;
    }

    modalCamera.position.z = currentZoom;
    modalCamera.lookAt(0, 0.4, 0);

    modalRenderer.render(modalScene, modalCamera);
}

async function setupTeamModal3D() {
    const viewport = document.getElementById('modal-3d-viewport');
    if (!viewport) throw new Error('modal-3d-viewport not found');

    const THREE = await import('three');
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    modalTHREE = THREE;
    modalGLTFLoader = GLTFLoader;

    modalScene = new THREE.Scene();
    modalCamera = new THREE.PerspectiveCamera(35, viewport.clientWidth / viewport.clientHeight, 0.1, 50);
    modalCamera.position.set(0, 1.2, currentZoom);

    modalRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    modalRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    modalRenderer.outputColorSpace = THREE.SRGBColorSpace;
    modalRenderer.setSize(viewport.clientWidth, viewport.clientHeight);
    viewport.appendChild(modalRenderer.domElement);

    // Lighting
    modalScene.add(new THREE.HemisphereLight(0xdff0ff, 0x111118, 2.5));
    const mainLight = new THREE.DirectionalLight(0xffffff, 3.5);
    mainLight.position.set(4, 8, 5);
    modalScene.add(mainLight);
    const rimLight = new THREE.PointLight(0x00e5ff, 15, 12);
    rimLight.position.set(-4, 3, -3);
    modalScene.add(rimLight);

    // Floor Grid
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.MeshStandardMaterial({ color: 0x0b0e14, metalness: 0.3, roughness: 0.8 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    modalScene.add(floor);

    const grid = new THREE.GridHelper(18, 36, 0xe10600, 0x222230);
    grid.position.y = 0;
    grid.material.transparent = true;
    grid.material.opacity = 0.3;
    modalScene.add(grid);

    modalCarGroup = new THREE.Group();
    modalScene.add(modalCarGroup);

    // Pointer Orbit Controls
    viewport.addEventListener('pointerdown', (e) => {
        isPointerDown = true;
        pointerX = e.clientX;
        pointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
        if (!isPointerDown) return;
        const dx = e.clientX - pointerX;
        const dy = e.clientY - pointerY;
        pointerX = e.clientX;
        pointerY = e.clientY;

        targetRotY += dx * 0.008;
        targetRotX = Math.max(-0.4, Math.min(0.8, targetRotX + dy * 0.008));
    });

    window.addEventListener('pointerup', () => { isPointerDown = false; });

    viewport.addEventListener('wheel', (e) => {
        e.preventDefault();
        targetZoom = Math.max(2.5, Math.min(8.5, targetZoom + e.deltaY * 0.004));
    }, { passive: false });

    const resizeObserver = new ResizeObserver(() => {
        if (!modalRenderer || !modalCamera) return;
        const w = viewport.clientWidth;
        const h = viewport.clientHeight;
        modalCamera.aspect = w / h;
        modalCamera.updateProjectionMatrix();
        modalRenderer.setSize(w, h, false);
    });
    resizeObserver.observe(viewport);
}

function createProceduralCarMesh(THREE, teamKey) {
    const info = team3DData[teamKey] || team3DData.redbull;
    const carGroup = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: info.color, metalness: 0.6, roughness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({ color: info.accentColor, metalness: 0.5, roughness: 0.3 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x15151b, metalness: 0.7, roughness: 0.3 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0d, roughness: 0.9 });

    // Main chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 0.85), bodyMat);
    chassis.position.y = 0.35;
    carGroup.add(chassis);

    // Nose
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, 1.1, 8), bodyMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(1.8, 0.35, 0);
    carGroup.add(nose);

    // Sidepods
    for (let side of [-1, 1]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.35), bodyMat);
        sp.position.set(0.1, 0.4, side * 0.52);
        carGroup.add(sp);
    }

    // Front wing
    const fw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 1.7), accentMat);
    fw.position.set(2.2, 0.22, 0);
    carGroup.add(fw);

    // Rear wing
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 1.5), accentMat);
    rw.position.set(-1.8, 0.85, 0);
    carGroup.add(rw);

    const rwPillar1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.05), carbonMat);
    rwPillar1.position.set(-1.8, 0.62, 0.2);
    carGroup.add(rwPillar1);
    const rwPillar2 = rwPillar1.clone();
    rwPillar2.position.z = -0.2;
    carGroup.add(rwPillar2);

    // Wheels
    for (let x of [-1.1, 1.1]) {
        for (let side of [-1, 1]) {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 24), rubberMat);
            wheel.rotation.x = Math.PI / 2;
            wheel.position.set(x, 0.35, side * 0.7);
            carGroup.add(wheel);

            const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 16), accentMat);
            rim.rotation.x = Math.PI / 2;
            rim.position.set(x, 0.35, side * 0.7);
            carGroup.add(rim);
        }
    }

    return carGroup;
}

export async function openTeam3D(teamKey, opener = null) {
    const info = team3DData[teamKey];
    if (!info) return;

    // Every open gets a token; a load that finishes after another open/close is discarded.
    const token = ++modalLoadToken;
    const isCurrent = () => token === modalLoadToken && isTeamModalOpen;

    document.getElementById('modal-team-title').textContent = info.title;
    document.getElementById('modal-team-pu').textContent = info.pu;

    const badge = document.getElementById('modal-team-badge');
    badge.className = `size-4 shrink-0 rounded-full ring-2 ${info.ringClass}`;

    // Driver pills: same markup as the original template string, built without innerHTML.
    // (Tailwind v3 `backdrop-blur` = v4 `backdrop-blur-sm`, both 8px.)
    const driversList = document.getElementById('modal-drivers-list');
    driversList.replaceChildren(...info.drivers.map((d) => {
        const pill = document.createElement('span');
        pill.className = 'px-3 py-1 bg-black/80 border border-zinc-700 rounded-full text-sm font-semibold text-white flex items-center gap-1.5 shadow backdrop-blur-sm';
        const dot = document.createElement('span');
        dot.className = 'size-2 rounded-full bg-f1red';
        dot.setAttribute('aria-hidden', 'true');
        const number = document.createElement('span');
        number.className = 'text-zinc-300 tabular-nums';
        number.textContent = d.no;
        pill.append(dot, ` ${d.name} `, number);
        return pill;
    }));

    const modal = document.getElementById('team-3d-modal');
    if (!isTeamModalOpen) modalOpener = opener ?? document.activeElement;
    modal.hidden = false;
    isTeamModalOpen = true;
    document.documentElement.classList.add('overflow-hidden');
    modal.querySelector('[data-close-team-modal]')?.focus();

    const loadingElem = document.getElementById('modal-3d-loading');
    if (loadingElem) loadingElem.style.display = 'flex';

    targetRotX = 0.2;
    targetRotY = 0.5;
    targetZoom = 5.2;

    try {
        await initTeamModal3D();
    } catch (err) {
        console.error('Unable to initialize the team 3D viewer:', err);
        if (loadingElem && token === modalLoadToken) loadingElem.style.display = 'none';
        return;
    }
    if (!isCurrent()) return;

    clearModalCar();
    startModalLoop();

    let carObject = null;
    let noticeText = '';
    try {
        // Teams without their own model go straight to the recoloured default (no warning).
        if (!info.modelPath) throw null;
        const model = await loadCarModel(info.modelPath);
        if (!isCurrent()) return;
        carObject = model;
    } catch (err) {
        if (!isCurrent()) return;
        if (err) console.warn(`Could not load team model ${info.modelPath}, falling back to default model.`, err);
        try {
            const base = await loadCarModel(DEFAULT_MODEL_FILE);
            if (!isCurrent()) return;
            // Recolor a clone of the shared default model; the clone owns only its new material.
            const teamMat = new modalTHREE.MeshStandardMaterial({ color: info.color, metalness: 0.5, roughness: 0.35 });
            carObject = base.clone(true);
            carObject.userData = { ownedMaterials: [teamMat] };
            carObject.traverse((child) => {
                if (!child.isMesh) return;
                const name = child.name.toLowerCase();
                if (!name.includes('tire') && !name.includes('wheel') && !name.includes('carbon')) {
                    child.material = teamMat;
                }
            });
        } catch (fallbackErr) {
            if (!isCurrent()) return;
            console.warn('Default GLB also failed, using procedural mesh.', fallbackErr);
            carObject = createProceduralCarMesh(modalTHREE, teamKey);
            carObject.userData.disposeOnRemove = true;
            noticeText = (window.location.protocol === 'file:'
                ? 'เปิดไฟล์ index.html ตรงๆ (file://) เบราว์เซอร์จะบล็อกไฟล์ 3D — ต้องเปิดผ่านเซิร์ฟเวอร์ เช่น Live Server หรือ python -m http.server'
                : 'โหลดโมเดล 3D ไม่สำเร็จ กำลังแสดงรถจำลองแทน');
        }
    }

    // A cached model may still be attached elsewhere only if it is this group; clear just in case.
    clearModalCar();
    modalCarGroup.add(carObject);
    showModalModelNotice(noticeText);
    if (loadingElem) loadingElem.style.display = 'none';
}

export function closeTeam3DModal() {
    const modal = document.getElementById('team-3d-modal');
    const wasOpen = isTeamModalOpen;
    if (modal) modal.hidden = true;
    isTeamModalOpen = false;
    modalLoadToken++;          // cancel any in-flight load for this modal
    isPointerDown = false;
    stopModalLoop();           // don't keep rendering while hidden
    document.documentElement.classList.remove('overflow-hidden');
    if (wasOpen && modalOpener && typeof modalOpener.focus === 'function' && document.contains(modalOpener)) {
        modalOpener.focus();
    }
    modalOpener = null;
}

// Keep Tab / Shift+Tab inside the open dialog.
function trapFocus(e) {
    if (e.key !== 'Tab' || !isTeamModalOpen) return;
    const modal = document.getElementById('team-3d-modal');
    const focusables = [...modal.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.hidden && !el.disabled && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!modal.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
    }
}

// Close with Escape or by clicking the dark backdrop.
export function initTeamModalControls() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isTeamModalOpen) closeTeam3DModal();
        trapFocus(e);
    });
    document.querySelectorAll('[data-close-team-modal]').forEach((button) => {
        button.addEventListener('click', () => closeTeam3DModal());
    });
    document.getElementById('team-3d-modal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeTeam3DModal();
    });
}

let controlsReady = false;
export function initTeamModalControlsOnce() {
    if (controlsReady) return;
    controlsReady = true;
    initTeamModalControls();
}
