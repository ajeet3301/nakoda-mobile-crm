import mongoose, { Document, Schema } from 'mongoose';

export interface ICustomer extends Document {
  phoneNumber: string;
  whatsappName: string;
  ownerName: string | null;
  shopName: string | null;
  city: string | null;
  productInterest: string | null;
  quantity: string | null;
  isOEM: boolean | null;
  brandName: string | null;
  hasArtwork: boolean | null;
  dealerType: 'retail' | 'wholesale' | 'distributor' | 'key_account' | null;
  qualificationScore: number;
  leadTemperature: 'hot' | 'warm' | 'cold';
  assignedDesk: 'power_charging' | 'audio_protection' | 'oem_key_accounts' | null;
  assignedStaff: string | null;
  status: 'new' | 'ai_qualifying' | 'pending_handoff' | 'active' | 'closed' | 'lost';
  isHandedOff: boolean;
  handoffAt: Date | null;
  handoffSummary: string | null;
  notes: string;
  tags: string[];
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
  catalogSent: boolean;
  totalOrders: number;
  totalRevenue: number;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    phoneNumber: { type: String, required: true, unique: true, index: true },
    whatsappName: { type: String, default: 'Unknown' },
    ownerName: { type: String, default: null },
    shopName: { type: String, default: null },
    city: { type: String, default: null },
    productInterest: { type: String, default: null },
    quantity: { type: String, default: null },
    isOEM: { type: Boolean, default: null },
    brandName: { type: String, default: null },
    hasArtwork: { type: Boolean, default: null },
    dealerType: {
      type: String,
      enum: ['retail', 'wholesale', 'distributor', 'key_account', null],
      default: null,
    },
    qualificationScore: { type: Number, default: 0, min: 0, max: 100 },
    leadTemperature: {
      type: String,
      enum: ['hot', 'warm', 'cold'],
      default: 'cold',
    },
    assignedDesk: {
      type: String,
      enum: ['power_charging', 'audio_protection', 'oem_key_accounts', null],
      default: null,
    },
    assignedStaff: { type: String, default: null },
    status: {
      type: String,
      enum: ['new', 'ai_qualifying', 'pending_handoff', 'active', 'closed', 'lost'],
      default: 'new',
    },
    isHandedOff: { type: Boolean, default: false },
    handoffAt: { type: Date, default: null },
    handoffSummary: { type: String, default: null },
    notes: { type: String, default: '' },
    tags: [{ type: String }],
    lastMessageAt: { type: Date, default: Date.now },
    catalogSent: { type: Boolean, default: false },
    totalOrders: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Compute lead temperature from score
CustomerSchema.pre('save', function (next) {
  if (this.qualificationScore >= 70) this.leadTemperature = 'hot';
  else if (this.qualificationScore >= 40) this.leadTemperature = 'warm';
  else this.leadTemperature = 'cold';
  next();
});

export const Customer =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', CustomerSchema);
