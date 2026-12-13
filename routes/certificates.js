const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_SIZE = 2 * 1024 * 1024; // 2MB

// Allowed types: mimetype -> extension saved on disk
const ALLOWED = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    // Name sent by the user (form field "name"), cleaned so it cannot
    // contain slashes or "../" (path traversal). Month is optional.
    const clean = (s) => String(s || '').trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
    const name = clean(req.body.name) || 'certificate';
    const month = clean(req.body.month);
    const base = [name, month, Date.now()].filter(Boolean).join('_');
    cb(null, base + ALLOWED[file.mimetype]);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const okExt = ['.pdf', '.jpg', '.jpeg', '.png'].includes(ext);
  if (ALLOWED[file.mimetype] && okExt) return cb(null, true);
  const err = new Error('Only PDF, JPG and PNG files are allowed');
  err.code = 'INVALID_FILE_TYPE';
  cb(err);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_SIZE, files: 1 } });

// IMPORTANT: send the text fields (name, month) BEFORE the file in the form-data,
// otherwise multer has not read them yet when it builds the filename.
router.post('/', upload.single('certificate'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Use field name "certificate"' });
  }
  res.status(201).json({
    message: 'Certificate uploaded',
    savedAs: req.file.filename,
    type: req.file.mimetype,
    sizeBytes: req.file.size,
  });
});

// Lists saved certificates (names, sizes, dates only; the files themselves are not served)
router.get('/', (req, res) => {
  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return res.status(500).json({ error: 'Could not read uploads folder' });
    const list = files
      .map((file) => {
        const stats = fs.statSync(path.join(UPLOAD_DIR, file));
        return { file, sizeBytes: stats.size, uploadedAt: stats.mtime.toISOString() };
      })
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    res.json(list);
  });
});

const errorHandler = (err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large. Maximum size is 2MB' });
  }
  if (err.code === 'INVALID_FILE_TYPE' || err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
};

module.exports = { router, errorHandler, UPLOAD_DIR };