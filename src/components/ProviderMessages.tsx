import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, User } from 'lucide-react';
import { Artisan } from '../types';
import { appendThreadMessage, ChatThread, getThreadsForArtisan } from '../services/chatService';
import { onBackendSync } from '../services/backendService';

interface Props {
  artisan: Artisan;
}

export const ProviderMessages: React.FC<Props> = ({ artisan }) => {
  const [threads, setThreads] = useState<ChatThread[]>(() => getThreadsForArtisan(artisan.id));
  const [selectedId, setSelectedId] = useState<string>(threads[0]?.id || '');
  const [replyText, setReplyText] = useState('');

  const refresh = () => {
    const next = getThreadsForArtisan(artisan.id);
    setThreads(next);
    if (!selectedId && next[0]) setSelectedId(next[0].id);
  };

  useEffect(() => {
    refresh();
    return onBackendSync(refresh);
  }, [artisan.id]);

  const activeThread = threads.find((t) => t.id === selectedId) || threads[0] || null;

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    appendThreadMessage({
      clientId: activeThread.clientId,
      clientName: activeThread.clientName,
      artisanId: artisan.id,
      artisanName: artisan.name.split('—')[0].trim(),
      message: {
        id: `pro-msg-${Date.now()}`,
        sender: 'pro',
        text: replyText.trim(),
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      },
    });
    setReplyText('');
    refresh();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="card overflow-hidden grid md:grid-cols-[300px_1fr] min-h-[500px]">
        {/* Liste des conversations */}
        <aside className="border-b md:border-b-0 md:border-r border-[#E0E0DB] bg-[#F4F4F2]/60 flex flex-col">
          <div className="p-4 border-b border-[#E0E0DB] bg-white">
            <span className="eyebrow text-[#B5945B]">Boîte de réception</span>
            <h2 className="text-lg font-bold text-[#1E1F21] mt-0.5">Messages clients ({threads.length})</h2>
          </div>

          {threads.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#66686D] my-auto">
              <MessageSquare className="w-7 h-7 mx-auto mb-2 text-[#B5945B] opacity-70" />
              Aucun message client pour le moment. Les discussions démarrées par vos clients apparaîtront ici.
            </div>
          ) : (
            <div className="divide-y divide-[#E0E0DB] overflow-y-auto">
              {threads.map((t) => {
                const last = t.messages[t.messages.length - 1];
                const active = activeThread?.id === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left p-4 transition flex items-start gap-3 ${
                      active ? 'bg-white border-l-2 border-l-[#B5945B]' : 'hover:bg-white/70'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[#232426] text-[#D8C194] flex items-center justify-center text-xs font-bold shrink-0">
                      {t.clientName[0] || <User className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1E1F21] truncate">{t.clientName}</span>
                        <span className="text-[10px] text-[#66686D] shrink-0">{last?.timestamp}</span>
                      </div>
                      <p className="text-xs text-[#66686D] truncate mt-0.5">{last?.text}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Zone de discussion */}
        <div className="flex flex-col bg-white">
          {activeThread ? (
            <>
              <div className="px-6 py-4 border-b border-[#E0E0DB] flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#1E1F21]">{activeThread.clientName}</h3>
                  <p className="text-xs text-[#66686D]">{activeThread.messages.length} message(s)</p>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px] bg-[#F4F4F2]/50">
                {activeThread.messages.map((m) => {
                  const isPro = m.sender === 'pro';
                  return (
                    <div key={m.id} className={`flex flex-col ${isPro ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                          isPro
                            ? 'bg-[#232426] text-white rounded-br-xs'
                            : 'bg-white border border-[#E0E0DB] text-[#1E1F21] rounded-bl-xs'
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="text-[10px] text-[#66686D] mt-1 px-1">{m.timestamp}</span>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleReply} className="p-4 border-t border-[#E0E0DB] flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Répondre au client…"
                  className="flex-1 bg-[#F4F4F2] border border-[#DCDCD6] rounded-full px-4 py-2.5 text-sm text-[#1E1F21] outline-none focus:border-[#232426]"
                />
                <button type="submit" disabled={!replyText.trim()} className="btn-ink !py-2.5 !px-5">
                  <Send className="w-4 h-4" /> Envoyer
                </button>
              </form>
            </>
          ) : (
            <div className="m-auto p-10 text-center text-sm text-[#66686D]">
              Sélectionnez une conversation client pour répondre.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

