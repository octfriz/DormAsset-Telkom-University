import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database Dorm Asset Telkom University...");

  await prisma.review.deleteMany();
  await prisma.incidentReport.deleteMany();
  await prisma.qcInspection.deleteMany();
  await prisma.helpTicket.deleteMany();
  await prisma.loan.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.user.deleteMany();

  const fikri = await prisma.user.create({
    data: {
      nim: "1301230045",
      fullName: "Fikri Ramadhan",
      emailSso: "fikri.ramadhan@student.telkomuniversity.ac.id",
      role: "STUDENT",
      dormBuilding: "Gedung Putra 2",
      roomNumber: "Kamar 304",
      whatsappNumber: "081234560045",
      trustScore: 4.9,
      totalCompletedLoans: 7,
      isClearanceLocked: false,
    },
  });

  const anisa = await prisma.user.create({
    data: {
      nim: "1302230112",
      fullName: "Anisa Rahma",
      emailSso: "anisa.rahma@student.telkomuniversity.ac.id",
      role: "STUDENT",
      dormBuilding: "Gedung Putri C",
      roomNumber: "Kamar 108",
      whatsappNumber: "081234560112",
      trustScore: 5.0,
      totalCompletedLoans: 12,
      isClearanceLocked: false,
    },
  });

  const bagas = await prisma.user.create({
    data: {
      nim: "1301230088",
      fullName: "Bagas Dwi",
      emailSso: "bagas.dwi@student.telkomuniversity.ac.id",
      role: "STUDENT",
      dormBuilding: "Gedung Putra 5",
      roomNumber: "Kamar 201",
      whatsappNumber: "081234560088",
      trustScore: 4.7,
      totalCompletedLoans: 5,
      isClearanceLocked: false,
    },
  });

  const reza = await prisma.user.create({
    data: {
      nim: "1301210019",
      fullName: "Reza Pratama",
      emailSso: "reza.pratama@telkomuniversity.ac.id",
      role: "SENIOR_RESIDENT",
      dormBuilding: "Gedung Putra 2",
      roomNumber: "Kamar 101 (Pos Piket)",
      whatsappNumber: "081234560019",
      trustScore: 5.0,
      totalCompletedLoans: 19,
      isClearanceLocked: false,
    },
  });

  // 5 Initial Assets from Section 6
  const setrika = await prisma.asset.create({
    data: {
      ownerId: fikri.id,
      name: "Setrika Uap Lipat Philips 450W",
      category: "Elektronik",
      riskTier: "ELEKTRONIK",
      conditionInitial: "Sangat Baik",
      defectNotes: "Tangki air bersih, kabel utuh, disertai gelas takar mini.",
      maxDurationHours: 24,
      photoUrl: "/images/assets/setrika-philips.jpg",
      status: "TERSEDIA",
      dormBuilding: "Gedung Putra 2",
    },
  });

  const panciListrik = await prisma.asset.create({
    data: {
      ownerId: anisa.id,
      name: "Panci Listrik Serbaguna 1.2L",
      category: "Alat Masak",
      riskTier: "ELEKTRONIK",
      conditionInitial: "Sangat Baik",
      defectNotes: "Tutup kaca aman, kabel colokan kaki dua lengkap, wajib dicuci kering sebelum kembali.",
      maxDurationHours: 48,
      photoUrl: "/images/assets/panci-listrik.jpg",
      status: "TERSEDIA",
      dormBuilding: "Gedung Putri C",
    },
  });

  const obengKit = await prisma.asset.create({
    data: {
      ownerId: bagas.id,
      name: "Toolkit Obeng Presisi 32-in-1",
      category: "Perkakas Kamar",
      riskTier: "UMUM",
      conditionInitial: "Sangat Baik",
      defectNotes: "Semua 30 mata obeng + pinset + gagang magnet lengkap di kotak.",
      maxDurationHours: 48,
      photoUrl: "/images/assets/obeng-presisi.jpg",
      status: "TERSEDIA",
      dormBuilding: "Gedung Putra 5",
    },
  });

  const kabelRoll = await prisma.asset.create({
    data: {
      ownerId: fikri.id,
      name: "Kabel Roll Uticon 10 Meter",
      category: "Perkakas Kamar",
      riskTier: "UMUM",
      conditionInitial: "Baik (Ada Baret Halus)",
      defectNotes: "Baret pemakaian wajar di bagian gulungan plastik, 4 lubang stopkontak berfungsi normal.",
      maxDurationHours: 24,
      photoUrl: "/images/assets/kabel-roll.jpg",
      status: "SEDANG_DIPINJAM",
      dormBuilding: "Gedung Putra 2",
    },
  });

  const raket = await prisma.asset.create({
    data: {
      ownerId: reza.id,
      name: "Raket Badminton Yonex + 3 Kok",
      category: "Olahraga",
      riskTier: "UMUM",
      conditionInitial: "Sangat Baik",
      defectNotes: "Senar baru diganti, grip bersih, termasuk tabung isi 3 shuttlecock.",
      maxDurationHours: 12,
      photoUrl: "/images/assets/raket-yonex.jpg",
      status: "TERSEDIA",
      dormBuilding: "Gedung Putra 2",
    },
  });

  const now = new Date();
  const activeStart = new Date(now.getTime() - 20 * 60 * 60 * 1000);
  const activeDueSoon = new Date(now.getTime() + 3 * 60 * 60 * 1000 + 20 * 60 * 1000); // < 4 hours warning

  // Active loan matching Asset #4 status = SEDANG_DIPINJAM
  await prisma.loan.create({
    data: {
      assetId: kabelRoll.id,
      borrowerId: bagas.id,
      ownerId: fikri.id,
      tierPath: "MANDIRI",
      purpose: "Kebutuhan colokan tugas kelompok PSI di selasar lantai 2.",
      startTime: activeStart,
      dueTime: activeDueSoon,
      status: "SEDANG_DIPINJAM",
      handoverPhotoUrl: "/images/assets/handover-kabel.jpg",
    },
  });

  // Historical completed MIDMAN_SR loan for Panci Listrik (shows past QC trail + review without locking availability)
  const pastStart1 = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const pastDue1 = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);
  const pastReturn1 = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000 - 40 * 60 * 1000);

  const pastElectronicLoan = await prisma.loan.create({
    data: {
      assetId: panciListrik.id,
      borrowerId: fikri.id,
      ownerId: anisa.id,
      tierPath: "MIDMAN_SR",
      purpose: "Memasak air dan mie instan saat hujan malam sebelum kuis.",
      startTime: pastStart1,
      dueTime: pastDue1,
      returnedAt: pastReturn1,
      status: "SELESAI",
      handoverPhotoUrl: "/images/assets/panci-listrik.jpg",
      returnPhotoUrl: "/images/assets/panci-listrik.jpg",
    },
  });

  await prisma.qcInspection.createMany({
    data: [
      {
        loanId: pastElectronicLoan.id,
        srInspectorId: reza.id,
        stage: "AWAL",
        checkPhysicalBody: true,
        checkCablePower: true,
        checkCompleteness: true,
        qcPhotoUrl: "/images/assets/panci-listrik.jpg",
        result: "LOLOS",
        notes: "Lampu indikator menyala normal, kabel aman, tutup kaca utuh.",
        inspectedAt: pastStart1,
      },
      {
        loanId: pastElectronicLoan.id,
        srInspectorId: reza.id,
        stage: "AKHIR",
        checkPhysicalBody: true,
        checkCablePower: true,
        checkCompleteness: true,
        qcPhotoUrl: "/images/assets/panci-listrik.jpg",
        result: "LOLOS",
        notes: "Kembali bersih, kering, dan uji daya berfungsi baik.",
        inspectedAt: pastReturn1,
      },
    ],
  });

  await prisma.review.create({
    data: {
      loanId: pastElectronicLoan.id,
      reviewerId: anisa.id,
      targetUserId: fikri.id,
      rating: 5,
      tags: "Tepat Waktu, Barang Bersih, Komunikatif",
      comment: "Panci dikembalikan dalam keadaan bersih dan tepat waktu lewat Pos SR.",
    },
  });

  // Historical completed MANDIRI loan on Toolkit Obeng
  const pastStart2 = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const pastDue2 = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const pastReturn2 = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000 - 2 * 60 * 60 * 1000);

  const pastMandiriLoan = await prisma.loan.create({
    data: {
      assetId: obengKit.id,
      borrowerId: fikri.id,
      ownerId: bagas.id,
      tierPath: "MANDIRI",
      purpose: "Membuka casing laptop untuk membersihkan kipas pendingin.",
      startTime: pastStart2,
      dueTime: pastDue2,
      returnedAt: pastReturn2,
      status: "SELESAI",
      handoverPhotoUrl: "/images/assets/obeng-presisi.jpg",
      returnPhotoUrl: "/images/assets/obeng-presisi.jpg",
    },
  });

  await prisma.review.create({
    data: {
      loanId: pastMandiriLoan.id,
      reviewerId: bagas.id,
      targetUserId: fikri.id,
      rating: 5,
      tags: "Tepat Waktu, Kondisi Prima",
      comment: "Semua mata obeng kembali lengkap di kotaknya.",
    },
  });

  console.log("Seed selesai:", {
    users: [fikri.nim, anisa.nim, bagas.nim, reza.nim],
    assets: [setrika.name, panciListrik.name, obengKit.name, kabelRoll.name, raket.name],
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
