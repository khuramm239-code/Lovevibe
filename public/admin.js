const loginScreen = document.getElementById('loginScreen');
const adminMain   = document.getElementById('adminMain');
const passInput   = document.getElementById('passwordInput');
const loginBtn    = document.getElementById('loginBtn');
const loginError  = document.getElementById('loginError');
const fileGrid    = document.getElementById('fileGrid');
const photoCount  = document.getElementById('photoCount');
let adminPass     = '';

const canvas = document.getElementById('matrix');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth; canvas.height = window.innerHeight;
const cols = Math.floor(canvas.width / 16);
const drops = Array(cols).fill(1);
const chars = '01ABCDEF#$%&*Ƽ';
setInterval(() => {
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0ff';
  ctx.font = '15px monospace';
  drops.forEach((y, i) => {
    ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 16, y * 16);
    if (y * 16 > canvas.height && Math.random() > 0.975) drops[i] = 0;
    drops[i]++;
  });
}, 50);

function playSafeOpenSound() {
  const actx = new (window.AudioContext || window.webkitAudioContext)();
  const now = actx.currentTime;

  const o1 = actx.createOscillator();
  const g1 = actx.createGain();
  o1.type = 'sine'; o1.frequency.setValueAtTime(120, now);
  o1.frequency.exponentialRampToValueAtTime(40, now + 0.4);
  g1.gain.setValueAtTime(0.6, now);
  g1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
  o1.connect(g1).connect(actx.destination);
  o1.start(now); o1.stop(now + 0.5);

  const o2 = actx.createOscillator();
  const g2 = actx.createGain();
  o2.type = 'square'; o2.frequency.setValueAtTime(900, now + 0.1);
  o2.frequency.exponentialRampToValueAtTime(300, now + 0.9);
  g2.gain.setValueAtTime(0.08, now + 0.1);
  g2.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
  o2.connect(g2).connect(actx.destination);
  o2.start(now + 0.1); o2.stop(now + 1.1);

  const o3 = actx.createOscillator();
  const g3 = actx.createGain();
  o3.type = 'triangle'; o3.frequency.setValueAtTime(660, now + 1.2);
  o3.frequency.setValueAtTime(880, now + 1.5);
  g3.gain.setValueAtTime(0.2, now + 1.2);
  g3.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
  o3.connect(g3).connect(actx.destination);
  o3.start(now + 1.2); o3.stop(now + 2.0);
}

loginBtn.addEventListener('click', async () => {
  const password = passInput.value;
  if (!password) { loginError.textContent = 'Enter password!'; return; }

  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  });
  if (!res.ok) { loginError.textContent = '❌ Wrong password'; return; }

  adminPass = password;
  loginError.textContent = '✅ Access granted. Opening safe...';

  const safe = document.querySelector('.safe-lock');
  safe.classList.add('opening');
  playSafeOpenSound();

  try {
    const utter = new SpeechSynthesisUtterance('Welcome to the zone');
    utter.lang = 'en-US';
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  } catch (e) {}

  setTimeout(() => {
    loginScreen.classList.add('hidden');
    adminMain.classList.remove('hidden');
    loadFiles();
  }, 2200);
});

async function loadFiles() {
  const res = await fetch('/api/admin/files', {
    headers: { 'x-admin-password': adminPass }
  });
  const data = await res.json();
  const files = data.files || [];
  photoCount.textContent = `Files: ${files.length}`;
  fileGrid.innerHTML = '';
  files.forEach(f => {
    const div = document.createElement('div');
    div.className = 'file-card';

    if (f.type === 'video') {
      div.innerHTML = `
        <video src="${f.url}" controls></video>
        <div class="fname">${f.name}</div>
        <button onclick="deleteFile('${f.name}')">🗑 Delete</button>
      `;
    } else {
      div.innerHTML = `
        <img src="${f.url}"/>
        <div class="fname">${f.name}</div>
        <button onclick="deleteFile('${f.name}')">🗑 Delete</button>
      `;
    }
    fileGrid.appendChild(div);
  });
}

async function deleteFile(name) {
  await fetch(`/api/admin/files/${name}`, {
    method: 'DELETE',
    headers: { 'x-admin-password': adminPass }
  });
  loadFiles();
}

window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});