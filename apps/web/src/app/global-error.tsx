'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const cacheHint = error.message.includes("Cannot find module './");

  return (
    <html lang="en-GB">
      <body style={{ fontFamily: 'system-ui, sans-serif', margin: 0, background: '#f1f5f9', color: '#0f172a' }}>
        <div
          style={{
            maxWidth: '28rem',
            margin: '4rem auto',
            padding: '1.5rem',
            background: '#fff',
            borderRadius: '0.75rem',
            border: '1px solid #e2e8f0',
          }}
        >
          <h1 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Something went wrong</h1>
          <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', lineHeight: 1.5 }}>
            {cacheHint
              ? 'The dev build cache is out of date. Run npm run dev:demo:clean from the repo root, then reload.'
              : error.message}
          </p>
          <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                border: '1px solid #e2e8f0',
                background: '#fff',
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                background: '#2563eb',
                color: '#fff',
                textDecoration: 'none',
                fontSize: '0.875rem',
              }}
            >
              Home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}