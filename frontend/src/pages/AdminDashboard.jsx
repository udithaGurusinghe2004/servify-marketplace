import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  ShieldCheck,
  Briefcase,
  DollarSign,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  PlusCircle,
  Activity,
  Calendar,
  AlertTriangle,
} from 'lucide-react';

export const AdminDashboard = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [roleFilter, setRoleFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');

  // New Category Form
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Wrench');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatPrice, setNewCatPrice] = useState('30');
  const [catCreating, setCatCreating] = useState(false);
  const [catSuccess, setCatSuccess] = useState(false);

  const fetchAdminData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers({ role: roleFilter, search: userSearch }),
      ]);
      setStats(statsRes.data?.data);
      setUsersList(usersRes.data?.data || []);
    } catch (err) {
      console.error('Failed to load admin data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [roleFilter, userSearch]);

  const handleToggleVerify = async (userId) => {
    try {
      await adminAPI.toggleVerify(userId);
      fetchAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating verification');
    }
  };

  const handleToggleStatus = async (userId) => {
    try {
      await adminAPI.toggleStatus(userId);
      fetchAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating status');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      setCatCreating(true);
      await adminAPI.createCategory({
        name: newCatName,
        icon: newCatIcon,
        description: newCatDesc,
        baseStartingPrice: Number(newCatPrice),
      });
      setCatSuccess(true);
      setNewCatName('');
      setNewCatDesc('');
      setTimeout(() => setCatSuccess(false), 3000);
      fetchAdminData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create category');
    } finally {
      setCatCreating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Admin Header */}
      <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-slate-800">
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-emerald-400">
            System Administration Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Platform Control Room</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Monitor users, verify service providers, manage categories, and oversee bookings.
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-slate-800 px-4 py-2 rounded-2xl border border-slate-700 text-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold text-slate-300">Logged in as {user?.email}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <Users className="w-4 h-4 text-emerald-600" />
            <span>Total Users</span>
          </div>
          <p className="text-2xl font-extrabold text-base-content mt-2">{stats?.users?.total || 0}</p>
          <div className="text-[11px] text-base-content/50 mt-1 flex space-x-2">
            <span>{stats?.users?.customers || 0} Customers</span>
            <span>&bull;</span>
            <span>{stats?.users?.providers || 0} Providers</span>
          </div>
        </div>

        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Verified Providers</span>
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 mt-2">{stats?.users?.verifiedProviders || 0}</p>
          <span className="text-[11px] text-base-content/50">Approved for local dispatch</span>
        </div>

        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <Briefcase className="w-4 h-4 text-emerald-600" />
            <span>Total Bookings</span>
          </div>
          <p className="text-2xl font-extrabold text-base-content mt-2">{stats?.bookings?.total || 0}</p>
          <div className="text-[11px] text-base-content/50 mt-1 flex space-x-2">
            <span>{stats?.bookings?.completed || 0} Completed</span>
            <span>&bull;</span>
            <span>{stats?.bookings?.callConfirmed || 0} Call Confirmed</span>
          </div>
        </div>

        <div className="bg-base-100 p-5 rounded-3xl border border-base-200 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-bold text-base-content/60 uppercase">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Gross Platform Volume</span>
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 mt-2">
            ${stats?.financials?.grossRevenue || 0}
          </p>
          <span className="text-[11px] text-base-content/50">
            Est. Commission: ${stats?.financials?.platformFeeEstimate || 0}
          </span>
        </div>
      </div>

      {/* Main Grid: User Management & Category Creator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User Management Table (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-base-200">
              <h3 className="font-bold text-lg text-base-content flex items-center space-x-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <span>User Management & Verification</span>
              </h3>

              <div className="flex items-center space-x-2">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="select select-xs select-bordered rounded-lg"
                >
                  <option value="all">All Roles</option>
                  <option value="provider">Providers</option>
                  <option value="customer">Customers</option>
                  <option value="admin">Admins</option>
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-base-content/40" />
                  <input
                    type="text"
                    placeholder="Search name/email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="input input-xs input-bordered pl-8 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto mt-4">
              <table className="table table-sm w-full text-xs">
                <thead>
                  <tr className="text-base-content/70">
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Verified</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u._id} className="hover">
                      <td>
                        <div className="flex items-center space-x-2.5">
                          <div className="avatar">
                            <div className="w-8 h-8 rounded-full overflow-hidden">
                              <img
                                src={
                                  u.avatar ||
                                  `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=059669&color=fff`
                                }
                                alt={u.name}
                              />
                            </div>
                          </div>
                          <div>
                            <span className="font-bold text-base-content block">{u.name}</span>
                            <span className="text-[10px] text-base-content/50 block">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge badge-sm uppercase text-[10px] font-bold ${
                            u.role === 'admin'
                              ? 'badge-primary text-white'
                              : u.role === 'provider'
                              ? 'badge-accent text-white'
                              : 'badge-ghost'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge badge-xs ${
                            u.isActive ? 'badge-success text-white' : 'badge-error text-white'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td>
                        {u.role === 'provider' ? (
                          <button
                            onClick={() => handleToggleVerify(u._id)}
                            className={`btn btn-xs rounded-lg ${
                              u.isVerified ? 'btn-success text-white' : 'btn-outline border-slate-300'
                            }`}
                            title="Click to toggle verification"
                          >
                            {u.isVerified ? 'Verified' : 'Pending'}
                          </button>
                        ) : (
                          <span className="text-base-content/40">&mdash;</span>
                        )}
                      </td>
                      <td>
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleStatus(u._id)}
                            className={`btn btn-xs rounded-lg ${
                              u.isActive ? 'btn-ghost text-error' : 'btn-ghost text-success'
                            }`}
                          >
                            {u.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Add Category Form */}
        <div className="space-y-4">
          <div className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-base-content flex items-center space-x-2">
              <PlusCircle className="w-4 h-4 text-emerald-600" />
              <span>Add Service Category</span>
            </h3>

            {catSuccess && (
              <div className="alert alert-success text-xs py-2 rounded-xl text-white">
                <CheckCircle2 className="w-4 h-4" />
                <span>New category added successfully!</span>
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-base-content/80 block mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pest Control & Sanitation"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="input input-sm input-bordered w-full rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-base-content/80 block mb-1">Icon Key</label>
                  <select
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    className="select select-sm select-bordered w-full rounded-xl text-xs"
                  >
                    <option value="Wrench">Wrench</option>
                    <option value="Zap">Zap (Electric)</option>
                    <option value="Hammer">Hammer (Wood)</option>
                    <option value="AirVent">AirVent (HVAC)</option>
                    <option value="Sparkles">Sparkles (Clean)</option>
                    <option value="Paintbrush">Paintbrush</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-base-content/80 block mb-1">Base Price ($)</label>
                  <input
                    type="number"
                    min="10"
                    value={newCatPrice}
                    onChange={(e) => setNewCatPrice(e.target.value)}
                    className="input input-sm input-bordered w-full rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-base-content/80 block mb-1">Description *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Service description and scope..."
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="textarea textarea-sm textarea-bordered w-full rounded-xl text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={catCreating}
                className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-xl border-none text-xs"
              >
                {catCreating ? 'Adding...' : 'Save Category'}
              </button>
            </form>
          </div>

          {/* Recent Platform Bookings Feed */}
          <div className="bg-base-100 rounded-3xl p-6 border border-base-200 shadow-sm space-y-3">
            <h4 className="font-bold text-sm text-base-content flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Recent Activity Feed</span>
            </h4>
            <div className="space-y-3 text-xs">
              {stats?.recentBookings?.map((b) => (
                <div key={b._id} className="p-3 bg-base-200/50 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-base-content">{b.serviceName}</span>
                    <span className="badge badge-xs badge-ghost uppercase">{b.status}</span>
                  </div>
                  <div className="text-[11px] text-base-content/60 flex justify-between">
                    <span>
                      {b.customer?.name} &rarr; {b.provider?.name}
                    </span>
                    <span>${b.finalPrice || b.estimatedPrice}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
