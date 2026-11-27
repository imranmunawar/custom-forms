import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomFieldsModule } from './custom-fields/custom-fields.module';
import { CustomFormsModule } from './custom-forms/custom-forms.module';
import { SubmissionsModule } from './submissions/submissions.module';
import { FormulasModule } from './formulas/formulas.module';
import { RuntimeModule } from './runtime/runtime.module';
import { AuditModule } from './audit/audit.module';
import { SecurityModule } from './security/security.module';
import { MemoryModule } from './storage/memory.module';
import { isMemoryStorage } from './storage/storage-mode';

const databaseImports = isMemoryStorage()
  ? [MemoryModule]
  : [
      TypeOrmModule.forRoot({
        type: 'postgres',
        host: process.env.DATABASE_HOST ?? 'localhost',
        port: Number(process.env.DATABASE_PORT ?? 5432),
        username: process.env.DATABASE_USER ?? 'postgres',
        password: process.env.DATABASE_PASSWORD ?? 'postgres',
        database: process.env.DATABASE_NAME ?? 'wurqi_custom_forms',
        autoLoadEntities: true,
        synchronize: process.env.TYPEORM_SYNC === 'true',
        logging: process.env.TYPEORM_LOGGING === 'true',
      }),
    ];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ...databaseImports,
    SecurityModule,
    AuditModule,
    CustomFieldsModule,
    CustomFormsModule,
    FormulasModule,
    SubmissionsModule,
    RuntimeModule,
  ],
})
export class AppModule {}