import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { verifySession } from "@/lib/session";

const f = createUploadthing();

async function requireSession() {
  const session = await verifySession();

  if (!session) {
    throw new UploadThingError({ code: "FORBIDDEN", message: "Unauthorized" });
  }

  return {};
}

export const ourFileRouter = {
  imageUploader: f({
    image: { maxFileSize: "8MB", maxFileCount: 1 },
  })
    .middleware(requireSession)
    .onUploadComplete(({ file }) => {
      return { url: file.ufsUrl };
    }),

  galleryImageUploader: f({
    image: { maxFileSize: "8MB", maxFileCount: 20 },
  })
    .middleware(requireSession)
    .onUploadComplete(({ file }) => {
      return { url: file.ufsUrl };
    }),

  videoUploader: f({
    video: { maxFileSize: "256MB", maxFileCount: 1 },
  })
    .middleware(requireSession)
    .onUploadComplete(({ file }) => {
      return { url: file.ufsUrl };
    }),

  documentUploader: f({
    blob: { maxFileSize: "32MB", maxFileCount: 1 },
  })
    .middleware(requireSession)
    .onUploadComplete(({ file }) => {
      return { url: file.ufsUrl };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
