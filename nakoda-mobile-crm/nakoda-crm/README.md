# 🏆 Nakoda Mobile — WhatsApp AI Sales CRM

A full-stack **WhatsApp AI Sales + CRM + Staff Portal** for **Nakoda Mobile / VZOT** — India's wholesale mobile accessories brand.

Built with **Next.js 14 (App Router)**, deployed on **Vercel**, using **MongoDB Atlas**, **OpenAI GPT-4o**, and **Meta WhatsApp Cloud API**.

---

## ✨ Features

### 🤖 AI Sales Bot
- Automatically greets and qualifies WhatsApp leads
- Collects: Name, Shop, City, Product Interest, Quantity, OEM status
- Sends product catalog PDF via WhatsApp
- Routes leads to correct sales desk based on product type
- Hybrid mode: bot answers FAQs even after human handoff

### 📋 CRM Portals
| Portal | URL | Access |
|--------|-----|--------|
| Admin Dashboard | `/admin` | OTP email login |
| Manjur (Power & Charging) | `/sales/sales_1` | Password login |
| Sapna (Audio & Protection) | `/sales/sales_2` | Password login |
| Anju (OEM & Key Accounts) | `/sales/sales_3` | Password login |

### 🎯 Lead Management
- Real-time lead inbox with unread badge counts
- Hot 🔥 / Warm 🌡️ / Cold ❄️ temperature scoring
- Full WhatsApp chat timeline in-portal
- One-click status updates

### 📦 Product Management (Admin)
- Add/edit/delete products with pricing
- Retail, Wholesale & OEM price tiers
- Featured product toggles
- Stock tracking
- Category filtering

### 📈 Analytics
- Daily lead & message volume charts
- Conversion funnel visualization
- Desk performance breakdown
- City and product interest distribution
- OEM vs brand split

---

## 🚀 Quick Start

### 1. Clone & install

```bash
git clone https://github.com/yourname/nakoda-mobile-crm
cd nakoda-mobile-crm
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
# Fill in all values in .env.local
```

Required variables:
- `MONGODB_URI` — MongoDB Atlas connection string
- `OPENAI_API_KEY` — OpenAI API key (GPT-4o access required)
- `WHATSAPP_PHONE_NUMBER_ID` — From Meta Developer Console
- `WHATSAPP_ACCESS_TOKEN` — Permanent token from Meta
- `WHATSAPP_VERIFY_TOKEN` — Any secret string you choose
- `JWT_SECRET` — Any long random string
- `SMTP_USER` + `SMTP_PASS` — Gmail App Password for admin OTP

### 3. Seed database

```bash
npx ts-node scripts/seed.ts
```

This creates staff accounts + sample products + default settings.

### 4. Run locally

```bash
npm run dev
# App runs on http://localhost:3000
```

### 5. Expose webhook for testing

```bash
# Using cloudflare tunnel:
cloudflared tunnel --url http://localhost:3000

# Set webhook in Meta Developer Console:
# https://YOUR_TUNNEL_URL/api/webhook
```

---

## 🌐 Vercel Deployment

### Connect to GitHub

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your GitHub repo
4. Framework: **Next.js** (auto-detected)
5. Add all environment variables in Vercel dashboard

### Set environment variables in Vercel

Go to: Project → Settings → Environment Variables

Add all variables from `.env.example`.

### Deploy

```bash
# Vercel auto-deploys on git push, or manually:
vercel --prod
```

### Meta Webhook

After deploying, set your permanent webhook URL in Meta Developer Console:
```
https://your-app.vercel.app/api/webhook
```

---

## 🗂️ Project Structure

```
nakoda-mobile-crm/
├── app/
│   ├── api/
│   │   ├── webhook/          # WhatsApp webhook (GET verify + POST messages)
│   │   ├── auth/             # Login, OTP, logout
│   │   ├── leads/            # Customer/lead CRUD
│   │   ├── send-message/     # Portal → WhatsApp reply
│   │   ├── products/         # Product catalog CRUD
│   │   ├── staff/            # Staff management
│   │   ├── analytics/        # Dashboard analytics
│   │   ├── settings/         # App settings
│   │   ├── opportunities/    # CRM pipeline
│   │   └── catalog/          # Catalog URL management
│   ├── admin/
│   │   ├── page.tsx          # Main admin dashboard
│   │   ├── analytics/        # Charts and analytics
│   │   └── settings/         # App configuration
│   ├── sales/
│   │   └── [staffId]/
│   │       ├── page.tsx      # Chat inbox (main sales view)
│   │       ├── leads/        # Lead card grid
│   │       └── products/     # Product catalog (read-only)
│   ├── login/                # Unified login page
│   ├── layout.tsx            # Root layout
│   └── globals.css           # Nakoda theme + Tailwind
├── lib/
│   ├── db.ts                 # MongoDB connection
│   ├── auth.ts               # JWT, bcrypt helpers
│   ├── ai-sales.ts           # OpenAI qualification engine
│   └── whatsapp.ts           # Meta Cloud API client
├── models/
│   ├── Customer.ts           # Lead/customer schema
│   ├── Message.ts            # Chat message + conversation state
│   ├── Product.ts            # Product catalog schema
│   ├── Staff.ts              # Staff + CRM opportunity schemas
│   └── Settings.ts           # App config schema
├── middleware.ts             # Route protection + role guards
├── scripts/
│   └── seed.ts               # Database seed script
└── public/
    └── catalogs/             # Upload catalog PDF here
```

---

## 🔀 Lead Routing Logic

| Trigger | Desk | Staff |
|---------|------|-------|
| Chargers, cables, power banks, adapters | Power & Charging | **Manjur** (`sales_1`) |
| Earphones, speakers, screen guards, cases | Audio & Protection | **Sapna** (`sales_2`) |
| OEM, private label, custom branding, distributors, bulk >500 | OEM & Key Accounts | **Anju** (`sales_3`) |

---

## 🔐 Default Credentials (change before go-live!)

| Role | Login | Default Password |
|------|-------|-----------------|
| Admin | `admin@nakodamobile.in` | OTP via email |
| Manjur | Select `sales_1` | `Sales1@2024` |
| Sapna | Select `sales_2` | `Sales2@2024` |
| Anju | Select `sales_3` | `Sales3@2024` |

---

## 🔒 Security Checklist

- [ ] Rotate all default passwords after first login
- [ ] Set `JWT_SECRET` to a long random string
- [ ] Set `WHATSAPP_VERIFY_TOKEN` to a unique value
- [ ] Whitelist your Vercel IP on MongoDB Atlas
- [ ] Enable Gmail App Password (not your main password)
- [ ] Never commit `.env.local` to git

---

## 📱 Meta WhatsApp Setup

1. Create a Meta Developer App at [developers.facebook.com](https://developers.facebook.com)
2. Add the WhatsApp product
3. Create a Business Account and phone number
4. Copy `Phone Number ID` → `WHATSAPP_PHONE_NUMBER_ID`
5. Generate a **System User** permanent token → `WHATSAPP_ACCESS_TOKEN`
6. Set webhook URL: `https://your-domain/api/webhook`
7. Verify token: same as `WHATSAPP_VERIFY_TOKEN`
8. Subscribe to: `messages` webhook field

---

## 🤝 Sales Team Contacts

| Staff | Portal | Desk |
|-------|--------|------|
| Manjur | `/sales/sales_1` | ⚡ Power & Charging |
| Sapna | `/sales/sales_2` | 🎧 Audio & Protection |
| Anju | `/sales/sales_3` | 🏆 OEM & Key Accounts |

---

*Built for Nakoda Mobile / VZOT — Wholesale Mobile Accessories*
