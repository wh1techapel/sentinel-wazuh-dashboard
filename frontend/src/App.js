import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import axios from 'axios';
import Login from './components/Login';
import JAGAD from './components/JAGAD';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import Overview from './pages/Overview';
import AlertsPage from './pages/AlertsPage';
import Attackers from './pages/Attackers';
import Mitre from './pages/Mitre';
import Agents from './pages/Agents';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import { auth } from './utils/auth';
import { API_BASE } from './utils/api';
import { useLocation, navigate } from './utils/router';
import { loadSettings, saveSettings, readPref, writePref } from './utils/settings';
import { setDisplayTz } from './utils/format';
import { summarize } from './utils/aggregate';
import { SentinelContext } from './context';
import { pageFor } from './nav';
import './App.css';
import './Layout.css';

const PAGES = {
  overview: Overview,
  alerts: AlertsPage,
  attackers: Attackers,
  mitre: Mitre,
  agents: Agents,
  reports: Reports,
  settings: Settings,
};

function useMedia(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener('change', on);
    on();
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

const isTypingTarget = (el) =>
  el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  // allAlerts = apa adanya dari backend, termasuk event uji stack-verify (synthetic). alerts = tanpa event uji;
  // dipakai semua ringkasan, peta, penyerang, MITRE, dan JAGAD supaya uji sistem tidak terbaca sebagai serangan.
  const [allAlerts, setAlerts] = useState([]);
  const alerts = useMemo(() => allAlerts.filter((a) => !a.synthetic), [allAlerts]);
  const [alertsMeta, setAlertsMeta] = useState(null);
  // Kunci konteks (sumber|agent|rentang) dari data yang SEDANG tampil. Peta
  // memakai ini, bukan pilihan sumber, agar tidak menggambar data lama di
  // bawah konteks baru lalu menumpuk data baru sebagai "serangan real-time".
  const [alertsKey, setAlertsKey] = useState('');
  const loadedKeyRef = useRef('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastFetch, setLastFetch] = useState(0);
  const [backendStatus, setBackendStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [backendUptime, setBackendUptime] = useState(null);
  // Pilihan sumber dipertahankan antar-refresh: jika sudah di Real + agent
  // tertentu, reload halaman tetap di situ (tidak balik ke Demo).
  const [dataSource, setDataSource] = useState(() => readPref('sn_dataSource', 'real') === 'demo' ? 'demo' : 'real');
  const [agents, setAgents] = useState([]);        // sumber terpantau (Local + agent)
  const [agentScope, setAgentScope] = useState(() => readPref('sn_agentScope', 'all')); // 'all' | agent id
  const [settings, setSettings] = useState(loadSettings);

  // Sidebar: preferensi lebar (desktop) disimpan; overlay (tablet/HP) sementara.
  const [sbCollapsed, setSbCollapsed] = useState(() => readPref('sn_sidebar', 'full') === 'rail');
  const [sbOverlay, setSbOverlay] = useState(false);
  const isTablet = useMedia('(max-width: 1100px)');
  const isMobile = useMedia('(max-width: 768px)');

  const [jagadOpen, setJagadOpen] = useState(false);
  const [jagadClosing, setJagadClosing] = useState(false);
  const [jagadCtx, setJagadCtx] = useState(null); // { alerts, label } bila dibuka dari halaman tertentu
  const closeTimerRef = useRef(null);

  const { path, query } = useLocation();
  const page = pageFor(path);

  setDisplayTz(settings.tz);

  useEffect(() => {
    const checkAuth = async () => {
      if (auth.isAuthenticated()) {
        const valid = await auth.verifyToken(API_BASE);
        if (valid) {
          setIsAuthenticated(true);
        } else {
          auth.removeToken();
        }
      }
      setAuthChecking(false);
    };
    checkAuth();
  }, []);

  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {
          auth.removeToken();
          setIsAuthenticated(false);
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  useEffect(() => { writePref('sn_dataSource', dataSource); }, [dataSource]);
  useEffect(() => { writePref('sn_agentScope', agentScope); }, [agentScope]);
  useEffect(() => { writePref('sn_sidebar', sbCollapsed ? 'rail' : 'full'); }, [sbCollapsed]);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  // Respons yang datang setelah sumber/rentang diganti dibuang, supaya data
  // lama tidak menimpa data baru (mis. ganti agent saat request masih jalan).
  const scopeKey = `${dataSource}|${agentScope}|${settings.hours}|${settings.limit}`;
  const scopeKeyRef = useRef(scopeKey);
  scopeKeyRef.current = scopeKey;

  // silent=true dipakai oleh polling real-time: tidak menyalakan spinner dan
  // tidak mengosongkan peta bila satu request gagal (agar animasi tak berkedip).
  const fetchAlerts = useCallback(async (silent = false) => {
    const key = scopeKey;
    if (!silent) setIsLoading(true);
    // Ganti konteks: kosongkan dulu supaya data demo tidak sempat tampil
    // berlabel Real (dan sebaliknya) selama request baru berjalan.
    if (!silent && loadedKeyRef.current !== key) {
      loadedKeyRef.current = key;
      setAlerts([]);
      setAlertsMeta(null);
      setAlertsKey(`${key}#loading`);
    }
    try {
      const endpoint = dataSource === 'demo'
        ? `${API_BASE}/api/alerts/demo`
        : `${API_BASE}/api/alerts?${new URLSearchParams({ agent: agentScope, hours: settings.hours, limit: settings.limit })}`;
      const response = await axios.get(endpoint, { headers: auth.getAuthHeaders() });
      if (key !== scopeKeyRef.current) return;
      setAlerts(response.data.alerts || []);
      setAlertsMeta(response.data.meta || null);
      setAlertsKey(key);
      setLastFetch(Date.now());
    } catch (err) {
      if (key !== scopeKeyRef.current) return;
      console.error('Error fetching alerts:', err);
      if (!silent) setAlerts([]); // polling gagal: pertahankan data lama
    } finally {
      if (!silent && key === scopeKeyRef.current) setIsLoading(false);
    }
  }, [scopeKey, dataSource, agentScope, settings.hours, settings.limit]);

  // Ambil alert untuk kebutuhan halaman tertentu (Agents, Laporan) tanpa
  // mengganti data global yang sedang tampil di peta.
  const fetchAlertsRaw = useCallback(async ({ agent = 'all', hours = settings.hours, limit = settings.limit } = {}) => {
    const endpoint = dataSource === 'demo'
      ? `${API_BASE}/api/alerts/demo`
      : `${API_BASE}/api/alerts?${new URLSearchParams({ agent, hours, limit })}`;
    const response = await axios.get(endpoint, { headers: auth.getAuthHeaders() });
    const data = response.data || {};
    return { ...data, alerts: (data.alerts || []).filter((a) => !a.synthetic) };
  }, [dataSource, settings.hours, settings.limit]);

  useEffect(() => {
    if (isAuthenticated) fetchAlerts();
  }, [isAuthenticated, fetchAlerts]);

  // Polling real-time: pada mode Real, ambil ulang alerts secara SENYAP
  // (tanpa spinner / tanpa mengosongkan peta), sehingga serangan baru muncul
  // sendiri lewat animasi pop-in di peta tanpa perlu refresh manual.
  useEffect(() => {
    if (!isAuthenticated || dataSource !== 'real' || !settings.refreshSec) return;
    const id = setInterval(() => fetchAlerts(true), settings.refreshSec * 1000);
    return () => clearInterval(id);
  }, [isAuthenticated, dataSource, settings.refreshSec, fetchAlerts]);

  // Daftar sumber terpantau (Local + agent Wazuh) untuk pemilih sumber.
  // Hanya relevan di mode Real; demo tidak punya agent.
  const fetchAgents = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/agents`, { headers: auth.getAuthHeaders() });
      setAgents(res.data.agents || []);
    } catch {
      setAgents([]);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && dataSource === 'real') fetchAgents();
  }, [isAuthenticated, dataSource, fetchAgents]);

  // Status backend real-time: polling ringan ke /api/health (publik) tiap 10s.
  // Online = backend menjawab, Offline = tidak terjangkau. Tidak ada status
  // statis/simulasi; indikator sepenuhnya mengikuti kondisi service.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    const ping = async () => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5000);
        const res = await fetch(`${API_BASE}/api/health`, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(timer);
        const body = res.ok ? await res.json().catch(() => null) : null;
        if (!cancelled) {
          setBackendStatus(res.ok ? 'online' : 'offline');
          setBackendUptime(body?.uptime_s ?? null);
        }
      } catch {
        if (!cancelled) setBackendStatus('offline');
      }
    };
    ping();
    const id = setInterval(ping, 10000);
    return () => { cancelled = true; clearInterval(id); };
  }, [isAuthenticated]);

  const refresh = useCallback(() => {
    fetchAlerts();
    if (dataSource === 'real') fetchAgents();
  }, [fetchAlerts, fetchAgents, dataSource]);

  const openJagad = useCallback((ctxAlerts, label) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setJagadCtx(ctxAlerts ? { alerts: ctxAlerts, label } : null);
    setJagadClosing(false);
    setJagadOpen(true);
  }, []);

  const closeJagad = useCallback(() => {
    setJagadClosing(true);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setJagadOpen(false);
      setJagadClosing(false);
      setJagadCtx(null);
      closeTimerRef.current = null;
    }, 350);
  }, []);

  const toggleJagad = useCallback(() => {
    if (jagadOpen && !jagadClosing) closeJagad();
    else openJagad();
  }, [jagadOpen, jagadClosing, closeJagad, openJagad]);

  const toggleSidebar = useCallback(() => {
    if (isTablet) setSbOverlay((v) => !v);
    else setSbCollapsed((v) => !v);
  }, [isTablet]);

  const handleLogout = useCallback(async () => {
    await auth.logout(API_BASE);
    setIsAuthenticated(false);
    setAlerts([]);
    setAlertsKey('');
    loadedKeyRef.current = '';
  }, []);

  const changeSource = useCallback((source, scope) => {
    setDataSource(source);
    if (scope !== undefined) setAgentScope(scope);
  }, []);

  // Path tak dikenal → kembali ke Overview (tanpa menambah riwayat).
  useEffect(() => {
    if (isAuthenticated && !page) navigate('/', { replace: true });
  }, [isAuthenticated, page]);

  // Pindah halaman: tutup sidebar overlay, scroll ke atas, perbarui judul tab.
  useEffect(() => {
    setSbOverlay(false);
    window.scrollTo(0, 0);
    document.title = page ? `${page.label} · SENTINEL` : 'Project SENTINEL';
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!isTablet) setSbOverlay(false); }, [isTablet]);

  // Shortcut keyboard: [ sidebar, J JAGAD, / cari alert, Esc tutup overlay.
  useEffect(() => {
    if (!isAuthenticated) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { setSbOverlay(false); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === '[') { e.preventDefault(); toggleSidebar(); }
      else if (e.key === 'j' || e.key === 'J') { e.preventDefault(); toggleJagad(); }
      else if (e.key === '/') {
        e.preventDefault();
        if (path !== '/alerts') navigate('/alerts');
        setTimeout(() => document.getElementById('alerts-search-input')?.focus(), 60);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAuthenticated, toggleSidebar, toggleJagad, path]);

  const summary = useMemo(() => summarize(alerts, alertsMeta?.rollups), [alerts, alertsMeta]);

  const scopeLabel = useMemo(() => {
    if (dataSource === 'demo') return 'Data contoh';
    if (agentScope === 'all') return 'Semua sumber';
    const a = agents.find((x) => x.id === agentScope);
    if (!a) return `Agent #${agentScope}`;
    return a.local ? `Local · ${a.name}` : a.name;
  }, [dataSource, agentScope, agents]);

  const ctx = useMemo(() => ({
    alerts, allAlerts, alertsMeta, alertsKey, summary, isLoading, lastFetch, refresh, fetchAlertsRaw,
    dataSource, agentScope, agents, scopeLabel, changeSource, setAgentScope,
    settings, updateSettings, backendStatus, backendUptime,
    openJagad, user: auth.getUser(), logout: handleLogout, query,
  }), [alerts, allAlerts, alertsMeta, alertsKey, summary, isLoading, lastFetch, refresh, fetchAlertsRaw,
    dataSource, agentScope, agents, scopeLabel, changeSource,
    settings, updateSettings, backendStatus, backendUptime, openJagad, handleLogout, query]);

  if (authChecking) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        background: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#00ccff',
        fontFamily: 'Courier New, monospace',
        fontSize: 14,
        letterSpacing: 4
      }}>
        {'// INITIALIZING...'}
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  const Page = page ? PAGES[page.id] : null;
  const sbMode = isMobile
    ? (sbOverlay ? 'full' : 'hidden')
    : isTablet ? (sbOverlay ? 'full' : 'rail') : (sbCollapsed ? 'rail' : 'full');

  return (
    <SentinelContext.Provider value={ctx}>
      <div
        className="sn-shell"
        data-sb={sbMode}
        data-overlay={isTablet && sbOverlay ? 'open' : undefined}
        data-jagad={jagadOpen ? 'open' : undefined}
      >
        <Sidebar
          mode={sbMode}
          activeId={page?.id}
          criticalCount={summary.critical}
          jagadOpen={jagadOpen && !jagadClosing}
          onToggle={toggleSidebar}
          onJagad={toggleJagad}
          isOverlay={isTablet}
        />
        {isTablet && sbOverlay && <div className="sn-scrim" onClick={() => setSbOverlay(false)} />}

        <div className="sn-main">
          <Topbar
            page={page}
            onMenu={() => setSbOverlay(true)}
            showMenu={isMobile}
            jagadOpen={jagadOpen && !jagadClosing}
            onJagad={toggleJagad}
          />

          {dataSource === 'demo' && (
            <div className="demo-banner" role="status">
              <span><strong>MODE DEMO.</strong> Data contoh, bukan serangan nyata.</span>
              <button type="button" onClick={() => changeSource('real')}>Beralih ke Real alerts</button>
            </div>
          )}

          {dataSource === 'real' && alertsMeta?.environment_label && (
            <div className="demo-banner env-banner" role="status">
              <span><strong>LINGKUNGAN UJI.</strong> {alertsMeta.environment_label}</span>
            </div>
          )}

          {backendStatus === 'offline' && (
            <div className="offline-banner" role="alert">
              <span className="offline-banner-dot" />
              <span>Koneksi ke backend terputus. Status <strong>OFFLINE</strong>. Data yang tampil mungkin tidak terbaru.</span>
            </div>
          )}

          <main className={`sn-page page-${page?.id || 'none'}`}>
            {Page && <Page />}
          </main>
        </div>

        {jagadOpen && (
          <JAGAD
            alerts={jagadCtx?.alerts || alerts}
            contextLabel={jagadCtx?.label || scopeLabel}
            onClose={closeJagad}
            closing={jagadClosing}
          />
        )}
      </div>
    </SentinelContext.Provider>
  );
}

export default App;
