import { NextResponse } from "next/server";
import { getServerSecret } from "@/lib/server-env";

const BUCKET_NAME = "product-images";

/**
 * POST /api/upload/product-image
 * Uploads a resized product image (multipart/form-data `file`) to Supabase Storage
 * and returns its public URL.
 */
export async function POST(req: Request) {
  try {
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || getServerSecret("SUPABASE_URL");
    const supabaseKey =
      getServerSecret("SUPABASE_SERVICE_ROLE_KEY") ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Supabase Storage is not configured." },
        { status: 501 },
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const objectPath = `products/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const uploadUrl = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${BUCKET_NAME}/${objectPath}`;

    const bytes = await file.arrayBuffer();
    const res = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
        "Content-Type": file.type || "image/jpeg",
        "x-upsert": "true",
      },
      body: bytes,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "Upload failed");
      return NextResponse.json(
        { error: `Storage upload failed: ${errText}` },
        { status: res.status },
      );
    }

    const publicUrl = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET_NAME}/${objectPath}`;
    return NextResponse.json({ url: publicUrl });
  } catch (err) {
    console.error("Product image upload error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload error" },
      { status: 500 },
    );
  }
}
