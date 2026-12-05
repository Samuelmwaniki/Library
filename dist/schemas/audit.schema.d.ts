import { HydratedDocument, Types } from 'mongoose';
export type AuditDocument = HydratedDocument<AuditEntry>;
export declare class AuditEntry {
    userId?: Types.ObjectId;
    action: string;
    metadata: string;
    ipAddress: string;
}
export declare const AuditSchema: import("mongoose").Schema<AuditEntry, import("mongoose").Model<AuditEntry, any, any, any, import("mongoose").Document<unknown, any, AuditEntry, any, {}> & AuditEntry & {
    _id: Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, AuditEntry, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<AuditEntry>, {}, import("mongoose").ResolveSchemaOptions<import("mongoose").DefaultSchemaOptions>> & import("mongoose").FlatRecord<AuditEntry> & {
    _id: Types.ObjectId;
} & {
    __v: number;
}>;
