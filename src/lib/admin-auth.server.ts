// Server-only helpers for the admin session cookie.
// Do NOT import this file from client code; the `.server.ts` extension is
// blocked from the client bundle.
import { useSession } from "@tanstack/react-start/server";
import { sessionCookie, sessionPassword } from "@/lib/session-secret.server";

interface AdminSessionData {
  username?: string;
  loggedInAt?: number;
}

const SESSION_CONFIG = {
  get password() {
    return sessionPassword("admin");
  },
  name: "atlantida_admin",
  maxAge: 60 * 60 * 24 * 7, // 7 days
  cookie: sessionCookie,
};

export async function getAdminSession() {
  return useSession<AdminSessionData>(SESSION_CONFIG);
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session.data?.username) {
    throw new Response("Unauthorized", { status: 401 });
  }
  return session;
}
