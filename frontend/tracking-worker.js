// Optional server worker. Run on AWS compute with an execution role granting
// amplifygen3:Connect and signin:CreateOAuth2Token for this app's backend.
// This file is never imported by the browser or run by static hosting.
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

const url = process.env.AMPLIFY_BACKEND_URL;
if (!url || !(process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION)) {
  throw new Error("AMPLIFY_BACKEND_URL and AWS_REGION are required for the tracking worker.");
}
const backend = createClient(url, { awsCredentialsProvider: fromNodeProviderChain() });
async function checkAndActivateTracking() {
  const { data: rides, error } = await backend.from("rides").select("*").eq("status", "scheduled");
  if (error) throw error;
  for (const ride of rides) {
    // TZ must match the timezone used for the ride's departure date/time.
    const minutes = (new Date(`${ride.departure_date}T${ride.departure_time}`).getTime() - Date.now()) / 60000;
    if (minutes <= 0 || minutes > 10) continue;
    const { data: session, error: sessionError } = await backend.from("ride_tracking_sessions")
      .select("*").eq("ride_id", ride.id).maybeSingle();
    if (sessionError) throw sessionError;
    if (!session) {
      const { error } = await backend.from("ride_tracking_sessions").insert({ ride_id: ride.id });
      if (error) throw error;
    }
    // Atomic claim prevents duplicate notices if another worker already claimed it.
    const { data: claimed, error: claimError } = await backend.from("ride_tracking_sessions")
      .update({ status: "pickup" }).eq("ride_id", ride.id).eq("status", "inactive").select("ride_id");
    if (claimError) throw claimError;
    if (!claimed?.length) continue;
    const { data: bookings, error: bookingError } = await backend.from("ride_bookings")
      .select("passenger_id").eq("ride_id", ride.id).eq("status", "accepted");
    if (bookingError) throw bookingError;
    const recipients = new Set([ride.driver_id, ...bookings.map(b => b.passenger_id)]);
    const { error: noticeError } = await backend.from("notifications").insert([...recipients].map(user_id => ({
      user_id, type: "tracking_started", title: "Your ride departs soon",
      content: "Open your ride details to share your location for pickup.", link_id: ride.id,
    })));
    if (noticeError) throw noticeError;
  }
}
let stopped = false;
process.on("SIGTERM", () => { stopped = true; });
process.on("SIGINT", () => { stopped = true; });
while (!stopped) {
  try { await checkAndActivateTracking(); } catch (error) { console.error("Tracking worker:", error); }
  if (!stopped) await new Promise(resolve => setTimeout(resolve, 60000));
}
