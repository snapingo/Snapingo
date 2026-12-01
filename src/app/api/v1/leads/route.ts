import type { NextRequest } from "next/server";
import { createLeadAction } from "@/lib/actions/leads";
import { apiError, apiSuccess } from "@/lib/api/respond";

// POST /api/v1/leads
// Same entry point every popup/form on the website calls - same mandatory
// fields (name, phone, email), same validation, same duplicate-check,
// auto-assignment and notification behavior. See src/lib/validation/lead.ts
// for the exact field rules.
//
// Sources: CONTACT_FORM, TRIP_PLANNER, TRAVEL_GUIDE, PACKAGE_INTEREST, HOTEL_BOOKING,
// FLIGHT_BOOKING, CAB_BOOKING, GENERAL_ENQUIRY, and the mobile app's BUS_BOOKING,
// TRAIN_BOOKING and BIKE_RENTAL. Bus and train queries send what a flight query
// does: tripType ("one-way" | "round-trip"), fromCityName, destinationName,
// classLabel, startDate and, for a round trip, endDate. A bike rental sends
// destinationName (the city), classLabel (the kind of bike), startDate (pick-up)
// and endDate (return).
//
// Body example:
// {
//   "source": "CONTACT_FORM",
//   "name": "Rahul Sharma",
//   "phone": "9876543210",
//   "email": "rahul@example.com",
//   "destinationName": "Goa",
//   "tripType": "domestic",
//   "message": "Looking for a 4 day package"
// }
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Request body must be valid JSON");
  }

  if (typeof body !== "object" || body === null) {
    return apiError("Request body must be a JSON object");
  }

  const result = await createLeadAction(body as Parameters<typeof createLeadAction>[0]);
  if (!result.ok) {
    return apiError("Could not save this enquiry - check that source, name, phone and email are all valid", 422);
  }

  return apiSuccess({ submitted: true }, 201);
}
