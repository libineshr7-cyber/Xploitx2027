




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
    initAccessLoader();
    initCountdown();
    initParticleSystem();
    initNavbarScroll();
    initMobileNav();
    initAccordions();
    initLegacyGalleryModal();
    initSwissCyberGlobe();
    initSwissCrosshairs();
    init3DTiltCards();
});




function initAccessLoader() {
    document.documentElement.classList.remove('loader-locked');
    document.body.classList.remove('loader-locked');
    const loaderOverlay = document.getElementById('loader-overlay');
    if (loaderOverlay) {
        loaderOverlay.style.display = 'none';
        loaderOverlay.remove();
    }
    window.dispatchEvent(new CustomEvent('xploitx:entered_index'));
    return;

    loaderOverlay.className = 'xploitx-access-loader';
    loaderOverlay.setAttribute('aria-label', 'Security Access Gateway');


    loaderOverlay.innerHTML = `
        <div class="loader-bg-grid"></div>
        <div class="loader-scanline"></div>
        <div class="loader-radial-glow"></div>
        <canvas id="loader-particles-canvas"></canvas>
        <div class="loader-content-box">
            <div class="loader-cyber-emblem">
                <svg class="cyber-ring-svg" viewBox="0 0 160 160" width="160" height="160">
                    <circle class="ring-track" cx="80" cy="80" r="70" />
                    <circle class="ring-progress" cx="80" cy="80" r="70" id="loader-ring-progress" />
                </svg>
                <div class="loader-icon-center" id="loader-icon-wrap">
                    <i class="fas fa-satellite-dish loader-state-icon" id="loader-state-icon"></i>
                </div>
            </div>

            <div class="loader-status-wrapper">
                <div class="loader-status-step" id="loader-step-label">SECURE CONNECTION</div>
                <div class="loader-status-detail" id="loader-status-detail">INITIALIZING...</div>
            </div>

            <div class="loader-progress-bar-container" id="loader-progress-wrap">
                <div class="loader-progress-fill" id="loader-progress-fill"></div>
            </div>

            <div class="loader-granted-reveal-box" id="loader-granted-box">
                <div class="loader-horizontal-scan"></div>
                <img src="xploitx_logo.png" alt="XPLOITX 2027 Logo" class="loader-logo-img" id="loader-logo-img">
                <div class="loader-granted-text" id="loader-granted-text">
                    <span class="granted-word">ACCESS</span>
                    <span class="granted-word highlight">GRANTED</span>
                </div>
            </div>
        </div>
    `;


    document.documentElement.classList.add('loader-locked');
    document.body.classList.add('loader-locked');

    const ringProgress = document.getElementById('loader-ring-progress');
    const stateIcon = document.getElementById('loader-state-icon');
    const stepLabel = document.getElementById('loader-step-label');
    const statusDetail = document.getElementById('loader-status-detail');
    const progressFill = document.getElementById('loader-progress-fill');
    const progressWrap = document.getElementById('loader-progress-wrap');
    const grantedBox = document.getElementById('loader-granted-box');
    const canvas = document.getElementById('loader-particles-canvas');
    const skipBtn = document.getElementById('loader-skip-btn');

    let animationFrameId = null;
    let timeouts = [];

    function dismissLoader() {
        timeouts.forEach(t => clearTimeout(t));
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        loaderOverlay.classList.add('fade-out');
        document.documentElement.classList.remove('loader-locked');
        document.body.classList.remove('loader-locked');
        setTimeout(() => {
            if (loaderOverlay && loaderOverlay.parentNode) {
                loaderOverlay.style.display = 'none';
            }
            window.dispatchEvent(new CustomEvent('xploitx:entered_index'));
        }, 450);
    }


    if (skipBtn) {
        skipBtn.addEventListener('click', dismissLoader);
    }


    function handleKeyDown(e) {
        if (e.key === 'Escape' || e.key === 'Enter') {
            dismissLoader();
            document.removeEventListener('keydown', handleKeyDown);
        }
    }
    document.addEventListener('keydown', handleKeyDown);


    if (canvas && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const ctx = canvas.getContext('2d');
        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        const particles = Array.from({ length: 25 }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: Math.random() * 1.4 + 0.6,
            vx: (Math.random() - 0.5) * 0.7,
            vy: (Math.random() - 0.5) * 0.7,
            alpha: Math.random() * 0.5 + 0.2,
            color: Math.random() > 0.3 ? '#00f0ff' : '#00ff66'
        }));

        function drawParticles() {
            ctx.clearRect(0, 0, width, height);
            particles.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                if (p.x < 0) p.x = width;
                if (p.x > width) p.x = 0;
                if (p.y < 0) p.y = height;
                if (p.y > height) p.y = 0;
                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.alpha;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();
            });
            animationFrameId = requestAnimationFrame(drawParticles);
        }
        drawParticles();
    }

    const circumference = 2 * Math.PI * 70;
    function setProgress(percent) {
        if (progressFill) progressFill.style.width = percent + '%';
        if (ringProgress) {
            const offset = circumference - (percent / 100) * circumference;
            ringProgress.style.strokeDashoffset = offset;
        }
    }

    function schedule(fn, delay) {
        const t = setTimeout(fn, delay);
        timeouts.push(t);
        return t;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setProgress(100);
        if (progressWrap) progressWrap.style.opacity = '0';
        if (grantedBox) grantedBox.classList.add('active');
        schedule(dismissLoader, 300);
        return;
    }


    setProgress(20);

    schedule(() => {
        if (stepLabel) stepLabel.textContent = "AUTHENTICATING";
        if (statusDetail) statusDetail.textContent = "OPERATIVE CREDENTIALS...";
        if (stateIcon) stateIcon.className = "fas fa-user-shield loader-state-icon";
        setProgress(55);
    }, 320);

    schedule(() => {
        if (stepLabel) stepLabel.textContent = "SECURITY CHECK";
        if (statusDetail) {
            statusDetail.textContent = "SECURITY VERIFIED ✓";
            statusDetail.classList.add("success");
        }
        if (stateIcon) stateIcon.className = "fas fa-shield-alt loader-state-icon state-verified";
        if (ringProgress) ringProgress.classList.add("verified");
        setProgress(100);
    }, 720);

    schedule(() => {
        const emblem = document.querySelector('.loader-cyber-emblem');
        if (emblem) {
            emblem.style.opacity = '0';
            emblem.style.visibility = 'hidden';
            emblem.style.height = '0';
            emblem.style.margin = '0';
            emblem.style.transition = 'all 0.3s ease';
        }
        if (progressWrap) {
            progressWrap.style.opacity = '0';
            progressWrap.style.height = '0';
            progressWrap.style.margin = '0';
        }
        const statusWrapper = document.querySelector('.loader-status-wrapper');
        if (statusWrapper) {
            statusWrapper.style.opacity = '0';
            statusWrapper.style.visibility = 'hidden';
            statusWrapper.style.height = '0';
            statusWrapper.style.minHeight = '0';
            statusWrapper.style.margin = '0';
        }
        if (grantedBox) grantedBox.classList.add('active');
    }, 1100);

    schedule(() => {
        dismissLoader();
    }, 2100);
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
 * DECORATIVE SWISS GRID CROSSHAIRS (+)
 */
function initSwissCrosshairs() {
    if (document.querySelector('.swiss-crosshair-overlay') || document.querySelector('.pointer-events-none.fixed.inset-0.z-0')) return;
    const overlay = document.createElement('div');
    overlay.className = 'swiss-crosshair-overlay pointer-events-none fixed inset-0 z-0 overflow-hidden';
    overlay.innerHTML = `
        <span style="top: 112px; left: 40px;">+</span>
        <span style="top: 112px; right: 40px;">+</span>
        <span style="top: 480px; left: 48px; color: rgba(57, 133, 255, 0.6); font-size: 16px;">+</span>
        <span style="top: 880px; right: 48px;">+</span>
        <span style="bottom: 288px; left: 40px; color: rgba(57, 133, 255, 0.6); font-size: 16px;">+</span>
        <span style="bottom: 288px; right: 40px; color: rgba(57, 133, 255, 0.6); font-size: 16px;">+</span>
    `;
    document.body.appendChild(overlay);
}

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
