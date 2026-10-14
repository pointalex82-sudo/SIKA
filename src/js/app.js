/* ============================================================
   FitAdvisor — Application principale
   Init, home page, utilitaires
   ============================================================ */

// ---- TOAST SYSTEM ----
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span> <span>${message}</span>`;
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ---- INIT HOME PAGE ----
function initHomePage() {
  // Services
  const servicesGrid = document.getElementById('services-grid');
  if (servicesGrid) {
    servicesGrid.innerHTML = Object.entries(SERVICES).map(([key, s]) => {
      const count = COUTURIERS.filter(t => t.service === key).length;
      return `
        <div class="service-card" onclick="currentFilter='${key}';goToPage('marketplace')">
          <img src="${s.photo}" alt="${s.label} au Togo" loading="lazy"/>
          <div class="service-card__body">
            <strong>${s.icon} ${s.label}</strong>
            <span>${s.desc}</span>
            <em>${count} prestataire${count > 1 ? 's' : ''} disponible${count > 1 ? 's' : ''} →</em>
          </div>
        </div>`;
    }).join('');
  }

  // Morphologies : conseils concrets, sans silhouettes dessinées
  const morphGrid = document.getElementById('morph-grid');
  if (morphGrid) {
    morphGrid.innerHTML = Object.entries(MORPHOLOGIES).map(([type, morph]) => `
      <div class="morph-card morph-card--human ${AppState.morphologyResult?.type === type ? 'active' : ''}" 
           onclick="goToPage('scan')">
        <div class="morph-card__name">${morph.name}</div>
        <div class="morph-card__desc">${morph.desc}</div>
        <div class="morph-card__tip">💡 ${morph.recommendations?.femme?.conseil || ''}</div>
        ${AppState.morphologyResult?.type === type ? 
          '<div class="morph-card__example">✓ Votre silhouette</div>' : ''}
      </div>
    `).join('');
  }
  
  // Prestataires vedettes
  const tailorsGrid = document.getElementById('tailors-featured');
  if (tailorsGrid) {
    const featured = COUTURIERS.filter(t => t.certified).slice(0, 3);
    tailorsGrid.innerHTML = featured.map(t => `
      <div class="tailor-card" onclick="openTailorDetail(${t.id})" style="cursor:pointer;">
        <div class="tailor-card__cover" style="background:url('${t.photo}') center/cover">
          <span class="service-chip">${SERVICES[t.service].icon} ${SERVICES[t.service].label}</span>
          <span class="tailor-card__badge-certified badge badge-gold">✓ Vérifié</span>
        </div>
        <div class="tailor-card__body">
          <div class="tailor-card__name">${t.nom}</div>
          <div class="tailor-card__city">📍 ${t.quartier}, ${t.ville} · ${t.distance_km} km</div>
          <div class="tailor-card__rating">
            <div class="stars">${'★'.repeat(Math.floor(t.note))}</div>
            <span>${t.note} (${t.nb_avis} avis)</span>
          </div>
          <div class="tailor-card__styles">
            ${t.specialites.slice(0,2).map(s => `<span class="badge badge-indigo">${s}</span>`).join('')}
          </div>
          <div class="tailor-card__price">À partir de <strong>${t.prix_min.toLocaleString('fr-FR')} ${t.devise}</strong></div>
        </div>
      </div>
    `).join('');
  }
  
  // Navbar scroll effect
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 80) {
      navbar.style.background = 'rgba(15,17,23,0.98)';
      navbar.style.boxShadow = '0 4px 30px rgba(0,0,0,0.5)';
    } else {
      navbar.style.background = 'rgba(15,17,23,0.85)';
      navbar.style.boxShadow = 'none';
    }
  });
  
  // Auth buttons
  const btnLogin = document.getElementById('btn-login');
  const btnSignup = document.getElementById('btn-signup');
  if (btnLogin) btnLogin.addEventListener('click', () => openAuthModal('login'));
  if (btnSignup) btnSignup.addEventListener('click', () => openAuthModal('signup'));
  
  // Update navbar si connecté
  updateNavbarForUser();
  
  // Afficher badge morphologie si déjà analysé
  if (AppState.morphologyResult) {
    showToast(`✓ Votre profil Type ${AppState.morphologyResult.type} est chargé`, 'success', 2500);
  }
  
  // Animate stats counter
  animateCounters();
}

// ---- DEMO MORPHO SWITCHER ----
function switchMorphDemo(type) {
  const sil = document.getElementById('sil-svg-main');
  const label = document.querySelector('.sil-label');
  const morph = MORPHOLOGIES[type];
  
  if (sil) {
    sil.style.opacity = '0';
    sil.style.transition = 'opacity 0.3s';
    setTimeout(() => {
      sil.innerHTML = generateMorphSVG(type, 'femme', 120, true);
      sil.style.opacity = '1';
    }, 150);
  }
  if (label) label.textContent = `Type ${type} — ${morph?.name}`;
  
  document.querySelectorAll('.mini-type').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-morph="${type}"]`)?.classList.add('active');
}

// ---- COUNTERS ANIMATION ----
function animateCounters() {
  const targets = [
    { el: '.hero__stat:nth-child(1) strong', target: 2400, suffix: '+' },
    { el: '.hero__stat:nth-child(3) strong', target: 5, suffix: ' types' },
    { el: '.hero__stat:nth-child(5) strong', target: 12, suffix: ' pays' },
  ];
  
  targets.forEach(({ el, target, suffix }) => {
    const element = document.querySelector(el);
    if (!element) return;
    let current = 0;
    const step = Math.ceil(target / 50);
    const interval = setInterval(() => {
      current = Math.min(current + step, target);
      element.textContent = current.toLocaleString() + suffix;
      if (current >= target) clearInterval(interval);
    }, 40);
  });
}

// ---- STYLES ADDITIONNELS ----
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
  /* Genre buttons */
  .genre-btn {
    flex: 1;
    padding: 16px 12px;
    border-radius: var(--radius-md);
    background: var(--dark-3);
    border: 2px solid var(--border);
    color: var(--text-muted);
    font-size: 0.9rem; font-weight: 600;
    display: flex; flex-direction: column;
    align-items: center; gap: 6px;
    cursor: pointer; transition: var(--transition);
  }
  .genre-btn.active, .genre-btn:hover {
    background: rgba(200,83,26,0.1);
    border-color: var(--primary);
    color: var(--text);
  }
  
  /* Method buttons */
  .method-btn {
    width: 100%; padding: 14px 16px;
    border-radius: var(--radius-md);
    background: var(--dark-3);
    border: 2px solid var(--border);
    color: var(--text-muted);
    font-size: 0.85rem;
    display: flex; align-items: center; gap: 12px;
    cursor: pointer; transition: var(--transition);
    text-align: left;
  }
  .method-btn.active, .method-btn:hover {
    background: rgba(200,83,26,0.08);
    border-color: var(--primary);
    color: var(--text);
  }
  
  /* Measure rows */
  .measure-row {
    display: flex; align-items: center; gap: 12px;
    font-size: 0.85rem; color: var(--text-muted);
    padding: 8px 0; border-bottom: 1px solid var(--border);
  }
  .measure-row:last-child { border-bottom: none; }
  .measure-dot {
    width: 10px; height: 10px; border-radius: 50%;
    flex-shrink: 0;
    background: var(--border);
  }
  .measure-dot.detected { background: var(--success); box-shadow: 0 0 8px var(--success); }
  .measure-dot.pending { background: var(--text-dim); }
  .measure-val { margin-left: auto; font-weight: 700; color: var(--text); }
  
  /* scan-two-cols responsive */
  @media (max-width: 640px) {
    .scan-two-cols { grid-template-columns: 1fr !important; }
    .stats-4-cols { grid-template-columns: 1fr 1fr !important; }
  }
  
  /* Smooth page transitions */
  .app-overlay { animation: fadeIn 0.25s ease; }
  
  /* Prevent body scroll when overlay open */
  body.overlay-open { overflow: hidden; }
`;
document.head.appendChild(additionalStyles);

// ---- CSS POUR PAGES ----
const pagesStyleLink = document.createElement('link');
pagesStyleLink.rel = 'stylesheet';
pagesStyleLink.href = 'src/styles/pages.css';
document.head.appendChild(pagesStyleLink);

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  initHomePage();
  
  // Gestion overlay (back button mobile)
  window.addEventListener('popstate', () => {
    const overlay = document.getElementById('app-overlay');
    if (overlay?.classList.contains('active')) {
      goToPage('home');
    }
  });
});

// Prevent scroll when overlay is open
const observer = new MutationObserver(() => {
  const overlay = document.getElementById('app-overlay');
  if (overlay?.classList.contains('active')) {
    document.body.classList.add('overlay-open');
  } else {
    document.body.classList.remove('overlay-open');
  }
});
document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('app-overlay');
  if (overlay) observer.observe(overlay, { attributes: true });
});
