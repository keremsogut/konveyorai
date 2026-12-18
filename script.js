const voltageSlider = document.getElementById('voltageSlider');
const voltageValue = document.getElementById('voltageValue');
const beltTrack = document.getElementById('beltTrack');
const productsLayer = document.getElementById('productsLayer');
const simStage = document.getElementById('simStage');
const camBeam = document.getElementById('camBeam');
const pcStatus = document.getElementById('pcStatus');
const arduinoLed = document.getElementById('arduinoLed');
const servoArm = document.getElementById('servoArm');
const okCountEl = document.getElementById('okCount');
const defectCountEl = document.getElementById('defectCount');

const spawnOkBtn = document.getElementById('spawnOkBtn');
const spawnDefectBtn = document.getElementById('spawnDefectBtn');
const autoToggleBtn = document.getElementById('autoToggleBtn');

let voltage = 5.0;
let autoSpawn = true;
let okCount = 0;
let defectCount = 0;

function updateBeltSpeed() {
  voltage = parseFloat(voltageSlider.value);
  voltageValue.textContent = `${voltage.toFixed(1)} V`;
  // Higher voltage -> shorter animation duration -> faster belt
  const duration = Math.max(0.45, 3.2 - voltage * 0.28);
  beltTrack.style.setProperty('--belt-duration', `${duration.toFixed(2)}s`);
}

voltageSlider.addEventListener('input', updateBeltSpeed);
updateBeltSpeed();

function spawnProduct(type) {
  const el = document.createElement('div');
  el.className = `product-box ${type}`;
  el.textContent = type === 'ok' ? '✓' : '✕';
  productsLayer.appendChild(el);

  const stageWidth = simStage.clientWidth;
  const camX = stageWidth * 0.16;
  const servoX = stageWidth - 175;
  const binX = stageWidth - 85;

  let x = 24;
  let y = 150;
  let scanned = false;
  let sorted = false;

  function step() {
    // Speed scales with voltage
    const speed = 1.2 + (voltage - 3) * 0.45;
    x += speed;

    // ESP32-CAM scan zone (at the start of the belt)
    if (!scanned && x >= camX - 10) {
      scanned = true;
      camBeam.classList.add('active');
      pcStatus.textContent = type === 'ok' ? 'Sağlam Ürün ✓' : 'Hatalı Ürün ✕';
      pcStatus.style.color = type === 'ok' ? '#34d399' : '#f87171';

      setTimeout(() => camBeam.classList.remove('active'), 220);

      // Servo motor activates 5 seconds after ESP32-CAM detects the product
      setTimeout(() => {
        arduinoLed.className = `arduino-led ${type}`;
        servoArm.className = `servo-arm ${type === 'ok' ? 'to-ok' : 'to-defect'}`;
      }, 4650);
    }

    // Servo diversion at end of belt
    if (x >= servoX) {
      const progress = Math.min(1, (x - servoX) / Math.max(40, binX - servoX));
      y = type === 'ok' ? 150 - progress * 48 : 150 + progress * 48;
    }

    el.style.left = `${x}px`;
    el.style.top = `${y}px`;

    if (x >= binX && !sorted) {
      sorted = true;
      if (type === 'ok') {
        okCount++;
        okCountEl.textContent = okCount;
      } else {
        defectCount++;
        defectCountEl.textContent = defectCount;
      }
      el.remove();
      return;
    }

    requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

spawnOkBtn.addEventListener('click', () => spawnProduct('ok'));
spawnDefectBtn.addEventListener('click', () => spawnProduct('defect'));

autoToggleBtn.addEventListener('click', () => {
  autoSpawn = !autoSpawn;
  autoToggleBtn.textContent = `Otomatik Akış: ${autoSpawn ? 'Açık' : 'Kapalı'}`;
});

// Auto-spawn loop
setInterval(() => {
  if (!autoSpawn) return;
  const type = Math.random() > 0.35 ? 'ok' : 'defect';
  spawnProduct(type);
}, 2400);

// Karanlık / Aydınlık Tema Geçişi (Varsayılan: Karanlık)
const themeToggle = document.getElementById('themeToggle');
if (themeToggle) {
  const themeIcon = themeToggle.querySelector('.theme-icon');
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('konveyor-theme') || 'dark';
  root.setAttribute('data-theme', savedTheme);
  themeIcon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('konveyor-theme', next);
    themeIcon.textContent = next === 'dark' ? '☀️' : '🌙';
  });
}
