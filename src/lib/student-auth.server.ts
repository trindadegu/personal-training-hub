// Server-only helpers for the student session cookie.
// Do NOT import this file from client code; the `.server.ts` extension is
// blocked from the client bundle.
import { useSession } from "@tanstack/react-start/server";
import { sessionCookie, sessionPassword } from "@/lib/session-secret.server";
import { getAdminSession } from "@/lib/admin-auth.server";
import { canAccessStudent } from "@/lib/policy";

interface StudentSessionData {
  alunoId?: string;
  nome?: string;
  loggedInAt?: number;
}

const SESSION_CONFIG = {
  get password() {
    return sessionPassword("student");
  },
  name: "atlantida_student",
  maxAge: 60 * 60 * 24 * 30, // 30 days
  cookie: sessionCookie,
};

export async function getStudentSession() {
  return useSession<StudentSessionData>(SESSION_CONFIG);
}

export async function requireStudentSession() {
  const session = await getStudentSession();
  if (!session.data?.alunoId) {
    throw new Response("Unauthorized", { status: 401 });
  }
  return session;
}

/**
 * Ensures a student session exists and that it matches the given alunoId.
 * Prevents cross-student data tampering on student-facing write endpoints.
 */
export async function requireStudentSessionFor(alunoId: string) {
  const session = await requireStudentSession();
  if (!canAccessStudent(session.data, alunoId)) {
    throw new Response("Forbidden", { status: 403 });
  }
  return session;
}

/**
 * Allows access if the caller is the matching student OR an authenticated admin.
 * Use for endpoints that both the student themselves and the admin UI need.
 */
export async function requireAdminOrStudentSessionFor(alunoId: string) {
  const admin = await getAdminSession();
  if (admin.data?.username) return { kind: "admin" as const };
  const student = await getStudentSession();
  if (canAccessStudent(student.data, alunoId)) return { kind: "student" as const };
  throw new Response("Unauthorized", { status: 401 });
}
