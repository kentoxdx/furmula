// @ts-nocheck
// Active Aero wind-tunnel scene (/rules-2026/ only, per ia.md). Ported from the original
// <script type="module"> in index.html with the same logic; it now loads carv2.glb through the
// shared loader (one download per page, also used by the car explorer) and keeps the
// reduced-motion fix: the render loop keeps running, only time-based motion is frozen.
import { loadThree, loadGltfOnce, trackVisibility } from './threeLoader';

export async function initAero3D(aeroHost) {
    if (!aeroHost) return;
    const statusEl = aeroHost.querySelector('[data-model-status]');
    const setStatus = (text) => {
        if (!statusEl) return;
        statusEl.hidden = !text;
        statusEl.textContent = text;
    };
    setStatus('กำลังโหลดโมเดลรถ 3D...');
    try {
            const { THREE } = await loadThree();
            const visibility = trackVisibility(aeroHost);
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
            camera.position.set(5.2, 3.0, 6.5);
            camera.lookAt(0, 0.55, 0);

            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.15;
            renderer.setClearColor(0x080b10, 0);
            renderer.domElement.setAttribute('aria-hidden', 'true');
            Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
            aeroHost.prepend(renderer.domElement);

            scene.add(new THREE.HemisphereLight(0xb9e5ff, 0x15151b, 2.1));
            const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
            keyLight.position.set(3, 7, 5);
            scene.add(keyLight);
            const rimLight = new THREE.PointLight(0x28c8ff, 16, 12);
            rimLight.position.set(-3, 2.6, -2.5);
            scene.add(rimLight);
            const redLight = new THREE.PointLight(0xe10600, 8, 8);
            redLight.position.set(2, 1.6, 3);
            scene.add(redLight);

            const floor = new THREE.Mesh(
                new THREE.PlaneGeometry(18, 12),
                new THREE.MeshStandardMaterial({ color: 0x0b1118, metalness: 0.25, roughness: 0.9 })
            );
            floor.rotation.x = -Math.PI / 2;
            floor.position.y = 0.015;
            scene.add(floor);
            const grid = new THREE.GridHelper(16, 32, 0x1a4251, 0x14232d);
            grid.position.y = 0.025;
            grid.material.transparent = true;
            grid.material.opacity = 0.24;
            scene.add(grid);

            const car = new THREE.Group();
            scene.add(car);
            const aeroModelRoot = new THREE.Group();
            scene.add(aeroModelRoot);
            const redPaint = new THREE.MeshStandardMaterial({ color: 0xc91e27, metalness: 0.52, roughness: 0.3 });
            const brightRed = new THREE.MeshStandardMaterial({ color: 0xf12b31, metalness: 0.38, roughness: 0.28, emissive: 0x3b0508 });
            const carbon = new THREE.MeshStandardMaterial({ color: 0x171a20, metalness: 0.62, roughness: 0.32 });
            const trim = new THREE.MeshStandardMaterial({ color: 0x89939b, metalness: 0.82, roughness: 0.24 });
            const rubber = new THREE.MeshStandardMaterial({ color: 0x090a0c, roughness: 0.92 });

            const bodyShape = new THREE.Shape();
            bodyShape.moveTo(-2.02, 0.39);
            bodyShape.lineTo(-1.76, 0.46);
            bodyShape.lineTo(-1.34, 0.57);
            bodyShape.lineTo(-1.02, 0.83);
            bodyShape.lineTo(-0.35, 0.89);
            bodyShape.lineTo(0.32, 0.75);
            bodyShape.lineTo(0.82, 0.64);
            bodyShape.lineTo(1.52, 0.55);
            bodyShape.lineTo(2.12, 0.46);
            bodyShape.lineTo(2.08, 0.37);
            bodyShape.lineTo(-2.02, 0.37);
            bodyShape.closePath();
            const bodyGeometry = new THREE.ExtrudeGeometry(bodyShape, {
                depth: 0.76,
                bevelEnabled: true,
                bevelSegments: 2,
                bevelSize: 0.035,
                bevelThickness: 0.035
            });
            bodyGeometry.translate(0, 0, -0.38);
            car.add(new THREE.Mesh(bodyGeometry, redPaint));

            const floorBody = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.11, 1.18), carbon);
            floorBody.position.set(-0.02, 0.38, 0);
            car.add(floorBody);

            for (const side of [-1, 1]) {
                const sidepod = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.29, 0.36), redPaint);
                sidepod.position.set(-0.02, 0.61, side * 0.47);
                car.add(sidepod);
                const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.018), trim);
                sideStripe.position.set(-0.24, 0.65, side * 0.66);
                car.add(sideStripe);
            }

            const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.29, 1.16, 7), redPaint);
            nose.rotation.z = -Math.PI / 2;
            nose.position.set(1.58, 0.59, 0);
            car.add(nose);

            const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.43), carbon);
            cockpit.position.set(0.22, 0.91, 0);
            car.add(cockpit);
            const helmet = new THREE.Mesh(
                new THREE.SphereGeometry(0.16, 20, 14),
                new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.18, roughness: 0.28, emissive: 0x442800 })
            );
            helmet.scale.set(1, 1.12, 0.88);
            helmet.position.set(0.31, 1.08, 0);
            car.add(helmet);
            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.26), carbon);
            visor.position.set(0.44, 1.09, 0);
            car.add(visor);

            const haloCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.08, 0.96, -0.28),
                new THREE.Vector3(-0.05, 1.34, -0.23),
                new THREE.Vector3(0.34, 1.44, 0),
                new THREE.Vector3(-0.05, 1.34, 0.23),
                new THREE.Vector3(-0.08, 0.96, 0.28)
            ]);
            car.add(new THREE.Mesh(new THREE.TubeGeometry(haloCurve, 36, 0.025, 8, false), trim));

            const fin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.035), redPaint);
            fin.position.set(-0.95, 0.92, 0);
            car.add(fin);

            const powerUnitBlock = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.3, 0.52), carbon);
            powerUnitBlock.position.set(-0.53, 0.72, 0);
            car.add(powerUnitBlock);
            const batteryPack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.17, 0.4), new THREE.MeshStandardMaterial({ color: 0x2e6d77, metalness: 0.65, roughness: 0.35, emissive: 0x062329 }));
            batteryPack.position.set(-0.28, 0.9, 0);
            car.add(batteryPack);
            const airIntake = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 8, 18), carbon);
            airIntake.position.set(-0.96, 0.96, 0);
            airIntake.rotation.y = Math.PI / 2;
            car.add(airIntake);

            const wheelGroups = [];
            for (const x of [-1.22, 1.08]) {
                for (const side of [-1, 1]) {
                    const wheelGroup = new THREE.Group();
                    wheelGroup.position.set(x, 0.34, side * 0.63);
                    wheelGroup.rotation.x = Math.PI / 2;
                    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.23, 28), rubber);
                    wheelGroup.add(tire);
                    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.245, 24), trim);
                    wheelGroup.add(hub);
                    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.25, 20), carbon);
                    wheelGroup.add(hubCap);
                    car.add(wheelGroup);
                    wheelGroups.push(wheelGroup);
                }
            }

            const makeWing = (x, y, rear) => {
                const wing = new THREE.Group();
                wing.position.set(x, y, 0);
                car.add(wing);
                const span = rear ? 1.43 : 1.56;
                const mainPlane = new THREE.Mesh(new THREE.BoxGeometry(rear ? 0.48 : 0.62, 0.075, span), carbon);
                wing.add(mainPlane);
                const flapPivot = new THREE.Group();
                flapPivot.position.set(rear ? 0.16 : -0.08, 0.055, 0);
                wing.add(flapPivot);
                const flap = new THREE.Mesh(new THREE.BoxGeometry(rear ? 0.31 : 0.34, 0.045, span * 0.91), brightRed);
                flap.position.x = rear ? 0.13 : 0.11;
                flapPivot.add(flap);
                for (const side of [-1, 1]) {
                    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.035), brightRed);
                    endplate.position.set(0, -0.07, side * span * 0.49);
                    wing.add(endplate);
                }
                return flapPivot;
            };
            makeWing(2.02, 0.47, false);
            makeWing(-1.83, 0.77, true);

            const flowGroup = new THREE.Group();
            scene.add(flowGroup);
            const flowTracks = [];
            const particleGeometry = new THREE.SphereGeometry(0.033, 10, 8);
            let flowSpeed = 0.16;
            let aeroFlowBounds = null;
            const wingAnimationSets = [];
            let currentWingMode = 'corner';
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const boostCore = new THREE.Mesh(
                new THREE.SphereGeometry(0.28, 16, 12),
                new THREE.MeshBasicMaterial({ color: 0xff5b27, transparent: true, opacity: 0.62 })
            );
            boostCore.position.set(-2.12, 0.56, 0);
            boostCore.scale.set(1.9, 0.42, 0.5);
            boostCore.visible = false;
            aeroModelRoot.add(boostCore);

            const setWingAnimationMode = (mode) => {
                const shouldOpen = mode !== 'corner';
                currentWingMode = mode;
                for (const { mixer, actions } of wingAnimationSets) {
                    for (const action of actions) {
                        const duration = action.getClip().duration;
                        if (reduceMotion) {
                            action.stop();
                            if (shouldOpen) {
                                action.reset();
                                action.play();
                                action.time = duration;
                                mixer.update(0);
                                action.paused = true;
                            } else {
                                mixer.update(0);
                            }
                            continue;
                        }

                        if (shouldOpen) {
                            if (action.time >= duration - 0.001) continue;
                            action.enabled = true;
                            action.paused = false;
                            action.clampWhenFinished = true;
                            action.setEffectiveTimeScale(1);
                            if (!action.isRunning()) action.play();
                        } else {
                            if (action.time <= 0.001) continue;
                            action.enabled = true;
                            action.paused = false;
                            action.clampWhenFinished = false;
                            action.setEffectiveTimeScale(-1);
                            if (!action.isRunning()) action.play();
                        }
                    }
                }
            };

            let aeroModelLoaded = false;
            loadGltfOnce(
                `${import.meta.env.BASE_URL}models/carv2.glb`,
                (event) => {
                    if (!event.total || aeroModelLoaded) return;
                    const progress = Math.round(event.loaded / event.total * 100);
                    setStatus(`กำลังโหลดโมเดลรถ 3D... ${progress}%`);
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

                    const aeroModel = model;
                    aeroModelRoot.add(aeroModel);
                    car.visible = false;
                    const createWingAnimationSet = (root) => {
                        const mixer = new THREE.AnimationMixer(root);
                        const actions = gltf.animations.map((clip) => {
                            const action = mixer.clipAction(clip);
                            action.setLoop(THREE.LoopOnce, 1);
                            return action;
                        });
                        return { mixer, actions };
                    };
                    wingAnimationSets.push(createWingAnimationSet(aeroModel));
                    const aeroBounds = new THREE.Box3().setFromObject(aeroModel);
                    const aeroSize = aeroBounds.getSize(new THREE.Vector3());
                    const aeroLength = aeroSize.x;
                    const aeroHeight = aeroSize.y;
                    const aeroSpan = aeroSize.z;
                    aeroFlowBounds = { min: aeroBounds.min.clone(), max: aeroBounds.max.clone(), size: aeroSize.clone() };
                    boostCore.position.set(aeroBounds.min.x - aeroLength * 0.035, aeroBounds.min.y + aeroHeight * 0.4, 0);
                    boostCore.scale.set(aeroLength * 0.1, aeroHeight * 0.045, aeroSpan * 0.055);
                    aeroModelLoaded = true;
                    setStatus('');
                    aeroHost.dataset.state = 'ready';
                    window.setAeroVisualizationMode?.(window.current2026Mode || 'corner');
            }).catch((error) => {
                    setStatus('โหลดโมเดลไม่สำเร็จ กำลังแสดงรถจำลองแทน');
                    aeroHost.dataset.state = 'ready';
                    console.error('Unable to load 3D model:', error);
            });

            const rebuildFlow = (mode) => {
                while (flowGroup.children.length) {
                    const object = flowGroup.children.pop();
                    object.geometry?.dispose();
                    if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
                    else object.material?.dispose();
                }
                flowTracks.length = 0;
                const color = mode === 'overtake' ? 0xff8755 : mode === 'straight' ? 0x48c9ff : 0x57e1e8;
                const particleMaterial = new THREE.MeshBasicMaterial({ color });
                const isCorner = mode === 'corner';
                const bounds = aeroFlowBounds;
                const minX = bounds?.min.x ?? -2.2;
                const maxX = bounds?.max.x ?? 2.2;
                const minY = bounds?.min.y ?? 0.04;
                const height = bounds?.size.y ?? 0.89;
                const span = bounds?.size.z ?? 1.53;
                const frontWingY = minY + height * 0.17;
                const noseY = minY + height * 0.42;
                const cockpitY = minY + height * 0.91;
                const engineY = minY + height * 0.69;
                const rearWingY = minY + height * 0.48;
                const clearance = height * 0.11;

                for (let index = 0; index < 5; index++) {
                    const lane = index - 2;
                    const z = lane * span * 0.19;
                    const outsideLift = Math.abs(lane) * height * 0.025;
                    const curve = new THREE.CatmullRomCurve3([
                        new THREE.Vector3(maxX + height * 0.5, frontWingY + clearance + outsideLift, z * 1.2),
                        new THREE.Vector3(maxX - height * 0.1, frontWingY + clearance + outsideLift * 0.7, z),
                        new THREE.Vector3(maxX * 0.4, noseY + clearance * 0.65 + outsideLift, z),
                        new THREE.Vector3(0, cockpitY + clearance * 0.5 + outsideLift, z * 0.92),
                        new THREE.Vector3(minX * 0.35, engineY + clearance * 0.6 + outsideLift, z),
                        new THREE.Vector3(minX + height * 0.12, rearWingY + clearance + outsideLift * 0.7, z),
                        new THREE.Vector3(minX - height * 0.5, rearWingY + clearance + outsideLift, z * 1.2)
                    ]);
                    const tube = new THREE.Mesh(
                        new THREE.TubeGeometry(curve, 72, 0.009, 5, false),
                        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28 })
                    );
                    flowGroup.add(tube);
                    for (let particle = 0; particle < 2; particle++) {
                        const bead = new THREE.Mesh(particleGeometry, particleMaterial);
                        bead.scale.set(1.8, 0.68, 0.68);
                        flowGroup.add(bead);
                        flowTracks.push({ curve, bead, offset: (particle / 2 + index * 0.173) % 1 });
                    }
                }
                flowSpeed = mode === 'overtake' ? 0.39 : mode === 'straight' ? 0.26 : 0.15;
                setWingAnimationMode(mode);
                boostCore.visible = mode === 'overtake';
                // (The old English "MAX FLOW / 350 kW" label was removed: factcheck.md item 1.)
            };

            window.setAeroVisualizationMode = (mode) => {
                if (mode === 'corner' || mode === 'straight' || mode === 'overtake') rebuildFlow(mode);
            };
            rebuildFlow(window.current2026Mode || 'corner');
            const resizeRenderer = () => {
                const width = aeroHost.clientWidth;
                const height = aeroHost.clientHeight;
                if (!width || !height) return;
                camera.aspect = width / height;
                camera.position.set(width / height < 1.2 ? 6.3 : 4.2, width / height < 1.2 ? 3.3 : 2.5, width / height < 1.2 ? 8.0 : 4.8);
                camera.lookAt(0, 0.55, 0);
                camera.updateProjectionMatrix();
                renderer.setSize(width, height, false);
            };
            const resizeObserver = new ResizeObserver(resizeRenderer);
            resizeObserver.observe(aeroHost);
            resizeRenderer();

            const clock = new THREE.Clock();
            // Keep rendering even with prefers-reduced-motion (e.g. Windows "Animation effects" off):
            // the model loads asynchronously, so a single frame would leave the canvas blank.
            const animate = (now) => {
                requestAnimationFrame(animate); // schedule first so one bad frame can't stop the loop
                const seconds = reduceMotion ? 0 : now * 0.001;
                const delta = reduceMotion ? 0 : Math.min(clock.getDelta(), 0.05);
                if (!visibility.visible) return; // off-screen: skip the work, keep the loop alive
                for (const { mixer } of wingAnimationSets) mixer.update(delta);
                aeroModelRoot.rotation.y = Math.sin(seconds * 0.38) * 0.035;
                for (const track of flowTracks) {
                    const progress = reduceMotion ? track.offset : (track.offset + seconds * flowSpeed) % 1;
                    track.bead.position.copy(track.curve.getPointAt(progress));
                }
                boostCore.scale.x = 1.7 + Math.sin(seconds * 12) * 0.3;
                renderer.render(scene, camera);
            };
            requestAnimationFrame(animate);
    } catch (error) {
        setStatus('ภาพจำลอง 3D ใช้งานไม่ได้บนอุปกรณ์นี้');
        aeroHost.dataset.state = 'error';
        console.error('Unable to initialize the 3D aero visualization:', error);
    }
}
