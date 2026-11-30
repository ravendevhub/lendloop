import { NextResponse } from "next/server";

/**
 * Local mock notification sink for n8n workflows during development.
 * Receives minimal non-PII notification payloads and logs them visibly to stdout.
 */
export async function POST(request: Request) {
  let payload: Record<string, unknown> = {};
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  console.info("[LendLoop Automation Sink]", {
    receivedAt: new Date().toISOString(),
    event: payload.event ?? payload.type ?? "notification",
    loanId: payload.loanId ?? null,
    toolName: payload.toolName ?? null,
    status: payload.status ?? null,
    summary: payload.summary ?? null,
  });

  return NextResponse.json({
    ok: true,
    receivedAt: new Date().toISOString(),
  });
}
