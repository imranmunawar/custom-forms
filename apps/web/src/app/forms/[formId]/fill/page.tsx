'use client';

import { useEffect, useState } from 'react';
import { DynamicFormRenderer } from '@/components/runtime/DynamicFormRenderer';
import { apiFetch } from '@/lib/api';
import { RuntimeFormResponse } from '@wurqi/shared';
import Link from 'next/link';
import { Spinner } from '@/components/ui/Spinner';
import { Card } from '@/components/ui/Card';
export default function FillFormPage({ params }: { params: { formId: string } }) {
  const [data, setData] = useState<RuntimeFormResponse | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<RuntimeFormResponse>(`/runtime/forms/${params.formId}`)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load form'));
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

  if (!data) {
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
      {message ? (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
          {message}
        </div>
      ) : null}
      <div className="mt-6">
        <DynamicFormRenderer
          schema={data.schema}
          initialValues={{
            Development_Hours: 120,
            Hourly_Rate: 50,
            Additional_Cost: 500,
          }}
          onSubmit={async (values) => {
            const res = await apiFetch<{ id: string }>('/submissions', {
              method: 'POST',
              body: JSON.stringify({
                formVersionId: data.schema.versionId,
                values,
              }),
            });
            setMessage(`Submission saved (${res.id}).`);
          }}
        />
      </div>
    </div>
  );
}