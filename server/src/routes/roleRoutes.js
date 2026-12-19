import express from 'express';
import Role from '../models/Role.js';
import Admin from '../models/Admin.js';
import { requireAdmin, requireSuperAdmin } from '../middleware/auth.js';

const router = express.Router();

// All routes require authenticated Admin
router.use(requireAdmin, requireSuperAdmin);

// GET all roles
router.get('/', async (req, res) => {
  try {
    const roles = await Role.find().sort({ createdAt: -1 });
    return res.json({ success: true, data: roles });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load roles' });
  }
});

// POST create role
router.post('/', async (req, res) => {
  try {
    const { name, description, permissions } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Role name is required' });
    }
    const existing = await Role.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Role with this name already exists' });
    }
    const role = await Role.create({
      name: name.trim(),
      description: description?.trim() || '',
      permissions: {
        view: permissions?.view !== false,
        create: Boolean(permissions?.create),
        edit: Boolean(permissions?.edit),
        delete: Boolean(permissions?.delete),
      },
    });
    return res.status(201).json({ success: true, message: 'Role created', data: role });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create role' });
  }
});

// PUT update role
router.put('/:id', async (req, res) => {
  try {
    const { name, description, permissions } = req.body;
    const role = await Role.findByIdAndUpdate(
      req.params.id,
      {
        ...(name ? { name: name.trim() } : {}),
        description: description?.trim() || '',
        permissions: {
          view: permissions?.view !== false,
          create: Boolean(permissions?.create),
          edit: Boolean(permissions?.edit),
          delete: Boolean(permissions?.delete),
        },
      },
      { new: true }
    );
    if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
    return res.json({ success: true, message: 'Role updated', data: role });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update role' });
  }
});

// DELETE role
router.delete('/:id', async (req, res) => {
  try {
    const role = await Role.findByIdAndDelete(req.params.id);
    if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
    await Admin.updateMany({ customRole: role._id }, { $set: { customRole: null } });
    return res.json({ success: true, message: 'Role deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete role' });
  }
});

// GET all users
router.get('/users', async (req, res) => {
  try {
    const users = await Admin.find().select('-passwordHash').populate('customRole').sort({ createdAt: -1 });
    return res.json({ success: true, data: users });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load users' });
  }
});

// POST create user (password set by Admin)
router.post('/users', async (req, res) => {
  try {
    const { name, email, password, customRole } = req.body;
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Email and password (min 6 chars) are required' });
    }
    const existing = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }
    const passwordHash = await Admin.hashPassword(password);
    const user = await Admin.create({
      name: name?.trim() || email.split('@')[0],
      email: email.toLowerCase().trim(),
      passwordHash,
      role: 'STAFF',
      customRole: customRole || null,
      isActive: true,
    });
    const populated = await Admin.findById(user._id).select('-passwordHash').populate('customRole');
    return res.status(201).json({ success: true, message: 'User created', data: populated });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create user' });
  }
});

// PUT change user password (only by Admin)
router.put('/users/:id/password', async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    const passwordHash = await Admin.hashPassword(password);
    const user = await Admin.findByIdAndUpdate(req.params.id, { passwordHash }, { new: true }).select('-passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, message: 'Password updated by Admin' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update password' });
  }
});

// PUT change user role
router.put('/users/:id/role', async (req, res) => {
  try {
    const { customRole } = req.body;
    const user = await Admin.findByIdAndUpdate(
      req.params.id,
      { customRole: customRole || null },
      { new: true }
    )
      .select('-passwordHash')
      .populate('customRole');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, message: 'User role updated', data: user });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update user role' });
  }
});

// DELETE user
router.delete('/users/:id', async (req, res) => {
  try {
    if (String(req.admin._id) === String(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own Admin account' });
    }
    const user = await Admin.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    return res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

export default router;
