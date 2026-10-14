/* ============================================================
   FitAdvisor — Navigation & Pages
   ============================================================ */

/**
 * Navigation entre les grandes pages de l'app
 */
function goToPage(page) {
  const overlay = document.getElementById('app-overlay');
  const content = document.getElementById('page-content');
  
  if (page === 'home') {
    overlay.classList.remove('active');
    content.innerHTML = '';
    window.scrollTo(0,0);
    return;
  }
  
  overlay.classList.add('active');
  overlay.scrollTo(0,0);
  
  let html = '';
  
  switch(page) {
    case 'scan':
      html = `
        <div style="position:sticky;top:0;z-index:10;background:rgba(15,17,23,0.9);backdrop-filter:blur(20px);border-bottom:1px solid var(--border);padding:12px 24px;display:flex;align-items:center;gap:12px;">
          <button class="page-back-btn" onclick="goToPage('home')">←</button>
          <div class="page-title">Analyse morphologique</div>
          ${AppState.morphologyResult ? `<span class="badge badge-success" style="margin-left:auto;">✓ Type ${AppState.morphologyResult.type} enregistré</span>` : ''}
        </div>
        ${renderScanPage()}
      `;
      break;
    
    case 'marketplace':
      html = `
        <div style="position:sticky;top:0;z-index:10;background:rgba(15,17,23,0.9);backdrop-filter:blur(20px);border-bottom:1px solid var(--border);padding:12px 24px;display:flex;align-items:center;gap:12px;">
          <button class="page-back-btn" onclick="goToPage('home')">←</button>
          <div class="page-title">Prestataires près de chez vous</div>
        </div>
        ${renderMarketplacePage()}
      `;
      break;
    
    case 'profile':
      html = AppState.user?.role === 'prestataire' ? renderProviderDashboard() : renderProfilePage();
      break;

    case 'dashboard':
      html = renderProviderDashboard();
      break;
  }
  
  content.innerHTML = html;
  
  // Init après rendu
  if (page === 'marketplace') initMarketplace();
  if (page === 'scan' && AppState.morphologyResult) {
    // Si déjà un résultat, proposer de le revoir
    setTimeout(() => {
      const step3 = document.getElementById('scan-step-3');
      const step1 = document.getElementById('scan-step-1');
      // Keep step 1 visible but add banner
    }, 100);
  }
}

/**
 * Page profil utilisateur
 */
function renderProfilePage() {
  const user = AppState.user;
  const morph = AppState.morphologyResult;
  const orders = JSON.parse(localStorage.getItem('fitadvisor_orders') || '[]');
  
  return `
    <div class="wax-pattern" style="min-height:100vh;">
      <div style="position:sticky;top:0;z-index:10;background:rgba(15,17,23,0.9);backdrop-filter:blur(20px);border-bottom:1px solid var(--border);padding:12px 24px;display:flex;align-items:center;gap:12px;">
        <button class="page-back-btn" onclick="goToPage('home')">←</button>
        <div class="page-title">Mon profil</div>
      </div>
      <div class="container" style="padding-top:40px;padding-bottom:60px;">
        
        <!-- Info utilisateur -->
        <div class="card card--glass" style="margin-bottom:24px;padding:28px;display:flex;gap:20px;align-items:center;">
          <div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--gold));display:flex;align-items:center;justify-content:center;font-size:1.8rem;font-weight:900;">
            ${user ? user.name?.charAt(0)?.toUpperCase() || '👤' : '👤'}
          </div>
          <div>
            <div style="font-weight:800;font-size:1.2rem;">${user ? user.name : 'Visiteur'}</div>
            <div style="font-size:0.85rem;color:var(--text-muted);">${user ? user.email : 'Non connecté'}</div>
            ${morph ? `<span class="badge badge-primary" style="margin-top:6px;">Type ${morph.type} · Taille ${morph.taille_recommandee}</span>` : ''}
          </div>
          ${!user ? `<button class="btn btn-primary btn-sm" style="margin-left:auto;" onclick="openModal('modal-auth')">Se connecter</button>` : `<button class="btn btn-ghost btn-sm" style="margin-left:auto;" onclick="logout()">Déconnexion</button>`}
        </div>
        
        <!-- Morphologie sauvegardée -->
        ${morph ? `
        <div class="card card--highlight" style="margin-bottom:24px;">
          <div class="section-label" style="margin-bottom:16px;">🧬 Ma morphologie</div>
          <div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap;">
            <div style="width:100px;">${generateMorphSVG(morph.type, morph.genre, 100, false)}</div>
            <div style="flex:1;">
              <div style="font-family:var(--font-display);font-size:2rem;font-weight:700;color:var(--primary-light);">Type ${morph.type}</div>
              <div style="font-weight:700;margin-bottom:8px;">${MORPHOLOGIES[morph.type]?.name}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <span class="badge badge-gold">Taille: ${morph.taille_recommandee}</span>
                <span class="badge badge-indigo">Taille: ${morph.measures.taille} cm</span>
                <span class="badge badge-indigo">Hanches: ${morph.measures.hanches} cm</span>
              </div>
              <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-outline btn-sm" onclick="goToPage('scan')">🔄 Refaire l'analyse</button>
                <button class="btn btn-primary btn-sm" onclick="goToPage('marketplace')">✂️ Trouver un couturier</button>
              </div>
            </div>
          </div>
        </div>` : `
        <div class="card" style="margin-bottom:24px;text-align:center;padding:40px;">
          <div style="font-size:3rem;margin-bottom:12px;">🔍</div>
          <h3 style="margin-bottom:8px;">Vous n'avez pas encore fait votre analyse</h3>
          <p style="color:var(--text-muted);margin-bottom:20px;">Découvrez votre type morphologique pour des recommandations personnalisées</p>
          <button class="btn btn-primary" onclick="goToPage('scan')">Analyser ma morphologie</button>
        </div>`}
        
        <!-- Commandes -->
        <div class="card" style="margin-bottom:24px;">
          <div class="section-label" style="margin-bottom:16px;">🛍️ Mes commandes (${orders.length})</div>
          ${orders.length === 0 ? `
            <p style="color:var(--text-muted);font-size:0.9rem;">Aucune commande pour l'instant. <a href="#" onclick="goToPage('marketplace')" style="color:var(--primary-light);">Trouver un couturier →</a></p>
          ` : orders.slice().reverse().map(o => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);">
              <div>
                <div style="font-weight:700;font-size:0.9rem;">${o.tailorNom}</div>
                <div style="font-size:0.78rem;color:var(--text-muted);">${o.type} · ${o.fabric || 'Tissu non spécifié'}</div>
                <div style="font-size:0.72rem;color:var(--text-dim);">${new Date(o.date).toLocaleDateString('fr-FR')}</div>
              </div>
              <span class="badge badge-gold">En attente</span>
            </div>
          `).join('')}
        </div>

        <!-- Guide de taille -->
        <div class="card">
          <div class="section-label" style="margin-bottom:16px;">📏 Guide des tailles africaines</div>
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.82rem;">
              <thead>
                <tr>
                  <th style="padding:10px;text-align:left;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border);">Taille</th>
                  <th style="padding:10px;text-align:center;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border);">EU</th>
                  <th style="padding:10px;text-align:center;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border);">Poitrine (cm)</th>
                  <th style="padding:10px;text-align:center;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border);">Taille (cm)</th>
                  <th style="padding:10px;text-align:center;color:var(--text-muted);font-weight:600;border-bottom:1px solid var(--border);">Hanches (cm)</th>
                </tr>
              </thead>
              <tbody>
                ${Object.entries(TAILLES_GUIDE[morph?.genre || 'femme']).map(([size, dims]) => `
                  <tr style="${morph?.taille_recommandee === size ? 'background:rgba(200,83,26,0.1);' : ''}">
                    <td style="padding:10px;font-weight:${morph?.taille_recommandee === size ? '800' : '500'};color:${morph?.taille_recommandee === size ? 'var(--primary-light)' : 'var(--text)'};">${size}${morph?.taille_recommandee === size ? ' ◄ Vous' : ''}</td>
                    <td style="padding:10px;text-align:center;color:var(--text-muted);">${dims.eu || '—'}</td>
                    <td style="padding:10px;text-align:center;color:var(--text-muted);">${dims.tour_poitrine || '—'}</td>
                    <td style="padding:10px;text-align:center;color:var(--text-muted);">${dims.tour_taille || '—'}</td>
                    <td style="padding:10px;text-align:center;color:var(--text-muted);">${dims.tour_hanches || '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Modals
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('open');
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('open');
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});
