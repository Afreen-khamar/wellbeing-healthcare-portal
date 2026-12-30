import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase, getDatabaseStatus } from '../config/db';
import { AdminUserModel } from '../models/AdminUser.model';
import { hashPassword } from '../utils/auth';

dotenv.config();

/**
 * One-time CLI bootstrap script to create the single authorised administrator.
 * Usage:
 *   Set ADMIN_EMAIL, ADMIN_PASSWORD, and optional ADMIN_DISPLAY_NAME in .env
 *   Run: npm run seed:admin
 */
async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  const displayName = process.env.ADMIN_DISPLAY_NAME?.trim() || 'Admin';

  if (!email || !password) {
    console.error(
      '[seed:admin] Missing ADMIN_EMAIL or ADMIN_PASSWORD environment variables.',
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error(
      '[seed:admin] ADMIN_PASSWORD must be at least 8 characters long.',
    );
    process.exit(1);
  }

  await connectDatabase();
  if (!getDatabaseStatus().connected) {
    console.error(
      '[seed:admin] Cannot seed admin because MongoDB Atlas is not connected.',
    );
    process.exit(1);
  }

  try {
    const existing = await AdminUserModel.findOne({
      singletonKey: 'primary_admin',
    });

    if (existing) {
      console.info(
        `[seed:admin] Administrator already exists (${existing.email}). Duplicate creation blocked.`,
      );
      return;
    }

    const passwordHash = await hashPassword(password);
    const created = await AdminUserModel.create({
      singletonKey: 'primary_admin',
      email,
      displayName,
      passwordHash,
      role: 'admin',
    });

    console.info(
      `[seed:admin] Primary administrator created: ${created.email}`,
    );
  } finally {
    await disconnectDatabase();
  }
}

void seedAdmin().catch((err) => {
  console.error('[seed:admin] Failed:', err);
  process.exit(1);
});
