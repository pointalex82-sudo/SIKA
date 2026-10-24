import React, { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, LogOut, MessageCircle, Ruler, ShieldCheck, Store, User } from 'lucide-react';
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
    { v: 'home', l: 'Accueil' },
    { v: 'explore', l: 'Artisans' },
    { v: 'shop', l: 'Boutique' },
  ];

  const name = p.account ? ('firstName' in p.account ? p.account.firstName : '') : '';

  return (
    <header className="sticky top-0 z-50 bg-paper/85 backdrop-blur-xl border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center gap-6">
        <button onClick={() => p.onNavigate('home')} className="flex items-center gap-2 shrink-0" aria-label="FitAdvisor accueil">
          <span className="w-8 h-8 rounded-lg bg-ink text-saffron flex items-center justify-center font-black text-lg leading-none">F</span>
          <span className="font-extrabold text-xl tracking-tight">FitAdvisor</span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {nav.map((n) => (
            <button
              key={n.v}
              onClick={() => p.onNavigate(n.v)}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition ${p.view === n.v ? 'bg-ink text-white' : 'text-ink-2 hover:bg-white'}`}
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
            className="hidden sm:block bg-transparent text-sm font-semibold px-2 py-2 rounded-full hover:bg-white outline-none cursor-pointer"
          >
            <option value="XOF">FCFA</option>
            <option value="EUR">EUR €</option>
            <option value="USD">USD $</option>
          </select>

          {p.account?.role !== 'provider' && p.account?.role !== 'admin' && (
            <button onClick={p.onBecomePro} className="hidden lg:inline-flex px-3.5 py-2 rounded-full text-sm font-semibold hover:bg-white transition">
              Devenir prestataire
            </button>
          )}

          <button onClick={p.onOpenChat} aria-label="Messages" className="w-10 h-10 rounded-full hover:bg-white flex items-center justify-center transition">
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
                  <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">{unread}</span>
                )}
              </button>
              {bell && (
                <div className="absolute right-0 mt-2 w-[340px] max-w-[90vw] card shadow-2xl overflow-hidden animate-fadeUp">
                  <div className="px-5 py-4 border-b border-line font-bold">Notifications</div>
                  {p.notifications.length === 0 ? (
                    <p className="p-6 text-sm text-muted text-center">Rien de nouveau pour l’instant.</p>
                  ) : (
                    <ul className="max-h-[380px] overflow-y-auto divide-y divide-line">
                      {p.notifications.map((n) => (
                        <li key={n.id} className={`px-5 py-4 flex gap-3 ${n.read ? '' : 'bg-saffron/10'}`}>
                          <span
                            className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.tone === 'success' ? 'bg-trust' : n.tone === 'warning' ? 'bg-danger' : 'bg-saffron'}`}
                          />
                          <div>
                            <div className="text-sm font-semibold">{n.title}</div>
                            <p className="text-xs text-muted mt-0.5 leading-relaxed">{n.body}</p>
                            <div className="text-[11px] text-muted mt-1">{new Date(n.createdAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</div>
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
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border border-line bg-white hover:shadow-md transition">
                <span className="w-7 h-7 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center">{(name || 'A')[0]}</span>
                <span className="hidden sm:block text-sm font-semibold">{name || 'Admin'}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-60 card shadow-2xl p-2 animate-fadeUp text-sm">
                  {p.account.role === 'client' && (
                    <>
                      <div className="px-3 py-2 text-xs text-muted">Profil {p.account.gender === 'femme' ? 'Femme' : 'Homme'} · {p.account.city}</div>
                      <button onClick={() => { setMenu(false); p.onOpenScanner(); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper">
                        <Ruler className="w-4 h-4" /> Mes mensurations
                      </button>
                    </>
                  )}
                  {p.account.role === 'provider' && (
                    <button onClick={() => { setMenu(false); p.onNavigate('pro'); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper">
                      <Store className="w-4 h-4" /> Mon espace pro
                    </button>
                  )}
                  {p.account.role === 'admin' && (
                    <button onClick={() => { setMenu(false); p.onNavigate('admin'); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper">
                      <ShieldCheck className="w-4 h-4" /> Console de vérification
                    </button>
                  )}
                  <button onClick={() => { setMenu(false); p.onLogout(); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-paper text-danger">
                    <LogOut className="w-4 h-4" /> Se déconnecter
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button id="header-signup" onClick={p.onSignup} className="btn-ink !py-2.5 !px-4">
                <User className="w-4 h-4" /> <span className="hidden sm:inline">S’inscrire</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* mobile nav */}
      <nav className="md:hidden flex gap-1 px-4 pb-2.5 overflow-x-auto no-scrollbar">
        {nav.map((n) => (
          <button key={n.v} onClick={() => p.onNavigate(n.v)} className={`chip !py-1.5 ${p.view === n.v ? 'chip-active' : ''}`}>
            {n.l}
          </button>
        ))}
        {p.account?.role === 'provider' && (
          <button onClick={() => p.onNavigate('pro')} className={`chip !py-1.5 ${p.view === 'pro' ? 'chip-active' : ''}`}>Espace pro</button>
        )}
      </nav>
    </header>
  );
};
