import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

const JWT_SECRET = process.env.JWT_SECRET || 'focsera-secret-key-production-financial-system-2026';

export function signToken(admin) {
  return jwt.sign(
    {
      id: admin._id,
      email: admin.email,
      role: admin.role || 'ADMIN',
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export async function requireAdmin(req, res, next) {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in as Focsera Admin.',
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    const admin = await Admin.findById(decoded.id).select('-passwordHash').populate('customRole');
    if (!admin || admin.isActive === false) {
      return res.status(401).json({
        success: false,
        message: 'Account not found or deactivated.',
      });
    }

    // Resolve permissions: ADMIN has full access; custom roles use their assigned permissions
    const isSuperAdmin = admin.role === 'ADMIN';
    const perms = isSuperAdmin
      ? { view: true, create: true, edit: true, delete: true }
      : admin.customRole?.permissions || { view: true, create: false, edit: false, delete: false };

    if (!isSuperAdmin && !req.originalUrl.startsWith('/api/auth')) {
      const method = req.method.toUpperCase();
      if (method === 'GET' && !perms.view) {
        return res.status(403).json({ success: false, message: 'Permission denied: View access required.' });
      }
      if (method === 'POST' && !perms.create) {
        return res.status(403).json({ success: false, message: 'Permission denied: Create/Record access required.' });
      }
      if ((method === 'PUT' || method === 'PATCH') && !perms.edit) {
        return res.status(403).json({ success: false, message: 'Permission denied: Edit access required.' });
      }
      if (method === 'DELETE' && !perms.delete) {
        return res.status(403).json({ success: false, message: 'Permission denied: Delete access required.' });
      }
    }

    req.admin = admin;
    req.permissions = perms;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.',
    });
  }
}

export function requireSuperAdmin(req, res, next) {
  if (!req.admin || req.admin.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Only the Admin can manage roles, users, and passwords.',
    });
  }
  next();
}

