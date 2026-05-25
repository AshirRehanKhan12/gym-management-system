import { useEffect, useMemo, useState } from 'react';
import { NavLink, Route, Routes, Navigate } from 'react-router-dom';
import {
  Activity,
  BadgeCheck,
  Dumbbell,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  RefreshCcw,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import api from './api/client';

const emptyMember = {
  name: '',
  email: '',
  phone: '',
  gender: 'Other',
  dob: '',
  address: '',
  emergencyContact: '',
  notes: '',
  plan: '',
  status: 'Active',
};

const emptyPlan = {
  name: '',
  price: '',
  duration: '',
  description: '',
  active: true,
};

function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function currency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function App() {
  const [message, setMessage] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [authLoading, setAuthLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('gym_token') || '');
  const [user, setUser] = useState(null);
  const isAdmin = user?.role === 'admin';
  const isTrainer = user?.role === 'trainer';

  const notify = (type, text) => {
    setMessage({ type, text });
    window.clearTimeout(window.__gymToastTimer);
    window.__gymToastTimer = window.setTimeout(() => setMessage(null), 3200);
  };

  const triggerRefresh = () => setRefreshTick((value) => value + 1);

  useEffect(() => {
    let active = true;

    async function validateSession() {
      if (!token) {
        if (active) {
          setUser(null);
          setAuthLoading(false);
        }
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        if (active) {
          setUser(data);
          setAuthLoading(false);
        }
      } catch {
        localStorage.removeItem('gym_token');
        if (active) {
          setToken('');
          setUser(null);
          setAuthLoading(false);
        }
      }
    }

    validateSession();
    return () => {
      active = false;
    };
  }, [token]);

  const handleLogin = async ({ email, password }) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('gym_token', data.token);
    setToken(data.token);
    setUser(data.user);
    notify('success', 'Logged in successfully');
  };

  const handleSignup = async ({ name, email, password }) => {
    const { data } = await api.post('/auth/signup', { name, email, password });
    localStorage.setItem('gym_token', data.token);
    setToken(data.token);
    setUser(data.user);
    notify('success', 'Account created');
  };

  const logout = () => {
    localStorage.removeItem('gym_token');
    setToken('');
    setUser(null);
    notify('success', 'Logged out');
  };

  if (authLoading) {
    return (
      <div className="auth-shell">
        <div className="panel auth-panel">
          <Loader2 className="spin" size={20} />
          <p>Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return <AuthPage onLogin={handleLogin} onSignup={handleSignup} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Dumbbell size={22} />
          </div>
          <div>
            <h1>Gym Pro</h1>
            <p>Management Console</p>
          </div>
        </div>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink to="/attendance" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Activity size={18} /> Attendance
          </NavLink>
          {isAdmin || isTrainer ? (
            <NavLink to="/members" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Users size={18} /> Members
            </NavLink>
          ) : null}
          {isAdmin ? (
            <>
              <NavLink to="/plans" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <BadgeCheck size={18} /> Plans
              </NavLink>
              <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Shield size={18} /> Admin
              </NavLink>
            </>
          ) : null}
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>Gym Management System</h2>
            <p>Welcome, {user.name}. Role: {String(user.role || 'user').charAt(0).toUpperCase() + String(user.role || 'user').slice(1)}</p>
          </div>
          <div className="topbar-actions">
            <button className="button secondary" onClick={triggerRefresh}>
              <RefreshCcw size={16} /> Refresh data
            </button>
            <button className="button secondary" onClick={logout}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        </header>

        {message ? <div className={`toast ${message.type}`}>{message.text}</div> : null}

        <Routes>
          <Route path="/" element={<DashboardPage refreshTick={refreshTick} notify={notify} />} />
          <Route path="/members" element={(isAdmin || isTrainer) ? <MembersPage notify={notify} onChanged={triggerRefresh} canEdit={isAdmin} /> : <Navigate to="/" replace />} />
          <Route path="/plans" element={isAdmin ? <PlansPage notify={notify} onChanged={triggerRefresh} /> : <Navigate to="/" replace />} />
          <Route path="/attendance" element={<AttendancePage notify={notify} onChanged={triggerRefresh} canManage={isAdmin || isTrainer} />} />
          <Route path="/admin" element={isAdmin ? <AdminPage notify={notify} onChanged={triggerRefresh} refreshTick={refreshTick} /> : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function AuthPage({ onLogin, onSignup }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      setError('');
      if (mode === 'login') {
        await onLogin({ email: form.email, password: form.password });
      } else {
        await onSignup(form);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to continue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="panel auth-panel">
        <div className="brand auth-brand">
          <div className="brand-icon">
            <Dumbbell size={22} />
          </div>
          <div>
            <h1>Gym Pro</h1>
            <p>{mode === 'login' ? 'Login' : 'Create account'}</p>
          </div>
        </div>

        <h3>{mode === 'login' ? 'Sign in to continue' : 'Create a user account'}</h3>
        <p>{mode === 'login' ? 'Admins and users both login here.' : 'New accounts are created with User role.'}</p>

        {error ? <div className="notice error">{error}</div> : null}

        <form className="form-grid auth-form" onSubmit={submit}>
          {mode === 'signup' ? (
            <Field
              label="Name"
              value={form.name}
              onChange={(value) => setForm({ ...form, name: value })}
              required
            />
          ) : null}
          <Field
            label="Email"
            type="email"
            value={form.email}
            onChange={(value) => setForm({ ...form, email: value })}
            required
          />
          <Field
            label="Password"
            type="password"
            value={form.password}
            onChange={(value) => setForm({ ...form, password: value })}
            required
          />
          <div className="form-actions full-width">
            <button className="button primary" type="submit" disabled={loading}>
              {loading ? <Loader2 className="spin" size={16} /> : null}
              {mode === 'login' ? 'Login' : 'Sign up'}
            </button>
            <button className="button secondary" type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? 'Create account' : 'Back to login'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function DashboardPage({ refreshTick }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        const { data } = await api.get('/dashboard/stats');
        if (active) {
          setStats(data);
          setError('');
        }
      } catch (err) {
        if (active) setError(err?.response?.data?.message || 'Unable to load dashboard');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const statCards = useMemo(() => [
    { label: 'Total Members', value: stats?.memberCount ?? 0, icon: Users, accent: 'blue' },
    { label: 'Active Members', value: stats?.activeMembers ?? 0, icon: BadgeCheck, accent: 'green' },
    { label: 'Plans', value: stats?.planCount ?? 0, icon: FileText, accent: 'purple' },
    { label: 'Check-ins Today', value: stats?.attendanceToday ?? 0, icon: Activity, accent: 'orange' },
  ], [stats]);

  return (
    <section className="page">
      <div className="grid stats-grid">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Overview</h3>
            <p>Live summary of the gym operation.</p>
          </div>
          {loading ? <Loader2 className="spin" size={18} /> : null}
        </div>

        {error ? <div className="notice error">{error}</div> : null}

        <div className="two-column">
          <div className="card-soft">
            <h4>Quick snapshot</h4>
            <ul className="summary-list">
              <li><span>Members</span><strong>{stats?.memberCount ?? 0}</strong></li>
              <li><span>Active</span><strong>{stats?.activeMembers ?? 0}</strong></li>
              <li><span>Inactive</span><strong>{stats?.inactiveMembers ?? 0}</strong></li>
              <li><span>Plans</span><strong>{stats?.planCount ?? 0}</strong></li>
            </ul>
          </div>

          <div className="card-soft">
            <h4>Recent check-ins</h4>
            <div className="table-wrap compact">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Plan</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats?.recentAttendance || []).map((item) => (
                    <tr key={item._id}>
                      <td>{item.member?.name || 'Deleted member'}</td>
                      <td>{item.member?.plan?.name || '-'}</td>
                      <td>{formatDateTime(item.checkInAt)}</td>
                    </tr>
                  ))}
                  {!stats?.recentAttendance?.length ? (
                    <tr><td colSpan="3" className="empty-cell">No attendance records yet.</td></tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MembersPage({ notify, onChanged, canEdit }) {
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyMember);

  async function loadMembers(query = '') {
    const { data } = await api.get('/members', { params: query ? { q: query } : {} });
    setMembers(data);
  }

  async function loadPlans() {
    const { data } = await api.get('/plans');
    setPlans(data);
  }

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        setLoading(true);
        await Promise.all([loadMembers(), loadPlans()]);
      } catch (err) {
        if (active) notify('error', err?.response?.data?.message || 'Unable to load members');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => { active = false; };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyMember);
  };

  const editMember = (member) => {
    setEditingId(member._id);
    setForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      gender: member.gender || 'Other',
      dob: member.dob ? String(member.dob).slice(0, 10) : '',
      address: member.address || '',
      emergencyContact: member.emergencyContact || '',
      notes: member.notes || '',
      plan: member.plan?._id || '',
      status: member.status || 'Active',
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...form,
        plan: form.plan || undefined,
        dob: form.dob || undefined,
      };

      if (editingId) {
        await api.put(`/members/${editingId}`, payload);
        notify('success', 'Member updated');
      } else {
        await api.post('/members', payload);
        notify('success', 'Member added');
      }

      await loadMembers(search);
      resetForm();
      onChanged();
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to save member');
    } finally {
      setSaving(false);
    }
  };

  const removeMember = async (id) => {
    if (!window.confirm('Delete this member?')) return;
    try {
      await api.delete(`/members/${id}`);
      notify('success', 'Member deleted');
      await loadMembers(search);
      onChanged();
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to delete member');
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      await loadMembers(search);
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to search members');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Members</h3>
            <p>Create, update, search, and manage member profiles.</p>
          </div>
          {canEdit ? (
            <button className="button secondary" onClick={resetForm} type="button">
              <Plus size={16} /> New member
            </button>
          ) : null}
        </div>

        <form className="inline-search" onSubmit={handleSearch}>
          <input
            className="input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone"
          />
          <button className="button secondary" type="submit">Search</button>
        </form>

        {canEdit ? (
          <form className="form-grid" onSubmit={submit}>
            <Field label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
            <Field label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} required />
            <Field label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} required />
            <SelectField label="Gender" value={form.gender} onChange={(value) => setForm({ ...form, gender: value })} options={['Male', 'Female', 'Other']} />
            <Field label="Date of birth" type="date" value={form.dob} onChange={(value) => setForm({ ...form, dob: value })} />
            <SelectField label="Plan" value={form.plan} onChange={(value) => setForm({ ...form, plan: value })} options={[{ label: 'No plan', value: '' }, ...plans.map((plan) => ({ label: `${plan.name} - ${currency(plan.price)}`, value: plan._id }))]} />
            <SelectField label="Status" value={form.status} onChange={(value) => setForm({ ...form, status: value })} options={['Active', 'Inactive']} />
            <Field label="Emergency contact" value={form.emergencyContact} onChange={(value) => setForm({ ...form, emergencyContact: value })} />
            <div className="field full-width">
              <label>Address</label>
              <textarea className="input textarea" rows="3" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="field full-width">
              <label>Notes</label>
              <textarea className="input textarea" rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="form-actions full-width">
              <button className="button primary" type="submit" disabled={saving}>
                {saving ? <Loader2 className="spin" size={16} /> : null}
                {editingId ? 'Update member' : 'Save member'}
              </button>
              {editingId ? (
                <button className="button secondary" type="button" onClick={resetForm}>Cancel edit</button>
              ) : null}
            </div>
          </form>
        ) : (
          <div className="notice">Trainers can view members but cannot create or edit member profiles.</div>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member._id}>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                  <td>{member.phone}</td>
                  <td>{member.plan?.name || '-'}</td>
                  <td><span className={`status ${member.status === 'Active' ? 'green' : 'gray'}`}>{member.status}</span></td>
                  <td>{formatDate(member.joinDate)}</td>
                  <td className="actions">
                    {canEdit ? (
                      <>
                        <button className="icon-button" type="button" onClick={() => editMember(member)}>Edit</button>
                        <button className="icon-button danger" type="button" onClick={() => removeMember(member._id)}>
                          <Trash2 size={14} /> Delete
                        </button>
                      </>
                    ) : (
                      <span className="muted">View only</span>
                    )}
                  </td>
                </tr>
              ))}
              {!members.length && !loading ? <tr><td colSpan="7" className="empty-cell">No members found.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function PlansPage({ notify, onChanged }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyPlan);

  async function loadPlans() {
    const { data } = await api.get('/plans');
    setPlans(data);
  }

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        setLoading(true);
        await loadPlans();
      } catch (err) {
        if (active) notify('error', err?.response?.data?.message || 'Unable to load plans');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => { active = false; };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyPlan);
  };

  const editPlan = (plan) => {
    setEditingId(plan._id);
    setForm({
      name: plan.name || '',
      price: plan.price ?? '',
      duration: plan.duration ?? '',
      description: plan.description || '',
      active: !!plan.active,
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/plans/${editingId}`, form);
        notify('success', 'Plan updated');
      } else {
        await api.post('/plans', form);
        notify('success', 'Plan created');
      }
      await loadPlans();
      resetForm();
      onChanged();
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to save plan');
    } finally {
      setSaving(false);
    }
  };

  const removePlan = async (id) => {
    if (!window.confirm('Delete this plan? Members using it will be unassigned.')) return;
    try {
      await api.delete(`/plans/${id}`);
      notify('success', 'Plan deleted');
      await loadPlans();
      onChanged();
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to delete plan');
    }
  };

  return (
    <section className="page">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Plans</h3>
            <p>Manage subscription tiers and pricing.</p>
          </div>
          <button className="button secondary" onClick={resetForm} type="button">
            <Plus size={16} /> New plan
          </button>
        </div>

        <form className="form-grid" onSubmit={submit}>
          <Field label="Plan name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
          <Field label="Price" type="number" min="0" value={form.price} onChange={(value) => setForm({ ...form, price: value })} required />
          <Field label="Duration (months)" type="number" min="1" value={form.duration} onChange={(value) => setForm({ ...form, duration: value })} required />
          <SelectField label="Active" value={String(form.active)} onChange={(value) => setForm({ ...form, active: value === 'true' })} options={[{ label: 'Active', value: 'true' }, { label: 'Inactive', value: 'false' }]} />
          <div className="field full-width">
            <label>Description</label>
            <textarea className="input textarea" rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-actions full-width">
            <button className="button primary" type="submit" disabled={saving}>
              {saving ? <Loader2 className="spin" size={16} /> : null}
              {editingId ? 'Update plan' : 'Save plan'}
            </button>
            {editingId ? <button className="button secondary" type="button" onClick={resetForm}>Cancel edit</button> : null}
          </div>
        </form>

        <div className="grid cards-grid">
          {plans.map((plan) => (
            <article key={plan._id} className="plan-card">
              <div className="plan-card-head">
                <div>
                  <h4>{plan.name}</h4>
                  <p>{plan.description || 'No description provided.'}</p>
                </div>
                <span className={`status ${plan.active ? 'green' : 'gray'}`}>{plan.active ? 'Active' : 'Inactive'}</span>
              </div>
              <div className="plan-meta">
                <strong>{currency(plan.price)}</strong>
                <span>{plan.duration} month{plan.duration > 1 ? 's' : ''}</span>
              </div>
              <div className="actions">
                <button className="icon-button" type="button" onClick={() => editPlan(plan)}>Edit</button>
                <button className="icon-button danger" type="button" onClick={() => removePlan(plan._id)}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </article>
          ))}
          {!plans.length && !loading ? <div className="empty-state">No plans available.</div> : null}
        </div>
      </div>
    </section>
  );
}

function AttendancePage({ notify, onChanged, canManage }) {
  const [attendance, setAttendance] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ memberId: '', notes: '' });

  async function loadAttendance() {
    const { data } = await api.get('/attendance');
    setAttendance(data);
  }

  async function loadMembers() {
    const { data } = await api.get('/members');
    setMembers(data.filter((member) => member.status === 'Active'));
  }

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        setLoading(true);
        await Promise.all([loadAttendance(), loadMembers()]);
      } catch (err) {
        if (active) notify('error', err?.response?.data?.message || 'Unable to load attendance');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => { active = false; };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await api.post('/attendance', form);
      notify('success', 'Attendance logged');
      setForm({ memberId: '', notes: '' });
      await loadAttendance();
      onChanged();
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to log attendance');
    } finally {
      setSaving(false);
    }
  };

  const removeAttendance = async (id) => {
    if (!window.confirm('Delete this attendance record?')) return;
    try {
      await api.delete(`/attendance/${id}`);
      notify('success', 'Attendance deleted');
      await loadAttendance();
      onChanged();
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to delete attendance');
    }
  };

  return (
    <section className="page">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Attendance</h3>
            <p>Check members in and review recent activity.</p>
          </div>
        </div>

        {canManage ? (
          <form className="form-grid attendance-form" onSubmit={submit}>
            <SelectField
              label="Member"
              value={form.memberId}
              onChange={(value) => setForm({ ...form, memberId: value })}
              options={[{ label: 'Select a member', value: '' }, ...members.map((member) => ({ label: `${member.name} - ${member.plan?.name || 'No plan'}`, value: member._id }))]}
              required
            />
            <div className="field full-width">
              <label>Notes</label>
              <textarea className="input textarea" rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional remarks" />
            </div>
            <div className="form-actions full-width">
              <button className="button primary" type="submit" disabled={saving}>
                {saving ? <Loader2 className="spin" size={16} /> : null}
                Log attendance
              </button>
            </div>
          </form>
        ) : (
          <div className="notice">Users can view attendance history. Only admins can add or delete records.</div>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Plan</th>
                <th>Check-in time</th>
                <th>Notes</th>
                {canManage ? <th>Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {attendance.map((item) => (
                <tr key={item._id}>
                  <td>{item.member?.name || 'Deleted member'}</td>
                  <td>{item.member?.plan?.name || '-'}</td>
                  <td>{formatDateTime(item.checkInAt)}</td>
                  <td>{item.notes || '-'}</td>
                  {canManage ? (
                    <td className="actions">
                      <button className="icon-button danger" type="button" onClick={() => removeAttendance(item._id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
              {!attendance.length && !loading ? <tr><td colSpan={canManage ? 5 : 4} className="empty-cell">No attendance records yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function AdminPage({ notify, onChanged, refreshTick }) {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [members, setMembers] = useState([]);

  async function loadData() {
    const [{ data: overviewData }, { data: membersData }] = await Promise.all([
      api.get('/admin/overview'),
      api.get('/members'),
    ]);
    setOverview(overviewData);
    setMembers(membersData.slice(0, 8));
  }

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        setLoading(true);
        await loadData();
      } catch (err) {
        if (active) {
          notify('error', err?.response?.data?.message || 'Unable to load admin data');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const setMemberStatus = async (member, status) => {
    try {
      await api.patch(`/admin/members/${member._id}/status`, { status });
      notify('success', `${member.name} is now ${status}`);
      await loadData();
      onChanged();
    } catch (err) {
      notify('error', err?.response?.data?.message || 'Unable to update member status');
    }
  };

  return (
    <section className="page">
      <div className="grid stats-grid">
        <StatCard label="Total Members" value={overview?.totalMembers ?? 0} icon={Users} accent="blue" />
        <StatCard label="Active Plans" value={overview?.activePlans ?? 0} icon={BadgeCheck} accent="green" />
        <StatCard label="Check-ins Today" value={overview?.checkInsToday ?? 0} icon={Activity} accent="orange" />
        <StatCard label="This Month" value={overview?.checkInsThisMonth ?? 0} icon={FileText} accent="purple" />
      </div>

      <div className="panel">
        <div className="panel-header">
          <div>
            <h3>Admin Controls</h3>
            <p>Quick actions and system summary.</p>
          </div>
          {loading ? <Loader2 className="spin" size={18} /> : null}
        </div>

        <div className="two-column">
          <div className="card-soft">
            <h4>Most used plans</h4>
            <ul className="summary-list">
              {(overview?.topPlans || []).map((plan) => (
                <li key={plan.planId}><span>{plan.planName}</span><strong>{plan.members} members</strong></li>
              ))}
              {!overview?.topPlans?.length ? <li><span>No plan usage yet</span><strong>-</strong></li> : null}
            </ul>
          </div>

          <div className="card-soft">
            <h4>Recent members</h4>
            <ul className="summary-list">
              {(overview?.recentMembers || []).map((member) => (
                <li key={member._id}><span>{member.name}</span><strong>{member.plan?.name || 'No plan'}</strong></li>
              ))}
              {!overview?.recentMembers?.length ? <li><span>No members yet</span><strong>-</strong></li> : null}
            </ul>
          </div>
        </div>

        <div className="table-wrap" style={{ marginTop: 18 }}>
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Quick action</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member._id}>
                  <td>{member.name}</td>
                  <td>{member.plan?.name || '-'}</td>
                  <td>
                    <span className={`status ${member.status === 'Active' ? 'green' : 'gray'}`}>
                      {member.status}
                    </span>
                  </td>
                  <td>{formatDate(member.joinDate)}</td>
                  <td className="actions">
                    {member.status === 'Active' ? (
                      <button className="icon-button danger" type="button" onClick={() => setMemberStatus(member, 'Inactive')}>
                        Set inactive
                      </button>
                    ) : (
                      <button className="icon-button" type="button" onClick={() => setMemberStatus(member, 'Active')}>
                        Set active
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!members.length && !loading ? <tr><td colSpan="5" className="empty-cell">No members available.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function StatCard({ label, value, icon: Icon, accent }) {
  return (
    <article className={`stat-card ${accent}`}>
      <div className="stat-icon"><Icon size={20} /></div>
      <div>
        <p>{label}</p>
        <h3>{value}</h3>
      </div>
    </article>
  );
}

function Field({ label, value, onChange, type = 'text', required = false, min = undefined }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input className="input" type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} min={min} />
    </div>
  );
}

function SelectField({ label, value, onChange, options = [], required = false }) {
  const normalized = options.map((option) => (typeof option === 'string' ? { label: option, value: option } : option));
  return (
    <div className="field">
      <label>{label}</label>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)} required={required}>
        {normalized.map((option) => (
          <option key={`${label}-${option.value}`} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

export default App;
