import test from "node:test";
import assert from "node:assert/strict";
// Node 24 remove tipos TS nativamente ao importar .ts sem enums/namespaces.
import {
  canAccessStudent,
  checkinAllowed,
  haversineMeters,
  paymentIdFromWebhookEvent,
  shouldMarkPaid,
} from "../src/lib/policy.ts";

test("isolamento: aluno só acessa os próprios dados", () => {
  assert.equal(canAccessStudent({ alunoId: "demo-ana" }, "demo-ana"), true);
  assert.equal(canAccessStudent({ alunoId: "demo-ana" }, "demo-bruno"), false);
  assert.equal(canAccessStudent(null, "demo-ana"), false);
  assert.equal(canAccessStudent({}, "demo-ana"), false);
});

test("check-in: perto e em dia é permitido", () => {
  assert.deepEqual(
    checkinAllowed({ distanceMeters: 80, hasOverduePayment: false, alreadyCheckedInToday: false }),
    { ok: true },
  );
});

test("check-in: longe, atrasado ou duplicado é bloqueado", () => {
  assert.equal(
    checkinAllowed({ distanceMeters: 900, hasOverduePayment: false, alreadyCheckedInToday: false })
      .ok,
    false,
  );
  assert.equal(
    checkinAllowed({ distanceMeters: 10, hasOverduePayment: true, alreadyCheckedInToday: false })
      .ok,
    false,
  );
  assert.equal(
    checkinAllowed({ distanceMeters: 10, hasOverduePayment: false, alreadyCheckedInToday: true })
      .ok,
    false,
  );
});

test("haversine: mesmo ponto é zero e pontos distantes crescem", () => {
  assert.equal(Math.round(haversineMeters(-23.55, -46.63, -23.55, -46.63)), 0);
  assert.ok(haversineMeters(-23.55, -46.63, -22.9, -43.2) > 300_000);
});

test("webhook mock: extrai pagamento só de evento de conclusão", () => {
  assert.equal(
    paymentIdFromWebhookEvent({
      type: "checkout.session.completed",
      data: { object: { metadata: { pagamento_id: "pag-demo-1" } } },
    }),
    "pag-demo-1",
  );
  assert.equal(
    paymentIdFromWebhookEvent({
      type: "checkout.session.completed",
      data: { object: { client_reference_id: "pag-demo-2" } },
    }),
    "pag-demo-2",
  );
  assert.equal(paymentIdFromWebhookEvent({ type: "invoice.created", data: { object: {} } }), null);
});

test("webhook idempotente: pagamento já pago não é remarcado", () => {
  assert.equal(shouldMarkPaid("pendente"), true);
  assert.equal(shouldMarkPaid("pago"), false);
});
