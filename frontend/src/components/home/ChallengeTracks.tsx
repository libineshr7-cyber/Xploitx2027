import React from 'react';
import { 
  Globe, 
  Cpu, 
  Network as NetworkIcon, 
  HardDrive, 
  Search, 
  Key, 
  Eye, 
  Terminal,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';
import { TRACKS_DATA } from '../../data/tracks';

export const ChallengeTracks: React.FC = () => {
  const getTrackIcon = (iconName: string, accent: string) => {
    const colorClasses = {
      green: "text-[#36F58B]",
      blue: "text-[#3985FF]",
      red: "text-[#FF4057]"
    };
    const c = colorClasses[accent as keyof typeof colorClasses] || "text-[#36F58B]";

    switch (iconName) {
      case 'Globe': return <Globe size={24} className={c} />;
      case 'Cpu': return <Cpu size={24} className={c} />;
      case 'Network': return <NetworkIcon size={24} className={c} />;
      case 'HardDrive': return <HardDrive size={24} className={c} />;
      case 'Search': return <Search size={24} className={c} />;
      case 'Key': return <Key size={24} className={c} />;
      case 'Eye': return <Eye size={24} className={c} />;
      case 'Terminal': return <Terminal size={24} className={c} />;
      default: return <ShieldAlert size={24} className={c} />;
    }
  };

  const getAccentBorder = (accent: string) => {
    switch (accent) {
      case 'green': return 'hover:border-[#36F58B]/60 hover:shadow-[0_10px_30px_-10px_rgba(54,245,139,0.2)]';
      case 'blue': return 'hover:border-[#3985FF]/60 hover:shadow-[0_10px_30px_-10px_rgba(57,133,255,0.2)]';
      case 'red': return 'hover:border-[#FF4057]/60 hover:shadow-[0_10px_30px_-10px_rgba(255,64,87,0.2)]';
      default: return 'hover:border-[#36F58B]/60';
    }
  };

  return (
    <section id="tracks" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          tag="COMPETITION DOMAINS"
          title="EIGHT SPECIALIZED"
          highlightText="CYBER WARFARE TRACKS"
          subtitle="Battle-tested problem sets engineered by industry practitioners to challenge offensive mechanics, forensic telemetry, and defensive resilience."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {TRACKS_DATA.map((track) => {
            return (
              <div
                key={track.id}
                className={`cyber-card p-6 rounded-xs border transition-all duration-300 flex flex-col justify-between group ${getAccentBorder(track.accent)}`}
              >
                <div>
                  {/* Card Header: Tag & Icon */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-[10px] tracking-widest text-[#8C9BB0] px-2 py-0.5 bg-white/5 rounded-xs border border-white/5">
                      {track.tag}
                    </span>
                    <div className="w-10 h-10 rounded-xs bg-[#11161F] border border-[#F7F9FC]/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      {getTrackIcon(track.icon, track.accent)}
                    </div>
                  </div>

                  <span className="font-mono text-[9px] tracking-wider text-[#8C9BB0]/80 uppercase block mb-1">
                    {track.category}
                  </span>

                  <h3 className="text-xl font-display font-bold text-[#F7F9FC] mb-3 group-hover:text-white">
                    {track.name}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#8C9BB0] leading-relaxed mb-5 font-sans font-normal">
                    {track.description}
                  </p>

                  {/* Skills / Key Concepts Tag Cloud */}
                  <div className="flex flex-wrap gap-1.5 mb-6">
                    {track.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded-xs bg-[#11161F] text-[#F7F9FC]/80 text-[10px] font-mono border border-white/5"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Metadata */}
                <div className="pt-3 border-t border-[#F7F9FC]/5 flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#8C9BB0]">
                    DIFF: <span className="text-[#F7F9FC] font-semibold">{track.difficultyRange}</span>
                  </span>
                  <ChevronRight size={14} className="text-[#8C9BB0] group-hover:text-[#36F58B] group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xs bg-[#11161F] border border-[#F7F9FC]/10 font-mono text-xs text-[#8C9BB0]">
            <span className="w-2 h-2 rounded-full bg-[#36F58B] animate-pulse" />
            <span>CHALLENGE METRICS: DYNAMIC POINT SCALING • FIRST BLOOD BONUSES ON ALL TRACKS</span>
          </div>
        </div>
      </div>
    </section>
  );
};
