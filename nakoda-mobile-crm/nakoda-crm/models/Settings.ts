import mongoose, { Document, Schema } from 'mongoose';

export interface ISettings extends Document {
  key: string;
  value: string;
  label: string;
  category: 'whatsapp' | 'ai' | 'routing' | 'general';
  updatedBy: string;
  updatedAt: Date;
}

const SettingsSchema = new Schema<ISettings>(
  {
    key:       { type: String, required: true, unique: true },
    value:     { type: String, default: '' },
    label:     { type: String, default: '' },
    category:  { type: String, enum: ['whatsapp', 'ai', 'routing', 'general'], default: 'general' },
    updatedBy: { type: String, default: 'system' },
  },
  { timestamps: true }
);

export const Settings =
  mongoose.models.Settings || mongoose.model<ISettings>('Settings', SettingsSchema);

// Default settings seed
export const DEFAULT_SETTINGS = [
  { key: 'bot_greeting',        label: 'Bot Greeting Message',        category: 'ai',       value: 'Hello! 👋 Welcome to Nakoda Mobile / VZOT. I\'m your AI assistant. How can I help you today?' },
  { key: 'catalog_url',         label: 'Product Catalog PDF URL',     category: 'whatsapp', value: '' },
  { key: 'handoff_threshold',   label: 'Handoff Score Threshold',     category: 'routing',  value: '60' },
  { key: 'bot_active_default',  label: 'Bot Active by Default',       category: 'ai',       value: 'true' },
  { key: 'faq_keywords',        label: 'FAQ Trigger Keywords',        category: 'ai',       value: 'delivery,return,hours,location,payment,time,address,when,where' },
  { key: 'oem_route_keywords',  label: 'OEM Routing Keywords',        category: 'routing',  value: 'oem,private label,custom,branding,distributor,bulk,large quantity,500,1000' },
  { key: 'welcome_delay_ms',    label: 'Welcome Message Delay (ms)',  category: 'general',  value: '1000' },
  { key: 'max_ai_retries',      label: 'Max AI Retry Attempts',       category: 'ai',       value: '2' },
];
