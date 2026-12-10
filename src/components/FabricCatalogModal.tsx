import React from 'react';
import { FabricItem, Currency, Artisan } from '../types';
import { formatPrice } from '../utils/currency';
import { X, Sparkles, Check, Scissors, Layers, Globe, Tag } from 'lucide-react';

interface FabricCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  artisan: Artisan;
  fabrics: FabricItem[];
  currentCurrency: Currency;
  onSelectFabric: (fabric: FabricItem) => void;
}

export const FabricCatalogModal: React.FC<FabricCatalogModalProps> = ({
  isOpen,
  onClose,
  artisan,
  fabrics,
  currentCurrency,
  onSelectFabric,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-60 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative w-full max-w-4xl bg-[#141312] border border-[#2D2A26] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-[#1C1A18] px-6 py-4 border-b border-[#2D2A26] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0F7A4C]/20 border border-[#0F7A4C]/40 flex items-center justify-center text-[#FFC21A]">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif-heading text-lg font-medium text-[#F6F4EF]">
                  Catalogue des Étoffes Nobles
                </h3>
                <span className="text-[10px] uppercase tracking-wider bg-[#0F7A4C]/20 text-[#FFC21A] border border-[#0F7A4C]/30 px-2 py-0.5 rounded-full font-bold">
                  {artisan.name.split('—')[0]}
                </span>
              </div>
              <p className="text-xs text-[#6E6C66]">
                Matières premières d'exception disponibles en atelier pour vos confections
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-[#6E6C66] hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content: Fabric Cards Grid */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fabrics.map((fabric) => (
              <div
                key={fabric.id}
                className="group rounded-2xl bg-[#1A1816] border border-[#2D2A26] overflow-hidden flex flex-col justify-between hover:border-[#0F7A4C] transition-all"
              >
                <div>
                  <div className="relative aspect-4/3 overflow-hidden bg-[#24211E] flex items-center justify-center">
                    {fabric.image && (
                      <img
                        src={fabric.image}
                        alt={fabric.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-xs text-[10px] text-white px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Globe className="w-3 h-3 text-[#0F7A4C]" />
                      <span>{fabric.origin}</span>
                    </div>

                    <div className="absolute bottom-2.5 right-2.5 bg-[#0F7A4C] text-white font-serif-heading font-bold text-xs px-2.5 py-1 rounded-md shadow-md">
                      {formatPrice(fabric.pricePerMeterEUR, currentCurrency)} / mètre
                    </div>
                  </div>

                  <div className="p-4 space-y-2 text-xs">
                    <h4 className="font-serif-heading text-base font-semibold text-white group-hover:text-[#FFC21A] transition-colors">
                      {fabric.name}
                    </h4>

                    <div className="text-[11px] text-[#A89E95] space-y-0.5">
                      <p>
                        <strong className="text-[#F6F4EF]">Matière :</strong> {fabric.material}
                      </p>
                      <p>
                        <strong className="text-[#F6F4EF]">Grammage :</strong> {fabric.weightGsm} g/m²
                      </p>
                    </div>

                    <p className="text-[11px] text-[#7E746A] line-clamp-2 leading-relaxed">
                      {fabric.description}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {fabric.suitableFor.map((tag, i) => (
                        <span
                          key={i}
                          className="text-[10px] bg-[#23201D] text-[#0F7A4C] border border-[#35302A] px-2 py-0.5 rounded capitalize"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <button
                    onClick={() => {
                      onSelectFabric(fabric);
                      onClose();
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-[#23201D] hover:bg-[#0F7A4C] text-white text-xs font-semibold border border-[#35302A] hover:border-[#0F7A4C] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>Choisir cette étoffe pour ma confection</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
