import { NextResponse } from "next/server";
import { KITCHEN_COOKIE } from "@/lib/kitchen-auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(KITCHEN_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
