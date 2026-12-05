import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AuditDocument = HydratedDocument<AuditEntry>;

@Schema({ timestamps: true, collection: 'audit_entries' })
export class AuditEntry {
  @Prop({ type: Types.ObjectId, ref: 'User', default: null }) userId?: Types.ObjectId;
  @Prop({ required: true, index: true }) action!: string;
  @Prop({ default: '' }) metadata!: string;
  @Prop({ default: '' }) ipAddress!: string;
}

export const AuditSchema = SchemaFactory.createForClass(AuditEntry);
AuditSchema.index({ action: 1, createdAt: -1 });
