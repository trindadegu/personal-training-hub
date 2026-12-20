// Regras puras de autorização/check-in/pagamento, extraídas para teste sem
// depender de Supabase, Stripe ou sessão real. As server functions continuam
// validando sessão e propriedade no servidor; estas funções são a decisão.
export function canAccessStudent(
  session: { alunoId?: string } | null | undefined,
  alunoId: string,
): boolean {
  return Boolean(session?.alunoId) && session?.alunoId === alunoId;
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function checkinAllowed(input: {
  distanceMeters: number;
  maxDistanceMeters?: number;
  hasOverduePayment: boolean;
  alreadyCheckedInToday: boolean;
}): { ok: true } | { ok: false; reason: string } {
  if (input.hasOverduePayment) return { ok: false, reason: "mensalidade-em-atraso" };
  if (input.alreadyCheckedInToday) return { ok: false, reason: "checkin-duplicado-hoje" };
  if (input.distanceMeters > (input.maxDistanceMeters ?? 500))
    return { ok: false, reason: "longe-da-academia" };
  return { ok: true };
}

export function paymentIdFromWebhookEvent(event: {
  type?: string;
  data?: { object?: { metadata?: { pagamento_id?: string }; client_reference_id?: string } };
}): string | null {
  if (event.type !== "checkout.session.completed" && event.type !== "transaction.completed")
    return null;
  const obj = event.data?.object;
  return obj?.metadata?.pagamento_id || obj?.client_reference_id || null;
}

export function shouldMarkPaid(currentStatus: string | null | undefined): boolean {
  return currentStatus !== "pago";
}
