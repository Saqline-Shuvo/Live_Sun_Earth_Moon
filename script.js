// ==========================================
// 1. Scene, Camera, Renderer Setup
// ==========================================
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.getElementById('canvas-container').appendChild(renderer.domElement);

const textureLoader = new THREE.TextureLoader();

const moonTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/moon_1024.jpg');
const earthTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg');
const sunTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/lava/lavatile.jpg');

// ==========================================
// 2. Stars Setup
// ==========================================
let starMaterial;

function createCircleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.8)');
  gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.1)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 16);

  return new THREE.CanvasTexture(canvas);
}

function createStars() {
  const starCount = 4000;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 1600;
    positions[i3 + 1] = (Math.random() - 0.5) * 1600;
    positions[i3 + 2] = (Math.random() - 0.5) * 1600;

    const colorType = Math.random();
    if (colorType > 0.85) {
      colors[i3] = 0.6; colors[i3 + 1] = 0.8; colors[i3 + 2] = 1;
    } else if (colorType > 0.70) {
      colors[i3] = 1; colors[i3 + 1] = 0.9; colors[i3 + 2] = 0.6;
    } else {
      colors[i3] = 1; colors[i3 + 1] = 1; colors[i3 + 2] = 1;
    }
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  starMaterial = new THREE.PointsMaterial({
    size: 2.5,
    map: createCircleTexture(),
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    opacity: 0.85
  });

  scene.add(new THREE.Points(geometry, starMaterial));
}

createStars();

// ==========================================
// 3. Objects (Earth + Atmosphere, Sun, Moon)
// ==========================================

// EARTH
const earth = new THREE.Mesh(
  new THREE.SphereGeometry(5, 64, 64),
  new THREE.MeshStandardMaterial({ map: earthTexture, roughness: 0.65 })
);
earth.rotation.z = 0.4084; // 23.44 degree axial tilt
earth.position.set(0, 0, 0);
scene.add(earth);

// EARTH ATMOSPHERE / OZONE LAYER (Subtle Cyan-Blue Glow)
const atmosphereMesh = new THREE.Mesh(
  new THREE.SphereGeometry(5.22, 64, 64),
  new THREE.MeshBasicMaterial({
    color: 0x00bfff, // Cyan/Bright Blue Ozone tone
    transparent: true,
    opacity: 0.22,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending
  })
);
earth.add(atmosphereMesh);

// SUN (Space Realistic White with Soft Warm Corona)
sunTexture.wrapS = THREE.RepeatWrapping;
sunTexture.wrapT = THREE.RepeatWrapping;
sunTexture.repeat.set(2, 2);

const sun = new THREE.Mesh(
  new THREE.SphereGeometry(12, 32, 32),
  new THREE.MeshStandardMaterial({ 
    map: sunTexture, 
    color: 0xffffff,          // Pure Sun White
    emissive: 0xfffdfa,       // Bright Solar Radiation Light
    emissiveIntensity: 1.5,
    roughness: 0.2
  })
);
sun.position.set(-150, 0, 0);
scene.add(sun);

// Outer Solar Corona/Glow Layer
const sunGlow = new THREE.Mesh(
  new THREE.SphereGeometry(14, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xfff5e6, transparent: true, opacity: 0.3, side: THREE.BackSide })
);
sun.add(sunGlow);

// PointLight Emitting Crisp Sunlight
const pointLight = new THREE.PointLight(0xffffff, 2.7, 2000);
pointLight.position.copy(sun.position);
scene.add(pointLight);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.12);
scene.add(ambientLight);

// MOON & ORBIT
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(1.35, 32, 32),
  new THREE.MeshStandardMaterial({ map: moonTexture, roughness: 0.9 })
);
scene.add(moon);

const moonOrbitRadius = 22;
const orbitMesh = new THREE.Mesh(
  new THREE.RingGeometry(moonOrbitRadius - 0.05, moonOrbitRadius + 0.05, 128),
  new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.2 })
);
orbitMesh.rotation.x = Math.PI / 2;
scene.add(orbitMesh);

camera.position.set(0, 20, 60);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// ==========================================
// 4. Astronomical & Time Calculation Logic
// ==========================================
const datePicker = document.getElementById('date-picker');
const speedSelect = document.getElementById('time-speed');
const locBtn = document.getElementById('loc-btn');
const locStatus = document.getElementById('loc-status');

let currentLat = 23.8103;
let currentLng = 90.4125;

let simDate = new Date();

function syncDatePickerUI(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  datePicker.value = `${y}-${m}-${d}`;
}

syncDatePickerUI(simDate);

function formatTime(dateObj) {
  if (!dateObj || isNaN(dateObj.getTime())) return "No rise/set today";
  return dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function radToDeg(rad) {
  return (rad * (180 / Math.PI)).toFixed(1);
}

function updateSimulationState(date) {
  // 1. Precise Earth Rotation
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const dayProgress = utcHours / 24; 
  
  earth.rotation.y = (dayProgress * Math.PI * 2) - Math.PI / 2;

  // 2. Display Time in UI
  document.getElementById('sim-time').innerText = date.toLocaleTimeString('en-US', { hour12: true });

  // 3. Moon Phase & Position via SunCalc
  const moonIllum = SunCalc.getMoonIllumination(date);
  const illuminatedPercent = (moonIllum.fraction * 100).toFixed(1);
  const phaseValue = moonIllum.phase;

  let phaseName = "";
  if (phaseValue < 0.03 || phaseValue > 0.97) phaseName = "New Moon";
  else if (phaseValue >= 0.03 && phaseValue < 0.22) phaseName = "Waxing Crescent";
  else if (phaseValue >= 0.22 && phaseValue < 0.28) phaseName = "First Quarter";
  else if (phaseValue >= 0.28 && phaseValue < 0.47) phaseName = "Waxing Gibbous";
  else if (phaseValue >= 0.47 && phaseValue < 0.53) phaseName = "Full Moon";
  else if (phaseValue >= 0.53 && phaseValue < 0.72) phaseName = "Waning Gibbous";
  else if (phaseValue >= 0.72 && phaseValue < 0.78) phaseName = "Last Quarter";
  else phaseName = "Waning Crescent";

  document.getElementById('phase-name').innerText = phaseName;
  document.getElementById('phase-illumination').innerText = `${illuminatedPercent}%`;

  const moonTimes = SunCalc.getMoonTimes(date, currentLat, currentLng);
  document.getElementById('moon-rise').innerText = formatTime(moonTimes.rise);
  document.getElementById('moon-set').innerText = formatTime(moonTimes.set);

  const moonPos = SunCalc.getMoonPosition(date, currentLat, currentLng);
  document.getElementById('moon-altitude').innerText = `${radToDeg(moonPos.altitude)}°`;
  document.getElementById('moon-azimuth').innerText = `${radToDeg(moonPos.azimuth + Math.PI)}°`;

  // 4. Update Moon Orbit Coordinates
  const phaseAngle = phaseValue * Math.PI * 2;
  const MOON_INCLINATION = 0.0897;

  moon.position.x = Math.cos(phaseAngle) * moonOrbitRadius;
  moon.position.z = Math.sin(phaseAngle) * moonOrbitRadius;
  moon.position.y = Math.sin(phaseAngle) * (moonOrbitRadius * Math.sin(MOON_INCLINATION));
  
  moon.rotation.y = phaseAngle + Math.PI / 2;
}

datePicker.addEventListener('change', () => {
  const val = datePicker.value;
  if (val) {
    const [y, m, d] = val.split('-').map(Number);
    simDate.setFullYear(y, m - 1, d);
    updateSimulationState(simDate);
  }
});

locBtn.addEventListener('click', () => {
  if (navigator.geolocation) {
    locStatus.innerText = "Finding location...";
    navigator.geolocation.getCurrentPosition(
      (position) => {
        currentLat = position.coords.latitude;
        currentLng = position.coords.longitude;
        locStatus.innerText = "Location updated!";
        updateSimulationState(simDate);
      },
      () => { locStatus.innerText = "Access denied. Using default."; }
    );
  }
});

// ==========================================
// 5. Continuous Animation Loop
// ==========================================
let clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta(); 
  const elapsedTime = clock.getElapsedTime();
  const speedMultiplier = parseFloat(speedSelect.value) || 1;

  simDate = new Date(simDate.getTime() + (delta * 1000 * speedMultiplier));
  updateSimulationState(simDate);

  if (starMaterial) {
    starMaterial.opacity = 0.75 + Math.sin(elapsedTime * 2.0) * 0.15;
  }

  sun.rotation.y += 0.0008;

  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// ==========================================
// 6. Drag & Drop Panel (Mouse + Touch)
// ==========================================
const draggablePanel = document.getElementById('draggable-panel');
const panelHeader = document.getElementById('panel-header');
const toggleBtn = document.getElementById('toggle-btn');
const panelBody = document.getElementById('panel-body');

toggleBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  panelBody.classList.toggle('collapsed');
  
  if (panelBody.classList.contains('collapsed')) {
    toggleBtn.innerText = '+';
    toggleBtn.title = 'Expand';
  } else {
    toggleBtn.innerText = '−';
    toggleBtn.title = 'Minimize';
  }
});

let isDragging = false;
let offsetX = 0;
let offsetY = 0;

function startDrag(clientX, clientY, target) {
  if (target === toggleBtn) return;
  isDragging = true;
  controls.enabled = false;
  offsetX = clientX - draggablePanel.offsetLeft;
  offsetY = clientY - draggablePanel.offsetTop;
}

function moveDrag(clientX, clientY) {
  if (!isDragging) return;

  let x = clientX - offsetX;
  let y = clientY - offsetY;

  const maxX = window.innerWidth - draggablePanel.offsetWidth;
  const maxY = window.innerHeight - draggablePanel.offsetHeight;

  x = Math.max(0, Math.min(x, maxX));
  y = Math.max(0, Math.min(y, maxY));

  draggablePanel.style.left = `${x}px`;
  draggablePanel.style.top = `${y}px`;
}

function stopDrag() {
  if (isDragging) {
    isDragging = false;
    controls.enabled = true;
  }
}

// Mouse Events
panelHeader.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY, e.target));
document.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
document.addEventListener('mouseup', stopDrag);

// Touch Events
panelHeader.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) {
    startDrag(e.touches[0].clientX, e.touches[0].clientY, e.target);
  }
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (isDragging && e.touches.length === 1) {
    moveDrag(e.touches[0].clientX, e.touches[0].clientY);
  }
}, { passive: true });

document.addEventListener('touchend', stopDrag);