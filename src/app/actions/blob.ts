"use server";

import { getCurrentUserId } from "@/lib/user";
import { put, list, get } from "@vercel/blob";
import { db } from "@/prisma/db";

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Upload an image to Vercel Blob Storage--------------------------------------------

export async function uploadImage(formdata: FormData) {
  try {
    // 1. Authenticate user
    const user = await getCurrentUserId();

    if (!user) {
      throw new Error("Please log in to upload images.");
    }

    // 2. Extract form data
    const file = formdata.get("file");
    const caption = formdata.get("caption");

    // 3. Validate file
    if (!(file instanceof File) || file.size === 0) {
      throw new Error("Please select an image.");
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error("Only JPEG, PNG, and WebP images are allowed.");
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error("Image must be smaller than 4 MB.");
    }

    // 4. Validate caption
    if (typeof caption !== "string" || !caption.trim()) {
      throw new Error("Please write a caption.");
    }

    const trimmedCaption = caption.trim();

    if (trimmedCaption.length > 500) {
      throw new Error("Caption cannot exceed 500 characters.");
    }

    // 5. Upload image to Blob
    const blob = await put(`posts/${file.name}`, file, {
      access: "private",
      addRandomSuffix: true,
      contentType: file.type,
    });

    // 6. Save post in PostgreSQL
    await db.orm.public.Post.create({
      caption: trimmedCaption,
      imagePath: blob.pathname,
      authorId: user.id,
    });

    return {
      success: true,
      pathname: blob.pathname,
    };
  } catch (error) {
    console.error("Image upload failed:", error);

    return {
      success: false,
      message: error instanceof Error ? error.message : "Something went wrong.",
    };
  }
}

// Fetch uploaded images from Vercel Blob Storage--------------------------------------------
export async function getUploadedImages() {
  try {
    const { blobs } = await list({
      prefix: "posts/",
    });

    const images = await Promise.all(
      blobs.map(async (blob) => {
        const result = await get(blob.pathname, {
          access: "private",
          useCache: false,
        });

        if (!result || result.statusCode !== 200) {
          return null;
        }

        const arrayBuffer = await new Response(result.stream).arrayBuffer();

        const base64 = Buffer.from(arrayBuffer).toString("base64");

        return {
          pathname: blob.pathname,
          contentType: result.blob.contentType,
          base64,
        };
      }),
    );

    return images.filter((image) => image !== null);
  } catch (error) {
    console.error("Fetching images failed:", error);
    return [];
  }
}
