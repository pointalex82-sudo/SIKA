import React, { useEffect, useState } from 'react';
import { Artisan, ClientAccount, ServiceItem, Currency, MorphoProfile, OrderCRM } from '../types';
import { formatPrice } from '../utils/currency';
import {
  X,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  CheckCircle2,
  Phone,
  Scissors,
  Sparkles,
  ShieldCheck,
  Send,
  Home,
  Building,
} from 'lucide-react';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  artisan: Artisan | null;
  selectedService: ServiceItem | null;
  currentCurrency: Currency;
  savedMorpho: MorphoProfile | null;
  clientAccount?: ClientAccount | null;
  onConfirmBooking: (order: OrderCRM) => void;
  onOpenWhatsApp: (artisan: Artisan, message: string) => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  artisan,
  selectedService,
  currentCurrency,
  savedMorpho,
  clientAccount,
  onConfirmBooking,
  onOpenWhatsApp,
}) => {
  const today = new Date();
  const availableDates = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(today.getDate() + i + 1);
    return {
      raw: d.toISOString().split('T')[0],
      dayName: d.toLocaleDateString('fr-FR', { weekday: 'short' }),
      dayNumber: d.getDate(),
      month: d.toLocaleDateString('fr-FR', { month: 'short' }),
      full: d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
    };
  });

  const availableSlots = ['09:30', '11:00', '14:00', '15:30', '17:00', '18:30'];

  const [selectedDate, setSelectedDate] = useState<string>(availableDates[0].full);
  const [selectedSlot, setSelectedSlot] = useState<string>(availableSlots[1]);
  const [locationType, setLocationType] = useState<'atelier' | 'domicile'>('atelier');
  const [clientName, setClientName] = useState<string>(
    clientAccount ? `${clientAccount.firstName} ${clientAccount.lastName}`.trim() : 'Membre SIKA'
  );
  const [clientPhone, setClientPhone] = useState<string>(clientAccount?.phone || '+228 90 00 00 00');
  const [notes, setNotes] = useState<string>('');
  const [attachMorpho, setAttachMorpho] = useState<boolean>(true);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [createdOrderId, setCreatedOrderId] = useState<string>('');

  useEffect(() => {
    if (clientAccount) {
      setClientName(`${clientAccount.firstName} ${clientAccount.lastName}`.trim() || 'Membre SIKA');
      if (clientAccount.phone) setClientPhone(clientAccount.phone);
    }
  }, [clientAccount, isOpen]);

  if (!isOpen || !artisan || !selectedService) return null;

  const isCouture = artisan.category === 'couture';

  const homeFeeEUR = locationType === 'domicile' ? 25 : 0;
  const totalPriceEUR = selectedService.priceEUR + homeFeeEUR;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const orderId = `RDV-${Math.floor(1000 + Math.random() * 9000)}`;
    setCreatedOrderId(orderId);

    const newOrder: OrderCRM = {
      id: orderId,
      clientName: clientName.trim() || 'Client Invité',
      clientPhone: clientPhone.trim() || '+33 6 00 00 00 00',
      clientAvatar: '',
      serviceName: `${selectedService.name} (${locationType === 'domicile' ? 'À Domicile' : 'Atelier'})`,
      category: artisan.category,
      date: new Date().toLocaleDateString('fr-FR'),
      deliveryDate: `${selectedDate} à ${selectedSlot}`,
      amountEUR: totalPriceEUR,
      status: 'en_confection',
      notes: notes
        ? `${notes} · RDV: ${selectedDate} à ${selectedSlot} (${locationType})`
        : `RDV fixé pour le ${selectedDate} à ${selectedSlot} (${locationType === 'domicile' ? 'À domicile' : 'En atelier'})`,
      morphoSheet: isCouture && attachMorpho && savedMorpho ? savedMorpho : undefined,
    };

    onConfirmBooking(newOrder);
    setIsSuccess(true);
  };

  const handleSendToWhatsApp = () => {
    let msg = `Bonjour ${artisan.name},\n\nJe confirme ma réservation sur SIKA (${createdOrderId}) :\n`;
    msg += `📅 Date : ${selectedDate} à ${selectedSlot}\n`;
    msg += `✨ Prestation : ${selectedService.name}\n`;
    msg += `📍 Lieu : ${locationType === 'atelier' ? `À votre atelier (${artisan.address})` : 'À mon domicile'}\n`;
    msg += `💰 Tarif : ${formatPrice(totalPriceEUR, currentCurrency)}\n`;

    if (isCouture && attachMorpho && savedMorpho) {
      msg += `\n📐 Fiche Morphologique IA attachée (${savedMorpho.silhouette}) :\n`;
      msg += `• Épaules: ${savedMorpho.measurements.shoulders} cm | Poitrine: ${savedMorpho.measurements.bust} cm\n`;
      msg += `• Taille: ${savedMorpho.measurements.waist} cm | Hanches: ${savedMorpho.measurements.hips} cm\n`;
    }

    if (notes) {
      msg += `\n📝 Précisions : ${notes}\n`;
    }

    msg += `\nMerci de me confirmer la prise en charge !`;
    onOpenWhatsApp(artisan, msg);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative w-full max-w-xl bg-[#F6F4EF] rounded-3xl shadow-2xl border border-[#E6E2D9] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="bg-[#0E0E0C] text-[#F6F4EF] px-6 py-4 flex items-center justify-between border-b border-[#312B27]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F7A4C]/20 border border-[#0F7A4C] flex items-center justify-center text-[#0F7A4C]">
              <CalendarIcon className="w-5 h-5 text-[#FFC21A]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif-heading text-lg font-medium text-white">
                  Réservation en Ligne
                </h3>
                <span className="text-[10px] uppercase tracking-wider bg-[#0F7A4C] text-white px-2 py-0.5 rounded-full font-bold">
                  Créneau Garanti
                </span>
              </div>
              <p className="text-xs text-[#C5B8AD]">{artisan.name}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Fermer la réservation"
            className="p-1.5 rounded-full text-[#A89E96] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!isSuccess ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Selected Service Recap */}
              <div className="p-4 rounded-2xl bg-white border border-[#E6E2D9] flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0F7A4C] block">
                    Prestation choisie
                  </span>
                  <h4 className="font-serif-heading text-base font-bold text-[#0E0E0C]">
                    {selectedService.name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-[#6E6C66]">
                    <Clock className="w-3.5 h-3.5 text-[#0F7A4C]" />
                    <span>Durée : {selectedService.durationMinutes} min</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-serif-heading text-xl font-bold text-[#0E0E0C] block">
                    {formatPrice(selectedService.priceEUR, currentCurrency)}
                  </span>
                  <span className="text-[10px] text-[#8C8075]">Tarif officiel</span>
                </div>
              </div>

              {/* Date Selection */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#0E0E0C] uppercase tracking-wider block">
                  1. Choisissez votre date
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {availableDates.map((d) => {
                    const isSelected = selectedDate === d.full;
                    return (
                      <button
                        type="button"
                        key={d.raw}
                        onClick={() => setSelectedDate(d.full)}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#0E0E0C] text-[#F6F4EF] border-[#0E0E0C] shadow-sm'
                            : 'bg-white border-[#E6E2D9] text-[#3D352F] hover:border-[#0F7A4C]'
                        }`}
                      >
                        <span className="block text-[10px] uppercase font-semibold opacity-75">
                          {d.dayName}
                        </span>
                        <strong className="block text-base font-bold my-0.5">
                          {d.dayNumber}
                        </strong>
                        <span className="block text-[10px] opacity-75">{d.month}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time Slots */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#0E0E0C] uppercase tracking-wider block">
                  2. Choisissez l'heure
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedSlot === slot;
                    return (
                      <button
                        type="button"
                        key={slot}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#0F7A4C] text-white border-[#0F7A4C]'
                            : 'bg-white border-[#E6E2D9] text-[#3D352F] hover:border-[#0F7A4C]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Location Type */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#0E0E0C] uppercase tracking-wider block">
                  3. Lieu de la prestation
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setLocationType('atelier')}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                      locationType === 'atelier'
                        ? 'bg-[#E7F4ED] border-[#0F7A4C] ring-1 ring-[#0F7A4C]'
                        : 'bg-white border-[#E6E2D9] hover:border-[#0F7A4C]'
                    }`}
                  >
                    <Building className="w-5 h-5 text-[#0F7A4C] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-xs font-bold text-[#0E0E0C] block">
                        À l'Atelier / Salon
                      </strong>
                      <span className="text-[11px] text-[#6E645D]">
                        {artisan.address}
                      </span>
                    </div>
                  </div>

                  <div
                    onClick={() => setLocationType('domicile')}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                      locationType === 'domicile'
                        ? 'bg-[#E7F4ED] border-[#0F7A4C] ring-1 ring-[#0F7A4C]'
                        : 'bg-white border-[#E6E2D9] hover:border-[#0F7A4C]'
                    }`}
                  >
                    <Home className="w-5 h-5 text-[#0F7A4C] shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <strong className="text-xs font-bold text-[#0E0E0C]">
                          À Domicile / Hôtel
                        </strong>
                        <span className="text-[10px] bg-[#EAE1D7] px-1.5 py-0.5 rounded font-semibold text-[#0B5A38]">
                          +{formatPrice(25, currentCurrency)}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#6E645D]">
                        L'artisan se déplace chez vous avec son matériel
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Client Info */}
              <div className="space-y-3 pt-1">
                <label className="text-xs font-bold text-[#0E0E0C] uppercase tracking-wider block">
                  4. Vos coordonnées
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-[#6E645D] block mb-1">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCD7CC] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0F7A4C]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#6E645D] block mb-1">
                      Téléphone WhatsApp
                    </label>
                    <input
                      type="text"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCD7CC] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0F7A4C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-[#6E645D] block mb-1">
                    Précisions ou demandes spécifiques (facultatif)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Tissu fourni, type de coiffure souhaité, essayage rapide..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#DCD7CC] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0F7A4C]"
                  />
                </div>
              </div>

              {/* Couture Morpho inclusion */}
              {isCouture && savedMorpho && (
                <div className="bg-[#E7F4ED] border border-[#E9D5C8] rounded-xl p-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-[#0B5A38]">
                    <Scissors className="w-4 h-4 text-[#0F7A4C]" />
                    <span>
                      Joindre ma <strong>Fiche Morpho IA ({savedMorpho.silhouette})</strong> à la réservation
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={attachMorpho}
                    onChange={(e) => setAttachMorpho(e.target.checked)}
                    className="rounded text-[#0F7A4C] w-4 h-4"
                  />
                </div>
              )}

              {/* Total & Submit */}
              <div className="pt-4 border-t border-[#E6E2D9] flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] text-[#847970] block">Total prestation</span>
                  <span className="font-serif-heading text-xl font-bold text-[#0E0E0C]">
                    {formatPrice(totalPriceEUR, currentCurrency)}
                  </span>
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#0F7A4C] to-[#0B5A38] hover:from-[#C77245] hover:to-[#A3552C] text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  Confirmer le Rendez-vous
                </button>
              </div>
            </form>
          ) : (
            /* SUCCESS VIEW */
            <div className="text-center py-8 px-4 space-y-6">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto border-2 border-emerald-300">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-2">
                <span className="text-xs uppercase tracking-wider font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  Réservation Validée · {createdOrderId}
                </span>
                <h4 className="font-serif-heading text-2xl font-bold text-[#0E0E0C]">
                  Votre rendez-vous est confirmé !
                </h4>
                <p className="text-xs text-[#6F665F] max-w-md mx-auto">
                  Le créneau a été automatiquement synchronisé avec l'atelier de{' '}
                  <strong>{artisan.name}</strong> pour le <strong>{selectedDate} à {selectedSlot}</strong>.
                </p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-[#E6E2D9] max-w-sm mx-auto text-xs text-left space-y-2">
                <div className="flex justify-between border-b border-[#F2ECE4] pb-1.5">
                  <span className="text-[#6E6C66]">Prestation :</span>
                  <strong className="text-[#0E0E0C]">{selectedService.name}</strong>
                </div>
                <div className="flex justify-between border-b border-[#F2ECE4] pb-1.5">
                  <span className="text-[#6E6C66]">Date & Heure :</span>
                  <strong className="text-[#0E0E0C]">{selectedDate} à {selectedSlot}</strong>
                </div>
                <div className="flex justify-between border-b border-[#F2ECE4] pb-1.5">
                  <span className="text-[#6E6C66]">Lieu :</span>
                  <strong className="text-[#0E0E0C]">
                    {locationType === 'domicile' ? 'À Domicile' : 'En Atelier'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6C66]">Montant :</span>
                  <strong className="text-[#0F7A4C] font-bold">
                    {formatPrice(totalPriceEUR, currentCurrency)}
                  </strong>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleSendToWhatsApp}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-white text-xs font-semibold shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Phone className="w-4 h-4" />
                  <span>Envoyer la confirmation sur WhatsApp</span>
                </button>

                <button
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#0E0E0C] hover:bg-[#2B2521] text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  Terminer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
