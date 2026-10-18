import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Globe, MapPin } from 'lucide-react';
import { Button } from '../ui/Button';

export const FinalCTA: React.FC = () => {
  const [teamName, setTeamName] = useState('');
  const [leaderEmail, setLeaderEmail] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [institution, setInstitution] = useState('');
  const [division, setDivision] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate tactical registration confirmation
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 800);
  };

  return (
    <section id="register-interest" className="py-20 sm:py-28 bg-[#080A0D] relative border-t border-[#F7F9FC]/5 cyber-grid">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main CTA Card with Neon Edge */}
        <div className="cyber-card p-8 sm:p-12 md:p-16 rounded-xs border-2 border-[#36F58B]/50 shadow-[0_0_50px_-15px_rgba(54,245,139,0.3)] relative overflow-hidden">
          
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#36F58B]/10 rounded-full blur-[90px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#3985FF]/10 rounded-full blur-[90px] pointer-events-none" />

          <div className="relative z-10 text-center max-w-2xl mx-auto mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-xs border border-[#36F58B]/40 bg-[#36F58B]/10 text-xs font-mono text-[#36F58B] tracking-widest uppercase font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#36F58B] animate-ping" />
              <span>EARLY ACCESS DISPATCH</span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-[#F7F9FC] tracking-tight uppercase leading-tight">
              ENLIST YOUR STRIKE TEAM FOR <span className="text-[#36F58B]">XPLOITX 2027</span>
            </h2>

            <p className="mt-4 text-sm sm:text-base text-[#8C9BB0] font-sans">
              Pre-registration is open for all student operatives worldwide. Secure early clearance for containerized challenge platforms, practice labs, and official schedule drops.
            </p>
          </div>

          {/* Interactive Pre-Registration Form */}
          {submitted ? (
            <div className="p-8 bg-[#36F58B]/10 border border-[#36F58B] rounded-xs text-center max-w-xl mx-auto animate-fadeIn">
              <CheckCircle2 size={48} className="text-[#36F58B] mx-auto mb-3" />
              <h3 className="text-2xl font-display font-bold text-[#F7F9FC]">
                TACTICAL CLEARANCE CONFIRMED
              </h3>
              <p className="text-sm text-[#8C9BB0] mt-2 font-mono">
                Team <span className="text-[#36F58B] font-bold">"{teamName}"</span> has been pre-enlisted in the {division} Division. Official briefing credentials will be transmitted to <span className="text-[#F7F9FC]">{leaderEmail}</span> upon launch.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-6 font-mono text-xs text-[#36F58B] underline cursor-pointer hover:text-white"
              >
                Register another squad
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-xs text-[#8C9BB0] uppercase mb-1.5">
                    Strike Team / Squad Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CYBER_ZERO_DAY"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#11161F] border border-[#F7F9FC]/15 rounded-xs text-[#F7F9FC] font-mono text-sm focus:outline-hidden focus:border-[#36F58B] transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-mono text-xs text-[#8C9BB0] uppercase mb-1.5">
                    Team Leader Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={leaderName}
                    onChange={(e) => setLeaderName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#11161F] border border-[#F7F9FC]/15 rounded-xs text-[#F7F9FC] font-sans text-sm focus:outline-hidden focus:border-[#36F58B] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-xs text-[#8C9BB0] uppercase mb-1.5">
                    Official Student Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="leader@university.edu"
                    value={leaderEmail}
                    onChange={(e) => setLeaderEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#11161F] border border-[#F7F9FC]/15 rounded-xs text-[#F7F9FC] font-mono text-sm focus:outline-hidden focus:border-[#36F58B] transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-mono text-xs text-[#8C9BB0] uppercase mb-1.5">
                    Institution / University *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="College or University Name"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#11161F] border border-[#F7F9FC]/15 rounded-xs text-[#F7F9FC] font-sans text-sm focus:outline-hidden focus:border-[#36F58B] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-xs text-[#8C9BB0] uppercase mb-1.5">
                  Desired Participation Division *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`flex items-center gap-3 p-3 rounded-xs border cursor-pointer transition-all ${
                      division === 'ONLINE'
                        ? 'border-[#3985FF] bg-[#3985FF]/10 text-white'
                        : 'border-[#F7F9FC]/15 bg-[#11161F] text-[#8C9BB0]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="division"
                      checked={division === 'ONLINE'}
                      onChange={() => setDivision('ONLINE')}
                      className="sr-only"
                    />
                    <Globe size={18} className={division === 'ONLINE' ? 'text-[#3985FF]' : ''} />
                    <div>
                      <span className="font-mono text-xs font-bold block">International Online</span>
                      <span className="text-[10px] text-[#8C9BB0] block">Remote Worldwide Participation</span>
                    </div>
                  </label>

                  <label
                    className={`flex items-center gap-3 p-3 rounded-xs border cursor-pointer transition-all ${
                      division === 'OFFLINE'
                        ? 'border-[#36F58B] bg-[#36F58B]/10 text-white'
                        : 'border-[#F7F9FC]/15 bg-[#11161F] text-[#8C9BB0]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="division"
                      checked={division === 'OFFLINE'}
                      onChange={() => setDivision('OFFLINE')}
                      className="sr-only"
                    />
                    <MapPin size={18} className={division === 'OFFLINE' ? 'text-[#36F58B]' : ''} />
                    <div>
                      <span className="font-mono text-xs font-bold block">National Offline (Campus)</span>
                      <span className="text-[10px] text-[#8C9BB0] block">PEC Campus, Chennai</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  type="submit"
                  disabled={loading}
                  className="w-full text-center"
                  icon={<ArrowRight size={18} />}
                >
                  {loading ? '[ TRANSMITTING SQUAD TELEMETRY... ]' : '[ TRANSMIT PRE-REGISTRATION // FREE ]'}
                </Button>
              </div>

              <p className="text-[11px] font-mono text-[#8C9BB0] text-center pt-2">
                * Zero upfront payment. Free participation is currently proposed pending final administrative ratification.
              </p>
            </form>
          )}

        </div>

      </div>
    </section>
  );
};
