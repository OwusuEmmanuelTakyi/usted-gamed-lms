"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { submitAssignment } from "@/app/courses/assignment-actions";
import { Icon } from "@/src/components/ui/icons";
import { buttonStyles, FormMessage, inputStyles } from "@/src/components/ui/ui";
import {
  ACCEPTED_FILE_LABEL,
  ACCEPTED_FILE_TYPES,
  MAX_FILE_BYTES,
  SUBMISSION_BUCKET,
  formatFileSize,
} from "@/src/lib/assignments";
import { createClient } from "@/src/lib/supabase/client";

const BODY_MAX = 20000;
const allowedExtensions = new Set(
  ACCEPTED_FILE_TYPES.split(",").map((extension) => extension.slice(1)),
);

function safeFileName(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/_+/g, "_")
    .slice(-120);
  return cleaned || "file";
}

export default function SubmitForm({
  courseId,
  assignmentId,
  userId,
  existing,
}: {
  courseId: string;
  assignmentId: string;
  userId: string;
  existing: {
    body: string | null;
    filePath: string | null;
    fileName: string | null;
    fileSize: number | null;
  } | null;
}) {
  const [state, formAction, submitting] = useActionState(submitAssignment, null);
  const [uploading, startUpload] = useTransition();
  const [body, setBody] = useState(existing?.body ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [keepFile, setKeepFile] = useState(Boolean(existing?.filePath));
  const [clientError, setClientError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = uploading || submitting;

  // After a successful hand-in the new file becomes the "kept" one.
  const [handledAt, setHandledAt] = useState<number | undefined>(undefined);
  if (state?.success && state.at !== handledAt) {
    setHandledAt(state.at);
    if (file) {
      setFile(null);
      setKeepFile(true);
    }
  }

  function chooseFile(next: File | null) {
    setClientError(null);
    if (!next) {
      setFile(null);
      return;
    }
    const extension = next.name.split(".").pop()?.toLowerCase() ?? "";
    if (!allowedExtensions.has(extension)) {
      setClientError(`That file type isn't accepted. Use a ${ACCEPTED_FILE_LABEL} file.`);
      if (fileInput.current) {
        fileInput.current.value = "";
      }
      return;
    }
    if (next.size > MAX_FILE_BYTES) {
      setClientError(`That file is ${formatFileSize(next.size)}. The limit is 10 MB.`);
      if (fileInput.current) {
        fileInput.current.value = "";
      }
      return;
    }
    setFile(next);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setClientError(null);
    const keptPath = keepFile ? existing?.filePath ?? null : null;

    if (!body.trim() && !file && !keptPath) {
      setClientError("Write an answer or attach a file before handing in.");
      return;
    }

    startUpload(async () => {
      const formData = new FormData();
      formData.set("courseId", courseId);
      formData.set("assignmentId", assignmentId);
      formData.set("body", body);

      if (file) {
        const supabase = createClient();
        const path = `${assignmentId}/${userId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
        const { error } = await supabase.storage
          .from(SUBMISSION_BUCKET)
          .upload(path, file, { contentType: file.type || undefined, upsert: false });
        if (error) {
          setClientError("The file could not be uploaded. Check your connection and try again.");
          return;
        }
        formData.set("filePath", path);
        formData.set("fileName", file.name);
        formData.set("fileSize", String(file.size));
      } else if (keptPath && existing) {
        formData.set("filePath", keptPath);
        formData.set("fileName", existing.fileName ?? "");
        formData.set("fileSize", String(existing.fileSize ?? ""));
      }

      // Work after an await is outside the transition, so start a new one.
      startUpload(() => formAction(formData));
    });
  }

  const resubmitting = existing !== null;

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="submission-body" className="mb-1.5 block text-sm font-semibold text-usted-charcoal">
          Your answer
        </label>
        <textarea
          id="submission-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={10}
          maxLength={BODY_MAX}
          placeholder="Type your answer here, or attach a file below."
          aria-describedby="submission-body-count"
          className={inputStyles}
        />
        <p id="submission-body-count" className="mt-1 text-right text-xs tabular-nums text-stone-500">
          {body.length.toLocaleString()} / {BODY_MAX.toLocaleString()}
        </p>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-semibold text-usted-charcoal">Attach a file</p>
        {existing?.filePath && !file && (
          <label className="mb-3 flex min-h-11 items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={keepFile}
              onChange={(event) => setKeepFile(event.target.checked)}
              className="h-4 w-4 accent-usted-burgundy"
            />
            <Icon name="file" className="h-4 w-4 text-stone-500" />
            <span className="min-w-0 flex-1 truncate">
              Keep <strong>{existing.fileName ?? "your file"}</strong>
            </span>
          </label>
        )}
        <label
          htmlFor="submission-file"
          className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 bg-white px-4 py-6 text-center motion-safe:transition-colors hover:border-usted-burgundy/50 hover:bg-usted-cream has-focus-visible:border-usted-burgundy"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-usted-burgundy/10 text-usted-burgundy">
            <Icon name="upload" className="h-5 w-5" />
          </span>
          {file ? (
            <span className="text-sm">
              <span className="font-semibold text-usted-charcoal">{file.name}</span>
              <span className="block text-stone-500">
                {formatFileSize(file.size)} · tap to choose a different file
              </span>
            </span>
          ) : (
            <span className="text-sm">
              <span className="font-semibold text-usted-burgundy">Choose a file</span>
              <span className="block text-stone-500">
                {ACCEPTED_FILE_LABEL} · up to 10 MB
              </span>
            </span>
          )}
          <input
            ref={fileInput}
            id="submission-file"
            type="file"
            accept={ACCEPTED_FILE_TYPES}
            onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
            className="sr-only"
          />
        </label>
        {file && (
          <button
            type="button"
            onClick={() => {
              setFile(null);
              if (fileInput.current) {
                fileInput.current.value = "";
              }
            }}
            className={`${buttonStyles.ghost} mt-2`}
          >
            <Icon name="x" className="h-4 w-4" />
            Remove file
          </button>
        )}
      </div>

      <div aria-live="polite">
        <FormMessage
          error={clientError ?? state?.error}
          success={clientError ? undefined : state?.success}
        />
      </div>

      <button type="submit" disabled={busy} className={`${buttonStyles.primary} w-full sm:w-auto`}>
        <Icon name="send" className="h-4 w-4" />
        {uploading && file
          ? "Uploading…"
          : busy
            ? "Handing in…"
            : resubmitting
              ? "Update my submission"
              : "Hand in"}
      </button>
    </form>
  );
}
