import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAthleticsData } from '../context/AthleticsDataContext';
import type { PageKey } from '../types/athletics';
import { TeamLogo } from './TeamLogo';

interface NavbarProps {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
}

const NAV_ITEMS: { key: PageKey; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'inter-iit', label: 'Inter IIT' },
  { key: 'achievements', label: 'Achievements' },
  { key: 'team', label: 'Our Team' },
];

export function Navbar({ activePage, onNavigate }: NavbarProps) {
  const { trackClick } = useAthleticsData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDarkSurface = activePage === 'inter-iit' || activePage === 'admin';

  const handleSelect = (page: PageKey, label: string) => {
    trackClick({
      targetId: `nav-${page}`,
      label: `Navbar: ${label}`,
      category: 'Navigation',
      destination: page,
    });
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header
      className={`sticky top-0 z-40 h-16 border-b transition-colors duration-200 ${
        isDarkSurface
          ? 'bg-[#0A0A0B]/95 border-[#26262A] text-[#F8F7F4]'
          : 'bg-[#F8F7F4]/95 border-[#E4E2DC] text-[#0D0D0F]'
      } backdrop-blur-sm`}
    >
      <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Brand wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home', 'Home');
          }}
          aria-label="IIT Mandi Athletics Home"
          className="inline-flex items-center shrink-0 whitespace-nowrap"
        >
          <TeamLogo variant={isDarkSurface ? 'dark' : 'light'} />
        </a>

        {/* Clean 4-item primary navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-9">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.key;
            return (
              <a
                key={item.key}
                href={`#${item.key}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect(item.key, item.label);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? isDarkSurface
                      ? 'text-[#F8F7F4]'
                      : 'text-[#0D0D0F]'
                    : isDarkSurface
                      ? 'text-[#A1A1AA] hover:text-[#F8F7F4]'
                      : 'text-[#52525B] hover:text-[#0D0D0F]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 bottom-0 h-[2px] transition-opacity duration-150 ${
                    active ? 'bg-[#D97706] opacity-100' : 'bg-[#D97706] opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className={`md:hidden inline-flex items-center justify-center w-11 h-11 transition-colors cursor-pointer ${
            isDarkSurface
              ? 'text-[#F8F7F4] hover:text-[#F59E0B]'
              : 'text-[#0D0D0F] hover:text-[#D97706]'
          }`}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className={`md:hidden border-b px-4 sm:px-6 py-4 space-y-1 ${
            isDarkSurface
              ? 'bg-[#0A0A0B] border-[#26262A] text-[#F8F7F4]'
              : 'bg-[#F8F7F4] border-[#E4E2DC] text-[#0D0D0F]'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.key;
            return (
              <a
                key={item.key}
                href={`#${item.key}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect(item.key, item.label);
                }}
                aria-current={active ? 'page' : undefined}
                className={`block py-3 px-2 text-base font-medium border-b last:border-b-0 transition-colors ${
                  isDarkSurface ? 'border-[#26262A]' : 'border-[#E4E2DC]'
                } ${active ? 'text-[#D97706]' : ''}`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
