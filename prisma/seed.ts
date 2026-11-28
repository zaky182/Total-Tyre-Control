import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Total Tyre Control (Mining / OTR) database...");

  // 1. Seed Users (3 roles)
  const adminHash = await bcrypt.hash("admin123", 10);
  const tyremanHash = await bcrypt.hash("tyreman123", 10);
  const viewerHash = await bcrypt.hash("viewer123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@ttcmining.id" },
    update: {},
    create: {
      name: "Budi Santoso (Tyre Engineer)",
      email: "admin@ttcmining.id",
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  const tyreman = await prisma.user.upsert({
    where: { email: "tyreman@ttcmining.id" },
    update: {},
    create: {
      name: "Agus Pratama (Tyreman)",
      email: "tyreman@ttcmining.id",
      passwordHash: tyremanHash,
      role: "TYREMAN",
    },
  });

  await prisma.user.upsert({
    where: { email: "manager@ttcmining.id" },
    update: {},
    create: {
      name: "Hendra Wijaya (Plant Manager)",
      email: "manager@ttcmining.id",
      passwordHash: viewerHash,
      role: "VIEWER",
    },
  });

  // 2. Seed Standard OTR Damage Codes
  const damageCodesData = [
    {
      code: "OTR-01",
      name: "Worn Out / Normal Wear",
      category: "NORMAL_WEAR",
      isPremature: false,
      description: "Ban habis normal mencapai batas condemnation RTD.",
    },
    {
      code: "OTR-02",
      name: "Tread Cut / Rock Cut",
      category: "OPERATIONAL",
      isPremature: true,
      description: "Luka sayatan tajam pada telapak akibat batu tajam di haul road / front loading.",
    },
    {
      code: "OTR-03",
      name: "Impact Break / Shock Burst",
      category: "OPERATIONAL",
      isPremature: true,
      description: "Kerusakan karkas/ply akibat benturan keras dengan batu atau lubang jalan.",
    },
    {
      code: "OTR-04",
      name: "Sidewall Cut",
      category: "OPERATIONAL",
      isPremature: true,
      description: "Sayatan pada dinding samping ban akibat gesekan tebing/batu.",
    },
    {
      code: "OTR-05",
      name: "Heat Separation",
      category: "MAINTENANCE",
      isPremature: true,
      description: "Terpisahnya lapisan karet/belt akibat panas berlebih (overload / overspeed / TKPH terlampaui).",
    },
    {
      code: "OTR-06",
      name: "Cut Separation",
      category: "MAINTENANCE",
      isPremature: true,
      description: "Luka kecil yang tidak segera diperbaiki sehingga air/lumpur masuk memicu separasi belt.",
    },
    {
      code: "OTR-07",
      name: "Run Flat / Under-Inflation",
      category: "MAINTENANCE",
      isPremature: true,
      description: "Kerusakan inner liner & sidewall akibat ban beroperasi kurang tekanan angin.",
    },
    {
      code: "OTR-08",
      name: "Bead Damage",
      category: "MAINTENANCE",
      isPremature: true,
      description: "Kerusakan area bead akibat proses mounting/dismounting atau panas rem berlebih.",
    },
    {
      code: "OTR-09",
      name: "Manufacturing Defect",
      category: "MANUFACTURING",
      isPremature: true,
      description: "Cacat produksi pabrik (klaim garansi vendor).",
    },
  ];

  const damageMap: Record<string, string> = {};
  for (const dc of damageCodesData) {
    const record = await prisma.damageCode.upsert({
      where: { code: dc.code },
      update: {},
      create: dc,
    });
    damageMap[dc.code] = record.id;
  }

  // 3. Seed Units
  const existingUnits = await prisma.unit.count();
  if (existingUnits === 0) {
    const hd01 = await prisma.unit.create({
      data: {
        unitCode: "HD-785-01",
        unitType: "RIGID_DT_6",
        model: "Komatsu HD785-7",
        wheelCount: 6,
        currentHm: 14520,
        status: "OPERATING",
        site: "Pit Utara",
      },
    });

    const hd02 = await prisma.unit.create({
      data: {
        unitCode: "HD-785-02",
        unitType: "RIGID_DT_6",
        model: "Komatsu HD785-7",
        wheelCount: 6,
        currentHm: 12840,
        status: "OPERATING",
        site: "Pit Utara",
      },
    });

    const adt01 = await prisma.unit.create({
      data: {
        unitCode: "ADT-40-01",
        unitType: "ADT_6",
        model: "Volvo A40G",
        wheelCount: 6,
        currentHm: 9250,
        status: "OPERATING",
        site: "Pit Selatan",
      },
    });

    const wl01 = await prisma.unit.create({
      data: {
        unitCode: "WL-988-01",
        unitType: "LOADER_4",
        model: "CAT 988K",
        wheelCount: 4,
        currentHm: 11100,
        status: "OPERATING",
        site: "ROM Stockpile",
      },
    });

    await prisma.unit.create({
      data: {
        unitCode: "DT-410-05",
        unitType: "DT_10",
        model: "Scania P410 CB8x4",
        wheelCount: 10,
        currentHm: 8420,
        status: "STANDBY",
        site: "Hauling Road",
      },
    });

    // 4. Seed Tyres installed on HD-785-01 (6 tyres)
    const hd01Tyres = [
      { sn: "BS-2401-001", brand: "Bridgestone", size: "27.00R49", pattern: "VRLS", otd: 92, rtd: 54, psi: 100, price: 245000000, pos: 1, instHm: 11800, accHm: 0 },
      { sn: "BS-2401-002", brand: "Bridgestone", size: "27.00R49", pattern: "VRLS", otd: 92, rtd: 56, psi: 100, price: 245000000, pos: 2, instHm: 11800, accHm: 0 },
      { sn: "MC-2402-011", brand: "Michelin", size: "27.00R49", pattern: "XDR250", otd: 95, rtd: 48, psi: 100, price: 268000000, pos: 3, instHm: 11000, accHm: 420 },
      { sn: "MC-2402-012", brand: "Michelin", size: "27.00R49", pattern: "XDR250", otd: 95, rtd: 50, psi: 100, price: 268000000, pos: 4, instHm: 11000, accHm: 420 },
      { sn: "GY-2403-021", brand: "Goodyear", size: "27.00R49", pattern: "RL-4K", otd: 90, rtd: 22, psi: 100, price: 235000000, pos: 5, instHm: 10200, accHm: 850 },
      { sn: "GY-2403-022", brand: "Goodyear", size: "27.00R49", pattern: "RL-4K", otd: 90, rtd: 19, psi: 100, price: 235000000, pos: 6, instHm: 10200, accHm: 850 },
    ];

    for (const t of hd01Tyres) {
      const tyre = await prisma.tyre.create({
        data: {
          serialNumber: t.sn,
          brand: t.brand,
          size: t.size,
          pattern: t.pattern,
          compound: "E4",
          otd: t.otd,
          minRtd: 10,
          currentRtd: t.rtd,
          recommendedPsi: t.psi,
          purchasePriceIdr: t.price,
          status: "INSTALLED",
          accumulatedHm: t.accHm,
          currentUnitId: hd01.id,
          currentPosition: t.pos,
          installedUnitHm: t.instHm,
          installedAt: new Date("2026-06-15"),
        },
      });

      await prisma.tyreMovement.create({
        data: {
          tyreId: tyre.id,
          unitId: hd01.id,
          movementType: "INSTALL",
          toPosition: t.pos,
          unitHm: t.instHm,
          tyreHmDelta: 0,
          rtd: t.otd,
          reason: "New Installation",
          performedById: tyreman.id,
          movementDate: new Date("2026-06-15"),
        },
      });

      const psiMeasured = t.pos === 6 ? 84 : t.pos === 5 ? 98 : 101;
      await prisma.inspection.create({
        data: {
          tyreId: tyre.id,
          unitId: hd01.id,
          position: t.pos,
          unitHm: hd01.currentHm,
          pressurePsi: psiMeasured,
          recommendedPsi: t.psi,
          pressureStatus: psiMeasured < 90 ? "UNDER" : "NORMAL",
          rtdLeft: t.rtd - 1,
          rtdCenter: t.rtd,
          rtdRight: t.rtd + 1,
          rtdAvg: t.rtd,
          rtdStatus: t.rtd <= 25 ? "WARNING" : "GOOD",
          condition: t.pos === 6 ? "CUT" : "OK",
          findings: t.pos === 6 ? "Tekanan kurang (84 PSI) & sayatan minor 3cm di shoulder" : "Kondisi normal",
          inspectorId: tyreman.id,
          inspectedAt: new Date("2026-11-26"),
        },
      });
    }

    // 5. Seed Tyres on HD-785-02 (4 installed, 2 empty for demo)
    const hd02Tyres = [
      { sn: "BS-2405-031", brand: "Bridgestone", size: "27.00R49", pattern: "VRLS", otd: 92, rtd: 71, psi: 100, price: 248000000, pos: 1, instHm: 11200 },
      { sn: "BS-2405-032", brand: "Bridgestone", size: "27.00R49", pattern: "VRLS", otd: 92, rtd: 70, psi: 100, price: 248000000, pos: 2, instHm: 11200 },
      { sn: "TR-2406-041", brand: "Triangle", size: "27.00R49", pattern: "TB526", otd: 88, rtd: 42, psi: 100, price: 185000000, pos: 3, instHm: 10100 },
      { sn: "TR-2406-042", brand: "Triangle", size: "27.00R49", pattern: "TB526", otd: 88, rtd: 44, psi: 100, price: 185000000, pos: 4, instHm: 10100 },
    ];
    for (const t of hd02Tyres) {
      const tyre = await prisma.tyre.create({
        data: {
          serialNumber: t.sn,
          brand: t.brand,
          size: t.size,
          pattern: t.pattern,
          compound: "E4",
          otd: t.otd,
          minRtd: 10,
          currentRtd: t.rtd,
          recommendedPsi: t.psi,
          purchasePriceIdr: t.price,
          status: "INSTALLED",
          accumulatedHm: 0,
          currentUnitId: hd02.id,
          currentPosition: t.pos,
          installedUnitHm: t.instHm,
          installedAt: new Date("2026-08-10"),
        },
      });
      await prisma.tyreMovement.create({
        data: {
          tyreId: tyre.id,
          unitId: hd02.id,
          movementType: "INSTALL",
          toPosition: t.pos,
          unitHm: t.instHm,
          tyreHmDelta: 0,
          rtd: t.otd,
          reason: "New Installation",
          performedById: tyreman.id,
          movementDate: new Date("2026-08-10"),
        },
      });
    }

    // 6. Seed Tyres on ADT-40-01 & WL-988-01
    for (let pos = 1; pos <= 6; pos++) {
      await prisma.tyre.create({
        data: {
          serialNumber: `MC-2501-10${pos}`,
          brand: "Michelin",
          size: "29.5R25",
          pattern: "XADT",
          compound: "E4",
          otd: 64,
          minRtd: 8,
          currentRtd: 40 + (pos % 3) * 3,
          recommendedPsi: 75,
          purchasePriceIdr: 128000000,
          status: "INSTALLED",
          accumulatedHm: 200,
          currentUnitId: adt01.id,
          currentPosition: pos,
          installedUnitHm: 7400,
          installedAt: new Date("2026-07-01"),
        },
      });
    }

    for (let pos = 1; pos <= 4; pos++) {
      await prisma.tyre.create({
        data: {
          serialNumber: `BS-2502-20${pos}`,
          brand: "Bridgestone",
          size: "35/65R33",
          pattern: "VSDL",
          compound: "L5",
          otd: 108,
          minRtd: 12,
          currentRtd: 68 - pos * 2,
          recommendedPsi: 85,
          purchasePriceIdr: 215000000,
          status: "INSTALLED",
          accumulatedHm: 0,
          currentUnitId: wl01.id,
          currentPosition: pos,
          installedUnitHm: 8500,
          installedAt: new Date("2026-05-20"),
        },
      });
    }

    // 7. Seed Spare / New Stock & Repair Tyres
    await prisma.tyre.createMany({
      data: [
        {
          serialNumber: "BS-2601-501",
          brand: "Bridgestone",
          size: "27.00R49",
          pattern: "VRLS",
          compound: "E4",
          otd: 92,
          minRtd: 10,
          currentRtd: 92,
          recommendedPsi: 100,
          purchasePriceIdr: 252000000,
          status: "NEW",
          accumulatedHm: 0,
        },
        {
          serialNumber: "MC-2601-502",
          brand: "Michelin",
          size: "27.00R49",
          pattern: "XDR250",
          compound: "E4",
          otd: 95,
          minRtd: 10,
          currentRtd: 95,
          recommendedPsi: 100,
          purchasePriceIdr: 272000000,
          status: "NEW",
          accumulatedHm: 0,
        },
        {
          serialNumber: "GY-2601-503",
          brand: "Goodyear",
          size: "27.00R49",
          pattern: "RL-4K",
          compound: "E4",
          otd: 90,
          minRtd: 10,
          currentRtd: 90,
          recommendedPsi: 100,
          purchasePriceIdr: 238000000,
          status: "NEW",
          accumulatedHm: 0,
        },
        {
          serialNumber: "TR-2508-310",
          brand: "Triangle",
          size: "27.00R49",
          pattern: "TB526",
          compound: "E4",
          otd: 88,
          minRtd: 10,
          currentRtd: 52,
          recommendedPsi: 100,
          purchasePriceIdr: 185000000,
          status: "REPAIR",
          accumulatedHm: 1950,
          notes: "Sedang hot-vulcanizing section repair di workshop",
        },
      ],
    });

    // 8. Seed Scrap Tyres + Failure Analysis Records
    const scrapItems = [
      {
        sn: "BS-2305-801",
        brand: "Bridgestone",
        size: "27.00R49",
        pattern: "VRLS",
        otd: 92,
        finalRtd: 9,
        finalHm: 6450,
        price: 240000000,
        code: "OTR-01",
        isPremature: false,
        rootCause: "Ban mencapai umur optimal, keausan merata hingga batas condemnation 10mm.",
        unitId: hd01.id,
        pos: 3,
        date: new Date("2026-09-12"),
      },
      {
        sn: "TR-2401-802",
        brand: "Triangle",
        size: "27.00R49",
        pattern: "TB526",
        otd: 88,
        finalRtd: 46,
        finalHm: 2380,
        price: 182000000,
        code: "OTR-02",
        isPremature: true,
        rootCause: "Terkena pecahan batu tajam di area loading front Pit Utara saat kondisi basah.",
        unitId: hd02.id,
        pos: 5,
        date: new Date("2026-10-03"),
      },
      {
        sn: "GY-2311-803",
        brand: "Goodyear",
        size: "27.00R49",
        pattern: "RL-4K",
        otd: 90,
        finalRtd: 34,
        finalHm: 3620,
        price: 230000000,
        code: "OTR-03",
        isPremature: true,
        rootCause: "Benturan keras dengan spillage batu di KM 4.2 haul road pada kecepatan tinggi.",
        unitId: hd01.id,
        pos: 1,
        date: new Date("2026-10-21"),
      },
      {
        sn: "MC-2308-804",
        brand: "Michelin",
        size: "27.00R49",
        pattern: "XDR250",
        otd: 95,
        finalRtd: 10,
        finalHm: 7120,
        price: 265000000,
        code: "OTR-01",
        isPremature: false,
        rootCause: "Worn out normal sesuai target umur ban Michelin XDR250.",
        unitId: hd02.id,
        pos: 4,
        date: new Date("2026-11-05"),
      },
    ];

    for (const s of scrapItems) {
      const tyre = await prisma.tyre.create({
        data: {
          serialNumber: s.sn,
          brand: s.brand,
          size: s.size,
          pattern: s.pattern,
          compound: "E4",
          otd: s.otd,
          minRtd: 10,
          currentRtd: s.finalRtd,
          recommendedPsi: 100,
          purchasePriceIdr: s.price,
          status: "SCRAP",
          accumulatedHm: s.finalHm,
        },
      });

      await prisma.scrapRecord.create({
        data: {
          tyreId: tyre.id,
          damageCodeId: damageMap[s.code],
          unitId: s.unitId,
          position: s.pos,
          finalRtd: s.finalRtd,
          finalHm: s.finalHm,
          finalCphIdr: Math.round(s.price / s.finalHm),
          isPremature: s.isPremature,
          rootCause: s.rootCause,
          recordedById: admin.id,
          scrapDate: s.date,
        },
      });
    }
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
