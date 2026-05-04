import mongoose, { Document, Schema } from 'mongoose';

// ---- Staff Model ----
export interface IStaff extends Document {
  staffId: string; // 'sales_1', 'sales_2', 'sales_3', 'admin'
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'sales_1' | 'sales_2' | 'sales_3';
  desk: 'power_charging' | 'audio_protection' | 'oem_key_accounts' | 'admin' | null;
  isActive: boolean;
  lastLoginAt: Date | null;
  avatar: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const StaffSchema = new Schema<IStaff>(
  {
    staffId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['admin', 'sales_1', 'sales_2', 'sales_3'],
      required: true,
    },
    desk: {
      type: String,
      enum: ['power_charging', 'audio_protection', 'oem_key_accounts', 'admin', null],
      default: null,
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    avatar: { type: String, default: null },
  },
  { timestamps: true }
);

export const Staff =
  mongoose.models.Staff || mongoose.model<IStaff>('Staff', StaffSchema);

// ---- CRM Opportunity Model ----
export interface IOpportunity extends Document {
  customerId: string;
  phoneNumber: string;
  title: string;
  value: number;
  currency: string;
  stage: 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
  assignedTo: string;
  desk: string;
  products: { productId: string; name: string; quantity: number; price: number }[];
  notes: string;
  expectedCloseDate: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const OpportunitySchema = new Schema<IOpportunity>(
  {
    customerId: { type: String, required: true, index: true },
    phoneNumber: { type: String, required: true },
    title: { type: String, required: true },
    value: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    stage: {
      type: String,
      enum: ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'],
      default: 'lead',
    },
    assignedTo: { type: String, required: true },
    desk: { type: String, required: true },
    products: [
      {
        productId: String,
        name: String,
        quantity: Number,
        price: Number,
      },
    ],
    notes: { type: String, default: '' },
    expectedCloseDate: { type: Date, default: null },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Opportunity =
  mongoose.models.Opportunity ||
  mongoose.model<IOpportunity>('Opportunity', OpportunitySchema);

// ---- Admin OTP Model ----
export interface IOTP extends Document {
  email: string;
  otp: string;
  expiresAt: Date;
  used: boolean;
}

const OTPSchema = new Schema<IOTP>({
  email: { type: String, required: true },
  otp: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  used: { type: Boolean, default: false },
});

OTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OTP = mongoose.models.OTP || mongoose.model<IOTP>('OTP', OTPSchema);
