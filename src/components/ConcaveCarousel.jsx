import { useState, useRef, useEffect, useCallback } from 'react';
import './ConcaveCarousel.css';

const AUTO_SPEED = 0.22; // slides per second when auto-drifting
const FRICTION = 5.5; // inertia decay rate
const SNAP_SPRING = 10; // gentle snap pull after drag/button

function wrapOffset(raw, total) {
  let offset = ((raw % total) + total) % total;
  if (offset > total / 2) offset -= total;
  return offset;
}

/**
 * Continuous 3D Concave Carousel ("gallery wall curving inward around the viewer")
 * with compact cards, drag inertia, wheel/trackpad scrolling, auto-drift, and keyboard/button controls.
 */
const ConcaveCarousel = ({ items = [], label = 'Featured projects' }) => {
  const total = items.length;
  const stageRef = useRef(null);
  const slideRefs = useRef([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const physRef = useRef({
    pos: 0,
    target: null,
    velocity: 0,
    dragging: false,
    hovered: false,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    dragDistance: 0,
    stageWidth: 1000,
    activeIndex: 0
  });

  const autoPausedRef = useRef(autoPaused);
  autoPausedRef.current = autoPaused;

  const snapTo = useCallback(
    (index, announce = true) => {
      if (total === 0) return;
      const p = physRef.current;
      const currentNearest = Math.round(p.pos);
      const currentMod = ((currentNearest % total) + total) % total;
      const nextMod = ((index % total) + total) % total;
      let delta = nextMod - currentMod;
      if (delta > total / 2) delta -= total;
      if (delta < -total / 2) delta += total;

      p.target = currentNearest + delta;
      p.velocity = 0;

      if (announce) {
        const item = items[nextMod];
        setAnnouncement(`Project ${nextMod + 1} of ${total}: ${item.title}`);
      }
    },
    [items, total]
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || total === 0) return undefined;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduceMotion = motionQuery?.matches ?? false;

    const updateSize = () => {
      physRef.current.stageWidth = Math.max(320, stage.clientWidth);
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(stage);

    const onMotionChange = (e) => {
      reduceMotion = e.matches;
    };
    motionQuery?.addEventListener('change', onMotionChange);

    const onWheel = (e) => {
      // Only capture horizontal trackpad/wheel gestures so vertical page scroll stays native
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      const p = physRef.current;
      p.target = null;
      p.pos += e.deltaX / 260;
      p.velocity = Math.max(-5, Math.min(5, e.deltaX / 90));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });

    let raf = 0;
    let prevTime = performance.now();

    const layoutSlides = () => {
      const p = physRef.current;
      const compact = p.stageWidth < 680;
      const radius = compact ? Math.max(250, p.stageWidth * 0.62) : Math.min(560, p.stageWidth * 0.54);
      const thetaStepDeg = compact ? 36 : 27;
      const thetaStepRad = (thetaStepDeg * Math.PI) / 180;
      const maxVisible = compact ? 1.85 : 2.35;

      for (let i = 0; i < total; i++) {
        const el = slideRefs.current[i];
        if (!el) continue;

        const offset = wrapOffset(i - p.pos, total);
        const absOffset = Math.abs(offset);
        const theta = offset * thetaStepRad;
        const x = radius * Math.sin(theta);
        const z = radius * (1 - Math.cos(theta)) - 36;
        const ry = -offset * thetaStepDeg;
        const scale = Math.max(0.84, 1 - absOffset * 0.045);

        const visible = absOffset <= maxVisible;
        const fadeStart = maxVisible - 0.55;
        let opacity = 1;
        if (!visible) opacity = 0;
        else if (absOffset > fadeStart) {
          opacity = Math.max(0, 1 - (absOffset - fadeStart) / 0.55);
        } else {
          opacity = Math.max(0.55, 1 - absOffset * 0.14);
        }

        el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(50 - absOffset * 10));
        el.style.pointerEvents = visible && opacity > 0.15 ? 'auto' : 'none';
      }

      const nearest = ((Math.round(p.pos) % total) + total) % total;
      if (nearest !== p.activeIndex) {
        p.activeIndex = nearest;
        setActiveIndex(nearest);
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const p = physRef.current;

      if (!p.dragging) {
        if (p.target !== null) {
          if (reduceMotion) {
            p.pos = p.target;
            p.target = null;
          } else {
            const diff = p.target - p.pos;
            if (Math.abs(diff) < 0.002) {
              p.pos = p.target;
              p.target = null;
            } else {
              p.pos += diff * (1 - Math.exp(-SNAP_SPRING * dt));
            }
          }
        } else if (Math.abs(p.velocity) > 0.01) {
          p.pos += p.velocity * dt;
          p.velocity *= Math.exp(-FRICTION * dt);
          if (Math.abs(p.velocity) <= 0.02) {
            p.velocity = 0;
          }
        } else if (!autoPausedRef.current && !p.hovered && !reduceMotion) {
          p.pos += AUTO_SPEED * dt;
        }
      }

      layoutSlides();
      raf = requestAnimationFrame(tick);
    };

    layoutSlides();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      motionQuery?.removeEventListener('change', onMotionChange);
      stage.removeEventListener('wheel', onWheel);
    };
  }, [total]);

  const handlePointerDown = (e) => {
    if (e.target.closest('a, button')) return;
    const p = physRef.current;
    p.dragging = true;
    p.target = null;
    p.velocity = 0;
    p.startX = e.clientX;
    p.lastX = e.clientX;
    p.lastTime = performance.now();
    p.dragDistance = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    const p = physRef.current;
    if (!p.dragging) return;

    const now = performance.now();
    const dx = e.clientX - p.lastX;
    const dt = Math.max(0.004, (now - p.lastTime) / 1000);
    const pxPerSlide = p.stageWidth < 680 ? 210 : 250;

    p.dragDistance += Math.abs(dx);
    p.pos -= dx / pxPerSlide;
    const instVel = -(dx / pxPerSlide) / dt;
    p.velocity = p.velocity * 0.4 + Math.max(-8, Math.min(8, instVel)) * 0.6;
    p.lastX = e.clientX;
    p.lastTime = now;
  };

  const endDrag = () => {
    const p = physRef.current;
    if (!p.dragging) return;
    p.dragging = false;
    setIsDragging(false);
    if (Math.abs(p.velocity) < 0.15) {
      p.velocity = 0;
    }
  };

  const handleKeyDown = (e) => {
    if (e.target.closest('a, button')) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      snapTo(activeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      snapTo(activeIndex + 1);
    }
  };

  if (total === 0) return null;

  return (
    <div
      className={`concave-carousel ${isDragging ? 'is-dragging' : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => {
        physRef.current.hovered = true;
      }}
      onMouseLeave={() => {
        physRef.current.hovered = false;
      }}
    >
      <div
        ref={stageRef}
        className="concave-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="concave-track" role="group" aria-label="Project slides">
          {items.map((project, index) => {
            const isCenter = index === activeIndex;
            const isPlaceholder = Boolean(project.placeholder);

            return (
              <article
                key={project.title}
                ref={(el) => {
                  slideRefs.current[index] = el;
                }}
                className={`concave-slide ${isCenter ? 'is-active' : ''} ${isPlaceholder ? 'is-placeholder' : ''}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${total}: ${project.title}`}
                onClick={() => {
                  if (physRef.current.dragDistance < 8 && !isCenter) {
                    snapTo(index);
                  }
                }}
              >
                <div className="concave-card">
                  <div className="concave-media">
                    {project.img ? (
                      <img src={project.img} alt={project.title} loading="lazy" draggable="false" />
                    ) : (
                      <div className="concave-placeholder-art" aria-hidden="true">
                        <span className="concave-placeholder-grid" />
                        <i className="fas fa-layer-group"></i>
                      </div>
                    )}
                    <div className="concave-media-vignette" />
                    <span className="concave-index mono">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {isPlaceholder && (
                      <span className="concave-badge-soon mono">Soon</span>
                    )}
                  </div>
                  <div className="concave-body">
                    <div className="concave-tech-row">
                      {project.tech.slice(0, 3).map((t) => (
                        <span key={t} className="tech-tag mono">
                          {t}
                        </span>
                      ))}
                    </div>
                    <h3 className="concave-title">{project.title}</h3>
                    <p className="concave-desc gray">{project.desc}</p>
                    <div className="concave-card-footer">
                      {isPlaceholder ? (
                        <span className="concave-soon-label mono">In Progress</span>
                      ) : (
                        <a
                          href={project.live}
                          className="concave-demo-link mono"
                          target={project.live.startsWith('http') ? '_blank' : '_self'}
                          rel={project.live.startsWith('http') ? 'noreferrer' : undefined}
                        >
                          Live Demo <i className="fas fa-arrow-right" aria-hidden="true"></i>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="concave-footer">
        <div className="concave-controls">
          <button
            type="button"
            className="concave-nav-btn"
            onClick={() => snapTo(activeIndex - 1)}
            aria-label="Previous project"
          >
            <i className="fas fa-chevron-left" aria-hidden="true"></i>
          </button>

          <nav className="concave-markers" aria-label="Choose a project">
            {items.map((project, index) => (
              <button
                key={project.title}
                type="button"
                className="concave-marker"
                aria-label={`Go to ${project.title}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => snapTo(index)}
              >
                <span className="concave-marker-dot" aria-hidden="true" />
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="concave-nav-btn"
            onClick={() => snapTo(activeIndex + 1)}
            aria-label="Next project"
          >
            <i className="fas fa-chevron-right" aria-hidden="true"></i>
          </button>

          <button
            type="button"
            className="concave-nav-btn concave-play-btn"
            onClick={() => setAutoPaused((prev) => !prev)}
            aria-label={autoPaused ? 'Resume carousel motion' : 'Pause carousel motion'}
            title={autoPaused ? 'Resume carousel motion' : 'Pause carousel motion'}
          >
            <i className={`fas ${autoPaused ? 'fa-play' : 'fa-pause'}`} aria-hidden="true"></i>
          </button>
        </div>
        <p className="concave-hint mono gray">Drag or swipe the curved wall · click any card to center</p>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
};

export default ConcaveCarousel;
