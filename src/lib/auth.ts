import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

export const SESSION_COOKIE = "medseva_session";
const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET ??
    "med-seva-local-development-secret-change-in-production",
);

type SessionPayload = {
  sub: string;
  role: User["role"];
};

export async function createSession(user: Pick<User, "id" | "role">) {
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return token;
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const authorization = headerStore.get("authorization");
  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;
  const token = bearerToken ?? cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    const session = payload as unknown as SessionPayload;
    if (!session.sub) return null;
    const [user] = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        role: users.role,
        isActive: users.isActive,
        isVerified: users.isVerified,
        isOnline: users.isOnline,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, session.sub))
      .limit(1);
    if (!user || !user.isActive) return null;
    return user;
  } catch {
    return null;
  }
}

export type SafeUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(roles?: User["role"][]) {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiAuthError(401, "Please sign in to continue.");
  }
  if (roles && !roles.includes(user.role)) {
    throw new ApiAuthError(
      403,
      "You do not have permission to perform this action.",
    );
  }
  return user;
}

export class ApiAuthError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
