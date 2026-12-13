import { beforeAll, afterAll } from "vitest";
import { migrate, closePool } from "@/lib/db/client";

beforeAll(async () => {
  await migrate();
});

afterAll(async () => {
  await closePool();
});