// Máscara de WhatsApp enquanto a pessoa digita: "27999990000" → "(27) 99999-0000".
// Só ajuda a ler; quem valida e guarda é normalizePhone (registration-rules).

/** Só os dígitos do número daqui (sem o 55 do Brasil), no máximo 11. */
function localDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
  return digits.slice(0, 11);
}

/** "27999990000" → "(27) 99999-0000"; "2733330000" → "(27) 3333-0000"; parcial vai se formando. */
export function maskPhoneBR(value: string): string {
  const d = localDigits(value);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  const split = rest.length === 9 ? 5 : 4; // celular: 5+4; fixo/digitando: 4+…
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}

/**
 * onInput de um <input type="tel">: aplica a máscara mantendo o cursor no
 * lugar. Apagar um "-" ou ")" apaga o número antes dele (senão o símbolo volta).
 */
export function onPhoneInput(event: React.FormEvent<HTMLInputElement>) {
  const input = event.currentTarget;
  const raw = input.value;
  const caret = input.selectionStart ?? raw.length;
  let digits = localDigits(raw);
  let before = localDigits(raw.slice(0, caret)).length;

  const deleting = (event.nativeEvent as InputEvent).inputType?.startsWith("delete");
  if (deleting && digits === (input.dataset.digits ?? "") && before > 0) {
    digits = digits.slice(0, before - 1) + digits.slice(before);
    before -= 1;
  }

  const masked = maskPhoneBR(digits);
  input.value = masked;
  input.dataset.digits = localDigits(masked);

  // Cursor logo depois do mesmo número de dígitos de antes.
  let pos = 0;
  for (let seen = 0; pos < masked.length && seen < before; pos++) {
    if (/\d/.test(masked[pos])) seen++;
  }
  if (document.activeElement === input) input.setSelectionRange(pos, pos);
}
