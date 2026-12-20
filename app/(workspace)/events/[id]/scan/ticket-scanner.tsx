"use client";

import { useEffect, useRef, useState } from "react";
import { loadBrowserQr } from "@/lib/qr/browser";
import { scanTicket, type ScanResult } from "./actions";

export function TicketScanner({ eventId }: { eventId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef(0);
  const generationRef = useRef(0);
  const [running, setRunning] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<ScanResult | null>(null);

  function stop() {
    generationRef.current++;
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setRunning(false);
  }

  useEffect(() => () => {
    generationRef.current++;
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function start() {
    setMessage(null);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setMessage({ kind: "error", message: "Camera access requires HTTPS and a supported browser." });
      return;
    }
    const generation = ++generationRef.current;
    setRunning(true);
    try {
      const qr = await loadBrowserQr();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (generation !== generationRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Camera preview is unavailable.");
      video.srcObject = stream;
      await video.play();
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Camera frames are unavailable.");
      let lastFrame = 0;
      const scan = (time: number) => {
        if (generation !== generationRef.current) return;
        if (time - lastFrame >= 250 && video.videoWidth && video.videoHeight) {
          lastFrame = time;
          const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
          const luma = new Uint8Array(canvas.width * canvas.height);
          for (let i = 0; i < luma.length; i++) {
            const offset = i * 4;
            luma[i] = (rgba[offset] * 77 + rgba[offset + 1] * 150 + rgba[offset + 2] * 29) >> 8;
          }
          let payload: string | undefined;
          try {
            payload = qr.decodeText({ width: canvas.width, height: canvas.height, luma });
          } catch (error) {
            if (!(error instanceof Error && error.name === "QrError")) {
              console.error("[qr scanner]", error);
              stop();
              setMessage({ kind: "error", message: "The camera scanner failed. Please try again." });
              return;
            }
          }
          if (payload) {
            stop();
            setPending(true);
            void scanTicket(eventId, payload).then(setMessage).catch((error: unknown) => {
              console.error("[qr check-in]", error);
              setMessage({ kind: "error", message: "Check-in failed. Please sign in and try again." });
            }).finally(() => setPending(false));
            return;
          }
        }
        frameRef.current = requestAnimationFrame(scan);
      };
      frameRef.current = requestAnimationFrame(scan);
    } catch (error) {
      if (generation !== generationRef.current) return;
      console.error("[qr scanner]", error);
      stop();
      setMessage({ kind: "error", message: "Could not start the camera. Allow camera access and try again." });
    }
  }

  return <div className="space-y-4">
    <p>Point your phone&apos;s camera at an attendee&apos;s ticket.</p>
    <video ref={videoRef} muted playsInline className={`w-full max-w-md rounded-xl bg-slate-900 ${running ? "" : "hidden"}`} />
    {message && <p role={message.kind === "error" || message.kind === "invalid" ? "alert" : "status"} className="font-semibold">{message.message}</p>}
    <button type="button" disabled={pending} onClick={running ? stop : () => void start()} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
      {pending ? "Checking in..." : running ? "Stop camera" : message ? "Scan another ticket" : "Start camera"}
    </button>
  </div>;
}
