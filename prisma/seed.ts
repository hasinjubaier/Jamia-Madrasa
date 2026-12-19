import {
  AdmissionStatus,
  AttendanceStatus,
  DonationStatus,
  FatwaStatus,
  FundType,
  GatepassStatus,
  LibraryItemType,
  PaymentChannel,
  ResidentialType,
  Role,
} from "@prisma/client";
import { createHash, scryptSync } from "node:crypto";
import prisma from "../lib/prisma";

function hashPassword(plain: string, salt: string): string {
  const derived = scryptSync(plain, salt, 32).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

async function main() {
  console.log("Seeding Jamia Madrasa (জামিয়া মাদ্রাসা) Neon database...");

  // --------------------------------------------------------------------------
  // 1. Departments (4 Core Qawmi Academic Divisions)
  // --------------------------------------------------------------------------
  const departmentsData = [
    {
      slug: "noorani-maktab",
      nameBn: "নূরানী ও মক্তব বিভাগ",
      nameEn: "Noorani & Maktab Department",
      durationLabel: "২–৩ বছর • প্রারম্ভিক স্তর",
      descriptionBn:
        "তাজবীদসহ কুরআনুল কারীমের সহীহ তিলাওয়াত, মাসনূন দুআ, মৌলিক মাসআলা-মাসায়িল ও বাংলা-ইংরেজি-গণিতের সমন্বিত ভিত্তি শিক্ষা।",
      syllabusPdfUrl: "/syllabi/noorani-maktab.pdf",
      displayOrder: 1,
    },
    {
      slug: "hifzul-quran",
      nameBn: "হিফজুল কুরআন বিভাগ",
      nameEn: "Hifzul Quran Department",
      durationLabel: "৩–৪ বছর • সম্পূর্ণ কুরআন হিফজ",
      descriptionBn:
        "দক্ষ হাফেজ ও কারী উস্তাদদের সরাসরি তত্ত্বাবধানে দৈনিক সবক, সাত সবক, আমুখতা ও মাশকের মাধ্যমে তাজবীদসম্মত সম্পূর্ণ কুরআন মুখস্থ।",
      syllabusPdfUrl: "/syllabi/hifzul-quran.pdf",
      displayOrder: 2,
    },
    {
      slug: "kitab-jamat",
      nameBn: "কিতাবখানা ও জামাত বিভাগ",
      nameEn: "Kitabkhana & Jamat Department",
      durationLabel: "৭ বছর • মীযান থেকে মিশকাত",
      descriptionBn:
        "দারসে নিযামী অনুসরণে আরবি ব্যাকরণ (নাহু-সরফ), বালাগাত, ফিকহ, উসূলে ফিকহ, তাফসীর ও হাদীস শাস্ত্রের ধারাবাহিক পাঠদান।",
      syllabusPdfUrl: "/syllabi/kitab-jamat.pdf",
      displayOrder: 3,
    },
    {
      slug: "dawrah-ifta",
      nameBn: "দাওরায়ে হাদীস ও তাখাস্সুস ফিল ফিকহ",
      nameEn: "Dawrah-e-Hadith & Darul Ifta",
      durationLabel: "১–২ বছর • তাকমীল ও ইফতা",
      descriptionBn:
        "সিহাহ সিত্তাহসহ কুতুবে হাদীসের সনদভিত্তিক দরস এবং দক্ষ মুফতিয়ানে কিরামের তত্ত্বাবধানে ইসলামী ফিকহ ও ফতোয়া গবেষণার উচ্চতর বিভাগ।",
      syllabusPdfUrl: "/syllabi/dawrah-ifta.pdf",
      displayOrder: 4,
    },
  ];

  const deptBySlug: Record<string, string> = {};
  for (const dept of departmentsData) {
    const saved = await prisma.department.upsert({
      where: { slug: dept.slug },
      update: {
        nameBn: dept.nameBn,
        nameEn: dept.nameEn,
        durationLabel: dept.durationLabel,
        descriptionBn: dept.descriptionBn,
        syllabusPdfUrl: dept.syllabusPdfUrl,
        displayOrder: dept.displayOrder,
      },
      create: dept,
    });
    deptBySlug[dept.slug] = saved.id;
  }

  // --------------------------------------------------------------------------
  // 2. Staff & Guardian Users
  // --------------------------------------------------------------------------
  const seedUsers = [
    {
      staffId: "STF-1001",
      name: "মাওলানা মুহাম্মদ আব্দুর রহমান (মুহতামিম)",
      phone: "+8801712345601",
      email: "muhtamim@jamiamadrasa.edu.bd",
      passwordHash: hashPassword("Jamia@Muhtamim2026!", "jamia-salt-1001"),
      role: Role.MUHTAMIM,
      is2faEnabled: true,
    },
    {
      staffId: "STF-1002",
      name: "মাওলানা মুফতি কামরুল ইসলাম (নাযিমে তা'লীমাত)",
      phone: "+8801712345602",
      email: "nazim@jamiamadrasa.edu.bd",
      passwordHash: hashPassword("Jamia@Nazim2026!", "jamia-salt-1002"),
      role: Role.NAZIM_E_TALIMAT,
      is2faEnabled: true,
    },
    {
      staffId: "STF-1003",
      name: "মুফতি আব্দুল মালেক কাসেমী (প্রধান মুফতি)",
      phone: "+8801712345603",
      email: "chiefmufti@jamiamadrasa.edu.bd",
      passwordHash: hashPassword("Jamia@Mufti2026!", "jamia-salt-1003"),
      role: Role.CHIEF_MUFTI,
      is2faEnabled: true,
    },
    {
      staffId: "STF-1004",
      name: "মুফতি যাকারিয়া মাহমুদ (মুফতিয়ে সানি)",
      phone: "+8801712345604",
      email: "muftisani@jamiamadrasa.edu.bd",
      passwordHash: hashPassword("Jamia@Sani2026!", "jamia-salt-1004"),
      role: Role.MUFTI_SANI,
      is2faEnabled: true,
    },
    {
      staffId: "STF-1005",
      name: "মাওলানা হাবিবুল্লাহ (হিসাবরক্ষক)",
      phone: "+8801712345605",
      email: "accounts@jamiamadrasa.edu.bd",
      passwordHash: hashPassword("Jamia@Accounts2026!", "jamia-salt-1005"),
      role: Role.ACCOUNTANT,
      is2faEnabled: true,
    },
    {
      staffId: "STF-1006",
      name: "হাফেজ কারী মোস্তফা কামাল (হিফজ উস্তাদ)",
      phone: "+8801712345606",
      email: "hifzustad@jamiamadrasa.edu.bd",
      passwordHash: hashPassword("Jamia@Hifz2026!", "jamia-salt-1006"),
      role: Role.HIFZ_USTAD,
      is2faEnabled: true,
    },
    {
      staffId: null,
      name: "জনাব রফিকুল ইসলাম (অভিভাবক)",
      phone: "+8801811223344",
      email: "guardian.rafiq@example.com",
      passwordHash: hashPassword("Guardian@2026!", "jamia-salt-2001"),
      role: Role.GUARDIAN,
      is2faEnabled: false,
    },
    {
      staffId: null,
      name: "জনাব শহীদুল্লাহ (অভিভাবক)",
      phone: "+8801911223355",
      email: "guardian.shahid@example.com",
      passwordHash: hashPassword("Guardian@2026!", "jamia-salt-2002"),
      role: Role.GUARDIAN,
      is2faEnabled: false,
    },
  ];

  const userByPhone: Record<string, string> = {};
  for (const u of seedUsers) {
    const saved = await prisma.user.upsert({
      where: { phone: u.phone },
      update: {
        staffId: u.staffId,
        name: u.name,
        email: u.email,
        passwordHash: u.passwordHash,
        role: u.role,
        is2faEnabled: true,
        isActive: true,
      },
      create: u,
    });
    userByPhone[u.phone] = saved.id;
  }

  const ustadId = userByPhone["+8801712345606"];
  const nazimId = userByPhone["+8801712345602"];
  const chiefMuftiId = userByPhone["+8801712345603"];
  const muftiSaniId = userByPhone["+8801712345604"];
  const muhtamimId = userByPhone["+8801712345601"];
  const guardian1Id = userByPhone["+8801811223344"];
  const guardian2Id = userByPhone["+8801911223355"];

  // --------------------------------------------------------------------------
  // 3. Students & Admission Applications
  // --------------------------------------------------------------------------
  const student1 = await prisma.student.upsert({
    where: { rollNumber: "JM-1448-H001" },
    update: {},
    create: {
      rollNumber: "JM-1448-H001",
      nameBn: "মুহাম্মদ আব্দুল্লাহ আল-মামুন",
      nameEn: "Muhammad Abdullah Al-Mamun",
      departmentId: deptBySlug["hifzul-quran"],
      section: "হালকা-ক (হাফেজ মোস্তফা)",
      residentialType: ResidentialType.ABASHIK_BOARDING,
      isLillahOrphan: false,
      monthlyKhoraki: 2500,
      guardianId: guardian1Id,
      isActive: true,
    },
  });

  const student2 = await prisma.student.upsert({
    where: { rollNumber: "JM-1448-H002" },
    update: {},
    create: {
      rollNumber: "JM-1448-H002",
      nameBn: "হাফেজ আহমাদুল্লাহ তামিম",
      nameEn: "Hafez Ahmadullah Tamim",
      departmentId: deptBySlug["hifzul-quran"],
      section: "হালকা-ক (হাফেজ মোস্তফা)",
      residentialType: ResidentialType.ABASHIK_BOARDING,
      isLillahOrphan: true,
      monthlyKhoraki: 0,
      guardianId: guardian2Id,
      isActive: true,
    },
  });

  const student3 = await prisma.student.upsert({
    where: { rollNumber: "JM-1448-K014" },
    update: {},
    create: {
      rollNumber: "JM-1448-K014",
      nameBn: "তাওহীদুল ইসলাম সিয়াম",
      nameEn: "Tawhidul Islam Siam",
      departmentId: deptBySlug["kitab-jamat"],
      section: "জামাতে হেদায়াতুন্নাহু",
      residentialType: ResidentialType.ONABASHIK_DAY,
      isLillahOrphan: false,
      monthlyKhoraki: 0,
      guardianId: guardian1Id,
      isActive: true,
    },
  });

  const studentRaihan = await prisma.student.upsert({
    where: { rollNumber: "JM-HIFZ-101" },
    update: {
      nameBn: "মুহাম্মাদ রাইহান আহমদ",
      nameEn: "Muhammad Raihan Ahmad",
      departmentId: deptBySlug["hifzul-quran"],
      section: "শাখা-ক (হালকায়ে হিফজ)",
      residentialType: ResidentialType.ABASHIK_BOARDING,
      isLillahOrphan: false,
      monthlyKhoraki: 3000,
      guardianId: guardian1Id,
      isActive: true,
    },
    create: {
      rollNumber: "JM-HIFZ-101",
      nameBn: "মুহাম্মাদ রাইহান আহমদ",
      nameEn: "Muhammad Raihan Ahmad",
      departmentId: deptBySlug["hifzul-quran"],
      section: "শাখা-ক (হালকায়ে হিফজ)",
      residentialType: ResidentialType.ABASHIK_BOARDING,
      isLillahOrphan: false,
      monthlyKhoraki: 3000,
      guardianId: guardian1Id,
      isActive: true,
    },
  });

  const student4 = await prisma.student.upsert({
    where: { rollNumber: "JM-1448-N004" },
    update: {},
    create: {
      rollNumber: "JM-1448-N004",
      nameBn: "আব্রারুল আলম",
      nameEn: "Abrarul Alam",
      departmentId: deptBySlug["noorani-maktab"],
      section: "নূরানী শাখা-খ",
      residentialType: ResidentialType.ABASHIK_BOARDING,
      isLillahOrphan: false,
      monthlyKhoraki: 2500,
      guardianId: guardian2Id,
      isActive: true,
    },
  });

  await prisma.admissionApplication.upsert({
    where: { rollNumber: "ADM-1448-0101" },
    update: {},
    create: {
      rollNumber: "ADM-1448-0101",
      hijriSession: "১৪৪৮ হিজরি",
      studentNameBn: "মুহাম্মদ আনাস বিন সাইদ",
      studentNameEn: "Muhammad Anas Bin Sayeed",
      dateOfBirth: new Date("2015-03-14T00:00:00.000Z"),
      birthRegOrNidEnc: "ENC:breg_20151591023489123",
      departmentId: deptBySlug["noorani-maktab"],
      residentialType: ResidentialType.ABASHIK_BOARDING,
      guardianName: "মোঃ সাইদুর রহমান",
      guardianPhone: "+8801722334455",
      previousMadrasa: "দারুল কুরআন নূরানী একাডেমি, চট্টগ্রাম",
      verificationHash: sha256("ADM-1448-0101|jamia-madrasa"),
      status: AdmissionStatus.PENDING_EXAM,
    },
  });

  // --------------------------------------------------------------------------
  // 4. Hifz Sabaq Logs, Exam Results, Gatepass & SMS Logs
  // --------------------------------------------------------------------------
  const existingHifzCount = await prisma.hifzSabaqLog.count();
  if (existingHifzCount === 0) {
    await prisma.hifzSabaqLog.createMany({
      data: [
        {
          studentId: student1.id,
          ustadId,
          logDate: new Date("2026-12-17T08:30:00.000Z"),
          sabaqPara: 18,
          sabaqPage: "পৃষ্ঠা ১২-১৩ (সূরা মুমিনূন)",
          satSabaqGrade: "মুমতায (A+)",
          amukhtaAmount: "১.৫ পারা (পারা ১১–১২)",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark: "তাজবীদ ও গুন্নাহ মাশাআল্লাহ অত্যন্ত সুন্দর হয়েছে।",
          smsSent: true,
        },
        {
          studentId: student1.id,
          ustadId,
          logDate: new Date("2026-12-18T08:30:00.000Z"),
          sabaqPara: 18,
          sabaqPage: "পৃষ্ঠা ১৪-১৫ (সূরা নূর)",
          satSabaqGrade: "জাইয়্যিদ জিদ্দান (A)",
          amukhtaAmount: "২ পারা (পারা ১৩–১৪)",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark: "সাত সবক আরও একটু মশক করা প্রয়োজন।",
          smsSent: true,
        },
        {
          studentId: student2.id,
          ustadId,
          logDate: new Date("2026-12-18T09:00:00.000Z"),
          sabaqPara: 29,
          sabaqPage: "পৃষ্ঠা ৬-৮ (সূরা জিন ও মুযযাম্মিল)",
          satSabaqGrade: "মুমতায (A+)",
          amukhtaAmount: "৩ পারা (পারা ২৫–২৭)",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark: "ইনশাআল্লাহ আগামী মাসে খতম সম্পন্ন হবে।",
          smsSent: true,
        },
      ],
    });
  }

  await prisma.examResult.upsert({
    where: { verificationHash: sha256("JM-1448-K014|1447|FIRST_TERM") },
    update: {},
    create: {
      studentId: student3.id,
      hijriYear: "১৪৪৭-১৪৪৮ হিজরি",
      examTerm: "১ম সাময়িক পরীক্ষা — ১৪৪৮ হিজরি",
      subjectScores: [
        { subject: "হেদায়াতুন্নাহু", obtained: 94, max: 100 },
        { subject: "নূরুল ঈযাহ (ফিকহ)", obtained: 91, max: 100 },
        { subject: "ইলমুস সীগাহ", obtained: 88, max: 100 },
        { subject: "কাসাসুন নাবিয়্যীন", obtained: 95, max: 100 },
        { subject: "বাংলা ও সাধারণ জ্ঞান", obtained: 90, max: 100 },
      ],
      totalMarks: 458,
      maxMarks: 500,
      meritPosition: 2,
      verificationHash: sha256("JM-1448-K014|1447|FIRST_TERM"),
    },
  });

  // Enrich JM-HIFZ-101 idempotently (Hifz logs, ExamResult, Khoraki, Gatepass, SMS)
  const raihanHifzCount = await prisma.hifzSabaqLog.count({
    where: { studentId: studentRaihan.id },
  });
  if (raihanHifzCount === 0) {
    await prisma.hifzSabaqLog.createMany({
      data: [
        {
          studentId: studentRaihan.id,
          ustadId,
          logDate: new Date("2026-12-14T08:30:00.000Z"),
          sabaqPara: 17,
          sabaqPage: "পৃষ্ঠা ৮",
          satSabaqGrade: "মুমতাজ (A+)",
          amukhtaAmount: "১ পারা",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark: "সবক ও সাত-সবক উভয়ই সুন্দর ছিল।",
          smsSent: true,
        },
        {
          studentId: studentRaihan.id,
          ustadId,
          logDate: new Date("2026-12-15T08:30:00.000Z"),
          sabaqPara: 17,
          sabaqPage: "পৃষ্ঠা ৯",
          satSabaqGrade: "মুমতাজ (A+)",
          amukhtaAmount: "১ পারা",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark: "মাখরাজ ও গুন্নাহ যথাযথ হয়েছে।",
          smsSent: true,
        },
        {
          studentId: studentRaihan.id,
          ustadId,
          logDate: new Date("2026-12-16T08:30:00.000Z"),
          sabaqPara: 17,
          sabaqPage: "পৃষ্ঠা ১০",
          satSabaqGrade: "জায়্যিদ জিদ্দান (A)",
          amukhtaAmount: "১.৫ পারা",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark: "সাত-সবকে আরও মনোযোগ প্রয়োজন।",
          smsSent: true,
        },
        {
          studentId: studentRaihan.id,
          ustadId,
          logDate: new Date("2026-12-17T08:30:00.000Z"),
          sabaqPara: 17,
          sabaqPage: "পৃষ্ঠা ১১",
          satSabaqGrade: "মুমতাজ (A+)",
          amukhtaAmount: "১.৫ পারা",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark: "আমুখতা সাবলীল হয়েছে।",
          smsSent: true,
        },
        {
          studentId: studentRaihan.id,
          ustadId,
          logDate: new Date("2026-12-18T08:30:00.000Z"),
          sabaqPara: 17,
          sabaqPage: "পৃষ্ঠা ১২",
          satSabaqGrade: "মুমতাজ (A+)",
          amukhtaAmount: "১.৫ পারা",
          attendance: AttendanceStatus.PRESENT,
          ustadRemark:
            "ছাত্রের মনোযোগ অত্যন্ত প্রশংসনীয়। নিয়মিত আমুখতা ও সবক চমৎকার শুনিয়েছেন। আল্লাহ তাআলা দ্বীনের জন্য কবুল করুন। আমীন।",
          smsSent: true,
        },
      ],
    });
  }

  await prisma.examResult.upsert({
    where: { verificationHash: sha256("JM-HIFZ-101|1448|FIRST_TERM") },
    update: {},
    create: {
      studentId: studentRaihan.id,
      hijriYear: "১৪৪৮ হিজরি",
      examTerm: "১ম সাময়িক পরীক্ষা — ১৪৪৮ হিজরি",
      subjectScores: [
        { subject: "কুরআন তিলাওয়াত ও তাজবীদ", obtained: 98, max: 100 },
        { subject: "হিফজ পরীক্ষা (মৌখিক)", obtained: 99, max: 100 },
        { subject: "আদব ও মাসায়েল", obtained: 92, max: 100 },
        { subject: "আকাইদ ও ফিকহ", obtained: 94, max: 100 },
        { subject: "বাংলা ও গণিত", obtained: 93, max: 100 },
      ],
      totalMarks: 476,
      maxMarks: 500,
      meritPosition: 1,
      verificationHash: sha256("JM-HIFZ-101|1448|FIRST_TERM"),
    },
  });

  await prisma.examResult.upsert({
    where: { verificationHash: sha256("JM-1448-H001|1448|FIRST_TERM") },
    update: {},
    create: {
      studentId: student1.id,
      hijriYear: "১৪৪৮ হিজরি",
      examTerm: "১ম সাময়িক পরীক্ষা — ১৪৪৮ হিজরি",
      subjectScores: [
        { subject: "কুরআন তিলাওয়াত ও তাজবীদ", obtained: 95, max: 100 },
        { subject: "হিফজ পরীক্ষা (মৌখিক)", obtained: 94, max: 100 },
        { subject: "আদব ও মাসায়েল", obtained: 89, max: 100 },
        { subject: "আকাইদ ও ফিকহ", obtained: 86, max: 100 },
        { subject: "বাংলা ও গণিত", obtained: 84, max: 100 },
      ],
      totalMarks: 448,
      maxMarks: 500,
      meritPosition: 3,
      verificationHash: sha256("JM-1448-H001|1448|FIRST_TERM"),
    },
  });

  await prisma.khorakiPayment.upsert({
    where: { receiptNo: "JM-KHR-1448-0101" },
    update: {},
    create: {
      receiptNo: "JM-KHR-1448-0101",
      studentId: studentRaihan.id,
      billingMonth: "জুমাদাল উখরা ১৪৪৮ / ডিসেম্বর ২০২৬",
      amountBdt: 3000,
      channel: PaymentChannel.BKASH,
      gatewayTrxId: "BKXKHR1448101",
      status: DonationStatus.AUTO_VERIFIED,
    },
  });

  const raihanGatepassCount = await prisma.gatepassRequest.count({
    where: { studentId: studentRaihan.id },
  });
  if (raihanGatepassCount === 0) {
    await prisma.gatepassRequest.create({
      data: {
        studentId: studentRaihan.id,
        requestedByName: "জনাব রফিকুল ইসলাম",
        reason: "পারিবারিক জরুরি সাক্ষাৎ ও স্বাস্থ্য পরীক্ষা",
        leaveDays: 3,
        makerUstadName: "হাফেজ কারী মোস্তফা কামাল",
        status: GatepassStatus.APPROVED,
        approvedById: nazimId,
        guardianSmsSent: true,
      },
    });
  }

  const raihanSmsCount = await prisma.smsLog.count({
    where: { phone: "+8801811223344", category: "GATEPASS_APPROVED" },
  });
  if (raihanSmsCount === 0) {
    await prisma.smsLog.createMany({
      data: [
        {
          phone: "+8801811223344",
          category: "KHORAKI_PAYMENT",
          message:
            "মাসিক খোরাকি পরিশোধ — ১৫ ডিসে ২০২৬ (৳ ৩,০০০/- প্রাপ্ত)। রসিদ: JM-KHR-1448-0101। - জামিয়া মাদ্রাসা",
          status: "DELIVERED",
        },
        {
          phone: "+8801811223344",
          category: "HIFZ_DAILY_REPORT",
          message:
            "দৈনিক সবক আপডেট — ১৭ ডিসে ২০২৬: পারা ১৭, পৃষ্ঠা ১২ (গ্রেড: মুমতাজ A+)। - জামিয়া মাদ্রাসা",
          status: "DELIVERED",
        },
        {
          phone: "+8801811223344",
          category: "GATEPASS_APPROVED",
          message:
            "গেটপাস অনুমোদন — ১৮ ডিসে ২০২৬: ৩ দিনের ছুটি নাযেমে তালীমাত কর্তৃক মঞ্জুর হয়েছে। - জামিয়া মাদ্রাসা",
          status: "DELIVERED",
        },
      ],
    });
  }

  const existingGatepass = await prisma.gatepassRequest.count();
  if (existingGatepass === 0) {
    await prisma.gatepassRequest.create({
      data: {
        studentId: student1.id,
        requestedByName: "জনাব রফিকুল ইসলাম",
        reason: "পারিবারিক জরুরি প্রয়োজন (বড় বোনের বিবাহ অনুষ্ঠান)",
        leaveDays: 2,
        makerUstadName: "হাফেজ কারী মোস্তফা কামাল",
        status: GatepassStatus.APPROVED,
        approvedById: nazimId,
        guardianSmsSent: true,
      },
    });
  }

  const pendingGatepassCount = await prisma.gatepassRequest.count({
    where: { status: GatepassStatus.PENDING },
  });
  if (pendingGatepassCount === 0) {
    await prisma.gatepassRequest.createMany({
      data: [
        {
          studentId: studentRaihan.id,
          requestedByName: "জনাব রফিকুল ইসলাম (পিতা)",
          reason: "মেডিকেল চেকআপ ও চোখের ডাক্তার দেখানো",
          leaveDays: 1,
          makerUstadName: "অভিভাবক: জনাব রফিকুল ইসলাম",
          status: GatepassStatus.PENDING,
          guardianSmsSent: true,
        },
        {
          studentId: student2.id,
          requestedByName: "মাওলানা হোসাইন আহমদ",
          reason: "পারিবারিক জরুরি প্রয়োজনে বাড়ি গমন",
          leaveDays: 3,
          makerUstadName: "মাওলানা হোসাইন আহমদ",
          status: GatepassStatus.PENDING,
          guardianSmsSent: false,
        },
        {
          studentId: student4.id,
          requestedByName: "মাওলানা আব্দুল কারীম",
          reason: "অসুস্থতা — জ্বরের জন্য চিকিৎসা ও বিশ্রাম",
          leaveDays: 2,
          makerUstadName: "মাওলানা আব্দুল কারীম",
          status: GatepassStatus.PENDING,
          guardianSmsSent: false,
        },
      ],
    });
  }

  const existingSmsCount = await prisma.smsLog.count();
  if (existingSmsCount === 0) {
    await prisma.smsLog.create({
      data: {
        phone: "+8801811223344",
        category: "HIFZ_DAILY_REPORT",
        message:
          "আসসালামু আলাইকুম। আপনার সন্তান মুহাম্মদ আব্দুল্লাহ আজ সূরা নূর ২ পৃষ্ঠা সবক শুনিয়েছে (গ্রেড: মুমতায)। - জামিয়া মাদ্রাসা",
        status: "DELIVERED",
      },
    });
  }

  // --------------------------------------------------------------------------
  // 5. Shariah-Separated Donations & Khoraki Payments
  // --------------------------------------------------------------------------
  await prisma.donation.upsert({
    where: { receiptNo: "JM-DON-1448-0001" },
    update: {},
    create: {
      receiptNo: "JM-DON-1448-0001",
      fundType: FundType.LILLAH_BOARDING,
      amountBdt: 10000,
      donorName: "আলহাজ্ব মিজানুর রহমান",
      donorPhone: "+8801711002233",
      donorEmail: "mizanur@example.com",
      channel: PaymentChannel.BKASH,
      gatewayTrxId: "BKX948271001",
      status: DonationStatus.AUTO_VERIFIED,
      smsReceiptSent: true,
      verificationHash: sha256("JM-DON-1448-0001|10000|LILLAH_BOARDING"),
    },
  });

  await prisma.donation.upsert({
    where: { receiptNo: "JM-DON-1448-0002" },
    update: {},
    create: {
      receiptNo: "JM-DON-1448-0002",
      fundType: FundType.ZAKAT_FITRAH_TAMLIK,
      amountBdt: 25000,
      donorName: "ডা. ফয়সাল আহমেদ",
      donorPhone: "+8801819005544",
      channel: PaymentChannel.BANK_TRANSFER,
      gatewayTrxId: "IBBL-20261218-7712",
      status: DonationStatus.AUTO_VERIFIED,
      smsReceiptSent: true,
      verificationHash: sha256("JM-DON-1448-0002|25000|ZAKAT_FITRAH_TAMLIK"),
    },
  });

  await prisma.donation.upsert({
    where: { receiptNo: "JM-DON-1448-0003" },
    update: {},
    create: {
      receiptNo: "JM-DON-1448-0003",
      fundType: FundType.MOSQUE_CONSTRUCTION,
      amountBdt: 50000,
      donorName: "আলহাজ্ব আব্দুর রহিম (মসজিদ অনুদান)",
      donorPhone: "+8801715006677",
      channel: PaymentChannel.SSLCOMMERZ_CARD,
      gatewayTrxId: "SSL202612189903",
      status: DonationStatus.AUTO_VERIFIED,
      smsReceiptSent: true,
      verificationHash: sha256("JM-DON-1448-0003|50000|MOSQUE_CONSTRUCTION"),
    },
  });

  await prisma.donation.upsert({
    where: { receiptNo: "JM-DON-1448-0004" },
    update: {},
    create: {
      receiptNo: "JM-DON-1448-0004",
      fundType: FundType.GENERAL_SADAQAH,
      amountBdt: 5000,
      donorName: "মোঃ তাওহীদ ইসলাম (সদকা)",
      donorPhone: "+8801915007788",
      channel: PaymentChannel.ROCKET,
      gatewayTrxId: "RKT202612189904",
      status: DonationStatus.AUTO_VERIFIED,
      smsReceiptSent: true,
      verificationHash: sha256("JM-DON-1448-0004|5000|GENERAL_SADAQAH"),
    },
  });

  await prisma.khorakiPayment.upsert({
    where: { receiptNo: "JM-KHR-1448-0001" },
    update: {},
    create: {
      receiptNo: "JM-KHR-1448-0001",
      studentId: student1.id,
      billingMonth: "ডিসেম্বর ২০২৬",
      amountBdt: 2500,
      channel: PaymentChannel.NAGAD,
      gatewayTrxId: "NGD88210455",
      status: DonationStatus.AUTO_VERIFIED,
    },
  });

  // --------------------------------------------------------------------------
  // 6. Darul Ifta Verified Fatwas (with Arabic Kitab Hawala)
  // --------------------------------------------------------------------------
  const fatwasData = [
    {
      fatwaNumber: "1448-032",
      trackingCode: "IF-1448-0032",
      category: "মুয়ামালাত ও ব্যবসা",
      askerName: "জনাব তানভীর আহমদ",
      askerPhone: "+8801711334455",
      questionTitleBn: "অনলাইন ব্যবসা ও অগ্রিম টাকা নেওয়ার শরয়ী হুকুম কী?",
      questionBodyBn:
        "সম্মানিত মুফতি সাহেব, বর্তমান যুগে অনলাইন পেজের মাধ্যমে গ্রাহকের কাছ থেকে অগ্রিম মূল্য গ্রহণ করে নির্দিষ্ট সময়ের মধ্যে পণ্য সরবরাহ (বাইয়ে সালাম বা প্রি-অর্ডার) করার শরয়ী বিধান কী? এতে কোনো শর্ত ভঙ্গ হলে গুনাহ হবে কি না?",
      answerBodyBn:
        "বিসমিল্লাহির রাহমানির রাহীম। অগ্রিম মূল্য গ্রহণ করে নির্দিষ্ট সময়ের মধ্যে পণ্য সরবরাহ করার চুক্তি (বাইয়ে সালাম) শরীয়তের শর্ত সাপেক্ষে জায়েয। তবে শর্ত হলো পণ্যের গুণগত মান, পরিমাণ, মূল্য এবং ডেলিভারির সুনির্দিষ্ট সময় ও স্থান চুক্তির মজলিসেই স্পষ্টভাবে নির্ধারণ করতে হবে। এছাড়া বিক্রেতার জন্য প্রতারণা ও অস্পষ্টতা (গারার) সম্পূর্ণ বর্জন করা ফরজ। যদি নির্দিষ্ট সময়ে সরবরাহ সম্ভব না হয়, তবে ক্রেতার পূর্ণ অর্থ ফেরত পাওয়ার অধিকার সংরক্ষিত থাকবে।",
      arabicHawalaRtl:
        "السَّلَمُ جَائِزٌ إِذَا كَانَ الْمُسْلَمُ فِيهِ مَعْلُومَ الْجِنْسِ وَالْقَدْرِ وَالْوَصْفِ، وَالْأَجَلُ مَعْلُومًا، وَرَأْسُ الْمَالِ مَقْبُوضًا فِي الْمَجْلِسِ. (الهداية في شرح بداية المبتدي: ٣/٦٥؛ رد المحتار: ٥/٢٠٩)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "২২ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-18T10:30:00.000Z"),
    },
    {
      fatwaNumber: "1448-028",
      trackingCode: "IF-1448-0028",
      category: "নামাজ ও ইবাদত",
      askerName: "মোঃ রাশেদুল ইসলাম",
      askerPhone: "+8801812556677",
      questionTitleBn: "চলন্ত ট্রেন বা যানবাহনে ফরজ নামাজ আদায়ের বিধান ও সতর্কতা",
      questionBodyBn:
        "দীর্ঘ যাত্রায় ট্রেন, বাস বা লঞ্চে সফর অবস্থায় ফরজ নামাজের ওয়াক্ত শেষ হওয়ার আশঙ্কা থাকলে কীভাবে নামাজ আদায় করতে হবে? বসে ইশারায় নামাজ আদায় করলে তা শুদ্ধ হবে কি?",
      answerBodyBn:
        "বিসমিল্লাহির রাহমানির রাহীম। যানবাহনে কিবলামুখী হয়ে দাঁড়িয়ে রুকু-সিজদাসহ ফরজ নামাজ আদায় করা আবশ্যক। লঞ্চ বা বড় ট্রেনের মতো যানে দাঁড়িয়ে নামাজ পড়ার সুযোগ থাকলে বসে পড়া জায়েয নয়। আর যদি বাস বা ছোট যানে নামা ও দাঁড়ানো সম্ভব না হয় এবং নামাজ কাযা হয়ে যাওয়ার প্রবল আশঙ্কা থাকে, তবে তাৎক্ষণিক যেভাবে সম্ভব কিবলামুখী হয়ে বা যথাসাধ্য বসে ইশারার মাধ্যমে ওয়াক্তের ফরজ আদায় করে নেবে এবং পরবর্তীতে সতর্কতামূলকভাবে নিরাপদ স্থানে পৌঁছে কিবলা ও আরকানসহ তা পুনরায় আদায় করে নেবে।",
      arabicHawalaRtl:
        "وَمَنْ صَلَّى فِي السَّفِينَةِ قَاعِدًا مِنْ غَيْرِ عُذْرٍ لَمْ يُجْزِئْهُ عِنْدَ أَبِي حَنِيفَةَ، وَإِنْ خَافَ خُرُوجَ الْوَقْتِ صَلَّى عَلَى حَسَبِ حَالِهِ ثُمَّ أَعَادَهَا. (الفتاوى الهندية: ١/١٤٤؛ الدر المختار: ٢/١٠١)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "১৮ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-17T09:00:00.000Z"),
    },
    {
      fatwaNumber: "1448-019",
      trackingCode: "IF-1448-0019",
      category: "যাকাত ও ফিতরা",
      askerName: "আলহাজ্ব আব্দুস সালাম",
      askerPhone: "+8801914778899",
      questionTitleBn: "ব্যবসার মালামালের যাকাত নির্ধারণের সঠিক নিয়মাবলি",
      questionBodyBn:
        "আমাদের দোকানে ও গোডাউনে থাকা বিক্রয়যোগ্য মালামাল, দোকানের আসবাবপত্র এবং বকেয়া পাওনার ওপর কীভাবে যাকাত হিসাব করতে হবে? ক্রয়মূল্য নাকি বর্তমান বিক্রয়মূল্য ধরা হবে?",
      answerBodyBn:
        "বিসমিল্লাহির রাহমানির রাহীম। ব্যবসার বিক্রয়যোগ্য পণ্যের যাকাত নির্ধারণের ক্ষেত্রে বছর পূর্তির দিন বর্তমান পাইকারি বাজারমূল্য হিসাব করতে হবে। এর সাথে নগদ টাকা, ব্যাংক ব্যালেন্স ও আদায়যোগ্য ব্যবসায়িক পাওনা যোগ করে তা থেকে ব্যবসায়িক ঋণ ও বকেয়া বিল বাদ দিতে হবে। অবশিষ্ট নিট সম্পদ যদি নিসাব পরিমাণ (৫২.৫ তোলা রূপার সমমূল্য) হয় এবং এক চান্দ্রবছর অতিবাহিত হয়, তবে সমুদয় নিট সম্পদের আড়াই শতাংশ (২.৫%) যাকাত আদায় করা ফরজ। তবে দোকানের স্থায়ী আসবাবপত্র ও যন্ত্রপাতির ওপর যাকাত ফরজ নয়।",
      arabicHawalaRtl:
        "وَتُقَوَّمُ عُرُوضُ التِّجَارَةِ بِمَا هِيَ تَسْوَى عِنْدَ حَوَلَانِ الْحَوْلِ، وَتُضَمُّ إِلَى النُّقُودِ، وَتُزَكَّى بِرُبْعِ الْعُشْرِ. (الفتاوى الهندية: ١/١٧٩؛ بدائع الصنائع: ٢/٢١)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "০৮ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-16T08:00:00.000Z"),
    },
    {
      fatwaNumber: "FTW-1448-0101",
      trackingCode: "DI-480101",
      category: "যাকাত ও ফিতরা",
      askerName: "মোঃ ইমরান হোসাইন",
      askerPhone: "+8801755667788",
      questionTitleBn: "মাদ্রাসার লিল্লাহ বোর্ডিংয়ে যাকাতের অর্থ প্রদানের শরয়ী বিধান কী?",
      questionBodyBn:
        "সম্মানিত মুফতি সাহেব, আমাদের এলাকার অনেকেই কওমি মাদ্রাসার এতিম ও গরিব ছাত্রদের খোরাকির জন্য যাকাতের টাকা দিতে চান। মাদ্রাসা কর্তৃপক্ষ কি সরাসরি লিল্লাহ বোর্ডিংয়ের তহবিলে যাকাত গ্রহণ করে তা তামলীকের মাধ্যমে ব্যয় করতে পারবে?",
      answerBodyBn:
        "বিসমিল্লাহির রাহমানির রাহীম। শরীয়তের দৃষ্টিতে যাকাত আদায় সহীহ হওয়ার জন্য তামলীক (অর্থাৎ যাকাত গ্রহণের উপযুক্ত দরিদ্র ও অসহায় ব্যক্তিকে মালিক বানিয়ে দেওয়া) শর্ত। মাদ্রাসা কর্তৃপক্ষ যদি যাকাতের অর্থ সম্পূর্ণ পৃথক তহবিলে সংরক্ষণ করে এবং তা বালেগ বা বুঝমান এতিম ও গরিব ছাত্রদের সরাসরি মালিকানায় (খাবার, পোশাক বা ভাতা হিসেবে) পৌঁছে দেয়—তবে যাকাত সম্পূর্ণরূপে আদায় হয়ে যাবে। তবে যাকাতের অর্থ দিয়ে মাদ্রাসার ভবন নির্মাণ বা শিক্ষকদের বেতন প্রদান করা জায়েয নয়।",
      arabicHawalaRtl:
        "يُشْتَرَطُ فِي صِحَّةِ أَدَاءِ الزَّكَاةِ التَّمْلِيكُ لِلْفَقِيرِ، فَإِنْ قَبَضَهَا الْوَكِيلُ وَمَلَّكَهَا لِطَلَبَةِ الْعِلْمِ الْفُقَرَاءِ جَازَ وَصَحَّتْ الزَّكَاةُ. (الفتاوى الهندية: ١/١٧٠؛ رد المحتار: ٢/٢٥٧)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "২০ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-13T10:00:00.000Z"),
    },
    {
      fatwaNumber: "FTW-1448-0102",
      trackingCode: "DI-480102",
      category: "নামাজ ও ইবাদত",
      askerName: "হাফেজ মাওলানা সাদিক",
      askerPhone: "+8801833445566",
      questionTitleBn: "তারাবীহ নামাজে খতম কুরআন পড়ার সময় আয়াত ছুটে গেলে করণীয় কী?",
      questionBodyBn:
        "তারাবীহ নামাজে ইমামতি করার সময় ভুলবশত কোনো সূরার দুই-একটি আয়াত বাদ পড়ে গেলে খতম পূর্ণ করার জন্য পরের রাকাতে বা পরের দিন তা পড়ে নিলে কি খতম শুদ্ধ হবে?",
      answerBodyBn:
        "হ্যাঁ, কোনো আয়াত বা অংশ ভুলবশত ছুটে গেলে স্মরণ হওয়া মাত্র পরবর্তী রাকাতে কিংবা পরবর্তী রাতের তারাবীহে ছুটে যাওয়া আয়াতগুলো তিলাওয়াত করে নিলে কুরআন খতম পূর্ণ ও সহীহ হয়ে যাবে। তবে ইমাম ও সামে' (শ্রোতা) উভয়ের উচিত সতর্কতার সাথে প্রতি রাকাতের অংশ মিলিয়ে নেওয়া।",
      arabicHawalaRtl:
        "وَلَوْ تَرَكَ آيَةً أَوْ سُورَةً فِي التَّرَاوِيحِ سَهْوًا يُسْتَحَبُّ لَهُ أَنْ يَقْرَأَهَا فِي الرَّكْعَةِ الثَّانِيَةِ أَوْ فِي لَيْلَةٍ أُخْرَى لِيَحْصُلَ لَهُ الْخَتْمُ كَامِلًا. (رد المحتار: ٢/٤٩٧)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "২২ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-15T10:00:00.000Z"),
    },
    {
      fatwaNumber: "FTW-1448-0103",
      trackingCode: "DI-480103",
      category: "মুয়ামালাত ও ব্যবসা",
      askerName: "হাজী আব্দুল কাদির",
      askerPhone: "+8801922334411",
      questionTitleBn: "অগ্রিম মূল্য পরিশোধ করে অনলাইনে পণ্য ক্রয় (বাইয়ে সালাম) করার বিধান কী?",
      questionBodyBn:
        "বর্তমানে ই-কমার্সের মাধ্যমে পণ্য হাতে পাওয়ার আগেই অগ্রিম সম্পূর্ণ টাকা পরিশোধ করে অর্ডার করা হয়। শরীয়তের দৃষ্টিতে এই লেনদেন বৈধ কি না?",
      answerBodyBn:
        "বিক্রেতার নিকট পণ্যটি বিদ্যমান থাকলে এবং পণ্যের গুণাগুণ, পরিমাণ, মূল্য ও ডেলিভারির সময় স্পষ্টভাবে নির্ধারিত থাকলে অগ্রিম মূল্য পরিশোধ করে অনলাইনে ক্রয়-বিক্রয় শরীয়তসম্মত ও জায়েয। তবে অস্পষ্টতা বা প্রতারণামূলক শর্ত থাকলে তা বৈধ হবে না।",
      arabicHawalaRtl:
        "الْبَيْعُ يَنْعَقِدُ بِالْإِيجَابِ وَالْقَبُولِ إِذَا كَانَ الْمَبِيعُ مَعْلُومًا وَالثَّمَنُ مَعْلُومًا وَانْتَفَى الْغَرَرُ. (الهداية: ٣/٢٢)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "২৪ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-14T11:30:00.000Z"),
    },
    {
      fatwaNumber: "FTW-1448-0105",
      trackingCode: "IF-1448-0105",
      category: "পারিবারিক আইন",
      askerName: "মোহাম্মদ খালিদ মাহমুদ",
      askerPhone: "+8801711889900",
      questionTitleBn: "বিবাহের দেনমোহর নির্ধারণ ও তা স্ত্রীর নিকট পরিশোধের শরয়ী বিধান",
      questionBodyBn:
        "বিবাহের সময় শুধু লোক দেখানোর জন্য বড় অঙ্কের দেনমোহর ধার্য করে পরে তা পরিশোধ না করে স্ত্রীর কাছ থেকে মাফ চেয়ে নেওয়া শরীয়তে কেমন?",
      answerBodyBn:
        "বিসমিল্লাহির রাহমানির রাহীম। বিবাহের মাধ্যমে স্ত্রীর প্রতি দেনমোহর (মাহর) আদায় করা স্বামীর ওপর ফরজ ও স্ত্রীর একান্ত নিজস্ব হক। পরিশোধ না করার নিয়তে কেবল লোক দেখানোর জন্য অতিরিক্ত মোহর ধার্য করা নাজায়েয ও গুনাহের কাজ। স্বামীকে সামর্থ্য অনুযায়ী বাস্তবসম্মত মোহর নির্ধারণ করতে হবে এবং আন্তরিকভাবে তা পরিশোধ করতে হবে। স্ত্রী স্বতঃস্ফূর্তভাবে ও কোনো চাপ ছাড়া মাফ না করলে এ ঋণ মাফ হয় না।",
      arabicHawalaRtl:
        "وَآتُوا النِّسَاءَ صَدُقَاتِهِنَّ نِحْلَةً ﴿النساء: ٤﴾؛ وَالْمَهْرُ يَجِبُ بِمُجَرَّدِ الْعَقْدِ الصَّحِيحِ حَقًّا لِلْمَرْأَةِ. (رد المحتار: ٣/١٠١؛ الهداية: ٢/٣١٥)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "১২ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-12T10:00:00.000Z"),
    },
    {
      fatwaNumber: "FTW-1448-0106",
      trackingCode: "IF-1448-0106",
      category: "পবিত্রতা ও তাহারাত",
      askerName: "আবু বকর সিদ্দিক",
      askerPhone: "+8801612345566",
      questionTitleBn: "অজু অবস্থায় শরীর বা পোশাকে নাপাকি লাগলে কি অজু ভেঙে যাবে?",
      questionBodyBn:
        "অজু করার পর যদি হাতে, পায়ে বা কাপড়ে কোনো নাপাকি লেগে যায়, তবে কি পুনরায় নতুন করে অজু করতে হবে নাকি শুধু নাপাক স্থান ধুয়ে নিলেই নামাজ পড়া যাবে?",
      answerBodyBn:
        "বিসমিল্লাহির রাহমানির রাহীম। বাইরে থেকে শরীর বা কাপড়ে কোনো নাপাকি লাগলে অজু ভঙ্গ হয় না। এক্ষেত্রে পুনরায় অজু করার প্রয়োজন নেই; বরং কেবল শরীর বা কাপড়ের যে অংশে নাপাকি লেগেছে তা ভালোভাবে ধুয়ে পবিত্র করে নিলেই সেই অজু দিয়ে নামাজ ও ইবাদত আদায় করা সম্পূর্ণ সহীহ হবে।",
      arabicHawalaRtl:
        "لَا يَنْتَقِضُ الْوُضُوءُ بِإِصَابَةِ النَّجَاسَةِ مِنَ الْخَارِجِ، بَلْ يَغْسِلُ مَوْضِعَ النَّجَاسَةِ فَقَطْ. (الفتاوى الهندية: ١/١٠؛ نور الإيضاح: ص ٣٥)",
      status: FatwaStatus.PUBLISHED_WITH_SEAL,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "১০ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: new Date("2026-12-11T10:00:00.000Z"),
    },
    {
      fatwaNumber: "FTW-1448-0104",
      trackingCode: "DI-480104",
      category: "নামাজ ও ইবাদত",
      askerName: "আব্দুল হাকীম",
      askerPhone: "+8801611223344",
      questionTitleBn: "বিদেশ থেকে প্রবাসীর পাঠানো টাকায় দেশে কুরবানি করার মাসআলা",
      questionBodyBn:
        "আমি প্রবাসে থাকি, আমার পক্ষ থেকে দেশে আমার পিতা কুরবানি করলে কি আমার ওয়াজিব কুরবানি আদায় হবে?",
      answerBodyBn:
        "খসড়া উত্তর প্রস্তুত করা হয়েছে — প্রধান মুফতি সাহেবের চূড়ান্ত পর্যালোচনা ও সিলমোহরের অপেক্ষায়।",
      arabicHawalaRtl:
        "تَجُوزُ النِّيَابَةُ فِي الْأُضْحِيَةِ بِإِذْنِ الْمُوكِّلِ. (بدائع الصنائع: ٥/٦٧)",
      status: FatwaStatus.DRAFTED_BY_MUFTI_SANI,
      makerId: muftiSaniId,
      checkerId: null,
      hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: null,
    },
    {
      fatwaNumber: "FTW-1448-0108",
      trackingCode: "IF-1448-0108",
      category: "মুয়ামালাত ও ব্যবসা",
      askerName: null,
      askerPhone: "+8801511223344",
      questionTitleBn: "ডিজিটাল ওয়ালেট ক্যাশব্যাক ও রিওয়ার্ড পয়েন্ট ব্যবহারের শরয়ী বিধান",
      questionBodyBn:
        "মোবাইল ব্যাংকিং অ্যাপে পেমেন্ট করলে যে ক্যাশব্যাক ও পয়েন্ট পাওয়া যায় তা ব্যবহার করা শরীয়তসম্মত কি না?",
      answerBodyBn: null,
      arabicHawalaRtl: null,
      status: FatwaStatus.INCOMING_QUESTION,
      makerId: null,
      checkerId: null,
      hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: null,
    },
    {
      fatwaNumber: "FTW-1448-0109",
      trackingCode: "IF-1448-0109",
      category: "পারিবারিক আইন",
      askerName: "হাফেজ নাজমুল হুদা",
      askerPhone: "+8801311223344",
      questionTitleBn: "রাগের মাথায় একসঙ্গে দেওয়া তালাকের মাসআলা ও শরয়ী সংশোধন",
      questionBodyBn:
        "অতিরিক্ত রাগের অবস্থায় এক বৈঠকে তিনবার তালাক উচ্চারণ করলে শরীয়তের হুকুম কী হবে?",
      answerBodyBn:
        "সংশোধনের জন্য ফেরত পাঠানো খসড়া — অতিরিক্ত রেফারেন্স সংযোজন চলমান।",
      arabicHawalaRtl: null,
      status: FatwaStatus.REVISION_REQUESTED,
      makerId: muftiSaniId,
      checkerId: chiefMuftiId,
      hijriDateLabel: "২৪ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: null,
    },
    {
      fatwaNumber: "FTW-1448-0110",
      trackingCode: "IF-1448-0110",
      category: "নামাজ ও ইবাদত",
      askerName: "মুহাম্মাদ আশরাফ আলী",
      askerPhone: "+8801714556677",
      questionTitleBn:
        "জামাতে শেষ বৈঠকে তাশাহহুদের পর ইমাম সালাম না ফেরালে মুক্তাদির করণীয়",
      questionBodyBn:
        "জামাতে নামাজের শেষ বৈঠকে মুক্তাদী ইমামের সাথে তাশাহহুদ পাঠ শেষ করার পরও যদি ইমাম দীর্ঘক্ষণ সালাম না ফেরান, তবে মুক্তাদীর করণীয় কী?",
      answerBodyBn:
        "বিসমিল্লাহির রাহমানির রাহীম। জামাতে নামাজের শেষ বৈঠকে মুক্তাদী ইমামের সাথে তাশাহহুদ পাঠ শেষ করলে চুপচাপ অপেক্ষা করবে না; বরং তাশাহহুদ শেষে দরূদ শরীফ ও দুআয়ে মাসূরা পাঠ করবে এবং ইমামের সালাম ফেরানোর সাথে সাথে সালাম ফেরাবে। ইমামের আগে একাকী সালাম ফেরানো যাবে না।",
      arabicHawalaRtl:
        "الْمَأْمُومُ إِذَا أَتَمَّ التَّشَهُّدَ لَا يُسَلِّمُ بَلْ يَقْرَأُ الصَّلَاةَ وَالدُّعَاءَ وَيَنْتَظِرُ الإِمَامَ. (الفتاوى الهندية: ١/١٢٥؛ رد المحتار: ٢/٢١٨)",
      status: FatwaStatus.DRAFTED_BY_MUFTI_SANI,
      makerId: muftiSaniId,
      checkerId: null,
      hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: null,
    },
    {
      fatwaNumber: "FTW-1448-0111",
      trackingCode: "IF-1448-0111",
      category: "পবিত্রতা ও তাহারাত",
      askerName: null,
      askerPhone: "+8801815667788",
      questionTitleBn: "চামড়ার মোজার ওপর মাসেহ করার শরয়ী শর্তাবলি ও সময়সীমা",
      questionBodyBn:
        "শীতকালে চামড়ার মোজা পরিধান করে ওজুর সময় মাসেহ করার জন্য কী কী শর্ত পূরণ করতে হয় এবং মুকীম ও মুসাফিরের জন্য এর মেয়াদ কত?",
      answerBodyBn: null,
      arabicHawalaRtl: null,
      status: FatwaStatus.INCOMING_QUESTION,
      makerId: null,
      checkerId: null,
      hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি",
      publishedAt: null,
    },
  ];

  for (const fatwa of fatwasData) {
    await prisma.fatwa.upsert({
      where: { fatwaNumber: fatwa.fatwaNumber },
      update: fatwa,
      create: fatwa,
    });
  }

  // --------------------------------------------------------------------------
  // 7. Notices & Digital Library (Idempotent Phase 7 Enrichment)
  // --------------------------------------------------------------------------
  const seedNotices = [
    {
      titleBn: "১৪৪৮ হিজরি শিক্ষাবর্ষের ১ম সাময়িক পরীক্ষার সময়সূচি ও নিয়মাবলি প্রকাশ",
      summaryBn:
        "জামিয়া মাদ্রাসার নূরানী, হিফজ ও কিতাবখানা বিভাগের ১ম সাময়িক পরীক্ষা আগামী ০২ রজব ১৪৪৮ হিজরি থেকে শুরু হবে। বিস্তারিত রুটিন ও হল নির্দেশনা দেখুন।",
      category: "ভর্তি ও পরীক্ষা",
      hijriDateLabel: "২৫ জুমাদাল উখরা ১৪৪৮ হিজরি • ১৮ ডিসেম্বর ২০২৬",
      pdfUrl: "/notices/first-term-exam-1448.pdf",
      isPinned: true,
      publishedAt: new Date("2026-12-18T10:00:00.000Z"),
    },
    {
      titleBn: "বার্ষিক ওয়াজ মাহফিল ও দস্তারবন্দী সম্মেলন — বিশেষ বিজ্ঞপ্তি",
      summaryBn:
        "আসন্ন ২৩-২৪ জুমাদাল উখরা জামিয়া মাদ্রাসা প্রাঙ্গণে অনুষ্ঠিতব্য বার্ষিক দ্বীনি মাহফিল ও উলামা সম্মেলন সংক্রান্ত নিয়মাবলি ও স্বেচ্ছাসেবক দায়িত্ব বণ্টন।",
      category: "বার্ষিক মাহফিল",
      hijriDateLabel: "২০ জুমাদাল উখরা ১৪৪৮ হিজরি • ১৩ ডিসেম্বর ২০২৬",
      pdfUrl: "/notices/annual-mahfil-1448.pdf",
      isPinned: false,
      publishedAt: new Date("2026-12-13T10:00:00.000Z"),
    },
    {
      titleBn: "রমজানুল মোবারক ও শীতকালীন অবকাশ সংক্রান্ত মাদ্রাসা ছুটির নোটিশ",
      summaryBn:
        "আসন্ন অবকাশকালীন ছুটি ও মাদ্রাসার আবাসিক বোর্ডিং ছাত্রাবাসের ছুটি সংক্রান্ত নোটিশ। বিস্তারিত তথ্য ও বোর্ডিং খোলার তারিখ নোটিশে উল্লেখ করা হলো।",
      category: "রমজান ও ছুটি",
      hijriDateLabel: "১৫ জুমাদাল উখরা ১৪৪৮ হিজরি • ০৮ ডিসেম্বর ২০২৬",
      pdfUrl: "/notices/holiday-schedule-1448.pdf",
      isPinned: false,
      publishedAt: new Date("2026-12-08T10:00:00.000Z"),
    },
    {
      titleBn: "লিল্লাহ বোর্ডিং ও যাকাত তহবিল সহায়তা আবেদন — সাধারণ বিজ্ঞপ্তি",
      summaryBn:
        "এতিম ও অসচ্ছল আবাসিক শিক্ষার্থীদের লিল্লাহ বোর্ডিং ফ্রি খোরাকির জন্য অভিভাবকদের নির্ধারিত ফরমে আবেদন করার সাধারণ বিজ্ঞপ্তি।",
      category: "সাধারণ বিজ্ঞপ্তি",
      hijriDateLabel: "০৮ জুমাদাল উখরা ১৪৪৮ হিজরি • ০১ ডিসেম্বর ২০২৬",
      pdfUrl: null,
      isPinned: false,
      publishedAt: new Date("2026-12-01T10:00:00.000Z"),
    },
  ];

  for (const notice of seedNotices) {
    const existing = await prisma.notice.findFirst({
      where: { titleBn: notice.titleBn },
      select: { id: true },
    });
    if (existing) {
      await prisma.notice.update({
        where: { id: existing.id },
        data: notice,
      });
    } else {
      await prisma.notice.create({ data: notice });
    }
  }

  const seedLibraryItems = [
    {
      type: LibraryItemType.KITAB_PDF,
      titleBn: "সহীহ বুখারী — ১ম খণ্ড (আরবি-বাংলা)",
      authorOrSpeaker: "ইমাম বুখারী (রহ.)",
      resourceUrl: "/library/sahih-bukhari-vol1.pdf",
      metaLabel: "PDF • 4.2 MB",
    },
    {
      type: LibraryItemType.KITAB_PDF,
      titleBn: "ফতওয়ায়ে শামী (রদ্দুল মুহতার) — ১ম খণ্ড",
      authorOrSpeaker: "ইবনে আবেদীন শামী (রহ.)",
      resourceUrl: "/library/fatawa-shami-vol1.pdf",
      metaLabel: "PDF • 8.5 MB",
    },
    {
      type: LibraryItemType.KITAB_PDF,
      titleBn: "তাযকীরুল আখলাক ও আদব (তালীমুল ইসলাম)",
      authorOrSpeaker: "মুফতি মাওলানা মাহফুজুল হাসান",
      resourceUrl: "/library/tazkirul-akhlaq.pdf",
      metaLabel: "PDF • 3.1 MB",
    },
    {
      type: LibraryItemType.YOUTUBE_BAYAN,
      titleBn: "বার্ষিক ইসলামি মাহফিল ২০২৬ — সঠিক আকীদা ও আমল",
      authorOrSpeaker: "মুফতি মাওলানা মাহমুদুল হাসান (দা.বা.)",
      resourceUrl: "https://www.youtube.com/watch?v=9bZkp7q19f0",
      metaLabel: "42:15",
    },
    {
      type: LibraryItemType.YOUTUBE_BAYAN,
      titleBn: "রমজানুল মোবারকের প্রস্তুতি ও ফযীলত",
      authorOrSpeaker: "মাওলানা আব্দুল হক (দা.বা.)",
      resourceUrl: "https://youtu.be/kJQP7kiw5Fk",
      metaLabel: "35:20",
    },
  ];

  for (const item of seedLibraryItems) {
    const existing = await prisma.digitalLibraryItem.findFirst({
      where: { titleBn: item.titleBn },
      select: { id: true },
    });
    if (existing) {
      await prisma.digitalLibraryItem.update({
        where: { id: existing.id },
        data: item,
      });
    } else {
      await prisma.digitalLibraryItem.create({ data: item });
    }
  }

  // --------------------------------------------------------------------------
  // 8. Append-Only Audit Log Entry
  // --------------------------------------------------------------------------
  const existingSeedAudit = await prisma.auditLog.count({
    where: { action: "DATABASE_SEED_INITIALIZED" },
  });
  if (existingSeedAudit === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: muhtamimId,
        actorRole: Role.MUHTAMIM,
        action: "DATABASE_SEED_INITIALIZED",
        targetType: "SYSTEM",
        targetId: "phase-0-seed",
        ipAddress: "127.0.0.1",
        metadata: {
          departments: 4,
          staffAndGuardians: seedUsers.length,
          fatwas: fatwasData.length,
          hijriSession: "1448 AH",
        },
      },
    });
  }

  console.log("Jamia Madrasa Neon PostgreSQL seed completed successfully.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
