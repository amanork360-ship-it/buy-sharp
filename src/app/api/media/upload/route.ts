import { NextResponse } from "next/server";
import { getInsforgeAdminClient } from "@/lib/insforge-server";
import { isInsforgeConfigured } from "@/lib/insforge";

const BUCKET = "product-media";
const MAX_BYTES = 30 * 1024 * 1024;
const ALLOWED = new Set(["video/mp4", "video/webm", "video/quicktime"]);

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return NextResponse.json({ error: "Sign in to upload a video." }, { status: 401 });
    }

    if (!isInsforgeConfigured()) {
      return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
    }

    const admin = getInsforgeAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Storage is not available." }, { status: 503 });
    }

    const { data: userData, error: userErr } = await admin.auth.getUser(token);
    if (userErr || !userData?.user?.id) {
      return NextResponse.json({ error: "Sign in to upload a video." }, { status: 401 });
    }

    const form = await req.formData();
    const file = form.get("file");
    const shopId = String(form.get("shopId") ?? "");
    if (!(file instanceof File) || !shopId) {
      return NextResponse.json({ error: "Choose a video file." }, { status: 400 });
    }
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json({ error: "Use an MP4, WebM, or MOV video." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Keep the video under 30MB." }, { status: 400 });
    }

    const { data: shopRow } = await admin.database
      .from("shops")
      .select("owner_id")
      .eq("id", shopId)
      .limit(1);
    const ownerId = (shopRow as { owner_id?: string }[] | null)?.[0]?.owner_id;
    if (!ownerId || ownerId !== userData.user.id) {
      return NextResponse.json({ error: "You can only add videos to your own shop." }, { status: 403 });
    }

    const ext = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
    const key = `${shopId}/${crypto.randomUUID()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await admin.storage.from(BUCKET).upload(key, bytes, {
      contentType: file.type,
      upsert: false,
    });
    if (uploadError) {
      console.error("product video upload:", uploadError);
      return NextResponse.json(
        { error: "Could not store the video. Try a shorter clip." },
        { status: 500 },
      );
    }

    const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(key);
    return NextResponse.json({ url: pub.publicUrl, key });
  } catch (err) {
    console.error("media upload:", err);
    return NextResponse.json({ error: "Could not upload the video." }, { status: 500 });
  }
}
