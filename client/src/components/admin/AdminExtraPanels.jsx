import { useEffect, useState } from 'react';
import {
  QrCode,
  Shield,
  KeyRound,
  Download,
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  LogOut,
  FileText,
  Globe,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { API_BASE_URL, showErrorToast } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export function CouponsPanel() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    maxDiscountAmount: 500,
    usageLimit: 50,
    expiresAt: '',
  });

  const load = () =>
    api
      .get('/admin/coupons')
      .then((r) => setCoupons(r.data.coupons || []))
      .catch((e) => showErrorToast(e));

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/coupons', form);
      setCoupons((prev) => [data.coupon, ...prev]);
      setForm({
        code: '',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscountAmount: 500,
        usageLimit: 50,
        expiresAt: '',
      });
      toast.success('Coupon created!');
    } catch (err) {
      showErrorToast(err);
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleCreate}
        className="glass-card rounded-2xl p-6 border border-white/10 space-y-3 h-fit"
      >
        <h3 className="font-display text-2xl text-white">CREATE COUPON</h3>
        <input
          required
          placeholder="Code (e.g. FIT20)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white font-mono uppercase"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="flat">Flat (₹)</option>
          </select>
          <input
            type="number"
            min="1"
            required
            placeholder="Value"
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
            className="px-3 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            min="0"
            placeholder="Max Cap ₹"
            value={form.maxDiscountAmount}
            onChange={(e) =>
              setForm({ ...form, maxDiscountAmount: Number(e.target.value) })
            }
            className="px-3 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
          <input
            type="number"
            min="0"
            placeholder="Usage Limit"
            value={form.usageLimit}
            onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })}
            className="px-3 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-400 mb-1">Expiry Date</label>
          <input
            type="date"
            required
            value={form.expiresAt}
            onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </form>

      <div className="lg:col-span-2 glass-card rounded-2xl p-6 border border-white/10">
        <h3 className="font-display text-2xl text-white mb-4">ACTIVE &amp; PAST COUPONS</h3>
        {coupons.length === 0 ? (
          <p className="text-sm text-neutral-400">No coupons created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-neutral-400">
                  <th className="py-3 pr-4">Code</th>
                  <th className="py-3 pr-4">Discount</th>
                  <th className="py-3 pr-4">Usage</th>
                  <th className="py-3 pr-4">Expires</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {coupons.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3 pr-4 font-mono text-[#C6FF00] font-bold">
                      {c.code}
                    </td>
                    <td className="py-3 pr-4 text-white">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}%`
                        : `₹${c.discountValue}`}
                    </td>
                    <td className="py-3 pr-4 text-neutral-300 font-mono text-xs">
                      {c.usedCount} / {c.usageLimit || '∞'}
                    </td>
                    <td className="py-3 pr-4 text-xs text-neutral-400">
                      {new Date(c.expiresAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={async () => {
                          await api.delete(`/admin/coupons/${c._id}`);
                          setCoupons((prev) => prev.filter((x) => x._id !== c._id));
                          toast.success('Coupon deleted');
                        }}
                        className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function RefundsPanel() {
  const [refunds, setRefunds] = useState([]);

  useEffect(() => {
    api
      .get('/admin/refunds')
      .then((r) => setRefunds(r.data.refunds || []))
      .catch((e) => showErrorToast(e));
  }, []);

  return (
    <div className="glass-card rounded-2xl p-6 border border-white/10">
      <h2 className="font-display text-2xl text-white mb-4">RAZORPAY REFUND HISTORY</h2>
      {refunds.length === 0 ? (
        <p className="text-sm text-neutral-400">No refunds have been initiated yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-neutral-400">
                <th className="py-3 pr-4">Refund ID</th>
                <th className="py-3 pr-4">Member</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Reason</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {refunds.map((rf) => (
                <tr key={rf._id}>
                  <td className="py-3 pr-4 font-mono text-xs text-neutral-300">
                    {rf.razorpayRefundId || rf._id}
                  </td>
                  <td className="py-3 pr-4 text-white">{rf.user?.fullName || 'N/A'}</td>
                  <td className="py-3 pr-4 text-[#C6FF00] font-semibold">
                    ₹{Number(rf.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 pr-4 text-xs text-neutral-300">{rf.reason}</td>
                  <td className="py-3 uppercase text-xs font-bold">{rf.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AttendancePanel() {
  const [records, setRecords] = useState([]);
  const [presentCount, setPresentCount] = useState(0);
  const [qrToken, setQrToken] = useState('');
  const [manualUserId, setManualUserId] = useState('');

  const load = () =>
    api
      .get('/admin/attendance')
      .then((r) => {
        setRecords(r.data.records || []);
        setPresentCount(r.data.currentlyPresent || 0);
      })
      .catch((e) => showErrorToast(e));

  useEffect(() => {
    load();
  }, []);

  const handleQrScan = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/attendance/qr-scan', {
        qrToken: qrToken.trim(),
      });
      toast.success(data.message);
      setQrToken('');
      load();
    } catch (err) {
      showErrorToast(err);
    }
  };

  const handleManual = async (action) => {
    if (!manualUserId.trim()) return toast.error('Enter Member User ID.');
    try {
      const { data } = await api.post('/admin/attendance/manual', {
        userId: manualUserId.trim(),
        action,
      });
      toast.success(data.message);
      load();
    } catch (err) {
      showErrorToast(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-6">
        <form
          onSubmit={handleQrScan}
          className="glass-card rounded-2xl p-6 border border-white/10 space-y-3"
        >
          <div className="flex items-center gap-2 text-[#C6FF00]">
            <QrCode className="w-5 h-5" />
            <h3 className="font-display text-2xl text-white">QR CHECK-IN SCAN</h3>
          </div>
          <input
            required
            value={qrToken}
            onChange={(e) => setQrToken(e.target.value)}
            placeholder="Paste scanned QR token..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-xs font-mono text-white"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs"
          >
            Verify &amp; Check In
          </button>
        </form>

        <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-3">
          <h3 className="font-display text-2xl text-white">MANUAL ENTRY</h3>
          <input
            value={manualUserId}
            onChange={(e) => setManualUserId(e.target.value)}
            placeholder="Member ObjectId"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-xs font-mono text-white"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleManual('check-in')}
              className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
            >
              Check In
            </button>
            <button
              type="button"
              onClick={() => handleManual('check-out')}
              className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
            >
              Check Out
            </button>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6 border border-[#C6FF00]/30 flex flex-col justify-center">
          <div className="text-xs text-neutral-400 uppercase">Currently Inside Gym</div>
          <div className="font-display text-5xl text-[#C6FF00] mt-2">{presentCount}</div>
          <div className="text-xs text-neutral-400 mt-1">Active checked-in members</div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6 border border-white/10">
        <h3 className="font-display text-2xl text-white mb-4">RECENT ATTENDANCE</h3>
        {records.length === 0 ? (
          <p className="text-sm text-neutral-400">No attendance records yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-neutral-400">
                  <th className="py-3 pr-4">Member</th>
                  <th className="py-3 pr-4">Method</th>
                  <th className="py-3 pr-4">Check In</th>
                  <th className="py-3 pr-4">Check Out</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {records.map((rec) => (
                  <tr key={rec._id}>
                    <td className="py-3 pr-4 text-white">{rec.user?.fullName || 'Member'}</td>
                    <td className="py-3 pr-4 uppercase text-xs text-[#C6FF00]">{rec.method}</td>
                    <td className="py-3 pr-4 text-xs text-neutral-300">
                      {new Date(rec.checkInTime).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 pr-4 text-xs text-neutral-400">
                      {rec.checkOutTime
                        ? new Date(rec.checkOutTime).toLocaleString('en-IN')
                        : 'Present'}
                    </td>
                    <td className="py-3 text-right">
                      {!rec.checkOutTime && (
                        <button
                          onClick={async () => {
                            await api.post(`/admin/attendance/${rec._id}/checkout`);
                            toast.success('Checked out');
                            load();
                          }}
                          className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs"
                        >
                          Check Out
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function WebsiteCmsPanel() {
  const [content, setContent] = useState(null);

  useEffect(() => {
    api
      .get('/public/content')
      .then((r) => setContent(r.data.content))
      .catch((e) => showErrorToast(e));
  }, []);

  if (!content) return <p className="text-sm text-neutral-400">Loading CMS...</p>;

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/admin/content', content);
      setContent(data.content);
      toast.success('Website content updated!');
    } catch (err) {
      showErrorToast(err);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="glass-card rounded-2xl p-6 border border-white/10 space-y-4 max-w-3xl"
    >
      <div className="flex items-center gap-2">
        <Globe className="w-5 h-5 text-[#C6FF00]" />
        <h2 className="font-display text-2xl text-white">WEBSITE CONTENT MANAGEMENT</h2>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-neutral-400 mb-1">Hero Title</label>
          <input
            value={content.heroTitle || ''}
            onChange={(e) => setContent({ ...content, heroTitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-400 mb-1">Opening Hours</label>
          <input
            value={content.openingHours || ''}
            onChange={(e) => setContent({ ...content, openingHours: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-400 mb-1">Club Address</label>
          <input
            value={content.address || ''}
            onChange={(e) => setContent({ ...content, address: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
        </div>
        <div>
          <label className="block text-xs text-neutral-400 mb-1">Support Phone</label>
          <input
            value={content.phone || ''}
            onChange={(e) => setContent({ ...content, phone: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs text-neutral-400 mb-1">Announcement Banner</label>
        <input
          value={content.announcementText || ''}
          onChange={(e) => setContent({ ...content, announcementText: e.target.value })}
          placeholder="Optional announcement banner text"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
        />
      </div>
      <label className="flex items-center gap-2 text-xs text-neutral-300">
        <input
          type="checkbox"
          checked={Boolean(content.announcementActive)}
          onChange={(e) =>
            setContent({ ...content, announcementActive: e.target.checked })
          }
        />
        Show Announcement Banner on Website
      </label>
      <button
        type="submit"
        className="px-6 py-3 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs"
      >
        Save Website Content
      </button>
    </form>
  );
}

export function NotificationsAndReportsPanel({ mode }) {
  const [form, setForm] = useState({
    userId: 'all',
    type: 'promotional',
    title: '',
    message: '',
  });
  const [reportType, setReportType] = useState('payments');
  const [format, setFormat] = useState('csv');

  if (mode === 'reports') {
    return (
      <div className="glass-card rounded-2xl p-6 border border-white/10 max-w-xl space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-[#C6FF00]" />
          <h2 className="font-display text-2xl text-white">EXPORT REPORTS</h2>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          >
            <option value="payments">Payments</option>
            <option value="users">Users</option>
            <option value="memberships">Memberships</option>
            <option value="refunds">Refunds</option>
            <option value="attendance">Attendance</option>
            <option value="coupons">Coupons</option>
            <option value="audit">Admin Activity Logs</option>
          </select>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
          >
            <option value="csv">CSV (Formula-Safe)</option>
            <option value="excel">Excel (.xls.csv)</option>
            <option value="pdf">PDF Report</option>
          </select>
        </div>
        <a
          href={`${API_BASE_URL}/admin/reports/export?type=${reportType}&format=${format}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs"
        >
          <Download className="w-4 h-4" />
          Download {reportType.toUpperCase()} ({format.toUpperCase()})
        </a>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const { data } = await api.post('/admin/notifications', form);
            toast.success(data.message);
            setForm({ userId: 'all', type: 'promotional', title: '', message: '' });
          } catch (err) {
            showErrorToast(err);
          }
        }}
        className="glass-card rounded-2xl p-6 border border-white/10 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-[#C6FF00]" />
          <h3 className="font-display text-2xl text-white">BROADCAST NOTIFICATION</h3>
        </div>
        <input
          required
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
        />
        <textarea
          required
          rows="3"
          placeholder="Message to active members..."
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-white/10 text-sm text-white"
        />
        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs"
        >
          Send to Eligible Members
        </button>
      </form>

      <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4 h-fit">
        <h3 className="font-display text-2xl text-white">EXPIRY REMINDER JOB</h3>
        <p className="text-xs text-neutral-400 leading-relaxed">
          Trigger deduplicated expiry reminders for memberships expiring within 7 days.
          Safe to call from external cron webhooks (Render/GitHub Actions).
        </p>
        <button
          type="button"
          onClick={async () => {
            try {
              const { data } = await api.post('/admin/notifications/expiry-reminders');
              toast.success(data.message);
            } catch (err) {
              showErrorToast(err);
            }
          }}
          className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
        >
          Run Expiry Reminder Dispatch
        </button>
      </div>
    </div>
  );
}

export function RolesAndAuditPanel({ mode }) {
  const [roles, setRoles] = useState([]);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    if (mode === 'roles') {
      api
        .get('/admin/roles')
        .then((r) => setRoles(r.data.roles || []))
        .catch((e) => showErrorToast(e));
    } else {
      api
        .get('/admin/audit-logs')
        .then((r) => setLogs(r.data.logs || []))
        .catch((e) => showErrorToast(e));
    }
  }, [mode]);

  if (mode === 'roles') {
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((r) => (
          <div key={r._id} className="glass-card rounded-2xl p-5 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="font-display text-2xl text-white">{r.label}</span>
              <span className="font-mono text-xs text-[#C6FF00]">{r.name}</span>
            </div>
            <p className="text-xs text-neutral-400 mb-3">{r.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {(r.permissions || []).map((p) => (
                <span
                  key={p}
                  className="px-2 py-0.5 rounded bg-white/5 text-[11px] font-mono text-neutral-300"
                >
                  {p}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl p-6 border border-white/10">
      <h2 className="font-display text-2xl text-white mb-4">ADMIN ACTIVITY &amp; AUDIT LOGS</h2>
      {logs.length === 0 ? (
        <p className="text-sm text-neutral-400">No audit log entries yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase text-neutral-400">
                <th className="py-3 pr-4">Time</th>
                <th className="py-3 pr-4">Actor</th>
                <th className="py-3 pr-4">Action</th>
                <th className="py-3 pr-4">Target</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="py-3 pr-4 text-neutral-400">
                    {new Date(l.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 pr-4 text-white">
                    {l.actorEmail} <span className="text-[#C6FF00]">({l.actorRole})</span>
                  </td>
                  <td className="py-3 pr-4 font-mono text-white">{l.action}</td>
                  <td className="py-3 pr-4 font-mono text-neutral-400">
                    {l.targetType}:{l.targetId}
                  </td>
                  <td className="py-3 uppercase font-bold">{l.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminSecurityPanel() {
  const { user, refreshUser } = useAuth();
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [sessions, setSessions] = useState([]);

  const loadSessions = () =>
    api
      .get('/admin/security/sessions')
      .then((r) => setSessions(r.data.sessions || []))
      .catch(() => {});

  useEffect(() => {
    loadSessions();
  }, []);

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#C6FF00]" />
          <h3 className="font-display text-2xl text-white">TWO-FACTOR AUTHENTICATION (2FA)</h3>
        </div>
        <p className="text-xs text-neutral-400">
          Status:{' '}
          <strong className={user?.twoFactorEnabled ? 'text-[#C6FF00]' : 'text-amber-400'}>
            {user?.twoFactorEnabled ? 'ENABLED' : 'NOT ENABLED'}
          </strong>
        </p>

        {!user?.twoFactorEnabled && !setupData && (
          <button
            type="button"
            onClick={async () => {
              try {
                const { data } = await api.post('/admin/security/2fa/setup');
                setSetupData(data);
              } catch (err) {
                showErrorToast(err);
              }
            }}
            className="px-5 py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs"
          >
            Enroll Authenticator App
          </button>
        )}

        {setupData && (
          <div className="space-y-3 bg-[#0A0A0A] p-4 rounded-xl border border-white/10">
            <img
              src={setupData.qrCodeDataUrl}
              alt="2FA QR Code"
              className="w-36 h-36 bg-white p-2 rounded-lg"
            />
            <p className="text-[11px] font-mono text-neutral-400 break-all">
              Manual Key: {setupData.manualSecret}
            </p>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit TOTP code"
                className="flex-1 px-3 py-2 rounded-lg bg-[#151515] border border-white/10 text-xs text-white font-mono"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const { data } = await api.post('/admin/security/2fa/enable', { code });
                    setRecoveryCodes(data.recoveryCodes || []);
                    setSetupData(null);
                    await refreshUser();
                    toast.success('2FA enabled!');
                  } catch (err) {
                    showErrorToast(err);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#C6FF00] text-[#0A0A0A] font-bold text-xs"
              >
                Verify &amp; Enable
              </button>
            </div>
          </div>
        )}

        {recoveryCodes.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs">
            <p className="font-bold text-amber-300 mb-2">
              Save these single-use recovery codes:
            </p>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-white">
              {recoveryCodes.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#C6FF00]" />
            <h3 className="font-display text-2xl text-white">ACTIVE SESSIONS</h3>
          </div>
          <button
            type="button"
            onClick={async () => {
              await api.post('/admin/security/sessions/revoke-all');
              toast.success('All sessions revoked.');
              loadSessions();
            }}
            className="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-400 text-xs font-bold flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Revoke All
          </button>
        </div>

        <div className="space-y-2.5">
          {sessions.map((s) => (
            <div
              key={s.sessionId}
              className="p-3 rounded-xl bg-[#0A0A0A] border border-white/10 flex items-center justify-between text-xs"
            >
              <div>
                <div className="text-white font-semibold">
                  {s.user?.fullName || 'Admin'} ({s.ip || 'unknown IP'})
                </div>
                <div className="text-neutral-400 truncate max-w-[260px]">
                  Last active: {new Date(s.lastActivityAt).toLocaleString('en-IN')}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await api.delete(`/admin/security/sessions/${s.sessionId}`);
                  toast.success('Session revoked');
                  loadSessions();
                }}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-red-500/20 text-red-300"
              >
                Revoke
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
