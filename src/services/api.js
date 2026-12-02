import axios from 'axios';
import { destinations } from '../data/destinations';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

function resolveApiBase() {
  const raw = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return raw.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/i, `//${host}`);
    }
  }
  return raw;
}

export const API_URL = resolveApiBase();
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

export async function getHealth() {
  if (USE_MOCK) return { status: 'ok', lanIp: null };
  return (await http.get('/health')).data;
}

export function resolveAssetUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/uploads/')) return `${API_ORIGIN}${url}`;
  return url;
}

export const http = axios.create({ baseURL: API_URL, timeout: 15000 });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('hr_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (error) => {
    const serverMsg = error?.response?.data?.message;
    const err = new Error(serverMsg || error.message || 'Request failed.');
    err.status = error?.response?.status;
    err.fields = error?.response?.data?.fields;
    return Promise.reject(err);
  }
);

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

export function getSessionId() {
  let sid = localStorage.getItem('hr_session_id');
  if (!sid) {
    sid = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('hr_session_id', sid);
  }
  return sid;
}

// --- Auth ---
const users = () => JSON.parse(localStorage.getItem('hr_users') || '[]');

export async function login({ email, password }) {
  if (!USE_MOCK) return (await http.post('/auth/login', { email, password })).data;
  await wait();
  const u = users().find((x) => x.email === email.toLowerCase() && x.password === password);
  if (!u) throw new Error('Incorrect email or password.');
  return { token: 'mock-' + u.email, user: { name: u.name, email: u.email, role: u.role, preferredLang: 'en' } };
}

export async function register({ name, email, password }) {
  if (!USE_MOCK) return (await http.post('/auth/register', { name, email, password })).data;
  await wait();
  const list = users();
  if (list.some((x) => x.email === email.toLowerCase())) {
    throw new Error('An account with this email already exists.');
  }
  list.push({ name, email: email.toLowerCase(), password, role: 'tourist' });
  localStorage.setItem('hr_users', JSON.stringify(list));
  return { token: 'mock-' + email, user: { name, email, role: 'tourist', preferredLang: 'en' } };
}

export async function getMe() {
  if (!USE_MOCK) return (await http.get('/auth/me')).data;
  await wait(100);
  return JSON.parse(localStorage.getItem('hr_user') || 'null');
}

// --- Public Destinations & Landmarks ---
export async function getDestinations(params = {}) {
  if (!USE_MOCK) return (await http.get('/destinations', { params })).data;
  await wait();
  let list = [...destinations];
  if (params.region && params.region !== 'All') list = list.filter((d) => d.region === params.region);
  if (params.category && params.category !== 'All') list = list.filter((d) => d.category === params.category);
  if (params.q) {
    const q = params.q.toLowerCase();
    list = list.filter((d) => `${d.name} ${d.city} ${d.state}`.toLowerCase().includes(q));
  }
  return list;
}

export async function getDestination(id, lang = 'en') {
  if (!USE_MOCK) return (await http.get(`/destinations/${id}`, { params: { lang } })).data;
  await wait(150);
  const found = destinations.find((d) => d.id === id);
  if (!found) throw new Error('Destination not found.');
  return { ...found, timelineCount: 0, arAvailable: false, arCount: 0, media: [] };
}

export async function getTimeline(id, lang = 'en') {
  if (!USE_MOCK) return (await http.get(`/destinations/${id}/timeline`, { params: { lang } })).data;
  await wait(150);
  return [];
}

export async function getARContent(id, lang = 'en') {
  if (!USE_MOCK) return (await http.get(`/destinations/${id}/ar`, { params: { lang } })).data;
  await wait(150);
  return [];
}

export async function getDestinationMedia(id, params = {}) {
  if (!USE_MOCK) return (await http.get(`/destinations/${id}/media`, { params })).data;
  await wait(150);
  return [];
}

// --- Public Routes ---
const MOCK_ROUTES = [
  {
    id: 'sample-delhi-mughal-trail',
    title: 'Sample Route: Imperial Delhi Heritage Trail',
    description: 'A curated sample route linking Delhi’s Mughal and Sultanate monuments.',
    durationHours: 6,
    difficulty: 'easy',
    coverImage: '',
    stops: ['red-fort', 'humayuns-tomb', 'qutub-minar'].map((id, idx) => ({
      id: `mock-stop-${idx}`,
      sortOrder: idx,
      note: '',
      destinationId: id,
      destination: destinations.find((d) => d.id === id),
    })),
  },
];

export async function getRoutes(lang = 'en') {
  if (!USE_MOCK) return (await http.get('/routes', { params: { lang } })).data;
  await wait(200);
  return MOCK_ROUTES;
}

export async function getRoute(id, lang = 'en') {
  if (!USE_MOCK) return (await http.get(`/routes/${id}`, { params: { lang } })).data;
  await wait(150);
  const found = MOCK_ROUTES.find((r) => r.id === id);
  if (!found) throw new Error('Heritage route not found.');
  return found;
}

// --- Languages & Translations ---
export async function getLanguages() {
  if (!USE_MOCK) return (await http.get('/languages')).data;
  return [{ code: 'en', name: 'English', enabled: true }];
}

export async function getTranslations(params = {}) {
  if (!USE_MOCK) return (await http.get('/translations', { params })).data;
  return [];
}

// --- Tourist Profile, Favourites & Visited ---
export async function getProfile() {
  if (!USE_MOCK) return (await http.get('/profile')).data;
  return JSON.parse(localStorage.getItem('hr_user') || 'null');
}

export async function updateProfile(data) {
  if (!USE_MOCK) return (await http.patch('/profile', data)).data;
  const user = JSON.parse(localStorage.getItem('hr_user') || '{}');
  const next = { ...user, ...data };
  localStorage.setItem('hr_user', JSON.stringify(next));
  return next;
}

export async function getFavourites() {
  if (!USE_MOCK) return (await http.get('/profile/favourites')).data;
  const ids = JSON.parse(localStorage.getItem('hr_mock_favs') || '[]');
  return destinations.filter((d) => ids.includes(d.id));
}

export async function addFavourite(id) {
  if (!USE_MOCK) return (await http.post(`/destinations/${id}/favourite`)).data;
  const ids = new Set(JSON.parse(localStorage.getItem('hr_mock_favs') || '[]'));
  ids.add(id);
  localStorage.setItem('hr_mock_favs', JSON.stringify([...ids]));
  return { destinationId: id };
}

export async function removeFavourite(id) {
  if (!USE_MOCK) return (await http.delete(`/destinations/${id}/favourite`)).data;
  const ids = JSON.parse(localStorage.getItem('hr_mock_favs') || '[]').filter((x) => x !== id);
  localStorage.setItem('hr_mock_favs', JSON.stringify(ids));
  return { ok: true };
}

export async function getVisited() {
  if (!USE_MOCK) return (await http.get('/profile/visited')).data;
  const ids = JSON.parse(localStorage.getItem('hr_mock_visited') || '[]');
  return destinations.filter((d) => ids.includes(d.id));
}

export async function addVisited(id) {
  if (!USE_MOCK) return (await http.post(`/destinations/${id}/visited`)).data;
  const ids = new Set(JSON.parse(localStorage.getItem('hr_mock_visited') || '[]'));
  ids.add(id);
  localStorage.setItem('hr_mock_visited', JSON.stringify([...ids]));
  return { destinationId: id };
}

export async function removeVisited(id) {
  if (!USE_MOCK) return (await http.delete(`/destinations/${id}/visited`)).data;
  const ids = JSON.parse(localStorage.getItem('hr_mock_visited') || '[]').filter((x) => x !== id);
  localStorage.setItem('hr_mock_visited', JSON.stringify(ids));
  return { ok: true };
}

// --- Analytics Events ---
export async function trackEvent({ type, destinationId = null, routeId = null }) {
  if (USE_MOCK) return { recorded: false };
  try {
    return (
      await http.post('/analytics/event', {
        type,
        destinationId,
        routeId,
        sessionId: getSessionId(),
      })
    ).data;
  } catch {
    return { recorded: false };
  }
}

// --- Admin APIs ---
export async function adminGetDestinations() {
  return (await http.get('/admin/destinations')).data;
}
export async function adminCreateDestination(data) {
  return (await http.post('/admin/destinations', data)).data;
}
export async function adminUpdateDestination(id, data) {
  return (await http.put(`/admin/destinations/${id}`, data)).data;
}
export async function adminDeleteDestination(id) {
  return (await http.delete(`/admin/destinations/${id}`)).data;
}
export async function adminAddDestinationImage(id, data) {
  return (await http.post(`/admin/destinations/${id}/images`, data)).data;
}
export async function adminDeleteDestinationImage(id, imageId) {
  return (await http.delete(`/admin/destinations/${id}/images/${imageId}`)).data;
}

export async function adminGetRoutes() {
  return (await http.get('/admin/routes')).data;
}
export async function adminCreateRoute(data) {
  return (await http.post('/admin/routes', data)).data;
}
export async function adminUpdateRoute(id, data) {
  return (await http.put(`/admin/routes/${id}`, data)).data;
}
export async function adminDeleteRoute(id) {
  return (await http.delete(`/admin/routes/${id}`)).data;
}

export async function adminGetTimeline(destinationId) {
  return (await http.get('/admin/timeline', { params: destinationId ? { destinationId } : {} })).data;
}
export async function adminCreateTimeline(data) {
  return (await http.post('/admin/timeline', data)).data;
}
export async function adminUpdateTimeline(id, data) {
  return (await http.put(`/admin/timeline/${id}`, data)).data;
}
export async function adminDeleteTimeline(id) {
  return (await http.delete(`/admin/timeline/${id}`)).data;
}

export async function adminGetARContent(destinationId) {
  return (await http.get('/admin/ar-content', { params: destinationId ? { destinationId } : {} })).data;
}
export async function adminCreateARContent(data) {
  return (await http.post('/admin/ar-content', data)).data;
}
export async function adminUpdateARContent(id, data) {
  return (await http.put(`/admin/ar-content/${id}`, data)).data;
}
export async function adminDeleteARContent(id) {
  return (await http.delete(`/admin/ar-content/${id}`)).data;
}

export async function adminGetMedia(params = {}) {
  return (await http.get('/admin/media', { params })).data;
}
export async function adminUploadMedia(formData) {
  return (await http.post('/admin/media', formData)).data;
}
export async function adminUpdateMedia(id, data) {
  return (await http.put(`/admin/media/${id}`, data)).data;
}
export async function adminDeleteMedia(id) {
  return (await http.delete(`/admin/media/${id}`)).data;
}

export async function adminGetLanguages() {
  return (await http.get('/admin/languages')).data;
}
export async function adminCreateLanguage(data) {
  return (await http.post('/admin/languages', data)).data;
}
export async function adminUpdateLanguage(code, data) {
  return (await http.put(`/admin/languages/${code}`, data)).data;
}
export async function adminDeleteLanguage(code) {
  return (await http.delete(`/admin/languages/${code}`)).data;
}

export async function adminGetTranslations(params = {}) {
  return (await http.get('/admin/translations', { params })).data;
}
export async function adminSaveTranslation(data) {
  return (await http.post('/admin/translations', data)).data;
}
export async function adminDeleteTranslation(id) {
  return (await http.delete(`/admin/translations/${id}`)).data;
}

export async function adminGetUsers() {
  return (await http.get('/admin/users')).data;
}

export async function adminAnalyticsSummary(params = {}) {
  return (await http.get('/admin/analytics/summary', { params })).data;
}
export async function adminAnalyticsVisitors(params = {}) {
  return (await http.get('/admin/analytics/visitors', { params })).data;
}
export async function adminAnalyticsTopLandmarks(params = {}) {
  return (await http.get('/admin/analytics/top-landmarks', { params })).data;
}
export async function adminAnalyticsPopularRoutes(params = {}) {
  return (await http.get('/admin/analytics/popular-routes', { params })).data;
}
export async function adminAnalyticsAR(params = {}) {
  return (await http.get('/admin/analytics/ar', { params })).data;
}
