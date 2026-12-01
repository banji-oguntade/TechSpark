import { db } from "@/lib/db";

export const CLASS_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function randomClassCode(): string {
  let code = "";
  for (let index = 0; index < 6; index += 1) {
    const pick = Math.floor(Math.random() * CLASS_CODE_ALPHABET.length);
    code += CLASS_CODE_ALPHABET[pick];
  }
  return code;
}

export async function uniqueClassCode(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomClassCode();
    const existing = await db.classroom.findUnique({ where: { code } });
    if (!existing) return code;
  }
  throw new Error("Could not create a class code");
}
