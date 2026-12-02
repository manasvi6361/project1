import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  RotateCcw,
  Box,
  QrCode,
  AlertTriangle,
  Play,
  Pause,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SmartImage from '../components/SmartImage';
import { getARContent, getDestination, getHealth, resolveAssetUrl, trackEvent } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ARExperience() {
  const { landmarkId } = useParams();
  const { user } = useAuth();

  const [dest, setDest] = useState(null);
  const [arItems, setArItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [status, setStatus] = useState('loading');
  const [lanIp, setLanIp] = useState('');
  const [customQrBase, setCustomQrBase] = useState('');

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [xrSupported, setXrSupported] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [modelStatus, setModelStatus] = useState('idle'); // idle | loading | ready | error | no-model
  const [modelError, setModelError] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasHostRef = useRef(null);
  const resetCameraRef = useRef(null);
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    getHealth()
      .then((h) => {
        if (h?.lanIp) setLanIp(h.lanIp);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.xr?.isSessionSupported) {
      navigator.xr
        .isSessionSupported('immersive-ar')
        .then((ok) => setXrSupported(Boolean(ok)))
        .catch(() => setXrSupported(false));
    }
  }, []);

  useEffect(() => {
    setStatus('loading');
    const lang = user?.preferredLang || 'en';
    Promise.all([getDestination(landmarkId, lang), getARContent(landmarkId, lang)])
      .then(([d, items]) => {
        setDest(d);
        setArItems(items);
        setSelectedItem(items[0] || null);
        setStatus('ok');
        if (items.length > 0) {
          trackEvent({ type: 'ar_open', destinationId: landmarkId });
        }
      })
      .catch(() => setStatus('error'));
  }, [landmarkId, user?.preferredLang]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera access is not supported by this browser or context (HTTPS/localhost required). Showing 3D viewer fallback.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      trackEvent({ type: 'ar_interaction', destinationId: landmarkId });
    } catch (err) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Using interactive 3D viewer fallback instead.'
          : 'Camera hardware could not be accessed on this device. Using interactive 3D viewer fallback.'
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || !selectedItem) return;

    const modelUrl = resolveAssetUrl(selectedItem.modelUrl);
    if (!modelUrl) {
      host.innerHTML = '';
      setModelStatus('no-model');
      setModelError('');
      return;
    }

    setModelStatus('loading');
    setModelError('');

    const width = host.clientWidth || 640;
    const height = host.clientHeight || 520;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(2.4, 1.9, 3.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xfdfcf9, 0x064e3b, 1.35);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xf6e6b4, 1.75);
    dir.position.set(4, 6, 4);
    scene.add(dir);
    const rim = new THREE.DirectionalLight(0xffffff, 0.7);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotateSpeed = 1.2;

    let interacted = false;
    const onInteract = () => {
      if (!interacted) {
        interacted = true;
        trackEvent({ type: 'ar_interaction', destinationId: landmarkId });
      }
    };
    controls.addEventListener('start', onInteract);

    resetCameraRef.current = () => {
      camera.position.set(2.4, 1.9, 3.2);
      controls.target.set(0, 0, 0);
      controls.update();
    };

    const loader = new GLTFLoader();
    let disposed = false;
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.3 / maxDim;
        root.scale.setScalar(scale);
        root.position.sub(center.multiplyScalar(scale));
        scene.add(root);
        setModelStatus('ready');
      },
      undefined,
      () => {
        if (disposed) return;
        setModelStatus('error');
        setModelError('Could not load the 3D .glb asset from the server.');
      }
    );

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 640;
      const h = host.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotateRef.current;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onInteract);
      controls.dispose();
      renderer.dispose();
      host.innerHTML = '';
    };
  }, [selectedItem, landmarkId]);

  const currentUrl = (() => {
    if (customQrBase.trim()) {
      return `${customQrBase.trim().replace(/\/+$/, '')}/ar/${landmarkId}`;
    }
    if (typeof window === 'undefined') return '';
    const { protocol, hostname, port, pathname } = window.location;
    if ((hostname === 'localhost' || hostname === '127.0.0.1') && lanIp) {
      return `${protocol}//${lanIp}${port ? `:${port}` : ''}${pathname}`;
    }
    return window.location.href;
  })();

  return (
    <>
      <PageHeader
        eyebrow="WebAR & 3D Explorer"
        title={dest ? `${dest.name} — AR Experience` : 'AR Experience'}
        subtitle={
          dest
            ? `${dest.city}, ${dest.state} · Browser-based 3D models & camera overlay`
            : 'Explore published 3D & AR heritage assets'
        }
      />
      <main className="container section">
        <div className="row-between" style={{ marginBottom: '1.2rem' }}>
          <Link className="btn btn-ghost btn-sm" to={`/landmark/${landmarkId}`}>
            <ArrowLeft size={15} /> Back to Landmark
          </Link>
          <div className="badge-row">
            <span className="chip">{xrSupported ? 'WebXR AR Supported' : '3D / Camera Overlay Mode'}</span>
          </div>
        </div>

        {status === 'loading' && (
          <div className="state">
            <div className="spinner" />
            Loading AR assets…
          </div>
        )}

        {status === 'error' && <div className="state">Couldn’t load AR experience for this destination.</div>}

        {status === 'ok' && arItems.length === 0 && (
          <div className="card card-body state" style={{ maxWidth: 640, marginInline: 'auto' }}>
            <Box size={34} color="var(--gold-700)" style={{ marginInline: 'auto', marginBottom: '.6rem' }} />
            <h3>No AR assets published yet</h3>
            <p>
              No 3D `.glb` models or AR storytelling overlays have been published for{' '}
              <strong>{dest?.name || landmarkId}</strong> yet.
            </p>
            <Link className="btn btn-primary btn-sm" to={`/landmark/${landmarkId}`}>
              Return to Landmark Details
            </Link>
          </div>
        )}

        {status === 'ok' && arItems.length > 0 && selectedItem && (
          <div className="ar-grid">
            <div>
              <div className="ar-stage">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="ar-video"
                  style={{ display: cameraActive ? 'block' : 'none' }}
                />

                {modelStatus === 'no-model' && !cameraActive && selectedItem.thumbnailUrl && (
                  <SmartImage
                    src={selectedItem.thumbnailUrl}
                    alt={selectedItem.title}
                    className="ar-video"
                    style={{ opacity: 0.45 }}
                  />
                )}

                <div ref={canvasHostRef} className="ar-canvas-wrap" />

                {modelStatus === 'loading' && (
                  <div className="ar-overlay-card" style={{ top: '1rem', bottom: 'auto' }}>
                    Loading 3D `.glb` model…
                  </div>
                )}

                {modelStatus === 'error' && (
                  <div
                    className="ar-overlay-card"
                    style={{ top: '1rem', bottom: 'auto', display: 'flex', gap: '.6rem', alignItems: 'center' }}
                  >
                    <AlertTriangle size={18} color="var(--gold-500)" />
                    <span>{modelError}</span>
                  </div>
                )}

                {selectedItem.narrationText && (
                  <div className="ar-overlay-card">
                    <div className="badge-row" style={{ marginBottom: '.35rem' }}>
                      <span className="chip">{selectedItem.type}</span>
                      <strong>{selectedItem.title}</strong>
                    </div>
                    <p style={{ margin: 0, fontSize: '.92rem', color: 'var(--gold-100)' }}>
                      {selectedItem.narrationText}
                    </p>
                  </div>
                )}
              </div>

              <div className="action-bar">
                {!cameraActive ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={startCamera}>
                    <Camera size={16} /> Enable Camera AR Overlay
                  </button>
                ) : (
                  <button type="button" className="btn btn-danger btn-sm" onClick={stopCamera}>
                    <CameraOff size={16} /> Stop Camera
                  </button>
                )}

                {selectedItem.modelUrl && (
                  <>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setAutoRotate((v) => !v)}
                    >
                      {autoRotate ? <Pause size={16} /> : <Play size={16} />}
                      {autoRotate ? 'Pause Rotation' : 'Auto Rotate'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => resetCameraRef.current?.()}
                    >
                      <RotateCcw size={16} /> Reset 3D View
                    </button>
                  </>
                )}
              </div>

              {cameraError && (
                <p className="err" role="alert" style={{ marginTop: '.6rem' }}>
                  {cameraError}
                </p>
              )}
            </div>

            <aside className="stack">
              <div className="card card-body">
                <h3>Available AR Experiences</h3>
                <div className="stack" style={{ gap: '.6rem' }}>
                  {arItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`btn btn-sm ${selectedItem.id === item.id ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ justifyContent: 'space-between', textAlign: 'left' }}
                      onClick={() => setSelectedItem(item)}
                    >
                      <span>{item.title}</span>
                      <span style={{ opacity: 0.8, fontSize: '.76rem' }}>{item.type}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="card card-body ar-qr">
                <div className="badge-row">
                  <QrCode size={18} color="var(--gold-700)" />
                  <strong>Mobile QR Access</strong>
                </div>
                <QRCodeSVG value={currentUrl} size={148} bgColor="#fdfcf9" fgColor="#022c22" />
                <a
                  href={currentUrl}
                  style={{ fontSize: '.76rem', wordBreak: 'break-all', color: 'var(--emerald-800)' }}
                >
                  {currentUrl}
                </a>
                <p style={{ fontSize: '.8rem', color: 'var(--ink-muted)', margin: 0 }}>
                  Scan with your phone on the same Wi-Fi network to view the interactive 3D monument. (Live phone
                  camera AR requires HTTPS or an HTTPS tunnel URL below.)
                </p>
                <input
                  className="input-base"
                  style={{ fontSize: '.78rem', padding: '.45rem .65rem' }}
                  placeholder="Optional HTTPS URL (e.g. https://xxxx.trycloudflare.com)"
                  value={customQrBase}
                  onChange={(e) => setCustomQrBase(e.target.value)}
                  aria-label="Custom QR base URL"
                />
              </div>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
