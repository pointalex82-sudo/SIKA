import React, { useState, useRef, useEffect } from 'react';
import {
  Artisan,
  ChatMessage,
  Currency,
  MorphoProfile,
  InstagramPost,
  ServiceItem,
  FabricItem,
} from '../types';
import { formatPrice } from '../utils/currency';
import {
  X,
  Send,
  Phone,
  Scissors,
  Layers,
  ShieldCheck,
} from 'lucide-react';

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeArtisan: Artisan | null;
  currentCurrency: Currency;
  savedMorpho: MorphoProfile | null;
  onOpenScanner: () => void;
  initialModelAttachment?: InstagramPost | null;
  initialServiceAttachment?: ServiceItem | null;
  initialFabricAttachment?: FabricItem | null;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  isOpen,
  onClose,
  activeArtisan,
  currentCurrency,
  savedMorpho,
  onOpenScanner,
  initialModelAttachment,
  initialServiceAttachment,
  initialFabricAttachment,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isMorphoAttached, setIsMorphoAttached] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<InstagramPost | null>(null);
  const [selectedFabric, setSelectedFabric] = useState<FabricItem | null>(null);
  const [pinterestOpen, setPinterestOpen] = useState<boolean>(false);
  const [pinterestUrl, setPinterestUrl] = useState<string>('');
  const [pinterestNote, setPinterestNote] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeArtisan) return;

    const isCouture = activeArtisan.category === 'couture';

    const defaultMessages: ChatMessage[] = [
      {
        id: 'msg-1',
        sender: 'pro',
        text: `Bonjour et bienvenue chez ${activeArtisan.name} ! Que puis-je confectionner ou réaliser pour vous aujourd'hui ?`,
        timestamp: '10:45',
      },
    ];

    if (initialModelAttachment) {
      setSelectedModel(initialModelAttachment);
      defaultMessages.push({
        id: 'msg-model',
        sender: 'client',
        text: `Bonjour, je souhaite commander ce modèle "${initialModelAttachment.title}" (${formatPrice(
          initialModelAttachment.priceEUR || 0,
          currentCurrency
        )}) adapté à mes mensurations.`,
        timestamp: '10:46',
        attachmentType: 'model',
        attachmentData: initialModelAttachment,
      });
    }

    if (initialFabricAttachment) {
      setSelectedFabric(initialFabricAttachment);
      defaultMessages.push({
        id: 'msg-fabric',
        sender: 'client',
        text: `Je souhaite associer cette étoffe noble : "${initialFabricAttachment.name}" (${formatPrice(
          initialFabricAttachment.pricePerMeterEUR,
          currentCurrency
        )}/m).`,
        timestamp: '10:46',
        attachmentType: 'fabric',
        attachmentData: initialFabricAttachment,
      });
    }

    if (initialServiceAttachment) {
      defaultMessages.push({
        id: 'msg-service',
        sender: 'client',
        text: `Bonjour, je souhaiterais réserver la prestation "${initialServiceAttachment.name}" (${formatPrice(
          initialServiceAttachment.priceEUR,
          currentCurrency
        )}). Êtes-vous disponible prochainement ?`,
        timestamp: '10:46',
      });
    }

    if (isCouture && savedMorpho) {
      setIsMorphoAttached(true);
      defaultMessages.push({
        id: 'msg-morpho',
        sender: 'client',
        text: `Je vous transmets également ma Fiche Morphologique Certifiée (${savedMorpho.silhouette}) avec mes mensurations exactes en centimètres.`,
        timestamp: '10:47',
        attachmentType: 'morpho',
        attachmentData: savedMorpho,
      });
    }

    setMessages(defaultMessages);
  }, [activeArtisan, initialModelAttachment, initialServiceAttachment, initialFabricAttachment]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen || !activeArtisan) return null;

  const isCouture = activeArtisan.category === 'couture';

  // Build the intelligent pre-filled WhatsApp message
  const generateWhatsAppMessage = (): string => {
    let msg = `Bonjour ${activeArtisan.name},\n\nJe vous contacte via SIKA (${currentCurrency}).\n`;

    if (selectedModel) {
      msg += `📌 Modèle / Inspiration : "${selectedModel.title}"${
        selectedModel.priceEUR ? ` (${formatPrice(selectedModel.priceEUR, currentCurrency)})` : ''
      }\n`;
      if (selectedModel.image && selectedModel.image.startsWith('http')) {
        msg += `🔗 Lien visuel : ${selectedModel.image}\n`;
      }
    }

    if (selectedFabric) {
      msg += `🧵 Étoffe choisie : "${selectedFabric.name}" (${formatPrice(
        selectedFabric.pricePerMeterEUR,
        currentCurrency
      )}/m)\n`;
    }

    if (isCouture && savedMorpho) {
      msg += `\n📐 MES MENSURATIONS CERTIFIÉES (${(savedMorpho.gender ?? "client").toUpperCase()}) :\n`;
      msg += `• Silhouette : ${savedMorpho.silhouette}\n`;
      msg += `• Épaules : ${savedMorpho.measurements.shoulders} cm\n`;
      msg += `• Poitrine / Torse : ${savedMorpho.measurements.bust} cm\n`;
      if (savedMorpho.measurements.underbust) {
        msg += `• Sous-poitrine : ${savedMorpho.measurements.underbust} cm\n`;
      }
      if (savedMorpho.measurements.neck) {
        msg += `• Encolure / Cou : ${savedMorpho.measurements.neck} cm\n`;
      }
      msg += `• Taille / Ceinture : ${savedMorpho.measurements.waist} cm\n`;
      msg += `• Hanches / Bassin : ${savedMorpho.measurements.hips} cm\n`;
      if (savedMorpho.measurements.inseam) {
        msg += `• Entrejambe pantalon : ${savedMorpho.measurements.inseam} cm\n`;
      }
      if (savedMorpho.measurements.skirtLength) {
        msg += `• Longueur robe : ${savedMorpho.measurements.skirtLength} cm\n`;
      }
      msg += `• Stature totale : ${savedMorpho.measurements.height} cm\n`;
    }

    msg += `\nSeriez-vous disponible pour convenir d'un rendez-vous ou d'un créneau d'essayage ?`;
    return msg;
  };

  const handleOpenWhatsApp = () => {
    const text = encodeURIComponent(generateWhatsAppMessage());
    const url = `https://wa.me/${activeArtisan.whatsapp}?text=${text}`;
    window.open(url, '_blank');
  };

  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'client',
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText('');

    setTimeout(() => {
      const responses = isCouture
        ? [
            `Parfait, j'ai bien reçu vos éléments ! Votre silhouette est idéale pour cette coupe. Je vérifie les métrages d'étoffes disponibles et je vous confirme le délai d'essayage.`,
            `Excellente initiative pour la fiche morpho ! Cela évite tout flottement lors de la coupe. Nous pouvons aussi échanger directement sur WhatsApp si vous souhaitez m'envoyer d'autres photos de tissus.`,
          ]
        : [
            `Merci pour votre message ! Mes créneaux pour cette fin de semaine sont encore ouverts. Souhaitez-vous le matin ou l'après-midi ?`,
            `Bien reçu ! Je serai ravi(e) de vous recevoir au salon. Vous pouvez aussi finaliser l'heure exacte directement sur WhatsApp.`,
          ];

      const reply: ChatMessage = {
        id: `reply-${Date.now()}`,
        sender: 'pro',
        text: responses[Math.floor(Math.random() * responses.length)],
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, reply]);
    }, 1200);
  };

  const handleToggleAttachMorpho = () => {
    if (!savedMorpho) {
      onOpenScanner();
      return;
    }
    const newAttached = !isMorphoAttached;
    setIsMorphoAttached(newAttached);
    if (newAttached) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-morpho-${Date.now()}`,
          sender: 'client',
          text: `📎 Fiche Morphologique IA partagée avec l'artisan.`,
          timestamp: new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          attachmentType: 'morpho',
          attachmentData: savedMorpho,
        },
      ]);
    }
  };

  const handleAttachPinterest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinterestUrl.trim() && !pinterestNote.trim()) return;
    const cleanUrl = pinterestUrl.trim();
    const isDirectImg = /\.(jpg|jpeg|png|webp|avif)/i.test(cleanUrl) || cleanUrl.includes('pinimg.com') || cleanUrl.includes('images.unsplash.com');
    const pinModel: InstagramPost = {
      id: `pin-${Date.now()}`,
      image: isDirectImg ? cleanUrl : '',
      title: pinterestNote.trim() || 'Inspiration Pinterest Client',
      likes: 0,
      comments: 0,
      tag: 'Pinterest',
    };
    setSelectedModel(pinModel);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-pin-${Date.now()}`,
        sender: 'client',
        text: `📌 J’ai joint une inspiration Pinterest : "${pinModel.title}"${cleanUrl ? ` (${cleanUrl})` : ''}. Pouvez-vous réaliser ce modèle ?`,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        attachmentType: 'model',
        attachmentData: pinModel,
      },
    ]);
    setPinterestUrl('');
    setPinterestNote('');
    setPinterestOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-xs flex justify-end animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#141312] border-l border-[#262421] h-full shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="bg-[#1C1A18] text-[#F6F4EF] px-5 py-4 flex items-center justify-between border-b border-[#282622]">
          <div className="flex items-center gap-3">
            <div className="relative">
              {activeArtisan.avatar ? (
                <img
                  src={activeArtisan.avatar}
                  alt={activeArtisan.name}
                  className="w-10 h-10 rounded-full object-cover border border-[#0F7A4C]"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#0E0E0C] text-[#FFC21A] border border-[#0F7A4C] flex items-center justify-center font-bold text-sm">
                  {activeArtisan.name[0] || 'S'}
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#1C1A18]"></span>
            </div>
            <div>
              <h4 className="font-serif-heading font-medium text-white text-base">
                {activeArtisan.name}
              </h4>
              <p className="text-[11px] text-[#A69B91]">
                En ligne · Maison Vérifiée SIKA
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Fermer la messagerie"
            className="p-1.5 rounded-full text-[#6E6C66] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* WhatsApp Gateway Header Action Banner */}
        <div className="bg-[#25D366]/10 border-b border-[#25D366]/20 px-5 py-3 flex items-center justify-between gap-3">
          <div className="text-xs text-[#68E29E]">
            <span className="font-semibold block">Passerelle WhatsApp Directe</span>
            <span className="text-[11px] text-[#9EEAC1]">
              Basculez sur WhatsApp avec message pré-rempli & mesures.
            </span>
          </div>

          <button
            onClick={handleOpenWhatsApp}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#20BA5A] text-white text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Continuer sur WhatsApp</span>
          </button>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isClient = msg.sender === 'client';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs ${
                    isClient
                      ? 'bg-[#0F7A4C] text-white rounded-br-xs'
                      : 'bg-[#1C1A18] text-[#F6F4EF] border border-[#2B2824] rounded-bl-xs'
                  }`}
                >
                  <p>{msg.text}</p>

                  {/* Morpho Sheet Attachment */}
                  {msg.attachmentType === 'morpho' && msg.attachmentData && (
                    <div className="mt-2.5 p-3 rounded-xl bg-[#241F1C] border border-[#3E342B] text-white text-xs space-y-2">
                      <div className="flex items-center justify-between font-semibold border-b border-[#352C23] pb-1.5 text-[#FFC21A]">
                        <span className="flex items-center gap-1">
                          <Scissors className="w-3.5 h-3.5" />
                          <span>Fiche Morpho : {msg.attachmentData.silhouette}</span>
                        </span>
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                        <div>
                          <span className="text-[#6E6C66] block">Épaules</span>
                          <strong className="font-mono">{msg.attachmentData.measurements.shoulders} cm</strong>
                        </div>
                        <div>
                          <span className="text-[#6E6C66] block">Poitrine</span>
                          <strong className="font-mono">{msg.attachmentData.measurements.bust} cm</strong>
                        </div>
                        <div>
                          <span className="text-[#6E6C66] block">Taille</span>
                          <strong className="font-mono">{msg.attachmentData.measurements.waist} cm</strong>
                        </div>
                        <div>
                          <span className="text-[#6E6C66] block">Hanches</span>
                          <strong className="font-mono">{msg.attachmentData.measurements.hips} cm</strong>
                        </div>
                        <div>
                          <span className="text-[#6E6C66] block">Stature</span>
                          <strong className="font-mono">{msg.attachmentData.measurements.height} cm</strong>
                        </div>
                        <div>
                          <span className="text-[#6E6C66] block">Bras</span>
                          <strong className="font-mono">{msg.attachmentData.measurements.armLength || 60} cm</strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Fabric Attachment */}
                  {msg.attachmentType === 'fabric' && msg.attachmentData && (
                    <div className="mt-2.5 rounded-xl overflow-hidden border border-[#3A332B] bg-[#221F1C] text-white">
                      {msg.attachmentData.image && (
                        <img
                          src={msg.attachmentData.image}
                          alt={msg.attachmentData.name}
                          className="w-full h-28 object-cover"
                        />
                      )}
                      <div className="p-2.5 flex items-center justify-between text-xs font-medium">
                        <span className="truncate pr-2">{msg.attachmentData.name}</span>
                        <span className="font-serif-heading font-bold text-[#FFC21A]">
                          {formatPrice(msg.attachmentData.pricePerMeterEUR, currentCurrency)}/m
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Model Attachment */}
                  {msg.attachmentType === 'model' && msg.attachmentData && (
                    <div className="mt-2.5 rounded-xl overflow-hidden border border-[#3A332B] bg-[#221F1C] text-white">
                      {msg.attachmentData.image && (
                        <img
                          src={msg.attachmentData.image}
                          alt={msg.attachmentData.title}
                          className="w-full h-32 object-cover"
                        />
                      )}
                      <div className="p-2.5 flex items-center justify-between text-xs font-medium">
                        <span className="truncate pr-2">{msg.attachmentData.title}</span>
                        {msg.attachmentData.priceEUR && (
                          <span className="font-serif-heading font-bold text-[#FFC21A]">
                            {formatPrice(msg.attachmentData.priceEUR, currentCurrency)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <span className="text-[10px] text-[#786E65] mt-1 px-1">{msg.timestamp}</span>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Pills */}
        {pinterestOpen && (
          <form onSubmit={handleAttachPinterest} className="p-4 bg-[#201D1A] border-t border-[#332F2A] space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-[#FFC21A] font-bold">
              <span>📌 Partager une épingle ou un lien Pinterest</span>
              <button type="button" onClick={() => setPinterestOpen(false)} className="text-[#A69B91] hover:text-white">
                Fermer
              </button>
            </div>
            <input
              type="text"
              placeholder="Lien Pinterest (pin.it/... ou i.pinimg.com/...)"
              value={pinterestUrl}
              onChange={(e) => setPinterestUrl(e.target.value)}
              className="w-full bg-[#141312] border border-[#332F2A] rounded-lg px-3 py-2 text-white placeholder-[#786E65] focus:outline-none focus:border-[#FFC21A]"
            />
            <input
              type="text"
              placeholder="Note (ex : Kaba en Bazin avec ce col, tresses boho mi-dos...)"
              value={pinterestNote}
              onChange={(e) => setPinterestNote(e.target.value)}
              className="w-full bg-[#141312] border border-[#332F2A] rounded-lg px-3 py-2 text-white placeholder-[#786E65] focus:outline-none focus:border-[#FFC21A]"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-[#FFC21A] text-[#0E0E0C] font-bold">
              Joindre au message & à WhatsApp
            </button>
          </form>
        )}
        <div className="px-4 py-2 border-t border-[#23201D] bg-[#171514] flex items-center gap-2 overflow-x-auto scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => setPinterestOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC21A]/15 border border-[#FFC21A]/40 text-[#FFC21A] hover:bg-[#FFC21A] hover:text-[#0E0E0C] font-semibold shrink-0 transition-all"
          >
            <span>📌 Modèle Pinterest</span>
          </button>
          {isCouture ? (
            <>
              <button
                onClick={handleToggleAttachMorpho}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-all ${
                  isMorphoAttached
                    ? 'bg-[#0F7A4C] text-white'
                    : 'bg-[#221F1D] border border-[#332F2A] text-[#A69B91] hover:border-[#0F7A4C]'
                }`}
              >
                <Scissors className="w-3 h-3" />
                <span>
                  {savedMorpho ? 'Mesures Morpho IA (attachées)' : 'Faire le Scan Morpho'}
                </span>
              </button>

              <button
                onClick={() => setInputText('Quel délai pour la confection ?')}
                className="px-3 py-1 rounded-full bg-[#221F1D] border border-[#332F2A] text-[#A69B91] hover:border-[#0F7A4C] shrink-0 text-xs"
              >
                Délai de confection ?
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setInputText('Avez-vous des disponibilités ce samedi ?')}
                className="px-3 py-1 rounded-full bg-[#221F1D] border border-[#332F2A] text-[#A69B91] hover:border-[#0F7A4C] shrink-0 text-xs"
              >
                Créneau ce samedi ?
              </button>
            </>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-[#1C1A18] border-t border-[#262421]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Écrivez votre message..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 bg-[#141312] border border-[#2D2A26] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white placeholder-[#786E65] focus:outline-none focus:border-[#0F7A4C]"
            />

            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2.5 rounded-xl bg-[#0F7A4C] hover:bg-[#E6A800] disabled:opacity-40 text-white transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
