import { useState } from "react";
import api from "../services/api";
const logo = "/AlBayanLogo.png";
import { Mail, Lock, LogIn, Eye, EyeOff, AlertCircle } from "lucide-react";
import { bdYear } from "../utils/bdTime";
import Bi from "../components/Bi";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post("/auth/login", {
        email,
        password,
      });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("teacher", JSON.stringify(res.data.teacher));
      if (res.data.teacher.role === "admin") {
        window.location.href = "/dashboard";
      } else if (res.data.teacher.role === "teacher") {
        window.location.href = "/exam/results";
      } else {
        window.location.href = "/dashboard";
      }
    } catch (error) {
      setError(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen auth-backdrop flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-purple-500/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full translate-x-1/2 translate-y-1/2 blur-3xl" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg h-full bg-white/[0.02] rounded-full blur-3xl" />

      {/* Card */}
      <div className="relative w-full max-w-md">
        <div className="accent-top bg-white/10 backdrop-blur-2xl border border-white/15 rounded-3xl p-8 md:p-10 shadow-2xl shadow-black/30 ring-1 ring-inset ring-white/5">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-white shadow-lg shadow-black/20 ring-1 ring-white/40 flex items-center justify-center"><img src={logo} alt="Al Bayan Institute" className="w-14 h-14 object-contain" /></div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Al Bayan Institute</h1>
            <p className="text-indigo-200/70 mt-2 text-sm">Institute Management System / প্রতিষ্ঠান ব্যবস্থাপনা</p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-indigo-200/80 mb-1.5 uppercase tracking-wider">
                <Bi en="Email Address" bn="ইমেইল" />
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-300/50" />
                <input
                  type="email"
                  placeholder="teacher@school.com"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 text-white placeholder:text-indigo-300/30 rounded-xl text-sm outline-none focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-400/10 transition-all"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(""); }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-indigo-200/80 mb-1.5 uppercase tracking-wider">
                <Bi en="Password" bn="পাসওয়ার্ড" />
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-300/50" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-11 py-3 bg-white/5 border border-white/10 text-white placeholder:text-indigo-300/30 rounded-xl text-sm outline-none focus:border-indigo-400/50 focus:ring-2 focus:ring-indigo-400/10 transition-all"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-indigo-300/50 hover:text-indigo-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Button */}
            <button
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 btn-shine bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 ring-1 ring-inset ring-white/15 disabled:opacity-50 text-white py-3 rounded-xl font-semibold text-sm transition-all shadow-xl shadow-indigo-500/20"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in... / লগইন হচ্ছে...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <Bi en="Sign In" bn="লগইন" />
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="text-center mt-8">
            <p className="text-indigo-200/40 text-xs">
              &copy; {bdYear()} Al Bayan Institute
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
