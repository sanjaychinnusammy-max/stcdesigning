/* Login & Registration Modal (Customer & Tailor Shop Onboarding) */

function AuthModal({ isOpen, initialMode = "login", onClose, onAuthSuccess }) {
  const [mode, setMode] = React.useState(initialMode);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "customer",
    shop_name: "",
    shop_city: "",
    shop_specialty: "",
  });
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    setMode(initialMode);
    setError("");
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res =
        mode === "login"
          ? await window.StyleStitchAPI.login({ email: form.email, password: form.password })
          : await window.StyleStitchAPI.register(form);
      window.StyleStitchAPI.setToken(res.access_token);
      onAuthSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (email, password) => {
    setLoading(true);
    setError("");
    try {
      const res = await window.StyleStitchAPI.login({ email, password });
      window.StyleStitchAPI.setToken(res.access_token);
      onAuthSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-obsidian/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white border border-champagne/40 p-6 sm:p-8 shadow-2xl space-y-5 relative animate-fade-up">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-sm"
        >
          ✕
        </button>

        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">
            StyleStitch Account
          </div>
          <h3 className="font-serif text-3xl font-bold text-obsidian mt-1">
            {mode === "login" ? "Welcome Back" : "Create Your Account"}
          </h3>
        </div>

        <div className="flex rounded-full bg-alabaster p-1 border border-neutral-200">
          <button
            onClick={() => setMode("login")}
            className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
              mode === "login" ? "bg-obsidian text-champagne-light" : "text-neutral-600"
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => setMode("register")}
            className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
              mode === "register" ? "bg-obsidian text-champagne-light" : "text-neutral-600"
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "register" && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: "customer" })}
                  className={`py-2 rounded-xl text-xs font-semibold border ${
                    form.role === "customer"
                      ? "bg-champagne/20 border-champagne text-obsidian"
                      : "border-neutral-200 text-neutral-600"
                  }`}
                >
                  Customer Account
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: "tailor" })}
                  className={`py-2 rounded-xl text-xs font-semibold border ${
                    form.role === "tailor"
                      ? "bg-champagne/20 border-champagne text-obsidian"
                      : "border-neutral-200 text-neutral-600"
                  }`}
                >
                  Tailoring Shop Partner
                </button>
              </div>
              <input
                required
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Phone Number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
              {form.role === "tailor" && (
                <div className="space-y-2 p-3 rounded-xl bg-alabaster border border-champagne/30">
                  <input
                    required
                    placeholder="Tailoring Shop Name"
                    value={form.shop_name}
                    onChange={(e) => setForm({ ...form, shop_name: e.target.value })}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm bg-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="City"
                      value={form.shop_city}
                      onChange={(e) => setForm({ ...form, shop_city: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm bg-white"
                    />
                    <input
                      placeholder="Specialty"
                      value={form.shop_specialty}
                      onChange={(e) => setForm({ ...form, shop_specialty: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm bg-white"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <input
            required
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Password (min 6 chars)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
          />

          <button
            disabled={loading}
            type="submit"
            className="w-full py-2.5 rounded-full bg-obsidian hover:bg-champagne hover:text-obsidian text-champagne-light font-semibold text-sm transition"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <div className="pt-3 border-t border-neutral-200 space-y-2">
          <div className="text-[11px] uppercase tracking-widest text-neutral-500 font-semibold">
            Quick Demo Access
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickLogin("ananya@stylestitch.demo", "StyleStitch123!")}
              className="py-1.5 px-2 rounded-xl bg-alabaster border border-neutral-300 hover:border-champagne text-[11px] font-semibold"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => quickLogin("atelier@stylestitch.demo", "Tailor123!")}
              className="py-1.5 px-2 rounded-xl bg-alabaster border border-neutral-300 hover:border-champagne text-[11px] font-semibold"
            >
              Tailor Shop
            </button>
            <button
              type="button"
              onClick={() => quickLogin("admin@stylestitch.demo", "Admin123!")}
              className="py-1.5 px-2 rounded-xl bg-alabaster border border-neutral-300 hover:border-champagne text-[11px] font-semibold"
            >
              Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

window.AuthModal = AuthModal;
