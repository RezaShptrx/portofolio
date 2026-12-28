export type Lang = 'id' | 'en';

export interface LocalizedText {
  id: string;
  en: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  client: string;
  year: string;
  category: LocalizedText;
  metric: LocalizedText;
  summary: LocalizedText;
  problem: LocalizedText;
  solution: LocalizedText;
  impact: LocalizedText;
  stack: string[];
  liveUrl: string;
  githubUrl: string;
  imageUrl?: string;
  accent: 'emerald' | 'sky' | 'amber' | 'rose';
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  credential?: LocalizedText;
  credentialUrl?: string;
  imageUrl?: string;
}

export interface SkillGroup {
  id: string;
  label: LocalizedText;
  items: {
    name: string;
    proof: LocalizedText;
  }[];
}

export interface ProcessStep {
  step: string;
  title: LocalizedText;
  desc: LocalizedText;
}

export const portfolioData = {
  profile: {
    name: 'Reza Aditya Shaputra',
    initials: 'RA',
    role: {
      id: 'Siswa RPL SMKN 12 Jakarta • Fullstack Web Developer & UI/UX Designer',
      en: 'Software Engineering Student at SMKN 12 Jakarta • Fullstack Web Developer & UI/UX Designer',
    },
    headline: {
      id: 'Hai, saya Reza Aditya Shaputra — Fullstack Web Developer & UI/UX Designer.',
      en: "Hi, I'm Reza Aditya Shaputra — Fullstack Web Developer & UI/UX Designer.",
    },
    bio: {
      id: 'Siswa Jurusan Rekayasa Perangkat Lunak di SMKN 12 Jakarta dengan keahlian Fullstack Web Development, Database Management, UI/UX Design, serta troubleshooting hardware dan software. Berpengalaman sebagai Ketua & Teknisi SEMUDAH, Mentor IT Club, serta membangun sistem web SkorKita dan aplikasi POS.',
      en: 'Software Engineering student at SMKN 12 Jakarta specializing in Fullstack Web Development, Database Management, UI/UX Design, and hardware/software troubleshooting. Experienced as Head & Technician of SEMUDAH, IT Club Mentor, and builder of SkorKita and POS web systems.',
    },
    availability: {
      id: 'Tersedia untuk Proyek Freelance',
      en: 'Available for Freelance Projects',
    },
    replyExpectation: {
      id: 'Biasanya membalas dalam < 24 jam',
      en: 'Typically replies within 24 hours',
    },
    location: 'Jakarta Utara, DKI Jakarta',
    email: 'rezaadityashaputra@gmail.com',
    whatsappNumber: '6288298036183',
    whatsappMessage: {
      id: 'Halo Reza, saya tertarik berdiskusi tentang proyek website.',
      en: 'Hi Reza, I would like to discuss a web project.',
    },
    githubUrl: 'https://github.com/RezaShptrx',
    linkedinUrl: 'https://linkedin.com/in/username',
    cvUrl: '/cv.pdf',
    cvFilename: 'CV_Reza_Aditya_Shaputra.pdf',
  },

  ui: {
    downloadCv: { id: 'Unduh CV', en: 'Download CV' },
    visitGithub: { id: 'GitHub', en: 'GitHub' },
    discussProject: { id: 'Diskusi Proyek', en: 'Start a Project' },
    copyEmail: { id: 'Salin Email', en: 'Copy Email' },
    emailCopied: { id: 'Email Tersalin!', en: 'Email Copied!' },
    chatWhatsapp: { id: 'Chat WhatsApp', en: 'WhatsApp' },
    selectedWork: { id: 'Proyek Pilihan', en: 'Selected Work' },
    selectedWorkSub: {
      id: 'Klik kartu proyek untuk melihat studi kasus lengkap: masalah, solusi teknis, dan dampak bisnis.',
      en: 'Click any project card to inspect the full case study: problem, technical solution, and business impact.',
    },
    skillsTitle: { id: 'Keahlian & Bukti Nyata', en: 'Skills & Proven Stack' },
    skillsSub: {
      id: 'Teknologi yang saya kuasai beserta konteks penerapannya di proyek klien.',
      en: 'Technologies I work with and how they are applied in real client deliverables.',
    },
    processTitle: { id: 'Alur Kerja Klien', en: 'How We Work' },
    processSub: {
      id: 'Transparan dari hari pertama hingga serah terima.',
      en: 'Transparent from day one to final handover.',
    },
    modalProblem: { id: 'Masalah Klien', en: 'The Problem' },
    modalSolution: { id: 'Solusi & Arsitektur', en: 'Solution & Architecture' },
    modalImpact: { id: 'Dampak Bisnis', en: 'Business Impact' },
    modalStack: { id: 'Teknologi', en: 'Tech Stack' },
    liveDemo: { id: 'Lihat Live', en: 'Live Demo' },
    sourceCode: { id: 'Kode Sumber', en: 'Source Code' },
    close: { id: 'Tutup', en: 'Close' },
    localTime: { id: 'Waktu Lokal', en: 'Local Time' },
    yearsExp: { id: 'SMKN 12 Jakarta', en: 'SMKN 12 Jakarta' },
    projectsDelivered: { id: 'Berpengalaman di Proyek Sekolah', en: 'School Digital Projects' },
    certificatesTitle: { id: 'Sertifikasi & Penghargaan', en: 'Certifications & Awards' },
    certificatesSub: {
      id: 'Bukti kompetensi, kompetisi, dan program pelatihan yang telah diselesaikan.',
      en: 'Verified competitions, technical training programs, and credentials.',
    },
    viewCredential: { id: 'Lihat Kredensial', en: 'View Credential' },
  },

  process: [
    {
      step: '01',
      title: { id: 'Discovery & Wireframe', en: 'Discovery & Wireframe' },
      desc: {
        id: 'Bedah kebutuhan bisnis, target user, dan struktur halaman sebelum menulis kode.',
        en: 'Align on business goals, user flows, and wireframes before writing code.',
      },
    },
    {
      step: '02',
      title: { id: 'Design & Development', en: 'Design & Development' },
      desc: {
        id: 'Bangun UI responsif + backend terstruktur dengan update progres berkala.',
        en: 'Build responsive UI and clean architecture with regular staging previews.',
      },
    },
    {
      step: '03',
      title: { id: 'Launch & Handover', en: 'Launch & Handover' },
      desc: {
        id: 'Optimasi kecepatan, deploy ke production, dan dokumentasi lengkap untuk tim Anda.',
        en: 'Performance tuning, production deployment, and clean documentation handover.',
      },
    },
  ] as ProcessStep[],

  skills: [
    {
      id: 'frontend',
      label: { id: 'Frontend & Motion', en: 'Frontend & Motion' },
      items: [
        {
          name: 'React & Next.js',
          proof: {
            id: 'Dashboard SaaS & landing page cepat',
            en: 'SaaS dashboards & fast landing pages',
          },
        },
        {
          name: 'TypeScript',
          proof: {
            id: 'Kode terstruktur aman tipe data untuk skala tim',
            en: 'Type-safe architecture for scalable client apps',
          },
        },
        {
          name: 'Tailwind CSS',
          proof: {
            id: 'Design system modular responsif di tiap ukuran',
            en: 'Modular design systems & responsive layouts',
          },
        },
        {
          name: 'Framer Motion',
          proof: {
            id: 'Mikro-interaksi halus tanpa membebani render',
            en: 'Smooth micro-interactions without hurting FPS',
          },
        },
      ],
    },
    {
      id: 'backend',
      label: { id: 'Backend & Data', en: 'Backend & Data' },
      items: [
        {
          name: 'Node.js & Express',
          proof: {
            id: 'REST API, autentikasi JWT, & webhook payment gateway',
            en: 'REST APIs, JWT auth, & payment gateway webhooks',
          },
        },
        {
          name: 'PostgreSQL & Prisma',
          proof: {
            id: 'Skema relasional untuk inventori, order, dan analitik',
            en: 'Relational schemas for inventory, orders, & analytics',
          },
        },
        {
          name: 'Supabase / Firebase',
          proof: {
            id: 'MVP cepat dengan auth, storage, & sinkronisasi real-time',
            en: 'Rapid MVPs with auth, storage, & real-time sync',
          },
        },
        {
          name: 'Cloudflare & Vercel',
          proof: {
            id: 'Deploy edge CDN cepat dengan zero-downtime CI/CD',
            en: 'Fast edge CDN deployments with zero-downtime CI/CD',
          },
        },
      ],
    },
    {
      id: 'design',
      label: { id: 'UI/UX & Workflow', en: 'UI/UX & Workflow' },
      items: [
        {
          name: 'Figma',
          proof: {
            id: 'Wireframe, komponen interaktif, & design token handoff',
            en: 'Wireframes, interactive prototypes, & design tokens',
          },
        },
        {
          name: 'Conversion UX',
          proof: {
            id: 'Audit hierarki visual, copywriting CTA, & alur checkout',
            en: 'Visual hierarchy, CTA placement, & checkout flow audits',
          },
        },
        {
          name: 'Web Performance',
          proof: {
            id: 'Optimasi Core Web Vitals & skor Lighthouse 95+',
            en: 'Core Web Vitals optimization & 95+ Lighthouse scores',
          },
        },
        {
          name: 'Git & Automated Testing',
          proof: {
            id: 'Alur kerja branch bersih & verifikasi rilis terukur',
            en: 'Clean branching workflows & reliable release checks',
          },
        },
      ],
    },
  ] as SkillGroup[],

  projects: [
    {
      id: 'kasirflow-pos',
      title: 'KasirFlow — Cloud POS & Inventory',
      client: 'Retail F&B Multi-Cabang',
      year: '2026',
      category: { id: 'Web App / SaaS', en: 'Web App / SaaS' },
      metric: { id: '-38% Waktu Rekap Stok', en: '-38% Stock Audit Time' },
      summary: {
        id: 'Aplikasi kasir & pemantauan stok real-time untuk 12 cabang kedai kopi.',
        en: 'Real-time POS and multi-branch inventory dashboard for 12 coffee shop outlets.',
      },
      problem: {
        id: 'Klien masih merekap penjualan harian lewat spreadsheet terpisah per cabang, menyebabkan selisih stok dan keterlambatan laporan omzet.',
        en: 'The client reconciled daily sales via separate spreadsheets per outlet, causing stock discrepancies and delayed revenue reports.',
      },
      solution: {
        id: 'Merancang ulang antarmuka kasir agar bisa dipakai di tablet dengan 2 ketukan per order, serta membangun dashboard pusat berbasis React, TypeScript, dan Supabase real-time.',
        en: 'Redesigned the tablet POS UI for 2-tap order entry and built a centralized real-time dashboard using React, TypeScript, and Supabase.',
      },
      impact: {
        id: 'Waktu tutup buku harian turun dari 45 menit menjadi di bawah 10 menit, dan selisih stok bulanan berkurang 38%.',
        en: 'Daily closing reconciliation dropped from 45 minutes to under 10 minutes, cutting monthly stock variance by 38%.',
      },
      stack: ['React', 'TypeScript', 'Tailwind CSS', 'Supabase', 'Recharts'],
      liveUrl: 'https://example.com',
      githubUrl: 'https://github.com/username/kasirflow',
      accent: 'emerald',
    },
    {
      id: 'nusantara-studio',
      title: 'Nusantara Arch — Interactive Portfolio',
      client: 'Studio Arsitektur Jakarta',
      year: '2025',
      category: { id: 'Company Profile', en: 'Company Profile' },
      metric: { id: '+64% Lead Konsultasi', en: '+64% Consultation Leads' },
      summary: {
        id: 'Website profil perusahaan arsitektur dengan galeri proyek interaktif dan filter tipe bangunan.',
        en: 'Architectural firm showcase with interactive project filtering and high-speed media delivery.',
      },
      problem: {
        id: 'Website lama lambat memuat foto resolusi tinggi dan tidak memiliki alur yang jelas untuk calon klien memesan sesi konsultasi.',
        en: 'The legacy site loaded high-res imagery slowly and lacked a clear funnel for prospective clients to book consultations.',
      },
      solution: {
        id: 'Membangun layout editorial bersih dengan lazy-loading progresif, transisi halaman halus via Framer Motion, serta formulir ringkas terintegrasi WhatsApp.',
        en: 'Built a clean editorial layout with progressive image loading, Framer Motion transitions, and a streamlined WhatsApp-integrated inquiry flow.',
      },
      impact: {
        id: 'Waktu muat halaman turun ke 0.9 detik (Lighthouse 98) dan jumlah permintaan konsultasi meningkat 64% dalam 2 bulan.',
        en: 'Page load dropped to 0.9s (Lighthouse 98) and qualified consultation inquiries rose 64% within two months.',
      },
      stack: ['Next.js', 'Tailwind CSS', 'Framer Motion', 'Cloudinary'],
      liveUrl: 'https://example.com',
      githubUrl: 'https://github.com/username/nusantara-arch',
      accent: 'sky',
    },
    {
      id: 'edupay-billing',
      title: 'EduPay — Portal Tagihan Sekolah',
      client: 'Yayasan Pendidikan Swasta',
      year: '2025',
      category: { id: 'Fintech / Portal', en: 'Fintech / Portal' },
      metric: { id: '2.400+ Wali Murid Aktif', en: '2,400+ Active Parents' },
      summary: {
        id: 'Portal pembayaran SPP otomatis dengan notifikasi WhatsApp dan bukti bayar digital.',
        en: 'Automated tuition billing portal with virtual account payments and instant digital receipts.',
      },
      problem: {
        id: 'Admin keuangan harus memverifikasi ratusan bukti transfer manual setiap awal bulan.',
        en: 'Finance admins had to manually verify hundreds of bank transfer receipts at the start of every month.',
      },
      solution: {
        id: 'Integrasi payment gateway (Virtual Account & QRIS) dengan webhook otomatis, portal wali murid mobile-first, dan ekspor laporan akuntansi 1-klik.',
        en: 'Integrated payment gateway webhooks (Virtual Account & QRIS), a mobile-first parent portal, and 1-click accounting exports.',
      },
      impact: {
        id: 'Menghilangkan 100% verifikasi transfer manual dan mempercepat pembayaran tepat waktu hingga 92%.',
        en: 'Eliminated 100% of manual transfer checks and lifted on-time tuition payments to 92%.',
      },
      stack: ['React', 'Node.js', 'PostgreSQL', 'Prisma', 'Midtrans API'],
      liveUrl: 'https://example.com',
      githubUrl: 'https://github.com/username/edupay',
      accent: 'amber',
    },
    {
      id: 'veloce-booking',
      title: 'Veloce — Clinic Appointment System',
      client: 'Klinik Gigi & Estetika',
      year: '2024',
      category: { id: 'Booking System', en: 'Booking System' },
      metric: { id: '-50% No-Show Pasien', en: '-50% Patient No-Shows' },
      summary: {
        id: 'Sistem reservasi jadwal dokter mandiri dengan pengingat otomatis dan pilih slot real-time.',
        en: 'Self-service doctor appointment booking system with real-time slot availability and reminders.',
      },
      problem: {
        id: 'Pasien sering antre lama karena bentrok jadwal reservasi manual lewat chat admin.',
        en: 'Patients faced long wait times due to double-booked slots managed manually over chat.',
      },
      solution: {
        id: 'Merancang alur booking 3 langkah yang ramah pengguna mobile dengan sinkronisasi jadwal dokter real-time.',
        en: 'Designed a 3-step mobile-friendly booking flow synced with real-time doctor schedules.',
      },
      impact: {
        id: 'Tingkat ketidakhadiran pasien turun 50% dan beban chat admin berkurang drastis.',
        en: 'Patient no-show rates dropped by 50% while freeing up front-desk staff.',
      },
      stack: ['TypeScript', 'React', 'Tailwind CSS', 'Express', 'PostgreSQL'],
      liveUrl: 'https://example.com',
      githubUrl: 'https://github.com/username/veloce-booking',
      accent: 'rose',
    },
  ] as ProjectItem[],
};
