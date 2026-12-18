/* Luxury StyleStitch Homepage */

function Homepage({
  fabrics,
  shops,
  designs,
  reviews,
  categories,
  user,
  onStartStudio,
  onExploreFabrics,
  onExploreDesigns,
  onOpenAuth,
  onRefreshReviews,
}) {
  const { GarmentVisualizer } = window.StyleStitchVisuals;
  const [reviewForm, setReviewForm] = React.useState({
    shop_id: shops[0]?.id || 1,
    rating: 5,
    comment: "",
  });
  const [reviewMsg, setReviewMsg] = React.useState("");

  React.useEffect(() => {
    if (shops.length && !reviewForm.shop_id) {
      setReviewForm((f) => ({ ...f, shop_id: shops[0].id }));
    }
  }, [shops]);

  const featuredFabrics = fabrics.filter((f) => f.is_featured).slice(0, 6);
  const clothingCategories = categories.clothing_categories || [];

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth("login");
      return;
    }
    try {
      await window.StyleStitchAPI.createReview({
        shop_id: Number(reviewForm.shop_id),
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      });
      setReviewForm((f) => ({ ...f, comment: "" }));
      setReviewMsg("Thank you! Your review has been published.");
      onRefreshReviews();
    } catch (err) {
      setReviewMsg(err.message);
    }
  };

  return (
    <div className="animate-fade-up">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-obsidian text-alabaster">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(201,164,92,0.45), transparent 45%), radial-gradient(circle at 80% 75%, rgba(229,201,139,0.25), transparent 45%)",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-champagne/40 bg-white/5 text-champagne-light text-xs tracking-[0.2em] uppercase">
              <span className="w-2 h-2 rounded-full bg-champagne animate-pulse" />
              AI-Powered Bespoke Tailoring Marketplace
            </div>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.03] tracking-tight">
              Your Design. <br />
              Your Style. <span className="gold-gradient-text">Our Stitch.</span>
            </h1>
            <p className="text-neutral-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              Discover heritage silks, pure linen, and couture fabrics from master tailoring ateliers.
              Customize every neckline, sleeve, measurement, and zari motif in our 6-step studio,
              preview with Google Gemini AI, and receive bespoke garments delivered to your door.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                onClick={onExploreFabrics}
                className="px-7 py-3.5 rounded-full bg-champagne hover:bg-champagne-light text-obsidian font-semibold text-sm tracking-wide transition shadow-lg shadow-champagne/20"
              >
                Explore Fabrics
              </button>
              <button
                onClick={onExploreDesigns}
                className="px-7 py-3.5 rounded-full border border-champagne/60 text-alabaster hover:bg-white/10 font-semibold text-sm tracking-wide transition"
              >
                Explore Designs
              </button>
            </div>
            <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10 max-w-lg">
              <div>
                <div className="font-serif text-3xl font-bold text-champagne-light">{fabrics.length}+</div>
                <div className="text-xs text-neutral-400">Curated Textiles</div>
              </div>
              <div>
                <div className="font-serif text-3xl font-bold text-champagne-light">{shops.length}</div>
                <div className="text-xs text-neutral-400">Partner Ateliers</div>
              </div>
              <div>
                <div className="font-serif text-3xl font-bold text-champagne-light">9-Stage</div>
                <div className="text-xs text-neutral-400">Live Stitch Tracking</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-charcoal/90 border border-champagne/30 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.2em] text-champagne-light">
                  Live Studio Preview
                </span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-champagne/20 text-champagne-light">
                  Gemini AI Ready
                </span>
              </div>
              <GarmentVisualizer
                colorHex="#5C1224"
                category="Designer Blouse"
                neckDesign="Boat Neck"
                sleeveDesign="Elbow Length"
                embellishments={["Zari Work", "Beads"]}
                fabricName="Kanjivaram Zari Brocade Silk"
              />
              <div className="flex items-center justify-between text-xs text-neutral-300 pt-1">
                <span>6-Step Guided Customizer</span>
                <button
                  onClick={() => onStartStudio()}
                  className="text-champagne-light hover:underline font-semibold"
                >
                  Launch Studio →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED COLLECTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-champagne-dark font-semibold">
              Curated Atelier Weaves
            </div>
            <h2 className="font-serif text-4xl font-bold text-obsidian mt-1">
              Featured Fabric Collections
            </h2>
          </div>
          <button
            onClick={onExploreFabrics}
            className="text-sm font-semibold text-obsidian hover:text-champagne-dark underline underline-offset-4"
          >
            View All Fabrics in Step 1 →
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredFabrics.map((fab) => (
            <div
              key={fab.id}
              className="rounded-2xl bg-white border border-neutral-200 overflow-hidden card-hover flex flex-col"
            >
              <div className="relative h-48 bg-obsidian overflow-hidden">
                <img src={fab.image_url} alt={fab.name} className="w-full h-full object-cover" />
                <div className="absolute top-3 left-3 flex gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-obsidian/85 text-champagne-light">
                    {fab.category}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      fab.is_sample
                        ? "bg-white/90 text-neutral-700"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {fab.is_sample ? "Sample Collection" : "Live Partner Stock"}
                  </span>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="text-xs text-neutral-500">{fab.shop_name} · {fab.shop_city}</div>
                  <h3 className="font-serif text-2xl font-bold text-obsidian mt-0.5">{fab.name}</h3>
                  <p className="text-xs text-neutral-600 mt-1.5 line-clamp-2">{fab.description}</p>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-obsidian">₹{fab.price_per_meter.toLocaleString()}/m</span>
                    <span className="text-xs text-neutral-500">{fab.total_stock_meters}m in stock</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {fab.colors.map((c) => (
                        <span
                          key={c.id}
                          title={`${c.color_name} (${c.stock_meters}m)`}
                          className="w-4 h-4 rounded-full border border-neutral-300"
                          style={{ backgroundColor: c.hex_code }}
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => onStartStudio({ fabric: fab })}
                      className="px-4 py-2 rounded-full bg-obsidian hover:bg-champagne hover:text-obsidian text-alabaster text-xs font-semibold transition"
                    >
                      Customize This
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* POPULAR CLOTHING CATEGORIES */}
      <section className="bg-white border-y border-neutral-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="text-xs uppercase tracking-[0.22em] text-champagne-dark font-semibold">
              10 Tailored Silhouettes
            </div>
            <h2 className="font-serif text-4xl font-bold text-obsidian mt-1">
              Popular Clothing Categories
            </h2>
            <p className="text-sm text-neutral-600 mt-2">
              Select any silhouette to open the 6-step designer studio pre-configured with curated pattern blueprints.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {clothingCategories.map((cat) => {
              const matchingDesign = designs.find((d) => d.category === cat);
              return (
                <button
                  key={cat}
                  onClick={() => onStartStudio({ category: cat, design: matchingDesign })}
                  className="text-left p-5 rounded-2xl bg-alabaster border border-neutral-200 hover:border-champagne hover:bg-white card-hover group"
                >
                  <div className="w-9 h-9 rounded-full bg-obsidian text-champagne-light flex items-center justify-center text-sm font-serif font-bold mb-3 group-hover:bg-champagne group-hover:text-obsidian transition">
                    {cat.slice(0, 1)}
                  </div>
                  <div className="font-semibold text-sm text-obsidian">{cat}</div>
                  <div className="text-xs text-neutral-500 mt-1">
                    From ₹{matchingDesign ? matchingDesign.base_stitching_cost : 1100} stitching
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs uppercase tracking-[0.22em] text-champagne-dark font-semibold">
            Six Guided Steps
          </div>
          <h2 className="font-serif text-4xl font-bold text-obsidian mt-1">
            How StyleStitch Works
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            ["01", "Select Fabric", "Browse verified partner fabrics across Cotton, Silk, Satin, Linen, Velvet & Designer weaves."],
            ["02", "Choose Colour", "Pick exclusively from live in-stock colour swatches and preview textile drape instantly."],
            ["03", "Size & Measurements", "Use XS–XXL presets or enter 8 custom tailoring measurements with visual tape guides."],
            ["04", "Shape & Reference", "Customize necklines, sleeves, collars, backs, and upload your own inspiration photo."],
            ["05", "Embroidery & Gemini AI", "Add Zari, Aari, beads, or mirror work and generate a Gemini AI couture blueprint & preview."],
            ["06", "Review & Doorstep Delivery", "Verify itemized pricing, place your order, and track all 9 tailoring stages to delivery."],
          ].map(([num, title, desc]) => (
            <div key={num} className="p-6 rounded-2xl bg-white border border-neutral-200 relative overflow-hidden">
              <div className="font-serif text-5xl font-bold text-champagne/25 absolute top-3 right-5">{num}</div>
              <div className="text-xs uppercase tracking-widest text-champagne-dark font-bold mb-2">Step {num}</div>
              <h3 className="font-serif text-2xl font-bold text-obsidian">{title}</h3>
              <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED TAILORING SHOPS */}
      <section className="bg-obsidian text-alabaster py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-champagne-light font-semibold">
                Verified Master Artisans
              </div>
              <h2 className="font-serif text-4xl font-bold mt-1">Featured Tailoring Shops</h2>
            </div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {shops.map((shop) => (
              <div
                key={shop.id}
                className="p-6 rounded-2xl bg-charcoal border border-champagne/25 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-champagne/20 text-champagne-light font-semibold">
                      ★ {shop.rating} ({shop.review_count})
                    </span>
                    <span className="text-neutral-400">{shop.city}</span>
                  </div>
                  <h3 className="font-serif text-2xl font-bold">{shop.name}</h3>
                  <div className="text-xs text-champagne-light mt-1">{shop.specialty}</div>
                  <p className="text-xs text-neutral-400 mt-3 leading-relaxed">{shop.bio}</p>
                </div>
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <span className="text-neutral-300">ETA ~{shop.lead_time_days} days</span>
                  <button
                    onClick={() => onStartStudio({ shopId: shop.id })}
                    className="text-champagne-light hover:underline font-semibold"
                  >
                    Shop Fabrics →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-champagne-dark font-semibold">
                Client Testimonials
              </div>
              <h2 className="font-serif text-4xl font-bold text-obsidian mt-1">Customer Reviews</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              {reviews.slice(0, 6).map((rev) => (
                <div key={rev.id} className="p-5 rounded-2xl bg-white border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-obsidian">{rev.user_name}</span>
                    <span className="text-xs text-champagne-dark font-bold">{"★".repeat(rev.rating)}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500">{rev.shop_name}</div>
                  <p className="text-sm text-neutral-700 leading-relaxed">“{rev.comment}”</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 p-6 rounded-2xl bg-white border border-champagne/40 space-y-4">
            <h3 className="font-serif text-2xl font-bold text-obsidian">Share Your Atelier Experience</h3>
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-neutral-700">Tailoring Shop</label>
                <select
                  value={reviewForm.shop_id}
                  onChange={(e) => setReviewForm({ ...reviewForm, shop_id: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-700">Rating</label>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-neutral-700">Review</label>
                <textarea
                  required
                  rows="3"
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="How was the fit, fabric drape, and stitching quality?"
                  className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-obsidian hover:bg-champagne hover:text-obsidian text-alabaster text-sm font-semibold transition"
              >
                {user ? "Publish Review" : "Sign In to Review"}
              </button>
              {reviewMsg && <div className="text-xs text-champagne-dark font-medium">{reviewMsg}</div>}
            </form>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-obsidian text-neutral-400 border-t border-champagne/25 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-4 gap-8 text-sm">
          <div className="md:col-span-2 space-y-3">
            <window.StyleStitchVisuals.BrandLogo light={true} />
            <p className="text-xs leading-relaxed max-w-md">
              StyleStitch connects discerning customers with master local tailoring ateliers through
              AI-assisted couture prototyping, real-time fabric inventory, and 9-stage stitching transparency.
            </p>
          </div>
          <div className="space-y-2">
            <div className="text-alabaster font-semibold text-xs uppercase tracking-widest">Concierge & Support</div>
            <div className="text-xs">concierge@stylestitch.atelier</div>
            <div className="text-xs">+91 80 4120 8899 (Mon–Sat, 9 AM – 8 PM)</div>
            <div className="text-xs">Indiranagar Flagship Hub, Bengaluru</div>
          </div>
          <div className="space-y-2">
            <div className="text-alabaster font-semibold text-xs uppercase tracking-widest">Platform</div>
            <button
              onClick={() => onStartStudio({ startStep: 1 })}
              className="block text-left text-xs hover:text-champagne-light transition"
            >
              6-Step Bespoke Customizer →
            </button>
            <button
              onClick={() => onStartStudio({ startStep: 5 })}
              className="block text-left text-xs hover:text-champagne-light transition"
            >
              Gemini AI Design Intelligence →
            </button>
            <button
              onClick={() => onOpenAuth("register")}
              className="block text-left text-xs hover:text-champagne-light transition"
            >
              Partner Atelier Onboarding →
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

window.Homepage = Homepage;
