import { connection } from "next/server";

import { serverApiClient } from "@/lib/api/server-client";

import { SystemStatusPanel } from "./system-status-panel";
import { checkSystemStatus } from "./system-status.model";

/** Server Component: renders the live status at request time (never statically cached). */
export async function SystemStatus() {
  await connection();
  const status = await checkSystemStatus(serverApiClient);
  return <SystemStatusPanel initialStatus={status} />;
}
