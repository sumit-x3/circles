"use server";

import { put, list, get } from "@vercel/blob";

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4 MB

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function uploadImage(file: File) {
  try {
    if (!file || file.size === 0) {
      throw new Error("Please select an image.");
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error("Only JPEG, PNG, and WebP images are allowed.");
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error("Image must be smaller than 4 MB.");
    }

    const blob = await put(`posts/${file.name}`, file, {
      access: "private",
      addRandomSuffix: true,
      contentType: file.type,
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
