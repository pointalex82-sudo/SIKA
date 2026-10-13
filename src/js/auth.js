/* ============================================================
   FitAdvisor — Authentification
   ============================================================ */

function openAuthModal(mode = 'login') {
  const modal = document.getElementById('modal-auth');
  const title = document.getElementById('modal-auth-title');
  const body = document.getElementById('modal-auth-body');
  
  if (mode === 'login') {
    title.textContent = 'Connexion';
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" class="form-input" id="auth-email" placeholder="votre@email.com"/>
        </div>
        <div class="form-group">
          <label class="form-label">Mot de passe</label>
          <input type="password" class="form-input" id="auth-password" placeholder="••••••••"/>
        </div>
        <button class="btn btn-primary btn-lg" onclick="doLogin()" style="width:100%;">Se connecter</button>
        <div style="text-align:center;">
          <button class="btn btn-ghost btn-sm" onclick="openAuthModal('signup')">Pas encore de compte ? S'inscrire →</button>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:16px;text-align:center;">
          <p style="font-size:0.78rem;color:var(--text-dim);margin-bottom:8px;">Connexion sans compte pour continuer</p>
          <button class="btn btn-outline" onclick="continueAsGuest()" style="width:100%;">Continuer en tant que visiteur</button>
        </div>
      </div>
    `;
  } else {
    title.textContent = 'Créer un compte';
    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="form-group">
            <label class="form-label">Prénom</label>
            <input type="text" class="form-input" id="auth-firstname" placeholder="Amadou"/>
          </div>
          <div class="form-group">
            <label class="form-label">Nom</label>
            <input type="text" class="form-input" id="auth-lastname" placeholder="Diallo"/>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" class="form-input" id="auth-email" placeholder="votre@email.com"/>
        </div>
        <div class="form-group">
          <label class="form-label">Mot de passe</label>
          <input type="password" class="form-input" id="auth-password" placeholder="••••••••" minlength="8"/>
        </div>
        <div class="form-group">
          <label class="form-label">Pays</label>
          <select class="form-input form-select" id="auth-pays">
            <option value="SN">🇸🇳 Sénégal</option>
            <option value="CI">🇨🇮 Côte d'Ivoire</option>
            <option value="ML">🇲🇱 Mali</option>
            <option value="BF">🇧🇫 Burkina Faso</option>
            <option value="GN">🇬🇳 Guinée</option>
            <option value="OTHER">Autre</option>
          </select>
        </div>
        <div style="display:flex;align-items:flex-start;gap:10px;">
          <input type="checkbox" id="auth-privacy" style="margin-top:3px;accent-color:var(--primary);"/>
          <label for="auth-privacy" style="font-size:0.78rem;color:var(--text-muted);cursor:pointer;">
            J'accepte que mes données morphologiques soient anonymisées et utilisées pour améliorer les recommandations. 
            Je peux les supprimer à tout moment.
          </label>
        </div>
        <button class="btn btn-primary btn-lg" onclick="doSignup()" style="width:100%;">Créer mon compte</button>
        <div style="text-align:center;">
          <button class="btn btn-ghost btn-sm" onclick="openAuthModal('login')">Déjà un compte ? Se connecter →</button>
        </div>
      </div>
    `;
  }
  
  openModal('modal-auth');
}

function doLogin() {
  const email = document.getElementById('auth-email')?.value;
  const password = document.getElementById('auth-password')?.value;
  
  if (!email || !password) {
    showToast('Veuillez remplir tous les champs', 'error');
    return;
  }
  
  // Simulation (remplacer par Firebase Auth en production)
  AppState.user = { name: email.split('@')[0], email, id: Date.now() };
  saveState();
  closeModal('modal-auth');
  showToast(`✅ Bienvenue, ${AppState.user.name} !`, 'success');
  updateNavbarForUser();
}

function doSignup() {
  const firstname = document.getElementById('auth-firstname')?.value;
  const lastname = document.getElementById('auth-lastname')?.value;
  const email = document.getElementById('auth-email')?.value;
  const password = document.getElementById('auth-password')?.value;
  const privacy = document.getElementById('auth-privacy')?.checked;
  
  if (!firstname || !email || !password) {
    showToast('Veuillez remplir les champs obligatoires', 'error');
    return;
  }
  if (!privacy) {
    showToast('Veuillez accepter la politique de confidentialité', 'error');
    return;
  }
  if (password.length < 8) {
    showToast('Le mot de passe doit comporter au moins 8 caractères', 'error');
    return;
  }
  
  AppState.user = { 
    name: `${firstname} ${lastname}`, 
    email, 
    id: Date.now(),
    pays: document.getElementById('auth-pays')?.value,
  };
  saveState();
  closeModal('modal-auth');
  showToast(`🎉 Bienvenue sur FitAdvisor, ${firstname} !`, 'success');
  updateNavbarForUser();
  
  // Proposer de faire l'analyse
  setTimeout(() => {
    showToast('💡 Commencez par analyser votre morphologie !', 'info');
  }, 2000);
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
    actions.innerHTML = `
      <button class="btn btn-outline btn-sm" onclick="goToPage('profile')">
        👤 ${AppState.user.name.split(' ')[0]}
      </button>
      ${AppState.morphologyResult ? `<span class="badge badge-primary">Type ${AppState.morphologyResult.type}</span>` : ''}
    `;
  } else {
    actions.innerHTML = `
      <button class="btn btn-outline btn-sm" id="btn-login" onclick="openAuthModal('login')">Connexion</button>
      <button class="btn btn-primary btn-sm" id="btn-signup" onclick="openAuthModal('signup')">S'inscrire</button>
    `;
  }
}
