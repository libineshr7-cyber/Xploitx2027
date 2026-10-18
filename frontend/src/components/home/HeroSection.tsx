import React from 'react';
import { Shield, Globe, Users, Clock, ArrowRight, Terminal } from 'lucide-react';
import { CyberGlobe } from './CyberGlobe';
import { Button } from '../ui/Button';
import { EVENT_DATA } from '../../data/event';

export const HeroSection: React.FC = () => {
  return (
    <section
      id="hero"
      className="relative min-h-[92vh] lg:min-h-screen w-full flex items-center justify-center pt-28 pb-16 lg:py-24 overflow-hidden cyber-grid"
    >
      {/* Background Radial Glow Accents (Strict Palette) */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#3985FF]/8 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[400px] h-[400px] bg-[#36F58B]/6 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-20 right-10 w-[350px] h-[350px] bg-[#FF4057]/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Bold Editorial Content (Dominant & Highly Readable) */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            
            {/* Top Tactical Status Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xs border border-[#36F58B]/30 bg-[#36F58B]/5 mb-6 backdrop-blur-xs">
              <span className="w-2 h-2 rounded-full bg-[#36F58B] shadow-[0_0_8px_#36F58B] animate-ping" />
              <span className="font-mono text-xs tracking-widest text-[#36F58B] uppercase font-semibold">
                GLOBAL INVASION PROTOCOL // 2027
              </span>
              <span className="text-[#8C9BB0] font-mono text-xs">|</span>
              <span className="font-mono text-xs text-[#F7F9FC]">
                INTERNATIONAL HYBRID
              </span>
            </div>

            {/* Dominant Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl xl:text-7xl font-display font-extrabold tracking-tight text-[#F7F9FC] leading-[1.05] uppercase">
              BREAK THE LIMITS.{' '}
              <span className="text-[#36F58B] block mt-1">
                SECURE THE FUTURE.
              </span>
            </h1>

            {/* Supporting Copy */}
            <p className="mt-6 text-base sm:text-lg md:text-xl text-[#8C9BB0] max-w-2xl leading-relaxed font-sans">
              The premier 24-hour international cybersecurity battleground organized by the{' '}
              <span className="text-[#F7F9FC] font-medium">Department of Cyber Security, Prathyusha Engineering College</span>. 
              Mobilize your squad for high-octane offensive security, reverse engineering, and threat warfare.
            </p>

            {/* Key Event Badges Grid */}
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl">
              <div className="px-3 py-2.5 bg-[#11161F]/80 border border-[#F7F9FC]/10 rounded-xs flex flex-col">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#36F58B]">
                  <Globe size={13} />
                  <span>ONLINE</span>
                </span>
                <span className="text-xs font-semibold text-[#F7F9FC] mt-0.5">Worldwide</span>
              </div>

              <div className="px-3 py-2.5 bg-[#11161F]/80 border border-[#F7F9FC]/10 rounded-xs flex flex-col">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#3985FF]">
                  <Shield size={13} />
                  <span>OFFLINE</span>
                </span>
                <span className="text-xs font-semibold text-[#F7F9FC] mt-0.5">PEC Chennai</span>
              </div>

              <div className="px-3 py-2.5 bg-[#11161F]/80 border border-[#F7F9FC]/10 rounded-xs flex flex-col">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#36F58B]">
                  <Clock size={13} />
                  <span>DURATION</span>
                </span>
                <span className="text-xs font-semibold text-[#F7F9FC] mt-0.5">24 Hours Non-Stop</span>
              </div>

              <div className="px-3 py-2.5 bg-[#11161F]/80 border border-[#F7F9FC]/10 rounded-xs flex flex-col">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#FF4057]">
                  <Users size={13} />
                  <span>SQUAD</span>
                </span>
                <span className="text-xs font-semibold text-[#F7F9FC] mt-0.5">1 – 4 Operatives</span>
              </div>
            </div>

            {/* Primary & Secondary Action CTAs */}
            <div className="mt-10 flex flex-wrap items-center gap-4 w-full">
              <Button
                variant="primary"
                size="lg"
                as="a"
                href="#register-interest"
                icon={<ArrowRight size={18} />}
              >
                [ REGISTER SQUAD // FREE ]
              </Button>

              <Button
                variant="outline"
                size="lg"
                as="a"
                href="#overview"
                icon={<Terminal size={16} />}
              >
                EXPLORE BRIEFING
              </Button>
            </div>

            {/* Registration note */}
            <div className="mt-4 flex items-center gap-2 font-mono text-xs text-[#8C9BB0]/80">
              <span className="w-1.5 h-1.5 rounded-full bg-[#36F58B]" />
              <span>{EVENT_DATA.eventDetails.registrationFee.notes}</span>
            </div>

          </div>

          {/* Right Column: 3D Cyber Globe Interaction Arena */}
          <div className="lg:col-span-5 h-[360px] sm:h-[420px] md:h-[480px] lg:h-[540px] w-full relative flex items-center justify-center">
            
            {/* Background Decorative Tech Hex Ring */}
            <div className="absolute inset-4 rounded-full border border-[#3985FF]/10 pointer-events-none" />
            <div className="absolute inset-12 rounded-full border border-[#36F58B]/10 pointer-events-none" />

            {/* Three.js Interactive Sphere Canvas */}
            <CyberGlobe className="w-full h-full" />

            {/* Overlay Telemetry Metadata */}
            <div className="absolute top-2 left-2 px-3 py-1.5 bg-[#080A0D]/80 border border-[#F7F9FC]/10 rounded-xs backdrop-blur-xs font-mono text-[10px] text-[#8C9BB0]">
              <span className="text-[#36F58B] font-bold">RADAR_NODE:</span> PEC_CHENNAI (13.08° N, 80.27° E)
            </div>

            <div className="absolute bottom-2 left-2 px-3 py-1.5 bg-[#080A0D]/80 border border-[#F7F9FC]/10 rounded-xs backdrop-blur-xs font-mono text-[10px] text-[#8C9BB0]">
              <span className="text-[#3985FF] font-bold">DIVISION:</span> DUAL_HYBRID_ENGINE
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};
