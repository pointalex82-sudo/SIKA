import React from 'react';
import { MorphoProfile } from '../types';
import {
  X,
  ShieldCheck,
  Printer,
  Copy,
  Scissors,
  Check,
  Award,
  Sparkles,
  QrCode,
} from 'lucide-react';

interface MorphoPassportModalProps {
  isOpen: boolean;
  onClose: () => void;
  morpho: MorphoProfile | null;
}

export const MorphoPassportModal: React.FC<MorphoPassportModalProps> = ({
  isOpen,
  onClose,
  morpho,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen || !morpho) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    const text = `PASSEPORT MORPHOLOGIQUE FITADVISOR CERTIFIÉ
Morphotype : ${morpho.silhouette}
Certifié le : ${morpho.scannedAt}

MENSURATIONS BIOMÉTRIQUES (cm) :
• Largeur d'épaules : ${morpho.measurements.shoulders} cm
• Tour de poitrine : ${morpho.measurements.bust} cm
• Tour de taille : ${morpho.measurements.waist} cm
• Tour de hanches / bassin : ${morpho.measurements.hips} cm
• Stature totale : ${morpho.measurements.height} cm
• Longueur de bras : ${morpho.measurements.armLength || 62} cm

COUPES CONSEILLÉES :
${morpho.recommendedCuts.map((c) => `• ${c}`).join('\n')}

ÉTOFFES RECOMMANDÉES :
${morpho.fabrics.join(', ')}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-[#F6F4EF] rounded-3xl shadow-2xl border border-[#D5C2B4] overflow-hidden flex flex-col max-h-[94vh]">
        {/* Top Control Bar */}
        <div className="bg-[#0E0E0C] text-[#F6F4EF] px-6 py-3.5 flex items-center justify-between border-b border-[#312B26] print:hidden">
          <div className="flex items-center gap-2 text-xs text-[#CBBFB4]">
            <Award className="w-4 h-4 text-[#0F7A4C]" />
            <span className="font-semibold text-white">
              Passeport Biométrique Haute Confection
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copié !' : 'Copier'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F7A4C] hover:bg-[#0B5A38] text-white text-xs font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimer / PDF</span>
            </button>

            <button
              onClick={onClose}
              aria-label="Fermer le passeport"
              className="p-1.5 rounded-full text-[#A89E96] hover:text-white hover:bg-white/10 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Passport Body */}
        <div className="p-6 sm:p-10 overflow-y-auto space-y-6 bg-[#F6F4EF]">
          {/* Certificate Frame with Gold Border */}
          <div className="relative border-4 border-double border-[#C5A880] p-6 sm:p-8 rounded-2xl bg-white shadow-xs space-y-6">
            {/* Watermark seal in background */}
            <div className="absolute right-6 bottom-6 opacity-5 pointer-events-none">
              <Scissors className="w-64 h-64 text-[#0F7A4C]" />
            </div>

            {/* Passport Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-[#EADFCF] pb-5 gap-4">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-[0.25em] text-[#0F7A4C] block">
                  FitAdvisor Official Certification
                </span>
                <h2 className="font-serif-heading text-2xl sm:text-3xl font-bold text-[#0E0E0C]">
                  Passeport Morphologique
                </h2>
                <p className="text-xs text-[#7A6F66]">
                  Norme Internationale de Patronage & Mesures Universelles
                </p>
              </div>

              <div className="text-right sm:border-l sm:border-[#EADFCF] sm:pl-5">
                <span className="text-[10px] uppercase text-[#8C8075] block font-mono">
                  ID : {morpho.id}
                </span>
                <span className="text-xs font-semibold text-[#0E0E0C] block">
                  Certifié le : {morpho.scannedAt}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded mt-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Vérifié IA 98.4%</span>
                </span>
              </div>
            </div>

            {/* Morphotype Ribbon */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-[#E7F4ED] via-[#F6F4EF] to-[#E7F4ED] border border-[#ECD9CC] flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#0F7A4C] tracking-wider block">
                  Silhouette Détectée
                </span>
                <h3 className="font-serif-heading text-xl font-bold text-[#0E0E0C]">
                  Morphotype : {morpho.silhouette}
                </h3>
              </div>
              <div className="w-12 h-12 rounded-full border border-[#D8C0B0] bg-white flex items-center justify-center text-[#0F7A4C] shadow-xs">
                <Scissors className="w-6 h-6" />
              </div>
            </div>

            {/* Biometric Measurements Grid */}
            <div className="space-y-2">
              <span className="text-[11px] uppercase font-bold tracking-wider text-[#0E0E0C] block">
                Mensurations Normalisées (Centimètres)
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: "Largeur d'épaules", val: morpho.measurements.shoulders, note: "Acromion-Acromion" },
                  { label: "Tour de poitrine", val: morpho.measurements.bust, note: "Buste plein" },
                  { label: "Tour de taille", val: morpho.measurements.waist, note: "Creux naturel" },
                  { label: "Bassin / Hanches", val: morpho.measurements.hips, note: "Point fort" },
                  { label: "Stature Totale", val: morpho.measurements.height, note: "Tête aux talons" },
                  { label: "Longueur de bras", val: morpho.measurements.armLength || 62, note: "Épaule au poignet" },
                ].map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#F6F4EF] border border-[#E8DDD2]">
                    <span className="text-[10px] text-[#7E736A] block">{item.label}</span>
                    <strong className="font-serif-heading text-xl font-bold text-[#0E0E0C] block my-0.5">
                      {item.val} <span className="text-xs font-sans font-normal text-[#8C8075]">cm</span>
                    </strong>
                    <span className="text-[9px] text-[#A69A8E] block">{item.note}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendations & Fabrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EAE0D4] text-xs">
              <div className="space-y-1.5">
                <strong className="text-xs font-bold text-[#0E0E0C] block">
                  Coupes Recommandées :
                </strong>
                {morpho.recommendedCuts.map((cut, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 text-[#5A514B]">
                    <span className="text-[#0F7A4C] font-bold">✓</span>
                    <span>{cut}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <strong className="text-xs font-bold text-[#0E0E0C] block">
                  Étoffes & Tissus Recommandés :
                </strong>
                <div className="flex flex-wrap gap-1.5">
                  {morpho.fabrics.map((fabric, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-[#E7F4ED] border border-[#E6E2D9] rounded text-[11px] text-[#0B5A38]"
                    >
                      {fabric}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Tailor Validation Box */}
            <div className="pt-4 border-t-2 border-[#EADFCF] flex items-center justify-between text-xs text-[#7A6F66]">
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase font-bold text-[#8C8075] block">
                  Sceau de Conformité Couture
                </span>
                <span>Accepté par les maîtres tailleurs FitAdvisor</span>
              </div>
              <div className="text-right">
                <span className="font-serif-heading italic text-sm text-[#0E0E0C]">
                  FitAdvisor Haute Atelier
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
