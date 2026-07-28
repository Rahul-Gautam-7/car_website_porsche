/* ==========================================================================
   CUSTOM CURSOR LOGIC
   ========================================================================== */
const cursor = document.getElementById('cursor');
const cursorDot = document.getElementById('cursor-dot');

let mouseX = 0, mouseY = 0;
let cursorX = 0, cursorY = 0;
let dotX = 0, dotY = 0;

window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

function animateCursors() {
    // Custom cursor lag interpolation (LERP)
    cursorX += (mouseX - cursorX) * 0.1;
    cursorY += (mouseY - cursorY) * 0.1;
    
    dotX += (mouseX - dotX) * 0.25;
    dotY += (mouseY - dotY) * 0.25;
    
    cursor.style.left = `${cursorX}px`;
    cursor.style.top = `${cursorY}px`;
    
    cursorDot.style.left = `${dotX}px`;
    cursorDot.style.top = `${dotY}px`;
    
    requestAnimationFrame(animateCursors);
}
animateCursors();

// Custom cursor expansions on hovering interactive elements
function setupCursorHovers() {
    const interactiveElements = document.querySelectorAll('[data-cursor-expand], a, button, .color-option');
    interactiveElements.forEach(el => {
        el.addEventListener('mouseenter', () => cursor.classList.add('expand'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('expand'));
    });
}
setupCursorHovers();

/* ==========================================================================
   LENIS SMOOTH SCROLL SETUP
   ========================================================================== */
const lenis = new Lenis({
    duration: 1.4,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // Custom power 4 easing
    direction: 'vertical',
    gestureDirection: 'vertical',
    smooth: true,
    mouseMultiplier: 1.0,
    smoothTouch: false,
    infinite: false,
});

// Update ScrollTrigger on Lenis Scroll
lenis.on('scroll', ScrollTrigger.update);

// Hook Lenis into GSAP Ticker
gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// Smooth scroll to anchor links using Lenis
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        if (targetId === '#') return;
        const target = document.querySelector(targetId);
        if (target) {
            lenis.scrollTo(target);
        }
    });
});

/* ==========================================================================
   WEB AUDIO API: DYNAMIC ENGINE SOUND SYNTHESIZER
   ========================================================================== */
let audioCtx = null;
let engineOsc = null;
let engineGain = null;

function initEngineSound() {
    if (audioCtx) return;
    
    // Create Audio Context
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Low rumble sawtooth oscillator
    engineOsc = audioCtx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.setValueAtTime(32, audioCtx.currentTime); // Low growling idle frequency (32Hz)
    
    // Lowpass filter to block harsh buzzes, keeping a deep mechanical rumble
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, audioCtx.currentTime);
    
    // Gain node for volume control
    engineGain = audioCtx.createGain();
    engineGain.gain.setValueAtTime(0.0, audioCtx.currentTime); // Start silent
    
    // Connect nodes
    engineOsc.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(audioCtx.destination);
    
    // Start engine oscillator
    engineOsc.start(0);
    
    // Fade volume up smoothly (so it doesn't pop)
    engineGain.gain.linearRampToValueAtTime(0.12, audioCtx.currentTime + 1.2);
    
    console.log("Web Audio Engine Synthesizer initialized successfully.");
}

// Bind to user interactions (browsers require click or scroll to activate audio context)
const activateAudio = () => {
    // Only initialize the engine sound when the user has scrolled past the garage into the outro zone
    if (scrollPosition && scrollPosition.z < 0.0) {
        initEngineSound();
        // Resume context if suspended
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }
};
window.addEventListener('click', activateAudio);
window.addEventListener('scroll', activateAudio, { passive: true });

/* ==========================================================================
   THREE.JS WEBGL SHOWCASE ENGINE
   ========================================================================== */
const canvas = document.getElementById('webgl-canvas');

// Scene setup
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0b0c0e, 0.12);

// Camera setup
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 5.5);

// Renderer setup
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;

// Setup PMREM Generator & Room Environment for metallic reflections
const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();

const roomEnv = new THREE.RoomEnvironment();
const envMap = pmremGenerator.fromScene(roomEnv).texture;
scene.environment = envMap;
roomEnv.dispose();

// Resize Handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

/* Lighting Setup */
// Soft ambient fill
const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
scene.add(ambientLight);

// Key Directional Light from above front (with shadows)
const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
keyLight.position.set(5, 8, 4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.width = 2048;
keyLight.shadow.mapSize.height = 2048;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 15;
keyLight.shadow.camera.left = -3;
keyLight.shadow.camera.right = 3;
keyLight.shadow.camera.top = 3;
keyLight.shadow.camera.bottom = -3;
keyLight.shadow.bias = -0.0002;
scene.add(keyLight);

// Soft backlight for highlights
const backLight = new THREE.DirectionalLight(0xffffff, 1.8);
backLight.position.set(-6, 3, -4);
scene.add(backLight);

// Subtle filler light from below
const fillLight = new THREE.DirectionalLight(0xd9dadb, 0.8);
fillLight.position.set(0, -4, 2);
scene.add(fillLight);

// Sporty underglow red point light
const underglowLight = new THREE.PointLight(0xe30613, 2.5, 4.5);
underglowLight.position.set(0, -0.48, 0);
scene.add(underglowLight);

/* Studio Back Wall Mesh */
const wallGeo = new THREE.PlaneGeometry(50, 30);
const wallMat = new THREE.MeshStandardMaterial({
    color: 0x090a0c,
    roughness: 0.65,
    metalness: 0.65
});
const wallMesh = new THREE.Mesh(wallGeo, wallMat);
wallMesh.position.set(0, 10, -7.5); // set it behind the car
wallMesh.receiveShadow = true;
scene.add(wallMesh);

/* Dynamic Spotlight Glow behind the car */
const backSpotlight = new THREE.SpotLight(0xe30613, 10, 22, Math.PI / 2.5, 0.6, 1);
backSpotlight.position.set(0, 3.5, -4);
backSpotlight.target = wallMesh;
scene.add(backSpotlight);

/* Semi-Reflective Premium Metallic Ground Floor */
const floorGeo = new THREE.PlaneGeometry(40, 40);
const floorMat = new THREE.MeshStandardMaterial({
    color: 0x07080a,
    roughness: 0.22, // Glossy metallic sheen reflecting underglow
    metalness: 0.85
});
const floorPlane = new THREE.Mesh(floorGeo, floorMat);
floorPlane.rotation.x = -Math.PI / 2;
floorPlane.position.y = -0.52;
floorPlane.receiveShadow = true;
scene.add(floorPlane);

/* Blueprint Road Grid sitting slightly above the floor */
const gridHelper = new THREE.GridHelper(15, 15, 0xffffff, 0xffffff);
gridHelper.position.y = -0.51; // avoid z-fighting with the metallic floor
gridHelper.material.opacity = 0.05;
gridHelper.material.transparent = true;
scene.add(gridHelper);

/* Immersive Neon Light-Tunnel Rings (Race Track Environment) */
const ringsGroup = new THREE.Group();
scene.add(ringsGroup);

const ringCount = 5;
const rings = [];
for (let i = 0; i < ringCount; i++) {
    // Elegant neon torus rings
    const ringGeo = new THREE.TorusGeometry(3.2, 0.015, 8, 64);
    const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe30613,
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, -0.15, -i * 4.5); // Spaced along Z axis
    ringsGroup.add(ring);
    rings.push(ring);
}

/* Immersive Particle Speed Streaks (Motion Atmosphere) */
const particleCount = 120;
const particleGeo = new THREE.BufferGeometry();
const particlePositions = new Float32Array(particleCount * 3);
const particleVelocities = new Float32Array(particleCount);

for (let i = 0; i < particleCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.8 + Math.random() * 4.5; // Cylindrical buffer to avoid clipping the car body
    particlePositions[i * 3] = Math.cos(angle) * radius;
    particlePositions[i * 3 + 1] = Math.sin(angle) * radius - 0.2;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 20; // Spread in deep space Z
    
    particleVelocities[i] = 0.03 + Math.random() * 0.12; // Individual streak speed
}

particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
const particleMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.04,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending
});
const particleSystem = new THREE.Points(particleGeo, particleMat);
scene.add(particleSystem);

/* 3D Model Loading Manager */
const loadingManager = new THREE.LoadingManager();
const progressFill = document.getElementById('loader-fill');
const progressPercent = document.getElementById('loader-percent');
const loaderOverlay = document.getElementById('loader');

loadingManager.onProgress = function(url, itemsLoaded, itemsTotal) {
    const percentage = Math.round((itemsLoaded / itemsTotal) * 100);
    progressPercent.textContent = percentage;
    progressFill.style.width = percentage + '%';
};

loadingManager.onLoad = function() {
    // Model loaded, trigger timeline setup
    initScrollTimeline();
    
    // Hide loader overlay with a slight delay
    setTimeout(() => {
        loaderOverlay.classList.add('fade-out');
    }, 600);
};

// Container group for model animations
const carGroup = new THREE.Group();
scene.add(carGroup);

let bodyMaterials = [];
let lightsMaterials = [];
let loadedCarModel = null;
let turntable = null;
let natureGroup = null;
let plants = [];
let initialModelY = 0;
let dustParticles = null;
let dustMat = null; // store to fade opacity in tick()
const dustCount = 180; // expanded for dense dust and smoke clouds!
const dustPositions = new Float32Array(dustCount * 3);
const dustVelocities = [];
let engineHologram = null;
let carParts = {
    bonnet: [],
    doorL: [],
    doorR: [],
    spoiler: [],
    headlights: [],
    taillights: [],
    glass: []
};

// Instantiate turntable round table platform
const tableGeo = new THREE.CylinderGeometry(1.5, 1.55, 0.04, 64);
const tableMat = new THREE.MeshStandardMaterial({
    color: 0x181a20, // clean dark metal look
    roughness: 0.25,
    metalness: 0.9
});
turntable = new THREE.Mesh(tableGeo, tableMat);
turntable.position.set(0, -0.50, 0); // rest wheels perfectly on top (wheels are at -0.50)
turntable.receiveShadow = true;
turntable.castShadow = true;
turntable.visible = false; // hidden initially
scene.add(turntable); // Added directly to scene so its Y coordinate remains static on the floor

// Build a high-tech holographic engine projection (futuristic flat-six design)
engineHologram = new THREE.Group();
engineHologram.visible = false;
scene.add(engineHologram);

// Central engine block (glowing cyan wireframe box)
const blockGeo = new THREE.BoxGeometry(0.5, 0.2, 0.4);
const blockMat = new THREE.MeshBasicMaterial({
    color: 0x00ffff,
    wireframe: true,
    transparent: true,
    opacity: 0.0
});
const engineBlock = new THREE.Mesh(blockGeo, blockMat);
engineHologram.add(engineBlock);

// Cylinder banks (left and right cylinders)
const cylGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8);
const leftCyl = new THREE.Mesh(cylGeo, blockMat);
leftCyl.rotation.z = Math.PI / 2;
leftCyl.position.set(-0.25, 0, 0);
engineHologram.add(leftCyl);

const rightCyl = leftCyl.clone();
rightCyl.position.set(0.25, 0, 0);
engineHologram.add(rightCyl);

// Glowing halo ring around the engine
const ringGeo = new THREE.RingGeometry(0.42, 0.45, 32);
const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00ffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0
});
const haloRing = new THREE.Mesh(ringGeo, ringMat);
haloRing.rotation.x = Math.PI / 2;
engineHologram.add(haloRing);

// Nature / plants group for the final drive away (Outro section)
natureGroup = new THREE.Group();
natureGroup.visible = false;
scene.add(natureGroup);

const plantCount = 35;
for (let i = 0; i < plantCount; i++) {
    const tree = new THREE.Group();
    
    // Trunk (brown cylinder)
    const trunkGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.15;
    tree.add(trunk);
    
    // Foliage (green cone)
    const foliageGeo = new THREE.ConeGeometry(0.25, 0.6, 8);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1d5c2e, roughness: 0.8 });
    const foliage = new THREE.Mesh(foliageGeo, foliageMat);
    foliage.position.y = 0.5;
    tree.add(foliage);
    
    // Position randomly on left or right sides of the road (road width is 3.0)
    const isLeft = Math.random() > 0.5;
    const xPos = isLeft ? -(1.8 + Math.random() * 1.5) : (1.8 + Math.random() * 1.5);
    const zPos = -i * 1.5 - 2.0; // Space them longitudinally along the road
    
    tree.position.set(xPos, -0.52, zPos);
    natureGroup.add(tree);
    plants.push(tree);
}

// Initialize tire dust particle system (global scene space)
const dustGeo = new THREE.BufferGeometry();
const dustColors = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = 0;
    dustPositions[i * 3 + 1] = -0.50;
    dustPositions[i * 3 + 2] = 99.0; // hidden initially far away
    
    dustVelocities.push({
        x: (Math.random() - 0.5) * 0.12,
        y: Math.random() * 0.09 + 0.03, // float upwards
        z: 0.16 + Math.random() * 0.25 // speed towards screen (positive Z)
    });
    
    // Vertex Colors: Light grey and white organic smoke/dust puffs (r=0.82, g=0.82, b=0.82)
    const rShade = 0.76 + Math.random() * 0.18;
    dustColors[i * 3] = rShade;
    dustColors[i * 3 + 1] = rShade;
    dustColors[i * 3 + 2] = rShade;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
dustMat = new THREE.PointsMaterial({
    size: 0.18, // larger puffier particles for thick smoke
    transparent: true,
    opacity: 0.0,
    vertexColors: true, // enable custom white/grey colors
    depthWrite: false,
    blending: THREE.NormalBlending
});
dustParticles = new THREE.Points(dustGeo, dustMat);
scene.add(dustParticles);

// Load the model
const loader = new THREE.GLTFLoader(loadingManager);

// Configure Draco Decoder
const dracoLoader = new THREE.DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.4.1/');
loader.setDRACOLoader(dracoLoader);

loader.load('assets/models/porsche-911-carrera-4s.glb', (gltf) => {
    const model = gltf.scene;
    loadedCarModel = model;
    
    // Auto-detect and cache body paint materials & mechanical components
    model.traverse((node) => {
        if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
            
            if (node.material) {
                const materials = Array.isArray(node.material) ? node.material : [node.material];
                materials.forEach(mat => {
                    const name = mat.name.toLowerCase();
                    
                    // Optimize paint material for metallic luxury look
                    if (name.includes('paint') || name.includes('body') || name.includes('carbody') || name.includes('exterior')) {
                        // Cache material for paint changes
                        if (!bodyMaterials.includes(mat)) {
                            bodyMaterials.push(mat);
                        }
                        
                        // Set Guards Red as initial color (Simple Matte/Solid paint finish)
                        mat.color.setHex(0xb80c09);
                        mat.roughness = 0.22;
                        mat.metalness = 0.1;
                        
                        // Check if clearcoat property is supported and apply it
                        if ('clearcoat' in mat) mat.clearcoat = 0.1;
                        if ('clearcoatRoughness' in mat) mat.clearcoatRoughness = 0.5;
                    }
                    
                    // Cache the lights, glass, and emissive shiny materials
                    if (name.includes('light') || name.includes('shiny') || name.includes('glass')) {
                        if (!lightsMaterials.includes(mat)) {
                            lightsMaterials.push(mat);
                        }
                    }
                });
            }
            
            // Cache mechanical components ONLY on the mesh level (bypasses parent group double animations!)
            if (node.name) {
                const name = node.name.toLowerCase();
                
                // Bonnet / engine cover (node boot.004_0)
                if (name.includes('boot') && (name.includes('004') || name.includes('_004') || name.includes('.004') || name.includes('boot004'))) {
                    carParts.bonnet.push(node);
                }
                
                // Left door mesh
                if (name.includes('boot') && (name.includes('005') || name.includes('_005') || name.includes('.005') || name.includes('boot005'))) {
                    carParts.doorL.push(node);
                }
                
                // Window glass meshes (allows transparent cockpit inspection)
                if (name.includes('window') || name.includes('windshield') || name.includes('glass')) {
                    carParts.glass.push(node);
                }
            }
        }
    });
    
    // Compute bounding box to auto-scale and center the model
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    
    // Scale the model so its max dimension is 2.4 Three.js units
    const maxDim = Math.max(size.x, size.y, size.z);
    const targetSize = 2.4;
    const scaleFactor = targetSize / maxDim;
    model.scale.set(scaleFactor, scaleFactor, scaleFactor);
    
    // Recompute box with the scale factor applied
    box.setFromObject(model);
    box.getCenter(center);
    
    // Shift model inside carGroup to center its geometry
    // and make the bottom of the wheels sit exactly on top of the turntable platform (y = -0.48)
    model.position.x = -center.x;
    model.position.z = -center.z;
    initialModelY = -box.min.y - 0.48;
    model.position.y = initialModelY;
    
    carGroup.add(model);
    console.log("Model successfully loaded. Cached body and mechanical components:", carParts);
    setupCursorHovers(); // Reinforce hover triggers for any loaded elements
}, undefined, (error) => {
    console.error('An error occurred loading the Porsche 3D model:', error);
});

/* ==========================================================================
   SCROLL DYNAMICS & GSAP SCROLLTRIGGER
   ========================================================================== */
// Register ScrollTrigger plugin
gsap.registerPlugin(ScrollTrigger);

// Decoupled coordinates for blending GSAP ScrollTrigger and mouse movements
const scrollRotation = { x: 0, y: -Math.PI / 4.5, z: 0 };
const scrollPosition = { x: 0.0, y: 0.0, z: 0.2 };

function initScrollTimeline() {
    // 1. Text reveals per section
    const sections = document.querySelectorAll('.scroll-section');
    
    sections.forEach((sec, idx) => {
        const reveals = sec.querySelectorAll('.reveal-text');
        if (reveals.length > 0) {
            gsap.fromTo(reveals, 
                { opacity: 0, y: 35 },
                { 
                    opacity: 1, 
                    y: 0, 
                    duration: 1.0, 
                    stagger: 0.12,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: sec,
                        start: "top 72%",
                        end: "bottom 28%",
                        toggleActions: "play reverse play reverse"
                    }
                }
            );
        }
    });

    // 2. Active navbar links mapping
    const navItems = document.querySelectorAll('.nav-item');
    sections.forEach((sec, idx) => {
        ScrollTrigger.create({
            trigger: sec,
            start: "top 45%",
            end: "bottom 45%",
            onEnter: () => activateNav(idx),
            onEnterBack: () => activateNav(idx),
        });
    });

    function activateNav(idx) {
        navItems.forEach((item, i) => {
            if (i === idx) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    // 3. Immersive Atmospheric Race Track Theme Colors (Vibrant Color transitions as user scrolls)
    const themeColors = {
        fogColor: "#100520",       // Saturated Deep Ultraviolet
        underglowColor: "#ff007f"  // Hot Neon Pink
    };
    
    window.themeColors = themeColors; // Make globally accessible to read in tick loop

    // 4. Set up individual ScrollTriggers for the car coordinates to ensure absolute section synchronicity
    
    // Hero -> Performance Section (Section 1 -> 2)
    gsap.timeline({
        scrollTrigger: {
            trigger: "#performance",
            start: "top bottom",
            end: "top top",
            scrub: 1.2
        }
    })
    .to(scrollPosition, { x: 1.05, y: 0.0, z: 0.8, ease: "none" }, 0)
    .to(scrollRotation, { x: 0.05, y: Math.PI / 2, z: 0, ease: "none" }, 0)
    .to(themeColors, { fogColor: "#001a24", underglowColor: "#00ffd8", ease: "none" }, 0);

    // Performance -> Silhouette Section (Section 2 -> 3)
    gsap.timeline({
        scrollTrigger: {
            trigger: "#silhouette",
            start: "top bottom",
            end: "top top",
            scrub: 1.2
        }
    })
    .to(scrollPosition, { x: -1.05, y: 0.0, z: 0.8, ease: "none" }, 0)
    .to(scrollRotation, { x: 0.12, y: Math.PI, z: 0, ease: "none" }, 0)
    .to(themeColors, { fogColor: "#260601", underglowColor: "#ff4d00", ease: "none" }, 0);

    // Silhouette -> Configurator Section (Section 3 -> 4)
    gsap.timeline({
        scrollTrigger: {
            trigger: "#configurator",
            start: "top bottom",
            end: "top top",
            scrub: 1.2
        }
    })
    .to(scrollPosition, { x: 0.75, y: 0.0, z: 0.58, ease: "none" }, 0)
    .to(scrollRotation, { x: 0.04, y: Math.PI * 1.78, z: 0, ease: "none" }, 0)
    .to(themeColors, { fogColor: "#14041d", underglowColor: "#b80c09", ease: "none" }, 0);

    // Configurator -> Garage Section (Section 4 -> 5)
    gsap.timeline({
        scrollTrigger: {
            trigger: "#garage",
            start: "top bottom",
            end: "top top",
            scrub: 1.2
        }
    })
    .to(scrollPosition, { x: 0.75, y: 0.0, z: 0.58, ease: "none" }, 0)
    .to(scrollRotation, { x: 0.05, y: Math.PI * 2.25, z: 0, ease: "none" }, 0)
    .to(themeColors, { fogColor: "#041a14", underglowColor: "#00ff66", ease: "none" }, 0);

    // Garage -> Outro (Section 5 -> 6 driving away over 1000vh)
    gsap.timeline({
        scrollTrigger: {
            trigger: "#outro",
            start: "top bottom",
            end: "bottom bottom", // scrubs over the entire 1000vh height
            scrub: 1.2
        }
    })
    .to(scrollPosition, { x: 0.0, y: 0.0, z: -6.0, ease: "none" }, 0)
    .to(scrollRotation, { x: 0, y: Math.PI * 3.0, z: 0, ease: "none" }, 0)
    .to(themeColors, { fogColor: "#000000", underglowColor: "#000000", ease: "none" }, 0);
}

/* ==========================================================================
   CONFIGURATOR INTERACTION (COLOR PICKER)
   ========================================================================== */
const colorOptions = document.querySelectorAll('.color-option');
const colorNameLabel = document.getElementById('color-name');

colorOptions.forEach(option => {
    option.addEventListener('click', function() {
        if (bodyMaterials.length === 0) return;
        
        // Update active class on color picker dots
        colorOptions.forEach(opt => opt.classList.remove('active'));
        this.classList.add('active');
        
        const hexColor = this.getAttribute('data-color');
        const colorName = this.getAttribute('data-name');
        
        // Update label text
        colorNameLabel.textContent = colorName;
        
        // Extract RGB elements
        const r = parseInt(hexColor.slice(1, 3), 16) / 255;
        const g = parseInt(hexColor.slice(3, 5), 16) / 255;
        const b = parseInt(hexColor.slice(5, 7), 16) / 255;
        
        // Smoothly animate Three.js paint material color using GSAP
        bodyMaterials.forEach(mat => {
            gsap.to(mat.color, {
                r: r,
                g: g,
                b: b,
                duration: 0.9,
                ease: "power2.out"
            });
            // Keep paint simple, solid, and non-metallic (satin solid finish)
            gsap.to(mat, {
                metalness: 0.1,
                roughness: 0.22,
                clearcoat: 0.1,
                clearcoatRoughness: 0.5,
                duration: 0.9,
                ease: "power2.out"
            });
        });
        
        // Synchronize underglow light and background wall spotlight color with paint choice!
        gsap.to(underglowLight.color, {
            r: r,
            g: g,
            b: b,
            duration: 0.9,
            ease: "power2.out"
        });
        
        gsap.to(backSpotlight.color, {
            r: r,
            g: g,
            b: b,
            duration: 0.9,
            ease: "power2.out"
        });
        
        // Subtle ripple scale animation on click
        gsap.fromTo(this, 
            { scale: 1.0 }, 
            { scale: 1.25, duration: 0.15, yoyo: true, repeat: 1, ease: "sine.inOut" }
        );
    });
});

/* ==========================================================================
   GARAGE INTERACTION (TELEMETRY CONTROLS)
   ========================================================================== */
let headlightsActive = false;
let scanActive = false;
let windowsActive = false;
let bonnetActive = false;

// Headlight spot light sources
let headlightLights = [];

// Toggle Headlights & Taillights (morphs the shared lightsMaterial and turns on SpotLights)
const btnLights = document.getElementById('btn-lights');
if (btnLights) {
    btnLights.addEventListener('click', function() {
        headlightsActive = !headlightsActive;
        this.classList.toggle('active', headlightsActive);
        
        // Emissive controls on headlights & taillights material
        if (lightsMaterials.length > 0) {
            lightsMaterials.forEach(mat => {
                // Determine emissive color (Vibrant retro-endurance yellow: r=1.0, g=0.75, b=0.0)
                gsap.to(mat.emissive, {
                    r: headlightsActive ? 1.0 : 0.0,
                    g: headlightsActive ? 0.75 : 0.0,
                    b: 0.0,
                    duration: 0.4
                });
                mat.emissiveIntensity = headlightsActive ? 8.0 : 0.0;
            });
        }
        
        // Setup 3D spotlight projections pointing forward (using yellow light) parented to loadedCarModel
        if (headlightsActive) {
            if (headlightLights.length === 0 && loadedCarModel) {
                // Front left spotlight (Vibrant endurance yellow)
                const leftSpot = new THREE.SpotLight(0xffaa00, 10, 18, Math.PI / 4.5, 0.5, 1);
                leftSpot.position.set(-0.65, 0.15, 1.8);
                const targetL = new THREE.Object3D();
                targetL.position.set(-0.65, 0.0, 6.0);
                loadedCarModel.add(targetL); // Parented to loadedCarModel so it spins with the car
                leftSpot.target = targetL;
                
                // Front right spotlight (Vibrant endurance yellow)
                const rightSpot = new THREE.SpotLight(0xffaa00, 10, 18, Math.PI / 4.5, 0.5, 1);
                rightSpot.position.set(0.65, 0.15, 1.8);
                const targetR = new THREE.Object3D();
                targetR.position.set(0.65, 0.0, 6.0);
                loadedCarModel.add(targetR); // Parented to loadedCarModel so it spins with the car
                rightSpot.target = targetR;
                
                loadedCarModel.add(leftSpot); // Parented to loadedCarModel so it spins with the car
                loadedCarModel.add(rightSpot);
                headlightLights.push(leftSpot, rightSpot);
            } else {
                headlightLights.forEach(light => {
                    gsap.to(light, { intensity: 10, duration: 0.4 });
                });
            }
        } else {
            headlightLights.forEach(light => {
                gsap.to(light, { intensity: 0, duration: 0.4 });
            });
        }
    });
}

// Toggle Chassis Scan (Holographic Wireframe scan of the car body paint)
const btnScan = document.getElementById('btn-scan');
if (btnScan) {
    btnScan.addEventListener('click', function() {
        if (bodyMaterials.length === 0) return;
        scanActive = !scanActive;
        this.classList.toggle('active', scanActive);
        
        bodyMaterials.forEach(mat => {
            // Toggle wireframe mode
            mat.wireframe = scanActive;
            
            // Animate properties for a glowing holographic mesh scan
            gsap.to(mat, {
                roughness: scanActive ? 0.75 : 0.22,
                metalness: scanActive ? 0.2 : 0.1,
                duration: 0.5,
                ease: "power2.out"
            });
        });
        
        // Flash spotlight glow behind the car on chassis scan trigger
        if (scanActive) {
            gsap.fromTo(backSpotlight, { intensity: 5 }, { intensity: 30, duration: 0.25, yoyo: true, repeat: 1 });
        }
    });
}

// Toggle Swing Windows (Cabin inspection: fades glass windows and zooms camera closer to check interior)
const btnWindow = document.getElementById('btn-window');
if (btnWindow) {
    btnWindow.addEventListener('click', function() {
        windowsActive = !windowsActive;
        this.classList.toggle('active', windowsActive);
        
        // Fade window glass for cockpit peek
        if (carParts.glass.length > 0) {
            carParts.glass.forEach(node => {
                if (node.material) {
                    const mats = Array.isArray(node.material) ? node.material : [node.material];
                    mats.forEach(mat => {
                        gsap.to(mat, {
                            opacity: windowsActive ? 0.08 : 1.0,
                            transparent: true,
                            duration: 0.8
                        });
                    });
                }
            });
        }
    });
}

// Toggle Bonnet (Toggles the glowing 3D holographic engine projection over the engine bay)
const btnBonnet = document.getElementById('btn-bonnet');
if (btnBonnet) {
    btnBonnet.addEventListener('click', function() {
        bonnetActive = !bonnetActive;
        this.classList.toggle('active', bonnetActive);
        
        if (engineHologram) {
            engineHologram.visible = bonnetActive;
            engineHologram.children.forEach(child => {
                gsap.to(child.material, {
                    opacity: bonnetActive ? 0.75 : 0.0,
                    duration: 0.6
                });
            });
        }
    });
}

/* ==========================================================================
   RENDER LOOP (INTEGRATION OF SCROLL + MOUSE MOTION)
   ========================================================================== */
const clock = new THREE.Clock();

function tick() {
    const elapsedTime = clock.getElapsedTime();
    
    // 1. Calculate scroll velocity from Lenis smooth scroll to drive race speed
    const scrollVelocity = Math.abs(lenis.velocity) || 0;
    const speedMultiplier = 1.0 + (scrollVelocity * 0.12); // Speed lines zoom faster on scroll
    
    // Calculate scroll progress for outro Section 6 (where z goes from 0.58 down to -6.0)
    let scrollProgress6 = 0;
    if (scrollPosition.z < 0.58) {
        scrollProgress6 = Math.max(0, Math.min(1, (0.58 - scrollPosition.z) / 6.58));
    }

    // Calculate driving progress (only starts after rotation is complete, progress >= 0.20)
    let driveProgress = 0;
    if (scrollProgress6 >= 0.20) {
        driveProgress = (scrollProgress6 - 0.20) / 0.80; // goes from 0.0 to 1.0
    }
    
    // Update synthesized engine audio depending on scroll segment (only active in outro Section 6)
    if (scrollPosition.z < 0.0) {
        if (!audioCtx) {
            initEngineSound();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        
        if (engineGain) {
            if (scrollProgress6 > 0.88) {
                // Stopped at destination: soft idle rumble
                engineGain.gain.setValueAtTime(0.04, audioCtx.currentTime);
                if (engineOsc) {
                    engineOsc.frequency.setValueAtTime(32, audioCtx.currentTime);
                }
            } else if (driveProgress > 0.0) {
                // Running: engine pitch revs up as they speed away
                engineGain.gain.setValueAtTime(driveProgress * 0.18, audioCtx.currentTime);
                if (engineOsc) {
                    const freq = 32 + (driveProgress * 130);
                    engineOsc.frequency.setValueAtTime(freq, audioCtx.currentTime);
                }
            } else {
                // Turning around: low engine hum
                engineGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
                if (engineOsc) {
                    engineOsc.frequency.setValueAtTime(38, audioCtx.currentTime);
                }
            }
        }
    } else {
        // Silenced in all other sections
        if (engineGain) {
            engineGain.gain.setValueAtTime(0.0, audioCtx.currentTime);
        }
    }
    
    // 2. Scroll the grid floor helper backward to simulate speed (seamlessly wraps at 1.0 unit)
    gridHelper.position.z += 0.012 * speedMultiplier;
    if (gridHelper.position.z >= 1.0) {
        gridHelper.position.z -= 1.0;
    }
    
    // 3. Update particle speed lines (streaks travel along Z)
    if (particleSystem) {
        const positions = particleGeo.attributes.position;
        for (let i = 0; i < particleCount; i++) {
            let z = positions.getZ(i);
            z += particleVelocities[i] * speedMultiplier;
            if (z > 5.5) {
                z = -14.5; // Wrap back in distance
            }
            positions.setZ(i, z);
        }
        positions.needsUpdate = true;
    }
    
    // 4. Scroll and color-morph neon light rings
    if (rings.length > 0 && window.themeColors) {
        const activeColor = new THREE.Color(window.themeColors.underglowColor);
        rings.forEach((ring, idx) => {
            ring.position.z += 0.02 * speedMultiplier;
            if (ring.position.z > 5.5) {
                ring.position.z = -17.0; // Wrap back in distance
            }
            
            // Adjust ring opacity based on Z depth (fade in at far distance, fade out near camera)
            const ringZ = ring.position.z;
            if (ringZ < -12) {
                ring.material.opacity = (ringZ + 17) * 0.012; 
            } else if (ringZ > 1) {
                ring.material.opacity = Math.max(0, (5.5 - ringZ) * 0.02);
            } else {
                ring.material.opacity = 0.06;
            }
            
            // Morph ring colors to match active segment track color
            ring.material.color.copy(activeColor);
        });
    }
    
    // 5. Morph WebGL fog color, background clear color, and page background color
    if (window.themeColors) {
        const targetFogHex = window.themeColors.fogColor;
        const targetColorObj = new THREE.Color(targetFogHex);
        
        // Morph scene fog color and renderer clear background
        scene.fog.color.lerp(targetColorObj, 0.05);
        renderer.setClearColor(scene.fog.color);
        
        // Match CSS body background color for flawless integration
        document.body.style.backgroundColor = targetFogHex;
        
        // Morph underglow, back wall spotlight, and road grid lines (if not in final configurator/garage section)
        const activeThemeColor = new THREE.Color(window.themeColors.underglowColor);
        if (scrollPosition.z < 0.9) {
            underglowLight.color.lerp(activeThemeColor, 0.05);
            backSpotlight.color.lerp(activeThemeColor, 0.05);
        }
        gridHelper.material.color.lerp(activeThemeColor, 0.05);
    }

    // Update turntable rotation and visibility depending on car layout (shown when left or right)
    if (turntable && loadedCarModel) {
        // Show turntable only when car is left/right (z > 0.4) and NOT in the final driving outro (scrollProgress6 > 0.05)
        let targetScale = 0.0;
        if (scrollPosition.z > 0.4 && scrollProgress6 < 0.05) {
            targetScale = 1.0;
            turntable.visible = true;
        }
        
        // Smoothly LERP the turntable scale to prevent rigid popping
        turntable.scale.x += (targetScale - turntable.scale.x) * 0.075;
        turntable.scale.y += (targetScale - turntable.scale.y) * 0.075;
        turntable.scale.z += (targetScale - turntable.scale.z) * 0.075;
        
        if (turntable.scale.x < 0.01) {
            turntable.visible = false;
            // Reset local car rotation when turntable is hidden
            loadedCarModel.rotation.y = 0;
            turntable.rotation.y = 0;
        } else {
            // Match the car's horizontal position but keep Y static (resting on the floor)
            turntable.position.x = carGroup.position.x;
            turntable.position.z = carGroup.position.z;
            turntable.position.y = -0.50; // Rock-solid on the floor!
            
            // Slow, sleek turntable rotation
            const spinAngle = elapsedTime * 0.22;
            loadedCarModel.rotation.y = spinAngle;
            turntable.rotation.y = spinAngle;
        }
    }

    // Slide plants backward based on drive progress (starts only after car has completely turned around)
    if (natureGroup) {
        if (driveProgress > 0.01 && driveProgress < 0.98) {
            natureGroup.visible = true;
            plants.forEach((tree, idx) => {
                const initialZ = -idx * 1.5 - 2.0;
                // Move trees backward as a function of drive progress
                const travelDistance = driveProgress * 140; // Travel over a much longer road distance!
                let currentZ = initialZ + travelDistance;
                // Loop infinitely
                if (currentZ > 5) {
                    currentZ = ((currentZ - 5) % 45) - 40;
                }
                tree.position.z = currentZ;
            });
        } else {
            natureGroup.visible = false;
        }
    }

    // Tire dust particle animations (spray/blow from rear tires towards screen)
    if (dustParticles && dustMat) {
        const positions = dustParticles.geometry.attributes.position.array;
        if (driveProgress > 0.01 && driveProgress < 0.95) {
            dustMat.opacity = Math.min(0.35, driveProgress * 2.5); // fade in dust
            
            for (let i = 0; i < dustCount; i++) {
                // If particle is hidden or goes past screen, reset it at the car's tires
                if (positions[i * 3 + 2] > 5.4 || positions[i * 3 + 2] > 90.0) {
                    const isLeft = Math.random() > 0.5;
                    // Spawn near left or right rear tire (rotated facing away, so rear tires are closest to camera at z+1.2)
                    positions[i * 3] = carGroup.position.x + (isLeft ? -0.65 : 0.65) + (Math.random() - 0.5) * 0.15;
                    positions[i * 3 + 1] = -0.48 + Math.random() * 0.06;
                    positions[i * 3 + 2] = carGroup.position.z + 1.2 + Math.random() * 0.5; // start behind rear wheels
                } else {
                    // Update coordinates
                    positions[i * 3] += dustVelocities[i].x;
                    positions[i * 3 + 1] += dustVelocities[i].y;
                    positions[i * 3 + 2] += dustVelocities[i].z; // move towards screen
                }
            }
            dustParticles.geometry.attributes.position.needsUpdate = true;
        } else {
            dustMat.opacity = 0.0;
            // Hide positions far away
            for (let i = 0; i < dustCount; i++) {
                positions[i * 3 + 2] = 99.0;
            }
            dustParticles.geometry.attributes.position.needsUpdate = true;
        }
    }

    // Update and spin holographic engine projection
    if (engineHologram && engineHologram.visible && loadedCarModel) {
        engineHologram.position.copy(carGroup.position);
        engineHologram.position.y += 0.22;
        engineHologram.position.z += 0.15; // Position at the rear deck lid area
        
        // Spin to simulate active diagnostic telemetry scanning
        engineHologram.rotation.y = elapsedTime * 0.9;
    }

    // Calculate canvas opacity and signboard visibility
    let canvasOpacity = 1.0;
    if (scrollProgress6 > 0.0) {
        if (scrollProgress6 > 0.88) {
            // Fade out the car as it reaches the destination (longer scroll before fading!)
            canvasOpacity = Math.max(0, 1.0 - (scrollProgress6 - 0.88) * 8.33);
        }
        
        // Show board sign at the end
        const sign = document.getElementById('destination-sign');
        if (sign) {
            if (scrollProgress6 > 0.90) {
                sign.classList.add('visible');
            } else {
                sign.classList.remove('visible');
            }
        }
    } else {
        const sign = document.getElementById('destination-sign');
        if (sign) sign.classList.remove('visible');
    }
    
    // Set canvas opacity style
    if (canvas) {
        canvas.style.opacity = canvasOpacity;
    }

    // Compute slow vertical breathing oscillation (only upward to prevent wheel-floor clipping)
    const floatOscillation = (Math.sin(elapsedTime * 1.6) + 1.0) * 0.006;
    
    // Set targets purely based on GSAP scroll coordinates (Mouse parallax disabled)
    const targetRotationY = scrollRotation.y;
    const targetRotationX = scrollRotation.x;
    
    const targetPositionX = scrollPosition.x;
    const targetPositionY = scrollPosition.y + floatOscillation;
    
    // If windows are open in Section 5 (Z >= 0.5), zoom camera in on cockpit!
    const zoomOffset = (windowsActive && scrollPosition.z >= 0.5) ? 0.38 : 0.0;
    const targetPositionZ = scrollPosition.z + zoomOffset;
    
    // Smooth transition interpolation (Lerp) to targets
    carGroup.rotation.y += (targetRotationY - carGroup.rotation.y) * 0.075;
    carGroup.rotation.x += (targetRotationX - carGroup.rotation.x) * 0.075;
    
    carGroup.position.x += (targetPositionX - carGroup.position.x) * 0.075;
    carGroup.position.y += (targetPositionY - carGroup.position.y) * 0.075;
    carGroup.position.z += (targetPositionZ - carGroup.position.z) * 0.075;
    
    // Render the scene
    renderer.render(scene, camera);
    
    // Re-loop
    window.requestAnimationFrame(tick);
}

// Start loop
tick();
