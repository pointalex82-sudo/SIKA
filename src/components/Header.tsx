import React, { useEffect, useRef, useState } from 'react';
import { Bell, Compass, Home, LogOut, Ruler, Store, User } from 'lucide-react';
import { Account, AppNotification } from '../types';

export type View = 'home' | 'explore' | 'shop' | 'pro';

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
  { v: 'shop', l: 'Boutique', icon: <Store className="w-5 h-5" /> },
];

export const Header: React.FC<Props> = (p) => {
  const [panel, setPanel] = useState<null | 'menu' | 'bell'>(null);
  const ref = useOutside(() => setPanel(null));
  const unread = p.notifications.filter((n) => !n.read).length;
  const name = p.account && 'firstName' in p.account ? p.account.firstName : '';

  return (
    <>
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur-xl border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-6">
          <button onClick={() => p.onNavigate('home')} className="flex items-center gap-2 shrink-0" aria-label="SIKA accueil">
            <span className="w-7 h-7 rounded-lg bg-ink text-saffron flex items-center justify-center font-editorial italic text-lg leading-none">S</span>
            <span className="font-extrabold text-lg tracking-tight">SIKA</span>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => (
              <button
                key={n.v}
                onClick={() => p.onNavigate(n.v)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${p.view === n.v ? 'bg-ink text-white' : 'text-ink-2 hover:bg-white'}`}
              >
                {n.l}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1" ref={ref}>
            {p.account ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => {
                      setPanel(panel === 'bell' ? null : 'bell');
                      if (panel !== 'bell') setTimeout(p.onReadNotifications, 1500);
                    }}
                    aria-label="Notifications"
                    className="relative w-9 h-9 rounded-full hover:bg-white flex items-center justify-center"
                  >
                    <Bell className="w-[17px] h-[17px]" />
                    {unread > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-danger" />}
                  </button>
                  {panel === 'bell' && (
                    <div className="absolute right-0 mt-2 w-[320px] max-w-[90vw] card shadow-xl overflow-hidden animate-fadeUp">
                      {p.notifications.length === 0 ? (
                        <p className="p-5 text-sm text-muted text-center">Aucune notification.</p>
                      ) : (
                        <ul className="max-h-[360px] overflow-y-auto divide-y divide-line">
                          {p.notifications.map((n) => (
                            <li key={n.id} className={`px-4 py-3 ${n.read ? '' : 'bg-saffron/10'}`}>
                              <div className="text-sm font-semibold">{n.title}</div>
                              <p className="text-xs text-muted mt-0.5 leading-relaxed">{n.body}</p>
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
                    className="w-9 h-9 rounded-full bg-ink text-saffron text-sm font-bold flex items-center justify-center"
                    aria-label="Mon compte"
                  >
                    {(name || 'S')[0]}
                  </button>
                  {panel === 'menu' && (
                    <div className="absolute right-0 mt-2 w-52 card shadow-xl p-1.5 animate-fadeUp text-sm">
                      <div className="px-3 py-2 text-xs text-muted truncate">{name}</div>
                      {p.account.role === 'client' && (
                        <button onClick={() => { setPanel(null); p.onOpenScanner(); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-paper">
                          <Ruler className="w-4 h-4" /> Mes mesures
                        </button>
                      )}
                      {p.account.role === 'provider' && (
                        <button onClick={() => { setPanel(null); p.onNavigate('pro'); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-paper">
                          <Store className="w-4 h-4" /> Mon espace pro
                        </button>
                      )}
                      <button onClick={() => { setPanel(null); p.onLogout(); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-paper text-danger">
                        <LogOut className="w-4 h-4" /> Déconnexion
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button id="header-login" onClick={p.onLogin} className="btn-ink !py-2 !px-4">
                Connexion
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Barre du bas sur mobile : 4 entrées, pouce-friendly */}
      <nav aria-label="Navigation mobile" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-line safe-bottom">
        <div className="grid grid-cols-4">
          {NAV.map((n) => (
            <button
              key={n.v}
              onClick={() => p.onNavigate(n.v)}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${p.view === n.v ? 'text-ink font-semibold' : 'text-muted'}`}
            >
              {n.icon}
              {n.l}
            </button>
          ))}
          <button
            onClick={() => (p.account ? (p.account.role === 'provider' ? p.onNavigate('pro') : p.onOpenScanner()) : p.onLogin())}
            className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${p.view === 'pro' ? 'text-ink font-semibold' : 'text-muted'}`}
          >
            <User className="w-5 h-5" />
            {p.account ? 'Compte' : 'Connexion'}
          </button>
        </div>
      </nav>
    </>
  );
};
