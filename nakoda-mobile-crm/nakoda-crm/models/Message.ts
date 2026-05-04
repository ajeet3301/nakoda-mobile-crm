import mongoose, { Document, Schema } from 'mongoose';

export interface IMessage extends Document {
  whatsappMessageId: string;
  phoneNumber: string;
  direction: 'inbound' | 'outbound';
  sender: 'customer' | 'bot' | 'sales_1' | 'sales_2' | 'sales_3' | 'admin';
  senderName: string;
  text: string;
  mediaId?: string;
  mediaType?: string;
  mediaUrl?: string;
  isRead: boolean;
  timestamp: Date;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    whatsappMessageId: { type: String, required: true, unique: true, index: true },
    phoneNumber: { type: String, required: true, index: true },
    direction: { type: String, enum: ['inbound', 'outbound'], required: true },
    sender: {
      type: String,
      enum: ['customer', 'bot', 'sales_1', 'sales_2', 'sales_3', 'admin'],
      required: true,
    },
    senderName: { type: String, default: '' },
    text: { type: String, default: '' },
    mediaId: { type: String },
    mediaType: { type: String },
    mediaUrl: { type: String },
    isRead: { type: Boolean, default: false },
    timestamp: { type: Date, required: true },
  },
  { timestamps: true }
);

export const Message =
  mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema);

// --- Conversation thread state ---

export interface IConversation extends Document {
  phoneNumber: string;
  botActive: boolean;
  assignedTo: string | null;
  assignedDesk: string | null;
  unreadCount: number;
  lastActivity: Date;
  stage: string;
  aiContext: { role: 'user' | 'assistant'; content: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    phoneNumber: { type: String, required: true, unique: true, index: true },
    botActive: { type: Boolean, default: true },
    assignedTo: { type: String, default: null },
    assignedDesk: { type: String, default: null },
    unreadCount: { type: Number, default: 0 },
    lastActivity: { type: Date, default: Date.now },
    stage: { type: String, default: 'greeting' },
    aiContext: [
      {
        role: { type: String, enum: ['user', 'assistant'] },
        content: { type: String },
      },
    ],
  },
  { timestamps: true }
);

export const Conversation =
  mongoose.models.Conversation ||
  mongoose.model<IConversation>('Conversation', ConversationSchema);
