import React from 'react';
import { Navbar } from './components/layout/Navbar';
import { HeroSection } from './components/home/HeroSection';
import { EventOverview } from './components/home/EventOverview';
import { ParticipationModes } from './components/home/ParticipationModes';
import { ChallengeTracks } from './components/home/ChallengeTracks';
import { MissionTimeline } from './components/home/MissionTimeline';
import { Awards } from './components/home/Awards';
import { Sponsors } from './components/home/Sponsors';
import { Gallery } from './components/home/Gallery';
import { FAQ } from './components/home/FAQ';
import { Organizers } from './components/home/Organizers';
import { FinalCTA } from './components/home/FinalCTA';
import { Footer } from './components/layout/Footer';

export const App: React.FC = () => {
  const scrollToRegister = () => {
    const el = document.getElementById('register-interest');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#080A0D] text-[#F7F9FC] font-sans antialiased selection:bg-[#36F58B]/20 selection:text-[#36F58B]">
      {/* 1. Navigation */}
      <Navbar onRegisterClick={scrollToRegister} />

      <main>
        {/* 2. Cinematic 3D Hero */}
        <HeroSection />

        {/* 3. Event Overview */}
        <EventOverview />

        {/* 4. Participation Modes */}
        <ParticipationModes />

        {/* 5. Challenge Tracks */}
        <ChallengeTracks />

        {/* 6. Five-Phase Mission Timeline */}
        <MissionTimeline />

        {/* 7. Awards and Leaderboards */}
        <Awards />

        {/* 8. Sponsors and Partners */}
        <Sponsors />

        {/* 9. Previous Edition Gallery */}
        <Gallery />

        {/* 10. Rulebook and FAQ */}
        <FAQ />

        {/* 11. Organizers and Institution */}
        <Organizers />

        {/* 12. Final CTA */}
        <FinalCTA />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default App;
