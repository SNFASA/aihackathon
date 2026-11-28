import "dotenv/config";
import { defineConfig } from "prisma/config";

const localFallbackUrl =
  "postgresql://shopcheck:shopcheck_dev@localhost:5432/shopcheck?schema=public";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? localFallbackUrl,
  },
});

