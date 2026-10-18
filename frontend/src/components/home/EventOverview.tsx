import React from 'react';
import { Clock, Globe, Users, Trophy, Cpu, Calendar } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';

export const EventOverview: React.FC = () => {
  const highlights = [
    {
      icon: Clock,
      title: "24-Hour Non-Stop Warfare",
      detail: "Continuous offensive and defensive challenge progression testing technical depth and team endurance under real-world time constraints.",
      meta: "1440 MINUTES",
      accent: "text-[#36F58B]",
      borderColor: "hover:border-[#36F58B]/40"
    },
    {
      icon: Globe,
      title: "Worldwide Student Eligibility",
      detail: "Open to passionate undergraduate, postgraduate, and research scholars across accredited universities and colleges globally.",
      meta: "GLOBAL ADMISSION",
      accent: "text-[#3985FF]",
      borderColor: "hover:border-[#3985FF]/40"
    },
    {
      icon: Users,
      title: "1–4 Member Strike Teams",
      detail: "Form multi-disciplinary squads spanning reverse engineering, web security, cryptography, and network forensics. Solo operatives welcome.",
      meta: "SQUAD FORMATION",
      accent: "text-[#36F58B]",
      borderColor: "hover:border-[#36F58B]/40"
    },
    {
      icon: Trophy,
      title: "Dual Division Leaderboard",
      detail: "Unified dynamic challenge scoring engine powering both the overall International Championship and localized National Division podium standings.",
      meta: "DUAL PODIUM",
      accent: "text-[#FF4057]",
      borderColor: "hover:border-[#FF4057]/40"
    },
    {
      icon: Cpu,
      title: "Five Progressive Drops",
      detail: "Structured challenge releases across five operational waves to balance pacing, prevent early lockout, and ensure an exciting final-stretch.",
      meta: "DYNAMIC PHASING",
      accent: "text-[#3985FF]",
      borderColor: "hover:border-[#3985FF]/40"
    },
    {
      icon: Calendar,
      title: "Schedule Status: Q1 2027",
      detail: "Official dates are pending administrative finalization and will be formally notified to pre-registered teams well in advance.",
      meta: "DATES PENDING APPROVAL",
      accent: "text-[#36F58B]",
      borderColor: "hover:border-[#36F58B]/40"
    }
  ];

  return (
    <section id="overview" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="MISSION SPECIFICATIONS"
          title="ENGINEERED FOR ELITE"
          highlightText="CYBERSECURITY OPERATIVES"
          subtitle="A high-intensity simulation calibrated to test real-world offensive tradecraft, forensic reconstruction, and mathematical cryptanalysis."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {highlights.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`cyber-card p-6 sm:p-8 rounded-xs border transition-all duration-300 ${item.borderColor} group`}
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-xs bg-[#11161F] border border-[#F7F9FC]/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Icon size={22} className={item.accent} />
                  </div>
                  <span className="font-mono text-[11px] tracking-wider text-[#8C9BB0] px-2.5 py-1 bg-white/5 rounded-xs">
                    {item.meta}
                  </span>
                </div>

                <h3 className="text-xl font-display font-bold text-[#F7F9FC] mb-3 group-hover:text-white">
                  {item.title}
                </h3>

                <p className="text-sm text-[#8C9BB0] leading-relaxed font-sans font-normal">
                  {item.detail}
                </p>

                <div className="mt-6 pt-4 border-t border-[#F7F9FC]/5 flex items-center justify-between font-mono text-[11px] text-[#8C9BB0]">
                  <span>NODE_SPEC // 0{index + 1}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#36F58B]/50 group-hover:bg-[#36F58B]" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
