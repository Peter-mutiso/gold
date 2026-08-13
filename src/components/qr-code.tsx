"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Skeleton } from "@/components/ui/skeleton";

/** Renders a QR code entirely client-side (via the `qrcode` package) — no external service is called with the address. */
export function QrCode({ value, size = 176 }: { value: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, { width: size, margin: 1 })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!dataUrl) {
    return <Skeleton style={{ width: size, height: size }} className="rounded-md" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- locally-generated data: URI, not a remote image next/image would optimize
    <img
      src={dataUrl}
      alt="QR code for this deposit address"
      width={size}
      height={size}
      className="rounded-md border bg-white p-2"
    />
  );
}
