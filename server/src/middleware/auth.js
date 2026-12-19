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

    // Resolve permissions: ADMIN has full access; custom roles use their assigned per-tab permissions
    const isSuperAdmin = admin.role === 'ADMIN';
    const perms = isSuperAdmin ? null : admin.customRole?.permissions || {};

    if (!isSuperAdmin && !req.originalUrl.startsWith('/api/auth')) {
      const url = req.originalUrl.toLowerCase();
      let moduleKey = null;
      if (url.startsWith('/api/clients')) moduleKey = 'clients';
      else if (url.startsWith('/api/projects')) moduleKey = 'projects';
      else if (url.startsWith('/api/followups')) moduleKey = 'followups';
      else if (url.startsWith('/api/todos')) moduleKey = 'todos';
      else if (url.startsWith('/api/services')) moduleKey = 'services';
      else if (url.startsWith('/api/quotations')) moduleKey = 'quotations';
      else if (url.startsWith('/api/invoices')) moduleKey = 'invoices';
      else if (url.startsWith('/api/payments')) moduleKey = 'payments';
      else if (url.startsWith('/api/expenses')) moduleKey = 'expenses';
      else if (url.startsWith('/api/ledger')) moduleKey = 'ledger';
      else if (url.startsWith('/api/transactions')) moduleKey = 'transactions';
      else if (url.startsWith('/api/reports')) moduleKey = 'reports';
      else if (url.startsWith('/api/audits')) moduleKey = 'audits';
      else if (url.startsWith('/api/company') || url.startsWith('/api/divisions')) moduleKey = 'settings';

      if (moduleKey) {
        const modPerms = perms[moduleKey] || {};
        const method = req.method.toUpperCase();
        if (method === 'GET' && !modPerms.view) {
          return res.status(403).json({ success: false, message: `Permission denied: View access required for ${moduleKey}.` });
        }
        if (method === 'POST' && !modPerms.create) {
          return res.status(403).json({ success: false, message: `Permission denied: Create/Record access required for ${moduleKey}.` });
        }
        if ((method === 'PUT' || method === 'PATCH') && !modPerms.edit) {
          return res.status(403).json({ success: false, message: `Permission denied: Edit access required for ${moduleKey}.` });
        }
        if (method === 'DELETE' && !modPerms.delete) {
          return res.status(403).json({ success: false, message: `Permission denied: Delete access required for ${moduleKey}.` });
        }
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

