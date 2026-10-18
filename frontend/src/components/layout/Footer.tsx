import React, { useState } from 'react';
import { Mail, Lock, ChevronRight, X } from 'lucide-react';
import { EVENT_DATA } from '../../data/event';

export const Footer: React.FC = () => {
  const [modalContent, setModalContent] = useState<{ title: string; text: string } | null>(null);

  const openModal = (title: string, text: string) => {
    setModalContent({ title, text });
  };

  const closeModal = () => {
    setModalContent(null);
  };

  return (
    <footer className="bg-[#050608] border-t border-[#F7F9FC]/10 pt-16 pb-12 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#F7F9FC]/10">
          
          {/* Col 1 & 2: Brand & Institution Overview */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/xploitx_logo.png"
                alt="XPLOITX Official Logo"
                className="h-10 w-auto object-contain"
              />
            </div>
            
            <p className="text-sm text-[#8C9BB0] leading-relaxed max-w-sm font-sans">
              XPLOITX International Hybrid CTF is an elite 24-hour cybersecurity warfare competition organized by the Department of Cyber Security at Prathyusha Engineering College.
            </p>

            <div className="pt-2 text-xs text-[#8C9BB0] font-mono space-y-1">
              <div>PRATHYUSHA ENGINEERING COLLEGE (AUTONOMOUS)</div>
              <div>Approved by AICTE • Affiliated to Anna University</div>
              <div>NAAC "A" Grade Accredited Institution • NBA Accredited</div>
              <div className="text-[#36F58B]">Chennai, Tamil Nadu, India</div>
            </div>
          </div>

          {/* Col 3: Navigation Links */}
          <div className="space-y-3">
            <h4 className="font-mono text-xs tracking-widest text-[#F7F9FC] uppercase font-bold">
              NAVIGATION
            </h4>
            <ul className="space-y-2 text-xs font-mono text-[#8C9BB0]">
              <li>
                <a href="#hero" className="hover:text-[#36F58B] transition-colors flex items-center gap-1.5">
                  <ChevronRight size={12} className="text-[#36F58B]" /> HOME BRIEFING
                </a>
              </li>
              <li>
                <a href="#overview" className="hover:text-[#36F58B] transition-colors flex items-center gap-1.5">
                  <ChevronRight size={12} className="text-[#36F58B]" /> SPECIFICATIONS
                </a>
              </li>
              <li>
                <a href="#modes" className="hover:text-[#36F58B] transition-colors flex items-center gap-1.5">
                  <ChevronRight size={12} className="text-[#36F58B]" /> HYBRID MODES
                </a>
              </li>
              <li>
                <a href="#tracks" className="hover:text-[#36F58B] transition-colors flex items-center gap-1.5">
                  <ChevronRight size={12} className="text-[#36F58B]" /> 8 CYBER TRACKS
                </a>
              </li>
              <li>
                <a href="#timeline" className="hover:text-[#36F58B] transition-colors flex items-center gap-1.5">
                  <ChevronRight size={12} className="text-[#36F58B]" /> 5-PHASE TIMELINE
                </a>
              </li>
              <li>
                <a href="#awards" className="hover:text-[#36F58B] transition-colors flex items-center gap-1.5">
                  <ChevronRight size={12} className="text-[#36F58B]" /> PODIUM & AWARDS
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Legal & Policies */}
          <div className="space-y-3">
            <h4 className="font-mono text-xs tracking-widest text-[#F7F9FC] uppercase font-bold">
              GOVERNANCE
            </h4>
            <ul className="space-y-2 text-xs font-mono text-[#8C9BB0]">
              <li>
                <button
                  type="button"
                  onClick={() => openModal("COMPETITION RULES & ETHICS", "All participating operatives agree to ethical security practices. Attacking infrastructure outside designated challenge targets, sharing flags between competing teams, generating DoS traffic, or attempting credential theft on host networks results in immediate permanent ban and institutional notification.")}
                  className="hover:text-[#36F58B] transition-colors text-left cursor-pointer flex items-center gap-1.5"
                >
                  <ChevronRight size={12} className="text-[#36F58B]" /> COMPETITION DIRECTIVES
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openModal("DATA PRIVACY & INTEGRITY", "Participant emails, institutional affiliations, and submitted telemetry are used exclusively for official event administration, digital certificate issuance, and authorized sponsor recruitment opportunities. No participant information is sold to third parties.")}
                  className="hover:text-[#36F58B] transition-colors text-left cursor-pointer flex items-center gap-1.5"
                >
                  <ChevronRight size={12} className="text-[#36F58B]" /> PRIVACY & TELEMETRY
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openModal("TERMS OF ENTRY", "Participation is open to eligible undergraduate, postgraduate, and verified research scholars worldwide. Team compositions are fixed once Phase 1 commences. Dynamic point algorithms govern all challenge scoring. Decisions by the organizing jury are final.")}
                  className="hover:text-[#36F58B] transition-colors text-left cursor-pointer flex items-center gap-1.5"
                >
                  <ChevronRight size={12} className="text-[#36F58B]" /> TERMS OF REGISTRATION
                </button>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#36F58B] transition-colors flex items-center gap-1.5">
                  <ChevronRight size={12} className="text-[#36F58B]" /> FREQUENTLY ASKED
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Comms & Connect */}
          <div className="space-y-3">
            <h4 className="font-mono text-xs tracking-widest text-[#F7F9FC] uppercase font-bold">
              COMMUNICATIONS
            </h4>
            
            <div className="flex items-center gap-3 pt-1">
              <a
                href={EVENT_DATA.links.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xs bg-[#11161F] border border-[#F7F9FC]/10 flex items-center justify-center text-[#8C9BB0] hover:text-[#36F58B] hover:border-[#36F58B]/50 transition-colors"
                aria-label="Instagram"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>

              <a
                href={EVENT_DATA.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xs bg-[#11161F] border border-[#F7F9FC]/10 flex items-center justify-center text-[#8C9BB0] hover:text-[#36F58B] hover:border-[#36F58B]/50 transition-colors"
                aria-label="GitHub"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                </svg>
              </a>

              <a
                href={`mailto:${EVENT_DATA.links.supportEmail}`}
                className="w-9 h-9 rounded-xs bg-[#11161F] border border-[#F7F9FC]/10 flex items-center justify-center text-[#8C9BB0] hover:text-[#36F58B] hover:border-[#36F58B]/50 transition-colors"
                aria-label="Support Email"
              >
                <Mail size={18} />
              </a>
            </div>

            <p className="text-[11px] font-mono text-[#8C9BB0] pt-2">
              DISPATCH: <a href={`mailto:${EVENT_DATA.links.supportEmail}`} className="text-[#3985FF] hover:underline">{EVENT_DATA.links.supportEmail}</a>
            </p>
          </div>

        </div>

        {/* Bottom Sub-Footer Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs text-[#8C9BB0]">
          <div>
            &copy; 2027 XPLOITX INTERNATIONAL HYBRID CTF • DEPARTMENT OF CYBER SECURITY • PEC
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#36F58B]" />
              <span>ENCRYPTION: TLS 1.3</span>
            </span>
            <span>•</span>
            <span className="text-[#3985FF]">ALL SYSTEMS OPERATIONAL</span>
          </div>
        </div>

      </div>

      {/* Governance Policy Modal */}
      {modalContent && (
        <div
          className="fixed inset-0 z-50 bg-[#080A0D]/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="max-w-lg w-full cyber-card p-6 sm:p-8 rounded-xs border border-[#36F58B]/50 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#F7F9FC]/10 mb-4">
              <h3 className="font-display font-bold text-lg text-[#F7F9FC] flex items-center gap-2">
                <Lock size={18} className="text-[#36F58B]" />
                {modalContent.title}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="text-[#8C9BB0] hover:text-white"
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </div>
            <p className="text-sm text-[#8C9BB0] leading-relaxed font-sans mb-6">
              {modalContent.text}
            </p>
            <div className="pt-4 border-t border-[#F7F9FC]/10 text-right">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 bg-[#36F58B] text-[#080A0D] font-mono text-xs font-bold rounded-xs cursor-pointer hover:bg-[#36F58B]/90"
              >
                [ ACKNOWLEDGE ]
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
