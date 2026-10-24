/* ============================================================
   FitAdvisor — Algorithme de morphologie
   Calcul du type corporel et recommandations
   ============================================================ */

/**
 * Calcule le type de morphologie à partir des mensurations
 * @param {Object} measures - { epaules, taille, hanches, poitrine, taille_cm, poids, genre }
 * @returns {Object} - { type, name, ratios, confidence }
 */
function calculateMorphology(measures) {
  const { epaules, taille, hanches, poitrine, genre } = measures;
  
  // Normalisation : utilise poitrine si épaules non disponibles
  const haut = epaules || poitrine;
  
  if (!haut || !taille || !hanches) return null;

  // Ratios clés
  const ratio_hanches_haut = hanches / haut;
  const ratio_taille_hanches = taille / hanches;
  const ratio_taille_haut = taille / haut;
  const diff_haut_hanches = haut - hanches;   // positif = V, négatif = A

  let type = 'H';
  let confidence = 0;
  let reasoning = [];

  // Détermination du type
  // TYPE X (Sablier) : hanches ≈ épaules ET taille bien marquée
  if (Math.abs(diff_haut_hanches) <= 5 && ratio_taille_hanches < 0.75) {
    type = 'X';
    confidence = Math.round((1 - ratio_taille_hanches) * 100);
    reasoning.push('Hanches et épaules équilibrées avec taille bien marquée');
  }
  // TYPE A (Poire) : hanches > épaules de plus de 5cm
  else if (hanches - haut > 5) {
    type = 'A';
    confidence = Math.round(((hanches - haut) / hanches) * 100);
    reasoning.push('Hanches nettement plus larges que les épaules');
  }
  // TYPE V (Triangle inversé) : épaules > hanches de plus de 5cm
  else if (haut - hanches > 5) {
    type = 'V';
    confidence = Math.round(((haut - hanches) / haut) * 100);
    reasoning.push('Épaules nettement plus larges que les hanches');
  }
  // TYPE O (Rond) : taille ≈ hanches (peu de différence) + taille importante
  else if (ratio_taille_hanches > 0.85 && hanches > 95) {
    type = 'O';
    confidence = Math.round(ratio_taille_hanches * 100);
    reasoning.push('Peu de différence entre taille et hanches, silhouette arrondie');
  }
  // TYPE H (Rectangle) : tout est proportionnel
  else {
    type = 'H';
    confidence = 70;
    reasoning.push('Mensurations proportionnelles sans courbes marquées');
  }

  // Déterminer la taille recommandée
  const taille_recommandee = determineTaille(measures, genre);

  return {
    type,
    name: MORPHOLOGIES[type].name,
    confidence: Math.min(confidence, 99),
    reasoning,
    measures: {
      epaules: haut,
      taille,
      hanches,
      ratio_taille_hanches: ratio_taille_hanches.toFixed(2),
    },
    taille_recommandee,
    genre,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Estime la morphologie à partir de taille et poids uniquement
 * (fallback si pas de mensurations précises)
 */
function estimateMorphologyFromHeightWeight(taille_cm, poids, genre) {
  const imc = poids / ((taille_cm / 100) ** 2);
  
  // Estimation approximative des mensurations
  let epaules, taille_tour, hanches;
  
  if (genre === 'femme') {
    // Estimations pour femme basées sur IMC et taille
    epaules = taille_cm * 0.24 + (imc > 25 ? 4 : 0);
    taille_tour = taille_cm * 0.19 + (imc > 25 ? 8 : 0) + (imc > 30 ? 6 : 0);
    hanches = taille_cm * 0.27 + (imc > 25 ? 5 : 0);
  } else {
    // Estimations pour homme
    epaules = taille_cm * 0.26 + (imc > 25 ? 3 : 0);
    taille_tour = taille_cm * 0.22 + (imc > 25 ? 7 : 0) + (imc > 30 ? 6 : 0);
    hanches = taille_cm * 0.25 + (imc > 25 ? 3 : 0);
  }

  return calculateMorphology({
    epaules: Math.round(epaules),
    taille: Math.round(taille_tour),
    hanches: Math.round(hanches),
    poitrine: Math.round(epaules * 1.05),
    genre,
    taille_cm,
    poids,
  });
}

/**
 * Détermine la taille recommandée
 */
function determineTaille(measures, genre) {
  const { hanches, taille, poitrine, epaules } = measures;
  const guide = TAILLES_GUIDE[genre];
  
  const ref = genre === 'femme' ? hanches : (epaules || poitrine);
  
  for (const [size, dims] of Object.entries(guide)) {
    const [min, max] = (genre === 'femme' 
      ? dims.tour_hanches 
      : dims.tour_poitrine
    ).split('-').map(Number);
    if (ref >= min && (!max || ref <= max)) return size;
  }
  
  // Si plus grand que tout
  return '3XL';
}

/**
 * Génère le SVG de l'avatar morphologique
 */
function generateMorphSVG(type, genre = 'femme', size = 120, animated = true) {
  const colors = {
    primary: '#C8531A',
    secondary: '#E8B86D',
    skin: genre === 'femme' ? '#C68642' : '#A0522D',
    accent: '#2D3A8C',
  };

  const animClass = animated ? 'morph-svg-animated' : '';

  // Définitions SVG par type morphologique
  const shapes = {
    X: {
      // Sablier : épaules larges, taille fine, hanches larges
      femme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <!-- Tête -->
          <ellipse cx="60" cy="22" rx="18" ry="20" fill="${colors.skin}"/>
          <!-- Cou -->
          <rect x="53" y="38" width="14" height="14" fill="${colors.skin}" rx="3"/>
          <!-- Corps : sablier -->
          <path d="M25,52 Q60,48 95,52 L88,90 Q60,98 32,90 Z" fill="${colors.primary}" opacity="0.9"/>
          <path d="M32,90 Q60,82 88,90 L85,130 Q60,138 35,130 Z" fill="${colors.secondary}" opacity="0.8"/>
          <!-- Taille marquée -->
          <ellipse cx="60" cy="90" rx="26" ry="6" fill="${colors.secondary}" opacity="0.5"/>
          <!-- Bas de corps -->
          <path d="M35,130 Q60,125 85,130 L90,170 Q60,175 30,170 Z" fill="${colors.primary}" opacity="0.7"/>
          <!-- Jambes -->
          <rect x="38" y="168" width="18" height="28" fill="${colors.skin}" rx="4"/>
          <rect x="64" y="168" width="18" height="28" fill="${colors.skin}" rx="4"/>
          <!-- Bras -->
          <rect x="8" y="52" width="16" height="50" fill="${colors.skin}" rx="6" transform="rotate(8,16,77)"/>
          <rect x="96" y="52" width="16" height="50" fill="${colors.skin}" rx="6" transform="rotate(-8,104,77)"/>
          <!-- Highlight -->
          <ellipse cx="45" cy="65" rx="8" ry="4" fill="white" opacity="0.15" transform="rotate(-20,45,65)"/>
        </svg>`,
      homme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="20" rx="16" ry="18" fill="${colors.skin}"/>
          <rect x="54" y="36" width="12" height="14" fill="${colors.skin}" rx="3"/>
          <path d="M20,50 Q60,45 100,50 L95,100 Q60,106 25,100 Z" fill="${colors.primary}" opacity="0.9"/>
          <path d="M25,100 Q60,95 95,100 L90,155 Q60,160 30,155 Z" fill="${colors.secondary}" opacity="0.8"/>
          <rect x="35" y="155" width="18" height="38" fill="${colors.skin}" rx="4"/>
          <rect x="67" y="155" width="18" height="38" fill="${colors.skin}" rx="4"/>
          <rect x="2" y="50" width="16" height="60" fill="${colors.skin}" rx="6" transform="rotate(6,10,80)"/>
          <rect x="102" y="50" width="16" height="60" fill="${colors.skin}" rx="6" transform="rotate(-6,110,80)"/>
        </svg>`
    },
    A: {
      femme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="22" rx="18" ry="20" fill="${colors.skin}"/>
          <rect x="53" y="38" width="14" height="14" fill="${colors.skin}" rx="3"/>
          <!-- Épaules étroites -->
          <path d="M35,52 Q60,48 85,52 L80,90 Q60,95 40,90 Z" fill="${colors.primary}" opacity="0.9"/>
          <!-- Hanches larges -->
          <path d="M40,90 Q60,85 80,90 L95,140 Q60,148 25,140 Z" fill="${colors.secondary}" opacity="0.8"/>
          <!-- Bas très large -->
          <path d="M25,140 Q60,135 95,140 L92,165 Q60,170 28,165 Z" fill="${colors.primary}" opacity="0.7"/>
          <rect x="36" y="163" width="18" height="30" fill="${colors.skin}" rx="4"/>
          <rect x="66" y="163" width="18" height="30" fill="${colors.skin}" rx="4"/>
          <rect x="16" y="52" width="14" height="45" fill="${colors.skin}" rx="6" transform="rotate(5,23,74)"/>
          <rect x="90" y="52" width="14" height="45" fill="${colors.skin}" rx="6" transform="rotate(-5,97,74)"/>
        </svg>`,
      homme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="20" rx="16" ry="18" fill="${colors.skin}"/>
          <rect x="54" y="36" width="12" height="14" fill="${colors.skin}" rx="3"/>
          <path d="M38,50 Q60,46 82,50 L77,95 Q60,100 43,95 Z" fill="${colors.primary}" opacity="0.9"/>
          <path d="M43,95 Q60,90 77,95 L88,150 Q60,156 32,150 Z" fill="${colors.secondary}" opacity="0.8"/>
          <rect x="36" y="150" width="18" height="42" fill="${colors.skin}" rx="4"/>
          <rect x="66" y="150" width="18" height="42" fill="${colors.skin}" rx="4"/>
          <rect x="18" y="50" width="14" height="55" fill="${colors.skin}" rx="6" transform="rotate(5,25,77)"/>
          <rect x="88" y="50" width="14" height="55" fill="${colors.skin}" rx="6" transform="rotate(-5,95,77)"/>
        </svg>`
    },
    V: {
      femme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="22" rx="18" ry="20" fill="${colors.skin}"/>
          <rect x="53" y="38" width="14" height="14" fill="${colors.skin}" rx="3"/>
          <!-- Épaules très larges -->
          <path d="M15,52 Q60,46 105,52 L88,100 Q60,105 32,100 Z" fill="${colors.primary}" opacity="0.9"/>
          <!-- Hanches plus étroites -->
          <path d="M32,100 Q60,96 88,100 L80,145 Q60,150 40,145 Z" fill="${colors.secondary}" opacity="0.8"/>
          <path d="M40,145 Q60,141 80,145 L76,165 Q60,168 44,165 Z" fill="${colors.primary}" opacity="0.7"/>
          <rect x="40" y="163" width="16" height="30" fill="${colors.skin}" rx="4"/>
          <rect x="64" y="163" width="16" height="30" fill="${colors.skin}" rx="4"/>
          <!-- Bras forts -->
          <rect x="2" y="50" width="16" height="55" fill="${colors.skin}" rx="6" transform="rotate(10,10,77)"/>
          <rect x="102" y="50" width="16" height="55" fill="${colors.skin}" rx="6" transform="rotate(-10,110,77)"/>
        </svg>`,
      homme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="20" rx="16" ry="18" fill="${colors.skin}"/>
          <rect x="54" y="36" width="12" height="14" fill="${colors.skin}" rx="3"/>
          <path d="M10,50 Q60,44 110,50 L92,105 Q60,110 28,105 Z" fill="${colors.primary}" opacity="0.9"/>
          <path d="M28,105 Q60,100 92,105 L85,155 Q60,160 35,155 Z" fill="${colors.secondary}" opacity="0.8"/>
          <rect x="36" y="155" width="18" height="38" fill="${colors.skin}" rx="4"/>
          <rect x="66" y="155" width="18" height="38" fill="${colors.skin}" rx="4"/>
          <rect x="0" y="48" width="18" height="65" fill="${colors.skin}" rx="6" transform="rotate(12,9,80)"/>
          <rect x="102" y="48" width="18" height="65" fill="${colors.skin}" rx="6" transform="rotate(-12,111,80)"/>
        </svg>`
    },
    H: {
      femme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="22" rx="18" ry="20" fill="${colors.skin}"/>
          <rect x="53" y="38" width="14" height="14" fill="${colors.skin}" rx="3"/>
          <!-- Corps rectangulaire -->
          <path d="M28,52 Q60,48 92,52 L90,165 Q60,168 30,165 Z" fill="${colors.primary}" opacity="0.85"/>
          <ellipse cx="60" cy="108" rx="2" ry="60" fill="${colors.secondary}" opacity="0.3"/>
          <rect x="40" y="163" width="16" height="30" fill="${colors.skin}" rx="4"/>
          <rect x="64" y="163" width="16" height="30" fill="${colors.skin}" rx="4"/>
          <rect x="12" y="52" width="14" height="52" fill="${colors.skin}" rx="6" transform="rotate(4,19,78)"/>
          <rect x="94" y="52" width="14" height="52" fill="${colors.skin}" rx="6" transform="rotate(-4,101,78)"/>
        </svg>`,
      homme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="20" rx="16" ry="18" fill="${colors.skin}"/>
          <rect x="54" y="36" width="12" height="14" fill="${colors.skin}" rx="3"/>
          <path d="M22,50 Q60,46 98,50 L96,155 Q60,158 24,155 Z" fill="${colors.primary}" opacity="0.85"/>
          <rect x="36" y="155" width="18" height="38" fill="${colors.skin}" rx="4"/>
          <rect x="66" y="155" width="18" height="38" fill="${colors.skin}" rx="4"/>
          <rect x="6" y="48" width="16" height="58" fill="${colors.skin}" rx="6" transform="rotate(5,14,77)"/>
          <rect x="98" y="48" width="16" height="58" fill="${colors.skin}" rx="6" transform="rotate(-5,106,77)"/>
        </svg>`
    },
    O: {
      femme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="22" rx="18" ry="20" fill="${colors.skin}"/>
          <rect x="53" y="38" width="14" height="14" fill="${colors.skin}" rx="3"/>
          <!-- Corps arrondi -->
          <ellipse cx="60" cy="100" rx="40" ry="55" fill="${colors.primary}" opacity="0.85"/>
          <ellipse cx="60" cy="95" rx="38" ry="50" fill="${colors.secondary}" opacity="0.3"/>
          <rect x="40" y="150" width="16" height="42" fill="${colors.skin}" rx="4"/>
          <rect x="64" y="150" width="16" height="42" fill="${colors.skin}" rx="4"/>
          <!-- Bras arrondis -->
          <ellipse cx="14" cy="90" rx="11" ry="30" fill="${colors.skin}" transform="rotate(10,14,90)"/>
          <ellipse cx="106" cy="90" rx="11" ry="30" fill="${colors.skin}" transform="rotate(-10,106,90)"/>
        </svg>`,
      homme: `
        <svg viewBox="0 0 120 200" xmlns="http://www.w3.org/2000/svg" class="${animClass}">
          <ellipse cx="60" cy="20" rx="16" ry="18" fill="${colors.skin}"/>
          <rect x="54" y="36" width="12" height="14" fill="${colors.skin}" rx="3"/>
          <ellipse cx="60" cy="102" rx="42" ry="57" fill="${colors.primary}" opacity="0.85"/>
          <ellipse cx="60" cy="96" rx="40" ry="52" fill="${colors.secondary}" opacity="0.3"/>
          <rect x="38" y="152" width="18" height="40" fill="${colors.skin}" rx="4"/>
          <rect x="64" y="152" width="18" height="40" fill="${colors.skin}" rx="4"/>
          <ellipse cx="12" cy="95" rx="12" ry="32" fill="${colors.skin}" transform="rotate(12,12,95)"/>
          <ellipse cx="108" cy="95" rx="12" ry="32" fill="${colors.skin}" transform="rotate(-12,108,95)"/>
        </svg>`
    }
  };

  const shapeData = shapes[type]?.[genre] || shapes['H']['femme'];
  return shapeData;
}

// Animation CSS pour les SVG
const morphSVGStyle = document.createElement('style');
morphSVGStyle.textContent = `
  .morph-svg-animated { animation: morphPulse 3s ease-in-out infinite; }
  @keyframes morphPulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.02); }
  }
`;
document.head.appendChild(morphSVGStyle);

/**
 * Rend la page des résultats morphologiques
 */
function renderMorphologyResults(result) {
  const morph = MORPHOLOGIES[result.type];
  const recs = morph.recommendations[result.genre] || morph.recommendations['femme'];
  
  return `
    <div class="results-section active fade-in">
      <div class="result-morph-display">
        <div style="display:flex; gap:24px; align-items:center; flex-wrap:wrap; justify-content:center;">
          <div style="width:140px; flex-shrink:0;">
            ${generateMorphSVG(result.type, result.genre)}
          </div>
          <div style="text-align:left; flex:1; min-width:200px;">
            <div class="result-morph-type">${result.type}</div>
            <div style="font-family:var(--font-display);font-size:1.4rem;font-weight:700;margin-bottom:6px;">${morph.name}</div>
            <p style="font-size:0.9rem;color:var(--text-muted);line-height:1.6;">${morph.desc}</p>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
              <span class="badge badge-primary">Confiance: ${result.confidence}%</span>
              <span class="badge badge-gold">Taille: ${result.taille_recommandee}</span>
            </div>
          </div>
        </div>
        <div class="result-measures">
          ${result.measures.epaules ? `<div class="result-measure">
            <div class="result-measure__val">${result.measures.epaules} cm</div>
            <div class="result-measure__label">Épaules/Poitrine</div>
          </div>` : ''}
          <div class="result-measure">
            <div class="result-measure__val">${result.measures.taille} cm</div>
            <div class="result-measure__label">Tour de taille</div>
          </div>
          <div class="result-measure">
            <div class="result-measure__val">${result.measures.hanches} cm</div>
            <div class="result-measure__label">Tour de hanches</div>
          </div>
        </div>
      </div>

      <div style="margin-bottom:20px;">
        <div class="section-label" style="margin-bottom:12px;">💡 Conseil personnalisé</div>
        <div class="card card--glass" style="padding:16px;">
          <p style="line-height:1.7;color:var(--text-muted);">${recs.conseil}</p>
        </div>
      </div>

      <div style="margin-bottom:20px;">
        <div class="section-label" style="margin-bottom:12px;">✅ Styles recommandés</div>
        <div class="recommendations-grid">
          ${recs.styles.slice(0,4).map(s => `
            <div class="reco-item">
              <div class="reco-icon">👗</div>
              <div>
                <div class="reco-title">${s}</div>
                <div class="reco-desc">Adapté à votre morphologie ${morph.name}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      ${recs.tissus && recs.tissus.length ? `
      <div style="margin-bottom:20px;">
        <div class="section-label" style="margin-bottom:12px;">🌍 Tissus africains adaptés</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${recs.tissus.map(t => `<span class="badge badge-gold">${t}</span>`).join('')}
        </div>
      </div>` : ''}

      ${recs.eviter && recs.eviter.length ? `
      <div style="margin-bottom:24px;">
        <div class="section-label" style="margin-bottom:12px;">⚠️ À éviter</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${recs.eviter.map(e => `<span class="badge badge-primary">${e}</span>`).join('')}
        </div>
      </div>` : ''}

      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px;">
        <button class="btn btn-primary btn-lg" onclick="goToPage('marketplace')">✂️ Trouver un couturier adapté</button>
        <button class="btn btn-outline" onclick="shareResults()">📤 Partager mes résultats</button>
        <button class="btn btn-ghost btn-sm" onclick="goToPage('scan')">🔄 Refaire l'analyse</button>
      </div>
    </div>
  `;
}

function shareResults() {
  const result = AppState.morphologyResult;
  if (!result) return;
  const text = `Mon type morphologique FitAdvisor : ${result.type} (${MORPHOLOGIES[result.type].name})\nTaille recommandée : ${result.taille_recommandee}\nDécouvrez le vôtre sur FitAdvisor !`;
  if (navigator.share) {
    navigator.share({ title: 'Mon profil FitAdvisor', text });
  } else {
    navigator.clipboard.writeText(text).then(() => showToast('Résultats copiés dans le presse-papier !', 'success'));
  }
}
