import { z } from "zod";

const esquema = z.object({
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "DATABASE_URL inválida"),
});

/** Lida somente quando necessária, para o build não exigir o banco. */
export function env() {
  return esquema.parse(process.env);
}
