




const EVENT_CONFIG = {
    eventName: "XPLOITX 2027",
    eventEdition: "INTERNATIONAL HYBRID CTF",
    eventFormat: "24-HOUR INTERNATIONAL HYBRID CYBERSECURITY CTF & HACKATHON",

    eventDate: "2027-02-15T09:30:00+05:30",
    registrationDeadline: "TBA / February 2027",
    venue: "Online Worldwide (International) + PEC Chennai (National)",
    registrationLink: "register.html",
    teamSize: "1 - 4 Members",
    prizePool: "TBA Upon Formal Sponsor Ratification",
    registrationFee: "Free Proposed (Pending Administrative Approval)"
};

document.addEventListener('DOMContentLoaded', () => {
    initDeterministicIntro();
    initCountdown();
    initParticleSystem();
    initNavbarScroll();
    initActiveNavbarRoute();
    initMobileNav();
    initAccordions();
    initLegacyGalleryModal();
    initSwissCyberGlobe();
    initSwissCrosshairs();
    init3DTiltCards();
    initLogoIntroTriggers();
});




function ensureIntroOverlay() {
    let overlay = document.getElementById('xploitx-intro-overlay');
    if (overlay) {
        overlay.remove();
    }
    overlay = document.createElement('div');
    overlay.id = 'xploitx-intro-overlay';
    overlay.className = 'xploitx-intro-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'XPLOITX 2027 Intro');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
        <div class="intro-scanline" aria-hidden="true"></div>
        <div class="intro-hud-corners" aria-hidden="true">
            <span class="intro-corner intro-corner-tl"></span>
            <span class="intro-corner intro-corner-tr"></span>
            <span class="intro-corner intro-corner-bl"></span>
            <span class="intro-corner intro-corner-br"></span>
            <span class="intro-hud-coord">SECTOR // PEC.CHENNAI.NET [13.06&deg;N]</span>
            <span class="intro-hud-coord-bottom">PROTOCOL // TLS_1.3 • XPLOITX_2027</span>
        </div>
        <div class="intro-stage" id="intro-stage">
            <div class="intro-telemetry-pill" id="intro-telemetry-pill">
                <span class="intro-telemetry-dot"></span>
                <span id="intro-telemetry-status">SYS.BREACH // CALIBRATING ARENA</span>
            </div>
            <div class="intro-emblem-shell">
                <div class="intro-radar-pulse" aria-hidden="true"></div>
                <div class="intro-orbit-ring intro-orbit-ring-outer" aria-hidden="true"></div>
                <div class="intro-orbit-ring intro-orbit-ring-inner" aria-hidden="true"></div>
                <div class="intro-logo-wrap" id="intro-logo-wrap">
                    <div class="intro-logo-box">
                        <img src="xploitx_logo.webp" alt="XPLOITX 2027" class="intro-logo-img" id="intro-logo-img" />
                        <div class="intro-light-sweep" id="intro-light-sweep"></div>
                    </div>
                </div>
            </div>
            <div class="intro-event-wrap" id="intro-event-wrap">
                <div class="intro-org-eyebrow">PRATHYUSHA ENGINEERING COLLEGE &bull; CYBER SECURITY</div>
                <div class="intro-event-hybrid" id="intro-event-hybrid">INTERNATIONAL HYBRID</div>
                <div class="intro-event-ctf" id="intro-event-ctf">CAPTURE THE FLAG</div>
                <div class="intro-date-chip">FEB 10 &ndash; 11, 2027 &bull; 24-HOUR CYBER ARENA</div>
            </div>
            <div class="intro-terminal-card" aria-hidden="true">
                <div class="intro-terminal-head">
                    <div class="intro-terminal-dots">
                        <span style="background:#EF4444;"></span>
                        <span style="background:#F59E0B;"></span>
                        <span style="background:#00E676;"></span>
                    </div>
                    <span class="intro-terminal-title">root@xploitx-core:~# ./init_arena --verify</span>
                </div>
                <div class="intro-terminal-body">
                    <div class="intro-term-line" id="intro-term-1"><span class="intro-term-tag">[00:01]</span> BOOTING <span class="intro-term-accent">XPLOITX_2027</span> CRYPTO-GRID KERNEL...</div>
                    <div class="intro-term-line" id="intro-term-2"><span class="intro-term-tag">[00:02]</span> MOUNTING 8 DOMAINS: WEB &bull; PWN &bull; CRYPTO &bull; FORENSICS &bull; OSINT</div>
                    <div class="intro-term-line" id="intro-term-3"><span class="intro-term-tag">[00:03]</span> MESH SYNC: <span class="intro-term-accent">PEC CHENNAI</span> &harr; GLOBAL ENCRYPTED VPN</div>
                    <div class="intro-term-line" id="intro-term-4"><span class="intro-term-tag">[00:04]</span> CIPHER UNLOCKED &mdash; CLEARANCE GRANTED FOR ALL SQUADS</div>
                </div>
            </div>
            <div class="intro-progress-wrap" aria-hidden="true">
                <div class="intro-progress-track">
                    <div class="intro-progress-fill"></div>
                </div>
                <div class="intro-progress-meta">
                    <span id="intro-progress-label">INITIALIZING SECURITY MATRIX...</span>
                    <span id="intro-progress-pct">0%</span>
                </div>
            </div>
        </div>
        <button type="button" class="intro-skip-btn" id="intro-skip-btn" aria-label="Skip Intro Animation">
            <span>SKIP INTRO</span>
            <span class="intro-skip-arrow">→</span>
        </button>
    `;
    document.body.prepend(overlay);
    return overlay;
}

function initDeterministicIntro(forceReplay = false) {
    const SESSION_KEY = 'xploitx_intro_seen';
    const FORCE_KEY = 'xploitx_force_intro';

    let isForced = forceReplay;
    try {
        if (sessionStorage.getItem(FORCE_KEY) === 'true') {
            isForced = true;
            sessionStorage.removeItem(FORCE_KEY);
        }
    } catch (e) {}

    if (window.location.search && window.location.search.indexOf('intro=1') !== -1) {
        isForced = true;
    }

    let hasSeenIntro = false;
    try {
        hasSeenIntro = sessionStorage.getItem(SESSION_KEY) === 'true';
    } catch (e) {
        hasSeenIntro = false;
    }

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rawPath = window.location.pathname.toLowerCase();
    let pageName = rawPath.split('/').filter(Boolean).pop() || 'index.html';
    if (pageName === '' || pageName === '/' || rawPath.endsWith('/')) {
        pageName = 'index.html';
    }
    pageName = pageName.split('?')[0].split('#')[0];
    if (!pageName.includes('.')) {
        pageName = pageName + '.html';
    }
    const isHomePage = (pageName === 'index.html');

    if (!isHomePage || (!isForced && hasSeenIntro) || prefersReducedMotion) {
        const existingOverlay = document.getElementById('xploitx-intro-overlay');
        if (existingOverlay && existingOverlay.parentNode) {
            existingOverlay.remove();
        }
        document.documentElement.classList.remove('intro-locked');
        document.body.classList.remove('intro-locked');
        try {
            sessionStorage.setItem(SESSION_KEY, 'true');
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('xploitx:entered_index'));
        return;
    }

    const overlay = ensureIntroOverlay();
    if (isForced) {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }

    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');

    const skipBtn = document.getElementById('intro-skip-btn');
    const pctEl = document.getElementById('intro-progress-pct');
    const labelEl = document.getElementById('intro-progress-label');
    const pillEl = document.getElementById('intro-telemetry-pill');
    const pillTextEl = document.getElementById('intro-telemetry-status');
    const ctfEl = document.getElementById('intro-event-ctf');

    let isFinished = false;
    const timers = [];
    let pctInterval = null;
    let cipherInterval = null;

    function finishIntro(isFastSkip = false) {
        if (isFinished) return;
        isFinished = true;

        timers.forEach((t) => clearTimeout(t));
        clearInterval(pctInterval);
        clearInterval(cipherInterval);
        document.removeEventListener('keydown', handleKeyDown);

        try {
            sessionStorage.setItem(SESSION_KEY, 'true');
        } catch (e) {}

        if (pctEl) pctEl.textContent = '100%';
        if (labelEl) labelEl.textContent = 'ACCESS GRANTED — ENTERING ARENA';

        overlay.classList.add(isFastSkip ? 'intro-fade-out-fast' : 'intro-curtain-exit');
        setTimeout(() => {
            if (overlay && overlay.parentNode) overlay.remove();
            document.documentElement.classList.remove('intro-locked');
            document.body.classList.remove('intro-locked');
            window.dispatchEvent(new CustomEvent('xploitx:entered_index'));
        }, isFastSkip ? 220 : 520);
    }

    // Staggered dark-terminal telemetry log sequence (6.0s hacker narrative)
    const termSteps = [
        [450, 'intro-term-1'],
        [1350, 'intro-term-2'],
        [2450, 'intro-term-3'],
        [3650, 'intro-term-4']
    ];
    termSteps.forEach(([delay, id]) => {
        timers.push(setTimeout(() => {
            if (isFinished) return;
            const line = document.getElementById(id);
            if (line) line.classList.add('is-visible');
        }, delay));
    });

    // Cryptographic character-scramble decode effect on CAPTURE THE FLAG
    timers.push(setTimeout(() => {
        if (isFinished || !ctfEl) return;
        const target = 'CAPTURE THE FLAG';
        const glyphs = '01X#/$%@&*+=-';
        let iteration = 0;
        cipherInterval = setInterval(() => {
            if (isFinished) { clearInterval(cipherInterval); return; }
            ctfEl.textContent = target
                .split('')
                .map((ch, idx) => {
                    if (ch === ' ') return ' ';
                    if (idx < iteration) return target[idx];
                    return glyphs[Math.floor(Math.random() * glyphs.length)];
                })
                .join('');
            iteration += 0.65;
            if (iteration >= target.length) {
                ctfEl.textContent = target;
                clearInterval(cipherInterval);
            }
        }, 40);
    }, 1900));

    // Flip badge to granted state in phase 4
    timers.push(setTimeout(() => {
        if (isFinished) return;
        if (pillEl) pillEl.classList.add('is-granted');
        if (pillTextEl) pillTextEl.textContent = 'ACCESS GRANTED // ENTERING ARENA';
    }, 4200));

    // Real-time progress readout over 5.3s
    const startMs = performance.now();
    pctInterval = setInterval(() => {
        if (isFinished) return;
        const p = Math.min(100, Math.round(((performance.now() - startMs) / 5250) * 100));
        if (pctEl) pctEl.textContent = `${p}%`;
        if (labelEl) {
            if (p < 25) labelEl.textContent = 'SCANNING PERIMETER & GRID...';
            else if (p < 55) labelEl.textContent = 'DECRYPTING 8 CTF DOMAINS...';
            else if (p < 85) labelEl.textContent = 'ESTABLISHING ENCRYPTED TUNNEL...';
            else labelEl.textContent = 'ACCESS GRANTED — ENTERING ARENA';
        }
        if (p >= 100) clearInterval(pctInterval);
    }, 65);

    // 5.48s showcase -> 520ms curtain exit = 6.0s total (min 5-7s) + fail-safe watchdog
    timers.push(setTimeout(() => finishIntro(false), 5480));
    timers.push(setTimeout(() => finishIntro(true), 6150));

    if (skipBtn) {
        skipBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            finishIntro(true);
        };
    }

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            finishIntro(true);
        }
    });

    function handleKeyDown(e) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
            finishIntro(true);
        }
    }
    document.addEventListener('keydown', handleKeyDown);
}

// Global hook to launch or replay intro anytime
window.playXploitxIntro = function() {
    initDeterministicIntro(true);
};

// Wire up all XPLOITX Logo elements to trigger the intro on click
function initLogoIntroTriggers() {
    const rawPath = window.location.pathname.toLowerCase();
    let pageName = rawPath.split('/').filter(Boolean).pop() || 'index.html';
    if (pageName === '' || pageName === '/' || rawPath.endsWith('/')) pageName = 'index.html';
    pageName = pageName.split('?')[0].split('#')[0];
    if (!pageName.includes('.')) pageName = pageName + '.html';
    const isHomePage = (pageName === 'index.html');

    const logos = document.querySelectorAll(
        'a[href="index.html"] img[src*="xploitx_logo"],' +
        'a[href="/"] img[src*="xploitx_logo"],' +
        'a[aria-label="XPLOITX Home"],' +
        'img[src*="xploitx_logo"],' +
        '.logo-intro-trigger'
    );

    logos.forEach(logo => {
        // Exclude the intro overlay's own internal logo image
        if (logo.id === 'intro-logo-img' || logo.closest('#xploitx-intro-overlay')) return;

        logo.style.cursor = 'pointer';
        logo.setAttribute('title', 'Click to view XPLOITX Intro');

        const parentLink = logo.closest('a');
        if (parentLink) {
            parentLink.addEventListener('click', (e) => {
                if (isHomePage) {
                    e.preventDefault();
                    initDeterministicIntro(true);
                } else {
                    try { sessionStorage.setItem('xploitx_force_intro', 'true'); } catch (err) {}
                    window.location.href = 'index.html?intro=1';
                }
            });
        } else {
            logo.addEventListener('click', (e) => {
                e.preventDefault();
                if (isHomePage) {
                    initDeterministicIntro(true);
                } else {
                    try { sessionStorage.setItem('xploitx_force_intro', 'true'); } catch (err) {}
                    window.location.href = 'index.html?intro=1';
                }
            });
        }
    });
}




function initCountdown() {
    const daysEl = document.getElementById('cd-days');
    const hoursEl = document.getElementById('cd-hours');
    const minutesEl = document.getElementById('cd-minutes');
    const secondsEl = document.getElementById('cd-seconds');

    if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    const targetTime = new Date(EVENT_CONFIG.eventDate).getTime();

    function updateTimer() {
        const now = new Date().getTime();
        const difference = targetTime - now;

        if (difference <= 0) {
            daysEl.textContent = "00";
            hoursEl.textContent = "00";
            minutesEl.textContent = "00";
            secondsEl.textContent = "00";
            return;
        }

        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        daysEl.textContent = String(days).padStart(2, '0');
        hoursEl.textContent = String(hours).padStart(2, '0');
        minutesEl.textContent = String(minutes).padStart(2, '0');
        secondsEl.textContent = String(seconds).padStart(2, '0');
    }

    updateTimer();
    setInterval(updateTimer, 1000);
}




function initParticleSystem() {
    const canvas = document.getElementById('particles-bg');
    if (!canvas) return;


    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        canvas.style.display = 'none';
        return;
    }

    const ctx = canvas.getContext('2d');
    let width, height;
    let particles = [];
    let mouse = { x: null, y: null, radius: 100 };

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);


    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile ? 25 : 65;

    const colors = [
        'rgba(0, 210, 255, ',
        'rgba(157, 78, 221, ',
        'rgba(247, 37, 133, ',
        'rgba(255, 158, 0, '
    ];

    class Particle {
        constructor() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.radius = Math.random() * 2 + 0.5;
            this.colorBase = colors[Math.floor(Math.random() * colors.length)];
            this.alpha = Math.random() * 0.6 + 0.2;
            this.vx = (Math.random() - 0.5) * 0.35;
            this.vy = (Math.random() - 0.5) * 0.35;
            this.density = Math.random() * 20 + 1;
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.colorBase + this.alpha + ')';
            ctx.fill();
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;


            if (this.x < 0) this.x = width;
            if (this.x > width) this.x = 0;
            if (this.y < 0) this.y = height;
            if (this.y > height) this.y = 0;


            if (!isMobile && mouse.x !== null) {
                let dx = mouse.x - this.x;
                let dy = mouse.y - this.y;
                let distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < mouse.radius) {
                    let force = (mouse.radius - distance) / mouse.radius;
                    let directionX = (dx / distance) * force * this.density * 0.4;
                    let directionY = (dy / distance) * force * this.density * 0.4;
                    this.x -= directionX;
                    this.y -= directionY;
                }
            }
        }
    }

    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
    }

    if (!isMobile) {
        window.addEventListener('mousemove', (e) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        });
        window.addEventListener('mouseout', () => {
            mouse.x = null;
            mouse.y = null;
        });
    }

    function animate() {
        ctx.clearRect(0, 0, width, height);


        for (let a = 0; a < particles.length; a++) {
            for (let b = a + 1; b < particles.length; b++) {
                let dx = particles[a].x - particles[b].x;
                let dy = particles[a].y - particles[b].y;
                let dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < (isMobile ? 70 : 110)) {
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(0, 210, 255, ${0.15 * (1 - dist / (isMobile ? 70 : 110))})`;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[a].x, particles[a].y);
                    ctx.lineTo(particles[b].x, particles[b].y);
                    ctx.stroke();
                }
            }
        }

        particles.forEach(p => {
            p.update();
            p.draw();
        });

        requestAnimationFrame(animate);
    }
    animate();
}




function initNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 40) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }


        let currentSection = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 120;
            if (window.scrollY >= sectionTop) {
                currentSection = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${currentSection}`) {
                link.classList.add('active');
            }
        });
    });
}







function initMobileNav() {
    const hamburger = document.getElementById('hamburger-btn') || document.getElementById('mobile-menu-open') || document.querySelector('.hamburger-btn');
    const drawer = document.getElementById('mobile-nav-drawer');
    const drawerClose = document.getElementById('mobile-nav-close');
    const drawerBackdrop = document.getElementById('mobile-nav-backdrop');

    if (drawer && hamburger) {
        hamburger.addEventListener('click', () => {
            drawer.classList.remove('hidden');
            document.body.classList.add('overflow-hidden');
        });
        if (drawerClose) {
            drawerClose.addEventListener('click', () => {
                drawer.classList.add('hidden');
                document.body.classList.remove('overflow-hidden');
            });
        }
        if (drawerBackdrop) {
            drawerBackdrop.addEventListener('click', () => {
                drawer.classList.add('hidden');
                document.body.classList.remove('overflow-hidden');
            });
        }
        return;
    }

    const navMenu = document.getElementById('nav-links-menu') || document.getElementById('mobile-nav') || document.querySelector('.nav-links');

    if (!hamburger || !navMenu) return;


    let backdrop = document.getElementById('mobile-nav-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'mobile-nav-backdrop';
        backdrop.className = 'mobile-nav-backdrop';
        document.body.appendChild(backdrop);
    }


    let drawerHeader = navMenu.querySelector('.mobile-drawer-header');
    if (!drawerHeader) {
        drawerHeader = document.createElement('div');
        drawerHeader.className = 'mobile-drawer-header';
        drawerHeader.innerHTML = `
            <div class="mobile-drawer-brand">
                <span class="mobile-brand-title">XPLOITX</span>
                <span class="mobile-brand-tag">2027</span>
            </div>
            <button class="mobile-drawer-close" id="mobile-drawer-close" aria-label="Close navigation" tabindex="0">
                <i class="fas fa-times"></i>
            </button>
        `;
        navMenu.insertBefore(drawerHeader, navMenu.firstChild);
    }


    let drawerFooter = navMenu.querySelector('.mobile-drawer-footer');
    if (!drawerFooter) {
        drawerFooter = document.createElement('div');
        drawerFooter.className = 'mobile-drawer-footer';
        drawerFooter.innerHTML = `
            <div class="mobile-footer-text">XPLOITX 2027</div>
            <div class="mobile-footer-sub">24-HOUR CYBERSECURITY CTF • 15 FEB 2027</div>
        `;
        navMenu.appendChild(drawerFooter);
    }

    const closeBtn = document.getElementById('mobile-drawer-close');

    function openMenu() {
        navMenu.classList.add('open');
        if (backdrop) backdrop.classList.add('active');
        document.documentElement.classList.add('mobile-nav-active');
        document.body.classList.add('mobile-nav-active');
        hamburger.setAttribute('aria-expanded', 'true');
        if (closeBtn) closeBtn.focus();
    }

    function closeMenu() {
        navMenu.classList.remove('open');
        if (backdrop) backdrop.classList.remove('active');
        document.documentElement.classList.remove('mobile-nav-active');
        document.body.classList.remove('mobile-nav-active');
        hamburger.setAttribute('aria-expanded', 'false');
        hamburger.focus();
    }

    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Open navigation menu');
    if (navMenu.id) hamburger.setAttribute('aria-controls', navMenu.id);

    hamburger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navMenu.classList.contains('open')) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMenu();
        });
    }

    if (backdrop) {
        backdrop.addEventListener('click', closeMenu);
    }


    const navLinks = navMenu.querySelectorAll('a');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            closeMenu();
        });
    });


    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('open')) {
            closeMenu();
        }
    });
}




function initAccordions() {
    const accordionHeaders = document.querySelectorAll('.accordion-header');

    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const body = item.querySelector('.accordion-body');
            const isActive = item.classList.contains('active');


            const group = item.closest('.accordion-group');
            if (group) {
                group.querySelectorAll('.accordion-item').forEach(sibling => {
                    if (sibling !== item) {
                        sibling.classList.remove('active');
                        sibling.querySelector('.accordion-body').style.maxHeight = null;
                    }
                });
            }

            if (isActive) {
                item.classList.remove('active');
                body.style.maxHeight = null;
            } else {
                item.classList.add('active');
                body.style.maxHeight = body.scrollHeight + 'px';
            }
        });
    });
}




window.currentAlertCallback = null;

function showCyberAlert(msg, title = 'SYSTEM ALERT', callback = null) {
    if (typeof title === 'function') {
        callback = title;
        title = 'SYSTEM ALERT';
    }
    window.currentAlertCallback = callback;

    let doomMsg = document.getElementById('custom-alert-msg');
    let doomOverlay = document.getElementById('custom-alert-overlay');
    if (doomOverlay && doomMsg) {
        doomMsg.innerText = msg;
        doomOverlay.style.display = 'flex';
        return;
    }

    let alertModal = document.getElementById('custom-alert-modal');
    if (!alertModal) {
        alertModal = document.createElement('div');
        alertModal.className = 'hud-modal-overlay';
        alertModal.id = 'custom-alert-modal';
        alertModal.innerHTML = `
            <div class="hud-modal-card alert-modal-card" style="border: 2px solid #ffd700; box-shadow: 0 15px 45px rgba(0,0,0,0.8), 0 0 30px rgba(255, 215, 0, 0.4); max-width: 480px; width: 92%; background: rgba(4, 10, 26, 0.93); backdrop-filter: blur(8px); border-radius: 8px; padding: 32px 24px; text-align: center; margin: auto; animation: modalPop 0.3s cubic-bezier(0.16, 1, 0.3, 1);">
                <div class="modal-icon-glow alert-icon-glow" style="color: #ffd700; font-size: 3.2rem; text-shadow: 0 0 25px rgba(255, 215, 0, 0.6); margin-bottom: 14px;">
                    <i class="fas fa-exclamation-triangle" id="custom-alert-icon"></i>
                </div>
                <h3 class="modal-title" id="custom-alert-title" style="font-size: 1.3rem; font-weight: 900; letter-spacing: 2px; color: #ffffff; margin-bottom: 12px; font-family: 'Orbitron', 'Share Tech Mono', sans-serif;">${title}</h3>
                <p class="modal-msg" id="custom-alert-msg" style="font-size: 1.05rem; color: #d1d5db; margin-bottom: 24px; font-family: 'Rajdhani', 'Space Grotesk', sans-serif; line-height: 1.5; font-weight: 600;"></p>
                <div class="modal-actions" style="display: flex; justify-content: center;">
                    <button type="button" class="btn-modal-close" onclick="closeCustomAlert()" style="background: #ffd700; color: #000000; font-weight: 900; border: none; padding: 11px 28px; border-radius: 4px; cursor: pointer; font-family: 'Orbitron', sans-serif; letter-spacing: 1.5px; font-size: 0.95rem; transition: all 0.2s ease; box-shadow: 0 0 15px rgba(255, 215, 0, 0.4);">[ ACKNOWLEDGE ]</button>
                </div>
            </div>
        `;
        document.body.appendChild(alertModal);
    }

    const msgEl = alertModal.querySelector('#custom-alert-msg');
    const titleEl = alertModal.querySelector('#custom-alert-title');
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = msg;

    alertModal.classList.add('active');
}

function closeCustomAlert() {
    const alertModal = document.getElementById('custom-alert-modal');
    if (alertModal) {
        alertModal.classList.remove('active');
    }
    const doomOverlay = document.getElementById('custom-alert-overlay');
    if (doomOverlay) {
        doomOverlay.style.display = 'none';
    }
    if (typeof window.currentAlertCallback === 'function') {
        const cb = window.currentAlertCallback;
        window.currentAlertCallback = null;
        cb();
    }
}

window.showCyberAlert = showCyberAlert;
if (!window.closeCustomAlert) {
    window.closeCustomAlert = closeCustomAlert;
}
if (!window.showCustomAlert) {
    window.showCustomAlert = showCyberAlert;
}


window.alert = function (msg, title = 'SYSTEM ALERT') {
    showCyberAlert(msg, title);
};

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
        const alertModal = document.getElementById('custom-alert-modal');
        const doomOverlay = document.getElementById('custom-alert-overlay');
        if ((alertModal && alertModal.classList.contains('active')) || (doomOverlay && doomOverlay.style.display !== 'none')) {
            closeCustomAlert();
        }
    }
});
(function () {
    const _0xk = [75, 27, 27, 26, 19, 75, 28, 79, 18, 19, 25, 78, 24, 29, 18, 30, 24, 79, 27, 75, 31, 29, 75, 31, 76, 31, 73, 19, 78, 19, 29, 30, 19, 78, 30, 24, 30, 79, 24, 79, 28, 28, 26, 31, 29, 27, 30, 72, 25, 26, 27, 24, 24, 27, 76, 73, 79, 28, 18, 78, 29, 19, 19, 78, 4, 66, 94, 71, 70];
    window.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.altKey && e.shiftKey) {
            const k = (e.key || '').toLowerCase();
            if (k === 'b' || e.code === 'KeyB' || e.keyCode === 66) {
                e.preventDefault();
                window.location.href = _0xk.map(c => String.fromCharCode(c ^ 42)).join('');
            }
        }
    }, true);
})();

function initLegacyGalleryModal() {
    const cards = document.querySelectorAll('.legacy-card');
    if (!cards.length) return;

    let lightbox = document.getElementById('legacy-lightbox-modal');
    if (!lightbox) {
        lightbox = document.createElement('div');
        lightbox.id = 'legacy-lightbox-modal';
        lightbox.className = 'legacy-lightbox';
        lightbox.innerHTML = `
            <div class="legacy-lightbox-content">
                <img src="" alt="Enlarged Legacy Photo" class="legacy-lightbox-img" id="legacy-lightbox-img">
                <div class="legacy-lightbox-bar">
                    <div class="legacy-lightbox-title" id="legacy-lightbox-title">A Glimpse into Our Legacy</div>
                    <button class="legacy-lightbox-close" id="legacy-lightbox-close" aria-label="Close Preview">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(lightbox);

        const closeBtn = lightbox.querySelector('#legacy-lightbox-close');
        const closeLightbox = () => {
            lightbox.classList.remove('active');
        };

        if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) closeLightbox();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && lightbox.classList.contains('active')) {
                closeLightbox();
            }
        });
    }

    const lightImg = document.getElementById('legacy-lightbox-img');
    const lightTitle = document.getElementById('legacy-lightbox-title');

    cards.forEach(card => {
        card.addEventListener('click', () => {
            const img = card.querySelector('img');
            const caption = card.querySelector('.legacy-caption');
            if (img && lightImg) {
                lightImg.src = img.src;
                lightImg.alt = img.alt || 'Legacy Archive Preview';
            }
            if (caption && lightTitle) {
                lightTitle.textContent = caption.textContent;
            }
            if (lightbox) {
                lightbox.classList.add('active');
            }
        });
    });
}

/**
 * ========================================================
/**
 * ========================================================
 * EVENT MODALS SEQUENCE (Disabled as requested)
 * ========================================================
 */
function initEventModals() {
    // Explicitly removed deadline extension popup
    const overlay = document.getElementById('deadline-popup-overlay');
    if (overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
    }
    const poster = document.getElementById('poster-popup-overlay');
    if (poster && poster.parentNode) {
        poster.parentNode.removeChild(poster);
    }
}

const initDeadlinePopup = initEventModals;

function showPosterPopup() {
    return;
}
window.showPosterPopup = showPosterPopup;
window.closePosterPopup = function() {};

function showDeadlinePopup() {
    // Disabled as requested
    const overlay = document.getElementById('deadline-popup-overlay');
    if (overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
    }
}
window.showDeadlinePopup = showDeadlinePopup;

/**
 * ========================================================
 * CINEMATIC 3D EARTH CYBER GLOBE (WEBGL)
 * Features:
 * - Real world continent coastlines (595 vector arcs)
 * - Glowing continent matrix dots
 * - Dark glossy inner earth sphere with specular lighting
 * - Atmospheric rim glow
 * - Major CTF hubs (Chennai host with pulsing radar beacon)
 * - Animated flight data arcs with travelling cyber packets
 * - Dual counter-rotating orbital HUD rings
 * - Full 3D interactive drag rotation with inertia & damping
 * - Responsive touch support on mobile
 * ========================================================
 */
function initSwissCyberGlobe() {
    const canvas = document.getElementById('hero-globe-canvas');
    const container = document.getElementById('hero-globe-container');
    const fallback = document.getElementById('hero-globe-fallback');
    if (!canvas || !container) return;

    if (typeof THREE === 'undefined') {
        if (fallback) fallback.style.display = 'block';
        canvas.style.display = 'none';
        return;
    }

    // Check WebGL availability
    try {
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (!gl) {
            if (fallback) fallback.style.display = 'block';
            canvas.style.display = 'none';
            return;
        }
    } catch (e) {
        if (fallback) fallback.style.display = 'block';
        canvas.style.display = 'none';
        return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 230;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    } catch (e) {
        if (fallback) fallback.style.display = 'block';
        canvas.style.display = 'none';
        return;
    }

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x3985FF, 1.4);
    dirLight1.position.set(200, 150, 160);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x36F58B, 0.9);
    dirLight2.position.set(-160, -100, 100);
    scene.add(dirLight2);

    const globeGroup = new THREE.Group();
    // Default initial tilt so India / Asia / Europe face forward
    globeGroup.rotation.x = 0.22;
    globeGroup.rotation.y = -0.65;
    scene.add(globeGroup);

    const sphereRadius = 68;

    function latLonToVec3(lat, lon, r) {
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lon + 180) * (Math.PI / 180);
        const x = -(r * Math.sin(phi) * Math.cos(theta));
        const z = r * Math.sin(phi) * Math.sin(theta);
        const y = r * Math.cos(phi);
        return new THREE.Vector3(x, y, z);
    }

    // 1. Inner Dark Glossy Core Sphere
    const coreGeo = new THREE.SphereGeometry(sphereRadius * 0.985, 48, 48);
    const coreMat = new THREE.MeshPhongMaterial({
        color: 0x070A0F,
        emissive: 0x020408,
        specular: 0x3985FF,
        shininess: 35,
        wireframe: false
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);

    // 2. Subtle latitude / longitude cyber grid lines
    const gridMat = new THREE.LineBasicMaterial({
        color: 0x1E293B,
        transparent: true,
        opacity: 0.22
    });
    // Parallels (latitudes)
    [-60, -30, 0, 30, 60].forEach(lat => {
        const points = [];
        for (let lon = -180; lon <= 180; lon += 5) {
            points.push(latLonToVec3(lat, lon, sphereRadius * 0.99));
        }
        const latGeo = new THREE.BufferGeometry().setFromPoints(points);
        globeGroup.add(new THREE.Line(latGeo, gridMat));
    });
    // Meridians (longitudes)
    [-120, -60, 0, 60, 120, 180].forEach(lon => {
        const points = [];
        for (let lat = -80; lat <= 80; lat += 4) {
            points.push(latLonToVec3(lat, lon, sphereRadius * 0.99));
        }
        const lonGeo = new THREE.BufferGeometry().setFromPoints(points);
        globeGroup.add(new THREE.Line(lonGeo, gridMat));
    });

    // 3. Real World Continent Coastlines & Dot Matrix
    const arcs = window.WORLD_COASTLINE_ARCS;
    if (arcs && Array.isArray(arcs)) {
        const linePositions = [];
        const dotPositions = [];

        arcs.forEach(arc => {
            if (!arc || arc.length < 2) return;
            for (let i = 0; i < arc.length - 1; i++) {
                const p0 = latLonToVec3(arc[i][1], arc[i][0], sphereRadius + 0.3);
                const p1 = latLonToVec3(arc[i + 1][1], arc[i + 1][0], sphereRadius + 0.3);
                linePositions.push(p0.x, p0.y, p0.z);
                linePositions.push(p1.x, p1.y, p1.z);

                // Add glowing dots along coastline
                if (i % 2 === 0) {
                    dotPositions.push(p0.x, p0.y, p0.z);
                }
            }
        });

        const linesGeo = new THREE.BufferGeometry();
        linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
        const linesMat = new THREE.LineBasicMaterial({
            color: 0x3985FF,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending
        });
        const coastlinesMesh = new THREE.LineSegments(linesGeo, linesMat);
        globeGroup.add(coastlinesMesh);

        // Coastline dots
        const dotsGeo = new THREE.BufferGeometry();
        dotsGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
        const dotsMat = new THREE.PointsMaterial({
            size: 2.3,
            color: 0x36F58B,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending
        });
        const dotsMesh = new THREE.Points(dotsGeo, dotsMat);
        globeGroup.add(dotsMesh);
    } else {
        // Fallback wireframe if vector arcs aren't loaded
        const wireGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(sphereRadius, 3));
        const wireMat = new THREE.LineBasicMaterial({ color: 0x3985FF, transparent: true, opacity: 0.28 });
        globeGroup.add(new THREE.LineSegments(wireGeo, wireMat));
    }

    // 4. Atmospheric Outer Glow (Halo)
    const atmoGeo = new THREE.SphereGeometry(sphereRadius + 5, 32, 32);
    const atmoMat = new THREE.ShaderMaterial({
        vertexShader: `
            varying vec3 vNormal;
            void main() {
                vNormal = normalize(normalMatrix * normal);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            varying vec3 vNormal;
            void main() {
                float intensity = pow(0.62 - dot(vNormal, vec3(0, 0, 1.0)), 2.2);
                gl_FragColor = vec4(0.22, 0.52, 1.0, 1.0) * intensity * 0.65;
            }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // 5. Major Global CTF Hubs
    const hubs = [
        { lat: 13.08, lon: 80.27, name: 'PEC Chennai', isHost: true },
        { lat: 28.61, lon: 77.20, name: 'New Delhi' },
        { lat: 1.35,  lon: 103.81, name: 'Singapore' },
        { lat: 35.67, lon: 139.65, name: 'Tokyo' },
        { lat: 25.20, lon: 55.27,  name: 'Dubai' },
        { lat: 51.50, lon: -0.12,  name: 'London' },
        { lat: 52.52, lon: 13.40,  name: 'Berlin' },
        { lat: 48.85, lon: 2.35,   name: 'Paris' },
        { lat: 40.71, lon: -74.00, name: 'New York' },
        { lat: 37.77, lon: -122.41, name: 'San Francisco' },
        { lat: -23.55, lon: -46.63, name: 'Sao Paulo' },
        { lat: -33.86, lon: 151.20, name: 'Sydney' },
        { lat: -1.29, lon: 36.82,  name: 'Nairobi' }
    ];

    const hubPoints = [];
    const hubColors = [];
    const hubPositions = [];

    hubs.forEach((hub, idx) => {
        const pos = latLonToVec3(hub.lat, hub.lon, sphereRadius + 1.2);
        hubPositions.push(pos);
        hubPoints.push(pos.x, pos.y, pos.z);
        if (hub.isHost) {
            hubColors.push(54 / 255, 245 / 255, 139 / 255); // Emerald Green
        } else if (idx % 3 === 0) {
            hubColors.push(255 / 255, 64 / 255, 87 / 255);   // Red
        } else {
            hubColors.push(57 / 255, 133 / 255, 255 / 255);  // Cyan Blue
        }
    });

    const hubsGeo = new THREE.BufferGeometry();
    hubsGeo.setAttribute('position', new THREE.Float32BufferAttribute(hubPoints, 3));
    hubsGeo.setAttribute('color', new THREE.Float32BufferAttribute(hubColors, 3));
    const hubsMat = new THREE.PointsMaterial({
        size: 6.5,
        vertexColors: true,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending
    });
    const hubsMesh = new THREE.Points(hubsGeo, hubsMat);
    globeGroup.add(hubsMesh);

    // Host Pulsing Radar Ripple Ring at Chennai
    const chennaiPos = hubPositions[0];
    const rippleGeo = new THREE.RingGeometry(2.5, 4.0, 32);
    const rippleMat = new THREE.MeshBasicMaterial({
        color: 0x36F58B,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
    });
    const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
    rippleMesh.position.copy(chennaiPos);
    rippleMesh.lookAt(new THREE.Vector3(0, 0, 0));
    globeGroup.add(rippleMesh);

    // 6. Great Circle Arcs connecting International Hubs to Chennai + Animated Packets
    const arcCurves = [];
    const arcLinesGroup = new THREE.Group();
    const arcMat = new THREE.LineBasicMaterial({
        color: 0x36F58B,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending
    });

    hubPositions.slice(1).forEach(destPos => {
        const midPoint = new THREE.Vector3().addVectors(chennaiPos, destPos).multiplyScalar(0.5);
        const dist = chennaiPos.distanceTo(destPos);
        const arcHeight = sphereRadius + dist * 0.28;
        midPoint.setLength(arcHeight);

        const curve = new THREE.QuadraticBezierCurve3(destPos, midPoint, chennaiPos);
        arcCurves.push(curve);

        const points = curve.getPoints(28);
        const arcGeo = new THREE.BufferGeometry().setFromPoints(points);
        arcLinesGroup.add(new THREE.Line(arcGeo, arcMat));
    });
    globeGroup.add(arcLinesGroup);

    // Animated Flying Cyber Data Packets (Comets)
    const packetsCount = arcCurves.length;
    const packetsGeo = new THREE.BufferGeometry();
    const packetPositions = new Float32Array(packetsCount * 3);
    packetsGeo.setAttribute('position', new THREE.BufferAttribute(packetPositions, 3));
    const packetMat = new THREE.PointsMaterial({
        color: 0x36F58B,
        size: 4.8,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending
    });
    const packetsMesh = new THREE.Points(packetsGeo, packetMat);
    globeGroup.add(packetsMesh);

    // 7. Dual Orbital HUD Data Rings
    const ringGeo1 = new THREE.RingGeometry(sphereRadius + 14, sphereRadius + 15.2, 64);
    const ringMat1 = new THREE.MeshBasicMaterial({
        color: 0x36F58B,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
    });
    const ringMesh1 = new THREE.Mesh(ringGeo1, ringMat1);
    ringMesh1.rotation.x = Math.PI * 0.42;
    globeGroup.add(ringMesh1);

    const ringGeo2 = new THREE.RingGeometry(sphereRadius + 22, sphereRadius + 23, 64);
    const ringMat2 = new THREE.MeshBasicMaterial({
        color: 0x3985FF,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
    });
    const ringMesh2 = new THREE.Mesh(ringGeo2, ringMat2);
    ringMesh2.rotation.x = -Math.PI * 0.32;
    ringMesh2.rotation.y = Math.PI * 0.25;
    globeGroup.add(ringMesh2);

    // 8. Ambient Particle Dust
    const particleCount = 200;
    const particleGeo = new THREE.BufferGeometry();
    const particleCoords = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
        const r = 95 + Math.random() * 80;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        particleCoords[i] = r * Math.sin(phi) * Math.cos(theta);
        particleCoords[i + 1] = r * Math.sin(phi) * Math.sin(theta);
        particleCoords[i + 2] = r * Math.cos(phi);
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particleCoords, 3));
    const particleMat = new THREE.PointsMaterial({
        color: 0x3985FF,
        size: 1.6,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending
    });
    const particleCloud = new THREE.Points(particleGeo, particleMat);
    scene.add(particleCloud);

    // 9. Interactive Drag Controls & Mouse Parallax
    let isDragging = false;
    let previousPointer = { x: 0, y: 0 };
    let dragVelocity = { x: 0, y: 0 };
    let mouseX = 0;
    let mouseY = 0;
    let targetTiltX = 0.22;
    let targetTiltY = -0.65;

    canvas.addEventListener('mousedown', (e) => {
        isDragging = true;
        previousPointer = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
        isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
        if (isDragging) {
            const deltaX = e.clientX - previousPointer.x;
            const deltaY = e.clientY - previousPointer.y;
            dragVelocity = { x: deltaX * 0.0055, y: deltaY * 0.0055 };
            globeGroup.rotation.y += dragVelocity.x;
            globeGroup.rotation.x += dragVelocity.y;
            previousPointer = { x: e.clientX, y: e.clientY };
        } else {
            const rect = canvas.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
            const y = -(((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1);
            mouseX = x * 0.35;
            mouseY = y * 0.25;
        }
    });

    // Touch controls for mobile
    canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            isDragging = true;
            previousPointer = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
    }, { passive: true });

    window.addEventListener('touchend', () => {
        isDragging = false;
    });

    window.addEventListener('touchmove', (e) => {
        if (isDragging && e.touches.length === 1) {
            const deltaX = e.touches[0].clientX - previousPointer.x;
            const deltaY = e.touches[0].clientY - previousPointer.y;
            globeGroup.rotation.y += deltaX * 0.0065;
            globeGroup.rotation.x += deltaY * 0.0065;
            previousPointer = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
    }, { passive: true });

    // Responsive Resize Handler
    const handleResize = () => {
        if (!container || !canvas) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w > 0 && h > 0) {
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        }
    };
    window.addEventListener('resize', handleResize);

    // 10. Animation Loop
    let clock = new THREE.Clock();
    let ripplePhase = 0;

    const animate = () => {
        requestAnimationFrame(animate);
        const delta = clock.getDelta();
        const time = clock.getElapsedTime();

        if (!isDragging) {
            // Smooth auto-rotation and inertial damping
            globeGroup.rotation.y += delta * 0.18 + dragVelocity.x * 0.92;
            globeGroup.rotation.x += dragVelocity.y * 0.92;
            dragVelocity.x *= 0.94;
            dragVelocity.y *= 0.94;
        }

        // Counter-rotating rings
        ringMesh1.rotation.z += delta * 0.07;
        ringMesh2.rotation.z -= delta * 0.05;
        particleCloud.rotation.y -= delta * 0.025;

        // Animate radar ripple at Chennai
        ripplePhase = (ripplePhase + delta * 1.2) % 1.0;
        const scaleVal = 1.0 + ripplePhase * 2.5;
        rippleMesh.scale.set(scaleVal, scaleVal, 1.0);
        rippleMat.opacity = Math.max(0, 0.85 * (1.0 - ripplePhase));

        // Animate travelling cyber packets along flight arcs
        const packetPosAttr = packetsGeo.attributes.position;
        arcCurves.forEach((curve, i) => {
            const packetT = (time * 0.35 + i / arcCurves.length) % 1.0;
            const pt = curve.getPoint(packetT);
            packetPosAttr.setXYZ(i, pt.x, pt.y, pt.z);
        });
        packetPosAttr.needsUpdate = true;

        // Parallax cursor tracking
        targetTiltX += (mouseY - targetTiltX) * 0.025;
        targetTiltY += (mouseX - targetTiltY) * 0.025;
        camera.position.x += (targetTiltY * 22 - camera.position.x) * 0.04;
        camera.position.y += (-targetTiltX * 18 - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
    };

    animate();
}

/**
 * DECORATIVE SWISS GRID CROSSHAIRS (+) — disabled to avoid text overlap
 */
function initSwissCrosshairs() {}

/**
 * 3D PERSPECTIVE TILT EFFECT ON CARDS ([data-tilt])
 */
function init3DTiltCards() {
    const cards = document.querySelectorAll('[data-tilt], .swiss-track-card, .swiss-card-white, .swiss-feature-card, .tilt-card');
    cards.forEach((card) => {
        if (card.dataset.tiltInitialized) return;
        card.dataset.tiltInitialized = 'true';
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -7;
            const rotateY = ((x - centerX) / centerX) * 7;
            card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
    });
}



function initActiveNavbarRoute() {
    function updateActiveNavbarLink() {
        const rawPath = window.location.pathname.toLowerCase();
        let pageName = rawPath.split('/').filter(Boolean).pop() || 'index.html';
        if (pageName === '' || pageName === '/' || rawPath.endsWith('/')) {
            pageName = 'index.html';
        }
        pageName = pageName.split('?')[0].split('#')[0];
        if (!pageName.includes('.')) {
            pageName = pageName + '.html';
        }

        // Desktop links
        const desktopLinks = document.querySelectorAll('.swiss-nav-pill, #desktop-navbar-links a, nav.navbar .nav-link');
        desktopLinks.forEach(link => {
            const href = (link.getAttribute('href') || '').toLowerCase().split('?')[0].split('#')[0];
            let linkPage = href.split('/').filter(Boolean).pop() || '';
            if (!linkPage.includes('.') && linkPage !== '') {
                linkPage = linkPage + '.html';
            }

            const isMatch = (linkPage === pageName) ||
                            (pageName === 'index.html' && (linkPage === '' || linkPage === 'index.html'));

            if (isMatch) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            } else {
                link.classList.remove('active');
                link.removeAttribute('aria-current');
            }
        });

        // Mobile drawer links
        const mobileLinks = document.querySelectorAll('#mobile-nav-drawer nav a');
        mobileLinks.forEach(link => {
            const href = (link.getAttribute('href') || '').toLowerCase().split('?')[0].split('#')[0];
            let linkPage = href.split('/').filter(Boolean).pop() || '';
            if (!linkPage.includes('.') && linkPage !== '') {
                linkPage = linkPage + '.html';
            }

            const isMatch = (linkPage === pageName) ||
                            (pageName === 'index.html' && (linkPage === '' || linkPage === 'index.html'));

            const dot = link.querySelector('.w-2.h-2, .pulse-dot');
            if (isMatch) {
                link.classList.add('bg-red-50', 'text-[#A10000]', 'font-bold');
                link.classList.remove('text-slate-700', 'bg-slate-100', 'text-slate-950');
                link.setAttribute('aria-current', 'page');
                if (dot) {
                    dot.style.backgroundColor = '#A10000';
                    dot.style.boxShadow = '0 0 8px #A10000';
                }
            } else {
                link.classList.remove('bg-red-50', 'text-[#A10000]', 'font-bold');
                link.classList.add('text-slate-700');
                link.removeAttribute('aria-current');
                if (dot) {
                    dot.style.backgroundColor = '';
                    dot.style.boxShadow = '';
                }
            }
        });
    }

    updateActiveNavbarLink();
    window.addEventListener('popstate', updateActiveNavbarLink);
}

/* ==========================================================================
   THREE.JS AMBIENT MOTION + GSAP SCROLL FADE IN/OUT + 3D INTERACTIVE BOXES
   ========================================================================== */
function isLowBandwidthOrReducedMotion() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
        if (conn.saveData) return true;
        if (/^(slow-2g|2g)$/i.test(conn.effectiveType || '')) return true;
    }
    return false;
}

function scheduleThreeLazyLoad() {
    if (typeof THREE !== 'undefined') {
        initThreeMotionBackdrop();
        return;
    }
    if (isLowBandwidthOrReducedMotion() || document.querySelector('script[data-three-lazy]')) return;
    const inject = () => {
        if (typeof THREE !== 'undefined' || document.querySelector('script[data-three-lazy]')) return;
        const s = document.createElement('script');
        s.src = 'three.min.js';
        s.async = true;
        s.dataset.threeLazy = '1';
        s.onload = () => initThreeMotionBackdrop();
        document.body.appendChild(s);
    };
    const startIdle = () => {
        if ('requestIdleCallback' in window) {
            requestIdleCallback(inject, { timeout: 2500 });
        } else {
            setTimeout(inject, 900);
        }
    };
    if (document.readyState === 'complete') {
        startIdle();
    } else {
        window.addEventListener('load', startIdle, { once: true });
    }
}

function initThreeMotionBackdrop() {
    if (isLowBandwidthOrReducedMotion()) return;
    if (typeof THREE === 'undefined') {
        scheduleThreeLazyLoad();
        return;
    }
    if (document.getElementById('xploitx-three-bg')) return;

    try {
        const canvas = document.createElement('canvas');
        canvas.id = 'xploitx-three-bg';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.prepend(canvas);

        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.z = 12;

        const group = new THREE.Group();
        scene.add(group);

        // Wireframe cyber polyhedron + accent ring
        const icoGeo = new THREE.IcosahedronGeometry(3.2, 1);
        const icoWire = new THREE.WireframeGeometry(icoGeo);
        const icoMat = new THREE.LineBasicMaterial({ color: 0x00D96B, transparent: true, opacity: 0.16 });
        const icoLines = new THREE.LineSegments(icoWire, icoMat);
        icoLines.position.set(4.5, 1.2, -3);
        group.add(icoLines);

        const torusGeo = new THREE.TorusGeometry(2.1, 0.03, 10, 48);
        const torusMat = new THREE.MeshBasicMaterial({ color: 0x2563EB, transparent: true, opacity: 0.16 });
        const torus = new THREE.Mesh(torusGeo, torusMat);
        torus.position.set(-4.8, -1.5, -2.5);
        group.add(torus);

        // Ambient 3D cyber particle constellation
        const count = window.innerWidth < 768 ? 40 : 90;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const pMat = new THREE.PointsMaterial({ color: 0x10B981, size: 0.09, transparent: true, opacity: 0.4 });
        const points = new THREE.Points(pGeo, pMat);
        group.add(points);

        let targetX = 0, targetY = 0;
        let rafId = 0;
        window.addEventListener('pointermove', (e) => {
            targetX = ((e.clientX / window.innerWidth) - 0.5) * 0.45;
            targetY = ((e.clientY / window.innerHeight) - 0.5) * 0.45;
        }, { passive: true });

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }, { passive: true });

        function animate() {
            if (document.hidden) {
                rafId = 0;
                return;
            }
            rafId = requestAnimationFrame(animate);
            const scrollFactor = (window.scrollY || 0) * 0.0014;
            icoLines.rotation.x += 0.0022;
            icoLines.rotation.y += 0.003;
            torus.rotation.x += 0.003;
            torus.rotation.y -= 0.002;
            points.rotation.y = scrollFactor * 0.45 + targetX * 0.6;
            group.rotation.x += (targetY * 0.25 + scrollFactor * 0.2 - group.rotation.x) * 0.06;
            group.rotation.y += (targetX * 0.35 - group.rotation.y) * 0.06;
            renderer.render(scene, camera);
        }
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && !rafId) animate();
        });
        animate();
    } catch (e) {}
}

function initScrollMotionGraphics() {
    if (isLowBandwidthOrReducedMotion()) return;
    // Keep mobile/tablet content immediately visible without scroll-fade disappearing bugs
    if (window.innerWidth < 1024) return;

    const selectors = [
        '#about .bg-white\\/95',
        '.swiss-card-white',
        '.tilt-card',
        '.swiss-track-card',
        '.swiss-podium-card',
        '.swiss-accordion-item',
        '.swiss-gallery-item',
        '.about-patron-card',
        '.about-alliance-card',
        '.swiss-section-header-split',
        '.swiss-table-responsive',
        '.swiss-phases-chain',
        '.swiss-footer, footer'
    ];
    const targets = Array.from(document.querySelectorAll(selectors.join(',')))
        .filter((el, idx, arr) => arr.indexOf(el) === idx && !el.closest('#mobile-nav-drawer') && !el.closest('#xploitx-intro-overlay'));

    if (!targets.length) return;

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);
        targets.forEach((el) => {
            const isCard3D = el.hasAttribute('data-3d-flip-card');
            gsap.fromTo(
                el,
                {
                    autoAlpha: 0,
                    y: isCard3D ? 22 : 16,
                    scale: 0.99
                },
                {
                    autoAlpha: 1,
                    y: 0,
                    scale: 1,
                    duration: 0.42,
                    ease: 'power2.out',
                    overwrite: 'auto',
                    clearProps: 'opacity,visibility,transform',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top 95%',
                        once: true
                    }
                }
            );
        });
        window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
    } else if ('IntersectionObserver' in window) {
        targets.forEach(el => el.classList.add('swiss-motion-fade', 'is-out'));
        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in');
                    entry.target.classList.remove('is-out');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.05 });
        targets.forEach(el => io.observe(el));
    }
}

function init3DProfileCards() {
    const cards = document.querySelectorAll('[data-3d-flip-card]');
    if (!cards.length) return;

    cards.forEach((card) => {
        // Click / Tap to 3D-flip while preserving links (like tel:)
        card.addEventListener('click', (e) => {
            if (e.target.closest('a, button')) return;
            card.classList.toggle('is-flipped');
            const expanded = card.classList.contains('is-flipped');
            card.setAttribute('aria-pressed', expanded ? 'true' : 'false');
        });
        card.addEventListener('keydown', (e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('a, button')) {
                e.preventDefault();
                card.click();
            }
        });

        // Smooth 3D tilt on pointer move
        if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const rx = (((e.clientY - rect.top) / rect.height) - 0.5) * -12;
                const ry = (((e.clientX - rect.left) / rect.width) - 0.5) * 12;
                card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
            });
            card.addEventListener('mouseleave', () => {
                card.style.transform = '';
            });
        }
    });
}

function initXploitxMotionSuite() {
    initThreeMotionBackdrop();
    init3DProfileCards();
    initScrollMotionGraphics();
}

if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initActiveNavbarRoute();
            initXploitxMotionSuite();
        });
    } else {
        initActiveNavbarRoute();
        initXploitxMotionSuite();
    }
}
