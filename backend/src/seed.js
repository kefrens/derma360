import { prisma } from "./db.js";

async function main() {
  const clinic = await prisma.clinic.upsert({
    where: { id: "demo-clinic" },
    update: {},
    create: {
      id: "demo-clinic",
      name: "Derma360 Demo Clinic"
    }
  });

  const user = await prisma.user.upsert({
    where: { email: "clinician@derma360.local" },
    update: {},
    create: {
      clinicId: clinic.id,
      email: "clinician@derma360.local",
      passwordHash: "dev-only-placeholder",
      role: "CLINICIAN",
      displayName: "Demo Clinician"
    }
  });

  console.log(JSON.stringify({ clinicId: clinic.id, userId: user.id }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
