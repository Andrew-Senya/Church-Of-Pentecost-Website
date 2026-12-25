import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || '/api';

export function useLiveService() {
  const [state, setState] = useState({ service: null, loading: true });

  useEffect(() => {
    let active = true;
    let pending;
    async function loadStatus() {
      if (pending || document.visibilityState === 'hidden') return;
      const controller = new AbortController();
      pending = controller;
      const timer = window.setTimeout(() => controller.abort(), 7000);
      try {
        const response = await fetch(`${API}/live`, { signal: controller.signal });
        if (!response.ok) throw new Error('Live status is unavailable.');
        const service = await response.json();
        if (active) setState({ service, loading: false });
      } catch {
        if (active) setState({ service: null, loading: false });
      } finally {
        window.clearTimeout(timer);
        pending = undefined;
      }
    }
    loadStatus();
    const interval = window.setInterval(loadStatus, 15000);
    window.addEventListener('focus', loadStatus);
    document.addEventListener('visibilitychange', loadStatus);
    return () => {
      active = false;
      pending?.abort();
      window.clearInterval(interval);
      window.removeEventListener('focus', loadStatus);
      document.removeEventListener('visibilitychange', loadStatus);
    };
  }, []);

  return state;
}
