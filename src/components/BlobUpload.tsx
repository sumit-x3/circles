"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/app/actions/blob";

export default function BlobUpload() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    startTransition(async () => {
      try {
        await uploadImage(file);
        setMessage("Image uploaded successfully!");
        router.refresh();
      } catch {
        setMessage("Upload failed. Please try again.");
      }
    });

    e.target.value = "";
  }

  return (
    <div className="flex items-center gap-4">
      <label className="cursor-pointer rounded-full border border-zinc-700 px-5 py-3 text-sm transition hover:border-zinc-400">
        {isPending ? "Uploading..." : "Upload photo"}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleUpload}
          disabled={isPending}
          hidden
        />
      </label>

      {message && <p className="text-sm text-zinc-400">{message}</p>}
    </div>
  );
}
