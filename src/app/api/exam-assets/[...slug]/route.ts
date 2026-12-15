import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function resolveCandidateAssetDirs(): string[] {
  const dirs: string[] = [];
  if (process.env.GONGKAO_ASSETS_DIR?.trim()) {
    dirs.push(path.resolve(process.env.GONGKAO_ASSETS_DIR.trim()));
  }
  dirs.push(path.join(process.cwd(), "public", "exam-assets"));
  return dirs;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;
  if (!Array.isArray(slug) || slug.length === 0) {
    return new NextResponse("Not Found", { status: 404 });
  }

  for (const seg of slug) {
    if (!seg || seg === "." || seg === ".." || !/^[a-zA-Z0-9_\-.]+$/.test(seg)) {
      return new NextResponse("Bad Path", { status: 400 });
    }
  }

  const ext = path.extname(slug[slug.length - 1]).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) {
    return new NextResponse("Unsupported File Type", { status: 400 });
  }

  for (const baseDir of resolveCandidateAssetDirs()) {
    const resolvedBase = path.resolve(baseDir);
    const fullPath = path.resolve(resolvedBase, ...slug);
    if (!fullPath.startsWith(resolvedBase + path.sep)) continue;
    if (
      fs.existsSync(/*turbopackIgnore: true*/ fullPath) &&
      fs.statSync(/*turbopackIgnore: true*/ fullPath).isFile()
    ) {
      const buf = fs.readFileSync(/*turbopackIgnore: true*/ fullPath);
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": mime,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  }

  return new NextResponse("Not Found", { status: 404 });
}
