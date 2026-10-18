export interface PhaseItem {
  phase: number;
  codename: string;
  badge: string;
  periodLabel: string;
  title: string;
  focus: string;
  description: string;
  challengeImpact: string;
  status: 'SCHEDULED' | 'LOCKED';
}

export const PHASES_DATA: PhaseItem[] = [
  {
    phase: 1,
    codename: "PHASE ALPHA // RECONNAISSANCE & INFILTRATION",
    badge: "OPENING DROP",
    periodLabel: "HOUR 00:00 — INITIAL LAUNCH",
    title: "Perimeter Breach & Initial Foothold",
    focus: "Web Security, Introductory OSINT, Basic Ciphers & Forensics",
    description: "The arena unlocks. Broad introductory and intermediate challenges drop across all eight tracks. Teams benchmark their attack strategy, triage point opportunities, and compete for First Blood bonuses.",
    challengeImpact: "~30% of Total Challenge Pool Released",
    status: "SCHEDULED"
  },
  {
    phase: 2,
    codename: "PHASE BRAVO // NETWORK ESCALATION",
    badge: "EXPANSION WAVE",
    periodLabel: "HOUR 06:00 — MID-EVENING EXPANSION",
    title: "Lateral Movement & Protocol Incursion",
    focus: "Network Forensics, Cryptanalytic Attacks, Intermediate PWN",
    description: "Second wave deployment introducing complex packet analysis, kernel-level binary targets, and multi-step web vulnerabilities requiring chained exploits.",
    challengeImpact: "High-Value Intermediate Vector Challenges",
    status: "SCHEDULED"
  },
  {
    phase: 3,
    codename: "PHASE CHARLIE // MIDNIGHT WARFARE",
    badge: "ENDURANCE SURGE",
    periodLabel: "HOUR 12:00 — MIDPOINT DROP",
    title: "Deep Exploitation & Cryptographic Collapse",
    focus: "Heap Exploitation, Real-World Zero-Day Emulations, Polyglots",
    description: "The dead of night. High-point, complex challenges drop to separate the leading strike teams. Demands deep technical stamina and sophisticated team-member delegation.",
    challengeImpact: "Advanced Multi-Tier Problem Sets",
    status: "SCHEDULED"
  },
  {
    phase: 4,
    codename: "PHASE DELTA // CRITICAL MATRIX INVASION",
    badge: "CLIMAX SURGE",
    periodLabel: "HOUR 18:00 — DAWN ACCELERATION",
    title: "Esoteric Vectors & AI / Firmware Reversing",
    focus: "AI Jailbreaks, Custom Architecture Reversing, Hardened Stego",
    description: "The penultimate wave introduces cutting-edge challenge architectures. Point decay dynamics accelerate as solvers submit flags and shift leaderboard positions.",
    challengeImpact: "Specialized Niche & High-Score Bounties",
    status: "SCHEDULED"
  },
  {
    phase: 5,
    codename: "PHASE OMEGA // THE FINAL INVASION",
    badge: "FINAL LOCKOUT",
    periodLabel: "FINAL HOURS — BEFORE CLOSE",
    title: "Apex Challenges & Scoreboard Freeze",
    focus: "Elite PWN, Multi-Protocol Chains, Apex Flags",
    description: "The fifth and final release deployed strictly before competition closing. The public leaderboard freezes during the final hour, cloaking the race for the podium in tactical suspense.",
    challengeImpact: "Highest Difficulty 'Boss' Challenges & Score Freeze",
    status: "SCHEDULED"
  }
];
