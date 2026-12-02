import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const MB = 1024 * 1024;

export const UPLOAD_RULES = {
  image: {
    maxBytes: 8 * MB,
    mimes: new Set(['image/jpeg', 'image/png', 'image/webp']),
    exts: new Set(['.jpg', '.jpeg', '.png', '.webp']),
    label: 'JPEG, PNG or WebP image (max 8 MB)',
  },
  audio: {
    maxBytes: 20 * MB,
    mimes: new Set(['audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/wave']),
    exts: new Set(['.mp3', '.ogg', '.wav']),
    label: 'MP3, OGG or WAV audio (max 20 MB)',
  },
  video: {
    maxBytes: 100 * MB,
    mimes: new Set(['video/mp4', 'video/webm']),
    exts: new Set(['.mp4', '.webm']),
    label: 'MP4 or WebM video (max 100 MB)',
  },
  model3d: {
    maxBytes: 30 * MB,
    mimes: new Set(['model/gltf-binary', 'application/octet-stream', 'model/gltf+json']),
    exts: new Set(['.glb']),
    label: 'GLB 3D model (max 30 MB)',
  },
};

export const MAX_ANY_UPLOAD_BYTES = 100 * MB;

export function inferMediaTypeFromExt(filename) {
  const ext = path.extname(filename || '').toLowerCase();
  for (const [type, rule] of Object.entries(UPLOAD_RULES)) {
    if (rule.exts.has(ext)) return type;
  }
  return null;
}

export function validateUploadedFile(file, requestedType) {
  if (!file) return { valid: false, message: 'No file provided.' };
  const ext = path.extname(file.originalname || '').toLowerCase();
  const type = requestedType || inferMediaTypeFromExt(file.originalname);
  const rule = UPLOAD_RULES[type];
  if (!rule) {
    return { valid: false, message: 'Unsupported media type.' };
  }
  if (!rule.exts.has(ext) || !rule.mimes.has(file.mimetype)) {
    return { valid: false, message: `Invalid file format for ${type}. Allowed: ${rule.label}.` };
  }
  if (file.size > rule.maxBytes) {
    return { valid: false, message: `File too large for ${type}. Allowed: ${rule.label}.` };
  }
  return { valid: true, type, ext };
}

class LocalStorageService {
  constructor(uploadDir) {
    this.uploadDir = uploadDir;
    fs.mkdirSync(this.uploadDir, { recursive: true });
  }

  async save(file) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const filename = `${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(this.uploadDir, filename);
    await fs.promises.writeFile(fullPath, file.buffer);
    return {
      key: filename,
      url: `/uploads/${filename}`,
      sizeBytes: file.size,
      mimeType: file.mimetype,
    };
  }

  async remove(urlOrKey) {
    if (!urlOrKey) return;
    const key = path.basename(urlOrKey);
    const fullPath = path.join(this.uploadDir, key);
    if (!fullPath.startsWith(this.uploadDir)) return;
    try {
      await fs.promises.unlink(fullPath);
    } catch {
      // Ignore missing files on disk
    }
  }
}

export const storageService = new LocalStorageService(config.uploadDir);
