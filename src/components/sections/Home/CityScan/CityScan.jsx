import React, { useCallback, useEffect, useRef, useState } from 'react';
import Skyline from './Skyline';
import Sky from './Sky';
import { CLASSES } from './city';
import { canUse3D } from '../../../common/Footer/earth';

// A street scanned the way a mobile LiDAR rig sees it, coloured by semantic class.
// The SVG skyline shows instantly; three.js loads once the band is near the viewport and fades in over it.
const CityScan = ({ className = '' }) => {
  const ref = useRef(null);
  const [Cloud, setCloud] = useState(null);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!canUse3D()) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('./PointCloud').then((m) => setCloud(() => m.default)).catch(() => {});
    }, { rootMargin: '300px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <Sky />
      <Skyline className={`absolute inset-x-0 bottom-8 w-full h-[85%] transition-opacity duration-1000 ${ready ? 'opacity-0' : 'opacity-100'}`} />
      {Cloud && (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <Cloud onReady={onReady} />
        </div>
      )}
      {/* Segmentation legend: the colours are the classes a LiDAR model would predict. */}
      <ul className={`hidden sm:flex absolute bottom-2 left-1/2 -translate-x-1/2 w-max max-w-[calc(100%-2rem)] rounded-full bg-gray-50/85 dark:bg-gray-900/85 px-4 py-1 flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-[11px] text-gray-500 dark:text-gray-400 transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}>
        {Object.values(CLASSES).filter((c) => !c.hidden).map(({ label, color }) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--c)] dark:bg-[var(--cd)]" style={{ '--c': color[0], '--cd': color[1] }} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default CityScan;
