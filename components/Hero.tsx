"use client";
import React, { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { ArrowRight, Phone } from "lucide-react";
import { trackWhatsAppClick, trackCtaClick } from "@/lib/gtag";

interface HeroImage {
  _id: string;
  url: string;
  title?: string;
  location?: string;
}

const DEFAULT_FALLBACK_IMAGES: HeroImage[] = [
  { _id: "fallback-1", url: "/hero-stretch-ceiling.webp", title: "Luxury translucent stretch ceiling", location: "India" },
  { _id: "fallback-2", url: "/heroimage.webp", title: "Modern backlit tension membrane", location: "India" },
];

/* Ask Cloudinary for a right-sized, modern-format copy instead of the original upload. */
function sized(url: string, width: number) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/") || /\/upload\/[^/]*(w_|f_auto)/.test(url)) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
}

const TILE = 560;
const GAP = 16;
const SPEED_DESKTOP = 50; // px per second, constant, independent of how many images there are
const SPEED_MOBILE = 14; // phones show a narrower strip, so the same speed reads slower there

/* Entrance timing per element: lead first, support overlapping behind it. */
const enter = (delay: number, duration: number, rise: number): CSSProperties =>
  ({ "--d": `${delay}ms`, "--t": `${duration}ms`, "--y": `${rise}px` }) as CSSProperties;

const captionOf = (im: HeroImage) => [im.title, im.location].filter(Boolean).join(" · ");

/* ── Draggable, auto-scrolling strip with a click-to-open lightbox ── */
function ProjectStrip({ images }: { images: HeroImage[] }) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const st = useRef({ pos: 0, vel: 0, dragging: false, captured: false, hover: false, moved: 0, lastX: 0, lastT: 0, startX: 0, startPos: 0 });
  const [open, setOpen] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const n = images.length;
  const [hiReady, setHiReady] = useState<string | null>(null);

  // Start downloading the large version early so the enlarged view opens instantly.
  const warm = useCallback((idx: number) => {
    const im = images[((idx % n) + n) % n];
    if (!im) return;
    const img = new window.Image();
    img.decoding = "async";
    img.src = sized(im.url, 1800);
  }, [images, n]);

  // Repeat short lists so one set is wider than the viewport, then double for a seamless loop.
  const base = Array.from({ length: Math.max(1, Math.ceil(6 / n)) }, () => images).flat();
  const strip = [...base, ...base];

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = track.current;
    const box = viewport.current;
    if (!el || !box) return;
    let raf = 0;
    let prev = performance.now();
    let inView = true;
    const frame = (now: number) => {
      const dt = Math.min(now - prev, 50);
      prev = now;
      const half = (el.scrollWidth + GAP) / 2;
      const s = st.current;
      if (!s.dragging) {
        if (Math.abs(s.vel) > 0.02) {
          s.pos += s.vel * dt; // momentum after a drag
          s.vel *= Math.pow(0.9, dt / 16);
        } else if (!s.hover && !reduce && open === null) {
          s.pos += ((window.innerWidth < 640 ? SPEED_MOBILE : SPEED_DESKTOP) * dt) / 1000;
        }
      }
      s.pos = ((s.pos % half) + half) % half;
      el.style.transform = `translate3d(${-s.pos}px,0,0)`;
      raf = requestAnimationFrame(frame);
    };
    // Run only while the strip is on screen and the tab is visible: no work off-screen.
    const sync = () => {
      const run = inView && !document.hidden;
      if (run && !raf) { prev = performance.now(); raf = requestAnimationFrame(frame); }
      else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const io = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }, { threshold: 0 });
    io.observe(box);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); cancelAnimationFrame(raf); };
  }, [open]);

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const s = st.current;
    s.dragging = true; s.captured = false; s.moved = 0; s.vel = 0;
    s.startX = s.lastX = e.clientX; s.lastT = performance.now(); s.startPos = s.pos;
  };
  const move = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.dragging) return;
    const dx = e.clientX - s.startX;
    s.moved = Math.max(s.moved, Math.abs(dx));
    // Capture the pointer only once it is a real drag, so a plain click still reaches the tile.
    if (!s.captured && s.moved > 6) { s.captured = true; viewport.current?.setPointerCapture(e.pointerId); }
    const now = performance.now();
    const dt = Math.max(now - s.lastT, 1);
    s.pos = s.startPos - dx;
    s.vel = 0.8 * s.vel + 0.2 * (-(e.clientX - s.lastX) / dt);
    s.lastX = e.clientX; s.lastT = now;
  };
  const up = () => { st.current.dragging = false; };

  const openAt = (k: number) => { if (st.current.moved < 6) { setClosing(false); setOpen(k % n); } };
  const close = useCallback(() => {
    setClosing(true);
    setTimeout(() => { setOpen(null); setClosing(false); }, 160);
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : (o + 1) % n));
      else if (e.key === "ArrowLeft") setOpen((o) => (o === null ? o : (o - 1 + n) % n));
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; };
  }, [open, close, n]);

  useEffect(() => {
    if (open === null) return;
    warm(open + 1);
    warm(open - 1);
  }, [open, warm]);

  const current = open !== null ? images[open] : null;

  return (
    <>
      <div
        ref={viewport}
        className="hero-view"
        role="group"
        aria-label="Recent projects. Drag to browse, click an image to enlarge."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") st.current.hover = true; }}
        onPointerLeave={() => { st.current.hover = false; }}
        onFocus={() => { st.current.hover = true; }}
        onBlur={() => { st.current.hover = false; }}
      >
        <div ref={track} className="hero-track">
          {strip.map((im, k) => {
            const isDuplicate = k >= base.length;
            const cap = captionOf(im);
            return (
              <button
                type="button"
                className="hero-tile"
                key={`${im._id}-${k}`}
                aria-hidden={isDuplicate || undefined}
                tabIndex={isDuplicate ? -1 : 0}
                aria-label={`Open: ${cap || im.title || "project photo"}`}
                onClick={() => openAt(k)}
                onPointerEnter={() => warm(k)}
                onFocus={() => warm(k)}
                onPointerDown={() => warm(k)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sized(im.url, TILE * 2)}
                  alt=""
                  width={TILE}
                  height={TILE * 0.625}
                  decoding={k === 0 ? "sync" : "async"}
                  draggable={false}
                  loading={k < 2 ? "eager" : "lazy"}
                  fetchPriority={k === 0 ? "high" : "auto"}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                {cap && <span className="hero-cap">{cap}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {current &&
        createPortal(
          <div
            className="hero-lb"
            data-closing={closing ? "" : undefined}
            role="dialog"
            aria-modal="true"
            aria-label={captionOf(current) || current.title || "Project photo"}
            onClick={close}
          >
            <figure className="hero-lb-card" onClick={(e) => e.stopPropagation()}>
              <div className="hero-lb-media">
                {/* Instant: the copy the strip already downloaded. Sharp: the large version fades in over it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sized(current.url, TILE * 2)} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={current._id + (open ?? 0)}
                  src={sized(current.url, 1800)}
                  alt={current.title || "Stretch ceiling project"}
                  decoding="async"
                  onLoad={() => setHiReady(current._id + (open ?? 0))}
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ opacity: hiReady === current._id + (open ?? 0) ? 1 : 0, transition: "opacity 200ms ease-out" }}
                />
              </div>
              <figcaption className="hero-lb-foot">
                <span className="hero-lb-title">
                  {current.title || "Stretch ceiling project"}
                  {current.location && <span className="hero-lb-loc">{current.location}</span>}
                </span>
                <span className="hero-lb-count">{(open ?? 0) + 1} / {n}</span>
              </figcaption>
            </figure>
            <button className="hero-ctl" style={{ top: 20, right: 20 }} aria-label="Close" onClick={(e) => { e.stopPropagation(); close(); }}>×</button>
            {n > 1 && (
              <>
                <button className="hero-ctl" style={{ left: 20, top: "50%", marginTop: -22 }} aria-label="Previous" onClick={(e) => { e.stopPropagation(); setOpen(((open ?? 0) - 1 + n) % n); }}>‹</button>
                <button className="hero-ctl" style={{ right: 20, top: "50%", marginTop: -22 }} aria-label="Next" onClick={(e) => { e.stopPropagation(); setOpen(((open ?? 0) + 1) % n); }}>›</button>
              </>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

export default function Hero({ images: provided }: { images?: HeroImage[] }) {
  const images = provided && provided.length > 0 ? provided : DEFAULT_FALLBACK_IMAGES;

  return (
    <section
      id="overview"
      className="relative bg-[#0C0E12] text-[#F3ECF8] overflow-hidden border-b border-white/10 pt-6 pb-8 sm:pt-8 sm:pb-12 lg:pt-10 lg:pb-14 flex flex-col justify-start"
    >
      <style>{`
        @keyframes hero-rise { from { opacity: 0; transform: translateY(var(--y)); } to { opacity: 1; transform: none; } }
        @keyframes hero-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes hero-bg { from { opacity: 0; } to { opacity: 1; } }
        @keyframes hero-pop { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: none; } }
        .hero-in { opacity: 0; animation: hero-rise var(--t) cubic-bezier(0.23, 1, 0.32, 1) var(--d) both; }

        .hero-cta-row { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }
        .hero-cta {
          display: inline-flex; align-items: center; justify-content: center; gap: 10px;
          min-height: 48px; padding: 0 26px; border-radius: 6px; border: 1.5px solid transparent;
          font-size: 14px; font-weight: 600; line-height: 1; letter-spacing: 0.02em; text-decoration: none; cursor: pointer;
          transition: background-color 150ms cubic-bezier(0.23, 1, 0.32, 1), border-color 150ms cubic-bezier(0.23, 1, 0.32, 1),
            color 150ms cubic-bezier(0.23, 1, 0.32, 1), transform 130ms cubic-bezier(0.23, 1, 0.32, 1);
        }
        .hero-cta:active { transform: scale(0.97); }
        .hero-cta:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
        .hero-cta-primary { background: #A62681; color: #fff; }
        .hero-cta-wa { background: transparent; border-color: #F2B84B; color: #F2B84B; }
        .hero-cta-ico { transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1); }
        @media (hover: hover) and (pointer: fine) {
          .hero-cta-primary:hover { background: #B52C94; }
          .hero-cta-primary:hover .hero-cta-ico { transform: translateX(3px); }
          .hero-cta-wa:hover { background: #F2B84B; color: #1A1418; }
        }
        @media (max-width: 640px) {
          .hero-cta-row { flex-wrap: nowrap; gap: 8px; }
          .hero-cta { flex: 1 1 0; min-width: 0; padding: 0 10px; gap: 6px; font-size: 13px; white-space: nowrap; }
          .hero-cta-ico { width: 15px; height: 15px; }
        }
        @media (max-width: 359px) { .hero-cta-primary .hero-cta-ico { display: none; } }

        .hero-view {
          overflow: hidden; cursor: grab; touch-action: pan-y; user-select: none; -webkit-user-select: none;
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
          mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
        }
        .hero-view:active { cursor: grabbing; }
        .hero-track { display: flex; gap: ${GAP}px; width: max-content; will-change: transform; }
        .hero-tile {
          position: relative; flex: none; width: min(${TILE}px, 78vw); aspect-ratio: 16 / 10; border-radius: 6px;
          overflow: hidden; padding: 0; border: 0; background: #1B1226; cursor: inherit; display: block;
        }
        .hero-tile img { transition: transform 500ms cubic-bezier(0.23, 1, 0.32, 1); pointer-events: none; }
        .hero-tile::after {
          content: ""; position: absolute; inset: 0; border-radius: 6px; pointer-events: none;
          box-shadow: inset 0 0 0 2px transparent; transition: box-shadow 200ms cubic-bezier(0.23, 1, 0.32, 1);
        }
        .hero-tile:focus-visible::after { box-shadow: inset 0 0 0 2px #fff; }
        @media (hover: hover) and (pointer: fine) {
          .hero-tile:hover img { transform: scale(1.03); }
          .hero-tile:hover::after { box-shadow: inset 0 0 0 2px #A818A0; }
        }
        .hero-cap {
          position: absolute; left: 0; right: 0; bottom: 0; padding: 24px 12px 10px; font-size: 12px; text-align: left; color: #fff;
          background: linear-gradient(to top, rgba(10, 5, 16, 0.8), transparent);
        }

        .hero-lb {
          position: fixed; inset: 0; z-index: 2147483000; display: flex; align-items: center; justify-content: center; padding: 72px 24px 24px;
          background: rgba(8, 5, 12, 0.72); -webkit-backdrop-filter: blur(10px) saturate(1.2); backdrop-filter: blur(10px) saturate(1.2);
          animation: hero-bg 200ms ease-out both;
        }
        .hero-lb[data-closing] { opacity: 0; transition: opacity 160ms ease-out; }
        .hero-lb-card {
          margin: 0; width: min(1000px, 100%, calc((100dvh - 190px) * 1.6)); border-radius: 12px; overflow: hidden;
          background: #120A1C; border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.4), 0 24px 60px -12px rgba(0, 0, 0, 0.6);
          animation: hero-pop 200ms cubic-bezier(0.23, 1, 0.32, 1) both;
        }
        .hero-lb[data-closing] .hero-lb-card { transform: scale(0.98); transition: transform 160ms ease-out; }
        .hero-lb-media { position: relative; aspect-ratio: 16 / 10; background: #1B1226; }
        .hero-lb-foot { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 18px; }
        .hero-lb-title { color: #fff; font-size: 15px; font-weight: 600; line-height: 1.3; }
        .hero-lb-loc { display: block; margin-top: 2px; color: #B4A8C2; font-size: 12px; font-weight: 400; }
        .hero-lb-count { flex: none; color: #CDBFD9; font-size: 13px; font-variant-numeric: tabular-nums; }
        .hero-ctl {
          position: absolute; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.3); background: rgba(12, 14, 18, 0.7); color: #fff; cursor: pointer; font-size: 20px; font-weight: 600;
          transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1), background-color 150ms cubic-bezier(0.23, 1, 0.32, 1);
        }
        .hero-ctl:active { transform: scale(0.95); }
        .hero-ctl:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
        @media (hover: hover) and (pointer: fine) { .hero-ctl:hover { background: rgba(12, 14, 18, 0.95); } }

        @media (prefers-reduced-motion: reduce) {
          .hero-in { animation: hero-fade 200ms ease-out both; }
          .hero-cta, .hero-cta-ico { transition: background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out; }
          .hero-cta:active, .hero-cta-primary:hover .hero-cta-ico { transform: none; }
          .hero-lb-card { animation: hero-bg 150ms ease-out both; }
        }
      `}</style>

      {/* ── Copy ── */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-8">
        <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
          <h1
            className="hero-in text-4xl sm:text-5xl lg:text-6xl text-white font-normal leading-[1.08] tracking-tight mb-5 font-serif"
            style={enter(0, 600, 16)}
          >
            Best Stretch Ceiling{" "}
            <span className="text-[#F2B84B]">Manufacturer</span>{" "}
            <span className="text-[#D9C7EE]">&amp; Installer in India</span>
          </h1>

          <p
            className="hero-in text-base sm:text-lg text-[#CDBFD9] leading-relaxed mb-7"
            style={enter(80, 500, 10)}
          >
            PVC and fabric stretch ceilings for homes, offices and commercial
            spaces in Delhi, Noida, Gurgaon and across India. Printed, 3D,
            translucent and acoustic finishes, with built-in LED lighting.
          </p>

          <div className="hero-in" style={enter(140, 500, 8)}>
            <div className="hero-cta-row">
              <Link
                href="/contact"
                onClick={() => trackCtaClick("Book Site Survey", "Hero", "/contact")}
                className="hero-cta hero-cta-primary"
              >
                <span>Book a site survey</span>
                <ArrowRight className="hero-cta-ico" size={18} />
              </Link>
              <a
                href="https://wa.me/919540593079"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick("Hero WhatsApp Inquiry")}
                className="hero-cta hero-cta-wa"
              >
                <Phone size={16} />
                <span>WhatsApp us</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ── Auto-scrolling, draggable project strip. Visible from the first paint (it holds the LCP photo). ── */}
      <div className="relative z-10">
        <ProjectStrip images={images} />
      </div>
    </section>
  );
}
