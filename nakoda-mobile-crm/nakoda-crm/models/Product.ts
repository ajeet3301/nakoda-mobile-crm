import mongoose, { Document, Schema } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  sku: string;
  category: 'power_charging' | 'audio' | 'protection' | 'oem' | 'accessories';
  subcategory: string;
  description: string;
  images: string[];
  retailPrice: number;
  wholesalePrice: number;
  oemPrice: number | null;
  currency: string;
  moq: number; // Minimum Order Quantity
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  tags: string[];
  specs: Record<string, string>;
  createdBy: string;
  updatedBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: ['power_charging', 'audio', 'protection', 'oem', 'accessories'],
      required: true,
    },
    subcategory: { type: String, default: '' },
    description: { type: String, default: '' },
    images: [{ type: String }],
    retailPrice: { type: Number, required: true, min: 0 },
    wholesalePrice: { type: Number, required: true, min: 0 },
    oemPrice: { type: Number, default: null },
    currency: { type: String, default: 'INR' },
    moq: { type: Number, default: 1 },
    stock: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    tags: [{ type: String }],
    specs: { type: Map, of: String, default: {} },
    createdBy: { type: String, default: 'admin' },
    updatedBy: { type: String, default: 'admin' },
  },
  { timestamps: true }
);

ProductSchema.index({ name: 'text', description: 'text', tags: 'text' });

export const Product =
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
