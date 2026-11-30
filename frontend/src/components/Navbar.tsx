'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavbarProps {
  xpTotal?: number;
}

export function Navbar({ xpTotal }: NavbarProps) {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Início', icon: '🏠', match: (p: string) => p === '/' },
    {
      href: '/jogar/sobrevivencia/velocidade',
      label: 'Maratona',
      icon: '🎯',
      match: (p: string) => p.startsWith('/jogar'),
    },
    { href: '/ranking', label: 'Ranking', icon: '🏆', match: (p: string) => p.startsWith('/ranking') },
    { href: '/perfil', label: 'Perfil', icon: '👤', match: (p: string) => p.startsWith('/perfil') },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#0f2e85] bg-[#143ba4] text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-white">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-yellow-400 text-lg font-black text-[#143ba4] shadow">
            ⚡
          </span>
          <span className="text-base sm:text-lg leading-tight">
            Cálculo Mental <span className="text-yellow-300">Conectado</span>
          </span>
        </Link>

        {/* Links de navegação */}
        <nav className="flex items-center gap-1 sm:gap-2">
          {links.map((l) => {
            const active = l.match(pathname);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold transition ${active
                    ? 'bg-yellow-400 text-[#0b246b] shadow-md'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
              >
                <span>{l.icon}</span>
                <span className="hidden sm:inline">{l.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Badge XP */}
        {typeof xpTotal === 'number' && (
          <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold text-yellow-300">
            ⚡ {xpTotal} XP
          </span>
        )}
      </div>
    </header>
  );
}
