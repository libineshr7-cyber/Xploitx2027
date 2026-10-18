import React from 'react';
import { ExternalLink, Handshake, Shield, Sparkles } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { SPONSORS_DATA, type SponsorItem } from '../../data/sponsors';

export const Sponsors: React.FC = () => {
  const sponsors = SPONSORS_DATA.filter(s => s.category === 'SPONSOR');
  const mouPartners = SPONSORS_DATA.filter(s => s.category === 'INDUSTRY_MOU');
  const mediaPartners = SPONSORS_DATA.filter(s => s.category === 'DIGITAL_PARTNER' || s.category === 'COMMUNITY_PARTNER');

  const renderLogoCard = (item: SponsorItem) => {
    const cardContent = (
      <div className="cyber-card p-4 sm:p-5 rounded-xs border border-[#F7F9FC]/10 flex flex-col items-center justify-center text-center h-32 sm:h-36 transition-all duration-300 hover:border-[#36F58B]/50 hover:bg-[#11161F] group">
        <div className="h-14 sm:h-16 w-full flex items-center justify-center mb-2 overflow-hidden px-2">
          <img
            src={item.logo}
            alt={`${item.name} Logo`}
            className="max-h-full max-w-full object-contain filter grayscale contrast-125 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-300"
            loading="lazy"
          />
        </div>
        <span className="font-mono text-xs font-semibold text-[#F7F9FC] group-hover:text-[#36F58B] transition-colors truncate max-w-full">
          {item.name}
        </span>
        {item.tagline && (
          <span className="font-mono text-[9px] text-[#8C9BB0] truncate max-w-full">
            {item.tagline}
          </span>
        )}
      </div>
    );

    if (item.website) {
      return (
        <a
          key={item.name}
          href={item.website}
          target="_blank"
          rel="noopener noreferrer"
          className="block focus:outline-hidden focus:ring-2 focus:ring-[#36F58B]"
          aria-label={`Visit ${item.name} website`}
        >
          {cardContent}
        </a>
      );
    }

    return <div key={item.name}>{cardContent}</div>;
  };

  return (
    <section id="sponsors" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="STRATEGIC ECOSYSTEM"
          title="GENUINE SPONSORS &"
          highlightText="MoU ALLIANCES"
          subtitle="Collaborating with established cybersecurity organizations, threat intelligence laboratories, and industry leaders."
        />

        {/* 1. Official Sponsors */}
        <div className="mb-14">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles size={18} className="text-[#36F58B]" />
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#F7F9FC] uppercase tracking-wide">
              Official Sponsors & Cyber Tooling Providers
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {sponsors.map(renderLogoCard)}
          </div>
        </div>

        {/* 2. Industry MoU Partners */}
        <div className="mb-14">
          <div className="flex items-center gap-2 mb-6">
            <Handshake size={18} className="text-[#3985FF]" />
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#F7F9FC] uppercase tracking-wide">
              Department Industry MoU Partners
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {mouPartners.map(renderLogoCard)}
          </div>
        </div>

        {/* 3. Digital & Community Partners */}
        <div>
          <div className="flex items-center gap-2 mb-6">
            <Shield size={18} className="text-[#36F58B]" />
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#F7F9FC] uppercase tracking-wide">
              Digital & Community Alliances
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-2xl">
            {mediaPartners.map(renderLogoCard)}
          </div>
        </div>

        {/* Partnership Invitation Banner */}
        <div className="mt-16 p-6 sm:p-8 rounded-xs border border-[#36F58B]/30 bg-[#11161F]/60 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-left">
            <h4 className="text-lg font-display font-bold text-[#F7F9FC] mb-1">
              Interested in Sponsoring XPLOITX 2027 International Edition?
            </h4>
            <p className="text-sm text-[#8C9BB0] font-sans">
              Engage with over 1,000+ vetted student cybersecurity researchers, offensive developers, and prospective talent.
            </p>
          </div>
          <a
            href="mailto:contact@xploitxctf.me?subject=XPLOITX%202027%20Sponsorship%20Inquiry"
            className="px-5 py-2.5 bg-[#36F58B] text-[#080A0D] font-mono text-xs font-bold rounded-xs hover:bg-[#36F58B]/90 hover:shadow-[0_0_20px_rgba(54,245,139,0.4)] transition-all shrink-0 inline-flex items-center gap-2"
          >
            <span>[ PARTNERSHIP INQUIRIES ]</span>
            <ExternalLink size={14} />
          </a>
        </div>

      </div>
    </section>
  );
};
