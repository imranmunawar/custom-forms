'use client';

import { useEffect, useState } from 'react';
import { DynamicFormRenderer } from '@/components/runtime/DynamicFormRenderer';
import { FormVersionSchema } from '@wurqi/shared';
import { apiFetch } from '@/lib/api';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
export default function RunFormPage({ params }: { params: { formId: string } }) {
  const [schema, setSchema] = useState<FormVersionSchema | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ schema: FormVersionSchema }>(`/runtime/forms/${params.formId}`);
        setSchema(res.schema);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to load form');
      }
    })();
  }, [params.formId]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Card padding="md">
          <p className="text-sm text-red-600">{error}</p>
          <Link
            href="/forms"
            className="mt-4 inline-flex rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            Back to forms
          </Link>
        </Card>
      </div>
    );
  }

  if (!schema) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Spinner label="Loading form…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/forms" className="text-sm font-medium text-brand-600 hover:underline">
        ← All forms
      </Link>
      {savedId ? (
        <div
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          role="status"
        >
          Submission saved successfully.{' '}
          <Link href={`/forms/${params.formId}/submissions/${savedId}`} className="font-semibold underline">
            View submission
          </Link>
        </div>
      ) : null}
      <div className="mt-6">
        <DynamicFormRenderer
          schema={schema}
          onSubmit={async (values) => {
            const res = await apiFetch<{ id: string }>('/submissions', {
              method: 'POST',
              body: JSON.stringify({
                formVersionId: schema.versionId,
                values,
              }),
            });
            setSavedId(res.id);
          }}
        />
      </div>
    </div>
  );
}