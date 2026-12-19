// Phone numbers: how to dial them and how to open them in WhatsApp. Pure: unit tested.

export type PhoneKind = "mobile" | "whatsapp";
export const PHONE_KINDS: { id: PhoneKind; label: string }[] = [
  { id: "mobile", label: "Mobile" },
  { id: "whatsapp", label: "WhatsApp" },
];

/** Digits with a leading +, French numbers (06…, 07…) turned to +33. Null when it is not a number. */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let s = input.trim().replace(/[\s.\-()/]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  if (/^0[1-9]\d{8}$/.test(s)) s = `+33${s.slice(1)}`;
  if (!/^\+?\d{6,15}$/.test(s)) return null;
  return s.startsWith("+") ? s : `+${s}`;
}

/** tel: link for a mobile, wa.me link for WhatsApp (wa.me wants digits only, no +). */
export function phoneHref(phone: string, kind: string): string | null {
  const n = normalizePhone(phone);
  if (!n) return null;
  return kind === "whatsapp" ? `https://wa.me/${n.slice(1)}` : `tel:${n}`;
}
