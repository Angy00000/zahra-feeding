import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { randomBytes } from "node:crypto";
import { getAdmin } from "@/lib/auth";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const MAX = 6 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "Le stockage des photos n'est pas encore configuré." }, { status: 503 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Aucun fichier." }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "Format accepté : JPG, PNG, WebP ou AVIF." }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "Photo trop lourde (6 Mo maximum)." }, { status: 400 });
  const blob = await put(`produits/${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`, file, { access: "public", contentType: file.type });
  return NextResponse.json({ url: blob.url });
}
