import React from 'react';
import { Globe, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { Button } from '../ui/Button';

export const ParticipationModes: React.FC = () => {
  return (
    <section id="modes" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="DUAL DEPLOYMENT CHANNELS"
          title="CHOOSE YOUR"
          highlightText="TACTICAL ARENA"
          subtitle="Compete remotely from anywhere across the globe, or assemble on-site at the Prathyusha Engineering College CTF Arena."
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
          
          {/* MODE 1: International Online */}
          <div className="cyber-card p-8 sm:p-10 rounded-xs border border-[#3985FF]/30 relative overflow-hidden flex flex-col justify-between group hover:border-[#3985FF]/70">
            {/* Ambient Corner Accent */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-[#3985FF]/8 rounded-bl-full pointer-events-none transition-opacity duration-300 group-hover:opacity-100" />

            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xs border border-[#3985FF]/30 bg-[#3985FF]/10 text-xs font-mono text-[#3985FF] font-semibold tracking-wider">
                  <Globe size={14} />
                  <span>REMOTE DEPLOYMENT</span>
                </span>
                <span className="font-mono text-xs text-[#8C9BB0]">MODE_01 // GLOBAL</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-display font-bold text-[#F7F9FC] mb-4">
                International Online Division
              </h3>

              <p className="text-[#8C9BB0] text-sm sm:text-base leading-relaxed mb-6 font-sans">
                Compete from your own command center anywhere in the world. Access containerized challenge instances through our high-concurrency cloud platform with zero geographic barriers.
              </p>

              <div className="space-y-3.5 mb-8">
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#F7F9FC]">
                    <strong>Worldwide Eligibility:</strong> Open to verified college & university students internationally.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#F7F9FC]">
                    <strong>Direct Dynamic CTF Portal:</strong> Instant challenge access, flag verification, and scoreboard updates.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#F7F9FC]">
                    <strong>Global Leaderboard Honors:</strong> Full qualification for Overall International Championship podium trophies and distinction certificates.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#F7F9FC]">
                    <strong>Flexible Squad Setup:</strong> 1 to 4 members. Cross-institutional and multi-country squads permitted.
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-[#F7F9FC]/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="font-mono text-xs text-[#3985FF] font-semibold">
                PLATFORM: CLOUD INSTANCES • DISCORD COMMS
              </span>
              <Button variant="secondary" size="sm" as="a" href="#register-interest">
                [ ENLIST ONLINE ]
              </Button>
            </div>
          </div>

          {/* MODE 2: National Offline */}
          <div className="cyber-card p-8 sm:p-10 rounded-xs border border-[#36F58B]/30 relative overflow-hidden flex flex-col justify-between group hover:border-[#36F58B]/70">
            {/* Ambient Corner Accent */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-[#36F58B]/8 rounded-bl-full pointer-events-none transition-opacity duration-300 group-hover:opacity-100" />

            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xs border border-[#36F58B]/30 bg-[#36F58B]/10 text-xs font-mono text-[#36F58B] font-semibold tracking-wider">
                  <MapPin size={14} />
                  <span>ON-CAMPUS WAR ROOM</span>
                </span>
                <span className="font-mono text-xs text-[#8C9BB0]">MODE_02 // REGIONAL</span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-display font-bold text-[#F7F9FC] mb-4">
                National Offline Division
              </h3>

              <p className="text-[#8C9BB0] text-sm sm:text-base leading-relaxed mb-6 font-sans">
                Experience the visceral intensity of live 24-hour hackathon warfare inside the high-tech computing labs and CTF arena at Prathyusha Engineering College in Chennai.
              </p>

              <div className="space-y-3.5 mb-8">
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#F7F9FC]">
                    <strong>Physical Venue Experience:</strong> Dedicated high-speed gigabit LAN, uninterrupted power, and night-shift cyber cafe environment.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#F7F9FC]">
                    <strong>National Division Distinction:</strong> In addition to the global board, offline squads compete for exclusive National Division Awards.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#36F58B] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#F7F9FC]">
                    <strong>Live Stage Valedictory:</strong> In-person awards presentation, mementos, official OD certificates, and faculty networking.
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  <AlertCircle size={18} className="text-[#FF4057] shrink-0 mt-0.5" />
                  <span className="text-sm text-[#8C9BB0]">
                    <strong>Logistics Notice:</strong> Venue capacity is strictly capped. On-site slots are allocated on a verified registration basis subject to administrative approval.
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-[#F7F9FC]/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="font-mono text-xs text-[#36F58B] font-semibold">
                VENUE: PEC CHENNAI • LAB ARENA
              </span>
              <Button variant="primary" size="sm" as="a" href="#register-interest">
                [ ENLIST ON-CAMPUS ]
              </Button>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
