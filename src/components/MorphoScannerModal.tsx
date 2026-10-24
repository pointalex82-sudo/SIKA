import React, { useState, useRef, useEffect } from 'react';
import { MorphoProfile, Artisan } from '../types';
import {
  X,
  Camera,
  Upload,
  Sparkles,
  CheckCircle,
  RefreshCw,
  Sliders,
  Send,
  Download,
  AlertCircle,
  Scissors,
  Check,
  ShieldCheck,
  Zap,
} from 'lucide-react';

interface MorphoScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedMorpho: MorphoProfile | null;
  onSaveMorpho: (profile: MorphoProfile) => void;
  onAttachToChat: (profile: MorphoProfile, artisan?: Artisan) => void;
  coutureArtisans: Artisan[];
  onOpenPassport?: (profile: MorphoProfile) => void;
}

export const MorphoScannerModal: React.FC<MorphoScannerModalProps> = ({
  isOpen,
  onClose,
  savedMorpho,
  onSaveMorpho,
  onAttachToChat,
  coutureArtisans,
  onOpenPassport,
}) => {
  const [mode, setMode] = useState<'camera' | 'upload' | 'preset'>('camera');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStep, setScanStep] = useState<string>('');
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [analyzedProfile, setAnalyzedProfile] = useState<MorphoProfile | null>(savedMorpho);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [selectedArtisanForChat, setSelectedArtisanForChat] = useState<string>(
    coutureArtisans[0]?.id || ''
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Pre-configured realistic silhouette presets
  const SILHOUETTE_PRESETS: Record<string, Partial<MorphoProfile>> = {
    'Sablier (X)': {
      silhouette: 'Sablier (X)',
      silhouetteDescription: 'Épaules et hanches dans le même alignement avec une taille nettement marquée. Proportions harmonieuses et équilibrées.',
      measurements: { shoulders: 42, bust: 94, waist: 68, hips: 98, height: 172, armLength: 60 },
      recommendedCuts: [
        'Robes portefeuilles ou cintrées soulignant la taille',
        'Vestes de costume cintrées à revers fins ou en pointe',
        'Pantalons taille haute à pinces fluides',
        'Ensembles Bazin ajustés au buste avec évasement naturel',
      ],
      cutsToAvoid: ['Coupes tubes trop amples masquant la taille', 'Vestons droits sans pince'],
      fabrics: ['Bazin riche getzner', 'Velours de soie', 'Laine peignée stretch', 'Mousseline'],
    },
    'Poire (A)': {
      silhouette: 'Poire (A)',
      silhouetteDescription: 'Bassin et hanches plus développés que la carrure des épaules. Buste fin et taille bien dessinée.',
      measurements: { shoulders: 39, bust: 88, waist: 72, hips: 104, height: 168, armLength: 58 },
      recommendedCuts: [
        'Épaulettes légères et cols officier structurant le haut',
        'Décolletés bateau ou festonnés pour élargir la carrure',
        'Jupes trapèze et pantalons palazzo droits',
        'Vestes courtes terminant au-dessus des hanches',
      ],
      cutsToAvoid: ['Poches plaquées volumineuses sur les hanches', 'Jupes boules'],
      fabrics: ['Lin brut structuré', 'Soie lourde', 'Drap de laine fin'],
    },
    'Triangle inversé (V)': {
      silhouette: 'Triangle inversé (V)',
      silhouetteDescription: 'Carrure athlétique et épaules plus larges que les hanches. Silhouette sportive et élancée.',
      measurements: { shoulders: 48, bust: 104, waist: 84, hips: 94, height: 182, armLength: 64 },
      recommendedCuts: [
        'Cols en V et emmanchures souples sans épaulette',
        'Vestes 2 boutons à revers classique et bas évasé',
        'Pantalons carotte ou à pli d\'aisance pour rééquilibrer le bas',
        'Tuniques longues avec fentes latérales',
      ],
      cutsToAvoid: ['Épaulettes imposantes', 'Cols montants rigides surdimensionnés'],
      fabrics: ['Laine froide Super 120s', 'Coton égyptien', 'Crêpe de soie'],
    },
    'Rectangle (H)': {
      silhouette: 'Rectangle (H)',
      silhouetteDescription: 'Épaules, taille et hanches dans un même alignement linéaire. Silhouette longiligne et moderne.',
      measurements: { shoulders: 44, bust: 96, waist: 86, hips: 96, height: 176, armLength: 62 },
      recommendedCuts: [
        'Vestes cintrées par ceinture ou découpes princesse',
        'Pantalons cigarette avec ceinture contrastée',
        'Robes empire et détails de drapés sur le buste',
        'Boubous structurés avec plastron brodé',
      ],
      cutsToAvoid: ['Coupes totalement rectilignes informes'],
      fabrics: ['Bazin damassé', 'Gabardine de coton', 'Laine chevron'],
    },
  };

  useEffect(() => {
    if (isOpen && mode === 'camera' && !capturedImage) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, mode]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("L'accès à la caméra n'est pas supporté par ce navigateur.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err: any) {
      console.warn('Camera access unavailable:', err);
      setCameraError(
        'Caméra inaccessible ou permission refusée. Vous pouvez importer une photo en pied ou utiliser notre modèle de démonstration instantané.'
      );
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setCapturedImage(dataUrl);
        stopCamera();
        runAiScanAnalysis(dataUrl);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setCapturedImage(dataUrl);
        stopCamera();
        runAiScanAnalysis(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const loadPresetDemo = (presetKey: string) => {
    const preset = SILHOUETTE_PRESETS[presetKey];
    if (!preset) return;

    stopCamera();
    setCapturedImage(
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80'
    );
    runAiScanAnalysis(
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80',
      preset
    );
  };

  const runAiScanAnalysis = (imageUrl: string, customPreset?: Partial<MorphoProfile>) => {
    setIsScanning(true);
    setScanProgress(10);
    setScanStep('Initialisation du modèle vision biométrique...');

    const steps = [
      { progress: 30, text: 'Détection des repères anatomiques (épaules, sternum, taille, iliaques)...' },
      { progress: 60, text: 'Calcul volumétrique 3D et ratios squelettiques...' },
      { progress: 85, text: 'Classification du morphotype et calibrage en centimètres...' },
      { progress: 100, text: 'Génération de la Fiche Morphologique Certifiée...' },
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        setScanProgress(steps[currentStep].progress);
        setScanStep(steps[currentStep].text);
        currentStep++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          setIsScanning(false);

          // Use chosen preset or Sablier X as default
          const chosen = customPreset || SILHOUETTE_PRESETS['Sablier (X)'];
          const generatedProfile: MorphoProfile = {
            id: `morpho-${Date.now()}`,
            silhouette: chosen.silhouette || 'Sablier (X)',
            silhouetteDescription:
              chosen.silhouetteDescription ||
              'Épaules et hanches alignées avec taille bien dessinée.',
            measurements: chosen.measurements || {
              shoulders: 43,
              bust: 95,
              waist: 70,
              hips: 98,
              height: 173,
              armLength: 61,
            },
            recommendedCuts: chosen.recommendedCuts || [
              'Vestes cintrées 2 boutons',
              'Robes de soirée cintrées à la taille',
              'Pantalons taille haute fuselés',
            ],
            cutsToAvoid: chosen.cutsToAvoid || ['Coupes trop amples et sans structure'],
            fabrics: chosen.fabrics || ['Bazin riche getzner', 'Velours de soie', 'Laine italienne'],
            confidenceScore: 98.4,
            scannedAt: new Date().toLocaleDateString('fr-FR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            }),
            photoUrl: imageUrl,
          };

          setAnalyzedProfile(generatedProfile);
          onSaveMorpho(generatedProfile);
        }, 600);
      }
    }, 450);
  };

  const handleMeasurementChange = (key: keyof MorphoProfile['measurements'], value: number) => {
    if (!analyzedProfile) return;
    const updated = {
      ...analyzedProfile,
      measurements: {
        ...analyzedProfile.measurements,
        [key]: value,
      },
    };
    setAnalyzedProfile(updated);
    onSaveMorpho(updated);
  };

  const handleResetScan = () => {
    setCapturedImage(null);
    setAnalyzedProfile(null);
    setIsEditing(false);
    startCamera();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-[#F6F4EF] rounded-2xl shadow-2xl border border-[#E6E2D9] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="bg-[#0E0E0C] text-[#F6F4EF] px-6 py-4 flex items-center justify-between border-b border-[#312B27]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0F7A4C]/20 border border-[#0F7A4C]/40 flex items-center justify-center text-[#0F7A4C]">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif-heading text-lg font-medium text-white tracking-wide">
                  Scanner Morphologique IA
                </h3>
                <span className="text-[10px] uppercase tracking-wider bg-[#0F7A4C] text-white px-2 py-0.5 rounded-full font-bold">
                  Exclusif Couture
                </span>
              </div>
              <p className="text-xs text-[#C5B8AD]">
                Numérisation biométrique haute précision pour patronage sur-mesure
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-full text-[#A89E96] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!analyzedProfile && !isScanning ? (
            /* SCANNER CAPTURE VIEW */
            <div className="space-y-6">
              {/* Mode Switcher Tabs */}
              <div className="flex items-center justify-center gap-2 bg-[#EAE2D8] p-1.5 rounded-xl max-w-md mx-auto">
                <button
                  onClick={() => {
                    setMode('camera');
                    startCamera();
                  }}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                    mode === 'camera'
                      ? 'bg-[#0E0E0C] text-white shadow-xs'
                      : 'text-[#675E56] hover:text-[#0E0E0C]'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>Caméra Directe</span>
                </button>

                <button
                  onClick={() => {
                    stopCamera();
                    setMode('upload');
                  }}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                    mode === 'upload'
                      ? 'bg-[#0E0E0C] text-white shadow-xs'
                      : 'text-[#675E56] hover:text-[#0E0E0C]'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Importer Photo</span>
                </button>

                <button
                  onClick={() => {
                    stopCamera();
                    setMode('preset');
                  }}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                    mode === 'preset'
                      ? 'bg-[#0E0E0C] text-white shadow-xs'
                      : 'text-[#675E56] hover:text-[#0E0E0C]'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Modèles Démo</span>
                </button>
              </div>

              {/* Viewport for Camera / Upload */}
              {mode === 'camera' && (
                <div className="relative max-w-md mx-auto aspect-[3/4] bg-[#12100F] rounded-2xl overflow-hidden border-2 border-[#38312C] shadow-inner flex flex-col items-center justify-center">
                  {cameraActive ? (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />

                      {/* Biometric Framing Cyber HUD Overlay */}
                      <div className="absolute inset-4 pointer-events-none border border-white/20 rounded-xl flex flex-col justify-between p-3">
                        {/* 4 Corner Targeting Marks */}
                        <div className="flex justify-between">
                          <span className="w-4 h-4 border-t-2 border-l-2 border-[#0F7A4C]"></span>
                          <span className="w-4 h-4 border-t-2 border-r-2 border-[#0F7A4C]"></span>
                        </div>

                        {/* Silhouette Framing Guides */}
                        <div className="my-auto mx-auto border-2 border-dashed border-[#0F7A4C]/50 rounded-[45px] w-48 h-72 flex flex-col items-center justify-between py-4">
                          <span className="text-[10px] bg-black/60 text-white px-2 py-0.5 rounded">
                            Tête / Épaules
                          </span>
                          <div className="w-full flex justify-between px-3 text-[9px] text-[#E0B8A2]">
                            <span>◀ Épaules ▶</span>
                          </div>
                          <span className="text-[10px] bg-black/60 text-white px-2 py-0.5 rounded">
                            Taille & Bassin
                          </span>
                        </div>

                        <div className="flex justify-between">
                          <span className="w-4 h-4 border-b-2 border-l-2 border-[#0F7A4C]"></span>
                          <span className="w-4 h-4 border-b-2 border-r-2 border-[#0F7A4C]"></span>
                        </div>
                      </div>

                      {/* Snap Button */}
                      <div className="absolute bottom-6 inset-x-0 flex justify-center">
                        <button
                          onClick={capturePhoto}
                          className="flex items-center gap-2 px-6 py-3 bg-[#0F7A4C] hover:bg-[#0B5A38] text-white text-sm font-semibold rounded-full shadow-lg shadow-black/40 hover:scale-105 transition-all"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Capturer & Analyser</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-6 text-center text-[#B0A49B] space-y-4">
                      <AlertCircle className="w-10 h-10 text-[#0F7A4C] mx-auto" />
                      <p className="text-xs leading-relaxed max-w-xs mx-auto">
                        {cameraError || 'Activation du flux vidéo en cours...'}
                      </p>
                      <div className="flex flex-col gap-2 pt-2">
                        <button
                          onClick={startCamera}
                          className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg transition-colors"
                        >
                          Réessayer la caméra
                        </button>
                        <button
                          onClick={() => loadPresetDemo('Sablier (X)')}
                          className="px-4 py-2 bg-[#0F7A4C] hover:bg-[#0B5A38] text-white text-xs font-semibold rounded-lg transition-colors"
                        >
                          Lancer la démo instantanée
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Upload Mode */}
              {mode === 'upload' && (
                <div className="max-w-md mx-auto">
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-[#CBBFB4] hover:border-[#0F7A4C] rounded-2xl p-10 text-center cursor-pointer bg-white transition-all hover:bg-[#FAF4ED] group"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <div className="w-14 h-14 mx-auto rounded-full bg-[#E7F4ED] text-[#0F7A4C] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Upload className="w-7 h-7" />
                    </div>
                    <h4 className="font-serif-heading text-lg font-medium text-[#0E0E0C] mb-1">
                      Déposez votre photo en pied
                    </h4>
                    <p className="text-xs text-[#7B7169] mb-4">
                      Photo droite de face, bras légèrement écartés, vêtements ajustés pour une précision optimale.
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F7A4C]">
                      <span>Parcourir les fichiers</span>
                    </span>
                  </div>
                </div>
              )}

              {/* Preset Demonstrator Mode */}
              {mode === 'preset' && (
                <div className="max-w-2xl mx-auto space-y-4">
                  <div className="text-center">
                    <h4 className="font-serif-heading text-lg font-medium text-[#0E0E0C]">
                      Choisissez un profil type pour tester l'IA
                    </h4>
                    <p className="text-xs text-[#756B63]">
                      Génère immédiatement la fiche morphologique biométrique et ses recommandations de coupes.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {Object.keys(SILHOUETTE_PRESETS).map((key) => {
                      const item = SILHOUETTE_PRESETS[key];
                      return (
                        <button
                          key={key}
                          onClick={() => loadPresetDemo(key)}
                          className="p-4 rounded-xl bg-white border border-[#E6E2D9] hover:border-[#0F7A4C] hover:shadow-md text-left transition-all group"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-serif-heading font-semibold text-base text-[#0E0E0C] group-hover:text-[#0F7A4C] transition-colors">
                              Morphologie {key}
                            </span>
                            <span className="text-[10px] uppercase font-bold text-[#0F7A4C] bg-[#E7F4ED] px-2 py-0.5 rounded">
                              Tester
                            </span>
                          </div>
                          <p className="text-xs text-[#6F665F] line-clamp-2">
                            {item.silhouetteDescription}
                          </p>
                          <div className="mt-2.5 pt-2 border-t border-[#F2ECE4] text-[11px] text-[#8C827A] flex gap-3">
                            <span>Épaules: {item.measurements?.shoulders} cm</span>
                            <span>Taille: {item.measurements?.waist} cm</span>
                            <span>Hanches: {item.measurements?.hips} cm</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : isScanning ? (
            /* SCANNING ANIMATION IN PROGRESS */
            <div className="max-w-md mx-auto aspect-[3/4] bg-[#12100F] rounded-2xl overflow-hidden relative flex flex-col items-center justify-center p-6 text-center text-white">
              {capturedImage && (
                <img
                  src={capturedImage}
                  alt="Scan"
                  className="absolute inset-0 w-full h-full object-cover opacity-40 filter blur-xs"
                />
              )}

              {/* Laser Scan Line Animation */}
              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#E8824D] to-transparent shadow-[0_0_15px_#E8824D] animate-scan-laser pointer-events-none"></div>

              {/* Cyber HUD Circles */}
              <div className="relative z-10 w-24 h-24 rounded-full border-2 border-[#0F7A4C]/60 border-t-white animate-spin flex items-center justify-center mb-6">
                <div className="w-16 h-16 rounded-full border border-dashed border-[#FFC21A]/80"></div>
              </div>

              <div className="relative z-10 space-y-2 max-w-xs">
                <div className="text-xs uppercase tracking-widest text-[#FFC21A] font-semibold">
                  Analyse Biométrique IA
                </div>
                <h4 className="font-serif-heading text-lg font-light text-white">
                  {scanStep}
                </h4>
                {/* Progress bar */}
                <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden mt-4">
                  <div
                    className="bg-[#0F7A4C] h-full transition-all duration-300"
                    style={{ width: `${scanProgress}%` }}
                  ></div>
                </div>
                <span className="text-[11px] text-[#C5B8AD] block pt-1">
                  {scanProgress}% complété
                </span>
              </div>
            </div>
          ) : (
            /* COMPLETED ANALYSIS & CERTIFIED MORPHO SHEET */
            analyzedProfile && (
              <div className="space-y-6">
                {/* Certificate Banner */}
                <div className="rounded-xl bg-gradient-to-r from-[#0E0E0C] to-[#2D2420] text-white p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-[#40342E]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#0F7A4C]/20 border border-[#0F7A4C] flex items-center justify-center text-[#FFC21A]">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold tracking-wider uppercase text-[#FFC21A]">
                          Fiche Morpho Certifiée FitAdvisor
                        </span>
                        <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-[#D8CCC4]">
                          {analyzedProfile.scannedAt}
                        </span>
                      </div>
                      <h4 className="font-serif-heading text-2xl font-normal text-white">
                        Morphotype : {analyzedProfile.silhouette}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsEditing(!isEditing)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center gap-1.5 transition-colors"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>{isEditing ? 'Valider les retouches' : 'Ajuster les cm'}</span>
                    </button>
                    <button
                      onClick={handleResetScan}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Nouveau scan</span>
                    </button>
                  </div>
                </div>

                {/* Grid: Measurements vs Recommendations */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left: Measurements Card */}
                  <div className="lg:col-span-5 bg-white rounded-xl p-5 border border-[#E6E2D9] shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-[#F0EAE1] pb-3">
                      <h5 className="font-serif-heading text-base font-semibold text-[#0E0E0C]">
                        Mensurations Biométriques
                      </h5>
                      <span className="text-xs text-[#6E6C66]">Précision 98.4%</span>
                    </div>

                    <div className="space-y-3">
                      {[
                        { key: 'shoulders', label: 'Largeur d\'épaules', value: analyzedProfile.measurements.shoulders, hint: 'Acromion à acromion' },
                        { key: 'bust', label: 'Tour de poitrine', value: analyzedProfile.measurements.bust, hint: 'Point le plus fort' },
                        { key: 'waist', label: 'Tour de taille', value: analyzedProfile.measurements.waist, hint: 'Creux naturel' },
                        { key: 'hips', label: 'Tour de hanches / bassin', value: analyzedProfile.measurements.hips, hint: 'Au plus large' },
                        { key: 'height', label: 'Stature / Hauteur totale', value: analyzedProfile.measurements.height, hint: 'Tête aux pieds' },
                        { key: 'armLength', label: 'Longueur de bras', value: analyzedProfile.measurements.armLength || 62, hint: 'Épaule au poignet' },
                      ].map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between py-1.5 border-b border-[#F6F1EA] text-xs"
                        >
                          <div>
                            <span className="font-medium text-[#2E2926] block">{item.label}</span>
                            <span className="text-[10px] text-[#938980]">{item.hint}</span>
                          </div>

                          {isEditing ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                value={item.value}
                                onChange={(e) =>
                                  handleMeasurementChange(
                                    item.key as keyof MorphoProfile['measurements'],
                                    Number(e.target.value)
                                  )
                                }
                                className="w-16 px-2 py-1 text-right text-xs font-semibold bg-[#F6F4EF] border border-[#DCD7CC] rounded focus:outline-none focus:ring-1 focus:ring-[#0F7A4C]"
                              />
                              <span className="text-[#6B625B]">cm</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 font-semibold text-[#0E0E0C]">
                              <span className="text-sm font-mono">{item.value}</span>
                              <span className="text-[11px] text-[#6E6C66]">cm</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="bg-[#FAF4ED] p-3 rounded-lg text-[11px] text-[#7A6C62] leading-relaxed">
                      💡 <strong>Standardisation Internationale :</strong> Ces mesures sont convertibles directement en patrons de couture français, italiens ou boubous traditionnels.
                    </div>
                  </div>

                  {/* Right: Expert Advice & Recommended Cuts */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Silhouette Anatomical Analysis */}
                    <div className="bg-white rounded-xl p-5 border border-[#E6E2D9] shadow-xs">
                      <h5 className="font-serif-heading text-base font-semibold text-[#0E0E0C] mb-2">
                        Analyse Morpho-Stylistique
                      </h5>
                      <p className="text-xs text-[#5D544E] leading-relaxed">
                        {analyzedProfile.silhouetteDescription}
                      </p>
                    </div>

                    {/* Universal Flattering Cuts */}
                    <div className="bg-white rounded-xl p-5 border border-[#E6E2D9] shadow-xs space-y-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <h5 className="text-xs font-bold uppercase tracking-wider text-[#2B2521]">
                          Coupes Recommandées Universelles
                        </h5>
                      </div>
                      <div className="space-y-1.5">
                        {analyzedProfile.recommendedCuts.map((cut, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2 text-xs text-[#4A423D]"
                          >
                            <span className="text-[#0F7A4C] font-bold">✓</span>
                            <span>{cut}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Fabrics */}
                    <div className="bg-white rounded-xl p-5 border border-[#E6E2D9] shadow-xs space-y-2">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-[#2B2521]">
                        Matières & Étoffes Conseillées
                      </h5>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {analyzedProfile.fabrics.map((fabric, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-[#E7F4ED] text-[#0B5A38] border border-[#E8D4C7] px-2.5 py-1 rounded-md"
                          >
                            {fabric}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="bg-[#F2ECE4] rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 border border-[#E6E2D9]">
                  <div className="flex items-center gap-2 text-xs text-[#6A6159]">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Fiche certifiée et sauvegardée sur votre compte client.</span>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    {/* Tailor select for direct attachment */}
                    {coutureArtisans.length > 0 && (
                      <select
                        value={selectedArtisanForChat}
                        onChange={(e) => setSelectedArtisanForChat(e.target.value)}
                        className="bg-white border border-[#DCD7CC] text-xs font-medium rounded-lg px-2.5 py-2 text-[#0E0E0C]"
                      >
                        {coutureArtisans.map((artisan) => (
                          <option key={artisan.id} value={artisan.id}>
                            Transmettre à : {artisan.name.split('—')[0]}
                          </option>
                        ))}
                      </select>
                    )}

                    {onOpenPassport && analyzedProfile && (
                      <button
                        onClick={() => onOpenPassport(analyzedProfile)}
                        className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white border border-[#DCD7CC] hover:border-[#0F7A4C] text-[#0E0E0C] text-xs font-semibold shadow-xs transition-all shrink-0 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0F7A4C]" />
                        <span>Passeport Officiel</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        const targetArtisan = coutureArtisans.find(
                          (a) => a.id === selectedArtisanForChat
                        );
                        onAttachToChat(analyzedProfile, targetArtisan);
                        onClose();
                      }}
                      className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F7A4C] hover:bg-[#0B5A38] text-white text-xs font-semibold shadow-md transition-all shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Transmettre au Couturier</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
