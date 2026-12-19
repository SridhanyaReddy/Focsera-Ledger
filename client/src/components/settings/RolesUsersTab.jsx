import React, { useState, useEffect } from 'react';
import { Shield, UserPlus, KeyRound, Trash2, Plus, Pencil } from 'lucide-react';
import api from '../../api';
import Modal from '../common/Modal';
import { useToast } from '../../context/ToastContext';

const PERMISSION_TABS = [
  { key: 'clients', label: 'Clients' },
  { key: 'projects', label: 'Projects' },
  { key: 'followups', label: 'Follow-ups & Meetings' },
  { key: 'todos', label: 'To-Do List' },
  { key: 'services', label: 'Services' },
  { key: 'quotations', label: 'Quotations' },
  { key: 'invoices', label: 'Invoices' },
  { key: 'payments', label: 'Payments & Receipts' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'ledger', label: 'Client Ledger' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'reports', label: 'Financial Reports' },
  { key: 'audits', label: 'System Audits' },
  { key: 'settings', label: 'Settings' },
];

const buildDefaultPermissions = () => {
  const perms = {};
  PERMISSION_TABS.forEach((t) => {
    perms[t.key] = { view: false, create: false, edit: false, delete: false };
  });
  return perms;
};

export default function RolesUsersTab() {
  const { success, error } = useToast();
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Role modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    permissions: buildDefaultPermissions(),
  });

  // User modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    customRole: '',
  });

  // Password modal
  const [pwModalUser, setPwModalUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [rRes, uRes] = await Promise.all([api.get('/roles'), api.get('/roles/users')]);
      if (rRes.data.success) setRoles(rRes.data.data);
      if (uRes.data.success) setUsers(uRes.data.data);
    } catch (err) {
      error('Failed to load roles & users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!roleForm.name.trim()) return error('Role name is required');
    try {
      const res = editingRole
        ? await api.put(`/roles/${editingRole._id}`, roleForm)
        : await api.post('/roles', roleForm);
      if (res.data.success) {
        success(editingRole ? 'Role updated' : 'Role created');
        setRoleModalOpen(false);
        setEditingRole(null);
        setRoleForm({
          name: '',
          description: '',
          permissions: buildDefaultPermissions(),
        });
        fetchAll();
      }
    } catch (err) {
      error(err.response?.data?.message || 'Failed to save role');
    }
  };

  const handleDeleteRole = async (id) => {
    if (!window.confirm('Delete this role?')) return;
    try {
      await api.delete(`/roles/${id}`);
      success('Role deleted');
      fetchAll();
    } catch (err) {
      error('Failed to delete role');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!userForm.email || !userForm.password || userForm.password.length < 6) {
      return error('Email and password (min 6 chars) are required');
    }
    try {
      const res = await api.post('/roles/users', userForm);
      if (res.data.success) {
        success('User created');
        setUserModalOpen(false);
        setUserForm({ name: '', email: '', password: '', customRole: '' });
        fetchAll();
      }
    } catch (err) {
      error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleChangeUserRole = async (userId, customRole) => {
    try {
      await api.put(`/roles/users/${userId}/role`, { customRole });
      success('User role updated');
      fetchAll();
    } catch (err) {
      error('Failed to update user role');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      return error('Password must be at least 6 characters');
    }
    try {
      await api.put(`/roles/users/${pwModalUser._id}/password`, { password: newPassword });
      success('Password updated by Admin');
      setPwModalUser(null);
      setNewPassword('');
    } catch (err) {
      error(err.response?.data?.message || 'Failed to update password');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await api.delete(`/roles/users/${id}`);
      success('User deleted');
      fetchAll();
    } catch (err) {
      error('Failed to delete user');
    }
  };

  const summarizePermissions = (perms) => {
    if (!perms) return 'No permissions';
    const enabledTabs = PERMISSION_TABS.filter((t) => {
      const p = perms[t.key];
      return p && (p.view || p.create || p.edit || p.delete);
    });
    if (enabledTabs.length === 0) return 'No permissions';
    return enabledTabs.map((t) => t.label).join(', ');
  };

  if (loading) {
    return <div className="p-6 text-xs text-[#697586]">Loading roles & users...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Roles Section */}
      <div className="bg-white rounded-xl border border-[#EAEEF4] shadow-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-[#182333] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#52799D]" /> Roles & Permissions
            </h3>
            <p className="text-xs text-[#697586] mt-0.5">
              Define per-tab permissions (View, Create / Record, Edit, Delete) for each role.
            </p>
          </div>
          <button
            onClick={() => {
              setEditingRole(null);
              setRoleForm({
                name: '',
                description: '',
                permissions: buildDefaultPermissions(),
              });
              setRoleModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#52799D] hover:bg-[#233D5B] text-white text-xs font-medium rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> New Role
          </button>
        </div>

        <div className="divide-y divide-[#EAEEF4]">
          {roles.length === 0 ? (
            <p className="text-xs text-[#697586] py-4">No custom roles created yet.</p>
          ) : (
            roles.map((r) => (
              <div key={r._id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#182333]">{r.name}</div>
                  <div className="text-[11px] text-[#697586] mt-0.5">
                    Access: {summarizePermissions(r.permissions)}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingRole(r);
                      const merged = buildDefaultPermissions();
                      PERMISSION_TABS.forEach((t) => {
                        if (r.permissions?.[t.key]) {
                          merged[t.key] = {
                            view: Boolean(r.permissions[t.key].view),
                            create: Boolean(r.permissions[t.key].create),
                            edit: Boolean(r.permissions[t.key].edit),
                            delete: Boolean(r.permissions[t.key].delete),
                          };
                        }
                      });
                      setRoleForm({
                        name: r.name,
                        description: r.description || '',
                        permissions: merged,
                      });
                      setRoleModalOpen(true);
                    }}
                    className="p-1.5 text-[#697586] hover:text-[#2F5597] rounded"
                    title="Edit role"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteRole(r._id)}
                    className="p-1.5 text-[#697586] hover:text-[#B84B4B] rounded"
                    title="Delete role"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Users Section */}
      <div className="bg-white rounded-xl border border-[#EAEEF4] shadow-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-[#182333] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#52799D]" /> Users & Passwords
            </h3>
            <p className="text-xs text-[#697586] mt-0.5">
              Create user accounts, assign roles, and set or change passwords.
            </p>
          </div>
          <button
            onClick={() => setUserModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#52799D] hover:bg-[#233D5B] text-white text-xs font-medium rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add User
          </button>
        </div>

        <div className="divide-y divide-[#EAEEF4]">
          {users.map((u) => (
            <div key={u._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#182333]">
                  {u.name} {u.role === 'ADMIN' && <span className="text-[10px] px-1.5 py-0.5 bg-[#EEF2F8] text-[#2F5597] rounded ml-1">ADMIN</span>}
                </div>
                <div className="text-[11px] text-[#697586]">{u.email}</div>
              </div>
              <div className="flex items-center gap-2">
                {u.role !== 'ADMIN' && (
                  <select
                    value={u.customRole?._id || ''}
                    onChange={(e) => handleChangeUserRole(u._id, e.target.value)}
                    className="px-2 py-1 border border-[#D4DEE9] rounded text-xs text-[#182333]"
                  >
                    <option value="">No Role (Restricted)</option>
                    {roles.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  onClick={() => {
                    setPwModalUser(u);
                    setNewPassword('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D4DEE9] rounded text-xs text-[#182333] hover:bg-[#F4F7FA]"
                  title="Change password"
                >
                  <KeyRound className="w-3 h-3" /> Password
                </button>
                {u.role !== 'ADMIN' && (
                  <button
                    onClick={() => handleDeleteUser(u._id)}
                    className="p-1.5 text-[#697586] hover:text-[#B84B4B] rounded"
                    title="Delete user"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Modal with Per-Tab Permission Matrix */}
      <Modal
        isOpen={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? 'Edit Role' : 'Create Role'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveRole} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#182333] mb-1">Role Name *</label>
            <input
              type="text"
              value={roleForm.name}
              onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
              placeholder="e.g. Accountant, Manager"
              className="w-full px-3 py-2 border border-[#D4DEE9] rounded-lg text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#182333] mb-2">Tab Permissions</label>
            <div className="max-h-72 overflow-y-auto border border-[#EAEEF4] rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-[#F4F7FA] text-[#697586] sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 font-semibold">Tab</th>
                    <th className="text-center px-2 py-2 font-semibold">View</th>
                    <th className="text-center px-2 py-2 font-semibold">Create / Record</th>
                    <th className="text-center px-2 py-2 font-semibold">Edit</th>
                    <th className="text-center px-2 py-2 font-semibold">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEEF4]">
                  {PERMISSION_TABS.map((tab) => {
                    const tabPerms = roleForm.permissions[tab.key] || {
                      view: false,
                      create: false,
                      edit: false,
                      delete: false,
                    };
                    return (
                      <tr key={tab.key} className="hover:bg-[#F9FBFD]">
                        <td className="px-3 py-2 font-medium text-[#182333]">{tab.label}</td>
                        {['view', 'create', 'edit', 'delete'].map((action) => (
                          <td key={action} className="text-center px-2 py-2">
                            <input
                              type="checkbox"
                              checked={Boolean(tabPerms[action])}
                              onChange={(e) =>
                                setRoleForm({
                                  ...roleForm,
                                  permissions: {
                                    ...roleForm.permissions,
                                    [tab.key]: {
                                      ...tabPerms,
                                      [action]: e.target.checked,
                                    },
                                  },
                                })
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRoleModalOpen(false)} className="px-3 py-2 text-xs text-[#697586]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-[#52799D] text-white text-xs font-medium rounded-lg">
              Save Role
            </button>
          </div>
        </form>
      </Modal>

      {/* Create User Modal */}
      <Modal isOpen={userModalOpen} onClose={() => setUserModalOpen(false)} title="Create User" maxWidth="max-w-md">
        <form onSubmit={handleCreateUser} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#182333] mb-1">Name</label>
            <input
              type="text"
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-[#D4DEE9] rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#182333] mb-1">Email *</label>
            <input
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              className="w-full px-3 py-2 border border-[#D4DEE9] rounded-lg text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#182333] mb-1">Password (set by Admin) *</label>
            <input
              type="password"
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              className="w-full px-3 py-2 border border-[#D4DEE9] rounded-lg text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#182333] mb-1">Assign Role</label>
            <select
              value={userForm.customRole}
              onChange={(e) => setUserForm({ ...userForm, customRole: e.target.value })}
              className="w-full px-3 py-2 border border-[#D4DEE9] rounded-lg text-xs"
            >
              <option value="">No Role (Restricted)</option>
              {roles.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setUserModalOpen(false)} className="px-3 py-2 text-xs text-[#697586]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-[#52799D] text-white text-xs font-medium rounded-lg">
              Create User
            </button>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={Boolean(pwModalUser)}
        onClose={() => setPwModalUser(null)}
        title={`Change Password — ${pwModalUser?.email || ''}`}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleChangePassword} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#182333] mb-1">New Password *</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full px-3 py-2 border border-[#D4DEE9] rounded-lg text-xs"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPwModalUser(null)} className="px-3 py-2 text-xs text-[#697586]">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 bg-[#52799D] text-white text-xs font-medium rounded-lg">
              Update Password
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
