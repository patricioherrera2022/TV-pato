import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionCookieOptions,
  getUsers,
  hashPassword,
  saveUsers,
  toPublicUser,
} from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      username?: string;
      displayName?: string;
      password?: string;
    };

    const username = (body.username ?? "").trim().toLowerCase();
    const displayName = (body.displayName ?? "").trim() || username;
    const password = body.password ?? "";

    if (!username || username.length < 3) {
      return NextResponse.json(
        { error: "El usuario debe tener al menos 3 caracteres." },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9._@-]+$/i.test(username)) {
      return NextResponse.json(
        { error: "El usuario solo puede contener letras, números, puntos, guiones o @." },
        { status: 400 }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 4 caracteres." },
        { status: 400 }
      );
    }

    const users = await getUsers();
    if (users.some((u) => u.username.toLowerCase() === username)) {
      return NextResponse.json(
        { error: "Ese usuario ya existe. Probá iniciando sesión." },
        { status: 409 }
      );
    }

    const { hash, salt } = hashPassword(password);
    const newUser = {
      id: `usr_${Date.now().toString(36)}`,
      username,
      displayName,
      passwordHash: hash,
      salt,
      createdAt: Date.now(),
    };

    users.push(newUser);
    await saveUsers(users);

    const publicUser = toPublicUser(newUser);
    const token = createSessionToken(publicUser);
    const res = NextResponse.json({ user: publicUser }, { status: 201 });
    res.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "No se pudo crear la cuenta." },
      { status: 500 }
    );
  }
}
