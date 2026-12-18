/* Main StyleStitch Application Shell */

function App() {
  const { BrandLogo } = window.StyleStitchVisuals;
  const [view, setView] = React.useState("home"); // home | studio | customer | tailor | admin
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [user, setUser] = React.useState(null);
  const [authModal, setAuthModal] = React.useState({ open: false, mode: "login" });

  const [fabrics, setFabrics] = React.useState([]);
  const [shops, setShops] = React.useState([]);
  const [designs, setDesigns] = React.useState([]);
  const [reviews, setReviews] = React.useState([]);
  const [categories, setCategories] = React.useState({});
  const [aiStatus, setAiStatus] = React.useState(null);
  const [wishlistIds, setWishlistIds] = React.useState([]);
  const [studioSeed, setStudioSeed] = React.useState(null);

  const loadMarketplace = async () => {
    const [catRes, fabRes, shopRes, desRes, revRes, aiRes] = await Promise.all([
      window.StyleStitchAPI.getCategories(),
      window.StyleStitchAPI.getFabrics(),
      window.StyleStitchAPI.getShops(),
      window.StyleStitchAPI.getDesigns(),
      window.StyleStitchAPI.getReviews(),
      window.StyleStitchAPI.getAiStatus(),
    ]);
    setCategories(catRes);
    setFabrics(fabRes.fabrics || []);
    setShops(shopRes.shops || []);
    setDesigns(desRes.designs || []);
    setReviews(revRes.reviews || []);
    setAiStatus(aiRes);
  };

  const syncAuth = async () => {
    if (!window.StyleStitchAPI.getToken()) return;
    try {
      const me = await window.StyleStitchAPI.getMe();
      setUser(me.user);
      const w = await window.StyleStitchAPI.getWishlist().catch(() => ({ wishlist: [] }));
      setWishlistIds((w.wishlist || []).map((f) => f.id));
    } catch {
      window.StyleStitchAPI.setToken("");
      setUser(null);
    }
  };

  React.useEffect(() => {
    loadMarketplace();
    syncAuth();
  }, []);

  const handleToggleWishlist = async (fabricId) => {
    if (!user) {
      setAuthModal({ open: true, mode: "login" });
      return;
    }
    try {
      const res = await window.StyleStitchAPI.toggleWishlist(fabricId);
      setWishlistIds((prev) =>
        res.wishlisted ? [...prev, fabricId] : prev.filter((id) => id !== fabricId)
      );
    } catch {}
  };

  const openStudio = (seed = null) => {
    setStudioSeed(seed ? { ...seed, _ts: Date.now() } : { startStep: 1, _ts: Date.now() });
    setView("studio");
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateTo = (nextView) => {
    setView(nextView);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogout = () => {
    window.StyleStitchAPI.setToken("");
    setUser(null);
    setWishlistIds([]);
    if (view !== "home" && view !== "studio") setView("home");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* NAVIGATION BAR */}
      <header className="sticky top-0 z-40 luxury-glass border-b border-champagne/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button onClick={() => setView("home")} className="text-left">
            <BrandLogo />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              onClick={() => setView("home")}
              className={`hover:text-champagne-dark transition ${view === "home" ? "text-obsidian font-bold" : "text-neutral-600"}`}
            >
              Marketplace
            </button>
            <button
              onClick={() => openStudio({ startStep: 1 })}
              className={`hover:text-champagne-dark transition ${view === "studio" ? "text-obsidian font-bold" : "text-neutral-600"}`}
            >
              6-Step Custom Studio
            </button>
            {user && (
              <button
                onClick={() => setView("customer")}
                className={`hover:text-champagne-dark transition ${view === "customer" ? "text-obsidian font-bold" : "text-neutral-600"}`}
              >
                My Orders & Profile
              </button>
            )}
            {(user?.role === "tailor" || user?.role === "admin") && (
              <button
                onClick={() => setView("tailor")}
                className={`hover:text-champagne-dark transition ${view === "tailor" ? "text-obsidian font-bold" : "text-neutral-600"}`}
              >
                Tailor Studio
              </button>
            )}
            {user?.role === "admin" && (
              <button
                onClick={() => setView("admin")}
                className={`hover:text-champagne-dark transition ${view === "admin" ? "text-obsidian font-bold" : "text-neutral-600"}`}
              >
                Admin Console
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <button
                  onClick={() => navigateTo(user.role === "admin" ? "admin" : user.role === "tailor" ? "tailor" : "customer")}
                  className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full bg-alabaster border border-champagne/50 text-xs font-semibold text-obsidian"
                >
                  {user.name} ({user.role})
                </button>
                <button
                  onClick={handleLogout}
                  className="hidden sm:inline-flex px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-600 hover:text-obsidian"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setAuthModal({ open: true, mode: "login" })}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-obsidian hover:bg-neutral-100"
                >
                  Sign In
                </button>
                <button
                  onClick={() => setAuthModal({ open: true, mode: "register" })}
                  className="hidden sm:inline-flex px-4 py-1.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold hover:bg-champagne hover:text-obsidian transition"
                >
                  Join / Partner
                </button>
              </>
            )}
            <button
              type="button"
              aria-label="Toggle Menu"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden w-9 h-9 rounded-full border border-neutral-300 flex items-center justify-center text-obsidian text-sm font-bold"
            >
              {mobileNavOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="md:hidden border-t border-champagne/25 bg-white px-4 py-4 space-y-2 animate-fade-up">
            <button
              onClick={() => navigateTo("home")}
              className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-semibold ${view === "home" ? "bg-obsidian text-champagne-light" : "text-obsidian"}`}
            >
              Marketplace
            </button>
            <button
              onClick={() => openStudio({ startStep: 1 })}
              className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-semibold ${view === "studio" ? "bg-obsidian text-champagne-light" : "text-obsidian"}`}
            >
              6-Step Custom Studio
            </button>
            {user && (
              <button
                onClick={() => navigateTo("customer")}
                className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-semibold ${view === "customer" ? "bg-obsidian text-champagne-light" : "text-obsidian"}`}
              >
                My Orders & Profile
              </button>
            )}
            {(user?.role === "tailor" || user?.role === "admin") && (
              <button
                onClick={() => navigateTo("tailor")}
                className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-semibold ${view === "tailor" ? "bg-obsidian text-champagne-light" : "text-obsidian"}`}
              >
                Tailor Studio
              </button>
            )}
            {user?.role === "admin" && (
              <button
                onClick={() => navigateTo("admin")}
                className={`block w-full text-left px-3 py-2 rounded-xl text-sm font-semibold ${view === "admin" ? "bg-obsidian text-champagne-light" : "text-obsidian"}`}
              >
                Admin Console
              </button>
            )}
            <div className="pt-2 border-t border-neutral-200 flex items-center justify-between gap-2">
              {user ? (
                <>
                  <span className="text-xs font-semibold text-neutral-600">{user.name} ({user.role})</span>
                  <button
                    onClick={() => {
                      handleLogout();
                      setMobileNavOpen(false);
                    }}
                    className="px-3 py-1.5 rounded-full border border-neutral-300 text-xs font-semibold"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    setMobileNavOpen(false);
                    setAuthModal({ open: true, mode: "register" });
                  }}
                  className="w-full py-2 rounded-full bg-obsidian text-champagne-light text-xs font-semibold"
                >
                  Join / Partner
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* MAIN VIEWPORT */}
      <main className="flex-1">
        {view === "home" && (
          <window.Homepage
            fabrics={fabrics}
            shops={shops}
            designs={designs}
            reviews={reviews}
            categories={categories}
            user={user}
            onStartStudio={openStudio}
            onExploreFabrics={() => openStudio({ startStep: 1 })}
            onExploreDesigns={() => openStudio({ startStep: 4 })}
            onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
            onRefreshReviews={loadMarketplace}
          />
        )}

        {view === "studio" && (
          <window.Studio
            fabrics={fabrics}
            shops={shops}
            designs={designs}
            categories={categories}
            user={user}
            aiStatus={aiStatus}
            initialSeed={studioSeed}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
            onOrderPlaced={() => loadMarketplace()}
            onViewOrders={() => navigateTo("customer")}
          />
        )}

        {view === "customer" && user && (
          <window.CustomerDashboard
            user={user}
            categories={categories}
            onUserUpdated={setUser}
            onLoadSavedDesign={(cfg) => openStudio({ savedConfig: cfg })}
            onCustomizeFabric={(fab) => openStudio({ fabric: fab, startStep: 2 })}
          />
        )}

        {view === "tailor" && (user?.role === "tailor" || user?.role === "admin") && (
          <window.TailorDashboard
            user={user}
            categories={categories}
            onCatalogChanged={loadMarketplace}
          />
        )}

        {view === "admin" && user?.role === "admin" && <window.AdminDashboard categories={categories} />}
      </main>

      <window.AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        onClose={() => setAuthModal({ ...authModal, open: false })}
        onAuthSuccess={(u) => {
          setUser(u);
          syncAuth();
        }}
      />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
