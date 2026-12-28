import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const demoUsers = [
    {
      firebaseUid: "seed_maya_lin",
      name: "Maya Lin",
      username: "mayalin",
      email: "maya@blinq.example",
      bio: "Product designer and studio audio fan.",
    },
    {
      firebaseUid: "seed_liam_patel",
      name: "Liam Patel",
      username: "liamp",
      email: "liam@blinq.example",
      bio: "Building real-time systems.",
    },
  ];

  for (const user of demoUsers) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: { name: user.name, bio: user.bio },
      create: user,
    });
  }

  console.warn("Seeded demo Blinq users.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
