import { useCallback, useEffect, useMemo, useState } from 'react';
import { academyApi } from '../utils/academy';

/* Status triase milik akun ini untuk alert di jendela data yang sedang dimuat (ADR-13). Hanya dipakai di Academy
   dengan data Wazuh sungguhan; di Protect atau Mode Demo peta ini kosong dan tidak pernah dimuat. */
export default function useTriage({ enabled, hours }) {
  const [marks, setMarks] = useState({});

  const reload = useCallback(async () => {
    if (!enabled) { setMarks({}); return; }
    // Satu jam ekstra supaya alert di tepi jendela tidak hilang tandanya.
    const since = new Date(Date.now() - (hours + 1) * 3600000).toISOString();
    try {
      const r = await academyApi.triageMarks(since);
      setMarks(r.marks || {});
    } catch { /* tanda lama tetap dipakai */ }
  }, [enabled, hours]);

  useEffect(() => { reload(); }, [reload]);

  // scope = rentang data yang sedang dipakai (hours, limit, agent), agar server mencari alert yang sama.
  const update = useCallback(async ({ ids, status, note = '', scope }) => {
    const r = await academyApi.setTriage({
      alert_ids: ids, status, note, hours: scope.hours, limit: scope.limit, agent: scope.agent,
    });
    setMarks((prev) => {
      const next = { ...prev };
      if (status === null) ids.forEach((id) => { delete next[id]; });
      else Object.entries(r.marks || {}).forEach(([id, m]) => { next[id] = m; });
      return next;
    });
    return r;
  }, []);

  // Objek stabil: konteks dashboard tidak ikut berubah kecuali tandanya berubah.
  return useMemo(() => ({ marks, update, reload, enabled }), [marks, update, reload, enabled]);
}
