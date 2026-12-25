import { useEffect, useRef, useState } from 'react';
import { Box, LocateFixed } from 'lucide-react';
import { Map as MapLibreMap, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

// Feyiase town centre. This is an area reference, not a church entrance pin.
const feyiaseCenter = [-1.55937, 6.6123];
const initialZoom = 15.5;
const tiltedPitch = 55;
const tiltedBearing = -20;

export default function ChurchMap() {
  const canvas = useRef(null);
  const currentMap = useRef(null);
  const [status, setStatus] = useState('loading');
  const [tilted, setTilted] = useState(true);

  useEffect(() => {
    let map;
    const timer = window.setTimeout(() => setStatus('unavailable'), 12000);
    try {
      setWorkerUrl(workerUrl);
      map = new MapLibreMap({
        container: canvas.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: feyiaseCenter,
        zoom: initialZoom,
        pitch: tiltedPitch,
        bearing: tiltedBearing,
        maxPitch: 60,
        cooperativeGestures: true,
      });
      currentMap.current = map;
      map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
      map.once('load', () => {
        window.clearTimeout(timer);
        setStatus('ready');
      });
      map.on('pitchend', () => setTilted(map.getPitch() > 0));
    } catch {
      window.clearTimeout(timer);
      setStatus('unavailable');
    }

    return () => {
      window.clearTimeout(timer);
      currentMap.current = null;
      map?.remove();
    };
  }, []);

  function moveCamera(options) {
    const map = currentMap.current;
    if (!map) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) map.jumpTo(options);
    else map.easeTo({ ...options, duration: 440 });
  }

  function toggleTilt() {
    moveCamera({ pitch: tilted ? 0 : tiltedPitch, bearing: tilted ? 0 : tiltedBearing });
  }

  function recenter() {
    moveCamera({ center: feyiaseCenter, zoom: initialZoom, pitch: tilted ? tiltedPitch : 0, bearing: tilted ? tiltedBearing : 0 });
  }

  return (
    <div className="contact-map__shell" aria-label="Map of the Feyiase area">
      <div className="contact-map__canvas" ref={canvas} />
      {status === 'ready' ? (
        <div className="contact-map__tools">
          <button type="button" aria-pressed={tilted} onClick={toggleTilt}><Box size={15} aria-hidden="true" /> 3D view</button>
          <button type="button" onClick={recenter}><LocateFixed size={15} aria-hidden="true" /> Recenter map</button>
        </div>
      ) : (
        <p className="contact-map__notice" role="status">
          {status === 'loading' ? 'Loading the area map…' : 'The area map is unavailable. Use Get directions below.'}
        </p>
      )}
    </div>
  );
}
