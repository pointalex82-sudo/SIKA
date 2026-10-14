/* ============================================================
   FitAdvisor — Marketplace des couturiers
   ============================================================ */

let currentFilter = 'all';
let currentSearch = '';
let currentCity = '';

function setCity(city) {
  currentCity = city;
  renderTailorCards();
}

/**
 * Rend la page marketplace complète
 */
function renderMarketplacePage() {
  return `
    <div class="marketplace-page wax-pattern">
      <!-- Hero marketplace -->
      <div class="marketplace-hero">
        <div class="container">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
            <div>
              <span class="badge badge-gold" style="margin-bottom:8px;">🇹🇬 Prestataires au Togo</span>
              <h1 style="font-family:var(--font-display);font-size:2rem;margin-bottom:4px;">
                Trouvez un pro <em style="color:var(--primary-light);font-style:normal;">près de chez vous</em>
              </h1>
              <p style="color:var(--text-muted);font-size:0.9rem;">${COUTURIERS.length} couturiers, coiffeuses, maquilleuses et barbiers à Lomé, Kpalimé, Sokodé…</p>
            </div>
            ${AppState.morphologyResult ? `
              <div class="card card--highlight" style="padding:14px 20px;border-radius:var(--radius-md);">
                <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:2px;">Votre morphologie</div>
                <div style="font-weight:800;font-size:1.2rem;color:var(--primary-light);">Type ${AppState.morphologyResult.type} — ${AppState.morphologyResult.taille_recommandee}</div>
                <div style="font-size:0.75rem;color:var(--text-muted);">Couturiers compatibles mis en avant</div>
              </div>
            ` : `
              <button class="btn btn-primary" onclick="goToPage('scan')">
                🔍 Analyser ma morphologie d'abord
              </button>
            `}
          </div>
        </div>
      </div>

      <div class="container">
        <!-- Filtres -->
        <div class="marketplace-filters">
          <div class="marketplace-search">
            <span class="search-icon">🔍</span>
            <input type="text" class="form-input" placeholder="Rechercher un nom, un quartier (Bè, Tokoin...)" 
              id="marketplace-search-input" 
              oninput="filterTailors(this.value)"
              style="padding-left:44px;"/>
          </div>
          <select class="form-input form-select" id="marketplace-city" style="max-width:180px;" onchange="setCity(this.value)">
            <option value="">📍 Tout le Togo</option>
            ${Object.keys(VILLES_TOGO).map(v => `<option value="${v}" ${currentCity===v?'selected':''}>${v}</option>`).join('')}
          </select>
          
          <button class="filter-btn ${currentFilter==='all'?'active':''}" data-filter="all" onclick="setFilter('all',this)">Tous</button>
          ${Object.entries(SERVICES).map(([k,s]) => `<button class="filter-btn ${currentFilter===k?'active':''}" data-filter="${k}" onclick="setFilter('${k}',this)">${s.icon} ${s.label}</button>`).join('')}
          <button class="filter-btn" data-filter="certified" onclick="setFilter('certified',this)">⭐ Certifiés</button>
          
          ${AppState.morphologyResult ? `
          <button class="filter-btn" data-filter="compat" onclick="setFilter('compat',this)">
            🎯 Compatible ${AppState.morphologyResult.type}
          </button>` : ''}
        </div>

        <!-- Grille couturiers -->
        <div class="marketplace-grid" id="marketplace-grid">
          <!-- Rempli par JS -->
        </div>

        <!-- Empty state -->
        <div id="marketplace-empty" style="display:none;text-align:center;padding:60px 0;">
          <div style="font-size:3rem;margin-bottom:16px;">🔍</div>
          <h3 style="margin-bottom:8px;">Aucun résultat</h3>
          <p style="color:var(--text-muted);">Essayez un autre filtre ou une autre recherche</p>
        </div>
      </div>
    </div>
  `;
}

function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderTailorCards();
}

function filterTailors(search) {
  currentSearch = search.toLowerCase();
  renderTailorCards();
}

function getFilteredTailors() {
  let list = [...COUTURIERS];
  
  if (currentFilter === 'certified') list = list.filter(t => t.certified);
  else if (currentFilter === 'compat' && AppState.morphologyResult) {
    list = list.filter(t => t.morphologies.includes(AppState.morphologyResult.type));
  }
  else if (SERVICES[currentFilter]) {
    list = list.filter(t => t.service === currentFilter);
  }
  if (currentCity) list = list.filter(t => t.ville === currentCity);
  
  if (currentSearch) {
    list = list.filter(t => 
      t.nom.toLowerCase().includes(currentSearch) ||
      t.ville.toLowerCase().includes(currentSearch) ||
      (t.quartier || '').toLowerCase().includes(currentSearch) ||
      t.specialites.some(s => s.toLowerCase().includes(currentSearch))
    );
  }
  
  // Trier : certifiés d'abord, puis par note
  list.sort((a, b) => {
    if (a.certified !== b.certified) return b.certified ? 1 : -1;
    return b.note - a.note;
  });
  
  return list;
}

function renderTailorCards() {
  const grid = document.getElementById('marketplace-grid');
  const empty = document.getElementById('marketplace-empty');
  if (!grid) return;
  
  const list = getFilteredTailors();
  
  if (list.length === 0) {
    grid.style.display = 'none';
    if (empty) empty.style.display = 'block';
    return;
  }
  
  grid.style.display = 'grid';
  if (empty) empty.style.display = 'none';
  
  const isCompat = AppState.morphologyResult?.type;
  
  grid.innerHTML = list.map(t => `
    <div class="tailor-card" onclick="openTailorDetail(${t.id})" id="tailor-${t.id}">
      <div class="tailor-card__cover" style="background:${t.photo ? `url('${t.photo}') center/cover` : `linear-gradient(135deg, ${getCoverGradient(t.id)})`}">
        ${t.service ? `<span class="service-chip">${SERVICES[t.service].icon} ${SERVICES[t.service].label}</span>` : ''}
        ${t.certified ? `<span class="tailor-card__badge-certified badge badge-gold">✓ Certifié</span>` : ''}
        ${isCompat && t.morphologies.includes(isCompat) ? `
          <span style="position:absolute;top:10px;left:10px;" class="badge badge-primary">🎯 Compatible ${isCompat}</span>
        ` : ''}
      </div>
      <div class="tailor-card__body">
        <div class="tailor-card__name">${t.nom}</div>
        <div class="tailor-card__city">📍 ${t.quartier ? t.quartier + ', ' : ''}${t.ville}${t.distance_km ? ` · ${t.distance_km < 50 ? t.distance_km + ' km' : 'hors Lomé'}` : ''}</div>
        <div class="tailor-card__rating">
          <div class="stars">${'★'.repeat(Math.floor(t.note))}${'☆'.repeat(5-Math.floor(t.note))}</div>
          <span>${t.note} (${t.nb_avis} avis)</span>
        </div>
        <div class="tailor-card__styles">
          ${t.specialites.slice(0,3).map(s => `<span class="badge badge-indigo">${s}</span>`).join('')}
        </div>
        <div class="tailor-card__price">
          À partir de <strong>${t.prix_min.toLocaleString()} ${t.devise}</strong> · ${t.delai}
        </div>
      </div>
      <div class="tailor-card__footer">
        <button class="btn btn-primary btn-sm" style="flex:1;" onclick="event.stopPropagation();openTailorDetail(${t.id})">
          Voir le profil
        </button>
        <button class="btn btn-outline btn-sm btn-icon" onclick="event.stopPropagation();openChat(${t.id})" title="Envoyer un message">
          💬
        </button>
      </div>
    </div>
  `).join('');
}

function getCoverGradient(id) {
  const gradients = [
    '#C8531A, #9C3A0D',
    '#2D3A8C, #4A5FD4',
    '#8B4513, #C68642',
    '#228B22, #90EE90',
    '#4B0082, #9400D3',
    '#DC143C, #FF69B4',
  ];
  return gradients[(id - 1) % gradients.length];
}

// ---- DÉTAIL COUTURIER ----
function openTailorDetail(tailorId) {
  const tailor = COUTURIERS.find(t => t.id === tailorId);
  if (!tailor) return;
  AppState.selectedTailor = tailor;
  
  const overlay = document.getElementById('app-overlay');
  overlay.classList.add('active');
  
  document.getElementById('page-content').innerHTML = renderTailorDetailPage(tailor);
}

function renderTailorDetailPage(tailor) {
  return `
    <div class="wax-pattern" style="min-height:100vh;">
      <!-- Header -->
      <div class="page-header">
        <button class="page-back-btn" onclick="closeTailorDetail()">←</button>
        <div class="page-title">${tailor.nom}</div>
        <div style="margin-left:auto;display:flex;gap:8px;">
          <button class="btn btn-outline btn-sm" onclick="openChat(${tailor.id})">💬 Message</button>
          <button class="btn btn-primary btn-sm" onclick="openOrderModal(${tailor.id})">✂️ Commander</button>
        </div>
      </div>

      <div class="tailor-detail">
        <!-- Header info -->
        <div class="tailor-detail__header">
          <div class="tailor-detail__avatar" style="${tailor.photo ? `background:url('${tailor.photo}') center/cover;color:transparent;` : ''}">${tailor.initiale}</div>
          <div class="tailor-detail__info">
            <div class="tailor-detail__name">${tailor.nom}</div>
            <div class="tailor-detail__meta">
              <span>📍 ${tailor.quartier ? tailor.quartier + ', ' : ''}${tailor.ville} ${tailor.flag || ''}</span>
              ${tailor.telephone ? `<a class="badge badge-success" href="https://wa.me/${tailor.telephone.replace(/\D/g,'')}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
              ${tailor.certified ? '<span class="badge badge-gold">✓ Certifié FitAdvisor</span>' : ''}
              <div class="stars">${'★'.repeat(Math.floor(tailor.note))}</div>
              <span>${tailor.note} (${tailor.nb_avis} avis)</span>
            </div>
            <p style="margin-top:8px;color:var(--text-muted);font-size:0.9rem;line-height:1.6;">${tailor.bio}</p>
          </div>
        </div>

        <!-- Stats rapides -->
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:32px;" class="stats-4-cols">
          <div class="card" style="text-align:center;padding:16px;">
            <div style="font-size:1.4rem;font-weight:800;color:var(--gold);">${tailor.note}</div>
            <div style="font-size:0.72rem;color:var(--text-muted);">Note moyenne</div>
          </div>
          <div class="card" style="text-align:center;padding:16px;">
            <div style="font-size:1.4rem;font-weight:800;color:var(--primary-light);">${tailor.nb_avis}</div>
            <div style="font-size:0.72rem;color:var(--text-muted);">Avis clients</div>
          </div>
          <div class="card" style="text-align:center;padding:16px;">
            <div style="font-size:1.1rem;font-weight:800;color:var(--text);">${tailor.delai}</div>
            <div style="font-size:0.72rem;color:var(--text-muted);">Délai moyen</div>
          </div>
          <div class="card" style="text-align:center;padding:16px;">
            <div style="font-size:1.1rem;font-weight:800;color:var(--gold);">${tailor.prix_min.toLocaleString()}</div>
            <div style="font-size:0.72rem;color:var(--text-muted);">À partir de (${tailor.devise})</div>
          </div>
        </div>

        <!-- Compatibilité morphologique -->
        ${AppState.morphologyResult ? `
        <div class="card card--highlight" style="margin-bottom:24px;padding:20px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="font-size:2rem;">🎯</div>
            <div>
              <div style="font-weight:700;margin-bottom:4px;">
                ${tailor.morphologies.includes(AppState.morphologyResult.type) 
                  ? `✅ Compatible avec votre morphologie Type ${AppState.morphologyResult.type} !` 
                  : `ℹ️ Spécialisé types : ${tailor.morphologies.join(', ')}`}
              </div>
              <div style="font-size:0.82rem;color:var(--text-muted);">
                ${tailor.morphologies.includes(AppState.morphologyResult.type)
                  ? 'Ce couturier a l\'expérience pour habiller votre silhouette de façon optimale.'
                  : 'Ce couturier peut néanmoins créer des vêtements adaptés à votre morphologie.'}
              </div>
            </div>
          </div>
        </div>` : ''}

        <!-- Spécialités -->
        <div style="margin-bottom:28px;">
          <div class="section-label" style="margin-bottom:12px;">🎨 Spécialités</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${tailor.specialites.map(s => `<span class="badge badge-indigo">${s}</span>`).join('')}
          </div>
        </div>

        <!-- Portfolio -->
        <div style="margin-bottom:28px;">
          <div class="section-label" style="margin-bottom:12px;">📸 Portfolio (${tailor.portfolio.length} réalisations)</div>
          <div class="portfolio-grid">
            ${tailor.portfolio.map((item, i) => `
              <div class="portfolio-item" onclick="openPortfolioItem(${i})" 
                style="background:linear-gradient(135deg,${getCoverGradient(i+1)})">
                <span style="font-size:2.5rem;">${item}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Tissus disponibles -->
        <div style="margin-bottom:28px;">
          <div class="section-label" style="margin-bottom:12px;">🧵 Tissus disponibles</div>
          <div class="fabrics-grid">
            ${tailor.tissus_disponibles.map(tissu => `
              <div class="fabric-item ${AppState.selectedFabric?.id === tissu.id ? 'selected' : ''}" 
                onclick="selectFabric('${tailor.id}', '${tissu.id}', '${tissu.nom}', '${tissu.couleur}')">
                <div class="fabric-swatch" style="background:${tissu.couleur};"></div>
                <div class="fabric-name">${tissu.nom}</div>
              </div>
            `).join('')}
          </div>
          ${AppState.selectedFabric ? `
          <div style="margin-top:10px;" class="badge badge-success">✓ Sélectionné : ${AppState.selectedFabric.nom}</div>` : ''}
        </div>

        <!-- Chat -->
        <div style="margin-bottom:28px;">
          <div class="section-label" style="margin-bottom:12px;">💬 Messagerie</div>
          <div class="chat-panel" id="chat-${tailor.id}">
            <div class="chat-messages" id="chat-messages-${tailor.id}">
              <div class="chat-msg received">
                Bonjour ! Je suis ${tailor.nom}. Comment puis-je vous aider aujourd'hui ?
              </div>
              ${AppState.morphologyResult ? `
              <div class="chat-msg received">
                J'ai vu que vous avez une morphologie de type <strong>${AppState.morphologyResult.type}</strong> 
                (${MORPHOLOGIES[AppState.morphologyResult.type]?.name}). 
                Je peux vous créer des tenues parfaitement adaptées à votre silhouette !
              </div>` : ''}
              ${(AppState.chatMessages[tailor.id] || []).map(m => `
                <div class="chat-msg ${m.sent ? 'sent' : 'received'}">${m.text}</div>
              `).join('')}
            </div>
            <div class="chat-input-row">
              <input type="text" class="form-input" id="chat-input-${tailor.id}" 
                placeholder="Écrivez votre message..." 
                onkeypress="if(event.key==='Enter') sendChatMessage(${tailor.id})"/>
              <button class="btn btn-primary" onclick="sendChatMessage(${tailor.id})">Envoyer</button>
            </div>
          </div>
        </div>

        <!-- Avis -->
        <div style="margin-bottom:28px;">
          <div class="section-label" style="margin-bottom:12px;">⭐ Avis clients (${tailor.avis.length})</div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${tailor.avis.map(a => `
              <div class="card card--glass" style="padding:16px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                  <div style="font-weight:700;font-size:0.9rem;">${a.auteur}</div>
                  <div style="font-size:0.75rem;color:var(--text-dim);">${a.date}</div>
                </div>
                <div class="stars" style="margin-bottom:6px;">${'★'.repeat(a.note)}${'☆'.repeat(5-a.note)}</div>
                <p style="font-size:0.85rem;color:var(--text-muted);line-height:1.6;">${a.commentaire}</p>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- CTA commander -->
        <div class="card card--highlight" style="text-align:center;padding:32px;">
          <div style="font-size:2rem;margin-bottom:12px;">✂️</div>
          <h3 style="margin-bottom:8px;">Prêt à passer commande ?</h3>
          <p style="color:var(--text-muted);margin-bottom:20px;font-size:0.9rem;">
            ${AppState.selectedFabric ? `Tissu sélectionné : ${AppState.selectedFabric.nom} ✓` : 'Choisissez un tissu ci-dessus pour commencer'}
          </p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <button class="btn btn-primary btn-lg" onclick="openOrderModal(${tailor.id})">
              ✂️ Commander maintenant
            </button>
            <button class="btn btn-outline" onclick="openChat(${tailor.id})">
              💬 Discuter d'abord
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal commande -->
    <div class="modal-overlay" id="modal-order-${tailor.id}">
      <div class="modal">
        <div class="modal__header">
          <div class="modal__title">Commander à ${tailor.nom}</div>
          <button class="modal__close" onclick="closeModal('modal-order-${tailor.id}')">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="form-group">
            <label class="form-label">Type de vêtement</label>
            <select class="form-input form-select" id="order-type-${tailor.id}">
              ${tailor.specialites.map(s => `<option>${s}</option>`).join('')}
              <option>Autre (préciser dans les notes)</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Tissu choisi</label>
            <select class="form-input form-select" id="order-fabric-${tailor.id}">
              ${tailor.tissus_disponibles.map(t => `<option value="${t.id}">${t.nom}</option>`).join('')}
              <option value="own">J'apporte mon propre tissu</option>
            </select>
          </div>
          ${AppState.morphologyResult ? `
          <div class="card card--highlight" style="padding:14px;">
            <div style="font-size:0.82rem;color:var(--text-muted);">Vos mensurations seront partagées avec le couturier :</div>
            <div style="font-weight:700;font-size:0.9rem;margin-top:4px;">
              Type ${AppState.morphologyResult.type} · Taille ${AppState.morphologyResult.taille_recommandee} · 
              Tour taille ${AppState.morphologyResult.measures.taille}cm · 
              Tour hanches ${AppState.morphologyResult.measures.hanches}cm
            </div>
          </div>` : ''}
          <div class="form-group">
            <label class="form-label">Notes / Détails supplémentaires</label>
            <textarea class="form-input" id="order-notes-${tailor.id}" rows="3" 
              placeholder="Décrivez vos préférences, couleurs, occasions..." 
              style="resize:vertical;"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Mode de paiement</label>
            <select class="form-input form-select" id="order-payment-${tailor.id}">
              <option value="tmoney">T-Money (Togocom)</option>
              <option value="flooz">Flooz (Moov Africa)</option>
              <option value="cash">Paiement en personne</option>
            </select>
          </div>
          <button class="btn btn-primary btn-lg" onclick="submitOrder(${tailor.id})" style="width:100%;">
            ✅ Confirmer la commande
          </button>
          <p style="font-size:0.75rem;color:var(--text-dim);text-align:center;">
            Le couturier vous contactera sous 24h pour confirmer les détails et le devis final.
          </p>
        </div>
      </div>
    </div>
  `;
}

function closeTailorDetail() {
  const overlay = document.getElementById('app-overlay');
  overlay.classList.remove('active');
  document.getElementById('page-content').innerHTML = '';
}

function selectFabric(tailorId, fabricId, fabricNom, couleur) {
  AppState.selectedFabric = { id: fabricId, nom: fabricNom, couleur, tailorId };
  // Re-render fabric section
  document.querySelectorAll('.fabric-item').forEach(el => el.classList.remove('selected'));
  event.currentTarget.classList.add('selected');
  showToast(`Tissu "${fabricNom}" sélectionné !`, 'success');
}

function sendChatMessage(tailorId) {
  const input = document.getElementById(`chat-input-${tailorId}`);
  if (!input?.value.trim()) return;
  const text = input.value.trim();
  input.value = '';
  
  if (!AppState.chatMessages[tailorId]) AppState.chatMessages[tailorId] = [];
  AppState.chatMessages[tailorId].push({ text, sent: true });
  
  const messages = document.getElementById(`chat-messages-${tailorId}`);
  if (messages) {
    const msg = document.createElement('div');
    msg.className = 'chat-msg sent';
    msg.textContent = text;
    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;
  }
  
  // Réponse automatique après 1s
  setTimeout(() => {
    const tailor = COUTURIERS.find(t => t.id === tailorId);
    const responses = [
      'Merci pour votre message ! Je vous recontacte très vite.',
      'Bien noté ! Je peux vous proposer un rendez-vous pour prendre vos mesures.',
      'Excellent choix ! J\'ai beaucoup d\'expérience avec ce type de tenue.',
      'Je serai disponible la semaine prochaine. Ça vous convient ?',
    ];
    const response = responses[Math.floor(Math.random() * responses.length)];
    AppState.chatMessages[tailorId].push({ text: response, sent: false });
    if (messages) {
      const msg = document.createElement('div');
      msg.className = 'chat-msg received';
      msg.textContent = response;
      messages.appendChild(msg);
      messages.scrollTop = messages.scrollHeight;
    }
  }, 1200);
}

function openChat(tailorId) {
  const chatEl = document.getElementById(`chat-${tailorId}`);
  if (chatEl) {
    chatEl.scrollIntoView({ behavior: 'smooth' });
    document.getElementById(`chat-input-${tailorId}`)?.focus();
  } else {
    openTailorDetail(tailorId);
  }
}

function openOrderModal(tailorId) {
  openModal(`modal-order-${tailorId}`);
}

function submitOrder(tailorId) {
  const tailor = COUTURIERS.find(t => t.id === tailorId);
  const type = document.getElementById(`order-type-${tailorId}`)?.value;
  const payment = document.getElementById(`order-payment-${tailorId}`)?.value;
  
  closeModal(`modal-order-${tailorId}`);
  showToast(`✅ Commande envoyée à ${tailor?.nom} ! Vous serez contacté sous 24h.`, 'success');
  
  // Log commande
  const order = {
    id: Date.now(),
    tailorId,
    tailorNom: tailor?.nom,
    type,
    payment,
    morphology: AppState.morphologyResult?.type,
    taille: AppState.morphologyResult?.taille_recommandee,
    fabric: AppState.selectedFabric?.nom,
    date: new Date().toISOString(),
    status: 'pending'
  };
  
  const orders = JSON.parse(localStorage.getItem('fitadvisor_orders') || '[]');
  orders.push(order);
  localStorage.setItem('fitadvisor_orders', JSON.stringify(orders));
}

function openPortfolioItem(index) {
  showToast('Galerie photo disponible dans la version complète', 'info');
}

// Init marketplace après rendu
function initMarketplace() {
  renderTailorCards();
}
