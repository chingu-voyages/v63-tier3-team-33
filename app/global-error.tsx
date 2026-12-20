"use client";

import ErrorPage from "./error";
import "./globals.css";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <head><title>Something went wrong · EventPlanner</title></head>
      <body className="min-h-screen flex flex-col">
        <ErrorPage error={error} retry={retry} />
      </body>
    </html>
  );
}
