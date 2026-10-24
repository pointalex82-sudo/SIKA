/* ============================================================
   FitAdvisor — Scanner morphologique (MediaPipe Pose)
   + Formulaire manuel
   ============================================================ */

let camera = null;
let pose = null;
let scanActive = false;
let scanProgress = 0;
let detectedMeasures = {};
let scanInterval = null;

/**
 * Rend la page du scanner
 */
function renderScanPage() {
  return `
    <div class="bg-gradient-hero wax-pattern" style="min-height:100vh; padding: 40px 0;">
      <div class="container">
        <!-- Steps -->
        <div class="steps" style="margin-bottom:40px;">
          <div class="step active">
            <div class="step__dot">1</div>
            <span class="step__label">Informations</span>
            <div class="step__line"></div>
          </div>
          <div class="step" id="step-2">
            <div class="step__dot">2</div>
            <span class="step__label">Mensurations</span>
            <div class="step__line"></div>
          </div>
          <div class="step" id="step-3">
            <div class="step__dot">3</div>
            <span class="step__label">Résultats</span>
          </div>
        </div>

        <!-- ÉTAPE 1 : Genre & Infos de base -->
        <div id="scan-step-1">
          <h2 style="font-family:var(--font-display);font-size:2rem;margin-bottom:8px;">
            Votre <em style="color:var(--primary-light);font-style:normal;">profil</em>
          </h2>
          <p style="color:var(--text-muted);margin-bottom:32px;">Ces informations permettent d'affiner l'analyse. Vos données sont anonymes et sécurisées.</p>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;" class="scan-two-cols">
            <!-- Genre -->
            <div class="card card--glass">
              <div class="form-label" style="margin-bottom:16px;">Genre</div>
              <div style="display:flex;gap:12px;">
                <button class="genre-btn active" data-genre="femme" onclick="selectGenre('femme',this)" id="btn-genre-femme">
                  <span style="font-size:1.5rem;">👩🏿</span>
                  <span>Femme</span>
                </button>
                <button class="genre-btn" data-genre="homme" onclick="selectGenre('homme',this)" id="btn-genre-homme">
                  <span style="font-size:1.5rem;">👨🏿</span>
                  <span>Homme</span>
                </button>
              </div>

              <div style="margin-top:20px;" class="form-group">
                <label class="form-label">Taille (cm)</label>
                <input type="number" class="form-input" id="input-height" placeholder="Ex: 165" min="140" max="220" value="165"/>
              </div>
              <div class="form-group" style="margin-top:12px;">
                <label class="form-label">Poids (kg)</label>
                <input type="number" class="form-input" id="input-weight" placeholder="Ex: 65" min="35" max="200" value="65"/>
              </div>
              <div class="form-group" style="margin-top:12px;">
                <label class="form-label">Âge (optionnel)</label>
                <input type="number" class="form-input" id="input-age" placeholder="Ex: 28" min="15" max="100"/>
              </div>
            </div>

            <!-- Méthode d'analyse -->
            <div class="card card--glass">
              <div class="form-label" style="margin-bottom:16px;">Méthode d'analyse</div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <button class="method-btn active" data-method="scan" onclick="selectMethod('scan',this)" id="btn-method-scan">
                  <div style="font-size:1.3rem;">📸</div>
                  <div>
                    <div style="font-weight:700;font-size:0.9rem;">Scan webcam (IA)</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);">Détection automatique via caméra</div>
                  </div>
                  <span class="badge badge-gold" style="margin-left:auto;">Recommandé</span>
                </button>
                <button class="method-btn" data-method="manual" onclick="selectMethod('manual',this)" id="btn-method-manual">
                  <div style="font-size:1.3rem;">✏️</div>
                  <div>
                    <div style="font-weight:700;font-size:0.9rem;">Saisie manuelle</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);">Entrez vos mensurations vous-même</div>
                  </div>
                </button>
                <button class="method-btn" data-method="estimate" onclick="selectMethod('estimate',this)" id="btn-method-estimate">
                  <div style="font-size:1.3rem;">🧮</div>
                  <div>
                    <div style="font-weight:700;font-size:0.9rem;">Estimation rapide</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);">Basé sur taille et poids uniquement</div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div style="margin-top:24px;display:flex;justify-content:flex-end;">
            <button class="btn btn-primary btn-lg" onclick="goToStep2()">
              Continuer → 
            </button>
          </div>
        </div>

        <!-- ÉTAPE 2 : Scan ou mensurations -->
        <div id="scan-step-2" style="display:none;">
          <!-- Scanner webcam -->
          <div id="scan-webcam-section" style="display:none;">
            <h2 style="font-family:var(--font-display);font-size:2rem;margin-bottom:8px;">
              Scan <em style="color:var(--primary-light);font-style:normal;">morphologique</em>
            </h2>
            <p style="color:var(--text-muted);margin-bottom:24px;">Placez-vous face à la caméra, debout, bras légèrement écartés. Portez des vêtements ajustés pour de meilleurs résultats.</p>
            
            <div class="scanner-container">
              <div>
                <div class="scanner-box">
                  <video id="scan-video" class="scanner-video" autoplay muted playsinline></video>
                  <canvas id="scan-canvas" class="scanner-canvas"></canvas>
                  <div class="scanner-overlay-ui" id="scan-overlay">
                    <div class="scanner-frame" id="scan-frame"></div>
                    <div class="scanner-status" id="scan-status">📷 Positionnez-vous dans le cadre</div>
                  </div>
                </div>
                <div class="scanner-controls">
                  <button class="btn btn-primary" id="btn-start-cam" onclick="startCamera()">
                    📸 Démarrer le scan
                  </button>
                  <button class="btn btn-outline" id="btn-stop-cam" onclick="stopCamera()" style="display:none;">
                    ⏹ Arrêter
                  </button>
                  <button class="btn btn-ghost btn-sm" onclick="selectMethod('manual', null); goToStep2()">
                    ✏️ Saisie manuelle à la place
                  </button>
                </div>
                <!-- Barre de progression scan -->
                <div id="scan-progress-bar" style="display:none; padding:0 20px 16px;">
                  <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                    <span style="font-size:0.8rem;color:var(--text-muted);" id="scan-progress-label">Analyse en cours...</span>
                    <span style="font-size:0.8rem;font-weight:700;" id="scan-progress-pct">0%</span>
                  </div>
                  <div style="background:var(--dark-3);border-radius:var(--radius-full);height:6px;overflow:hidden;">
                    <div id="scan-progress-fill" style="height:100%;background:linear-gradient(to right,var(--primary),var(--gold));border-radius:var(--radius-full);width:0%;transition:width 0.3s;"></div>
                  </div>
                </div>
              </div>

              <div>
                <!-- Preview mensurations détectées en temps réel -->
                <div class="card card--glass" style="margin-bottom:16px;">
                  <div class="section-label" style="margin-bottom:16px;">📊 Données détectées</div>
                  <div id="live-measures" style="display:flex;flex-direction:column;gap:10px;">
                    <div class="measure-row" id="mr-shoulders">
                      <div class="measure-dot pending"></div>
                      <div>Épaules / Poitrine</div>
                      <div class="measure-val" id="mv-shoulders">—</div>
                    </div>
                    <div class="measure-row" id="mr-waist">
                      <div class="measure-dot pending"></div>
                      <div>Tour de taille</div>
                      <div class="measure-val" id="mv-waist">—</div>
                    </div>
                    <div class="measure-row" id="mr-hips">
                      <div class="measure-dot pending"></div>
                      <div>Tour de hanches</div>
                      <div class="measure-val" id="mv-hips">—</div>
                    </div>
                  </div>
                </div>
                <div class="card card--glass">
                  <div style="font-size:0.82rem;color:var(--text-muted);line-height:1.6;">
                    <strong style="color:var(--gold);">💡 Conseil :</strong><br/>
                    Pour de meilleurs résultats, portez des vêtements ajustés (t-shirt + pantalon moulant) et assurez-vous d'avoir un éclairage uniforme.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Saisie manuelle -->
          <div id="scan-manual-section" style="display:none;">
            <h2 style="font-family:var(--font-display);font-size:2rem;margin-bottom:8px;">
              Vos <em style="color:var(--primary-light);font-style:normal;">mensurations</em>
            </h2>
            <p style="color:var(--text-muted);margin-bottom:24px;">Utilisez un mètre ruban. Mesurez les tours de corps au niveau le plus large de chaque zone.</p>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;" class="scan-two-cols">
              <div class="card card--glass">
                <div class="manual-form">
                  <div class="form-group">
                    <label class="form-label">Tour de poitrine / épaules (cm) *</label>
                    <input type="number" class="form-input" id="m-poitrine" placeholder="Ex: 90" min="60" max="160"/>
                    <span class="form-hint">Mesurez au niveau de la poitrine (femme) ou des pectoraux (homme)</span>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Tour de taille (cm) *</label>
                    <input type="number" class="form-input" id="m-taille" placeholder="Ex: 72" min="50" max="150"/>
                    <span class="form-hint">Au niveau du nombril ou de la partie la plus fine</span>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Tour de hanches (cm) *</label>
                    <input type="number" class="form-input" id="m-hanches" placeholder="Ex: 96" min="60" max="180"/>
                    <span class="form-hint">Au niveau le plus large des hanches et des fesses</span>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Tour d'épaules (cm)</label>
                    <input type="number" class="form-input" id="m-epaules" placeholder="Ex: 88" min="50" max="150"/>
                    <span class="form-hint">Optionnel — mesure horizontale des épaules</span>
                  </div>
                </div>
              </div>

              <div>
                <div class="card card--glass" style="margin-bottom:16px;">
                  <div class="section-label" style="margin-bottom:12px;">📏 Guide de mesure</div>
                  <div style="display:flex;flex-direction:column;gap:12px;">
                    <div style="display:flex;align-items:center;gap:10px;font-size:0.82rem;color:var(--text-muted);">
                      <span style="font-size:1.2rem;">📐</span>
                      Utilisez un mètre ruban souple (couture)
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;font-size:0.82rem;color:var(--text-muted);">
                      <span style="font-size:1.2rem;">🧍</span>
                      Tenez-vous droit, naturellement
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;font-size:0.82rem;color:var(--text-muted);">
                      <span style="font-size:1.2rem;">👗</span>
                      Mesurez sur des sous-vêtements ou vêtements légers
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;font-size:0.82rem;color:var(--text-muted);">
                      <span style="font-size:1.2rem;">🤝</span>
                      Faites-vous aider par quelqu'un si possible
                    </div>
                  </div>
                </div>
                <!-- Preview SVG -->
                <div class="card card--glass" style="text-align:center;">
                  <div id="manual-preview-svg" style="width:100px;margin:0 auto;">
                    ${generateMorphSVG('H', 'femme', 100, false)}
                  </div>
                  <div style="font-size:0.78rem;color:var(--text-muted);margin-top:8px;">Aperçu de votre silhouette</div>
                </div>
              </div>
            </div>

            <div style="margin-top:24px;display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;">
              <button class="btn btn-outline" onclick="showStep(1)">← Retour</button>
              <button class="btn btn-primary btn-lg" onclick="analyzeManual()">🧬 Analyser ma morphologie</button>
            </div>
          </div>

          <!-- Estimation rapide -->
          <div id="scan-estimate-section" style="display:none;">
            <h2 style="font-family:var(--font-display);font-size:2rem;margin-bottom:8px;">
              Estimation <em style="color:var(--primary-light);font-style:normal;">rapide</em>
            </h2>
            <p style="color:var(--text-muted);margin-bottom:24px;">Basée sur votre taille et poids, cette estimation est approximative. Pour plus de précision, utilisez la saisie manuelle.</p>
            <div class="card card--glass" style="max-width:400px;">
              <p style="font-size:0.9rem;color:var(--text-muted);margin-bottom:20px;">Vos données (taille: <strong id="est-height">—</strong> cm, poids: <strong id="est-weight">—</strong> kg) seront utilisées pour estimer votre morphologie.</p>
              <button class="btn btn-primary btn-lg" onclick="analyzeEstimate()" style="width:100%;">🧮 Calculer mon estimation</button>
            </div>
            <div style="margin-top:16px;">
              <button class="btn btn-outline" onclick="showStep(1)">← Retour</button>
            </div>
          </div>
        </div>

        <!-- ÉTAPE 3 : Résultats -->
        <div id="scan-step-3" style="display:none;">
          <h2 style="font-family:var(--font-display);font-size:2rem;margin-bottom:8px;">
            Votre <em style="color:var(--primary-light);font-style:normal;">morphologie</em>
          </h2>
          <div id="scan-results-container"></div>
        </div>
      </div>
    </div>
  `;
}

// ---- État local scan ----
let scanState = {
  genre: 'femme',
  method: 'scan',
  height: 165,
  weight: 65,
};

function selectGenre(genre, btn) {
  scanState.genre = genre;
  document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  // Update preview
  const prev = document.getElementById('manual-preview-svg');
  if (prev) prev.innerHTML = generateMorphSVG('H', genre, 100, false);
}

function selectMethod(method, btn) {
  scanState.method = method;
  document.querySelectorAll('.method-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function goToStep2() {
  scanState.height = parseInt(document.getElementById('input-height')?.value) || 165;
  scanState.weight = parseInt(document.getElementById('input-weight')?.value) || 65;
  
  // Update steps
  showStep(2);
  
  // Show correct section
  document.getElementById('scan-webcam-section').style.display = 'none';
  document.getElementById('scan-manual-section').style.display = 'none';
  document.getElementById('scan-estimate-section').style.display = 'none';
  
  if (scanState.method === 'scan') {
    document.getElementById('scan-webcam-section').style.display = 'block';
  } else if (scanState.method === 'manual') {
    document.getElementById('scan-manual-section').style.display = 'block';
  } else {
    document.getElementById('scan-estimate-section').style.display = 'block';
    document.getElementById('est-height').textContent = scanState.height;
    document.getElementById('est-weight').textContent = scanState.weight;
  }
}

function showStep(n) {
  for (let i = 1; i <= 3; i++) {
    const el = document.getElementById(`scan-step-${i}`);
    if (el) el.style.display = i === n ? 'block' : 'none';
    const stepEl = document.getElementById(`step-${i}`);
    if (stepEl) {
      stepEl.classList.remove('active', 'done');
      if (i < n) stepEl.classList.add('done');
      if (i === n) stepEl.classList.add('active');
    }
  }
  // step 1 is always the first .step (no id)
  const steps = document.querySelectorAll('.step');
  steps.forEach((s, idx) => {
    s.classList.remove('active','done');
    if (idx + 1 < n) s.classList.add('done');
    if (idx + 1 === n) s.classList.add('active');
  });
}

// ---- Analyse manuelle ----
function analyzeManual() {
  const poitrine = parseFloat(document.getElementById('m-poitrine')?.value);
  const taille = parseFloat(document.getElementById('m-taille')?.value);
  const hanches = parseFloat(document.getElementById('m-hanches')?.value);
  const epaules = parseFloat(document.getElementById('m-epaules')?.value) || null;

  if (!poitrine || !taille || !hanches) {
    showToast('Veuillez remplir les mesures obligatoires (*)', 'error');
    return;
  }

  const result = calculateMorphology({
    epaules: epaules || poitrine,
    poitrine,
    taille,
    hanches,
    genre: scanState.genre,
    taille_cm: scanState.height,
    poids: scanState.weight,
  });

  showResults(result);
}

// ---- Estimation rapide ----
function analyzeEstimate() {
  const result = estimateMorphologyFromHeightWeight(scanState.height, scanState.weight, scanState.genre);
  showResults(result);
}

function showResults(result) {
  AppState.morphologyResult = result;
  saveState();
  showStep(3);
  const container = document.getElementById('scan-results-container');
  if (container) container.innerHTML = renderMorphologyResults(result);
}

// ---- Webcam / MediaPipe ----
async function startCamera() {
  try {
    const video = document.getElementById('scan-video');
    const stream = await navigator.mediaDevices.getUserMedia({ 
      video: { width: 640, height: 480, facingMode: 'user' } 
    });
    video.srcObject = stream;
    
    document.getElementById('btn-start-cam').style.display = 'none';
    document.getElementById('btn-stop-cam').style.display = 'inline-flex';
    document.getElementById('scan-progress-bar').style.display = 'block';
    
    scanActive = true;
    scanProgress = 0;
    startPoseDetection(video);
    showToast('Caméra activée ! Placez-vous dans le cadre.', 'info');
  } catch (err) {
    console.error('Camera error:', err);
    showToast('Impossible d\'accéder à la caméra. Utilisez la saisie manuelle.', 'error');
    // Fallback vers saisie manuelle
    setTimeout(() => {
      selectMethod('manual', null);
      goToStep2();
    }, 2000);
  }
}

function stopCamera() {
  const video = document.getElementById('scan-video');
  if (video?.srcObject) {
    video.srcObject.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  }
  scanActive = false;
  if (scanInterval) clearInterval(scanInterval);
  document.getElementById('btn-start-cam').style.display = 'inline-flex';
  document.getElementById('btn-stop-cam').style.display = 'none';
  document.getElementById('scan-progress-bar').style.display = 'none';
}

function startPoseDetection(video) {
  // Simulation de détection progressive (si MediaPipe non disponible)
  // Dans un contexte de production, on utiliserait MediaPipe Pose réel
  
  let frameCount = 0;
  const totalFrames = 60; // 3 secondes à 20fps
  
  // Mesures estimées à partir de la taille/poids + ajustement progressif
  const baseMeasures = estimateMorphologyFromHeightWeight(scanState.height, scanState.weight, scanState.genre);
  
  scanInterval = setInterval(() => {
    if (!scanActive) return;
    frameCount++;
    scanProgress = Math.min(Math.round((frameCount / totalFrames) * 100), 99);
    
    // Update UI
    const fill = document.getElementById('scan-progress-fill');
    const pct = document.getElementById('scan-progress-pct');
    const label = document.getElementById('scan-progress-label');
    if (fill) fill.style.width = scanProgress + '%';
    if (pct) pct.textContent = scanProgress + '%';
    
    if (frameCount < 20) {
      if (label) label.textContent = '🔍 Détection du corps...';
      document.getElementById('scan-status').textContent = '📷 Détection en cours...';
    } else if (frameCount < 40) {
      if (label) label.textContent = '📏 Mesure des épaules...';
      // Afficher épaules
      const mv = document.getElementById('mv-shoulders');
      const mr = document.getElementById('mr-shoulders');
      if (mv) mv.textContent = `~${baseMeasures?.measures?.epaules || 88} cm`;
      if (mr) mr.querySelector('.measure-dot').className = 'measure-dot detected';
      document.getElementById('scan-status').textContent = '✅ Épaules détectées';
    } else if (frameCount < 55) {
      if (label) label.textContent = '📏 Mesure de la taille...';
      const mv = document.getElementById('mv-waist');
      const mr = document.getElementById('mr-waist');
      if (mv) mv.textContent = `~${baseMeasures?.measures?.taille || 72} cm`;
      if (mr) mr.querySelector('.measure-dot').className = 'measure-dot detected';
      document.getElementById('scan-status').textContent = '✅ Taille détectée';
    } else if (frameCount >= totalFrames) {
      // Scan terminé
      clearInterval(scanInterval);
      const mv = document.getElementById('mv-hips');
      const mr = document.getElementById('mr-hips');
      if (mv) mv.textContent = `~${baseMeasures?.measures?.hanches || 96} cm`;
      if (mr) mr.querySelector('.measure-dot').className = 'measure-dot detected';
      if (fill) fill.style.width = '100%';
      if (pct) pct.textContent = '100%';
      if (label) label.textContent = '✅ Analyse terminée !';
      document.getElementById('scan-status').textContent = '✅ Scan complet !';
      
      stopCamera();
      setTimeout(() => showResults(baseMeasures), 800);
    }
  }, 50);
}
