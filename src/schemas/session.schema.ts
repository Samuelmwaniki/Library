import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type SessionDocument = HydratedDocument<Session>;

@Schema({ timestamps: true, collection: 'sessions' })
export class Session {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User', index: true }) userId!: Types.ObjectId;
  @Prop({ required: true, unique: true, index: true }) refreshTokenHash!: string;
  @Prop({ required: true }) expiresAt!: Date;
  @Prop({ default: null }) revokedAt?: Date;
  @Prop({ default: null }) replacedByHash?: string;
  @Prop({ default: '' }) userAgent!: string;
  @Prop({ default: '' }) ipAddress!: string;
  createdAt?: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
SessionSchema.index({ userId: 1, revokedAt: 1 });
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
