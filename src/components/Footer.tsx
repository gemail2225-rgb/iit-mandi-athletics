import type { PageKey } from '../types/athletics';
import { useAthleticsData } from '../context/AthleticsDataContext';
import { isSafeSocialUrl, normalizeSocialUrl } from '../utils/siteContent';
import { TeamLogo } from './TeamLogo';

interface FooterProps {
  onNavigate: (page: PageKey) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { siteContent, trackClick } = useAthleticsData();

  const navLinks: { key: PageKey; label: string }[] = [
    { key: 'home', label: 'Home' },
    { key: 'inter-iit', label: 'Inter IIT Sports Meet' },
    { key: 'achievements', label: 'Achievements' },
    { key: 'team', label: 'Our Team & Gallery' },
  ];

  const safeSocialLinks = siteContent.socialLinks
    .map((social) => ({ ...social, url: normalizeSocialUrl(social.url) }))
    .filter((social) => social.label.trim().length > 0 && isSafeSocialUrl(social.url));

  const trimmedEmail = siteContent.contactEmail.trim();
  const isDirectEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

  return (
    <footer className="bg-[#0A0A0B] text-[#F8F7F4] border-t border-[#26262A]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#26262A]">
          {/* Brand column */}
          <div className="md:col-span-5 space-y-4">
            <TeamLogo variant="dark" />
            {siteContent.footerDescription.trim() && (
              <p className="text-sm text-[#A1A1AA] max-w-md leading-relaxed">
                {siteContent.footerDescription}
              </p>
            )}
            {siteContent.campusLocation.trim() && (
              <p className="text-xs text-[#71717A] font-mono">{siteContent.campusLocation}</p>
            )}
          </div>

          {/* Site links */}
          <div className="md:col-span-3">
            <h2 className="text-xs font-mono tracking-[0.16em] uppercase text-[#A1A1AA] mb-4">
              Sections
            </h2>
            <ul className="space-y-2.5 text-sm">
              {navLinks.map((link) => (
                <li key={link.key}>
                  <a
                    href={`#${link.key}`}
                    onClick={(e) => {
                      e.preventDefault();
                      trackClick({
                        targetId: `footer-nav-${link.key}`,
                        label: `Footer: ${link.label}`,
                        category: 'Navigation',
                        destination: link.key,
                      });
                      onNavigate(link.key);
                    }}
                    className="text-[#D4D4D8] hover:text-[#F59E0B] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="md:col-span-4 space-y-4">
            <h2 className="text-xs font-mono tracking-[0.16em] uppercase text-[#A1A1AA]">
              Track &amp; Contact
            </h2>
            {(siteContent.trainingGround.trim() || trimmedEmail) && (
              <div className="text-sm text-[#D4D4D8] space-y-1.5">
                {siteContent.trainingGround.trim() && <p>{siteContent.trainingGround}</p>}
                {trimmedEmail &&
                  (isDirectEmail ? (
                    <a
                      href={`mailto:${trimmedEmail}`}
                      onClick={() =>
                        trackClick({
                          targetId: 'footer-contact-email',
                          label: 'Footer: Contact Email',
                          category: 'Social & Contact',
                          destination: 'mailto',
                        })
                      }
                      className="inline-block text-[#F59E0B] hover:underline underline-offset-4"
                    >
                      {trimmedEmail}
                    </a>
                  ) : (
                    <p className="text-[#F59E0B]">{trimmedEmail}</p>
                  ))}
              </div>
            )}
            {safeSocialLinks.length > 0 && (
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-[#A1A1AA]">
                {safeSocialLinks.map((social, idx) => (
                  <a
                    key={`${social.label}-${idx}`}
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackClick({
                        targetId: `footer-social-${social.label}`,
                        label: `Footer: ${social.label}`,
                        category: 'Social & Contact',
                        destination: 'external',
                      })
                    }
                    className="group inline-flex items-baseline gap-1.5 hover:text-[#F8F7F4] transition-colors"
                  >
                    <span className="underline underline-offset-4 decoration-[#3F3F46] group-hover:decoration-[#F59E0B]">
                      {social.label}
                    </span>
                    {social.handle.trim() && (
                      <span className="text-[#71717A] group-hover:text-[#D4D4D8]">
                        {social.handle}
                      </span>
                    )}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom quiet bar */}
        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#71717A]">
          <p>{siteContent.copyrightText}</p>
          <div className="flex items-center gap-4">
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('admin');
              }}
              className="text-[#A1A1AA] hover:text-[#F59E0B] transition-colors"
            >
              Coordinator Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
