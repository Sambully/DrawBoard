import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { email, password } = (await req.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };

  const cleanEmail = email?.trim().toLowerCase();
  const user = cleanEmail ? await prisma.user.findUnique({ where: { email: cleanEmail } }) : null;

  // Same message and same work either way, so this can't be used to find out
  // which email addresses have accounts.
  if (!user || !password || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  await createSession(user.id);
  return NextResponse.json({ id: user.id, email: user.email });
}
