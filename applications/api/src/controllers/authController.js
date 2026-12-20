import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Op, fn, col, where as seqWhere } from 'sequelize';
import { User } from '../models/index.js';

function getAccessSecret() {
  return process.env.JWT_SECRET || 'stokmaterial_secret_key_super_aman_2026';
}

function getRefreshSecret() {
  return process.env.JWT_REFRESH_SECRET || `${getAccessSecret()}_refresh`;
}

function signTokens(user) {
  const payload = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    name: user.name,
  };
  const accessToken = jwt.sign(payload, getAccessSecret(), {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '7d',
  });
  const refreshToken = jwt.sign({ id: user.id, type: 'refresh' }, getRefreshSecret(), {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
  return { accessToken, refreshToken };
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email || null,
    role: user.role,
  };
}

export const login = async (req, res, next) => {
  try {
    const rawIdentifier = req.body.email || req.body.username || req.body.identifier;
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email/username dan password wajib diisi.',
      });
    }

    const identifier = String(rawIdentifier).trim();
    const lowered = identifier.toLowerCase();

    const user = await User.findOne({
      where: {
        [Op.or]: [
          seqWhere(fn('LOWER', col('email')), lowered),
          seqWhere(fn('LOWER', col('username')), lowered),
        ],
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email/username atau password salah.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Akun ini dinonaktifkan. Hubungi admin.',
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email/username atau password salah.',
      });
    }

    const { accessToken, refreshToken } = signTokens(user);

    res.json({
      success: true,
      message: `Selamat datang, ${user.name}!`,
      data: {
        token: accessToken,
        accessToken,
        refreshToken,
        tokens: {
          accessToken,
          refreshToken,
        },
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const register = async (req, res, next) => {
  try {
    const { name, username, email, password, role } = req.body;
    const normalizedUsername = String(username || (email ? String(email).split('@')[0] : '')).trim().toLowerCase();
    const normalizedEmail = String(email || `${normalizedUsername}@stokmaterial.local`).trim().toLowerCase();

    if (!name || !normalizedUsername || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nama, username/email, dan password wajib diisi.',
      });
    }

    const existingUser = await User.findOne({
      where: {
        [Op.or]: [
          seqWhere(fn('LOWER', col('username')), normalizedUsername),
          seqWhere(fn('LOWER', col('email')), normalizedEmail),
        ],
      },
    });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah digunakan. Silakan pilih yang lain.',
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password: hashedPassword,
      role: role || 'cashier',
    });

    res.status(201).json({
      success: true,
      message: 'Pengguna baru berhasil didaftarkan.',
      data: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token wajib diisi.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(String(refreshToken), getRefreshSecret());
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Refresh token tidak valid atau telah kedaluwarsa.',
      });
    }

    const user = await User.findByPk(decoded.id);
    if (!user || user.isActive === false) {
      return res.status(401).json({
        success: false,
        message: 'Sesi tidak valid. Pengguna tidak ditemukan atau dinonaktifkan.',
      });
    }

    const tokens = signTokens(user);
    res.json({
      success: true,
      message: 'Token berhasil diperbarui.',
      data: {
        token: tokens.accessToken,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokens,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Berhasil keluar dari sesi.',
      data: null,
    });
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profil pengguna aktif.',
      data: sanitizeUser(req.user),
    });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi saat ini dan kata sandi baru wajib diisi.',
      });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi baru minimal 6 karakter.',
      });
    }
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    const ok = await bcrypt.compare(String(currentPassword), user.password);
    if (!ok) {
      return res.status(400).json({ success: false, message: 'Kata sandi saat ini tidak sesuai.' });
    }
    if (await bcrypt.compare(String(newPassword), user.password)) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.',
      });
    }
    await user.update({ password: await bcrypt.hash(String(newPassword), 10) });
    res.json({ success: true, message: 'Kata sandi berhasil diperbarui.', data: null });
  } catch (err) {
    next(err);
  }
};
