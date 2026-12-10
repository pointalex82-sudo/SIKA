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
import { appendThreadMessage, getThread } from '../services/chatService';
import { onBackendSync } from '../services/backendService';
import {
  X,
  Send,
  Phone,
  Scissors,
  ShieldCheck,
} from 'lucide-react';

interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeArtisan: Artisan | null;
  currentCurrency: Currency;
  savedMorpho: MorphoProfile | null;
  clientId?: string;
  clientName?: string;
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
  clientId = 'client-guest',
  clientName = 'Client SIKA',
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

  const loadMessages = () => {
    if (!activeArtisan) return;
    const existing = getThread(clientId, activeArtisan.id);
    if (existing && existing.messages.length > 0) {
      setMessages(existing.messages);
      return;
    }

    const welcome: ChatMessage = {
      id: `welcome-${activeArtisan.id}`,
      sender: 'pro',
      text: `Bonjour et bienvenue chez ${activeArtisan.name.split('—')[0].trim()}. Comment pouvons-nous vous accompagner aujourd'hui ?`,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    const seed: ChatMessage[] = [welcome];
    if (initialModelAttachment) {
      setSelectedModel(initialModelAttachment);
      seed.push({
        id: `msg-model-${Date.now()}`,
        sender: 'client',
        text: `Bonjour, je souhaite échanger au sujet de « ${initialModelAttachment.title} ».`,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        attachmentType: 'model',
        attachmentData: initialModelAttachment,
      });
    }
    if (initialFabricAttachment) {
      setSelectedFabric(initialFabricAttachment);
      seed.push({
        id: `msg-fabric-${Date.now()}`,
        sender: 'client',
        text: `Étoffe sélectionnée : « ${initialFabricAttachment.name} » (${formatPrice(
          initialFabricAttachment.pricePerMeterEUR,
          currentCurrency
        )}/m).`,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        attachmentType: 'fabric',
        attachmentData: initialFabricAttachment,
      });
    }
    if (initialServiceAttachment) {
      seed.push({
        id: `msg-service-${Date.now()}`,
        sender: 'client',
        text: `Bonjour, je souhaite réserver « ${initialServiceAttachment.name} » (${formatPrice(
          initialServiceAttachment.priceEUR,
          currentCurrency
        )}).`,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      });
    }
    setMessages(seed);
  };

  useEffect(() => {
    if (isOpen && activeArtisan) {
      loadMessages();
    }
  }, [isOpen, activeArtisan?.id, clientId, initialModelAttachment, initialServiceAttachment, initialFabricAttachment]);

  useEffect(() => {
    if (!isOpen || !activeArtisan) return;
    return onBackendSync(() => {
      const updated = getThread(clientId, activeArtisan.id);
      if (updated) setMessages(updated.messages);
    });
  }, [isOpen, activeArtisan?.id, clientId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen || !activeArtisan) return null;

  const isCouture = activeArtisan.category === 'couture';

  const persistMessage = (msg: ChatMessage) => {
    const thread = appendThreadMessage({
      clientId,
      clientName,
      artisanId: activeArtisan.id,
      artisanName: activeArtisan.name.split('—')[0].trim(),
      message: msg,
    });
    setMessages(thread.messages);
  };

  const generateWhatsAppMessage = (): string => {
    let msg = `Bonjour ${activeArtisan.name.split('—')[0].trim()},\n\nJe vous contacte via SIKA.\n`;
    if (selectedModel) {
      msg += `Modèle : "${selectedModel.title}"\n`;
    }
    if (selectedFabric) {
      msg += `Étoffe : "${selectedFabric.name}"\n`;
    }
    if (isCouture && savedMorpho) {
      msg += `\nMes mensurations (${savedMorpho.silhouette}) : Épaules ${savedMorpho.measurements.shoulders} cm · Poitrine ${savedMorpho.measurements.bust} cm · Taille ${savedMorpho.measurements.waist} cm · Hanches ${savedMorpho.measurements.hips} cm · Stature ${savedMorpho.measurements.height} cm\n`;
    }
    msg += `\nSeriez-vous disponible pour un rendez-vous ?`;
    return msg;
  };

  const handleOpenWhatsApp = () => {
    const text = encodeURIComponent(generateWhatsAppMessage());
    window.open(`https://wa.me/${activeArtisan.whatsapp}?text=${text}`, '_blank');
  };

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'client',
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };
    persistMessage(newMsg);
    setInputText('');
  };

  const handleToggleAttachMorpho = () => {
    if (!savedMorpho) {
      onOpenScanner();
      return;
    }
    const newAttached = !isMorphoAttached;
    setIsMorphoAttached(newAttached);
    if (newAttached) {
      persistMessage({
        id: `msg-morpho-${Date.now()}`,
        sender: 'client',
        text: `Fiche Morphologique (${savedMorpho.silhouette}) partagée.`,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        attachmentType: 'morpho',
        attachmentData: savedMorpho,
      });
    }
  };

  const handleAttachPinterest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinterestUrl.trim() && !pinterestNote.trim()) return;
    const cleanUrl = pinterestUrl.trim();
    const isDirectImg = /\.(jpg|jpeg|png|webp|avif)/i.test(cleanUrl) || cleanUrl.includes('pinimg.com');
    const pinModel: InstagramPost = {
      id: `pin-${Date.now()}`,
      image: isDirectImg ? cleanUrl : '',
      title: pinterestNote.trim() || 'Inspiration Client',
      likes: 0,
      comments: 0,
      tag: 'Inspiration',
    };
    setSelectedModel(pinModel);
    persistMessage({
      id: `msg-pin-${Date.now()}`,
      sender: 'client',
      text: `Inspiration partagée : « ${pinModel.title} »${cleanUrl ? ` (${cleanUrl})` : ''}.`,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      attachmentType: 'model',
      attachmentData: pinModel,
    });
    setPinterestUrl('');
    setPinterestNote('');
    setPinterestOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/55 backdrop-blur-xs flex justify-end animate-fadeIn">
      <div className="relative w-full max-w-lg bg-[#F4F4F2] border-l border-[#DCDCD6] h-full shadow-2xl flex flex-col text-[#1E1F21]">
        {/* Header Graphite épuré */}
        <div className="bg-[#232426] text-white px-5 py-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            {activeArtisan.avatar ? (
              <img
                src={activeArtisan.avatar}
                alt={activeArtisan.name}
                className="w-10 h-10 rounded-full object-cover border border-[#B5945B]/60 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#333538] text-[#D8C194] border border-[#B5945B]/50 flex items-center justify-center font-editorial italic font-bold text-lg shrink-0">
                {activeArtisan.name[0] || 'S'}
              </div>
            )}
            <div className="min-w-0">
              <h4 className="font-semibold text-white text-base truncate">
                {activeArtisan.name.split('—')[0].trim()}
              </h4>
              <p className="text-[11px] text-[#D8C194]">Messagerie directe · Historique sauvegardé</p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Fermer la messagerie"
            className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Passerelle WhatsApp sobre */}
        <div className="bg-white border-b border-[#E0E0DB] px-5 py-3 flex items-center justify-between gap-3">
          <div className="text-xs text-[#66686D]">
            <span className="font-semibold text-[#1E1F21] block">Échange rapide WhatsApp</span>
            <span>Transférez cette discussion avec vos mesures.</span>
          </div>
          <button
            onClick={handleOpenWhatsApp}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F4F4F2] hover:bg-[#EAEAE6] border border-[#DCDCD6] text-[#1E1F21] text-xs font-semibold shrink-0 transition"
          >
            <Phone className="w-3.5 h-3.5 text-[#B5945B]" />
            <span>WhatsApp</span>
          </button>
        </div>

        {/* Fil des messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {messages.map((msg) => {
            const isClient = msg.sender === 'client';
            return (
              <div key={msg.id} className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                    isClient
                      ? 'bg-[#232426] text-white rounded-br-xs'
                      : 'bg-white text-[#1E1F21] border border-[#E0E0DB] rounded-bl-xs'
                  }`}
                >
                  <p>{msg.text}</p>

                  {msg.attachmentType === 'morpho' && msg.attachmentData && (
                    <div className="mt-2.5 p-3 rounded-xl bg-white/10 border border-white/15 text-xs space-y-2">
                      <div className="flex items-center justify-between font-semibold border-b border-white/15 pb-1.5 text-[#D8C194]">
                        <span className="flex items-center gap-1">
                          <Scissors className="w-3.5 h-3.5" />
                          <span>Fiche Morpho : {msg.attachmentData.silhouette}</span>
                        </span>
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div>Épaules : <strong>{msg.attachmentData.measurements.shoulders} cm</strong></div>
                        <div>Poitrine : <strong>{msg.attachmentData.measurements.bust} cm</strong></div>
                        <div>Taille : <strong>{msg.attachmentData.measurements.waist} cm</strong></div>
                      </div>
                    </div>
                  )}

                  {msg.attachmentType === 'model' && msg.attachmentData && (
                    <div className="mt-2.5 rounded-xl overflow-hidden border border-white/15 bg-black/20">
                      {msg.attachmentData.image && (
                        <img src={msg.attachmentData.image} alt={msg.attachmentData.title} className="w-full h-32 object-cover" />
                      )}
                      <div className="p-2.5 text-xs font-medium">{msg.attachmentData.title}</div>
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-[#66686D] mt-1 px-1">{msg.timestamp}</span>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Formulaire lien d'inspiration */}
        {pinterestOpen && (
          <form onSubmit={handleAttachPinterest} className="p-4 bg-white border-t border-[#E0E0DB] space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-semibold text-[#1E1F21]">
              <span>Partager un lien d’inspiration</span>
              <button type="button" onClick={() => setPinterestOpen(false)} className="text-[#66686D] hover:text-[#1E1F21]">
                Fermer
              </button>
            </div>
            <input
              type="text"
              placeholder="Lien (optionnel)"
              value={pinterestUrl}
              onChange={(e) => setPinterestUrl(e.target.value)}
              className="w-full bg-[#F4F4F2] border border-[#DCDCD6] rounded-xl px-3 py-2 text-[#1E1F21] outline-none"
            />
            <input
              type="text"
              placeholder="Note (ex : Coupe souhaitée, tissu…)"
              value={pinterestNote}
              onChange={(e) => setPinterestNote(e.target.value)}
              className="w-full bg-[#F4F4F2] border border-[#DCDCD6] rounded-xl px-3 py-2 text-[#1E1F21] outline-none"
            />
            <button type="submit" className="w-full py-2 rounded-full bg-[#232426] text-white font-semibold">
              Joindre au message
            </button>
          </form>
        )}

        {/* Suggestions rapides */}
        <div className="px-4 py-2 border-t border-[#E0E0DB] bg-white flex items-center gap-2 overflow-x-auto no-scrollbar text-xs">
          <button
            type="button"
            onClick={() => setPinterestOpen((v) => !v)}
            className="px-3 py-1 rounded-full bg-[#F4F4F2] border border-[#DCDCD6] text-[#1E1F21] hover:border-[#232426] font-medium shrink-0"
          >
            + Lien d’inspiration
          </button>
          {isCouture && (
            <button
              type="button"
              onClick={handleToggleAttachMorpho}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-medium shrink-0 border ${
                isMorphoAttached
                  ? 'bg-[#232426] text-white border-[#232426]'
                  : 'bg-[#F4F4F2] border-[#DCDCD6] text-[#1E1F21] hover:border-[#232426]'
              }`}
            >
              <Scissors className="w-3 h-3 text-[#B5945B]" />
              <span>{savedMorpho ? 'Joindre mes mesures' : 'Calculer mes mesures'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setInputText('Quelles sont vos disponibilités cette semaine ?')}
            className="px-3 py-1 rounded-full bg-[#F4F4F2] border border-[#DCDCD6] text-[#66686D] hover:text-[#1E1F21] shrink-0"
          >
            Disponibilités ?
          </button>
        </div>

        {/* Barre de saisie */}
        <div className="p-4 bg-white border-t border-[#E0E0DB]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Écrivez votre message…"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 bg-[#F4F4F2] border border-[#DCDCD6] rounded-full px-4 py-2.5 text-sm text-[#1E1F21] placeholder:text-[#8E9095] outline-none focus:border-[#232426]"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="p-2.5 rounded-full bg-[#232426] hover:bg-[#35373A] disabled:opacity-40 text-white transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
