import { HydratedDocument, Types } from 'mongoose';
export type SessionDocument = HydratedDocument<Session>;
export declare class Session {
    userId: Types.ObjectId;
    refreshTokenHash: string;
    expiresAt: Date;
    revokedAt?: Date;
    replacedByHash?: string;
    userAgent: string;
    ipAddress: string;
    createdAt?: Date;
}
export declare const SessionSchema: import("mongoose").Schema<Session, import("mongoose").Model<Session, any, any, any, import("mongoose").Document<unknown, any, Session, any, {}> & Session & {
    _id: Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Session, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<Session>, {}, import("mongoose").ResolveSchemaOptions<import("mongoose").DefaultSchemaOptions>> & import("mongoose").FlatRecord<Session> & {
    _id: Types.ObjectId;
} & {
    __v: number;
}>;
