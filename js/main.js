document.addEventListener('DOMContentLoaded', () => {
    
    // 0. Language Switcher Logic
    let currentLang = localStorage.getItem('portfolio-lang') || 'es';

    function setLanguage(lang) {
        currentLang = lang;
        localStorage.setItem('portfolio-lang', lang);
        
        // Update elements with data-i18n
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (translations[lang] && translations[lang][key]) {
                if (el.tagName === 'TITLE') {
                    document.title = translations[lang][key];
                } else {
                    el.innerHTML = translations[lang][key];
                }
            }
        });

        // Update placeholders
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (translations[lang] && translations[lang][key]) {
                el.setAttribute('placeholder', translations[lang][key]);
            }
        });

        // Update active class on buttons
        document.querySelectorAll('.lang-switcher .lang-btn').forEach(btn => {
            if (btn.getAttribute('data-lang') === lang) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        
        // Update html lang attribute
        document.documentElement.lang = lang;
    }

    // Bind event listeners to language switcher buttons
    document.querySelectorAll('.lang-switcher .lang-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const lang = btn.getAttribute('data-lang');
            setLanguage(lang);
        });
    });

    // Initialize default language
    setLanguage(currentLang);
    
    // 1. Set current year in footer
    const yearSpan = document.getElementById('current-year');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    // 2. Sticky Header & Scroll Indicator Fade Out
    const header = document.querySelector('.header');
    const scrollIndicator = document.querySelector('.scroll-indicator');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
            if (scrollIndicator) scrollIndicator.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
            if (scrollIndicator) scrollIndicator.classList.remove('scrolled');
        }
    });

    // 3. Smooth Scrolling for Navigation Links
    const navLinks = document.querySelectorAll('.nav-link, .btn-secondary, .scroll-indicator');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            if (targetId && targetId.startsWith('#')) {
                e.preventDefault();
                const targetSection = document.querySelector(targetId);
                if (targetSection) {
                    const headerHeight = header.offsetHeight;
                    const elementPosition = targetSection.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerHeight;
                    
                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }
            }
        });
    });

    // 5. Scroll Animations (Intersection Observer)
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Remove inline style so it transitions to CSS stylesheet default (including rotations!)
                entry.target.style.transform = '';
                entry.target.style.opacity = '';
                
                // Clear inline transition after it finishes so hover CSS transition works perfectly
                setTimeout(() => {
                    entry.target.style.transition = '';
                }, 600);
                
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    const animatedElements = document.querySelectorAll('.about-card, .skill-category, .bento-card, .section-title');
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
        observer.observe(el);
    });

    // 6. Proyectos: escalado de marcos/escenas y detalle con scroll fijo
    // .fit[data-w][data-h] envuelve una pieza de tamaño fijo (marco de devices.css o escena del bento)
    // y la escala al espacio de su contenedor. data-mode="width" = llenar el ancho; si no, cabe entera.
    const fitOne = (el) => {
        const box = el.parentElement;
        const w = +el.dataset.w;
        const h = +el.dataset.h;
        if (!box || !w || !h || !box.clientWidth) return;
        const max = +(el.dataset.max || 10);
        const s = el.dataset.mode === 'width'
            ? box.clientWidth / w
            : Math.min(box.clientWidth / w, box.clientHeight / h, max);
        el.style.setProperty('--fit', s);
        el.style.width = (w * s) + 'px';
        el.style.height = (h * s) + 'px';
    };
    const fitAll = (root = document) => root.querySelectorAll('.fit').forEach(fitOne);
    fitAll();
    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver((entries) => entries.forEach((en) => {
            en.target.querySelectorAll(':scope > .fit, :scope > .bento-media > .fit, :scope > .pd-view > .fit').forEach(fitOne);
        }));
        document.querySelectorAll('.bento-card, .pd-stage').forEach((el) => ro.observe(el));
    } else {
        window.addEventListener('resize', () => fitAll());
    }

    // Pausar el cambio de capturas cuando la tarjeta no se ve
    if ('IntersectionObserver' in window) {
        const cardIO = new IntersectionObserver((entries) => entries.forEach((en) => {
            en.target.classList.toggle('is-offscreen', !en.isIntersecting);
        }));
        document.querySelectorAll('.bento-card').forEach((c) => cardIO.observe(c));
    }

    let openDetail = null;
    let lastFocus = null;

    const closeProject = () => {
        if (!openDetail) return;
        const pd = openDetail;
        openDetail = null;
        pd.classList.remove('is-visible');
        document.body.classList.remove('pd-open');
        setTimeout(() => { pd.hidden = true; }, 300);
        if (lastFocus) lastFocus.focus();
    };

    const openProject = (key, trigger) => {
        const pd = document.getElementById('project-' + key);
        if (!pd) return;
        lastFocus = trigger || null;
        pd.hidden = false;
        document.body.classList.add('pd-open');
        pd.querySelector('.pd-scroll').scrollTop = 0;
        requestAnimationFrame(() => {
            fitAll(pd);
            pd.classList.add('is-visible');
            pd.querySelector('.pd-close').focus();
        });
        openDetail = pd;
    };

    document.querySelectorAll('[data-project-open]').forEach((el) => {
        el.addEventListener('click', () => openProject(el.dataset.projectOpen, el));
    });
    document.querySelectorAll('[data-project-close]').forEach((el) => {
        el.addEventListener('click', closeProject);
    });

    document.addEventListener('keydown', (e) => {
        if (!openDetail) return;
        if (e.key === 'Escape') {
            closeProject();
        } else if (e.key === 'Tab') {
            // Mantener el foco dentro del detalle
            const focusables = openDetail.querySelectorAll('a[href], button:not([disabled])');
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });

    // Al bajar por los pasos, el dispositivo cambia a la pantalla de ese paso
    document.querySelectorAll('.pd').forEach((pd) => {
        const scroller = pd.querySelector('.pd-scroll');
        const steps = pd.querySelectorAll('.pd-step');
        const views = pd.querySelectorAll('.pd-view');
        const marks = pd.querySelectorAll('.pd-progress span');
        const show = (i) => {
            steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
            views.forEach((v, j) => v.classList.toggle('is-active', j === i));
            marks.forEach((m, j) => m.classList.toggle('is-active', j === i));
        };
        if (!('IntersectionObserver' in window)) return;
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (en.isIntersecting) show(+en.target.dataset.step);
            });
        }, { root: scroller, rootMargin: '-45% 0px -45% 0px', threshold: 0 });
        steps.forEach((s) => io.observe(s));
    });

    // 7. Tech Visualizer Tabs Switcher
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    if (tabBtns.length > 0 && tabContents.length > 0) {
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.getAttribute('data-tab');
                
                // Quitar clase activa de todos los botones y agregar al seleccionado
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Ocultar contenidos y mostrar el seleccionado
                tabContents.forEach(content => {
                    if (content.id === `tab-${targetTab}`) {
                        content.classList.add('active');
                    } else {
                        content.classList.remove('active');
                    }
                });
            });
        });
    }

    // 8. Contact Form Submission via FormSubmit AJAX
    const contactForm = document.getElementById('contact-form');

    // Contador de caracteres del mensaje
    const messageField = document.getElementById('message');
    const messageCounter = document.getElementById('message-counter');
    function updateCounter() {
        if (!messageField || !messageCounter) return;
        const max = Number(messageField.getAttribute('maxlength')) || 1000;
        const len = messageField.value.length;
        messageCounter.textContent = `${len} / ${max}`;
        messageCounter.classList.toggle('is-near', len >= max * 0.9 && len < max);
        messageCounter.classList.toggle('is-full', len >= max);
    }
    if (messageField) {
        messageField.addEventListener('input', updateCounter);
        updateCounter();
    }
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const formStatus = document.getElementById('form-status');
            const showStatus = (key, type) => {
                if (!formStatus) return;
                formStatus.textContent = translations[currentLang][key];
                formStatus.className = 'form-status is-visible ' + type;
            };
            if (formStatus) formStatus.className = 'form-status';
            submitBtn.disabled = true;
            submitBtn.textContent = translations[currentLang].contact_form_sending;
            
            const formData = new FormData(contactForm);
            
            fetch('https://formsubmit.co/ajax/0974cdabf3a86a7ad9314906cc5d868e', {
                method: 'POST',
                body: formData,
                headers: {
                    'Accept': 'application/json'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success === "true" || data.success === true) {
                    showStatus('contact_form_success', 'success');
                    contactForm.reset();
                    updateCounter();
                } else {
                    showStatus('contact_form_error', 'error');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                showStatus('contact_form_failed', 'error');
            })
            .finally(() => {
                submitBtn.disabled = false;
                submitBtn.textContent = translations[currentLang].contact_form_submit;
            });
        });
    }

    // 9. 3D Parallax Tilt Effect for Profile Card
    const card = document.getElementById('profile-card');
    if (card) {
        card.addEventListener('mousemove', (e) => {
            const cardRect = card.getBoundingClientRect();
            const cardWidth = cardRect.width;
            const cardHeight = cardRect.height;
            
            // Posición del mouse relativa al centro de la tarjeta
            const mouseX = e.clientX - cardRect.left - cardWidth / 2;
            const mouseY = e.clientY - cardRect.top - cardHeight / 2;
            
            // Valores de rotación (máximo 15 grados)
            const rotateX = -(mouseY / cardHeight) * 20;
            const rotateY = (mouseX / cardWidth) * 20;
            
            card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
            
            // Efecto de brillo que sigue el cursor
            const glow = card.querySelector('.card-glow');
            if (glow) {
                const percentX = ((e.clientX - cardRect.left) / cardWidth) * 100;
                const percentY = ((e.clientY - cardRect.top) / cardHeight) * 100;
                glow.style.background = `radial-gradient(circle at ${percentX}% ${percentY}%, rgba(59, 130, 246, 0.25) 0%, transparent 60%)`;
            }
        });
        
        card.addEventListener('mouseleave', () => {
            // Restaurar transformaciones suavemente
            card.style.transition = 'transform 0.5s ease';
            card.style.transform = 'rotateX(0deg) rotateY(0deg)';
            
            const glow = card.querySelector('.card-glow');
            if (glow) {
                glow.style.background = `radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.15) 0%, transparent 60%)`;
            }
            
            // Quitar transición tras resetear
            setTimeout(() => {
                card.style.transition = 'transform 0.1s ease';
            }, 500);
        });
    }

    // 10. Brillo de la cuadrícula de fondo bajo el mouse (fuera del hero)
    //     Sigue al mouse con un retraso suave y solo anima mientras se está moviendo.
    const gridGlow = document.querySelector('.grid-glow');
    if (gridGlow && window.matchMedia('(hover: hover)').matches) {
        const glowInner = gridGlow.querySelector('.grid-glow-inner');
        const half = 240; // mitad del tamaño de .grid-glow
        const ease = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.12;
        let tx = 0, ty = 0, cx = 0, cy = 0, rafId = null, active = false, placed = false;

        const render = () => {
            const x = cx - half;
            const y = cy - half;
            gridGlow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            if (glowInner) glowInner.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
        };
        const step = () => {
            cx += (tx - cx) * ease;
            cy += (ty - cy) * ease;
            render();
            if (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) {
                rafId = requestAnimationFrame(step);
            } else {
                cx = tx; cy = ty; render();
                rafId = null;
            }
        };
        document.addEventListener('mousemove', (e) => {
            tx = e.clientX;
            ty = e.clientY;
            if (!placed) { cx = tx; cy = ty; placed = true; render(); }
            const nowActive = !e.target.closest('.hero-section, .header, .footer');
            if (nowActive !== active) {
                active = nowActive;
                gridGlow.classList.toggle('is-on', active);
            }
            if (rafId === null) rafId = requestAnimationFrame(step);
        }, { passive: true });
        document.addEventListener('mouseleave', () => {
            active = false;
            gridGlow.classList.remove('is-on');
        });
    }

    // 11. Pausar las animaciones CSS del hero cuando no está en pantalla
    const heroSection = document.querySelector('.hero-section');
    if (heroSection && 'IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            heroSection.classList.toggle('is-offscreen', !entries[0].isIntersecting);
        }).observe(heroSection);
    }
});
