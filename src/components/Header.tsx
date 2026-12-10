import React, { useEffect, useRef, useState } from 'react';
import { Bell, Compass, Home, LogOut, Plus, Ruler, Store, User } from 'lucide-react';
import { Account, AppNotification } from '../types';

export type View = 'home' | 'explore' | 'photos' | 'pro';

interface Props {
  view: View;
  onNavigate: (v: View) => void;
  account: Account | null;
  notifications: AppNotification[];
  onReadNotifications: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onOpenScanner: () => void;
}

const useOutside = (cb: () => void) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && cb();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [cb]);
  return ref;
};

const NAV: { v: View; l: string; icon: React.ReactNode }[] = [
  { v: 'home', l: 'Accueil', icon: <Home className="w-5 h-5" /> },
  { v: 'explore', l: 'Maisons', icon: <Compass className="w-5 h-5" /> },
  { v: 'photos', l: '+ Photos', icon: <Plus className="w-5 h-5" /> },
];

export const Header: React.FC<Props> = (p) => {
  const [panel, setPanel] = useState<null | 'menu' | 'bell'>(null);
  const ref = useOutside(() => setPanel(null));
  const unread = p.notifications.filter((n) => !n.read).length;
  const name = p.account && 'firstName' in p.account ? p.account.firstName : '';
  const avatar = p.account && 'avatar' in p.account ? p.account.avatar : '';

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#121815]/95 text-white backdrop-blur-xl border-b border-white/10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-8">
          <button onClick={() => p.onNavigate('home')} className="flex items-center gap-2.5 shrink-0" aria-label="SIKA accueil">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFC21A] to-[#E68A00] text-ink flex items-center justify-center font-editorial italic text-xl leading-none font-bold shadow-sm">
              S
            </span>
            <span className="font-extrabold text-xl tracking-tight text-white">SIKA</span>
          </button>

          <nav className="hidden md:flex items-center gap-1.5">
            {NAV.map((n) => (
              <button
                key={n.v}
                onClick={() => p.onNavigate(n.v)}
                className={`px-4 py-2 rounded-full text-[15px] font-semibold transition inline-flex items-center gap-1.5 ${
                  p.view === n.v
                    ? 'bg-[#FFC21A] text-ink shadow-sm'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {n.v === 'photos' && <Plus className="w-4 h-4" />}
                {n.v === 'photos' ? 'Ajouter / Retirer photos' : n.l}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2" ref={ref}>
            {p.account ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => {
                      setPanel(panel === 'bell' ? null : 'bell');
                      if (panel !== 'bell') setTimeout(p.onReadNotifications, 1500);
                    }}
                    aria-label="Notifications"
                    className="relative w-10 h-10 rounded-full hover:bg-white/10 text-white flex items-center justify-center"
                  >
                    <Bell className="w-5 h-5" />
                    {unread > 0 && <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#FFC21A]" />}
                  </button>
                  {panel === 'bell' && (
                    <div className="absolute right-0 mt-2 w-[340px] max-w-[90vw] card text-ink shadow-xl overflow-hidden animate-fadeUp">
                      {p.notifications.length === 0 ? (
                        <p className="p-6 text-sm text-muted text-center">Aucune notification.</p>
                      ) : (
                        <ul className="max-h-[380px] overflow-y-auto divide-y divide-line">
                          {p.notifications.map((n) => (
                            <li key={n.id} className={`px-5 py-4 ${n.read ? '' : 'bg-saffron/15'}`}>
                              <div className="text-sm font-bold">{n.title}</div>
                              <p className="text-sm text-muted mt-0.5 leading-relaxed">{n.body}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
                <div className="relative">
                  <button
                    onClick={() => setPanel(panel === 'menu' ? null : 'menu')}
                    className="w-10 h-10 rounded-full bg-[#FFC21A] text-ink text-sm font-bold flex items-center justify-center overflow-hidden border-2 border-[#FFC21A]"
                    aria-label="Mon compte"
                  >
                    {avatar ? (
                      <img src={avatar} alt={name || 'Profil'} className="w-full h-full object-cover" />
                    ) : (
                      (name || 'S')[0]
                    )}
                  </button>
                  {panel === 'menu' && (
                    <div className="absolute right-0 mt-2 w-56 card text-ink shadow-xl p-2 animate-fadeUp text-sm">
                      <div className="px-3 py-2 text-xs font-semibold text-muted truncate">{name}</div>
                      <button
                        onClick={() => {
                          setPanel(null);
                          p.onNavigate('photos');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper font-medium"
                      >
                        <Plus className="w-4 h-4 text-trust" /> Gérer mes photos
                      </button>
                      {p.account.role === 'client' && (
                        <button
                          onClick={() => {
                            setPanel(null);
                            p.onOpenScanner();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper font-medium"
                        >
                          <Ruler className="w-4 h-4 text-trust" /> Mes mesures
                        </button>
                      )}
                      {p.account.role === 'provider' && (
                        <button
                          onClick={() => {
                            setPanel(null);
                            p.onNavigate('pro');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper font-medium"
                        >
                          <Store className="w-4 h-4 text-trust" /> Mon espace pro
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setPanel(null);
                          p.onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper text-danger font-medium"
                      >
                        <LogOut className="w-4 h-4" /> Déconnexion
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button id="header-login" onClick={p.onLogin} className="btn-saffron !py-2.5 !px-5">
                Connexion
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Barre du bas sur mobile : 4 entrées confortables */}
      <nav aria-label="Navigation mobile" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#121815]/95 text-white backdrop-blur-xl border-t border-white/10 safe-bottom">
        <div className="grid grid-cols-4">
          {NAV.map((n) => (
            <button
              key={n.v}
              onClick={() => p.onNavigate(n.v)}
              className={`flex flex-col items-center gap-1 py-2.5 text-xs ${
                p.view === n.v ? 'text-[#FFC21A] font-bold' : 'text-white/70'
              }`}
            >
              {n.icon}
              {n.l}
            </button>
          ))}
          <button
            onClick={() => (p.account ? (p.account.role === 'provider' ? p.onNavigate('pro') : p.onOpenScanner()) : p.onLogin())}
            className={`flex flex-col items-center gap-1 py-2.5 text-xs ${
              p.view === 'pro' ? 'text-[#FFC21A] font-bold' : 'text-white/70'
            }`}
          >
            <User className="w-5 h-5" />
            {p.account ? 'Compte' : 'Connexion'}
          </button>
        </div>
      </nav>
    </>
  );
};
