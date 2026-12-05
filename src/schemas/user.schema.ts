import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true }) displayName!: string;
  @Prop({ required: true, unique: true, lowercase: true, trim: true }) email!: string;
  @Prop({ required: true, select: false }) passwordHash!: string;
  @Prop({ default: '' }) bio!: string;
  @Prop({ default: false }) emailVerified!: boolean;
  @Prop({ type: [String], enum: ['READER', 'AUTHOR', 'REVIEWER', 'ADMIN'], default: ['READER'] }) roles!: string[];
  @Prop({ type: [String], default: [] }) permissions!: string[];
  @Prop({ select: false, default: null }) verificationTokenHash?: string;
  @Prop({ select: false, default: null }) verificationExpiresAt?: Date;
  @Prop({ select: false, default: null }) passwordResetTokenHash?: string;
  @Prop({ select: false, default: null }) passwordResetExpiresAt?: Date;
  @Prop({ default: null }) lockedUntil?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
