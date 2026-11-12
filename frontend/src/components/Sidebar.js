import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { Wordmark, MonogramS } from './Logo';
import { Link } from '../utils/router';
import { navGroups } from '../nav';
import { useSentinel } from '../context';
import { fmtRelative, fmtNumber } from '../utils/format';
import { wazuhDashboardUrl } from '../utils/settings';
import { roleLabel, initials } from '../utils/academy';
import './Sidebar.css';

function NavItem({ item, active, badge, onClick }) {
  const content = (
    <>
      <Icon name={item.icon} />
      <span className="sb-label">{item.label}</span>
      {badge > 0 && (
        <span className="sb-badge" title={`${badge} alert critical`}>{badge > 99 ? '99+' : badge}</span>
      )}
      {item.kbd && <kbd className="sb-kbd">{item.kbd}</kbd>}
    </>
  );
  const cls = `sb-item${active ? ' active' : ''}`;
  if (item.action) {
    return (
      <button type="button" className={cls} onClick={onClick} data-tip={item.label} aria-pressed={active}>
        {content}
      </button>
    );
  }
  return (
    <Link to={item.path} className={cls} data-tip={item.label} aria-current={active ? 'page' : undefined}>
      {content}
    </Link>
  );
}

/* Pemilih konteks data: mode (Demo/Real) + sumber (semua / agent tertentu).
   Semua halaman membaca konteks yang sama, jadi pilihan ini ada di atas navigasi. */
function SourceSwitcher() {
  const { dataSource, agentScope, agents, scopeLabel, changeSource, isAcademy, user } = useSentinel();
  // Academy: siswa hanya memakai alert Wazuh sungguhan (ADR-09).
  const canDemo = !(isAcademy && user?.role === 'student');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const modeLabel = dataSource === 'demo' ? 'Demo data' : 'Real alerts';

  return (
    <div className="sb-source" ref={ref}>
      <button
        type="button"
        className={`sb-source-btn ${dataSource}${open ? ' open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        data-tip={`${modeLabel} · ${scopeLabel}`}
      >
        <span className={`sb-source-dot ${dataSource}`} />
        <span className="sb-source-text">
          <span className="sb-source-kicker">Sumber data</span>
          <span className="sb-source-value">{modeLabel}</span>
          <span className="sb-source-scope">{scopeLabel}</span>
        </span>
        <Icon name="selector" size={14} className="sb-source-chev" />
      </button>

      {open && (
        <div className="sb-pop" role="menu">
          <div className="sb-pop-label">Mode data</div>
          <button
            type="button" role="menuitemradio" aria-checked={dataSource === 'real'}
            className={`sb-pop-item${dataSource === 'real' ? ' active' : ''}`}
            onClick={() => changeSource('real')}
          >
            <span className="sb-source-dot real" />
            <span className="sb-pop-text">Real alerts<small>Event Wazuh dari alerts.json</small></span>
            {dataSource === 'real' && <Icon name="check" size={15} className="sb-pop-check" />}
          </button>
          {canDemo && (
            <button
              type="button" role="menuitemradio" aria-checked={dataSource === 'demo'}
              className={`sb-pop-item${dataSource === 'demo' ? ' active' : ''}`}
              onClick={() => { changeSource('demo'); setOpen(false); }}
            >
              <span className="sb-source-dot demo" />
              <span className="sb-pop-text">Demo data<small>Contoh statis, bukan serangan nyata</small></span>
              {dataSource === 'demo' && <Icon name="check" size={15} className="sb-pop-check" />}
            </button>
          )}

          {dataSource === 'real' && (
            <>
              <div className="sb-pop-label">Sumber</div>
              <button
                type="button" role="menuitemradio" aria-checked={agentScope === 'all'}
                className={`sb-pop-item${agentScope === 'all' ? ' active' : ''}`}
                onClick={() => { changeSource('real', 'all'); setOpen(false); }}
              >
                <Icon name="database" size={15} />
                <span className="sb-pop-text">Semua sumber</span>
                {agentScope === 'all' && <Icon name="check" size={15} className="sb-pop-check" />}
              </button>
              {agents.map((a) => (
                <button
                  key={a.id}
                  type="button" role="menuitemradio" aria-checked={agentScope === a.id}
                  className={`sb-pop-item${agentScope === a.id ? ' active' : ''}`}
                  onClick={() => { changeSource('real', a.id); setOpen(false); }}
                  title={`Agent ${a.id}${a.ip && a.ip !== 'any' ? ' · ' + a.ip : ''}`}
                >
                  <Icon name="server" size={15} />
                  <span className="sb-pop-text">{a.local ? `Local · ${a.name}` : a.name}</span>
                  <span className="sb-pop-id">#{a.id}</span>
                  {agentScope === a.id && <Icon name="check" size={15} className="sb-pop-check" />}
                </button>
              ))}
              {agents.length === 0 && <div className="sb-pop-empty">Daftar agent belum tersedia</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function SystemStatus() {
  const { backendStatus, dataSource, summary, settings } = useSentinel();
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(id);
  }, []);

  const backendText = backendStatus === 'online' ? 'Backend online'
    : backendStatus === 'offline' ? 'Backend offline' : 'Memeriksa backend';
  let eventText;
  let eventState;
  if (dataSource === 'demo') {
    eventText = 'Mode demo · data contoh';
    eventState = 'demo';
  } else if (summary.last) {
    eventText = `Event terakhir ${fmtRelative(summary.last)}`;
    eventState = 'online';
  } else {
    eventText = `Tidak ada event dalam ${fmtNumber(settings.hours)} jam`;
    eventState = 'idle';
  }

  return (
    <div className="sb-status" data-tip={`${backendText} · ${eventText}`}>
      <div className="sb-status-row">
        <span className={`sb-dot ${backendStatus}`} />
        <span className="sb-status-text">{backendText}</span>
      </div>
      <div className="sb-status-row">
        <span className={`sb-dot ${eventState}`} />
        <span className="sb-status-text">{eventText}</span>
      </div>
    </div>
  );
}

export default function Sidebar({ mode, activeId, criticalCount, jagadOpen, onToggle, onJagad, isOverlay }) {
  const { settings, user, logout, mode: appMode, isAcademy } = useSentinel();
  const rail = mode === 'rail';
  const username = user?.username || 'admin';
  const displayName = user?.display_name || username;
  const groups = navGroups(appMode, user?.role);
  const toggleIcon = isOverlay && !rail ? 'close' : rail ? 'expand' : 'collapse';
  const toggleLabel = isOverlay && !rail ? 'Tutup menu' : rail ? 'Lebarkan sidebar' : 'Ciutkan sidebar';

  return (
    <aside className="sn-sidebar" aria-label="Navigasi utama">
      <div className="sb-head">
        <Link to="/" className="sb-brand" data-tip="SENTINEL">
          <MonogramS size={30} className="sb-brand-mark" />
          <span className="sb-brand-text">
            <Wordmark height={21} className="sb-wordmark" />
            <span className={`sb-brand-sub${isAcademy ? ' sb-brand-sub--brand' : ''}`}>{isAcademy ? 'for School' : 'Wazuh SOC platform'}</span>
          </span>
        </Link>
        <button type="button" className="sb-toggle" onClick={onToggle} aria-label={toggleLabel} title={`${toggleLabel} ( [ )`}>
          <Icon name={toggleIcon} size={18} />
        </button>
      </div>

      <SourceSwitcher />

      <nav className="sb-nav">
        {groups.map((g) => (
          <div className="sb-group" key={g.label}>
            <div className="sb-group-label">{g.label}</div>
            {g.items.map((item) => (
              <NavItem
                key={item.id}
                item={item}
                active={item.action === 'jagad' ? jagadOpen : activeId === item.id}
                badge={item.badge === 'critical' ? criticalCount : 0}
                onClick={item.action === 'jagad' ? onJagad : undefined}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className="sb-foot">
        {/* Wazuh Academy tidak memakai Wazuh dashboard (ADR-09, ADR-10), jadi link-nya hanya ada di Protect. */}
        {!isAcademy && (
          <a
            className="sb-item"
            href={wazuhDashboardUrl(settings)}
            target="_blank"
            rel="noopener noreferrer"
            data-tip="Wazuh dashboard"
          >
            <Icon name="external" />
            <span className="sb-label">Wazuh dashboard</span>
          </a>
        )}
        <NavItem
          item={{ id: 'settings', path: '/settings', label: 'Pengaturan', icon: 'settings' }}
          active={activeId === 'settings'}
        />
        <SystemStatus />
        <div className="sb-user">
          <span className="sb-avatar" aria-hidden="true">{isAcademy ? initials(user) : username.slice(0, 2).toUpperCase()}</span>
          <span className="sb-user-text">
            <span className="sb-user-name" title={isAcademy ? username : undefined}>{isAcademy ? displayName : username}</span>
            <span className="sb-user-role">
              {roleLabel(user)}{isAcademy && user?.class_name ? ` · ${user.class_name}` : ''}
            </span>
          </span>
          <button type="button" className="sb-logout" onClick={logout} aria-label="Keluar" data-tip="Keluar">
            <Icon name="logout" size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
