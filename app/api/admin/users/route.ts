import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

type Context =
  | { admin: SupabaseClient; userId: string }
  | { response: NextResponse };

async function authorize(request: Request): Promise<Context> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const secret =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY;

  if (!url || !anon || !secret) {
    return {
      response: NextResponse.json(
        { error: "Server Supabase credentials are not configured." },
        { status: 503 }
      )
    };
  }

  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return {
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      )
    };
  }

  const authClient = createClient(url, anon, {
    global: {
      headers: { Authorization: `Bearer ${token}` }
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data.user) {
    return {
      response: NextResponse.json(
        { error: "Invalid or expired session." },
        { status: 401 }
      )
    };
  }

  // Verify the user's own profile using their authenticated JWT.
  const { data: profile, error: profileError } = await authClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Admin profile verification error:", profileError.message);
    return {
      response: NextResponse.json(
        { error: "Unable to verify admin profile." },
        { status: 500 }
      )
    };
  }

  if (!profile || profile.role !== "admin") {
    return {
      response: NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      )
    };
  }

  // Privileged client is used only after admin verification.
  const admin = createClient(url, secret, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  return { admin, userId: data.user.id };
}

export async function GET(request: Request) {
  try {
    const context = await authorize(request);
    if ("response" in context) return context.response;

    const { admin } = context;

    const { data: profiles, error } = await admin
      .from("profiles")
      .select("id,full_name,role");

    if (error) throw error;

    const users = await Promise.all(
      (profiles || []).map(async profile => {
        const { data, error } =
          await admin.auth.admin.getUserById(profile.id);

        if (error || !data.user) return null;

        const user = data.user;

        return {
          id: user.id,
          email: user.email || "",
          full_name:
            profile.full_name ||
            user.user_metadata?.full_name ||
            "",
          role: profile.role || "journalist",
          active:
            !user.banned_until ||
            Date.parse(user.banned_until) <= Date.now()
        };
      })
    );

    return NextResponse.json({
      users: users.filter(Boolean)
    });
  } catch (error) {
    console.error("Admin user list error:", error);
    return NextResponse.json(
      { error: "Unable to load user accounts." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const context = await authorize(request);
    if ("response" in context) return context.response;

    const { admin } = context;
    const body = await request.json();

    const email = String(body.email || "").trim().toLowerCase();
    const fullName = String(body.full_name || "").trim();
    const role = body.role;

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !fullName ||
      fullName.length > 120 ||
      !["admin", "editor", "journalist"].includes(role)
    ) {
      return NextResponse.json(
        { error: "Invalid name, email or role." },
        { status: 400 }
      );
    }

    const preview = process.env.VERCEL_ENV === "preview";
    const previewHost = process.env.VERCEL_URL;

    if (preview && !previewHost) {
      return NextResponse.json(
        { error: "Preview authentication URL is not configured." },
        { status: 500 }
      );
    }

    const authRedirect = preview
      ? `https://${previewHost}/auth/callback`
      : "https://www.newsbloombd.com/auth/callback";

    const { data, error } = await admin.auth.admin.inviteUserByEmail(
      email,
      {
        data: { full_name: fullName },
        redirectTo:
          authRedirect
      }
    );

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    if (!data.user) {
      return NextResponse.json(
        { error: "Invitation did not return a user." },
        { status: 500 }
      );
    }

    const { error: profileError } = await admin
      .from("profiles")
      .upsert({
        id: data.user.id,
        full_name: fullName,
        role
      }, { onConflict: "id" });

    if (profileError) {
      console.error("Profile setup error:", profileError.message);
      return NextResponse.json(
        { error: "Invitation created, but profile setup failed. Check the account before retrying." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Invitation sent successfully.",
      userId: data.user.id
    }, { status: 201 });

  } catch (error) {
    console.error("Admin invitation error:", error);
    return NextResponse.json(
      { error: "Unable to invite user." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const context = await authorize(request);
    if ("response" in context) return context.response;

    const { admin, userId: actorId } = context;
    const body = await request.json();

    const targetId = String(body.user_id || "");
    const active = body.active;

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetId) ||
      typeof active !== "boolean"
    ) {
      return NextResponse.json(
        { error: "Invalid account update." },
        { status: 400 }
      );
    }

    if (targetId === actorId) {
      return NextResponse.json(
        { error: "You cannot deactivate your own account." },
        { status: 400 }
      );
    }

    const { error } = await admin.auth.admin.updateUserById(
      targetId,
      { ban_duration: active ? "none" : "876000h" }
    );

    if (error) throw error;

    return NextResponse.json({
      success: true,
      active,
      message: active ? "Account activated." : "Account deactivated."
    });

  } catch (error) {
    console.error("Account status update error:", error);
    return NextResponse.json(
      { error: "Unable to update account status." },
      { status: 500 }
    );
  }
}
