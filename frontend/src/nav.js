// Satu sumber untuk isi sidebar, breadcrumb, dan judul tab browser.
export const NAV_GROUPS = [
  {
    label: 'Pantau',
    items: [
      { id: 'overview', path: '/', label: 'Overview', icon: 'globe' },
      { id: 'alerts', path: '/alerts', label: 'Security alerts', icon: 'alert', badge: 'critical' },
    ],
  },
  {
    label: 'Selidiki',
    items: [
      { id: 'attackers', path: '/attackers', label: 'Penyerang', icon: 'crosshair' },
      { id: 'mitre', path: '/mitre', label: 'MITRE ATT&CK', icon: 'grid' },
      { id: 'agents', path: '/agents', label: 'Agents', icon: 'server' },
    ],
  },
  {
    label: 'Analisis',
    items: [
      { id: 'jagad', action: 'jagad', label: 'JAGAD AI', icon: 'eye', kbd: 'J' },
      { id: 'reports', path: '/reports', label: 'Laporan', icon: 'file' },
    ],
  },
];

const PAGES = [
  ...NAV_GROUPS.flatMap((g) => g.items.filter((i) => i.path).map((i) => ({ ...i, group: g.label }))),
  { id: 'settings', path: '/settings', label: 'Pengaturan', icon: 'settings', group: 'Sistem' },
];

export function pageFor(path) {
  return PAGES.find((p) => p.path === path) || null;
}
