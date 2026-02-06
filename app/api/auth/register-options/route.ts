import { NextRequest, NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { getUserByUsername } from "@/lib/auth";
import { challenges } from "@/lib/challenges";

const RP_NAME = process.env.RP_NAME || "Todo App";
const RP_ID = process.env.RP_ID || "localhost";

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json();

    if (!username || typeof username !== "string") {
      return NextResponse.json({ error: "Username required" }, { status: 400 });
    }

    // Check if user already exists
    const user = getUserByUsername(username);
    if (user) {
      return NextResponse.json(
        { error: "Username already taken. Please choose another or login." },
        { status: 409 },
      );
    }

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: RP_ID,
      userName: username,
      attestationType: "none",
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
        authenticatorAttachment: "platform",
      },
    });

    // Store challenge temporarily for verification
    challenges.set(username, options.challenge);

    return NextResponse.json(options);
  } catch (error) {
    console.error("Error generating registration options:", error);
    return NextResponse.json(
      { error: "Failed to generate options" },
      { status: 500 },
    );
  }
}
