/**
 * Seed script — run with:
 *   npx ts-node scripts/seed.ts
 * or
 *   node -r dotenv/config -r ts-node/register scripts/seed.ts
 *
 * Make sure MONGODB_URI is in your .env.local before running.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const MONGODB_URI = process.env.MONGODB_URI || '';
if (!MONGODB_URI) throw new Error('MONGODB_URI not set in environment');

// ── Inline schema definitions (avoids Next.js module issues) ─────────────────
const StaffSchema = new mongoose.Schema({
  staffId: { type: String, required: true, unique: true },
  name: String, email: String, passwordHash: String,
  role: String, desk: String, isActive: { type: Boolean, default: true },
  lastLoginAt: Date,
}, { timestamps: true });

const ProductSchema = new mongoose.Schema({
  name: String, sku: { type: String, unique: true }, category: String,
  subcategory: String, description: String, images: [String],
  retailPrice: Number, wholesalePrice: Number, oemPrice: Number,
  currency: { type: String, default: 'INR' }, moq: Number, stock: Number,
  isActive: { type: Boolean, default: true }, isFeatured: Boolean,
  tags: [String], specs: { type: Map, of: String },
  createdBy: String, updatedBy: String,
}, { timestamps: true });

const SettingsSchema = new mongoose.Schema({
  key: { type: String, unique: true }, value: String,
  label: String, category: String, updatedBy: String,
}, { timestamps: true });

const Staff   = mongoose.models.Staff    || mongoose.model('Staff',    StaffSchema);
const Product = mongoose.models.Product  || mongoose.model('Product',  ProductSchema);
const Settings = mongoose.models.Settings || mongoose.model('Settings', SettingsSchema);

// ── Data ──────────────────────────────────────────────────────────────────────
async function seedStaff() {
  const existing = await Staff.countDocuments();
  if (existing > 0) { console.log('[Seed] Staff already seeded — skipping'); return; }

  const members = [
    { staffId: 'admin',   name: 'Nakoda Admin', email: process.env.ADMIN_EMAIL || 'admin@nakodamobile.in', role: 'admin',   desk: 'admin',            password: 'Admin@2024!' },
    { staffId: 'sales_1', name: 'Manjur',       email: 'manjur@nakodamobile.in',   role: 'sales_1', desk: 'power_charging',   password: process.env.SALES_1_PASSWORD || 'Sales1@2024' },
    { staffId: 'sales_2', name: 'Sapna',        email: 'sapna@nakodamobile.in',    role: 'sales_2', desk: 'audio_protection', password: process.env.SALES_2_PASSWORD || 'Sales2@2024' },
    { staffId: 'sales_3', name: 'Anju',         email: 'anju@nakodamobile.in',     role: 'sales_3', desk: 'oem_key_accounts', password: process.env.SALES_3_PASSWORD || 'Sales3@2024' },
  ];

  for (const m of members) {
    const passwordHash = await bcrypt.hash(m.password, 12);
    await Staff.create({ staffId: m.staffId, name: m.name, email: m.email, passwordHash, role: m.role, desk: m.desk });
    console.log(`[Seed] Created staff: ${m.name} (${m.staffId})`);
  }
}

async function seedProducts() {
  const existing = await Product.countDocuments();
  if (existing > 0) { console.log('[Seed] Products already seeded — skipping'); return; }

  const products = [
    // Power & Charging
    { name: '20W USB-C Fast Charger', sku: 'NM-CHG-20W-001', category: 'power_charging', subcategory: 'Wall Charger', description: 'Compact 20W PD fast charger for iPhone and Android', retailPrice: 599, wholesalePrice: 320, moq: 50, stock: 500, isFeatured: true, tags: ['charger', 'type-c', 'fast-charge', '20w', 'pd'] },
    { name: '65W GaN 3-Port Charger',  sku: 'NM-CHG-65W-002', category: 'power_charging', subcategory: 'Wall Charger', description: '65W GaN charger with 2x USB-C and 1x USB-A', retailPrice: 1499, wholesalePrice: 850, oemPrice: 720, moq: 30, stock: 200, isFeatured: true, tags: ['gan', 'charger', '65w', 'multi-port', 'type-c'] },
    { name: '1.5m Braided Type-C Cable', sku: 'NM-CBL-TC-003', category: 'power_charging', subcategory: 'Cable', description: 'Nylon braided USB-C to USB-C cable, 100W PD', retailPrice: 299, wholesalePrice: 150, moq: 100, stock: 1000, tags: ['cable', 'type-c', 'braided', 'pd-100w'] },
    { name: '10000mAh Power Bank',    sku: 'NM-PB-10K-004', category: 'power_charging', subcategory: 'Power Bank', description: 'Slim 10000mAh power bank with 22.5W fast charge', retailPrice: 1299, wholesalePrice: 750, moq: 25, stock: 300, isFeatured: true, tags: ['power-bank', '10000mah', 'fast-charge'] },
    { name: 'Wireless Charging Pad 15W', sku: 'NM-WC-15W-005', category: 'power_charging', subcategory: 'Wireless Charger', description: '15W Qi2 wireless charger, compatible with all Qi devices', retailPrice: 799, wholesalePrice: 450, moq: 50, stock: 150, tags: ['wireless', 'charger', 'qi2', '15w'] },

    // Audio
    { name: 'TWS Earbuds Pro',         sku: 'NM-AUD-TWS-010', category: 'audio', subcategory: 'Earbuds', description: 'True wireless earbuds with ANC, 30hr battery', retailPrice: 1999, wholesalePrice: 1100, oemPrice: 950, moq: 20, stock: 200, isFeatured: true, tags: ['earbuds', 'tws', 'anc', 'wireless'] },
    { name: 'Wired Earphones 3.5mm',   sku: 'NM-AUD-WRD-011', category: 'audio', subcategory: 'Earphones', description: 'In-ear earphones with mic, flat cable, 3.5mm jack', retailPrice: 299, wholesalePrice: 150, moq: 100, stock: 800, tags: ['earphones', 'wired', '3.5mm', 'mic'] },
    { name: 'Bluetooth Speaker 10W',   sku: 'NM-AUD-SPK-012', category: 'audio', subcategory: 'Speaker', description: 'Portable Bluetooth 5.3 speaker, IPX5, 12hr playback', retailPrice: 1599, wholesalePrice: 900, moq: 15, stock: 100, tags: ['speaker', 'bluetooth', 'portable', 'ipx5'] },

    // Protection
    { name: 'Tempered Glass (Universal)', sku: 'NM-PRO-TG-020', category: 'protection', subcategory: 'Screen Guard', description: '9H tempered glass screen protector, anti-fingerprint', retailPrice: 149, wholesalePrice: 60, moq: 200, stock: 2000, tags: ['tempered-glass', 'screen-guard', '9h'] },
    { name: 'Silicone Back Cover',     sku: 'NM-PRO-SIL-021', category: 'protection', subcategory: 'Back Cover', description: 'Soft silicone back cover, shock absorbing', retailPrice: 199, wholesalePrice: 90, moq: 100, stock: 1500, tags: ['cover', 'silicone', 'case', 'shockproof'] },
    { name: 'Clear Hard Case',         sku: 'NM-PRO-CLR-022', category: 'protection', subcategory: 'Case', description: 'Crystal clear hard PC case, yellowing resistant', retailPrice: 249, wholesalePrice: 110, moq: 100, stock: 1200, tags: ['case', 'clear', 'hard', 'transparent'] },
    { name: 'Wallet Flip Cover',       sku: 'NM-PRO-WLT-023', category: 'protection', subcategory: 'Flip Cover', description: 'PU leather flip cover with card slots', retailPrice: 499, wholesalePrice: 250, moq: 50, stock: 600, isFeatured: true, tags: ['flip-cover', 'wallet', 'leather', 'card-slot'] },

    // OEM
    { name: 'OEM Charger Bundle (Custom Logo)', sku: 'NM-OEM-CHG-030', category: 'oem', subcategory: 'OEM Charging', description: 'Custom branded charger + cable set. Min 500 units. Logo on box + product.', retailPrice: 0, wholesalePrice: 280, oemPrice: 220, moq: 500, stock: 0, tags: ['oem', 'custom', 'logo', 'charger', 'bundle'] },
    { name: 'OEM TWS Earbuds (White Label)', sku: 'NM-OEM-TWS-031', category: 'oem', subcategory: 'OEM Audio', description: 'White label TWS earbuds. Custom color, box, branding available. Min 300 units.', retailPrice: 0, wholesalePrice: 0, oemPrice: 850, moq: 300, stock: 0, tags: ['oem', 'tws', 'earbuds', 'white-label', 'custom'] },
  ];

  for (const p of products) {
    await Product.create({ ...p, currency: 'INR', images: [], specs: {}, createdBy: 'seed', updatedBy: 'seed', isActive: true });
    console.log(`[Seed] Created product: ${p.name}`);
  }
}

async function seedSettings() {
  const existing = await Settings.countDocuments();
  if (existing > 0) { console.log('[Seed] Settings already seeded — skipping'); return; }

  const defaults = [
    { key: 'bot_greeting',       label: 'Bot Greeting Message',    category: 'ai',       value: "Hello! 👋 Welcome to *Nakoda Mobile / VZOT* — India's premium wholesale mobile accessories. I'm your AI assistant.\n\nHow can I help you today?" },
    { key: 'catalog_url',        label: 'Product Catalog PDF URL', category: 'whatsapp', value: process.env.CATALOG_PDF_URL || '' },
    { key: 'handoff_threshold',  label: 'Handoff Score Threshold', category: 'routing',  value: '60' },
    { key: 'bot_active_default', label: 'Bot Active by Default',   category: 'ai',       value: 'true' },
    { key: 'faq_keywords',       label: 'FAQ Trigger Keywords',    category: 'ai',       value: 'delivery,return,hours,location,payment,time,address,when,where' },
    { key: 'oem_route_keywords', label: 'OEM Routing Keywords',    category: 'routing',  value: 'oem,private label,custom,branding,distributor,bulk,500,1000' },
    { key: 'welcome_delay_ms',   label: 'Welcome Message Delay',   category: 'general',  value: '1000' },
    { key: 'max_ai_retries',     label: 'Max AI Retry Attempts',   category: 'ai',       value: '2' },
  ];

  for (const s of defaults) {
    await Settings.create({ ...s, updatedBy: 'seed' });
    console.log(`[Seed] Created setting: ${s.key}`);
  }
}

async function main() {
  console.log('🌱 Starting Nakoda CRM seed...');
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  await seedStaff();
  await seedProducts();
  await seedSettings();

  console.log('\n✅ Seed complete!');
  console.log('\n📋 Login credentials:');
  console.log('   Admin : admin@nakodamobile.in  → OTP login via email');
  console.log('   Manjur: sales_1  → ' + (process.env.SALES_1_PASSWORD || 'Sales1@2024'));
  console.log('   Sapna : sales_2  → ' + (process.env.SALES_2_PASSWORD || 'Sales2@2024'));
  console.log('   Anju  : sales_3  → ' + (process.env.SALES_3_PASSWORD || 'Sales3@2024'));
  console.log('\n⚠️  Change default passwords before going live!');

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
