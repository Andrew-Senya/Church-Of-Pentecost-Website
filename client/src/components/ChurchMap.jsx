import { useEffect, useRef, useState } from 'react';
import { Box, LocateFixed, Map as MapIcon } from 'lucide-react';

// Feyiase town centre. This is an area reference, not a church entrance pin.
const feyiaseCenter = [-1.55937, 6.6123];
const initialZoom = 15.5;
const tiltedPitch = 55;
const tiltedBearing = -20;
const areaMapUrl = 'https://www.openstreetmap.org/export/embed.html?bbox=-1.575%2C6.601%2C-1.544%2C6.624&layer=mapnik';

export default function ChurchMap() {
  const canvas = useRef(null);
  const currentMap = useRef(null);
  const [mode, setMode] = useState('2d');
  const showWebGL = mode === 'starting' || mode === '3d';

  useEffect(() => {
    if (!showWebGL) return;

    let map;
    let stopped = false;
    const showFallback = () => {
      if (stopped) return;
      stopped = true;
      setMode('unavailable');
    };
    // This covers the library, worker and initial tile downloads.
    const timer = window.setTimeout(showFallback, 10000);

    async function start3D() {
      try {
        const [maplibre, worker] = await Promise.all([
          import('maplibre-gl'),
          import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
          import('maplibre-gl/dist/maplibre-gl.css'),
        ]);
        if (stopped) return;
        maplibre.setWorkerUrl(worker.default);
        map = new maplibre.Map({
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
        map.addControl(new maplibre.NavigationControl({ visualizePitch: true }), 'top-right');
        map.once('load', () => {
          window.clearTimeout(timer);
          if (!stopped) setMode('3d');
        });
        map.once('webglcontextlost', showFallback);
      } catch {
        showFallback();
      }
    }
    start3D();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      currentMap.current = null;
      map?.remove();
    };
  }, [showWebGL]);

  function recenter() {
    const options = { center: feyiaseCenter, zoom: initialZoom, pitch: tiltedPitch, bearing: tiltedBearing };
    const map = currentMap.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) map?.jumpTo(options);
    else map?.easeTo({ ...options, duration: 440 });
  }

  return (
    <div className="contact-map__shell" aria-label="Map of the Feyiase area">
      <iframe
        className="contact-map__embed"
        src={areaMapUrl}
        title="2D street map of Feyiase"
        hidden={mode === '3d'}
      />
      {showWebGL && (
        <div className={`contact-map__canvas${mode === 'starting' ? ' contact-map__canvas--pending' : ''}`} ref={canvas} inert={mode === 'starting'} />
      )}
      {mode === '3d' ? (
        <div className="contact-map__tools">
          <button type="button" onClick={() => setMode('2d')}><MapIcon size={15} aria-hidden="true" /> 2D map</button>
          <button type="button" onClick={recenter}><LocateFixed size={15} aria-hidden="true" /> Recenter map</button>
        </div>
      ) : (
        <div className="contact-map__tools">
          <button type="button" onClick={() => setMode('starting')} disabled={mode === 'starting'}>
            <Box size={15} aria-hidden="true" /> {mode === 'starting' ? 'Opening 3D…' : '3D view'}
          </button>
        </div>
      )}
      {mode === 'unavailable' && <p className="contact-map__notice" role="status">3D view is unavailable. You can still use the street map.</p>}
    </div>
  );
}
