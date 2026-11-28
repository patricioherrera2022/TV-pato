import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionCookieOptions,
  getUsers,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };
    const username = (body.username ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Ingresá tu usuario y contraseña." },
        { status: 400 }
      );
    }

    const users = await getUsers();
    const found = users.find((u) => u.username.toLowerCase() === username);

    if (!found || !verifyPassword(password, found.passwordHash, found.salt)) {
      return NextResponse.json(
        { error: "Usuario o contraseña incorrectos." },
        { status: 401 }
      );
    }

    const publicUser = toPublicUser(found);
    const token = createSessionToken(publicUser);
    const res = NextResponse.json({ user: publicUser });
    res.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Error al iniciar sesión." },
      { status: 500 }
    );
  }
}
