import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import CircularCarousel from './components/CircularCarousel';
import heroVideo from './assets/hero-video.mp4';

function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('visible');
        } else {
          el.classList.remove('visible');
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);
  return ref;
}

function RevealDiv({ className = '', children, delay = 0, ...props }) {
  const ref = useReveal();
  return (
    <div
      ref={ref}
      className={`reveal ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
      {...props}
    >
      {children}
    </div>
  );
}

const SECTION_IDS = ['home', 'about', 'skills', 'projects', 'contact'];

const App = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = SECTION_IDS
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (sections.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-40% 0px -40% 0px', threshold: [0, 0.25, 0.5, 0.75] }
    );

    sections.forEach((sec) => observer.observe(sec));

    const onSnapChange = (e) => {
      const id = e.snapTargetBlock?.id;
      if (id && SECTION_IDS.includes(id)) {
        setActiveSection(id);
      }
    };
    document.addEventListener('scrollsnapchange', onSnapChange);

    return () => {
      observer.disconnect();
      document.removeEventListener('scrollsnapchange', onSnapChange);
    };
  }, []);

  return (
    <div className={`app ${menuOpen ? 'menu-open' : ''}`}>
      <Navbar
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        scrolled={scrolled}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />
      <SocialLinks />
      <main>
        <HomeSection />
        <About />
        <Skills />
        <Projects />
        <Contact />
      </main>
    </div>
  );
};

const Navbar = ({ menuOpen, setMenuOpen, scrolled, activeSection, setActiveSection }) => (
  <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
    <div className="container nav-container">
      <a href="#home" className="logo mono" onClick={() => setActiveSection('home')}>
        <span className="purple">{"</>"}</span> Dakshinya
      </a>
      <div className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>
        <span className={`bar ${menuOpen ? 'open' : ''}`}></span>
        <span className={`bar ${menuOpen ? 'open' : ''}`}></span>
        <span className={`bar ${menuOpen ? 'open' : ''}`}></span>
      </div>
      <nav className={`nav-menu ${menuOpen ? 'active' : ''}`} aria-label="Primary navigation">
        <ul className="nav-links mono">
          {['home', 'about', 'skills', 'projects', 'contacts'].map((item) => {
            const targetId = item === 'contacts' ? 'contact' : item;
            const isActive = activeSection === targetId;
            return (
              <li key={item}>
                <a
                  href={`#${targetId}`}
                  className={isActive ? 'active' : ''}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => {
                    setActiveSection(targetId);
                    setMenuOpen(false);
                  }}
                >
                  <span className="purple">#</span>{item}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  </header>
);

const SocialLinks = () => (
  <div className="social-links-fixed">
    <div className="line"></div>
    <a href="mailto:dakshee02@gmail.com" aria-label="Email"><i className="fas fa-envelope"></i></a>
    <a href="https://www.linkedin.com/in/dakshinya-mohan-raj-6a311732b/" target="_blank" rel="noreferrer" aria-label="LinkedIn"><i className="fab fa-linkedin"></i></a>
    <a href="https://github.com/Dakshinya-mohanRaj" target="_blank" rel="noreferrer" aria-label="GitHub"><i className="fab fa-github"></i></a>
    <div className="line"></div>
  </div>
);

const HomeSection = () => {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      video.pause();
      setPlaying(false);
      return undefined;
    }

    let unlockCleanup = () => { };

    const startWithVoice = () => {
      video.muted = false;
      video.volume = 1;
      video.play()
        .then(() => {
          setMuted(false);
          setPlaying(true);
        })
        .catch(() => {
          // Browsers block unmuted autoplay until first user gesture; play muted and unmute on first interaction
          video.muted = true;
          setMuted(true);
          video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));

          const unlockAudio = () => {
            video.muted = false;
            video.volume = 1;
            setMuted(false);
            if (video.paused) {
              video.play().then(() => setPlaying(true)).catch(() => { });
            }
            unlockCleanup();
          };

          window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
          window.addEventListener('keydown', unlockAudio, { once: true });
          window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });

          unlockCleanup = () => {
            window.removeEventListener('pointerdown', unlockAudio);
            window.removeEventListener('keydown', unlockAudio);
            window.removeEventListener('touchstart', unlockAudio);
          };
        });
    };

    startWithVoice();
    return () => unlockCleanup();
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setPlaying(true)).catch(() => { });
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !muted;
    video.muted = nextMuted;
    if (!nextMuted) video.volume = 1;
    setMuted(nextMuted);
    if (!nextMuted && video.paused) {
      video.play().then(() => setPlaying(true)).catch(() => { });
    }
  };

  return (
    <section id="home" tabIndex={-1} className="page-section home-screen">
      <div className="home-video-bg">
        <video
          ref={videoRef}
          className="home-video"
          src={heroVideo}
          autoPlay
          loop
          muted={muted}
          playsInline
          preload="auto"
          aria-label="Dakshinya MohanRaj introduction video"
        />
        <div className="home-video-scrim" aria-hidden="true" />
      </div>

      <div className="container home-inner">
        <div className="hero">
          <div className="hero-spacer" aria-hidden="true" />
          <div className="hero-content">
            <div className="hero-meta">
              <p className="hero-greeting mono purple">Hello,</p>
              <span className="hero-badge mono">
                <span className="purple">{'<'}</span>open to work<span className="purple">{'/>'}</span>
              </span>
            </div>
            <h1 className="hero-title">
              <span className="purple">Dakshinya</span> MohanRaj<br />
              Full Stack Developer
            </h1>
            <p className="hero-desc gray">
              Building end-to-end web solutions with modern technologies.
            </p>
            <div className="hero-actions">
              <a href="#projects" className="btn-primary mono">View Projects</a>
              <button className="btn-ghost mono" onClick={() => {
                const el = document.getElementById('about');
                if (el) {
                  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                  el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
                }
              }}>About Me</button>
            </div>
          </div>
        </div>
        <Quote />
      </div>

      <div className="home-video-controls">
        <button
          type="button"
          className="hero-media-btn"
          onClick={togglePlay}
          aria-label={playing ? 'Pause intro video' : 'Play intro video'}
          title={playing ? 'Pause video' : 'Play video'}
        >
          <i className={`fas ${playing ? 'fa-pause' : 'fa-play'}`} aria-hidden="true"></i>
        </button>
        <button
          type="button"
          className="hero-media-btn"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute intro video' : 'Mute intro video'}
          title={muted ? 'Turn sound on' : 'Mute sound'}
        >
          <i className={`fas ${muted ? 'fa-volume-xmark' : 'fa-volume-high'}`} aria-hidden="true"></i>
        </button>
      </div>
    </section>
  );
};

const Quote = () => (
  <div className="quote-section">
    <div className="quote-accent"></div>
    <blockquote className="quote-text">
      Control can sometimes be an illusion. But sometimes you need illusion to gain control.
    </blockquote>
    <cite className="quote-author mono">— Miss. Who</cite>
  </div>
);

const Projects = () => {
  const projects = [
    {
      img: "https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=600&auto=format&fit=crop",
      tech: ["HTML", "CSS", "JavaScript", "Vercel"],
      title: "Nail Glam",
      desc: "Luxury nail products & beauty e-commerce platform with interactive shopping portal",
      live: "https://nail-glam-e-commerce-website.vercel.app/",
    },
    {
      img: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=600&auto=format&fit=crop",
      tech: ["Next.js", "React", "Tailwind", "PostgreSQL", "Neon", "MongoDB", "JWT Auth"],
      title: "Staff Task Scheduling Portal",
      desc: "College staff portal for assigning, tracking and monitoring team tasks and schedules",
      live: "https://staff-task-scheduling-portal.vercel.app/",
    },
    {
      img: "https://images.unsplash.com/photo-1677442136019-21780ecad995?q=80&w=600&auto=format&fit=crop",
      tech: ["Python", "FastAPI", "RAG", "Vector Search", "OpenAI"],
      title: "DocuBot — AI Document Assistant",
      desc: "RAG-powered assistant for chatting with your PDFs, DOCX and text using document-grounded vector search",
      live: "https://docubot-5fy3.onrender.com",
    },
  ];

  const [activeIndex, setActiveIndex] = useState(0);

  const carouselItems = projects.map((p) => ({
    src: p.img,
    alt: p.title,
    title: p.title,
    subtitle: p.tech.slice(0, 3).join(' · ')
  }));

  const activeProject = projects[activeIndex] ?? projects[0];

  return (
    <section id="projects" tabIndex={-1} className="page-section projects">
      <div className="container section-inner">
        <RevealDiv>
          <div className="section-header">
            <h2 className="mono"><span className="purple">#</span>projects</h2>
            <div className="line"></div>
            <a href={activeProject.live} target="_blank" rel="noreferrer" className="view-all mono">
              Live Demo <span className="purple">~{'>'}</span>
            </a>
          </div>
        </RevealDiv>

        <RevealDiv delay={120}>
          <div className="circular-projects-wrap">
            <div className="circular-projects-stage">
              <CircularCarousel
                items={carouselItems}
                preset="cylinder"
                intro="rise"
                cardWidth={230}
                aspectRatio={1.15}
                gap={28}
                speed={14}
                fadeColor="#0a0a0a"
                captions
                onChange={setActiveIndex}
                onItemClick={(_item, index) => setActiveIndex(index)}
              />
            </div>

            <div className="circular-project-bar">
              <div className="circular-project-info">
                <div className="project-tech-row">
                  {activeProject.tech.map((t) => (
                    <span key={t} className="tech-tag mono">{t}</span>
                  ))}
                </div>
                <p className="project-desc gray">{activeProject.desc}</p>
              </div>
              <a
                href={activeProject.live}
                className="btn-primary mono project-live-btn"
                target="_blank"
                rel="noreferrer"
              >
                Live Demo <i className="fas fa-arrow-right" aria-hidden="true"></i>
              </a>
            </div>
          </div>
        </RevealDiv>
      </div>
    </section>
  );
};

const Skills = () => {
  const skillList = [
    { icon: "fab fa-html5", name: "HTML", color: "#E34F26", cat: "dev" },
    { icon: "fab fa-css3-alt", name: "CSS", color: "#1572B6", cat: "dev" },
    { icon: "fab fa-js", name: "JavaScript", color: "#F7DF1E", cat: "dev" },
    { icon: "fas fa-code", name: "TypeScript", color: "#3178C6", cat: "dev" },
    { icon: "fab fa-react", name: "React", color: "#61DAFB", cat: "dev" },
    { icon: "fab fa-nextjs", name: "Next.js", color: "#FFFFFF", cat: "dev" },
    { icon: "fab fa-node-js", name: "Node.js", color: "#5FA04E", cat: "dev" },
    { icon: "fab fa-java", name: "Java", color: "#007396", cat: "dev" },
    { icon: "fab fa-python", name: "Python", color: "#3776AB", cat: "dev" },
    { icon: "fas fa-gauge-high", name: "FastAPI", color: "#009688", cat: "dev" },
    { icon: "fab fa-git-alt", name: "Git", color: "#F05032", cat: "dev" },
    { icon: "fas fa-key", name: "JWT Auth", color: "#D63AFF", cat: "dev" },
    { icon: "fab fa-figma", name: "Figma", color: "#F24E1E", cat: "design" },
    { icon: "fas fa-wind", name: "Tailwind", color: "#06B6D4", cat: "design" },
    { icon: "fas fa-database", name: "PostgreSQL", color: "#4169E1", cat: "db" },
    { icon: "fas fa-bolt", name: "Neon", color: "#00E599", cat: "db" },
    { icon: "fas fa-cubes", name: "Supabase", color: "#3ECF8E", cat: "db" },
    { icon: "fas fa-code", name: "Firebase", color: "#FFCA28", cat: "db" },
    { icon: "fas fa-brain", name: "RAG", color: "#FF6B6B", cat: "ai" },
  ];

  const categories = [
    { id: "all", label: "All", color: "#8b38a4" },
    { id: "dev", label: "Development", color: "#61DAFB" },
    { id: "design", label: "Design", color: "#F24E1E" },
    { id: "db", label: "Database", color: "#3ECF8E" },
    { id: "ai", label: "AI / ML", color: "#FF6B6B" },
  ];

  const [activeCat, setActiveCat] = useState("all");
  const gridRef = useReveal(0.1);

  const filtered =
    activeCat === "all" ? skillList : skillList.filter((s) => s.cat === activeCat);

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y - rect.height / 2) / (rect.height / 2)) * -8;
    const ry = ((x - rect.width / 2) / (rect.width / 2)) * 8;
    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);
    card.style.setProperty("--rx", `${rx}deg`);
    card.style.setProperty("--ry", `${ry}deg`);
  };

  const handleMouseLeave = (e) => {
    const card = e.currentTarget;
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  };

  const handlePulse = (e) => {
    const card = e.currentTarget;
    card.classList.remove("pulse");
    void card.offsetWidth;
    card.classList.add("pulse");
  };

  return (
    <section id="skills" tabIndex={-1} className="page-section skills">
      <div className="container section-inner">
        <RevealDiv>
          <div className="section-header">
            <h2 className="mono"><span className="purple">#</span>skills</h2>
            <div className="line"></div>
          </div>
        </RevealDiv>
        <RevealDiv delay={100}>
          <div className="skill-tabs">
            {categories.map((c) => {
              const count =
                c.id === "all"
                  ? skillList.length
                  : skillList.filter((s) => s.cat === c.id).length;
              return (
                <button
                  key={c.id}
                  className={`skill-tab mono ${activeCat === c.id ? "active" : ""}`}
                  style={{ "--tab-color": c.color }}
                  onClick={() => setActiveCat(c.id)}
                >
                  {c.label}
                  <span className="skill-tab-count">{count}</span>
                </button>
              );
            })}
          </div>
        </RevealDiv>
        <div ref={gridRef} className="skills-grid">
          <div className="skills-grid-inner" key={activeCat}>
            {filtered.map((s, i) => (
              <div
                key={`${s.name}-${i}`}
                className="skill-card"
                style={{ "--skill-color": s.color, "--i": i }}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onClick={handlePulse}
              >
                <div className="skill-card-inner">
                  <div className="skill-card-glow" />
                  <i className={s.icon}></i>
                  <span className="mono">{s.name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const About = () => (
  <section id="about" tabIndex={-1} className="page-section about">
    <div className="container section-inner">
      <RevealDiv>
        <div className="section-header">
          <h2 className="mono"><span className="purple">#</span>about-me</h2>
          <div className="line"></div>
        </div>
      </RevealDiv>
      <div className="about-layout">
        <RevealDiv className="about-text" delay={100}>
          <p className="about-intro">Behind the code</p>
          <p className="gray">
            I'm a 3rd year Computer Science Engineering student at K S R College with a passion for full stack development. I work across the entire stack — from crafting responsive UIs to designing APIs and managing databases — to build complete, production-ready applications.
          </p>
          <p className="gray">
            I enjoy turning complex problems into simple, intuitive solutions. Every project is an opportunity to refine my craft, learn something new, and push what's possible on the web.
          </p>
        </RevealDiv>
        <RevealDiv className="about-visual" delay={300}>
          <TypeTerminal />
        </RevealDiv>
      </div>
    </div>
  </section>
);

const TypeTerminal = () => {
  const lines = [
    { prefix: 'user', text: 'whoami', delay: 400 },
    { prefix: '', text: 'Dakshinya MohanRaj', delay: 600 },
    { prefix: 'user', text: 'cat /role', delay: 500 },
    { prefix: '', text: 'Full Stack Developer', delay: 600 },
    { prefix: 'user', text: 'cat /education', delay: 500 },
    { prefix: '', text: 'CS @ KSR College · 3rd Year', delay: 600 },
    { prefix: 'user', text: 'cat /stack', delay: 500 },
    { prefix: '', text: 'React · Node · Firebase · Supabase', delay: 600 },
    { prefix: 'user', text: './status', delay: 500 },
    { prefix: '', text: 'Building cool stuff ✨', delay: 600 },
  ];

  const [visibleLines, setVisibleLines] = useState([]);
  const [typing, setTyping] = useState({});

  useEffect(() => {
    let timeouts = [];
    let charIndex = 0;
    let lineIndex = 0;
    let currentText = '';

    const typeNext = () => {
      if (lineIndex >= lines.length) return;
      const line = lines[lineIndex];

      if (line.prefix) {
        setVisibleLines(prev => [...prev, { prefix: line.prefix, text: '', isPrompt: true }]);
        setTyping(prev => ({ ...prev, [lineIndex]: true }));
        currentText = '';
        charIndex = 0;

        const typeChars = () => {
          if (charIndex < line.text.length) {
            currentText += line.text[charIndex];
            setVisibleLines(prev => {
              const updated = [...prev];
              updated[updated.length - 1] = { prefix: line.prefix, text: currentText, isPrompt: true };
              return updated;
            });
            charIndex++;
            timeouts.push(setTimeout(typeChars, 40 + Math.random() * 60));
          } else {
            setTyping(prev => ({ ...prev, [lineIndex]: false }));
            lineIndex++;
            timeouts.push(setTimeout(typeNext, line.delay));
          }
        };
        typeChars();
      } else {
        setVisibleLines(prev => [...prev, { prefix: '', text: line.text, isPrompt: false }]);
        lineIndex++;
        timeouts.push(setTimeout(typeNext, line.delay));
      }
    };

    timeouts.push(setTimeout(typeNext, 600));

    return () => timeouts.forEach(clearTimeout);
  }, []);

  return (
    <div className="terminal">
      <div className="terminal-bar">
        <div className="terminal-dots">
          <span className="term-dot red" />
          <span className="term-dot yellow" />
          <span className="term-dot green" />
        </div>
        <span className="terminal-title mono">about.sh</span>
      </div>
      <div className="terminal-body">
        {visibleLines.map((ln, i) => (
          <div key={i} className={`term-line ${ln.isPrompt ? 'prompt' : 'output'}`}>
            {ln.isPrompt ? (
              <><span className="term-prompt">┌──(</span><span className="term-user">dakshinya</span><span className="term-prompt">㉿</span><span className="term-host">portfolio</span><span className="term-prompt">)-[~]</span><br /><span className="term-prompt">└─$</span> <span className="term-cmd">{ln.text}</span></>
            ) : (
              <span className="term-output">{ln.text}</span>
            )}
          </div>
        ))}
        {visibleLines.length < lines.length && (
          <div className="term-line prompt">
            <span className="term-prompt">┌──(</span><span className="term-user">dakshinya</span><span className="term-prompt">㉿</span><span className="term-host">portfolio</span><span className="term-prompt">)-[~]</span><br /><span className="term-prompt">└─$</span> <span className="term-cursor">▊</span>
          </div>
        )}
      </div>
    </div>
  );
};

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;
    setSent(true);
    setTimeout(() => setSent(false), 3000);
    setForm({ name: '', email: '', message: '' });
    window.open(`mailto:dakshee02@gmail.com?subject=Hello from ${form.name}&body=${form.message}`, '_blank');
  };

  const copyEmail = () => {
    navigator.clipboard.writeText('dakshee02@gmail.com');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section id="contact" tabIndex={-1} className="page-section contact">
      <div className="contact-bg-orb" />
      <div className="container section-inner contact-inner">
        <RevealDiv>
          <div className="section-header" style={{ justifyContent: 'center' }}>
            <h2 className="mono"><span className="purple">#</span>contacts</h2>
          </div>
        </RevealDiv>
        <div className="contact-card">
          <RevealDiv className="contact-form-side" delay={80}>
            <h3 className="mono form-heading">
              <span className="purple">$</span> send_message
            </h3>
            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="form-field">
                <input id="cf-name" name="name" value={form.name} onChange={handleChange} placeholder=" " required />
                <label htmlFor="cf-name">Name</label>
              </div>
              <div className="form-field">
                <input id="cf-email" name="email" type="email" value={form.email} onChange={handleChange} placeholder=" " required />
                <label htmlFor="cf-email">Email</label>
              </div>
              <div className="form-field">
                <textarea id="cf-msg" name="message" value={form.message} onChange={handleChange} placeholder=" " rows="4" required />
                <label htmlFor="cf-msg">Message</label>
              </div>
              <button type="submit" className={`btn-primary mono send-btn ${sent ? 'sent' : ''}`}>
                {sent ? <><i className="fas fa-check"></i> Sent!</> : <>Send <i className="fas fa-arrow-right"></i></>}
              </button>
            </form>
          </RevealDiv>
          <div className="contact-divider" />
          <RevealDiv className="contact-info-side" delay={180}>
            <h3 className="mono form-heading">
              <span className="purple">$</span> contact_info
            </h3>
            <div className="contact-cards">
              <a href="mailto:dakshee02@gmail.com" className="c-card" onClick={(e) => { e.preventDefault(); copyEmail(); }}>
                <div className="c-card-icon"><i className="fas fa-envelope"></i></div>
                <div className="c-card-text">
                  <span className="c-card-label mono">Email</span>
                  <span className="c-card-value">dakshee02@gmail.com</span>
                </div>
                <span className="c-card-action mono">{copied ? 'copied!' : 'copy'}</span>
              </a>
              <a href="https://www.linkedin.com/in/dakshinya-mohan-raj-6a311732b/" target="_blank" rel="noreferrer" className="c-card">
                <div className="c-card-icon"><i className="fab fa-linkedin-in"></i></div>
                <div className="c-card-text">
                  <span className="c-card-label mono">LinkedIn</span>
                  <span className="c-card-value">Dakshinya MohanRaj</span>
                </div>
                <span className="c-card-action mono"><i className="fas fa-external-link-alt"></i></span>
              </a>
              <a href="https://github.com/Dakshinya-mohanRaj" target="_blank" rel="noreferrer" className="c-card">
                <div className="c-card-icon"><i className="fab fa-github"></i></div>
                <div className="c-card-text">
                  <span className="c-card-label mono">GitHub</span>
                  <span className="c-card-value">@Dakshinya-mohanRaj</span>
                </div>
                <span className="c-card-action mono"><i className="fas fa-external-link-alt"></i></span>
              </a>
            </div>
          </RevealDiv>
        </div>
      </div>
      <Footer />
    </section>
  );
};

const Footer = () => (
  <footer className="footer">
    <div className="container footer-inner">
      <div className="footer-brand mono">
        <span className="purple">{"</>"}</span> Dakshinya
      </div>
      <p className="footer-copy gray">Designed & Built by Dakshinya MohanRaj &copy; 2026</p>
    </div>
  </footer>
);

export default App;
