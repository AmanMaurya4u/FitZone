import { useState } from 'react';
import { Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';

export default function ContactFormWidget() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    subject: 'Membership Enquiry',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/public/enquiries', form);
      toast.success(data.message || 'Enquiry submitted!');
      setForm({
        name: '',
        email: '',
        mobile: '',
        subject: 'Membership Enquiry',
        message: '',
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card rounded-2xl p-6 sm:p-8 border border-white/10 space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Rahul Sharma"
            className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm focus:outline-none focus:border-[#C6FF00]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="rahul@example.com"
            className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm focus:outline-none focus:border-[#C6FF00]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Mobile Number
          </label>
          <input
            type="tel"
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            placeholder="9876543210"
            className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm focus:outline-none focus:border-[#C6FF00]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-neutral-400 mb-1.5">
            Subject
          </label>
          <select
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm focus:outline-none focus:border-[#C6FF00]"
          >
            <option value="Membership Enquiry">Membership Enquiry</option>
            <option value="Personal Training">Personal Training</option>
            <option value="Corporate Wellness">Corporate Wellness</option>
            <option value="Support">Support</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-neutral-400 mb-1.5">
          Message *
        </label>
        <textarea
          rows="4"
          required
          minLength={10}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          placeholder="Tell us about your fitness goals or questions..."
          className="w-full px-4 py-3 rounded-xl bg-[#0A0A0A] border border-white/10 text-white text-sm focus:outline-none focus:border-[#C6FF00]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#d8ff4d] transition shadow-neon disabled:opacity-60"
      >
        <Send className="w-4 h-4" />
        <span>{submitting ? 'Sending...' : 'Send Enquiry'}</span>
      </button>
    </form>
  );
}
