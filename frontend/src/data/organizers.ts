export interface CoordinatorItem {
  name: string;
  role: string;
  designation?: string;
  image: string;
  phone?: string;
  type: 'FACULTY' | 'STUDENT';
  isHod?: boolean;
}

export const ORGANIZERS_DATA = {
  institution: {
    name: "PRATHYUSHA ENGINEERING COLLEGE",
    autonomous: "(AN AUTONOMOUS INSTITUTION)",
    accreditation: "Approved by AICTE & Affiliated to Anna University • NAAC 'A' Grade Accredited • NBA Accredited Programmes",
    crest: "/PEC Logo.png",
    location: "Poonamallee - Thiruvallur High Road, Chennai, Tamil Nadu, India - 602 025"
  },
  faculty: [
    {
      name: "Mrs. Anithalakshmi",
      role: "Head of Department (HOD)",
      designation: "Department of Cyber Security",
      image: "/Anithalakshmi Mam.jpeg",
      type: "FACULTY",
      isHod: true
    },
    {
      name: "Mrs. Devi",
      role: "Staff Coordinator",
      designation: "Assistant Professor",
      image: "/Devi Mam.jpeg",
      phone: "+91 99405 92672",
      type: "FACULTY"
    },
    {
      name: "Mrs. Ramya",
      role: "Assistant Professor",
      designation: "Department of Cyber Security",
      image: "/Ramya Mam.jpeg",
      type: "FACULTY"
    },
    {
      name: "Mrs. Rama Mathrasi",
      role: "Assistant Professor",
      designation: "Department of Cyber Security",
      image: "/Rama Mam.jpeg",
      type: "FACULTY"
    },
    {
      name: "Mrs. Aswini",
      role: "Assistant Professor",
      designation: "Department of Cyber Security",
      image: "/Aswini Mam.jpeg",
      type: "FACULTY"
    },
    {
      name: "Mr. Kalaimani",
      role: "Assistant Professor",
      designation: "Department of Cyber Security",
      image: "/Kalai.jpeg",
      type: "FACULTY"
    },
    {
      name: "Mrs. Keerthana",
      role: "Assistant Professor",
      designation: "Department of Cyber Security",
      image: "/Keerthana.jpeg",
      type: "FACULTY"
    }
  ] as CoordinatorItem[],

  students: [
    {
      name: "N Ashish",
      role: "Overall Coordinator",
      designation: "Student Command Lead",
      image: "/Ashish(1st).jpeg",
      phone: "+91 81220 79494",
      type: "STUDENT"
    },
    {
      name: "Madhumitha Narayanan",
      role: "Overall Coordinator",
      designation: "Student Command Lead",
      image: "/Madhu(2nd).jpeg",
      phone: "+91 73054 56171",
      type: "STUDENT"
    },
    {
      name: "Amuthini K",
      role: "Overall CTF Tech Head",
      designation: "Infrastructure & Platform Architecture",
      image: "/Amuthini.jpeg",
      phone: "+91 63838 98745",
      type: "STUDENT"
    },
    {
      name: "Niranjan M",
      role: "CTF Head",
      designation: "Challenge Engineering Lead",
      image: "/Nirajan.jpeg",
      phone: "+91 86673 65915",
      type: "STUDENT"
    },
    {
      name: "M Jesin Milesh",
      role: "Registration & Technical Head",
      designation: "Access Control & Verification",
      image: "/Jesin Milesh.png",
      phone: "+91 74184 31480",
      type: "STUDENT"
    },
    {
      name: "Libinesh R U",
      role: "Marketing Head",
      designation: "Outreach & Communications",
      image: "/Libinesh.png",
      phone: "+91 95141 59632",
      type: "STUDENT"
    },
    {
      name: "Jeshwanth V",
      role: "Marketing Head",
      designation: "Public Relations & Alliances",
      image: "/Jeswanth.jpeg",
      phone: "+91 72003 55299",
      type: "STUDENT"
    }
  ] as CoordinatorItem[]
};
