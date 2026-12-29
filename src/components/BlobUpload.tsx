"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadImage } from "@/app/actions/blob";

export default function BlobUpload() {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");

  function handleUpload() {
    if (!file) return;

    if (!caption.trim()) {
      setMessage("Please write a caption.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("caption", caption.trim());

    startTransition(async () => {
      try {
        const result = await uploadImage(formData);

        if (!result.success) {
          setMessage(result.message);
          return;
        }

        setMessage("Image uploaded successfully!");
        setFile(null);
        setCaption("");
        router.refresh();
      } catch {
        setMessage("Upload failed. Please try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          setMessage("");
        }}
        disabled={isPending}
      />

      <textarea
        placeholder="Write a caption..."
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={500}
        disabled={isPending}
        className="rounded-lg border border-zinc-700 bg-transparent p-3 text-sm"
      />

      <p className="text-xs text-zinc-500">{caption.length}/500</p>

      <button
        onClick={handleUpload}
        disabled={!file || isPending}
        className="rounded-full border border-zinc-700 px-5 py-3 text-sm transition hover:border-zinc-400 disabled:opacity-50"
      >
        {isPending ? "Uploading..." : "Upload photo"}
      </button>

      {message && <p className="text-sm text-zinc-400">{message}</p>}
    </div>
  );
}
