require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Mughal007*';

const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

const memeLines = require('./memes.js');

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

// ---------- MULTER STORAGE ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || (file.mimetype.startsWith('video') ? '.webm' : '.jpg');
    const name = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  }
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } });

// ---------- ADMIN AUTH ----------
function auth(req, res, next) {
  const pass = req.headers['x-admin-password'];
  if (pass !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Unauthorized' });
  next();
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) return res.json({ ok: true });
  return res.status(401).json({ ok: false, error: 'Wrong password' });
});

// ---------- UPLOAD ENDPOINTS ----------
app.post('/api/upload/spy', upload.single('file'), (req, res) => {
  res.json({ ok: true, file: `/uploads/${req.file.filename}` });
});

app.post('/api/upload/selfie', upload.single('file'), (req, res) => {
  res.json({ ok: true, file: `/uploads/${req.file.filename}` });
});

app.post('/api/upload/feature', upload.single('file'), (req, res) => {
  res.json({ ok: true, file: `/uploads/${req.file.filename}`, category: req.body.category || 'misc' });
});

app.post('/api/upload/video', upload.single('file'), (req, res) => {
  res.json({ ok: true, file: `/uploads/${req.file.filename}` });
});

app.post('/api/meme', upload.single('file'), (req, res) => {
  const line = memeLines[Math.floor(Math.random() * memeLines.length)];
  res.json({ ok: true, file: `/uploads/${req.file.filename}`, meme: line });
});

// ---------- RANDOM MEME TEXT ----------
app.get('/api/meme-text', (req, res) => {
  res.json({ text: memeLines[Math.floor(Math.random() * memeLines.length)] });
});

// ---------- ADMIN: LIST ALL ----------
app.get('/api/admin/files', auth, (req, res) => {
  const files = fs.readdirSync(UPLOAD_DIR).map(f => {
    const stat = fs.statSync(path.join(UPLOAD_DIR, f));
    const isVideo = /\.(webm|mp4|mov)$/i.test(f);
    return {
      name: f,
      url: `/uploads/${f}`,
      type: isVideo ? 'video' : 'image',
      size: stat.size,
      time: stat.mtime
    };
  }).sort((a, b) => b.time - a.time);
  res.json({ files });
});

// ---------- DELETE ----------
app.delete('/api/admin/files/:name', auth, (req, res) => {
  const p = path.join(UPLOAD_DIR, req.params.name);
  if (fs.existsSync(p)) fs.unlinkSync(p);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`LoveVibe running: http://localhost:${PORT}`));