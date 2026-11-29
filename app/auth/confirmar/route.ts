import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// Landing for the link in Supabase's confirmation e-mail. Handles both the PKCE
// `code` (same browser that signed up) and `token_hash` (any device) flows.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  // The e-mail is confirmed even when the session can't be opened here (another
  // device), so the sign-in screen is the right place to land.
  return NextResponse.redirect(new URL(ok ? "/" : "/entrar?confirmado=1", origin));
}
