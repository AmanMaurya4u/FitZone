import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  Download,
  KeyRound,
  LayoutDashboard,
  Receipt,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  Activity,
  Dumbbell,
  Apple,
  TrendingUp,
  Trash2,
  X,
  QrCode,
  Bell,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { API_BASE_URL, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import DashboardSidebarLayout from '../layouts/DashboardSidebarLayout';
import { WEEKLY_ACTIVITY_DATA } from '../data/fitnessData';

const USER_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'payments', label: 'Payment History', icon: Receipt },
  { id: 'profile', label: 'Edit Profile', icon: UserIcon },
  { id: 'security', label: 'Account & Security', icon: KeyRound },
];

export default function UserDashboardPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [activeMembership, setActiveMembership] = useState(null);
  const [payments, setPayments] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteForm, setDeleteForm] = useState({ currentPassword: '', confirmation: '' });
  const [deleting, setDeleting] = useState(false);
  const [qrPass, setQrPass] = useState(null);
  const [notifications, setNotifications] = useState([]);

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    mobile: user?.mobile || '',
    gender: user?.gender || '',
    fitnessGoal: user?.fitnessGoal || 'General Fitness',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const { data } = await api.get('/user/dashboard');
        setActiveMembership(data.activeMembership || null);
        setPayments(data.payments || []);
        if (data.user) {
          setProfileForm({
            fullName: data.user.fullName || '',
            mobile: data.user.mobile || '',
            gender: data.user.gender || '',
            fitnessGoal: data.user.fitnessGoal || 'General Fitness',
          });
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
    api
      .get('/user/notifications')
      .then((res) => setNotifications(res.data.notifications || []))
      .catch(() => {});
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/user/profile', profileForm);
      setUser(data.user);
      toast.success(data.message || 'Profile updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('New passwords do not match.');
    }
    setSaving(true);
    try {
      const { data } = await api.put('/user/change-password', passwordForm);
      toast.success(data.message);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const progressPercent = activeMembership
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round((activeMembership.remainingDays / activeMembership.totalDays) * 100)
        )
      )
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <DashboardSidebarLayout
      navItems={USER_NAV_ITEMS}
      activeTab={tab}
      onTabChange={setTab}
      subtitle="FitZone Member"
    >
      {/* Welcome Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-outline">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-primary">
            MEMBER PORTAL
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-white mt-1">
            WELCOME BACK,{' '}
            <span className="text-primary">{user?.fullName?.toUpperCase()}</span>
          </h1>
          <p className="text-xs text-on-surface-secondary mt-1">
            {user?.email} • {user?.mobile}
          </p>
        </div>
        <Link
          to="/plans"
          className="px-5 py-2.5 rounded-[10px] bg-primary text-surface font-bold text-xs hover:bg-primary-hover transition shadow-neon"
        >
          Explore Plans
        </Link>
      </header>

      {/* Expiry Reminder Banner */}
      {activeMembership?.isExpiringSoon && (
        <div className="mb-8 p-4 rounded-2xl bg-amber-500/10 border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <p className="text-sm text-amber-200">
              Your membership expires in{' '}
              <strong>{activeMembership.remainingDays} day(s)</strong>. Renew now to
              extend seamlessly from your current expiry date!
            </p>
          </div>
          <Link
            to={`/checkout/${activeMembership.plan?._id}`}
            state={{ plan: activeMembership.plan }}
            className="px-4 py-2 rounded-[10px] bg-primary text-surface font-bold text-xs shrink-0"
          >
            Renew Now
          </Link>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl bg-surface-secondary border border-outline p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h2 className="font-display text-2xl text-white">ACTIVE MEMBERSHIP</h2>
              </div>
              {activeMembership ? (
                <span className="px-3 py-1 rounded-full bg-primary-container text-primary text-xs font-bold uppercase">
                  Active
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-surface-elevated text-on-surface-secondary text-xs font-bold uppercase">
                  No Active Plan
                </span>
              )}
            </div>

            {activeMembership ? (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                  <div>
                    <div className="text-xs text-on-surface-secondary uppercase tracking-wider">
                      Current Plan
                    </div>
                    <div className="font-display text-4xl text-white mt-1">
                      {activeMembership.plan?.name}
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="font-display text-4xl text-primary tabular-nums">
                      {activeMembership.remainingDays} DAYS
                    </div>
                    <div className="text-xs text-on-surface-secondary">Remaining</div>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex justify-between text-xs text-on-surface-secondary mb-2">
                    <span>Remaining Validity</span>
                    <span className="tabular-nums">{progressPercent}% left</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-surface overflow-hidden border border-outline">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-xl bg-surface border border-outline mb-6 text-sm">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-primary" />
                    <div>
                      <div className="text-xs text-on-surface-secondary">Start Date</div>
                      <div className="font-semibold text-white">
                        {new Date(activeMembership.startDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-primary" />
                    <div>
                      <div className="text-xs text-on-surface-secondary">Expiry Date</div>
                      <div className="font-semibold text-white">
                        {new Date(activeMembership.expiryDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    to={`/checkout/${activeMembership.plan?._id}`}
                    state={{ plan: activeMembership.plan }}
                    className="px-5 py-3 rounded-[10px] bg-primary text-surface font-bold text-xs flex items-center gap-2 hover:bg-primary-hover transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Renew Membership</span>
                  </Link>
                  <button
                    onClick={() => setTab('payments')}
                    className="px-5 py-3 rounded-[10px] bg-surface-elevated text-white font-semibold text-xs hover:bg-outline transition"
                  >
                    View Receipts
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-6">
                <p className="text-sm text-on-surface-secondary mb-5">
                  You don&apos;t have an active membership yet. Choose a plan to unlock
                  full FitZone access.
                </p>
                <Link
                  to="/plans"
                  className="inline-block px-6 py-3 rounded-[10px] bg-primary text-surface font-bold text-sm hover:bg-primary-hover transition"
                >
                  Buy Membership
                </Link>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-surface-secondary border border-outline p-6 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-primary-container text-primary flex items-center justify-center mb-4">
                <UserIcon className="w-6 h-6" />
              </div>
              <h3 className="font-display text-2xl text-white mb-4">PROFILE SUMMARY</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-xs text-text-muted">Full Name</div>
                  <div className="text-white font-medium">{user?.fullName}</div>
                </div>
                <div>
                  <div className="text-xs text-text-muted">Email</div>
                  <div className="text-white font-medium">{user?.email}</div>
                </div>
                <div>
                  <div className="text-xs text-text-muted">Mobile</div>
                  <div className="text-white font-medium">{user?.mobile}</div>
                </div>
                <div>
                  <div className="text-xs text-text-muted">Fitness Goal</div>
                  <div className="text-primary font-medium">
                    {user?.fitnessGoal || 'General Fitness'}
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={() => setTab('profile')}
              className="mt-6 w-full py-2.5 rounded-[10px] bg-surface-elevated hover:bg-outline text-xs font-semibold text-white transition"
            >
              Edit Profile
            </button>
          </div>
        </div>

          {/* Weekly Activity & Quick Fitness Hub */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl bg-surface-secondary border border-outline p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-primary" />
                  <h2 className="font-display text-2xl text-white">WEEKLY ACTIVITY (MIN)</h2>
                </div>
                <span className="font-mono text-xs text-primary tabular-nums">
                  330 min total
                </span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={WEEKLY_ACTIVITY_DATA}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#222222" />
                    <XAxis dataKey="day" stroke="#ADABAA" fontSize={12} />
                    <YAxis stroke="#ADABAA" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#151515',
                        borderColor: '#313030',
                        color: '#FFFFFF',
                      }}
                    />
                    <Bar dataKey="minutes" fill="#C6FF00" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-surface-secondary border border-outline p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-2xl text-white mb-4">FITNESS HUB</h3>
                <div className="space-y-2.5">
                  <Link
                    to="/workouts"
                    className="p-3.5 rounded-xl bg-surface border border-outline hover:border-primary/60 flex items-center gap-3 text-sm font-medium text-white transition"
                  >
                    <Dumbbell className="w-4 h-4 text-primary" />
                    <span>Workout Plans</span>
                  </Link>
                  <Link
                    to="/nutrition"
                    className="p-3.5 rounded-xl bg-surface border border-outline hover:border-primary/60 flex items-center gap-3 text-sm font-medium text-white transition"
                  >
                    <Apple className="w-4 h-4 text-primary" />
                    <span>Nutrition &amp; Macros</span>
                  </Link>
                  <Link
                    to="/progress"
                    className="p-3.5 rounded-xl bg-surface border border-outline hover:border-primary/60 flex items-center gap-3 text-sm font-medium text-white transition"
                  >
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <span>Progress Tracking</span>
                  </Link>
                  {activeMembership && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const { data } = await api.get('/user/attendance/qr');
                          setQrPass(data);
                        } catch (err) {
                          toast.error(getErrorMessage(err));
                        }
                      }}
                      className="w-full p-3.5 rounded-xl bg-primary-container border border-primary/40 hover:border-primary flex items-center gap-3 text-sm font-semibold text-primary transition"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Generate Gym Entry QR</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {qrPass && (
            <div className="rounded-2xl bg-surface-secondary border border-primary/40 p-6 flex flex-col sm:flex-row items-center gap-6">
              <img
                src={qrPass.qrCodeDataUrl}
                alt="Gym Entry QR Pass"
                className="w-36 h-36 rounded-xl bg-white p-2"
              />
              <div className="flex-1">
                <span className="text-xs font-bold uppercase text-primary">
                  ACTIVE ENTRY PASS (EXPIRES IN {qrPass.expiresInSeconds}S)
                </span>
                <h3 className="font-display text-2xl text-white mt-1">
                  SCAN AT RECEPTION
                </h3>
                <p className="text-xs text-on-surface-secondary mt-1 mb-3">
                  Single-use signed QR token for attendance check-in.
                </p>
                <p className="font-mono text-[11px] text-neutral-400 break-all bg-surface p-2 rounded-lg border border-outline">
                  {qrPass.qrToken}
                </p>
              </div>
            </div>
          )}

          {notifications.length > 0 && (
            <div className="rounded-2xl bg-surface-secondary border border-outline p-6">
              <div className="flex items-center gap-2 mb-4">
                <Bell className="w-4 h-4 text-primary" />
                <h3 className="font-display text-2xl text-white">NOTIFICATIONS</h3>
              </div>
              <div className="space-y-2.5">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n._id}
                    className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-4 ${
                      n.isRead
                        ? 'bg-surface border-outline text-on-surface-secondary'
                        : 'bg-primary-container/30 border-primary/40 text-white'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{n.title}</div>
                      <div className="mt-0.5 opacity-80">{n.message}</div>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/user/notifications/${n._id}/read`).catch(() => {});
                          setNotifications((prev) =>
                            prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x))
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-primary text-surface font-bold shrink-0"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="rounded-2xl bg-surface-secondary border border-outline p-6 sm:p-8">
          <h2 className="font-display text-2xl text-white mb-5">RECENT PAYMENTS</h2>
          {payments.length === 0 ? (
            <p className="text-sm text-on-surface-secondary">
              No transactions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-outline text-xs uppercase text-on-surface-secondary">
                    <th className="py-3 pr-4">Receipt #</th>
                    <th className="py-3 pr-4">Transaction ID</th>
                    <th className="py-3 pr-4">Plan</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-subtle">
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3.5 pr-4 font-mono text-xs text-on-surface-secondary">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-on-surface-secondary">
                        {p.razorpayPaymentId || '—'}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-white">
                        {p.plan?.name || 'Membership'}
                      </td>
                      <td className="py-3.5 pr-4 text-white font-semibold tabular-nums">
                        ₹{Number(p.amount).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 pr-4 text-on-surface-secondary text-xs">
                        {new Date(p.paidAt || p.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                            p.status === 'captured'
                              ? 'bg-primary-container text-primary'
                              : p.status === 'failed'
                              ? 'bg-red-500/15 text-red-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        {p.status === 'captured' ? (
                          <a
                            href={`${API_BASE_URL}/payments/${p._id}/receipt`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download Receipt
                          </a>
                        ) : (
                          <span className="text-xs text-text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleProfileSave}
          className="max-w-xl rounded-2xl bg-surface-secondary border border-outline p-6 sm:p-8 space-y-4"
        >
          <h2 className="font-display text-3xl text-white mb-2">EDIT PROFILE</h2>
          <div>
            <label className="block text-xs text-on-surface-secondary mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={profileForm.fullName}
              onChange={(e) =>
                setProfileForm({ ...profileForm, fullName: e.target.value })
              }
              className="w-full px-4 py-3 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-on-surface-secondary mb-1.5">Mobile</label>
            <input
              type="tel"
              required
              pattern="[6-9][0-9]{9}"
              value={profileForm.mobile}
              onChange={(e) =>
                setProfileForm({ ...profileForm, mobile: e.target.value })
              }
              className="w-full px-4 py-3 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-on-surface-secondary mb-1.5">Gender</label>
            <select
              value={profileForm.gender}
              onChange={(e) =>
                setProfileForm({ ...profileForm, gender: e.target.value })
              }
              className="w-full px-4 py-3 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-primary"
            >
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-on-surface-secondary mb-1.5">
              Fitness Goal
            </label>
            <input
              type="text"
              value={profileForm.fitnessGoal}
              onChange={(e) =>
                setProfileForm({ ...profileForm, fitnessGoal: e.target.value })
              }
              className="w-full px-4 py-3 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-[10px] bg-primary text-surface font-bold text-sm hover:bg-primary-hover transition"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {tab === 'security' && (
        <div className="max-w-xl space-y-8">
          <form
            onSubmit={handlePasswordChange}
            className="rounded-2xl bg-surface-secondary border border-outline p-6 sm:p-8 space-y-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <KeyRound className="w-5 h-5 text-primary" />
              <h2 className="font-display text-3xl text-white">CHANGE PASSWORD</h2>
            </div>
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                }
                className="w-full px-4 py-3 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                }
                className="w-full px-4 py-3 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-on-surface-secondary mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                className="w-full px-4 py-3 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-[10px] bg-primary text-surface font-bold text-sm hover:bg-primary-hover transition"
            >
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          {/* Red Danger Zone */}
          <div className="rounded-2xl bg-red-500/5 border border-red-500/30 p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-red-400 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h2 className="font-display text-2xl tracking-wide">DANGER ZONE</h2>
            </div>
            <p className="text-xs text-on-surface-secondary leading-relaxed mb-5">
              Permanently delete your FitZone account. Your profile and fitness logs will
              be removed, any active membership will be cancelled, and financial payment
              receipts will be retained in anonymized form for audit compliance.
            </p>
            <button
              type="button"
              onClick={() => {
                setDeleteForm({ currentPassword: '', confirmation: '' });
                setShowDeleteModal(true);
              }}
              className="px-5 py-3 rounded-[10px] bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-2 transition"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Account</span>
            </button>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface-secondary border border-red-500/40 p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5 text-red-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="font-display text-2xl text-white">DELETE ACCOUNT</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg bg-surface-elevated text-on-surface-secondary hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-on-surface-secondary space-y-2 mb-5 bg-surface p-4 rounded-xl border border-outline">
              <p className="text-red-300 font-semibold">
                This action is permanent and cannot be undone:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Your personal profile, workout, nutrition, and weight logs will be deleted.</li>
                <li>Any active gym membership will be cancelled immediately.</li>
                <li>Payment invoices remain archived in anonymized form for audit compliance.</li>
              </ul>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (deleteForm.confirmation !== 'DELETE') {
                  return toast.error('Please type DELETE in uppercase to confirm.');
                }
                setDeleting(true);
                try {
                  const { data } = await api.delete('/user/account', {
                    data: deleteForm,
                  });
                  toast.success(data.message || 'Account deleted.');
                  setShowDeleteModal(false);
                  setUser(null);
                  navigate('/', { replace: true });
                } catch (err) {
                  toast.error(getErrorMessage(err));
                } finally {
                  setDeleting(false);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs text-on-surface-secondary mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={deleteForm.currentPassword}
                  onChange={(e) =>
                    setDeleteForm({ ...deleteForm, currentPassword: e.target.value })
                  }
                  placeholder="Enter your current password"
                  className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline text-white text-sm focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-xs text-on-surface-secondary mb-1.5">
                  Type <span className="font-mono font-bold text-red-400">DELETE</span> to
                  confirm
                </label>
                <input
                  type="text"
                  required
                  value={deleteForm.confirmation}
                  onChange={(e) =>
                    setDeleteForm({ ...deleteForm, confirmation: e.target.value })
                  }
                  placeholder="DELETE"
                  className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline text-white text-sm font-mono focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2.5 rounded-[10px] bg-surface-elevated hover:bg-outline text-xs font-semibold text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || deleteForm.confirmation !== 'DELETE'}
                  className="flex-1 py-2.5 rounded-[10px] bg-red-600 hover:bg-red-500 disabled:opacity-50 text-xs font-bold text-white transition"
                >
                  {deleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardSidebarLayout>
  );
}
