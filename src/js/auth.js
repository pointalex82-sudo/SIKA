/* ============================================================
   FitAdvisor — Authentification (Client / Prestataire)
   ============================================================ */

let authRole = 'client';

function roleSwitcher() {
  return `
    <div class="role-switch">
      <button class="role-option ${authRole === 'client' ? 'active' : ''}" onclick="setAuthRole('client')">
        <img src="public/images/hero-femme.png" alt="Client"/>
        <div><strong>Je suis client</strong><span>Je cherche une tenue, une coiffure…</span></div>
      </button>
      <button class="role-option ${authRole === 'prestataire' ? 'active' : ''}" onclick="setAuthRole('prestataire')">
        <img src="public/images/tailleur.png" alt="Prestataire"/>
        <div><strong>Je suis prestataire</strong><span>Couturier, coiffeuse, maquilleuse…</span></div>
      </button>
    </div>`;
}

function setAuthRole(role) {
  authRole = role;
  const mode = document.getElementById('modal-auth-body')?.dataset.mode || 'login';
  openAuthModal(mode, role);
}

function openAuthModal(mode = 'login', role) {
  if (role) authRole = role;
  const title = document.getElementById('modal-auth-title');
  const body = document.getElementById('modal-auth-body');
  body.dataset.mode = mode;
  const isPro = authRole === 'prestataire';

  if (mode === 'login') {
    title.textContent = isPro ? 'Connexion prestataire' : 'Connexion client';
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        ${roleSwitcher()}
        <div class="form-group">
          <label class="form-label">Téléphone ou email</label>
          <input type="text" class="form-input" id="auth-email" placeholder="+228 90 00 00 00"/>
        </div>
        <div class="form-group">
          <label class="form-label">Mot de passe</label>
          <input type="password" class="form-input" id="auth-password" placeholder="••••••••"/>
        </div>
        <button class="btn btn-primary btn-lg" onclick="doLogin()" style="width:100%;">Se connecter</button>
        <div style="text-align:center;">
          <button class="btn btn-ghost btn-sm" onclick="openAuthModal('signup')">Pas encore de compte ? S'inscrire →</button>
        </div>
        ${!isPro ? `
        <div style="border-top:1px solid var(--border);padding-top:16px;text-align:center;">
          <button class="btn btn-outline" onclick="continueAsGuest()" style="width:100%;">Continuer sans compte</button>
        </div>` : ''}
      </div>`;
  } else {
    title.textContent = isPro ? 'Inscrire mon activité' : 'Créer un compte client';
    const villes = Object.keys(VILLES_TOGO).map(v => `<option value="${v}">${v}</option>`).join('');
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${roleSwitcher()}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="form-group">
            <label class="form-label">Prénom</label>
            <input type="text" class="form-input" id="auth-firstname" placeholder="Akossiwa"/>
          </div>
          <div class="form-group">
            <label class="form-label">Nom</label>
            <input type="text" class="form-input" id="auth-lastname" placeholder="Mensah"/>
          </div>
        </div>
        ${isPro ? `
        <div class="form-group">
          <label class="form-label">Nom de l'atelier / salon</label>
          <input type="text" class="form-input" id="auth-business" placeholder="Atelier Kodjo Couture"/>
        </div>
        <div class="form-group">
          <label class="form-label">Type de service</label>
          <select class="form-input form-select" id="auth-service">
            ${Object.entries(SERVICES).map(([k, s]) => `<option value="${k}">${s.icon} ${s.label}</option>`).join('')}
          </select>
        </div>` : ''}
        <div class="form-group">
          <label class="form-label">Téléphone (WhatsApp)</label>
          <input type="tel" class="form-input" id="auth-email" placeholder="+228 90 00 00 00"/>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="form-group">
            <label class="form-label">Ville</label>
            <select class="form-input form-select" id="auth-ville" onchange="updateQuartiers(this.value)">${villes}</select>
          </div>
          <div class="form-group">
            <label class="form-label">Quartier</label>
            <select class="form-input form-select" id="auth-quartier">
              ${VILLES_TOGO['Lomé'].map(q => `<option>${q}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Mot de passe</label>
          <input type="password" class="form-input" id="auth-password" placeholder="8 caractères minimum" minlength="8"/>
        </div>
        <div style="display:flex;align-items:flex-start;gap:10px;">
          <input type="checkbox" id="auth-privacy" style="margin-top:3px;accent-color:var(--primary);"/>
          <label for="auth-privacy" style="font-size:0.78rem;color:var(--text-muted);cursor:pointer;">
            ${isPro
              ? "J'accepte que mon profil, mon quartier et mes réalisations soient visibles par les clients FitAdvisor."
              : "J'accepte que mes mensurations soient anonymisées et utilisées uniquement pour mes recommandations. Je peux les supprimer à tout moment."}
          </label>
        </div>
        <button class="btn btn-primary btn-lg" onclick="doSignup()" style="width:100%;">
          ${isPro ? 'Créer mon espace prestataire' : 'Créer mon compte'}
        </button>
        <div style="text-align:center;">
          <button class="btn btn-ghost btn-sm" onclick="openAuthModal('login')">Déjà un compte ? Se connecter →</button>
        </div>
      </div>`;
  }

  openModal('modal-auth');
}

function updateQuartiers(ville) {
  const sel = document.getElementById('auth-quartier');
  if (sel) sel.innerHTML = (VILLES_TOGO[ville] || []).map(q => `<option>${q}</option>`).join('');
}

function doLogin() {
  const email = document.getElementById('auth-email')?.value.trim();
  const password = document.getElementById('auth-password')?.value;
  if (!email || !password) return showToast('Veuillez remplir tous les champs', 'error');

  // Simulation (à remplacer par une vraie API)
  AppState.user = { name: email.split('@')[0], email, id: Date.now(), role: authRole, ville: 'Lomé' };
  if (authRole === 'prestataire') {
    AppState.user.business = 'Mon atelier';
    AppState.user.service = 'couture';
  }
  saveState();
  closeModal('modal-auth');
  showToast(`✅ Akpé ! Bienvenue ${AppState.user.name}`, 'success');
  updateNavbarForUser();
  if (authRole === 'prestataire') goToPage('dashboard');
}

function doSignup() {
  const v = id => document.getElementById(id)?.value?.trim();
  const firstname = v('auth-firstname');
  const email = v('auth-email');
  const password = document.getElementById('auth-password')?.value || '';

  if (!firstname || !email || !password) return showToast('Veuillez remplir les champs obligatoires', 'error');
  if (!document.getElementById('auth-privacy')?.checked) return showToast('Veuillez accepter les conditions', 'error');
  if (password.length < 8) return showToast('Le mot de passe doit comporter au moins 8 caractères', 'error');

  AppState.user = {
    name: `${firstname} ${v('auth-lastname') || ''}`.trim(),
    email, id: Date.now(), role: authRole, pays: 'TG',
    ville: v('auth-ville'), quartier: v('auth-quartier'),
  };
  if (authRole === 'prestataire') {
    AppState.user.business = v('auth-business') || `${firstname} Services`;
    AppState.user.service = v('auth-service');
  }
  saveState();
  closeModal('modal-auth');
  showToast(`🎉 Bienvenue sur FitAdvisor, ${firstname} !`, 'success');
  updateNavbarForUser();

  if (authRole === 'prestataire') goToPage('dashboard');
  else setTimeout(() => showToast('💡 Commencez par découvrir votre morphologie !', 'info'), 1500);
}

function continueAsGuest() {
  closeModal('modal-auth');
  showToast('Vous continuez en tant que visiteur', 'info');
}

function logout() {
  AppState.user = null;
  localStorage.removeItem('fitadvisor_user');
  updateNavbarForUser();
  goToPage('home');
  showToast('Vous avez été déconnecté', 'info');
}

function updateNavbarForUser() {
  const actions = document.querySelector('.navbar__actions');
  if (!actions) return;

  if (AppState.user) {
    const isPro = AppState.user.role === 'prestataire';
    actions.innerHTML = `
      <button class="btn btn-outline btn-sm" onclick="goToPage('${isPro ? 'dashboard' : 'profile'}')">
        ${isPro ? '🧰 Mon espace' : '👤 ' + AppState.user.name.split(' ')[0]}
      </button>
      ${!isPro && AppState.morphologyResult ? `<span class="badge badge-primary">Type ${AppState.morphologyResult.type}</span>` : ''}
    `;
  } else {
    actions.innerHTML = `
      <button class="btn btn-ghost btn-sm" id="btn-pro" onclick="openAuthModal('signup','prestataire')">Espace pro</button>
      <button class="btn btn-outline btn-sm" id="btn-login" onclick="openAuthModal('login','client')">Connexion</button>
      <button class="btn btn-primary btn-sm" id="btn-signup" onclick="openAuthModal('signup','client')">S'inscrire</button>
    `;
  }
}
