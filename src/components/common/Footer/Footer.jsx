import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Github, Linkedin, Mail } from 'lucide-react';
import { EARTH_CLASSES, canUse3D } from './earth';
import { personalDetails } from '@/data/personal';

const socialLinks = [
  { icon: Github, href: 'https://github.com/shailesh22290', label: 'GitHub' },
  { icon: Linkedin, href: 'https://www.linkedin.com/in/shailesh-kachhi-681a041a2/', label: 'LinkedIn' },
  { icon: FileText, href: 'https://orcid.org/0009-0000-8893-4171', label: 'ORCID' },
  { icon: Mail, href: `mailto:${personalDetails.email}`, label: 'Email' },
];

// Deterministic starfield; every fifth star twinkles.
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STARS = Array.from({ length: 160 }, (_, i) => ({
  x: rnd() * 100, y: rnd() * 100, r: 0.4 + rnd() * rnd() * 1.4, o: 0.25 + rnd() * 0.6, tw: i % 5 === 0, d: rnd() * 4,
}));
const Stars = () => (
  <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
    {STARS.map((s, i) => (
      <circle
        key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#fff" opacity={s.o}
        className={s.tw ? 'motion-safe:animate-pulse' : undefined}
        style={s.tw ? { animationDelay: `${s.d}s`, animationDuration: '3s' } : undefined}
      />
    ))}
  </svg>
);

// The rotating LiDAR Earth. Fetched once the page is idle (or sooner if the footer comes near),
// so it is usually ready before anyone scrolls down.
const Earth = () => {
  const ref = useRef(null);
  const [Globe, setGlobe] = useState(null);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!canUse3D()) return;
    let done = false;
    const load = () => {
      if (done) return;
      done = true;
      io.disconnect();
      import('./EarthScan').then((m) => setGlobe(() => m.default)).catch(() => {});
    };
    const io = new IntersectionObserver(([e]) => e.isIntersecting && load(), { rootMargin: '1200px' });
    io.observe(ref.current);
    const idle = window.requestIdleCallback ? requestIdleCallback(load, { timeout: 4000 }) : setTimeout(load, 2500);
    return () => {
      io.disconnect();
      (window.cancelIdleCallback || clearTimeout)(idle);
    };
  }, []);

  return (
    <div ref={ref} className="relative aspect-square w-32 sm:w-64 lg:w-80">
      {/* atmosphere */}
      <div className="absolute inset-[14%] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.22)_55%,rgba(56,189,248,0.06)_68%,transparent_72%)]" aria-hidden="true" />
      {Globe && (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <Globe onReady={onReady} />
        </div>
      )}
    </div>
  );
};

const Footer = () => (
  <footer className="relative overflow-hidden bg-[#030712] text-gray-400 border-t border-gray-800">
    <Stars />
    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-[1fr_auto] gap-4 sm:gap-10 items-center">
      <div>
        <p className="text-2xl sm:text-4xl font-bold text-white">Thanks for visiting. Let&apos;s connect.</p>
        <p className="mt-3 sm:mt-4 max-w-xl text-sm sm:text-base text-gray-400">
          Every city is shaped by its streets, its buildings and the people who move through them. I teach machines to understand those places, so we can build cities that are safer, fairer and better to live in.
        </p>

        <div className="mt-5 sm:mt-6 flex gap-5">
          {socialLinks.map(({ icon: Icon, href, label }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
              className="text-gray-400 hover:text-cyan-300 transition-colors">
              <Icon className="h-5 w-5" />
            </a>
          ))}
        </div>


        <ul className="mt-6 hidden sm:flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-gray-500">
          {Object.values(EARTH_CLASSES).map(({ label, color }) => (
            <li key={label} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: color }} />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <Earth />
    </div>
    <p className="relative pb-6 text-center text-xs text-gray-600">© {new Date().getFullYear()} Shailesh Kachhi</p>
  </footer>
);

export default Footer;
