/**
 * Seeds demo tenant fields and a budget form aligned with the PRD example.
 * Run: npm run seed:dummy -w @wurqi/api
 */
import { DataSource, IsNull } from 'typeorm';
import { CustomFieldEntity } from '../entities/custom-field.entity';
import { CustomFieldOptionEntity } from '../entities/custom-field-option.entity';
import { CustomFormEntity } from '../entities/custom-form.entity';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { CustomFormSectionEntity } from '../entities/custom-form-section.entity';
import { CustomFormFieldEntity } from '../entities/custom-form-field.entity';
import { CustomFormulaEntity } from '../entities/custom-formula.entity';

export const DEMO_TENANT_ID = '00000000-0000-4000-8000-000000000010';
export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';

async function main() {
  const ds = new DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: Number(process.env.DATABASE_PORT ?? 5432),
    username: process.env.DATABASE_USER ?? 'postgres',
    password: process.env.DATABASE_PASSWORD ?? 'postgres',
    database: process.env.DATABASE_NAME ?? 'wurqi_custom_forms',
    entities: [
      CustomFieldEntity,
      CustomFieldOptionEntity,
      CustomFormEntity,
      CustomFormVersionEntity,
      CustomFormSectionEntity,
      CustomFormFieldEntity,
      CustomFormulaEntity,
    ],
    synchronize: process.env.TYPEORM_SYNC === 'true',
  });

  await ds.initialize();

  const fieldRepo = ds.getRepository(CustomFieldEntity);
  const formRepo = ds.getRepository(CustomFormEntity);
  const versionRepo = ds.getRepository(CustomFormVersionEntity);

  const existing = await formRepo.findOne({ where: { slug: 'project-budget', tenantId: DEMO_TENANT_ID } });
  if (existing) {
    console.log('Dummy data already present (form project-budget).');
    console.log('Form ID:', existing.id);
    if (existing.activeVersionId) console.log('Published version ID:', existing.activeVersionId);
    await ds.destroy();
    return;
  }

  const defineField = async (partial: Partial<CustomFieldEntity> & Pick<CustomFieldEntity, 'fieldKey' | 'fieldType' | 'label'>) => {
    const scopeTenant = partial.ownership === 'system' ? null : DEMO_TENANT_ID;
    let row = await fieldRepo.findOne({
      where: {
        fieldKey: partial.fieldKey,
        tenantId: scopeTenant === null ? IsNull() : scopeTenant,
        ownership: partial.ownership ?? 'tenant',
      },
    });
    if (!row) {
      row = await fieldRepo.save(
        fieldRepo.create({
          tenantId: scopeTenant,
          ownership: partial.ownership ?? 'tenant',
          status: 'active',
          config: {},
          isProtected: partial.ownership === 'system',
          description: partial.description ?? null,
          helpText: partial.helpText ?? null,
          ...partial,
        }),
      );
    }
    return row;
  };

  const developmentHours = await defineField({
    fieldKey: 'Development_Hours',
    fieldType: 'number',
    label: 'Development hours',
    helpText: 'Estimated build hours',
  });
  const hourlyRate = await defineField({
    fieldKey: 'Hourly_Rate',
    fieldType: 'currency',
    label: 'Hourly rate',
  });
  const additionalCost = await defineField({
    fieldKey: 'Additional_Cost',
    fieldType: 'currency',
    label: 'Additional cost',
  });
  const totalBudget = await defineField({
    fieldKey: 'total_budget',
    fieldType: 'calculated_number',
    label: 'Total budget',
  });
  const projectName = await defineField({
    fieldKey: 'project_name',
    fieldType: 'text',
    label: 'Project name',
  });
  const department = await defineField({
    fieldKey: 'department',
    fieldType: 'dropdown',
    label: 'Department',
  });
  await ds.getRepository(CustomFieldOptionEntity).save([
    { fieldId: department.id, value: 'engineering', label: 'Engineering', sortOrder: 0 },
    { fieldId: department.id, value: 'operations', label: 'Operations', sortOrder: 1 },
  ]);
  await defineField({
    fieldKey: 'system_priority',
    fieldType: 'rating',
    label: 'Priority',
  });
  await defineField({
    ownership: 'system',
    fieldKey: 'work_item_reference',
    fieldType: 'work_item',
    label: 'Work item reference',
  });

  const form = await formRepo.save(
    formRepo.create({
      tenantId: DEMO_TENANT_ID,
      ownership: 'tenant',
      slug: 'project-budget',
      status: 'active',
    }),
  );

  const settings = {
    name: 'Project budget',
    description: 'Capture development effort and calculate total budget (PRD demo).',
    submitButtonLabel: 'Submit budget',
    allowSaveDraft: true,
    successMessage: 'Budget submitted successfully.',
  };

  const formulaExpression = '(Development_Hours * Hourly_Rate) + Additional_Cost';

  const buildVersion = async (versionNumber: number, status: 'draft' | 'published') => {
    const version = await versionRepo.save(
      versionRepo.create({
        formId: form.id,
        versionNumber,
        status,
        settings,
        publishedAt: status === 'published' ? new Date() : null,
        publishedBy: status === 'published' ? DEMO_USER_ID : null,
      }),
    );

    const sectionMeta = await ds.getRepository(CustomFormSectionEntity).save({
      versionId: version.id,
      title: 'Project details',
      description: 'Basic information',
      sortOrder: 0,
      layout: { columns: 2 },
    });
    const sectionCalc = await ds.getRepository(CustomFormSectionEntity).save({
      versionId: version.id,
      title: 'Budget',
      description: 'Hours, rates and calculated total',
      sortOrder: 1,
      layout: { columns: 3 },
    });

    const placements: {
      field: CustomFieldEntity;
      sectionId: string;
      sortOrder: number;
      col: number;
      required?: boolean;
      readOnly?: boolean;
    }[] = [
      { field: projectName, sectionId: sectionMeta.id, sortOrder: 0, col: 0, required: true },
      { field: department, sectionId: sectionMeta.id, sortOrder: 1, col: 1, required: true },
      {
        field: await fieldRepo.findOneByOrFail({ fieldKey: 'system_priority', tenantId: DEMO_TENANT_ID }),
        sectionId: sectionMeta.id,
        sortOrder: 2,
        col: 0,
      },
      { field: developmentHours, sectionId: sectionCalc.id, sortOrder: 0, col: 0, required: true },
      { field: hourlyRate, sectionId: sectionCalc.id, sortOrder: 1, col: 1, required: true },
      { field: additionalCost, sectionId: sectionCalc.id, sortOrder: 2, col: 2 },
      { field: totalBudget, sectionId: sectionCalc.id, sortOrder: 3, col: 0, readOnly: true },
    ];

    for (const p of placements) {
      const placement = await ds.getRepository(CustomFormFieldEntity).save({
        versionId: version.id,
        sectionId: p.sectionId,
        fieldId: p.field.id,
        sortOrder: p.sortOrder,
        columnIndex: p.col,
        columnSpan: 1,
        placementConfig: { required: p.required, readOnly: p.readOnly, defaultValue: p.field.fieldKey === 'Development_Hours' ? 120 : p.field.fieldKey === 'Hourly_Rate' ? 50 : p.field.fieldKey === 'Additional_Cost' ? 500 : undefined },
      });

      if (p.field.fieldKey === 'total_budget') {
        await ds.getRepository(CustomFormulaEntity).save({
          formFieldId: placement.id,
          expression: formulaExpression,
          parsedAst: {},
          dependencies: ['Development_Hours', 'Hourly_Rate', 'Additional_Cost'],
          outputType: 'number',
          precision: 2,
        });
      }
    }

    return version;
  };

  const published = await buildVersion(1, 'published');
  await buildVersion(2, 'draft');
  await formRepo.update(form.id, { activeVersionId: published.id });

  console.log('Dummy data seeded.');
  console.log('Tenant ID:', DEMO_TENANT_ID);
  console.log('Form ID:', form.id);
  console.log('Published version ID:', published.id);
  console.log('Open builder: http://localhost:3000/forms/' + form.id + '/builder');
  console.log('Sample runtime values: Development_Hours=120, Hourly_Rate=50, Additional_Cost=500 => total_budget=6500');

  await ds.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});