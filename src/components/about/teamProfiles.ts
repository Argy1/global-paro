import dumaPhoto from "@/assets/team-duma-evi.png";
import timothyPhoto from "@/assets/team-dr-timothy-low.png";
import pengPhoto from "@/assets/team-peng-chung-mien.jpg";
import aulianaPhoto from "@/assets/team-auliana-idi-retnani.png";
import dodyPhoto from "@/assets/team-dody-senputra.png";
import irhamPhoto from "@/assets/team-irham-nasrulloh.jpg";
import anggiPhoto from "@/assets/team-anggi-ariffanty.jpg";
import esterlitaPhoto from "@/assets/team-esterlita-mamahit.jpg";

export type LocalizedText = {
  id: string;
  en: string;
};

export type TeamProfile = {
  id: string;
  name: string;
  photo: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
};

export const teamProfiles: TeamProfile[] = [
  {
    id: "duma-evi",
    name: "DUMA EVI",
    photo: dumaPhoto,
    title: {
      en: "CEO & Founder",
      id: "CEO & Pendiri",
    },
    subtitle: {
      en: "",
      id: "",
    },
    description: {
      en: "Duma Evi is the Founder and CEO of Global Paro, a healthcare career platform building structured international pathways for nurses and healthcare professionals.\n\nHer mission is to help talented nurses from emerging markets access global career opportunities; ethically, strategically, and at scale.",
      id: "Duma Evi adalah Founder dan CEO Global Paro, sebuah platform karier kesehatan yang membangun jalur internasional terstruktur bagi perawat dan tenaga kesehatan.\n\nMisinya adalah membantu perawat berbakat dari pasar berkembang mengakses peluang karier global secara etis, strategis, dan berdampak luas.",
    },
  },
  {
    id: "timothy-low",
    name: "dr. TIMOTHY LOW",
    photo: timothyPhoto,
    title: {
      en: "Board Advisor",
      id: "Penasihat Dewan",
    },
    subtitle: {
      en: "Healthcare Provider Communities",
      id: "Komunitas Penyedia Layanan Kesehatan",
    },
    description: {
      en: "A healthcare entrepreneur and cross-border life sciences strategist operating across Asia, and as strategic investor.\n\nFormer CEO of Gleneagles Hospital and Farrer Park Hospital. Leader of Global Healthcare Investment at Pavillion Capital (Temasek affiliate).",
      id: "Seorang entrepreneur di bidang kesehatan dan strategis life sciences lintas negara yang beroperasi di Asia, sekaligus investor strategis.\n\nMantan CEO Gleneagles Hospital dan Farrer Park Hospital. Memimpin investasi Global Healthcare di Pavillion Capital (afiliasi Temasek).",
    },
  },
  {
    id: "peng-chung-mien",
    name: "dr. PENG CHUNG MIEN",
    photo: pengPhoto,
    title: {
      en: "Board Advisor",
      id: "Penasihat Dewan",
    },
    subtitle: {
      en: "Strategic Investor",
      id: "Investor Strategis",
    },
    description: {
      en: "Distinguished healthcare executive, seasoned hospital and corporate investor, Chairman and Group CEO of The Farrer Park Company.\n\nBrings extensive expertise in venture-scale healthcare operations and strategic advisory.",
      id: "Eksekutif kesehatan terkemuka, investor rumah sakit dan korporasi berpengalaman, serta Chairman dan Group CEO The Farrer Park Company.\n\nMembawa keahlian luas dalam operasional layanan kesehatan skala venture dan penasihat strategis.",
    },
  },
  {
    id: "auliana-idi-retnani",
    name: "AULIANA IDI RETNANI",
    photo: aulianaPhoto,
    title: {
      en: "Board Advisor",
      id: "Penasihat Dewan",
    },
    subtitle: {
      en: "Pharma Marketing Expert",
      id: "Ahli Pemasaran Farmasi",
    },
    description: {
      en: "Lia is a Marketing Lead at APL, with extensive experience in marketing and product strategy within the pharmaceutical sector.\n\nShe has held roles at Boehringer Ingelheim and other organizations, focusing on strategic marketing, product management, digital marketing, brand development, and healthcare innovation.",
      id: "Lia adalah Marketing Lead di APL, dengan pengalaman luas pada strategi pemasaran dan produk di sektor farmasi.\n\nIa pernah memegang berbagai peran di Boehringer Ingelheim dan organisasi lain, dengan fokus pada pemasaran strategis, manajemen produk, pemasaran digital, pengembangan merek, dan inovasi layanan kesehatan.",
    },
  },
  {
    id: "dody-senputra",
    name: "DODY SENPUTRA",
    photo: dodyPhoto,
    title: {
      en: "Chief Technology Officer",
      id: "Chief Technology Officer",
    },
    subtitle: {
      en: "",
      id: "",
    },
    description: {
      en: "CTO of Skillio, an LMS platform that prepares students for internships in Singapore.\n\nCurrently with ByteDance / TikTok in Singapore.",
      id: "CTO Skillio, platform LMS yang mempersiapkan siswa untuk program magang di Singapura.\n\nSaat ini berkarya di ByteDance / TikTok Singapura.",
    },
  },
  {
    id: "irham-nasrulloh",
    name: "MUHAMAD IRHAM NASRULLOH",
    photo: irhamPhoto,
    title: {
      en: "Digital Marketing",
      id: "Digital Marketing",
    },
    subtitle: {
      en: "",
      id: "",
    },
    description: {
      en: "Irham is a digital content creator focused on social media marketing, video production, and visual branding.\n\nHe creates simple, educative, and high-quality content (carousels, reels, and stories) that strengthens Global Paro's brand and engages the nursing community.",
      id: "Irham adalah content creator digital yang berfokus pada pemasaran media sosial, produksi video, dan visual branding.\n\nIa membuat konten sederhana, edukatif, dan berkualitas tinggi (carousel, reels, dan stories) yang memperkuat merek Global Paro dan melibatkan komunitas perawat.",
    },
  },
  {
    id: "anggi-ariffanty",
    name: "ANGGI ARIFFANTY",
    photo: anggiPhoto,
    title: {
      en: "Data Entry &",
      id: "Data Entry &",
    },
    subtitle: {
      en: "Administrative Specialist",
      id: "Spesialis Administrasi",
    },
    description: {
      en: "Anggi brings expertise in data management, administrative operations, and digital tools to streamline business processes.\n\nShe ensures data accuracy and operational efficiency while continuously improving workflows to support Global PARO's growth.",
      id: "Anggi memiliki keahlian dalam manajemen data, operasional administrasi, dan alat digital untuk menyederhanakan proses bisnis.\n\nIa memastikan akurasi data dan efisiensi operasional sambil terus memperbaiki alur kerja untuk mendukung pertumbuhan Global PARO.",
    },
  },
  {
    id: "esterlita-mamahit",
    name: "ESTERLITA MAMAHIT",
    photo: esterlitaPhoto,
    title: {
      en: "Social media marketing",
      id: "Pemasaran media sosial",
    },
    subtitle: {
      en: "& community",
      id: "& komunitas",
    },
    description: {
      en: "Ester is a registered nurse with 7 years experience in ICU and currently working at private hospital in Jakarta.\n\nShe develops and manages engaging content for social media and developing communication strategy in Nurse Community.",
      id: "Ester adalah perawat terdaftar dengan pengalaman 7 tahun di ICU dan saat ini bekerja di rumah sakit swasta di Jakarta.\n\nIa mengembangkan dan mengelola konten media sosial yang menarik serta menyusun strategi komunikasi untuk komunitas perawat.",
    },
  },
];
