/**
 * XPLOITX INTERNATIONAL HYBRID CTF — Centralized Event Configuration
 * 
 * IMPORTANT: Unconfirmed or pending details are marked as TBA / Pending Approval.
 * Do NOT hardcode fabricated dates, prizes, or rules elsewhere in the codebase.
 */

export interface EventConfig {
  name: string;
  edition: string;
  tagline: string;
  subheadline: string;
  organizer: {
    institution: string;
    department: string;
    location: string;
    accreditation: string;
    logo: string;
  };
  eventDetails: {
    format: string;
    duration: string;
    eligibility: string;
    teamSize: string;
    difficulty: string;
    tracksCount: number;
    phasesCount: number;
    // Dates are pending final approval
    dateStatus: 'TBA' | 'CONFIRMED';
    tentativePeriod: string;
    confirmedDates?: string;
    registrationFee: {
      status: 'FREE_PROPOSED_PENDING_APPROVAL' | 'CONFIRMED';
      amount: string;
      notes: string;
    };
    venue: {
      institution: string;
      city: string;
      state: string;
      country: string;
      status: string;
    };
    prizes: {
      status: 'TBA_PENDING_SPONSORS' | 'CONFIRMED';
      totalPoolNote: string;
      categories: string[];
    };
  };
  links: {
    registration: string;
    rulebook: string;
    discord: string;
    instagram: string;
    github: string;
    supportEmail: string;
  };
}

export const EVENT_DATA: EventConfig = {
  name: "XPLOITX",
  edition: "INTERNATIONAL HYBRID CTF 2027",
  tagline: "BREAK THE LIMITS. SECURE THE FUTURE.",
  subheadline: "A 24-hour elite cybersecurity capture-the-flag simulation uniting student talent worldwide in a high-stakes, progressive digital proving ground.",
  organizer: {
    institution: "Prathyusha Engineering College",
    department: "Department of Cyber Security",
    location: "Chennai, Tamil Nadu, India",
    accreditation: "Autonomous Institution • Approved by AICTE & Affiliated to Anna University • NAAC 'A' Grade Accredited",
    logo: "/PEC Logo.png"
  },
  eventDetails: {
    format: "International Online + National Offline (Hybrid)",
    duration: "24 Hours Continuous",
    eligibility: "Undergraduate & Postgraduate Students Worldwide",
    teamSize: "1 – 4 Operatives per Strike Team",
    difficulty: "Beginner to Advanced (Progressive Dynamic Scaling)",
    tracksCount: 8,
    phasesCount: 5,
    dateStatus: "TBA",
    tentativePeriod: "Q1 2027 (Official Dates To Be Announced)",
    registrationFee: {
      status: "FREE_PROPOSED_PENDING_APPROVAL",
      amount: "Free Participation (Planning Proposal)",
      notes: "Free entry is currently proposed by the organizing committee, pending final administrative approval."
    },
    venue: {
      institution: "Prathyusha Engineering College Campus",
      city: "Chennai",
      state: "Tamil Nadu",
      country: "India",
      status: "Subject to final administrative & logistics approval"
    },
    prizes: {
      status: "TBA_PENDING_SPONSORS",
      totalPoolNote: "Official prize pool, sponsor bounties, and hardware perks will be announced upon formal sponsor endorsement.",
      categories: [
        "Overall International Championship Podium",
        "National Division Special Honors",
        "Fastest Flag Solves (First Blood Recognitions)",
        "Top Dedicated Institution Contingent"
      ]
    }
  },
  links: {
    registration: "#register-interest",
    rulebook: "#rules",
    discord: "https://discord.gg/xploitx",
    instagram: "https://instagram.com/xploitxctf",
    github: "https://github.com/ashish1207kh/XploitX-2026-beta-",
    supportEmail: "contact@xploitxctf.me"
  }
};
