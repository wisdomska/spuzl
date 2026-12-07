import { NextResponse, connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Keep-alive target (GitHub Actions every 3 days): runs `select 1` so Supabase Free never pauses. */
export async function GET() {
  // Made per request, as before Cache Components.
  await connection();
  try {
    const { data, error } = await supabaseAdmin().rpc("health");
    if (error) throw error;
    return NextResponse.json({ ok: data === 1, at: new Date().toISOString() });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
