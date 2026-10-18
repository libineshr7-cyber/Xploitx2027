export interface TrackItem {
  id: string;
  name: string;
  tag: string;
  category: string;
  description: string;
  skills: string[];
  difficultyRange: string;
  accent: 'green' | 'blue' | 'red';
  icon: string;
}

export const TRACKS_DATA: TrackItem[] = [
  {
    id: "web",
    name: "Web Exploitation",
    tag: "TRACK-01",
    category: "OFFENSIVE APPLICATION SECURITY",
    description: "Navigate modern web app vectors: authentication bypasses, SSRF, IDOR, prototype pollution, GraphQL abuse, and state-of-the-art client-side breakouts.",
    skills: ["SSRF", "JWT Flaws", "SQLi/NoSQLi", "Prototype Pollution", "CORS/XSS"],
    difficultyRange: "Beginner → Elite",
    accent: "green",
    icon: "Globe"
  },
  {
    id: "pwn",
    name: "Binary Exploitation (PWN)",
    tag: "TRACK-02",
    category: "SYSTEM & MEMORY VULNERABILITIES",
    description: "Analyze low-level executables, defeat exploit mitigations (ASLR, Canary, PIE), craft ROP chains, and exploit heap corruptions to hijack instruction control.",
    skills: ["ROP Chains", "Format Strings", "Heap Overflow", "Shellcoding", "GDB/Pwntools"],
    difficultyRange: "Intermediate → Elite",
    accent: "red",
    icon: "Cpu"
  },
  {
    id: "network",
    name: "Network Defense & Traffic",
    tag: "TRACK-03",
    category: "TELEMETRY & PACKET ANALYSIS",
    description: "Dissect anomalous PCAP streams, identify covert exfiltration tunnels, analyze compromised SCADA/mesh protocols, and trace command-and-control payloads.",
    skills: ["Wireshark", "PCAP Mining", "Tunnel Detection", "Protocol Reversing", "Zeek/Suricata"],
    difficultyRange: "Beginner → Advanced",
    accent: "blue",
    icon: "Network"
  },
  {
    id: "forensics",
    name: "Digital Forensics & IR",
    tag: "TRACK-04",
    category: "INCIDENT TRIAGE & POST-MORTEM",
    description: "Reconstruct adversarial intrusion timelines from disk images, volatile memory dumps (Volatility 3), registry artifacts, and system event logs.",
    skills: ["Volatility", "Memory Dumps", "Autopsy", "Timeline Reconstruction", "Disk Images"],
    difficultyRange: "Intermediate → Advanced",
    accent: "blue",
    icon: "HardDrive"
  },
  {
    id: "osint",
    name: "Open Source Intelligence",
    tag: "TRACK-05",
    category: "DIGITAL FOOTPRINT & RECON",
    description: "Unravel synthetic identities, pivot through geo-spatial coordinates, correlate public digital footprints, satellite imagery, and archival domain trails.",
    skills: ["Geolocation", "Metadata Recon", "Social Graphing", "WHOIS/DNS Pivots", "Archive Mining"],
    difficultyRange: "Beginner → Intermediate",
    accent: "green",
    icon: "Search"
  },
  {
    id: "crypto",
    name: "Applied Cryptography",
    tag: "TRACK-06",
    category: "MATHEMATICAL CIPHERS & CIPHERTEXT",
    description: "Break flawed custom cryptosystems, exploit weak PRNG seeds, crack RSA padding or discrete log oracles, and analyze post-quantum key implementations.",
    skills: ["RSA Flaws", "AES-CBC/GCM", "PRNG Attacks", "Lattice Reduction", "Discrete Logs"],
    difficultyRange: "Intermediate → Elite",
    accent: "green",
    icon: "Key"
  },
  {
    id: "stego",
    name: "Steganography",
    tag: "TRACK-07",
    category: "HIDDEN CHANNEL EXTRACTION",
    description: "Detect and extract data concealed within audio waveforms, carrier image bit planes, video multiplex streams, and polyglot container files.",
    skills: ["LSB Extraction", "Audio Spectrograms", "Color Plane Parsing", "Polyglot Files", "Binwalk"],
    difficultyRange: "Beginner → Advanced",
    accent: "blue",
    icon: "Eye"
  },
  {
    id: "misc",
    name: "Miscellaneous & Esoteric",
    tag: "TRACK-08",
    category: "HARDWARE, AI & REVERSE PUZZLES",
    description: "Expect the unexpected: LLM prompt injection jailbreaks, smart contract audits, firmware deconstruction, and obscure protocol challenges.",
    skills: ["Prompt Injections", "Smart Contracts", "Firmware Parsing", "Esoteric Langs", "Logic Puzzles"],
    difficultyRange: "All Levels",
    accent: "red",
    icon: "Terminal"
  }
];
