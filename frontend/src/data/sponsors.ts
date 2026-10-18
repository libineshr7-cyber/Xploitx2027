export interface SponsorItem {
  name: string;
  category: 'SPONSOR' | 'INDUSTRY_MOU' | 'DIGITAL_PARTNER' | 'COMMUNITY_PARTNER' | 'INTERNAL_ORGAN';
  logo: string;
  website?: string;
  tagline?: string;
}

export const SPONSORS_DATA: SponsorItem[] = [
  // Sponsors
  {
    name: "DragoZ",
    category: "SPONSOR",
    logo: "/Dragoz.jpeg",
    website: "https://dragotool.shop/",
    tagline: "Cybersecurity Tools & Hardware"
  },
  {
    name: "Learncorp",
    category: "SPONSOR",
    logo: "/learncorp.jpeg",
    tagline: "Technical Education & Certification"
  },
  {
    name: "Cyber Defenders",
    category: "SPONSOR",
    logo: "/CyberDefenders.png",
    tagline: "Blue Team Training & Labs"
  },
  {
    name: "ThunderCipher",
    category: "SPONSOR",
    logo: "/ThunderCipher.png",
    tagline: "Offensive Security Research"
  },
  {
    name: "Knight Squad Academy",
    category: "SPONSOR",
    logo: "/KnightSquad.png",
    tagline: "Information Security Academy"
  },
  {
    name: "K7 Security Academy",
    category: "SPONSOR",
    logo: "/K7.png",
    website: "https://k7academy.com/",
    tagline: "Threat Intelligence & Defense"
  },

  // Industry MoU Partners
  {
    name: "Cyber Sanskar",
    category: "INDUSTRY_MOU",
    logo: "/cyber sanskar.jpg",
    website: "https://tanmay.pro/",
    tagline: "Aware • Educate • Secure"
  },
  {
    name: "CyberHeals",
    category: "INDUSTRY_MOU",
    logo: "/cyber heals.jpg",
    website: "https://cyberheals.com/",
    tagline: "Vulnerability Management & SOC"
  },
  {
    name: "Junisys Techno Services",
    category: "INDUSTRY_MOU",
    logo: "/Junisys.png",
    website: "https://junisys.in/",
    tagline: "Network & Infrastructure Solutions"
  },
  {
    name: "Rocheston",
    category: "INDUSTRY_MOU",
    logo: "/Rocheston.png",
    website: "https://rocheston.com/",
    tagline: "Cybersecurity Innovation & Certifications"
  },
  {
    name: "Secure Worldz",
    category: "INDUSTRY_MOU",
    logo: "/Secure Worldz.jpg",
    website: "https://secureworldz.pro/",
    tagline: "Information Security Consulting"
  },

  // Digital & Media Partners
  {
    name: "Eventopia",
    category: "DIGITAL_PARTNER",
    logo: "/Eventopia.jpeg",
    website: "https://eventopia.in/",
    tagline: "National Tech Event Media"
  },
  {
    name: "Knowafest",
    category: "DIGITAL_PARTNER",
    logo: "/Knowafest.png",
    website: "https://www.knowafest.com/",
    tagline: "Campus Tech Festival Aggregator"
  },

  // Community Partner
  {
    name: "White Hat Hub",
    category: "COMMUNITY_PARTNER",
    logo: "/White-Hub.jpeg",
    website: "https://whitehat-hub.vercel.app/partners",
    tagline: "Ethical Hacker Community"
  },

  // Internal Organizing Associations
  {
    name: "Department of Cyber Security (Ethical Hacking Club)",
    category: "INTERNAL_ORGAN",
    logo: "/Ethical Hacking Logo.jpeg",
    tagline: "Protect • Respect • Empower"
  },
  {
    name: "Hackshield Student Association",
    category: "INTERNAL_ORGAN",
    logo: "/Hackshield.jpeg",
    tagline: "PEC Cyber Security Student Body"
  }
];
