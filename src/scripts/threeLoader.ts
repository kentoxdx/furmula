// @ts-nocheck
// Shared lazy loader: three + GLTFLoader are fetched only when a 3D scene is started, and the
// 39 MB carv2.glb is downloaded once per page even if two scenes (car + aero) use it.
let threePromise = null;
const gltfCache = new Map(); // url -> { promise, listeners:Set }

export function loadThree() {
    if (!threePromise) {
        threePromise = Promise.all([
            import('three'),
            import('three/examples/jsm/loaders/GLTFLoader.js'),
        ]).then(([THREE, { GLTFLoader }]) => ({ THREE, GLTFLoader }));
        threePromise.catch(() => { threePromise = null; });
    }
    return threePromise;
}

export function loadGltfOnce(url, onProgress) {
    let entry = gltfCache.get(url);
    if (!entry) {
        const listeners = new Set();
        const promise = loadThree().then(({ GLTFLoader }) => new Promise((resolve, reject) => {
            new GLTFLoader().load(url, resolve, (event) => listeners.forEach((fn) => fn(event)), reject);
        }));
        entry = { promise, listeners };
        gltfCache.set(url, entry);
        promise.catch(() => gltfCache.delete(url));
    }
    if (onProgress) entry.listeners.add(onProgress);
    return entry.promise;
}

// Start a 3D scene on tap (phones, tablets, Save-Data / reduced-data) or when scrolled near it
// (desktop). Nothing 3D is downloaded before that (docs/redesign/decisions.md item 5).
export function setupLazy3D(host, start, { rootMargin = '200px', threshold = 0 } = {}) {
    if (!host) return;
    const button = host.querySelector('[data-load-3d]');
    let started = false;
    const run = () => {
        if (started) return;
        started = true;
        host.dataset.state = 'loading';
        start();
    };
    button?.addEventListener('click', run);

    const connection = navigator.connection;
    const saveData = Boolean(connection?.saveData) || window.matchMedia('(prefers-reduced-data: reduce)').matches;
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
    if (isDesktop && !saveData && 'IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                observer.disconnect();
                run();
            }
        }, { rootMargin, threshold });
        observer.observe(host);
    }
}

// Pause rendering while a canvas is off-screen (the rAF loop itself keeps running).
export function trackVisibility(host) {
    const state = { visible: true };
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            state.visible = entries[entries.length - 1].isIntersecting;
        }).observe(host);
    }
    return state;
}
