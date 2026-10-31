import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, Compass, Home, LogOut, MessageCircle, Ruler, ShieldCheck, Store, User } from 'lucide-react';
import { Account, AppNotification, Currency } from '../types';

export type View = 'home' | 'explore' | 'shop' | 'pro' | 'admin';

interface Props {
  view: View;
  onNavigate: (v: View) => void;
  account: Account | null;
  currency: Currency;
  onCurrency: (c: Currency) => void;
  notifications: AppNotification[];
  onReadNotifications: () => void;
  onSignup: () => void;
  onLogin?: () => void;
  onBecomePro: () => void;
  onLogout: () => void;
  onOpenChat: () => void;
  onOpenScanner: () => void;
  onAdminLogin: () => void;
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

export const Header: React.FC<Props> = (p) => {
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  const bellRef = useOutside(() => setBell(false));
  const menuRef = useOutside(() => setMenu(false));
  const unread = p.notifications.filter((n) => !n.read).length;

  const nav: { v: View; l: string }[] = [
    { v: 'home', l: 'Éditorial' },
    { v: 'explore', l: 'Maisons & Studios' },
    { v: 'shop', l: 'Étoffes & Soins' },
  ];

  const name = p.account ? ('firstName' in p.account ? p.account.firstName : '') : '';

  return (
    <>
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur-xl border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center gap-6">
          <button onClick={() => p.onNavigate('home')} className="flex items-center gap-2.5 shrink-0 group" aria-label="SIKA accueil">
            <span className="w-9 h-9 rounded-xl bg-ink text-saffron flex items-center justify-center font-editorial italic text-2xl leading-none shadow-xs group-hover:bg-saffron group-hover:text-ink transition-colors">
              S
            </span>
            <div className="text-left leading-none">
              <span className="font-black text-2xl tracking-[-0.05em] block">SIKA</span>
              <span className="text-[9px] font-bold uppercase tracking-[0.26em] text-muted block mt-0.5">Lomé · 228</span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 ml-2">
            {nav.map((n) => (
              <button
                key={n.v}
                onClick={() => p.onNavigate(n.v)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                  p.view === n.v ? 'bg-ink text-white' : 'text-ink-2 hover:bg-white'
                }`}
              >
                {n.l}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <select
              aria-label="Devise"
              value={p.currency}
              onChange={(e) => p.onCurrency(e.target.value as Currency)}
              className="hidden sm:block bg-white/70 border border-line text-xs font-bold px-3 py-2 rounded-full hover:border-ink outline-none cursor-pointer"
            >
              <option value="XOF">FCFA (XOF)</option>
              <option value="EUR">EUR (€)</option>
              <option value="USD">USD ($)</option>
            </select>

            {p.account?.role !== 'provider' && p.account?.role !== 'admin' && (
              <button
                onClick={p.onBecomePro}
                className="hidden lg:inline-flex px-3.5 py-2 rounded-full text-xs font-bold uppercase tracking-wider text-ink-2 hover:bg-white transition"
              >
                Inscrire ma Maison
              </button>
            )}

            <button
              onClick={p.onOpenScanner}
              title="Scanner Morphologique IA"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-line bg-white hover:border-ink text-xs font-bold transition"
            >
              <Ruler className="w-3.5 h-3.5 text-trust" />
              <span className="hidden xl:inline">Mesures IA</span>
            </button>

            <button
              onClick={p.onOpenChat}
              aria-label="Conciergerie & Messages"
              title="Messages & Inspiration Pinterest"
              className="w-10 h-10 rounded-full hover:bg-white border border-transparent hover:border-line flex items-center justify-center transition"
            >
              <MessageCircle className="w-[18px] h-[18px]" />
            </button>

            {p.account && (
              <div className="relative" ref={bellRef}>
                <button
                  id="notif-bell"
                  onClick={() => {
                    setBell((b) => !b);
                    if (!bell) setTimeout(p.onReadNotifications, 1500);
                  }}
                  aria-label="Notifications"
                  className="relative w-10 h-10 rounded-full hover:bg-white flex items-center justify-center transition"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unread > 0 && (
                    <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                      {unread}
                    </span>
                  )}
                </button>
                {bell && (
                  <div className="absolute right-0 mt-2 w-[340px] max-w-[90vw] card shadow-2xl overflow-hidden animate-fadeUp">
                    <div className="px-5 py-4 border-b border-line font-bold">Notifications SIKA</div>
                    {p.notifications.length === 0 ? (
                      <p className="p-6 text-sm text-muted text-center">Aucune notification pour l’instant.</p>
                    ) : (
                      <ul className="max-h-[380px] overflow-y-auto divide-y divide-line">
                        {p.notifications.map((n) => (
                          <li key={n.id} className={`px-5 py-4 flex gap-3 ${n.read ? '' : 'bg-saffron/10'}`}>
                            <span
                              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                                n.tone === 'success' ? 'bg-trust' : n.tone === 'warning' ? 'bg-danger' : 'bg-saffron'
                              }`}
                            />
                            <div>
                              <div className="text-sm font-semibold">{n.title}</div>
                              <p className="text-xs text-muted mt-0.5 leading-relaxed">{n.body}</p>
                              <div className="text-[11px] text-muted mt-1">
                                {new Date(n.createdAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {p.account ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border border-line bg-white hover:shadow-md transition"
                >
                  <span className="w-7 h-7 rounded-full bg-ink text-saffron text-xs font-bold flex items-center justify-center">
                    {(name || 'A')[0]}
                  </span>
                  <span className="hidden sm:block text-sm font-semibold">{name || 'Admin'}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-60 card shadow-2xl p-2 animate-fadeUp text-sm">
                    {p.account.role === 'client' && (
                      <>
                        <div className="px-3 py-2 text-xs text-muted">
                          Membre {p.account.gender === 'femme' ? 'Femme' : 'Homme'} · {p.account.city}
                        </div>
                        <button
                          onClick={() => {
                            setMenu(false);
                            p.onOpenScanner();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper"
                        >
                          <Ruler className="w-4 h-4" /> Mon Passeport Morpho
                        </button>
                      </>
                    )}
                    {p.account.role === 'provider' && (
                      <button
                        onClick={() => {
                          setMenu(false);
                          p.onNavigate('pro');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper"
                      >
                        <Store className="w-4 h-4" /> Mon Espace Maison
                      </button>
                    )}
                    {p.account.role === 'admin' && (
                      <button
                        onClick={() => {
                          setMenu(false);
                          p.onNavigate('admin');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper"
                      >
                        <ShieldCheck className="w-4 h-4" /> Comité de Vérification
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setMenu(false);
                        p.onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper text-danger"
                    >
                      <LogOut className="w-4 h-4" /> Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {p.onLogin && (
                  <button
                    onClick={p.onLogin}
                    className="hidden sm:inline-flex px-3.5 py-2 rounded-full text-sm font-semibold hover:bg-white transition"
                  >
                    Connexion
                  </button>
                )}
                <button id="header-signup" onClick={p.onSignup} className="btn-ink !py-2.5 !px-4">
                  <User className="w-4 h-4" /> <span className="hidden sm:inline">Rejoindre SIKA</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Bottom Mobile Tab Bar (Ergonomie à une main) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-line px-3 py-2 flex items-center justify-around shadow-[0_-8px_24px_rgba(14,14,12,0.06)]"
      >
        <button
          onClick={() => p.onNavigate('home')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
            p.view === 'home' ? 'text-ink font-extrabold' : 'text-muted'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Accueil</span>
        </button>
        <button
          onClick={() => p.onNavigate('explore')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
            p.view === 'explore' ? 'text-ink font-extrabold' : 'text-muted'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>Maisons</span>
        </button>
        <button
          onClick={() => p.onNavigate('shop')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${
            p.view === 'shop' ? 'text-ink font-extrabold' : 'text-muted'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Étoffes</span>
        </button>
        <button
          onClick={p.onOpenScanner}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold text-trust"
        >
          <Ruler className="w-4 h-4" />
          <span>Mesures IA</span>
        </button>
        <button
          onClick={() => (p.account ? (p.account.role === 'provider' ? p.onNavigate('pro') : p.onOpenChat()) : (p.onLogin || p.onSignup)())}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold text-muted"
        >
          <User className="w-4 h-4" />
          <span>{p.account ? 'Profil' : 'Compte'}</span>
        </button>
      </nav>
    </>
  );
};
