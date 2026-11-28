import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { prisma } from "../lib/prisma";
import { putEvidenceObject } from "../lib/object-storage";

type Category = "LICENSE" | "HYGIENE" | "SIGNBOARD" | "OTHER";
type FindingSeed = {
  key: string;
  category: Category;
  status: "DRAFT" | "CONFIRMED";
  text: string;
  capturedMinutesAfterVisit: number;
  illustration: string;
};
type VisitSeed = {
  key: "in-progress" | "completed";
  shopName: string;
  shopReference: string;
  location: string;
  status: "IN_PROGRESS" | "COMPLETED";
  startedMinutesAgo: number;
  completedMinutesAgo?: number;
  findings: FindingSeed[];
};

const now = Date.now();
const visits: VisitSeed[] = [
  {
    key: "in-progress",
    shopName: "Harbor Lane Grocer (DEMO)",
    shopReference: "DEMO-IN-PROGRESS-01",
    location: "18 Harbor Lane, Example District",
    status: "IN_PROGRESS",
    startedMinutesAgo: 32,
    findings: [
      { key: "license", category: "LICENSE", status: "CONFIRMED", text: "A paper business licence is displayed behind the service counter. The visible expiry date reads 14 December 2026.", capturedMinutesAfterVisit: 4, illustration: "license" },
      { key: "hygiene", category: "HYGIENE", status: "DRAFT", text: "DEMO DRAFT: Two food containers were recorded as uncovered on the preparation counter. This synthetic note and illustration are for demonstration only; verify real observations before confirming.", capturedMinutesAfterVisit: 12, illustration: "hygiene" },
      { key: "signboard", category: "SIGNBOARD", status: "CONFIRMED", text: "The storefront sign reads “Harbor Lane Grocer.” This is a text transcription for the sample visit.", capturedMinutesAfterVisit: 19, illustration: "signboard" },
      { key: "other", category: "OTHER", status: "CONFIRMED", text: "DEMO: The officer recorded that a cleaning log was shown on request. The log was not independently checked in this sample.", capturedMinutesAfterVisit: 24, illustration: "cleaning-log" },
    ],
  },
  {
    key: "completed",
    shopName: "Maple Corner Café (DEMO)",
    shopReference: "DEMO-COMPLETED-01",
    location: "4 Market Walk, Example District",
    status: "COMPLETED",
    startedMinutesAgo: 2 * 24 * 60 + 55,
    completedMinutesAgo: 2 * 24 * 60 + 8,
    findings: [
      { key: "license", category: "LICENSE", status: "CONFIRMED", text: "DEMO: A sample licence card was recorded as displayed beside the register. No official validity decision is represented by this example.", capturedMinutesAfterVisit: 5, illustration: "license" },
      { key: "hygiene", category: "HYGIENE", status: "CONFIRMED", text: "DEMO: The sample note records that the preparation surface was wiped before food handling. This is synthetic demo content, not a real inspection observation.", capturedMinutesAfterVisit: 15, illustration: "hygiene" },
      { key: "signboard", category: "SIGNBOARD", status: "CONFIRMED", text: "DEMO: The sample storefront sign reads “Maple Corner Café.” This is not a verified photo transcription.", capturedMinutesAfterVisit: 27, illustration: "signboard" },
      { key: "other", category: "OTHER", status: "CONFIRMED", text: "DEMO: The officer sample records that a cleaning schedule was shown on request; its contents were not assessed.", capturedMinutesAfterVisit: 39, illustration: "cleaning-log" },
    ],
  },
];

function id(userId: string, ...parts: string[]) {
  return ["demo", userId, ...parts].join("_");
}

async function seedVisit(userId: string, visit: VisitSeed) {
  const inspectionId = id(userId, visit.key);
  const visitAt = new Date(now - visit.startedMinutesAgo * 60_000);
  const completedAt = visit.completedMinutesAgo === undefined
    ? null
    : new Date(now - visit.completedMinutesAgo * 60_000);

  await prisma.inspection.upsert({
    where: { id: inspectionId },
    create: {
      id: inspectionId,
      shopName: visit.shopName,
      shopReference: visit.shopReference,
      location: visit.location,
      visitAt,
      status: visit.status,
      completedAt,
      createdById: userId,
    },
    update: {},
  });

  await prisma.auditEvent.upsert({
    where: { id: id(userId, visit.key, "created") },
    create: {
      id: id(userId, visit.key, "created"),
      actorId: userId,
      action: "inspection.created",
      entityType: "Inspection",
      entityId: inspectionId,
      details: { demo: true },
      createdAt: visitAt,
    },
    update: {},
  });

  for (const finding of visit.findings) {
    const findingId = id(userId, visit.key, finding.key);
    const capturedAt = new Date(visitAt.getTime() + finding.capturedMinutesAfterVisit * 60_000);
    const confirmedAt = finding.status === "CONFIRMED" ? new Date(capturedAt.getTime() + 60_000) : null;
    const objectKey = `demo/${userId}/${visit.key}/${finding.illustration}.svg`;
    const bytes = await readFile(resolve(process.cwd(), "public", "demo-evidence", `${finding.illustration}.svg`));

    await prisma.finding.upsert({
      where: { id: findingId },
      create: {
        id: findingId,
        inspectionId,
        authorId: userId,
        category: finding.category,
        draftText: finding.text,
        confirmedText: finding.status === "CONFIRMED" ? finding.text : null,
        status: finding.status,
        capturedAt,
        confirmedAt,
      },
      update: {},
    });

    await putEvidenceObject(objectKey, bytes, "image/svg+xml");
    const checksum = createHash("sha256").update(bytes).digest("hex");
    const evidenceId = id(userId, visit.key, finding.key, "evidence");
    await prisma.evidence.upsert({
      where: { objectKey },
      create: {
        id: evidenceId,
        inspectionId,
        findingId,
        objectKey,
        mimeType: "image/svg+xml",
        byteSize: bytes.byteLength,
        checksum,
        capturedAt,
      },
      update: {},
    });

    const createdEventId = id(userId, visit.key, finding.key, "created-event");
    await prisma.auditEvent.upsert({
      where: { id: createdEventId },
      create: {
        id: createdEventId,
        actorId: userId,
        action: "finding.created",
        entityType: "Finding",
        entityId: findingId,
        details: { demo: true },
        createdAt: capturedAt,
      },
      update: {},
    });

    if (finding.status === "CONFIRMED") {
      const confirmedEventId = id(userId, visit.key, finding.key, "confirmed-event");
      await prisma.auditEvent.upsert({
        where: { id: confirmedEventId },
        create: {
          id: confirmedEventId,
          actorId: userId,
          action: "finding.confirmed",
          entityType: "Finding",
          entityId: findingId,
          details: { demo: true },
          createdAt: confirmedAt ?? capturedAt,
        },
        update: {},
      });
    }

    const evidenceEventId = id(userId, visit.key, finding.key, "evidence-event");
    await prisma.auditEvent.upsert({
      where: { id: evidenceEventId },
      create: {
        id: evidenceEventId,
        actorId: userId,
        action: "evidence.uploaded",
        entityType: "Evidence",
        entityId: evidenceId,
        details: { demo: true },
        createdAt: capturedAt,
      },
      update: {},
    });
  }

  if (completedAt) {
    await prisma.auditEvent.upsert({
      where: { id: id(userId, visit.key, "completed") },
      create: {
        id: id(userId, visit.key, "completed"),
        actorId: userId,
        action: "inspection.completed",
        entityType: "Inspection",
        entityId: inspectionId,
        details: { demo: true },
        createdAt: completedAt,
      },
      update: {},
    });
  }

  return inspectionId;
}

async function main() {
  if (process.env.NODE_ENV === "production" || process.env.SHOPCHECK_LOCAL_DEMO_ENABLED !== "true") {
    throw new Error("Demo seeding is disabled. Run it only in the local Docker development stack.");
  }
  const args = process.argv.slice(2);
  if (args[0] === "--") args.shift();
  const username = args[0]?.trim().toLowerCase();
  if (!username || args.length !== 1) {
    throw new Error("Usage: pnpm demo:seed -- <existing-username>");
  }
  const user = await prisma.user.findUnique({ where: { username }, select: { id: true, username: true } });
  if (!user) throw new Error(`User “${username}” was not found. Create the demo officer account first.`);

  const seeded = [];
  for (const visit of visits) seeded.push({ visit, inspectionId: await seedVisit(user.id, visit) });

  process.stdout.write(`Synthetic demo data is ready for ${user.username}.\n`);
  for (const { visit, inspectionId } of seeded) {
    const route = visit.status === "COMPLETED" ? `/inspections/${inspectionId}/report` : `/inspections/${inspectionId}`;
    process.stdout.write(`- ${visit.status === "COMPLETED" ? "Completed report" : "Continue the active demo"}: ${visit.shopName} → http://localhost:3000${route}\n`);
  }
  process.stdout.write("All photos are clearly watermarked synthetic illustrations, not inspection evidence. Rerunning this command is safe and does not delete existing records.\n");
}

main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : "Could not seed demo data") + "\n");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
