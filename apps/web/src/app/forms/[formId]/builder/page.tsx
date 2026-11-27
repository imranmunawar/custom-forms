import { FormBuilder } from '@/components/builder/FormBuilder';

export default function BuilderPage({ params }: { params: { formId: string } }) {
  return <FormBuilder formId={params.formId} />;
}