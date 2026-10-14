/* ============================================================
   FitAdvisor — Espace Prestataire (couturiers, coiffeuses, etc.)
   ============================================================ */

const DEMO_DEMANDES = [
  { client: 'Akossiwa D.', quartier: 'Bè', besoin: 'Robe wax pour une dot', morpho: 'X', taille: 'M', date: "Aujourd'hui", statut: 'nouveau' },
  { client: 'Edem K.', quartier: 'Tokoin', besoin: 'Chemise + pantalon kente', morpho: 'V', taille: 'L', date: 'Hier', statut: 'en_cours' },
  { client: 'Yawa A.', quartier: 'Agoè', besoin: 'Ensemble pagne bureau', morpho: 'A', taille: 'L', date: 'Il y a 3 jours', statut: 'termine' },
];

const STATUTS = {
  nouveau:  { label: 'Nouvelle demande', cls: 'badge-gold' },
  en_cours: { label: 'En cours', cls: 'badge-primary' },
  termine:  { label: 'Terminé', cls: 'badge-success' },
};

function renderProviderDashboard() {
  const u = AppState.user;
  if (!u || u.role !== 'prestataire') {
    setTimeout(() => openAuthModal('login', 'prestataire'), 50);
    return `<div class="container" style="padding:120px 0;text-align:center;">
      <h2>Espace réservé aux prestataires</h2>
      <p style="color:var(--text-muted)">Connectez-vous avec un compte prestataire.</p></div>`;
  }
  const s = SERVICES[u.service] || SERVICES.couture;

  return `
    <div class="pro-dash">
      <div class="pro-dash__top">
        <button class="page-back-btn" onclick="goToPage('home')">←</button>
        <div class="page-title">Mon espace prestataire</div>
        <button class="btn btn-ghost btn-sm" style="margin-left:auto" onclick="logout()">Déconnexion</button>
      </div>

      <div class="container">
        <div class="pro-hero" style="background-image:linear-gradient(90deg,rgba(15,17,23,.95) 35%,rgba(15,17,23,.3)),url('${s.photo}')">
          <span class="badge badge-gold">${s.icon} ${s.label}</span>
          <h1>${u.business || u.name}</h1>
          <p>📍 ${u.quartier ? u.quartier + ', ' : ''}${u.ville || 'Lomé'} — 🇹🇬 Togo</p>
          <div class="pro-hero__actions">
            <button class="btn btn-primary btn-sm" onclick="showToast('📸 Ajout de photos bientôt disponible','info')">+ Ajouter des réalisations</button>
            <button class="btn btn-outline btn-sm" onclick="showToast('Profil visible par les clients ✅','success')">Voir mon profil public</button>
          </div>
        </div>

        <div class="pro-stats">
          <div class="pro-stat"><strong>3</strong><span>Demandes ce mois</span></div>
          <div class="pro-stat"><strong>126</strong><span>Vues du profil</span></div>
          <div class="pro-stat"><strong>4.8 ★</strong><span>Note moyenne</span></div>
          <div class="pro-stat"><strong>45 000</strong><span>FCFA encaissés</span></div>
        </div>

        <h2 class="pro-section-title">Demandes des clients</h2>
        <p style="color:var(--text-muted);margin-bottom:16px;font-size:.9rem;">
          Les mensurations et la morphologie du client sont jointes : vous savez quoi coudre avant même le rendez-vous.
        </p>
        <div class="pro-requests">
          ${DEMO_DEMANDES.map((d, i) => `
            <div class="pro-request card">
              <div class="pro-request__avatar">${d.client[0]}</div>
              <div class="pro-request__info">
                <strong>${d.client}</strong> <span class="muted">· ${d.quartier} · ${d.date}</span>
                <div>${d.besoin}</div>
                <div class="pro-request__tags">
                  <span class="badge badge-indigo">Morpho ${d.morpho}</span>
                  <span class="badge badge-indigo">Taille ${d.taille}</span>
                  <span class="badge ${STATUTS[d.statut].cls}">${STATUTS[d.statut].label}</span>
                </div>
              </div>
              <div class="pro-request__actions">
                <button class="btn btn-primary btn-sm" onclick="showToast('Message WhatsApp envoyé à ${d.client}','success')">Répondre</button>
                ${d.statut === 'nouveau' ? `<button class="btn btn-outline btn-sm" onclick="acceptRequest(${i})">Accepter</button>` : ''}
              </div>
            </div>`).join('')}
        </div>

        <h2 class="pro-section-title">Mes tarifs</h2>
        <div class="pro-prices card">
          <div><span>Prix minimum</span><input class="form-input" type="number" value="5000"/> FCFA</div>
          <div><span>Délai habituel</span><input class="form-input" value="${u.service === 'coiffure' ? '3 heures' : '5 jours'}"/></div>
          <div><span>Déplacement à domicile</span><select class="form-input form-select"><option>Oui, Grand Lomé</option><option>Non</option></select></div>
          <button class="btn btn-gold btn-sm" onclick="showToast('Tarifs enregistrés ✅','success')">Enregistrer</button>
        </div>
      </div>
    </div>`;
}

function acceptRequest(i) {
  DEMO_DEMANDES[i].statut = 'en_cours';
  showToast(`Demande de ${DEMO_DEMANDES[i].client} acceptée`, 'success');
  goToPage('dashboard');
}
