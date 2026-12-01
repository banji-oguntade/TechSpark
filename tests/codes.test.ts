import { describe, expect, it } from "vitest";
import { CLASS_CODE_ALPHABET, randomClassCode } from "@/lib/codes";

describe("class codes", () => {
  it("uses 6 characters from the spec alphabet", () => {
    for (let index = 0; index < 20; index += 1) {
      const code = randomClassCode();
      expect(code).toHaveLength(6);
      for (const character of code) {
        expect(CLASS_CODE_ALPHABET.includes(character)).toBe(true);
      }
    }
  });
});
