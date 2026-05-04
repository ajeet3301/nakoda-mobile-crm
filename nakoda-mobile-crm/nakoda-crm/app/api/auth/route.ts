import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { signToken, comparePassword, hashPassword } from '@/lib/auth';
import { Staff, OTP } from '@/models/Staff';
import nodemailer from 'nodemailer';
import crypto from 'crypto';

// ---- Staff seed (runs once) ----
async function seedStaffIfNeeded() {
  const count = await Staff.countDocuments();
  if (count > 0) return;

  const staffMembers = [
    {
      staffId: 'admin',
      name: 'Nakoda Admin',
      email: process.env.ADMIN_EMAIL || 'admin@nakodamobile.in',
      passwordHash: await hashPassword('admin_change_me'),
      role: 'admin' as const,
      desk: 'admin' as const,
    },
    {
      staffId: 'sales_1',
      name: 'Manjur',
      email: 'manjur@nakodamobile.in',
      passwordHash: await hashPassword(process.env.SALES_1_PASSWORD || 'sales1_2024'),
      role: 'sales_1' as const,
      desk: 'power_charging' as const,
    },
    {
      staffId: 'sales_2',
      name: 'Sapna',
      email: 'sapna@nakodamobile.in',
      passwordHash: await hashPassword(process.env.SALES_2_PASSWORD || 'sales2_2024'),
      role: 'sales_2' as const,
      desk: 'audio_protection' as const,
    },
    {
      staffId: 'sales_3',
      name: 'Anju',
      email: 'anju@nakodamobile.in',
      passwordHash: await hashPassword(process.env.SALES_3_PASSWORD || 'sales3_2024'),
      role: 'sales_3' as const,
      desk: 'oem_key_accounts' as const,
    },
  ];

  await Staff.insertMany(staffMembers);
  console.log('[Seed] Staff members created');
}

export async function POST(req: NextRequest) {
  await connectDB();
  await seedStaffIfNeeded();

  const body = await req.json();
  const { action } = body;

  switch (action) {
    case 'sales_login': {
      const { staffId, password } = body;
      const staff = await Staff.findOne({ staffId, isActive: true });
      if (!staff) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });

      const valid = await comparePassword(password, staff.passwordHash);
      if (!valid) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });

      staff.lastLoginAt = new Date();
      await staff.save();

      const token = signToken({
        userId: staff._id.toString(),
        role: staff.role,
        email: staff.email,
        name: staff.name,
      });

      const response = NextResponse.json({
        success: true,
        token,
        user: { staffId: staff.staffId, name: staff.name, role: staff.role, desk: staff.desk },
      });

      response.cookies.set('nakoda_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });

      return response;
    }

    case 'request_otp': {
      const { email } = body;
      const admin = await Staff.findOne({ email, role: 'admin' });
      if (!admin) return NextResponse.json({ error: 'Email not found' }, { status: 404 });

      const otp = crypto.randomInt(100000, 999999).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

      await OTP.create({ email, otp, expiresAt, used: false });

      // Send email
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: parseInt(process.env.SMTP_PORT || '587'),
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });

        await transporter.sendMail({
          from: `"Nakoda Mobile" <${process.env.SMTP_USER}>`,
          to: email,
          subject: 'Your Admin Login OTP - Nakoda CRM',
          html: `
            <div style="font-family: sans-serif; max-width: 400px; margin: 0 auto; padding: 20px; background: #fff8f0; border-radius: 12px;">
              <h2 style="color: #8B0000;">Nakoda Mobile CRM</h2>
              <p>Your one-time login code is:</p>
              <div style="background: #8B0000; color: white; font-size: 32px; font-weight: bold; padding: 20px; border-radius: 8px; text-align: center; letter-spacing: 8px;">
                ${otp}
              </div>
              <p style="color: #666; font-size: 13px; margin-top: 16px;">Valid for 10 minutes. Do not share this code.</p>
            </div>
          `,
        });
      } catch (err) {
        console.error('[OTP] Email failed:', err);
        // In dev, log OTP to console
        console.log(`[DEV] OTP for ${email}: ${otp}`);
      }

      return NextResponse.json({ success: true, message: 'OTP sent to your email' });
    }

    case 'verify_otp': {
      const { email, otp } = body;
      const otpRecord = await OTP.findOne({
        email,
        otp,
        used: false,
        expiresAt: { $gt: new Date() },
      });

      if (!otpRecord) return NextResponse.json({ error: 'Invalid or expired OTP' }, { status: 401 });

      otpRecord.used = true;
      await otpRecord.save();

      const admin = await Staff.findOne({ email, role: 'admin' });
      if (!admin) return NextResponse.json({ error: 'Admin not found' }, { status: 404 });

      admin.lastLoginAt = new Date();
      await admin.save();

      const token = signToken({
        userId: admin._id.toString(),
        role: 'admin',
        email: admin.email,
        name: admin.name,
      });

      const response = NextResponse.json({
        success: true,
        token,
        user: { staffId: 'admin', name: admin.name, role: 'admin', desk: 'admin' },
      });

      response.cookies.set('nakoda_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
      });

      return response;
    }

    case 'logout': {
      const response = NextResponse.json({ success: true });
      response.cookies.delete('nakoda_token');
      return response;
    }

    default:
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }
}
