import { useEffect, useState } from 'react';
import {
  Users,
  ShieldCheck,
  AlertCircle,
  IndianRupee,
  TrendingUp,
  Download,
  Search,
  Trash2,
  Plus,
  BarChart3,
  CreditCard,
  Dumbbell,
  Image,
  Inbox,
  Tag,
  Receipt,
  QrCode,
  Globe,
  Bell,
  FileText,
  KeyRound,
  Activity,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { showErrorToast } from '../services/api';
import DashboardSidebarLayout from '../layouts/DashboardSidebarLayout';
import {
  CouponsPanel,
  RefundsPanel,
  AttendancePanel,
  WebsiteCmsPanel,
  NotificationsAndReportsPanel,
  RolesAndAuditPanel,
  AdminSecurityPanel,
} from '../components/admin/AdminExtraPanels';

const TABS = [
  { id: 'overview', label: 'Dashboard', icon: BarChart3 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'memberships', label: 'Memberships', icon: ShieldCheck },
  { id: 'plans', label: 'Plans & Coupons', icon: Tag },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'refunds', label: 'Refunds', icon: RotateCcw },
  { id: 'trainers', label: 'Trainers', icon: Dumbbell },
  { id: 'attendance', label: 'Attendance', icon: QrCode },
  { id: 'cms', label: 'Website Content', icon: Globe },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'roles', label: 'Roles & Permissions', icon: KeyRound },
  { id: 'audit', label: 'Activity Logs', icon: Activity },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'gallery', label: 'Gallery', icon: Image },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
];

const PaginationBar = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4 mt-4 border-t border-white/10 text-xs text-neutral-400">
      <span>
        Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 text-white"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 text-white"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    stats: {
      totalUsers: 0,
      activeMemberships: 0,
      expiredMemberships: 0,
      totalPayments: 0,
      totalRevenue: 0,
      monthlyRevenue: 0,
    },
    revenueChart: [],
    recentTransactions: [],
  });
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [memberships, setMemberships] = useState([]);
  const [membershipFilter, setMembershipFilter] = useState('all');
  const [membershipPage, setMembershipPage] = useState(1);
  const [membershipPagination, setMembershipPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [payments, setPayments] = useState([]);
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentPagination, setPaymentPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [plans, setPlans] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [enquiries, setEnquiries] = useState([]);

  const [newTrainer, setNewTrainer] = useState({
    name: '',
    specialty: '',
    experienceYears: 3,
    bio: '',
    imageUrl: '',
  });
  const [newGallery, setNewGallery] = useState({
    title: '',
    category: 'Strength Zone',
    imageUrl: '',
    caption: '',
  });

  const loadAnalytics = async () => {
    try {
      const { data } = await api.get('/admin/analytics/advanced');
      setAnalytics(data);
    } catch (err) {
      showErrorToast(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  useEffect(() => {
    if (tab === 'users') {
      api
        .get('/admin/users', { params: { search: userSearch, page: userPage, limit: 15 } })
        .then((r) => {
          setUsers(r.data.users || []);
          if (r.data.pagination) setUserPagination(r.data.pagination);
        })
        .catch((e) => showErrorToast(e));
    } else if (tab === 'memberships') {
      api
        .get('/admin/memberships', { params: { status: membershipFilter, page: membershipPage, limit: 15 } })
        .then((r) => {
          setMemberships(r.data.memberships || []);
          if (r.data.pagination) setMembershipPagination(r.data.pagination);
        })
        .catch((e) => showErrorToast(e));
    } else if (tab === 'payments') {
      api
        .get('/admin/payments', { params: { status: paymentFilter, page: paymentPage, limit: 15 } })
        .then((r) => {
          setPayments(r.data.payments || []);
          if (r.data.pagination) setPaymentPagination(r.data.pagination);
        })
        .catch((e) => showErrorToast(e));
    } else if (tab === 'plans') {
      api
        .get('/public/plans')
        .then((r) => setPlans(r.data.plans || []))
        .catch((e) => showErrorToast(e));
    } else if (tab === 'trainers') {
      api
        .get('/public/trainers')
        .then((r) => setTrainers(r.data.trainers || []))
        .catch((e) => showErrorToast(e));
    } else if (tab === 'gallery') {
      api
        .get('/public/gallery')
        .then((r) => setGallery(r.data.items || []))
        .catch((e) => showErrorToast(e));
    } else if (tab === 'enquiries') {
      api
        .get('/admin/enquiries')
        .then((r) => setEnquiries(r.data.enquiries || []))
        .catch((e) => showErrorToast(e));
    }
  }, [tab, userSearch, userPage, membershipFilter, membershipPage, paymentFilter, paymentPage]);

  const exportCSV = (rows, filename) => {
    if (!rows.length) return toast.error('No records to export.');
    const headers = Object.keys(rows[0]).join(',');
    const body = rows
      .map((r) =>
        Object.values(r)
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');
    const blob = new Blob([`${headers}\n${body}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleUser = async (id) => {
    try {
      const { data } = await api.patch(`/admin/users/${id}/toggle-status`);
      toast.success(data.message);
      setUsers((prev) => prev.map((u) => (u._id === id ? data.user : u)));
    } catch (err) {
      showErrorToast(err);
    }
  };

  const handleAddTrainer = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/trainers', newTrainer);
      setTrainers((prev) => [data.trainer, ...prev]);
      setNewTrainer({
        name: '',
        specialty: '',
        experienceYears: 3,
        bio: '',
        imageUrl: '',
      });
      toast.success('Trainer added!');
    } catch (err) {
      showErrorToast(err);
    }
  };

  const handleDeleteTrainer = async (id) => {
    try {
      await api.delete(`/admin/trainers/${id}`);
      setTrainers((prev) => prev.filter((t) => t._id !== id));
      toast.success('Trainer removed');
    } catch (err) {
      showErrorToast(err);
    }
  };

  const handleAddGallery = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/gallery', newGallery);
      setGallery((prev) => [data.item, ...prev]);
      setNewGallery({ title: '', category: 'Strength Zone', imageUrl: '', caption: '' });
      toast.success('Gallery item added!');
    } catch (err) {
      showErrorToast(err);
    }
  };

  const handleDeleteGallery = async (id) => {
    try {
      await api.delete(`/admin/gallery/${id}`);
      setGallery((prev) => prev.filter((g) => g._id !== id));
      toast.success('Gallery item deleted');
    } catch (err) {
      showErrorToast(err);
    }
  };

  const handleEnquiryStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/admin/enquiries/${id}`, { status });
      setEnquiries((prev) => prev.map((enq) => (enq._id === id ? data.enquiry : enq)));
      toast.success('Enquiry status updated');
    } catch (err) {
      showErrorToast(err);
    }
  };

  const { stats } = analytics;

  return (
    <DashboardSidebarLayout
      navItems={TABS}
      activeTab={tab}
      onTabChange={setTab}
      subtitle="Club Director"
    >
      <header className="pb-6 mb-8 border-b border-outline">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          ADMIN CONTROL CENTER
        </span>
        <h1 className="font-display text-4xl sm:text-5xl text-white mt-1">
          CLUB MANAGEMENT <span className="text-primary">DASHBOARD</span>
        </h1>
        <p className="text-xs text-on-surface-secondary mt-1">
          Real-time overview of memberships, Razorpay revenue, and enquiries.
        </p>
      </header>

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Users', value: stats.totalUsers, icon: Users },
              {
                label: 'Active Memberships',
                value: stats.activeMemberships,
                icon: ShieldCheck,
              },
              {
                label: 'Expired Memberships',
                value: stats.expiredMemberships,
                icon: AlertCircle,
              },
              {
                label: 'Total Payments',
                value: stats.totalPayments ?? 0,
                icon: Receipt,
              },
              {
                label: 'Total Revenue',
                value: `₹${Number(stats.totalRevenue).toLocaleString('en-IN')}`,
                icon: IndianRupee,
              },
              {
                label: 'Monthly Revenue',
                value: `₹${Number(stats.monthlyRevenue).toLocaleString('en-IN')}`,
                icon: TrendingUp,
              },
            ].map((kpi, idx) => (
              <div
                key={idx}
                className="glass-card rounded-2xl p-5 border border-white/10"
              >
                <kpi.icon className="w-5 h-5 text-[#C6FF00] mb-3" />
                <div className="font-display text-3xl text-white">
                  {loading ? '...' : kpi.value}
                </div>
                <div className="text-xs text-neutral-400 mt-1">{kpi.label}</div>
              </div>
            ))}
          </div>

          {/* Revenue Chart */}
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="font-display text-2xl text-white mb-5">
              REVENUE ANALYTICS (INR)
            </h2>
            {analytics.revenueChart.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.revenueChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                    <XAxis dataKey="month" stroke="#888" fontSize={12} />
                    <YAxis stroke="#888" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#121212',
                        borderColor: '#333',
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="revenue" fill="#C6FF00" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-neutral-400">
                Revenue chart will populate as captured Razorpay transactions are recorded.
              </p>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="font-display text-2xl text-white mb-4">RECENT TRANSACTIONS</h2>
            {analytics.recentTransactions.length === 0 ? (
              <p className="text-sm text-neutral-400">No recent transactions yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase text-neutral-400">
                      <th className="py-3 pr-4">Member</th>
                      <th className="py-3 pr-4">Plan</th>
                      <th className="py-3 pr-4">Amount</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {analytics.recentTransactions.map((tx) => (
                      <tr key={tx._id}>
                        <td className="py-3 pr-4 text-white">
                          {tx.user?.fullName || 'N/A'}
                        </td>
                        <td className="py-3 pr-4 text-neutral-300">
                          {tx.plan?.name || 'N/A'}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-[#C6FF00]">
                          ₹{Number(tx.amount).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 pr-4 uppercase text-xs">{tx.status}</td>
                        <td className="py-3 text-xs text-neutral-400">
                          {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="glass-card rounded-2xl p-6 border border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, email, mobile..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#C6FF00]"
              />
            </div>
            <button
              onClick={() =>
                exportCSV(
                  users.map((u) => ({
                    Name: u.fullName,
                    Email: u.email,
                    Mobile: u.mobile,
                    Role: u.role,
                    Active: u.isActive,
                  })),
                  'fitzone-users.csv'
                )
              }
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-[#C6FF00]" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-neutral-400">
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Mobile</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 pr-4 text-white font-medium">{u.fullName}</td>
                    <td className="py-3 pr-4 text-neutral-300">{u.email}</td>
                    <td className="py-3 pr-4 text-neutral-300">{u.mobile}</td>
                    <td className="py-3 pr-4 uppercase text-xs text-[#C6FF00]">
                      {u.role}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {u.isActive ? 'Active' : 'Inactive'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleToggleUser(u._id)}
                        className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar pagination={userPagination} onPageChange={setUserPage} />
        </div>
      )}

      {tab === 'memberships' && (
        <div className="glass-card rounded-2xl p-6 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex gap-2">
              {['all', 'active', 'expired'].map((st) => (
                <button
                  key={st}
                  onClick={() => setMembershipFilter(st)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase ${
                    membershipFilter === st
                      ? 'bg-[#C6FF00] text-[#0A0A0A]'
                      : 'bg-white/5 text-neutral-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                exportCSV(
                  memberships.map((m) => ({
                    Member: m.user?.fullName,
                    Plan: m.plan?.name,
                    Start: m.startDate,
                    Expiry: m.expiryDate,
                    Status: m.status,
                  })),
                  'fitzone-memberships.csv'
                )
              }
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-[#C6FF00]" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-neutral-400">
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 pr-4">Plan</th>
                  <th className="py-3 pr-4">Start</th>
                  <th className="py-3 pr-4">Expiry</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {memberships.map((m) => (
                  <tr key={m._id}>
                    <td className="py-3 pr-4 text-white">{m.user?.fullName}</td>
                    <td className="py-3 pr-4 text-neutral-300">{m.plan?.name}</td>
                    <td className="py-3 pr-4 text-xs text-neutral-400">
                      {new Date(m.startDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 pr-4 text-xs text-neutral-400">
                      {new Date(m.expiryDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 uppercase text-xs font-bold text-[#C6FF00]">
                      {m.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar pagination={membershipPagination} onPageChange={setMembershipPage} />
        </div>
      )}

      {tab === 'payments' && (
        <div className="glass-card rounded-2xl p-6 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex gap-2">
              {['all', 'captured', 'created', 'failed'].map((st) => (
                <button
                  key={st}
                  onClick={() => setPaymentFilter(st)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase ${
                    paymentFilter === st
                      ? 'bg-[#C6FF00] text-[#0A0A0A]'
                      : 'bg-white/5 text-neutral-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                exportCSV(
                  payments.map((p) => ({
                    Receipt: p.receiptNumber,
                    Member: p.user?.fullName,
                    Plan: p.plan?.name,
                    Amount: p.amount,
                    Status: p.status,
                  })),
                  'fitzone-payments.csv'
                )
              }
              className="px-4 py-2 rounded-xl bg-white/10 text-xs font-semibold flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-[#C6FF00]" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-neutral-400">
                  <th className="py-3 pr-4">Receipt</th>
                  <th className="py-3 pr-4">Transaction ID</th>
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 pr-4">Plan</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="py-3 pr-4 font-mono text-xs">{p.receiptNumber}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-neutral-400">
                      {p.razorpayPaymentId || '—'}
                    </td>
                    <td className="py-3 pr-4 text-white">{p.user?.fullName}</td>
                    <td className="py-3 pr-4 text-neutral-300">{p.plan?.name}</td>
                    <td className="py-3 pr-4 font-semibold text-[#C6FF00]">
                      ₹{Number(p.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 uppercase text-xs">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar pagination={paymentPagination} onPageChange={setPaymentPage} />
        </div>
      )}

      {tab === 'trainers' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddTrainer}
            className="glass-card rounded-2xl p-6 border border-white/10 space-y-3 h-fit"
          >
            <h3 className="font-display text-2xl text-white">ADD TRAINER</h3>
            <input
              required
              placeholder="Full Name"
              value={newTrainer.name}
              onChange={(e) => setNewTrainer({ ...newTrainer, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <input
              required
              placeholder="Specialty"
              value={newTrainer.specialty}
              onChange={(e) =>
                setNewTrainer({ ...newTrainer, specialty: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <input
              type="number"
              required
              placeholder="Experience (Years)"
              value={newTrainer.experienceYears}
              onChange={(e) =>
                setNewTrainer({
                  ...newTrainer,
                  experienceYears: Number(e.target.value),
                })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <input
              required
              placeholder="Image URL"
              value={newTrainer.imageUrl}
              onChange={(e) => setNewTrainer({ ...newTrainer, imageUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <textarea
              required
              rows="3"
              placeholder="Short Bio"
              value={newTrainer.bio}
              onChange={(e) => setNewTrainer({ ...newTrainer, bio: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Trainer
            </button>
          </form>

          <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
            {trainers.map((t) => (
              <div
                key={t._id}
                className="glass-card rounded-2xl p-4 border border-white/10 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={t.imageUrl}
                    alt={t.name}
                    className="w-14 h-14 rounded-xl object-cover"
                  />
                  <div>
                    <div className="font-semibold text-white text-sm">{t.name}</div>
                    <div className="text-xs text-[#C6FF00]">{t.specialty}</div>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteTrainer(t._id)}
                  className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'gallery' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddGallery}
            className="glass-card rounded-2xl p-6 border border-white/10 space-y-3 h-fit"
          >
            <h3 className="font-display text-2xl text-white">ADD GALLERY PHOTO</h3>
            <input
              required
              placeholder="Title"
              value={newGallery.title}
              onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <select
              value={newGallery.category}
              onChange={(e) =>
                setNewGallery({ ...newGallery, category: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            >
              <option value="Strength Zone">Strength Zone</option>
              <option value="Cardio Studio">Cardio Studio</option>
              <option value="Functional Arena">Functional Arena</option>
              <option value="CrossFit">CrossFit</option>
              <option value="Recovery">Recovery</option>
            </select>
            <input
              required
              placeholder="Image URL"
              value={newGallery.imageUrl}
              onChange={(e) =>
                setNewGallery({ ...newGallery, imageUrl: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <input
              placeholder="Caption"
              value={newGallery.caption}
              onChange={(e) =>
                setNewGallery({ ...newGallery, caption: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Photo
            </button>
          </form>

          <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
            {gallery.map((g) => (
              <div
                key={g._id}
                className="glass-card rounded-2xl overflow-hidden border border-white/10"
              >
                <img
                  src={g.imageUrl}
                  alt={g.title}
                  className="w-full h-40 object-cover"
                />
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white text-sm">{g.title}</div>
                    <div className="text-xs text-[#C6FF00]">{g.category}</div>
                  </div>
                  <button
                    onClick={() => handleDeleteGallery(g._id)}
                    className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'plans' && (
        <div className="space-y-8">
          <div className="grid md:grid-cols-3 gap-6">
          {plans.map((pl) => (
            <form
              key={pl._id}
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const { data } = await api.put(`/admin/plans/${pl._id}`, {
                    price: Number(pl.price),
                    description: pl.description,
                    isRecommended: Boolean(pl.isRecommended),
                    isActive: Boolean(pl.isActive),
                  });
                  setPlans((prev) => prev.map((x) => (x._id === pl._id ? data.plan : x)));
                  toast.success(`${pl.name} updated!`);
                } catch (err) {
                  showErrorToast(err);
                }
              }}
              className="glass-card rounded-2xl p-6 border border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl text-white">{pl.name}</h3>
                <span className="text-xs font-bold text-[#C6FF00]">
                  {pl.durationMonths} Mo
                </span>
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Price (INR)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={pl.price}
                  onChange={(e) =>
                    setPlans((prev) =>
                      prev.map((x) => (x._id === pl._id ? { ...x, price: e.target.value } : x))
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-400 mb-1">Description</label>
                <textarea
                  rows="3"
                  required
                  value={pl.description}
                  onChange={(e) =>
                    setPlans((prev) =>
                      prev.map((x) =>
                        x._id === pl._id ? { ...x, description: e.target.value } : x
                      )
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-neutral-300">
                <input
                  type="checkbox"
                  checked={Boolean(pl.isRecommended)}
                  onChange={(e) =>
                    setPlans((prev) =>
                      prev.map((x) =>
                        x._id === pl._id ? { ...x, isRecommended: e.target.checked } : x
                      )
                    )
                  }
                />
                Recommended Badge
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs hover:bg-[#d8ff4d] transition"
              >
                Save Plan Changes
              </button>
            </form>
          ))}
        </div>
          <CouponsPanel />
        </div>
      )}

      {tab === 'refunds' && <RefundsPanel />}
      {tab === 'attendance' && <AttendancePanel />}
      {tab === 'cms' && <WebsiteCmsPanel />}
      {tab === 'notifications' && <NotificationsAndReportsPanel mode="notifications" />}
      {tab === 'reports' && <NotificationsAndReportsPanel mode="reports" />}
      {tab === 'roles' && <RolesAndAuditPanel mode="roles" />}
      {tab === 'audit' && <RolesAndAuditPanel mode="audit" />}
      {tab === 'security' && <AdminSecurityPanel />}

      {tab === 'enquiries' && (
        <div className="space-y-4">
          {enquiries.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-neutral-400 text-sm">
              No enquiries yet.
            </div>
          ) : (
            enquiries.map((enq) => (
              <div
                key={enq._id}
                className="glass-card rounded-2xl p-5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{enq.name}</span>
                    <span className="text-xs text-neutral-400">({enq.email})</span>
                  </div>
                  <div className="text-xs text-[#C6FF00] mt-0.5">{enq.subject}</div>
                  <p className="text-sm text-neutral-300 mt-2">{enq.message}</p>
                </div>
                <select
                  value={enq.status}
                  onChange={(e) => handleEnquiryStatus(enq._id, e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#0A0A0A] border border-white/10 text-xs text-white"
                >
                  <option value="new">New</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}
    </DashboardSidebarLayout>
  );
}
