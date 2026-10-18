import React from 'react';
import { Trophy, Medal, Award, ShieldCheck, AlertCircle, BarChart3 } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { EVENT_DATA } from '../../data/event';

export const Awards: React.FC = () => {
  return (
    <section id="awards" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="SOVEREIGN RECOGNITION"
          title="PODIUM DISTINCTION &"
          highlightText="LEADERBOARDS"
          subtitle="Honoring the world's most accomplished student cybersecurity strike teams through verified dynamic scoring and multi-tier distinction."
        />

        {/* Podium Tiers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mb-16">
          
          {/* Silver - 2nd Place */}
          <div className="cyber-card p-6 sm:p-8 rounded-xs border border-[#3985FF]/30 flex flex-col justify-between order-2 md:order-1">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-[#3985FF] font-semibold tracking-wider">
                  RANK #02 // SILVER
                </span>
                <Medal size={28} className="text-[#3985FF]" />
              </div>
              <h3 className="text-2xl font-display font-bold text-[#F7F9FC] mb-2">
                1st Runner-Up
              </h3>
              <p className="text-sm text-[#8C9BB0] mb-6">
                Official Silver Trophy, Distinction Citation, Verifiable International Merit Credentials, and Sponsor Perks.
              </p>
              <div className="p-3 bg-white/5 rounded-xs font-mono text-xs text-[#3985FF]">
                BOUNTY: {EVENT_DATA.eventDetails.prizes.status === 'CONFIRMED' ? 'Confirmed' : 'TBA Upon Formal Sponsor Ratification'}
              </div>
            </div>
            <div className="pt-4 mt-6 border-t border-[#F7F9FC]/10 font-mono text-xs text-[#8C9BB0]">
              TIER: GLOBAL PODIUM
            </div>
          </div>

          {/* Gold - 1st Place (Apex) */}
          <div className="cyber-card p-6 sm:p-8 rounded-xs border-2 border-[#36F58B] shadow-[0_0_35px_-10px_rgba(54,245,139,0.35)] flex flex-col justify-between order-1 md:order-2 md:-translate-y-4">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-[#36F58B] font-bold tracking-wider px-2.5 py-1 bg-[#36F58B]/10 rounded-xs border border-[#36F58B]/40">
                  RANK #01 // CHAMPION
                </span>
                <Trophy size={36} className="text-[#36F58B]" />
              </div>
              <h3 className="text-3xl font-display font-extrabold text-[#F7F9FC] mb-2">
                Grand Champion
              </h3>
              <p className="text-sm text-[#8C9BB0] mb-6">
                Apex Championship Trophy, Sovereign Distinction Honors, Keynote Recognition, Exclusive Sponsor Bounties & Tooling Licenses.
              </p>
              <div className="p-3.5 bg-[#36F58B]/10 border border-[#36F58B]/30 rounded-xs font-mono text-xs text-[#36F58B] font-bold">
                BOUNTY: {EVENT_DATA.eventDetails.prizes.status === 'CONFIRMED' ? 'Confirmed' : 'TBA Upon Formal Sponsor Ratification'}
              </div>
            </div>
            <div className="pt-4 mt-6 border-t border-[#F7F9FC]/10 font-mono text-xs text-[#36F58B] font-semibold">
              TIER: SUPREME BATTLEWORLD CHAMPION
            </div>
          </div>

          {/* Bronze - 3rd Place */}
          <div className="cyber-card p-6 sm:p-8 rounded-xs border border-[#FF4057]/30 flex flex-col justify-between order-3">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-xs text-[#FF4057] font-semibold tracking-wider">
                  RANK #03 // BRONZE
                </span>
                <Award size={28} className="text-[#FF4057]" />
              </div>
              <h3 className="text-2xl font-display font-bold text-[#F7F9FC] mb-2">
                2nd Runner-Up
              </h3>
              <p className="text-sm text-[#8C9BB0] mb-6">
                Official Bronze Trophy, Certificate of Excellence, and Partner Platform Subscriptions.
              </p>
              <div className="p-3 bg-white/5 rounded-xs font-mono text-xs text-[#FF4057]">
                BOUNTY: {EVENT_DATA.eventDetails.prizes.status === 'CONFIRMED' ? 'Confirmed' : 'TBA Upon Formal Sponsor Ratification'}
              </div>
            </div>
            <div className="pt-4 mt-6 border-t border-[#F7F9FC]/10 font-mono text-xs text-[#8C9BB0]">
              TIER: GLOBAL PODIUM
            </div>
          </div>

        </div>

        {/* Division Architecture & Verified Static Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          <div className="lg:col-span-5 space-y-6">
            <div className="cyber-card p-6 sm:p-8 rounded-xs border border-[#F7F9FC]/10">
              <h4 className="text-xl font-display font-bold text-[#F7F9FC] mb-3 flex items-center gap-2">
                <ShieldCheck size={20} className="text-[#36F58B]" />
                Dual Leaderboard Architecture
              </h4>
              <p className="text-sm text-[#8C9BB0] leading-relaxed mb-4">
                Every team solves the same verified challenges under the same dynamic point algorithm. Our scoreboard maintains two distinct synchronized views:
              </p>
              <ul className="space-y-3 text-sm text-[#F7F9FC]">
                <li className="flex items-start gap-2">
                  <span className="text-[#36F58B] font-bold">1.</span>
                  <span><strong>Overall International Board:</strong> Ranks all competing squads worldwide (Online + Offline).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#3985FF] font-bold">2.</span>
                  <span><strong>National Division Board:</strong> Dedicated rankings and awards for on-campus attendees at Prathyusha Engineering College.</span>
                </li>
              </ul>
            </div>

            <div className="p-4 bg-[#11161F] border border-[#F7F9FC]/10 rounded-xs flex items-start gap-3">
              <AlertCircle size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
              <p className="text-xs text-[#8C9BB0] leading-relaxed font-mono">
                NOTICE: Exact prize amounts, cash bounties, and hardware perks are subject to formal confirmation by MoU partners and event sponsors prior to launch.
              </p>
            </div>
          </div>

          {/* Clearly Labelled Static Leaderboard Engine Preview */}
          <div className="lg:col-span-7 cyber-card p-6 sm:p-8 rounded-xs border border-[#F7F9FC]/10">
            <div className="flex items-center justify-between pb-4 border-b border-[#F7F9FC]/10 mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 size={18} className="text-[#36F58B]" />
                <span className="font-mono text-xs font-bold text-[#F7F9FC]">
                  LIVE ENGINE SIMULATION // STATIC INTERFACE PREVIEW
                </span>
              </div>
              <span className="font-mono text-[10px] px-2 py-0.5 bg-[#36F58B]/10 text-[#36F58B] border border-[#36F58B]/30 rounded-xs">
                NON-LIVE SAMPLE
              </span>
            </div>

            <p className="text-xs text-[#8C9BB0] font-mono mb-4">
              During competition hours, this dashboard connects to the live CTF scoring API with real-time flag telemetry and submission auditing.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="text-[#8C9BB0] border-b border-[#F7F9FC]/10">
                    <th className="pb-2">POS</th>
                    <th className="pb-2">SQUAD</th>
                    <th className="pb-2">AFFILIATION</th>
                    <th className="pb-2 text-right">SOLVES</th>
                    <th className="pb-2 text-right">POINTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F7F9FC]/5 text-[#F7F9FC]">
                  <tr className="hover:bg-white/5">
                    <td className="py-2.5 text-[#36F58B] font-bold">#01</td>
                    <td className="py-2.5 font-semibold">SYN_FLOOD_INIT</td>
                    <td className="py-2.5 text-[#8C9BB0]">Global / International</td>
                    <td className="py-2.5 text-right">38</td>
                    <td className="py-2.5 text-right font-bold text-[#36F58B]">4,820</td>
                  </tr>
                  <tr className="hover:bg-white/5">
                    <td className="py-2.5 text-[#3985FF] font-bold">#02</td>
                    <td className="py-2.5 font-semibold">BUFFER_OVERLORDS</td>
                    <td className="py-2.5 text-[#8C9BB0]">PEC Campus / National</td>
                    <td className="py-2.5 text-right">35</td>
                    <td className="py-2.5 text-right font-bold text-[#3985FF]">4,410</td>
                  </tr>
                  <tr className="hover:bg-white/5">
                    <td className="py-2.5 text-[#FF4057] font-bold">#03</td>
                    <td className="py-2.5 font-semibold">CYBER_PHANTOMS</td>
                    <td className="py-2.5 text-[#8C9BB0]">Global / International</td>
                    <td className="py-2.5 text-right">33</td>
                    <td className="py-2.5 text-right font-bold text-[#FF4057]">4,150</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-[#F7F9FC]/10 flex items-center justify-between text-[11px] font-mono text-[#8C9BB0]">
              <span>TIE-BREAK: STRICT TIMESTAMP OF LAST VALID SOLVE</span>
              <span className="text-[#36F58B]">SCOREBOARD_STATUS: ACTIVE</span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
