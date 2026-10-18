import React, { useState, useEffect } from 'react';
import { Menu, X, Shield, Globe, Award, HelpCircle, Layers, ExternalLink } from 'lucide-react';
import { Button } from '../ui/Button';

interface NavbarProps {
  onRegisterClick?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onRegisterClick }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: "HOME", href: "#hero", icon: Globe },
    { label: "COMPETITION", href: "#overview", icon: Shield },
    { label: "TRACKS", href: "#tracks", icon: Layers },
    { label: "TIMELINE", href: "#timeline", icon: Shield },
    { label: "AWARDS", href: "#awards", icon: Award },
    { label: "FAQ", href: "#faq", icon: HelpCircle },
    { label: "ARCHIVE", href: "#gallery", icon: ExternalLink }
  ];

  const handleNavClick = (href: string) => {
    setMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#080A0D]/95 backdrop-blur-md border-b border-[#F7F9FC]/10 py-3 shadow-2xl'
            : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {/* Original XPLOITX Logo */}
            <a
              href="#hero"
              className="flex items-center gap-3 group focus:outline-hidden focus:ring-2 focus:ring-[#36F58B]"
              aria-label="XPLOITX 2027 Homepage"
            >
              <img
                src="/xploitx_logo.png"
                alt="XPLOITX Official Logo"
                className="h-9 sm:h-11 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
              />
              <div className="hidden xl:flex flex-col border-l border-[#F7F9FC]/20 pl-3">
                <span className="font-mono text-[10px] tracking-widest text-[#36F58B] uppercase font-bold">
                  INTERNATIONAL HYBRID CTF
                </span>
                <span className="font-mono text-[9px] text-[#8C9BB0] tracking-wider">
                  PRATHYUSHA ENGINEERING COLLEGE
                </span>
              </div>
            </a>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2" aria-label="Main Navigation">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }}
                  className="px-3 py-2 text-xs xl:text-sm font-mono tracking-wider text-[#8C9BB0] hover:text-[#36F58B] transition-colors relative group"
                >
                  <span>{link.label}</span>
                  <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#36F58B] scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left" />
                </a>
              ))}
            </nav>

            {/* CTA & Mobile Hamburger */}
            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                size="sm"
                as="a"
                href="#register-interest"
                onClick={() => onRegisterClick && onRegisterClick()}
                className="hidden sm:inline-flex text-xs font-mono"
              >
                [ REGISTER // FREE ]
              </Button>

              {/* Hamburger Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-[#F7F9FC] hover:text-[#36F58B] hover:bg-white/5 rounded-xs transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#36F58B]"
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-all duration-300 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-[#080A0D]/90 backdrop-blur-xl"
          onClick={() => setMobileMenuOpen(false)}
        />

        {/* Drawer Content */}
        <div className="relative z-50 h-full max-w-sm w-full bg-[#080A0D] border-r border-[#F7F9FC]/10 flex flex-col justify-between p-6 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between pb-6 border-b border-[#F7F9FC]/10">
              <img
                src="/xploitx_logo.png"
                alt="XPLOITX Official Logo"
                className="h-8 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#8C9BB0] hover:text-[#F7F9FC]"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 px-2 py-2 bg-[#36F58B]/5 border border-[#36F58B]/20 rounded-xs mb-6">
              <span className="font-mono text-[10px] text-[#36F58B] block tracking-wider uppercase font-semibold">
                ● LIVE RADAR // INTERNATIONAL 2027
              </span>
              <span className="font-mono text-[10px] text-[#8C9BB0] block mt-0.5">
                Hybrid Division Registration Open
              </span>
            </div>

            <nav className="flex flex-col gap-2" aria-label="Mobile Navigation Links">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link.href);
                    }}
                    className="flex items-center gap-3 px-3 py-3 text-sm font-mono tracking-wider text-[#F7F9FC] hover:text-[#36F58B] hover:bg-white/5 rounded-xs transition-colors"
                  >
                    <Icon size={16} className="text-[#36F58B]" />
                    <span>{link.label}</span>
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="pt-6 border-t border-[#F7F9FC]/10 space-y-4">
            <Button
              variant="primary"
              size="md"
              as="a"
              href="#register-interest"
              onClick={() => {
                setMobileMenuOpen(false);
                if (onRegisterClick) onRegisterClick();
              }}
              className="w-full text-center"
            >
              [ REGISTER // FREE ]
            </Button>
            <p className="font-mono text-[10px] text-[#8C9BB0] text-center">
              DEPARTMENT OF CYBER SECURITY • PEC CHENNAI
            </p>
          </div>
        </div>
      </div>
    </>
  );
};
