import React, { useState } from 'react';
import { Zap, Flame, Target } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { PHASES_DATA } from '../../data/phases';

export const MissionTimeline: React.FC = () => {
  const [selectedPhase, setSelectedPhase] = useState<number>(1);

  return (
    <section id="timeline" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="TACTICAL SCHEDULING"
          title="FIVE-PHASE PROGRESSIVE"
          highlightText="CHALLENGE DROPS"
          subtitle="Challenges unlock sequentially across 24 hours to test endurance, prevent immediate hoarding, and culminate in an intense apex finale."
        />

        {/* Phase Selector Tabs (Mobile & Desktop Friendly) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-3 mb-10">
          {PHASES_DATA.map((p) => {
            const isSelected = selectedPhase === p.phase;
            return (
              <button
                key={p.phase}
                type="button"
                onClick={() => setSelectedPhase(p.phase)}
                className={`p-3 sm:p-4 text-left rounded-xs border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-[#11161F] border-[#36F58B] shadow-[0_0_20px_-5px_rgba(54,245,139,0.3)]'
                    : 'bg-[#080A0D] border-[#F7F9FC]/10 hover:border-[#F7F9FC]/30 text-[#8C9BB0]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-[#8C9BB0] mb-1">
                  <span>PHASE // 0{p.phase}</span>
                  {p.phase === 5 ? (
                    <span className="text-[#FF4057] font-bold">APEX</span>
                  ) : (
                    <span className="text-[#36F58B]">WAVE</span>
                  )}
                </div>
                <div className="font-display font-bold text-sm sm:text-base text-[#F7F9FC]">
                  {p.badge}
                </div>
              </button>
            );
          })}
        </div>

        {/* Timeline Visualization: Connecting Vertical Line with Phase Cards */}
        <div className="relative pl-6 sm:pl-10 md:pl-12 border-l-2 border-[#36F58B]/20 space-y-8 sm:space-y-12">
          {PHASES_DATA.map((phase) => {
            const isCurrent = selectedPhase === phase.phase;
            const isApex = phase.phase === 5;

            return (
              <div
                key={phase.phase}
                className={`relative transition-all duration-300 ${
                  isCurrent ? 'opacity-100 scale-[1.01]' : 'opacity-70 hover:opacity-95'
                }`}
              >
                {/* Node Marker on the Line */}
                <div
                  className={`absolute -left-[31px] sm:-left-[47px] md:-left-[55px] top-1.5 w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                    isCurrent
                      ? isApex
                        ? 'bg-[#FF4057] border-white shadow-[0_0_20px_#FF4057]'
                        : 'bg-[#36F58B] border-white shadow-[0_0_20px_#36F58B]'
                      : 'bg-[#11161F] border-[#8C9BB0]/40 text-[#8C9BB0]'
                  }`}
                >
                  <span className={`font-mono text-xs font-bold ${isCurrent ? 'text-[#080A0D]' : 'text-[#8C9BB0]'}`}>
                    {phase.phase}
                  </span>
                </div>

                {/* Phase Content Box */}
                <div
                  className={`cyber-card p-6 sm:p-8 rounded-xs border ${
                    isCurrent
                      ? isApex
                        ? 'border-[#FF4057]/60 shadow-[0_10px_35px_-10px_rgba(255,64,87,0.2)]'
                        : 'border-[#36F58B]/60 shadow-[0_10px_35px_-10px_rgba(54,245,139,0.2)]'
                      : 'border-[#F7F9FC]/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs tracking-wider text-[#36F58B] font-semibold">
                      {phase.codename}
                    </span>
                    <span className="font-mono text-xs text-[#8C9BB0] px-2.5 py-1 bg-white/5 rounded-xs">
                      {phase.periodLabel}
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-display font-bold text-[#F7F9FC] mb-2">
                    {phase.title}
                  </h3>

                  <div className="flex items-center gap-2 font-mono text-xs text-[#3985FF] mb-4">
                    <Target size={14} />
                    <span>PRIMARY FOCUS: {phase.focus}</span>
                  </div>

                  <p className="text-sm sm:text-base text-[#8C9BB0] leading-relaxed mb-6 font-sans">
                    {phase.description}
                  </p>

                  <div className="pt-4 border-t border-[#F7F9FC]/10 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                    <span className="text-[#F7F9FC] flex items-center gap-1.5">
                      <Zap size={14} className="text-[#36F58B]" />
                      <span>{phase.challengeImpact}</span>
                    </span>
                    {isApex ? (
                      <span className="text-[#FF4057] font-semibold flex items-center gap-1">
                        <Flame size={14} /> SCOREBOARD FREEZE ACTIVE
                      </span>
                    ) : (
                      <span className="text-[#8C9BB0]">
                        DYNAMIC POINT DECAY ACTIVE
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
