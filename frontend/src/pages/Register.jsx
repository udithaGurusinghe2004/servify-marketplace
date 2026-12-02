import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { categoryAPI } from '../services/api';
import { Wrench, Lock, Mail, User, Phone, MapPin, ShieldAlert, Briefcase } from 'lucide-react';

export const Register = () => {
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(searchParams.get('role') || 'customer');
  const [categories, setCategories] = useState([]);

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Colombo');
  const [street, setStreet] = useState('');

  // Provider specific fields
  const [categoryId, setCategoryId] = useState('');
  const [skills, setSkills] = useState('');
  const [hourlyRate, setHourlyRate] = useState('30');
  const [experienceYears, setExperienceYears] = useState('3');
  const [bio, setBio] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await categoryAPI.getAll();
        setCategories(res.data?.data || []);
        if (res.data?.data?.length > 0) {
          setCategoryId(res.data.data[0]._id);
        }
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    };
    loadCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        name,
        email,
        password,
        role,
        phone,
        city,
        address: { street, city },
      };

      if (role === 'provider') {
        const selectedCat = categories.find((c) => c._id === categoryId);
        payload.categoryId = categoryId;
        payload.categoryName = selectedCat ? selectedCat.name : '';
        payload.skills = skills.split(',').map((s) => s.trim()).filter(Boolean);
        payload.hourlyRate = Number(hourlyRate);
        payload.experienceYears = Number(experienceYears);
        payload.bio = bio;
      }

      const createdUser = await register(payload);
      if (createdUser.role === 'provider') {
        navigate('/provider/dashboard');
      } else {
        navigate('/customer/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full space-y-6 bg-base-100 p-8 rounded-3xl shadow-xl border border-base-200">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20 mb-3">
            <Wrench className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-base-content">Create a Servify Account</h2>
          <p className="text-xs text-base-content/60 mt-1">Select your account role to continue</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 p-1 bg-base-200 rounded-2xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`py-2.5 rounded-xl transition-all ${
              role === 'customer'
                ? 'bg-base-100 text-emerald-600 shadow-sm'
                : 'text-base-content/60 hover:text-base-content'
            }`}
          >
            I Need a Service (Customer)
          </button>
          <button
            type="button"
            onClick={() => setRole('provider')}
            className={`py-2.5 rounded-xl transition-all ${
              role === 'provider'
                ? 'bg-base-100 text-emerald-600 shadow-sm'
                : 'text-base-content/60 hover:text-base-content'
            }`}
          >
            I Provide Services (Specialist)
          </button>
        </div>

        {error && (
          <div className="alert alert-error text-xs py-2.5 rounded-xl text-white">
            <ShieldAlert className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-base-content/80 block mb-1">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-3 text-base-content/40" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="input input-sm input-bordered w-full pl-9 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-base-content/80 block mb-1">Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-base-content/40" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="input input-sm input-bordered w-full pl-9 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-base-content/80 block mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-base-content/40" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input input-sm input-bordered w-full pl-9 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-base-content/80 block mb-1">Contact Phone *</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3 text-base-content/40" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  className="input input-sm input-bordered w-full pl-9 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-base-content/80 block mb-1">City / Region *</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="select select-sm select-bordered w-full rounded-xl text-xs"
              >
                <option value="Colombo">Colombo</option>
                <option value="Kandy">Kandy</option>
                <option value="Galle">Galle</option>
                <option value="Gampaha">Gampaha</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-base-content/80 block mb-1">Street Address</label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-3 text-base-content/40" />
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Street / locality"
                  className="input input-sm input-bordered w-full pl-9 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          {/* Provider Specific Section */}
          {role === 'provider' && (
            <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 space-y-3 animate-fade-in">
              <div className="flex items-center space-x-2 text-emerald-800 font-bold text-xs">
                <Briefcase className="w-4 h-4" />
                <span>Service Specialization Profile</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-base-content/80 block mb-1">Primary Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="select select-sm select-bordered w-full rounded-xl text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-base-content/80 block mb-1">Hourly Rate ($/hr) *</label>
                  <input
                    type="number"
                    min="15"
                    max="200"
                    required
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className="input input-sm input-bordered w-full rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-base-content/80 block mb-1">Years of Experience</label>
                  <input
                    type="number"
                    min="0"
                    max="40"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="input input-sm input-bordered w-full rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-base-content/80 block mb-1">
                    Skills (comma separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Wiring, DB Board, Short Circuits"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    className="input input-sm input-bordered w-full rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-base-content/80 block mb-1">Brief Bio / Experience</label>
                <textarea
                  rows={2}
                  placeholder="Describe your expertise, certifications, and service focus..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="textarea textarea-sm textarea-bordered w-full rounded-xl text-xs"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary bg-emerald-600 hover:bg-emerald-700 text-white w-full rounded-xl border-none text-sm mt-4"
          >
            {loading ? 'Creating Account...' : `Register as ${role === 'provider' ? 'Service Specialist' : 'Customer'}`}
          </button>
        </form>

        <p className="text-center text-xs text-base-content/60">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-600 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};
