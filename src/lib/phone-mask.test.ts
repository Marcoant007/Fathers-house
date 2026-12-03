import { describe, expect, it } from "vitest";
import { maskPhoneBR } from "./phone-mask";
import { normalizePhone } from "./registration-rules";

describe("maskPhoneBR", () => {
  it("vai formando enquanto digita", () => {
    expect(maskPhoneBR("")).toBe("");
    expect(maskPhoneBR("27")).toBe("(27");
    expect(maskPhoneBR("279")).toBe("(27) 9");
    expect(maskPhoneBR("2799999")).toBe("(27) 9999-9");
  });

  it("celular (9 dígitos) e fixo (8 dígitos)", () => {
    expect(maskPhoneBR("27999990000")).toBe("(27) 99999-0000");
    expect(maskPhoneBR("2733330000")).toBe("(27) 3333-0000");
  });

  it("aceita colado com +55, 0055 ou já formatado, e corta o excesso", () => {
    expect(maskPhoneBR("+55 27 99999-0000")).toBe("(27) 99999-0000");
    expect(maskPhoneBR("0055 27 99999 0000")).toBe("(27) 99999-0000");
    expect(maskPhoneBR("(27) 99999-0000")).toBe("(27) 99999-0000");
    expect(maskPhoneBR("279999900001")).toBe("(27) 99999-0000");
  });

  it("o número mascarado continua válido pro servidor", () => {
    expect(normalizePhone(maskPhoneBR("27999990000"))).toBe("5527999990000");
  });
});
