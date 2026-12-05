'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { UserMenu } from '@/components/auth/UserMenu';
import {
  ShieldCheck,
  Users,
  CreditCard,
  TrendingUp,
  FileText,
  Coins,
  ArrowLeft,
  Search,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  ExternalLink,
  DollarSign,
  UserCheck,
} from 'lucide-react';

interface AdminStats {
  total_users: number;
  paid_users: number;
  total_revenue_inr: number;
  total_revenue_usd: number;
  total_resumes: number;
  total_files_ranked: number;
  total_credits_balance: number;
  total_credits_consumed: number;
}

interface ServiceUsage {
  resume_builds: number;
  ranking_runs: number;
  files_ranked: number;
  cover_letters: number;
}

interface AdminUserRow {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at?: string;
  current_balance: number;
  total_purchased: number;
  total_consumed: number;
  resumes_count?: number;
  service_usage?: ServiceUsage;
  is_paid: boolean;
}

interface PaymentRow {
  id: string;
  user_id: string;
  user_email?: string;
  razorpay_order_id: string;
  razorpay_payment_id?: string;
  amount: number;
  currency: string;
  status: string;
  credits_purchased: number;
  created_at: string;
}

interface AdminGrantRow {
  id: string;
  user_id: string;
  user_email?: string;
  amount: number;
  balance_after: number;
  description: string;
  metadata?: {
    admin_email?: string;
    note?: string;
    granted_at?: string;
  };
  created_at: string;
}

export default function AdminConsolePage() {
  const router = useRouter();
  const { user, refreshCredits, loading: authLoading } = useAuth();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [paymentsList, setPaymentsList] = useState<PaymentRow[]>([]);
  const [grantsList, setGrantsList] = useState<AdminGrantRow[]>([]);
  const [setupWarning, setSetupWarning] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'users' | 'payments' | 'grants'>('users');

  // Form State for Granting Credits
  const [targetEmail, setTargetEmail] = useState('');
  const [creditAmount, setCreditAmount] = useState<number>(100);
  const [adminNote, setAdminNote] = useState('Credits by Admin');
  const [submitting, setSubmitting] = useState(false);
  const [grantSuccessMsg, setGrantSuccessMsg] = useState<string | null>(null);
  const [grantErrorMsg, setGrantErrorMsg] = useState<string | null>(null);

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPaidOnly, setFilterPaidOnly] = useState(false);

  // 1. Verify admin privilege
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setIsAdmin(false);
      setLoading(false);
      router.replace('/');
      return;
    }

    const checkAdmin = async () => {
      try {
        const res = await fetch('/api/admin/check');
        if (!res.ok) {
          setIsAdmin(false);
          setLoading(false);
          router.replace('/');
          return;
        }
        const data = await res.json();
        if (data.isAdmin) {
          setIsAdmin(true);
          await fetchAdminData();
        } else {
          setIsAdmin(false);
          setLoading(false);
          router.replace('/');
        }
      } catch {
        setIsAdmin(false);
        setLoading(false);
        router.replace('/');
      }
    };

    checkAdmin();
  }, [user, authLoading, router]);

  // 2. Fetch all admin stats & data
  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setUsersList(data.users || []);
        setPaymentsList(data.recent_payments || []);
        setGrantsList(data.recent_admin_grants || []);
        setSetupWarning(data.setup_warning || null);
      } else {
        const err = await res.json();
        setGrantErrorMsg(err.error || 'Failed to fetch admin stats');
      }
    } catch (err: any) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  // 3. Handle Add Credits Submission
  const handleGrantCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantSuccessMsg(null);
    setGrantErrorMsg(null);

    const emailTrimmed = targetEmail.trim().toLowerCase();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      setGrantErrorMsg('Please enter a valid user email.');
      return;
    }

    if (!creditAmount || creditAmount <= 0) {
      setGrantErrorMsg('Credit amount must be greater than zero.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch('/api/admin/credits/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailTrimmed,
          amount: Number(creditAmount),
          note: adminNote.trim() || 'Credits by Admin',
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setGrantSuccessMsg(
          `Successfully granted ${creditAmount} credits to ${emailTrimmed}! User now has ${data.user?.new_balance ?? ''} credits.`
        );
        setTargetEmail('');
        // Refresh admin dashboard stats and active user credit balance across the whole app
        await Promise.all([
          fetchAdminData(),
          refreshCredits(),
        ]);
      } else {
        setGrantErrorMsg(data.error || 'Failed to add credits.');
      }
    } catch (err: any) {
      setGrantErrorMsg(err.message || 'Network error while adding credits.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered users for table
  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      const matchesSearch =
        u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPaid = filterPaidOnly ? u.is_paid : true;
      return matchesSearch && matchesPaid;
    });
  }, [usersList, searchQuery, filterPaidOnly]);

  const conversionRate = useMemo(() => {
    if (!stats || stats.total_users === 0) return '0.0%';
    return ((stats.paid_users / stats.total_users) * 100).toFixed(1) + '%';
  }, [stats]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  // Unauthorized or non-admin visitors are redirected to '/' immediately.
  // Render nothing to prevent any UI flicker or exposure of admin console existence.
  if (!user || isAdmin !== true) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
              title="Return to Home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="font-bold text-base tracking-tight text-slate-950">
                Kestral AI
              </span>
              <span className="text-slate-300">/</span>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                Admin Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAdminData}
              disabled={loading}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition cursor-pointer"
              title="Refresh Stats"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
            </button>
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {setupWarning && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-xs text-amber-900 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-950">Admin Database Access Limited</p>
              <p className="mt-1 leading-relaxed">{setupWarning}</p>
            </div>
          </div>
        )}

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Card 1: Total Users */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-xs transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Total Users
              </span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-950 tracking-tight">
                {stats?.total_users ?? 0}
              </span>
              <span className="text-xs text-slate-500 font-medium">Registered</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Users signed into the platform</p>
          </div>

          {/* Card 2: Paid Users & Conversion */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-xs transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Paid Customers
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-emerald-700 tracking-tight">
                {stats?.paid_users ?? 0}
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                {conversionRate} Conv.
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Users with completed payments</p>
          </div>

          {/* Card 3: Total Revenue */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-xs transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Total Revenue
              </span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-950 tracking-tight">
                ₹{Math.round(stats?.total_revenue_inr ?? 0).toLocaleString()}
              </span>
              {(stats?.total_revenue_usd ?? 0) > 0 && (
                <span className="text-xs font-semibold text-slate-500">
                  + ${Math.round(stats?.total_revenue_usd ?? 0)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Lifetime payments processed</p>
          </div>

          {/* Card 4: Resumes & Rankings Built */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-xs transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Total Output
              </span>
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-950 tracking-tight">
                {stats?.total_resumes ?? 0}
              </span>
              <span className="text-xs text-slate-500 font-medium">Resumes</span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 font-medium">
                {stats?.total_files_ranked ?? 0} Ranked
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Circulating Credits: {(stats?.total_credits_balance ?? 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Action Card: Add Credits to Any Email */}
        <div className="bg-white rounded-3xl border border-indigo-200 p-6 sm:p-7 shadow-xs mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-indigo-50/80 via-sky-50/40 to-transparent rounded-full -mr-20 -mt-20 pointer-events-none" />

          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Grant Credits to Any User
              </h3>
              <p className="text-xs text-slate-500">
                Instantly deposit credits into any registered user account. This action will be recorded in their history as{' '}
                <span className="font-semibold text-indigo-700">&quot;Credits by Admin&quot;</span>.
              </p>
            </div>
          </div>

          <form onSubmit={handleGrantCredits} className="mt-5 space-y-4 max-w-4xl">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              {/* Target Email */}
              <div className="md:col-span-5">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  User Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="e.g. candidate@example.com"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-xs text-slate-900 bg-white"
                />
              </div>

              {/* Credit Amount */}
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Credits to Add <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Coins className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(parseInt(e.target.value) || 0)}
                    required
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-xs font-bold text-slate-900 bg-white"
                  />
                </div>
              </div>

              {/* Reason / Admin Note */}
              <div className="md:col-span-4">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Admin Note / Reason
                </label>
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="e.g. Credits by Admin (Special Promotion)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 text-xs text-slate-900 bg-white"
                />
              </div>
            </div>

            {/* Quick Credit Select Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Quick Select:</span>
              {[
                { label: '+50 (1 Build)', val: 50 },
                { label: '+100 (2 Builds)', val: 100 },
                { label: '+200 (100 Rankings)', val: 200 },
                { label: '+500', val: 500 },
                { label: '+1,000', val: 1000 },
              ].map((chip) => (
                <button
                  type="button"
                  key={chip.val}
                  onClick={() => setCreditAmount(chip.val)}
                  className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition cursor-pointer ${
                    creditAmount === chip.val
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Submit Button & Messages */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Granting Credits...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Deposit Credits by Admin</span>
                  </>
                )}
              </button>

              {grantSuccessMsg && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>{grantSuccessMsg}</span>
                </div>
              )}

              {grantErrorMsg && (
                <div className="flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{grantErrorMsg}</span>
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Tabs for Directories & Logs */}
        <div className="flex items-center gap-2 border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-3 text-xs font-bold px-3 transition border-b-2 flex items-center gap-2 ${
              activeTab === 'users'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Users Directory ({usersList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`pb-3 text-xs font-bold px-3 transition border-b-2 flex items-center gap-2 ${
              activeTab === 'payments'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Recent Payments ({paymentsList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('grants')}
            className={`pb-3 text-xs font-bold px-3 transition border-b-2 flex items-center gap-2 ${
              activeTab === 'grants'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin Credit Grants ({grantsList.length})</span>
          </button>
        </div>

        {/* Tab 1: Users Directory */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {/* Table Search & Filter Bar */}
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search user by email or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterPaidOnly(!filterPaidOnly)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition cursor-pointer ${
                    filterPaidOnly
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {filterPaidOnly ? 'Showing: Paid Customers Only' : 'Filter: Paid Only'}
                </button>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                No users found matching your search.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">User Email</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Services Used</th>
                      <th className="px-5 py-3">Credits (Bal / Used / Bought)</th>
                      <th className="px-5 py-3">Joined Date</th>
                      <th className="px-5 py-3 text-right">Quick Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredUsers.map((u) => {
                      const builds = u.service_usage?.resume_builds ?? u.resumes_count ?? 0;
                      const filesRanked = u.service_usage?.files_ranked ?? 0;
                      const rankingRuns = u.service_usage?.ranking_runs ?? 0;
                      const coverLetters = u.service_usage?.cover_letters ?? 0;
                      const hasUsage = builds > 0 || filesRanked > 0 || rankingRuns > 0 || coverLetters > 0;

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-slate-900">{u.email}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{u.id}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            {u.is_paid ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Paid Customer
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                Free Tier
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            {!hasUsage ? (
                              <span className="text-[11px] text-slate-400">No service usage yet</span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {builds > 0 && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                                    Builder: {builds}x
                                  </span>
                                )}
                                {(filesRanked > 0 || rankingRuns > 0) && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    Ranker: {filesRanked > 0 ? `${filesRanked} files` : `${rankingRuns}x`}
                                    {filesRanked > 0 && rankingRuns > 0 ? ` (${rankingRuns} runs)` : ''}
                                  </span>
                                )}
                                {coverLetters > 0 && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                                    Cover Letter: {coverLetters}x
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900">{u.current_balance}</span>
                              <span className="text-[10px] text-slate-400">bal</span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-600">{u.total_consumed}</span>
                              <span className="text-[10px] text-slate-400">used</span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-600">{u.total_purchased}</span>
                              <span className="text-[10px] text-slate-400">bought</span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-slate-400 text-[11px]">
                            {new Date(u.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setTargetEmail(u.email);
                                window.scrollTo({ top: 180, behavior: 'smooth' });
                              }}
                              className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition cursor-pointer"
                            >
                              + Add Credits
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Recent Payments */}
        {activeTab === 'payments' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {paymentsList.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                No payments processed yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Order ID</th>
                      <th className="px-5 py-3">User</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Credits Granted</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {paymentsList.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-mono text-[11px] text-slate-800">
                          {p.razorpay_order_id}
                        </td>
                        <td className="px-5 py-3.5 text-slate-900 font-semibold">
                          {p.user_email || `User (${p.user_id.slice(0, 8)})`}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-slate-900">
                          {p.currency === 'USD' ? `$${p.amount / 100}` : `₹${p.amount / 100}`}
                        </td>
                        <td className="px-5 py-3.5 text-indigo-700 font-bold">
                          +{p.credits_purchased} Credits
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              p.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-400 text-[11px]">
                          {new Date(p.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Admin Credit Grants Log */}
        {activeTab === 'grants' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {grantsList.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                No admin credit additions logged yet. Use the form above to grant credits to any user.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Recipient</th>
                      <th className="px-5 py-3">Credits Granted</th>
                      <th className="px-5 py-3">Balance After</th>
                      <th className="px-5 py-3">Description / Note</th>
                      <th className="px-5 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {grantsList.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 font-bold text-slate-900">
                          {g.user_email || `User (${g.user_id.slice(0, 8)})`}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                            +{g.amount} Credits
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {g.balance_after} Credits
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">
                          <div>{g.description}</div>
                          {g.metadata?.note && g.metadata.note !== g.description && (
                            <div className="text-[10px] text-slate-400 italic">
                              Note: {g.metadata.note}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-slate-400 text-[11px]">
                          {new Date(g.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
