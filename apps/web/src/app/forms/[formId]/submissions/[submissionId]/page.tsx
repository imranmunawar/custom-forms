'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DynamicFormRenderer } from '@/components/runtime/DynamicFormRenderer';
import { FormVersionSchema } from '@wurqi/shared';
import { apiFetch } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';

interface SubmissionRow {
  id: string;
  formVersionId: string;
  status: string;
  values: Record<string, unknown>;
}

export default function SubmissionDetailPage({
  params,
}: {
  params: { formId: string; submissionId: string };
}) {
  const [schema, setSchema] = useState<FormVersionSchema | null>(null);
  const [submission, setSubmission] = useState<SubmissionRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const row = await apiFetch<SubmissionRow>(`/submissions/${params.submissionId}`);
        const runtime = await apiFetch<{ schema: FormVersionSchema }>(`/runtime/versions/${row.formVersionId}`);
        setSubmission(row);
        setSchema(runtime.schema);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to load submission');
      }
    })();
  }, [params.submissionId]);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Card padding="md">
          <p className="text-sm text-red-600">{error}</p>
        </Card>
      </div>
    );
  }

  if (!schema || !submission) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <Spinner label="Loading submission…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href={`/forms/${params.formId}/run`} className="text-sm font-medium text-brand-600 hover:underline">
        ← Back to form
      </Link>
      <p className="mt-4 text-sm text-slate-500">
        Submission {submission.id} · {submission.status}. Calculated values are the ones stored for this form version.
      </p>
      <div className="mt-6">
        <DynamicFormRenderer schema={schema} initialValues={submission.values} readOnly />
      </div>
    </div>
  );
}
