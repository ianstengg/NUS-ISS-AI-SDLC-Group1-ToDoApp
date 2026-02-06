import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/types";
import {
  getUserByUsername,
  createUser,
  saveAuthenticator,
  createSession,
} from "@/lib/auth";
import { challenges } from "@/lib/challenges";

const RP_ID = process.env.RP_ID || "localhost";
const ORIGIN = process.env.ORIGIN || "http://localhost:3000";

export async function POST(request: NextRequest) {
  try {
    const { username, response } = await request.json();

    if (!username || !response) {
      return NextResponse.json(
        { error: "Username and response required" },
        { status: 400 },
      );
    }

    // Ensure user doesn't already exist
    const existingUser = getUserByUsername(username);
    if (existingUser) {
      return NextResponse.json(
        { error: "Username already taken" },
        { status: 409 },
      );
    }

    const expectedChallenge = challenges.get(username);
    if (!expectedChallenge) {
      return NextResponse.json(
        { error: "Challenge not found or expired" },
        { status: 400 },
      );
    }

    const verification = await verifyRegistrationResponse({
      response: response as RegistrationResponseJSON,
      expectedChallenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { error: "Verification failed" },
        { status: 400 },
      );
    }

    const { credentialID, credentialPublicKey, counter } =
      verification.registrationInfo;

    // Create user now (after successful WebAuthn verification)
    const userId = createUser(username);

    // Save authenticator
    saveAuthenticator(
      userId,
      credentialID,
      Buffer.from(credentialPublicKey),
      counter ?? 0,
      response.response?.transports,
    );

    // Clear challenge
    challenges.delete(username);

    // Create session
    await createSession(userId, username);

    return NextResponse.json({
      verified: true,
      message: "Registration successful",
    });
  } catch (error) {
    console.error("Error verifying registration:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
