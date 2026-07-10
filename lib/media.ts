"use server";

import { UTApi } from "uploadthing/server";
import { verifySession } from "@/lib/session";

export type MediaKind = "image" | "video" | "document";

export type MediaFile = {
  key: string;
  name: string;
  size: number;
  uploadedAt: number;
  url: string;
};

const imageExtensions = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "avif", "bmp", "ico"]);
const videoExtensions = new Set(["mp4", "webm", "mov", "m4v", "avi", "mkv", "ogv"]);

function fileKind(name: string): MediaKind {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";

  if (imageExtensions.has(extension)) {
    return "image";
  }

  if (videoExtensions.has(extension)) {
    return "video";
  }

  return "document";
}

function getAppId(): string {
  const token = process.env.UPLOADTHING_TOKEN;

  if (!token) {
    throw new Error("UPLOADTHING_TOKEN is not configured.");
  }

  const { appId } = JSON.parse(Buffer.from(token, "base64").toString("utf8")) as { appId: string };

  return appId;
}

export async function listMediaFiles(kind: MediaKind): Promise<MediaFile[]> {
  if (!(await verifySession())) {
    throw new Error("Unauthorized");
  }

  const utapi = new UTApi();
  const { files } = await utapi.listFiles({ limit: 250 });
  const appId = getAppId();

  return files
    .filter((file) => file.status === "Uploaded" && fileKind(file.name) === kind)
    .sort((a, b) => b.uploadedAt - a.uploadedAt)
    .map((file) => ({
      key: file.key,
      name: file.name,
      size: file.size,
      uploadedAt: file.uploadedAt,
      url: `https://${appId}.ufs.sh/f/${file.key}`,
    }));
}
