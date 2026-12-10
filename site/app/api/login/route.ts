import { NextResponse } from "next/server";

function safeNext(next: string | null): string {
  if (!next?.startsWith("/") || next.startsWith("//") || /[\\\r\n]/.test(next)) return "/";
  return next;
}

export async function POST(request: Request) {
  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  const next = safeNext(String(form.get("next") ?? "/"));

  if (!process.env.SITE_PASSWORD || password !== process.env.SITE_PASSWORD) {
    const params = new URLSearchParams({ e: "1", next });
    return new NextResponse(null, { status: 303, headers: { Location: `/login?${params}` } });
  }

  const secret = process.env.SESSION_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const res = new NextResponse(null, { status: 303, headers: { Location: next } });
  res.cookies.set("fr_session", secret, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60, // 60 dias
  });
  return res;
}
