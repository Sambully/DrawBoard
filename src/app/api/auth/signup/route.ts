import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { email, password } = (await req.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };

  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (!password || password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existing) {
    return NextResponse.json({ error: "That email already has an account." }, { status: 409 });
  }

  const isFirstUser = (await prisma.user.count()) === 0;
  const user = await prisma.user.create({
    data: { email: cleanEmail, passwordHash: hashPassword(password) },
  });

  // Boards drawn before accounts existed have no owner. The first account
  // adopts them so nothing is stranded.
  if (isFirstUser) {
    await prisma.project.updateMany({ where: { userId: null }, data: { userId: user.id } });
  }

  await createSession(user.id);
  return NextResponse.json({ id: user.id, email: user.email }, { status: 201 });
}
