import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// O build importa os módulos das páginas antes de existirem os secrets do Worker.
function connect() {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.POSTGRES_URL_NON_POOLING;
  if (!url) throw new Error("Configure DATABASE_URL para acessar o Neon.");
  return drizzle(neon(url), { schema });
}

let database: ReturnType<typeof connect>;
export function getDb() {
  return database ??= connect();
}

export * from "./schema";
