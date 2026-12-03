/** Ajustes opcionais do .env, com valores para uso local. */
export function config() {
  const url = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const dominios = (process.env.DOMINIOS_EMAIL || "sme.prefeitura.sp.gov.br")
    .split(",").map((d) => d.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);
  return { url, dominios, cookieSeguro: url.startsWith("https://") };
}
