import React, { useEffect, useRef, useState } from 'react';
import { Bell, Compass, Home, LogOut, Plus, Ruler, Store, User } from 'lucide-react';
import { Account, AppNotification } from '../types';

export type View = 'home' | 'explore' | 'photos' | 'pro' | 'client';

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
      <header className="sticky top-0 z-40 bg-[#F4F4F2]/90 text-[#1E1F21] backdrop-blur-md border-b border-[#E0E0DB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-4 sm:gap-6">
          <div className="flex items-center gap-10">
            <button onClick={() => p.onNavigate('home')} className="flex items-center gap-2.5 shrink-0" aria-label="SIKA accueil">
              <span className="w-9 h-9 rounded-lg bg-[#232426] text-[#D8C194] flex items-center justify-center font-editorial italic text-xl leading-none font-bold border border-[#B5945B]/35">
                S
              </span>
              <div className="text-left leading-none">
                <span className="font-bold text-xl tracking-tight text-[#1E1F21] block">SIKA</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B5945B]">Lomé</span>
              </div>
            </button>

            {/* Liens simples en Flexbox */}
            <nav className="hidden md:flex items-center gap-8">
              {NAV.map((n) => {
                const active = p.view === n.v;
                return (
                  <button
                    key={n.v}
                    onClick={() => p.onNavigate(n.v)}
                    className={`relative py-2 text-base transition inline-flex items-center gap-1.5 ${
                      active
                        ? 'font-semibold text-[#1E1F21]'
                        : 'font-medium text-[#66686D] hover:text-[#1E1F21]'
                    }`}
                  >
                    {n.v === 'photos' && <Plus className="w-4 h-4 text-[#B5945B]" />}
                    <span>{n.v === 'photos' ? 'Ajouter / Retirer photos' : n.l}</span>
                    {active && (
                      <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#B5945B] rounded-full" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0" ref={ref}>
            {p.account ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => {
                      setPanel(panel === 'bell' ? null : 'bell');
                      if (panel !== 'bell') setTimeout(p.onReadNotifications, 1500);
                    }}
                    aria-label="Notifications"
                    className="relative w-9 h-9 rounded-full hover:bg-[#EAEAE6] text-[#1E1F21] flex items-center justify-center transition"
                  >
                    <Bell className="w-[18px] h-[18px]" />
                    {unread > 0 && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#B5945B]" />}
                  </button>
                  {panel === 'bell' && (
                    <div className="absolute right-0 mt-2 w-[340px] max-w-[90vw] card text-[#1E1F21] shadow-lg overflow-hidden animate-fadeUp">
                      {p.notifications.length === 0 ? (
                        <p className="p-6 text-sm text-[#66686D] text-center">Aucune notification.</p>
                      ) : (
                        <ul className="max-h-[380px] overflow-y-auto divide-y divide-line">
                          {p.notifications.map((n) => (
                            <li key={n.id} className={`px-5 py-4 ${n.read ? '' : 'bg-[#F5EFE4]/70'}`}>
                              <div className="text-sm font-semibold">{n.title}</div>
                              <p className="text-sm text-[#66686D] mt-0.5 leading-relaxed">{n.body}</p>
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
                    className="w-9 h-9 rounded-full bg-[#232426] text-[#D8C194] text-sm font-semibold flex items-center justify-center overflow-hidden border border-[#B5945B]/50"
                    aria-label="Mon compte"
                  >
                    {avatar ? (
                      <img src={avatar} alt={name || 'Profil'} className="w-full h-full object-cover" />
                    ) : (
                      (name || 'S')[0]
                    )}
                  </button>
                  {panel === 'menu' && (
                    <div className="absolute right-0 mt-2 w-56 card text-[#1E1F21] shadow-lg p-2 animate-fadeUp text-sm">
                      <div className="px-3 py-2 text-xs font-medium text-[#66686D] truncate">{name}</div>
                      <button
                        onClick={() => {
                          setPanel(null);
                          p.onNavigate('photos');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#EAEAE6]/70 font-medium"
                      >
                        <Plus className="w-4 h-4 text-[#B5945B]" /> Gérer mes photos
                      </button>
                      {p.account.role === 'client' && (
                        <>
                          <button
                            onClick={() => {
                              setPanel(null);
                              p.onNavigate('client');
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#EAEAE6]/70 font-medium"
                          >
                            <User className="w-4 h-4 text-[#B5945B]" /> Mon profil & messages
                          </button>
                          <button
                            onClick={() => {
                              setPanel(null);
                              p.onOpenScanner();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#EAEAE6]/70 font-medium"
                          >
                            <Ruler className="w-4 h-4 text-[#B5945B]" /> Mes mesures
                          </button>
                        </>
                      )}
                      {p.account.role === 'provider' && (
                        <button
                          onClick={() => {
                            setPanel(null);
                            p.onNavigate('pro');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#EAEAE6]/70 font-medium"
                        >
                          <Store className="w-4 h-4 text-[#B5945B]" /> Mon espace pro
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setPanel(null);
                          p.onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F4F4F2] text-danger font-medium"
                      >
                        <LogOut className="w-4 h-4" /> Déconnexion
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button
                id="header-login"
                onClick={p.onLogin}
                className="px-5 py-2 rounded-full bg-[#232426] hover:bg-[#35373A] text-white text-sm font-semibold transition border border-[#B5945B]/30"
              >
                Connexion
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Barre du bas optimisée téléphone */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F4F4F2]/96 text-[#1E1F21] backdrop-blur-md border-t border-[#DCDCD6] shadow-[0_-4px_20px_rgba(35,36,38,0.06)] safe-bottom"
      >
        <div className="grid grid-cols-4">
          {NAV.map((n) => {
            const active = p.view === n.v;
            return (
              <button
                key={n.v}
                onClick={() => p.onNavigate(n.v)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] transition ${
                  active ? 'text-[#1E1F21] font-bold' : 'text-[#66686D] font-medium'
                }`}
              >
                {active && <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#B5945B]" />}
                <span className={active ? 'text-[#B5945B]' : ''}>{n.icon}</span>
                <span>{n.l}</span>
              </button>
            );
          })}
          <button
            onClick={() =>
              p.account ? (p.account.role === 'provider' ? p.onNavigate('pro') : p.onNavigate('client')) : p.onLogin()
            }
            className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] transition ${
              p.view === 'pro' || p.view === 'client' ? 'text-[#1E1F21] font-bold' : 'text-[#66686D] font-medium'
            }`}
          >
            {(p.view === 'pro' || p.view === 'client') && (
              <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#B5945B]" />
            )}
            <span className={p.view === 'pro' || p.view === 'client' ? 'text-[#B5945B]' : ''}>
              {p.account?.role === 'provider' ? <Store className="w-5 h-5" /> : <User className="w-5 h-5" />}
            </span>
            <span>
              {p.account ? (p.account.role === 'provider' ? 'Espace Pro' : 'Mon profil') : 'Connexion'}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
