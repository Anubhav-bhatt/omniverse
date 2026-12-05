"use client";

/**
 * Last-resort boundary for errors in the root layout itself. It replaces the whole document,
 * so the locale, dictionaries and styles may be unavailable: the text is intentionally a
 * static English fallback (documented exception to the no-hardcoded-strings rule).
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" style={{ colorScheme: "light dark" }}>
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          padding: "4rem 1.5rem",
          maxWidth: "40rem",
          margin: "0 auto",
        }}
      >
        <h1>Something went wrong</h1>
        <p>An unexpected error occurred. Please try again.</p>
        <button type="button" onClick={retry}>
          Try again
        </button>
      </body>
    </html>
  );
}
