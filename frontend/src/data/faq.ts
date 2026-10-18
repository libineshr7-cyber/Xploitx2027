export interface FaqItem {
  question: string;
  category: 'GENERAL' | 'PARTICIPATION' | 'RULES' | 'TECHNICAL';
  answer: string;
  isImportant?: boolean;
}

export const FAQ_DATA: FaqItem[] = [
  {
    category: "GENERAL",
    question: "What is XPLOITX International Hybrid CTF?",
    answer: "XPLOITX is a flagship 24-hour cybersecurity Capture The Flag competition organized by the Department of Cyber Security at Prathyusha Engineering College (Autonomous), Chennai, India. It brings together student cybersecurity operatives worldwide to tackle cutting-edge offensive, forensic, and analytical problem sets.",
    isImportant: true
  },
  {
    category: "PARTICIPATION",
    question: "What does the 'Hybrid' format mean?",
    answer: "XPLOITX operates two synchronized divisions on the same challenge infrastructure: (1) International Online Division — open to eligible students globally competing remotely via our secure platform; and (2) National Offline Division — open to eligible regional students attending in-person at the Prathyusha Engineering College CTF Arena in Chennai (subject to venue capacity & final logistics clearance). Both divisions share the official leaderboard, with separate division distinction honors."
  },
  {
    category: "PARTICIPATION",
    question: "Who is eligible to participate?",
    answer: "Undergraduate and postgraduate students, diploma students, and university researchers worldwide are eligible. Valid student identification or institutional affiliation is verified during registration."
  },
  {
    category: "PARTICIPATION",
    question: "What is the strike team size limit?",
    answer: "Teams may consist of 1 to 4 members. Solo competitors are fully supported. Cross-institutional and multi-country team compositions are permitted in the International Online Division."
  },
  {
    category: "PARTICIPATION",
    question: "Is there a registration fee?",
    answer: "The organizing committee has proposed FREE registration for this international edition. This planning proposal is currently undergoing formal administrative ratification; confirmed registration terms will be published upon launch."
  },
  {
    category: "TECHNICAL",
    question: "How do the Five Progressive Challenge Releases work?",
    answer: "Rather than dropping all challenges simultaneously, XPLOITX releases challenges across five structured phases over the 24 hours. Phase 1 unlocks the core baseline, subsequent waves expand complexity, and Phase 5 introduces apex challenges prior to competition conclusion. The public scoreboard freezes in the final hour."
  },
  {
    category: "RULES",
    question: "How does scoring and flag formatting work?",
    answer: "Challenges utilize dynamic scoring: point values automatically adjust downwards as more teams solve them, rewarding squads that crack difficult or uncommon vectors. Ties are broken strictly by the timestamp of the last valid flag. All flags follow the official format: XploitX{...} unless explicitly specified otherwise."
  },
  {
    category: "RULES",
    question: "What activities are strictly prohibited?",
    answer: "Attacking CTF hosting infrastructure, score servers, or organizer networks is strictly prohibited and results in immediate disqualification. Denial of Service (DoS/DDoS), brute-forcing flag submission forms, flag sharing across competing teams, and public writeup publishing during active competition hours are zero-tolerance violations."
  },
  {
    category: "TECHNICAL",
    question: "What toolsets and environments should teams prepare?",
    answer: "A modern Linux environment (Kali, Parrot, or Debian/Ubuntu WSL2) equipped with standard tooling: Wireshark, Burp Suite / Caido, GDB with GEF/pwndbg, Pwntools, Volatility 3, Ghidra/Cutter, Python 3, and Docker is recommended."
  },
  {
    category: "GENERAL",
    question: "Will all participants receive certificates?",
    answer: "Yes. All verified teams that submit at least one valid flag during the 24-hour competition receive official verifiable Digital Certificates of Participation. Top podium finishers and category leaders receive prestigious distinction certificates and trophies."
  }
];
