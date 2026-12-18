/* Customer, Tailor/Shop, and Admin Dashboards */

function CustomerDashboard({ user, categories, onUserUpdated, onLoadSavedDesign, onCustomizeFabric }) {
  const { OrderTrackerStepper } = window.StyleStitchVisuals;
  const [tab, setTab] = React.useState("orders");
  const [orders, setOrders] = React.useState([]);
  const [measurements, setMeasurements] = React.useState([]);
  const [addresses, setAddresses] = React.useState([]);
  const [savedDesigns, setSavedDesigns] = React.useState([]);
  const [wishlist, setWishlist] = React.useState([]);
  const [profile, setProfile] = React.useState({ name: user.name, phone: user.phone || "" });
  const [msg, setMsg] = React.useState("");

  const [newM, setNewM] = React.useState({
    label: "",
    standard_size: "M",
    shoulder: 14.5,
    chest: 36,
    waist: 30,
    hip: 38.5,
    sleeve_length: 15,
    armhole: 16.5,
    neck: 14,
    dress_length: 42,
    unit: "in",
  });
  const [newA, setNewA] = React.useState({
    label: "Home",
    recipient_name: user.name,
    phone: user.phone || "",
    street: "",
    city: "",
    state: "",
    postal_code: "",
    is_default: false,
  });

  const loadAll = async () => {
    try {
      const [o, m, a, d, w] = await Promise.all([
        window.StyleStitchAPI.getCustomerOrders(),
        window.StyleStitchAPI.getMeasurements(),
        window.StyleStitchAPI.getAddresses(),
        window.StyleStitchAPI.getSavedDesigns(),
        window.StyleStitchAPI.getWishlist(),
      ]);
      setOrders(o.orders || []);
      setMeasurements(m.measurements || []);
      setAddresses(a.addresses || []);
      setSavedDesigns(d.saved_designs || []);
      setWishlist(w.wishlist || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  React.useEffect(() => {
    loadAll();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      const res = await window.StyleStitchAPI.updateProfile(profile);
      onUserUpdated(res.user);
      setMsg("Profile updated.");
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleAddMeasurement = async (e) => {
    e.preventDefault();
    try {
      await window.StyleStitchAPI.saveMeasurement(newM);
      setNewM({ ...newM, label: "" });
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await window.StyleStitchAPI.saveAddress(newA);
      setNewA({ ...newA, street: "", city: "", state: "", postal_code: "" });
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const TABS = [
    ["orders", `Orders & Tracking (${orders.length})`],
    ["measurements", `Measurements (${measurements.length})`],
    ["designs", `Saved Designs (${savedDesigns.length})`],
    ["wishlist", `Wishlist (${wishlist.length})`],
    ["addresses", `Addresses (${addresses.length})`],
    ["profile", "Profile"],
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">
            Customer Atelier Portal
          </div>
          <h1 className="font-serif text-4xl font-bold text-obsidian">Welcome, {user.name}</h1>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
              tab === id
                ? "bg-obsidian text-champagne-light border-obsidian"
                : "bg-white text-neutral-700 border-neutral-300 hover:border-champagne"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && <div className="p-3 rounded-xl bg-champagne/15 border border-champagne/40 text-xs font-semibold">{msg}</div>}

      {tab === "orders" && (
        <div className="space-y-5">
          {orders.length === 0 && (
            <div className="p-8 rounded-2xl bg-white border text-center text-sm text-neutral-500">
              No custom orders yet. Visit the 6-Step Studio to craft your first piece.
            </div>
          )}
          {orders.map((ord) => (
            <div key={ord.id} className="rounded-3xl bg-white border border-neutral-200 p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-champagne-dark uppercase tracking-widest">
                    {ord.order_number} · {ord.shop_name}
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-obsidian">
                    {ord.design?.category} — {ord.color_name} {ord.fabric_name}
                  </h3>
                  <div className="text-xs text-neutral-500 mt-0.5">
                    Est. Delivery: {ord.estimated_delivery_date} · Total: ₹{ord.total_price.toLocaleString()} ({ord.payment_status})
                  </div>
                </div>
                <span className="px-4 py-1.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
                  {ord.status}
                </span>
              </div>

              <OrderTrackerStepper currentStage={ord.status} stages={categories.order_stages || []} />

              <div className="grid sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-alabaster border border-neutral-200 text-xs">
                <div>
                  <div className="font-bold text-obsidian mb-1">Design & Embroidery</div>
                  <div className="text-neutral-600">
                    {ord.design?.neck_design} · {ord.design?.sleeve_design} · {ord.design?.fitting}
                  </div>
                  <div className="text-neutral-600 mt-0.5">
                    {(ord.embroidery?.embellishments || []).join(", ") || "Clean Minimal"} ({ord.embroidery?.style || "Balanced"})
                  </div>
                </div>
                <div>
                  <div className="font-bold text-obsidian mb-1">Measurements ({ord.measurements?.standard_size})</div>
                  <div className="text-neutral-600">
                    Chest {ord.measurements?.chest}" · Waist {ord.measurements?.waist}" · Hip {ord.measurements?.hip}" · Length {ord.measurements?.dress_length}"
                  </div>
                  {ord.delivery_address?.city && (
                    <div className="text-neutral-500 mt-0.5">
                      Ship to: {ord.delivery_address.street}, {ord.delivery_address.city}
                    </div>
                  )}
                </div>
                <div>
                  <div className="font-bold text-obsidian mb-1">Price Breakdown</div>
                  <div className="text-neutral-600">
                    Fabric ₹{ord.fabric_cost} · Stitch ₹{ord.stitching_cost} · Trim ₹{ord.customization_cost} · Ship {ord.delivery_charge === 0 ? "FREE" : `₹${ord.delivery_charge}`}
                  </div>
                  <div className="flex gap-3 mt-1">
                    {ord.reference_image_url && (
                      <a href={ord.reference_image_url} target="_blank" className="text-champagne-dark underline font-semibold">
                        Reference Photo
                      </a>
                    )}
                    {ord.ai_preview_url && (
                      <a href={ord.ai_preview_url} target="_blank" className="text-obsidian underline font-semibold">
                        AI Render
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {ord.timeline?.length > 0 && (
                <div className="pt-3 border-t border-neutral-100 grid sm:grid-cols-2 gap-2 text-xs">
                  {ord.timeline.map((ev) => (
                    <div key={ev.id} className="p-2.5 rounded-xl bg-alabaster border border-neutral-200">
                      <span className="font-bold text-obsidian">{ev.stage}:</span>{" "}
                      <span className="text-neutral-600">{ev.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "measurements" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {measurements.map((m) => (
              <div key={m.id} className="p-5 rounded-2xl bg-white border border-neutral-200 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-obsidian">{m.label} ({m.standard_size})</div>
                  <div className="text-xs text-neutral-600 mt-1">
                    Shoulder {m.shoulder}" · Chest {m.chest}" · Waist {m.waist}" · Hip {m.hip}" · Sleeve {m.sleeve_length}" · Armhole {m.armhole}" · Neck {m.neck}" · Length {m.dress_length}"
                  </div>
                </div>
                <button
                  onClick={async () => {
                    await window.StyleStitchAPI.deleteMeasurement(m.id);
                    loadAll();
                  }}
                  className="text-xs text-red-600 hover:underline font-semibold"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddMeasurement} className="lg:col-span-5 p-6 rounded-2xl bg-white border border-neutral-200 space-y-3">
            <h3 className="font-serif text-2xl font-bold">Add Measurement Profile</h3>
            <input
              required
              placeholder="Profile Label (e.g. Festive Saree Fit)"
              value={newM.label}
              onChange={(e) => setNewM({ ...newM, label: e.target.value })}
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              {["shoulder", "chest", "waist", "hip", "sleeve_length", "armhole", "neck", "dress_length"].map((k) => (
                <div key={k}>
                  <label className="text-[11px] font-semibold text-neutral-600 capitalize">{k.replace("_", " ")}</label>
                  <input
                    type="number"
                    step="0.25"
                    value={newM[k]}
                    onChange={(e) => setNewM({ ...newM, [k]: Number(e.target.value) })}
                    className="w-full rounded-xl border px-3 py-1.5 text-sm"
                  />
                </div>
              ))}
            </div>
            <button type="submit" className="w-full py-2.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
              Save Measurement Profile
            </button>
          </form>
        </div>
      )}

      {tab === "designs" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedDesigns.map((d) => (
            <div key={d.id} className="p-5 rounded-2xl bg-white border border-neutral-200 space-y-3 flex flex-col justify-between">
              <div>
                <h4 className="font-serif text-xl font-bold text-obsidian">{d.title}</h4>
                <div className="text-xs text-neutral-500 mt-1">
                  {d.config_json?.design?.neck_design} · {d.config_json?.design?.sleeve_design}
                </div>
                {d.ai_summary && <p className="text-xs text-neutral-600 mt-2 line-clamp-3">{d.ai_summary}</p>}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onLoadSavedDesign(d.config_json)}
                  className="flex-1 py-2 rounded-full bg-obsidian text-champagne-light text-xs font-semibold"
                >
                  Open in Studio
                </button>
                <button
                  onClick={async () => {
                    await window.StyleStitchAPI.deleteSavedDesign(d.id);
                    loadAll();
                  }}
                  className="px-3 py-2 rounded-full border border-neutral-300 text-xs text-red-600"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "wishlist" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {wishlist.map((fab) => (
            <div key={fab.id} className="rounded-2xl bg-white border border-neutral-200 overflow-hidden flex flex-col">
              <img src={fab.image_url} alt={fab.name} className="h-40 w-full object-cover" />
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-neutral-500">{fab.shop_name}</div>
                  <div className="font-serif text-xl font-bold">{fab.name}</div>
                  <div className="text-sm font-bold text-champagne-dark">₹{fab.price_per_meter}/m</div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => onCustomizeFabric(fab)}
                    className="flex-1 py-2 rounded-full bg-obsidian text-champagne-light text-xs font-semibold"
                  >
                    Customize Now
                  </button>
                  <button
                    onClick={async () => {
                      await window.StyleStitchAPI.toggleWishlist(fab.id);
                      loadAll();
                    }}
                    className="px-3 py-2 rounded-full border text-xs"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "addresses" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {addresses.map((a) => (
              <div key={a.id} className="p-4 rounded-2xl bg-white border flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm">{a.label} — {a.recipient_name}</div>
                  <div className="text-xs text-neutral-600">{a.street}, {a.city}, {a.state} {a.postal_code}</div>
                  <div className="text-xs text-neutral-500">{a.phone}</div>
                </div>
                <button
                  onClick={async () => {
                    await window.StyleStitchAPI.deleteAddress(a.id);
                    loadAll();
                  }}
                  className="text-xs text-red-600 font-semibold"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddAddress} className="lg:col-span-5 p-6 rounded-2xl bg-white border space-y-3">
            <h3 className="font-serif text-2xl font-bold">Add Delivery Address</h3>
            <input required placeholder="Label (Home/Office)" value={newA.label} onChange={(e) => setNewA({ ...newA, label: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required placeholder="Recipient Name" value={newA.recipient_name} onChange={(e) => setNewA({ ...newA, recipient_name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required placeholder="Phone" value={newA.phone} onChange={(e) => setNewA({ ...newA, phone: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required placeholder="Street" value={newA.street} onChange={(e) => setNewA({ ...newA, street: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <div className="grid grid-cols-3 gap-2">
              <input required placeholder="City" value={newA.city} onChange={(e) => setNewA({ ...newA, city: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
              <input required placeholder="State" value={newA.state} onChange={(e) => setNewA({ ...newA, state: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
              <input required placeholder="PIN" value={newA.postal_code} onChange={(e) => setNewA({ ...newA, postal_code: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">Save Address</button>
          </form>
        </div>
      )}

      {tab === "profile" && (
        <form onSubmit={handleProfileSave} className="max-w-lg p-6 rounded-2xl bg-white border space-y-4">
          <h3 className="font-serif text-2xl font-bold">Profile Settings</h3>
          <div>
            <label className="text-xs font-semibold">Full Name</label>
            <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold">Phone</label>
            <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-semibold">Email</label>
            <input disabled value={user.email} className="mt-1 w-full rounded-xl border bg-neutral-100 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="px-6 py-2.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
            Update Profile
          </button>
        </form>
      )}
    </div>
  );
}

function TailorDashboard({ user, categories, onCatalogChanged }) {
  const [tab, setTab] = React.useState("orders");
  const [shops, setShops] = React.useState([]);
  const [fabrics, setFabrics] = React.useState([]);
  const [orders, setOrders] = React.useState([]);
  const [msg, setMsg] = React.useState("");

  const [shopForm, setShopForm] = React.useState({
    name: "",
    city: "",
    specialty: "",
    bio: "",
    base_stitching_fee: 950,
    lead_time_days: 6,
  });

  const [fabForm, setFabForm] = React.useState({
    name: "",
    category: "Silk",
    description: "",
    price_per_meter: 1200,
    weave_type: "Handloom Weave",
    image_url: "",
    colors: [{ color_name: "Champagne Gold", hex_code: "#C9A45C", stock_meters: 20 }],
  });

  const [stageEdits, setStageEdits] = React.useState({});
  const [stockEdits, setStockEdits] = React.useState({});
  const [newColorByFabric, setNewColorByFabric] = React.useState({});
  const [uploadingFabImg, setUploadingFabImg] = React.useState(false);

  const loadData = async () => {
    try {
      const [sRes, fRes, oRes] = await Promise.all([
        window.StyleStitchAPI.getTailorShops(),
        window.StyleStitchAPI.getTailorFabrics(),
        window.StyleStitchAPI.getTailorOrders(),
      ]);
      const list = sRes.shops || [];
      setShops(list);
      if (list[0]) {
        setShopForm({
          name: list[0].name,
          city: list[0].city,
          specialty: list[0].specialty,
          bio: list[0].bio,
          base_stitching_fee: list[0].base_stitching_fee,
          lead_time_days: list[0].lead_time_days,
        });
      }
      setFabrics(fRes.fabrics || []);
      setOrders(oRes.orders || []);
    } catch (err) {
      setMsg(err.message);
    }
  };

  React.useEffect(() => {
    loadData();
  }, []);

  const handleSaveShop = async (e) => {
    e.preventDefault();
    try {
      await window.StyleStitchAPI.saveTailorShop(shopForm);
      setMsg("Tailoring shop profile saved.");
      loadData();
      if (onCatalogChanged) onCatalogChanged();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleAddFabric = async (e) => {
    e.preventDefault();
    try {
      await window.StyleStitchAPI.createTailorFabric(fabForm);
      setMsg("Live fabric published to StyleStitch marketplace!");
      setFabForm({
        name: "",
        category: "Silk",
        description: "",
        price_per_meter: 1200,
        weave_type: "Handloom Weave",
        image_url: "",
        colors: [{ color_name: "Champagne Gold", hex_code: "#C9A45C", stock_meters: 20 }],
      });
      loadData();
      if (onCatalogChanged) onCatalogChanged();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleDecision = async (orderId, decision) => {
    try {
      await window.StyleStitchAPI.decideTailorOrder(orderId, { decision });
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleUpdateOrderStage = async (order) => {
    const ed = stageEdits[order.id] || {};
    try {
      await window.StyleStitchAPI.updateTailorOrderStatus(order.id, {
        status: ed.status || order.status,
        note: ed.note || "",
        estimated_delivery_date: ed.eta || order.estimated_delivery_date,
      });
      setMsg(`Order ${order.order_number} updated.`);
      loadData();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-up">
      <div>
        <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">
          Partner Atelier Dashboard
        </div>
        <h1 className="font-serif text-4xl font-bold text-obsidian">
          {shops[0]?.name || `${user.name}'s Atelier`}
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ["orders", `Incoming Orders (${orders.length})`],
          ["fabrics", `Fabric Inventory (${fabrics.length})`],
          ["shop", "Shop Profile"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border ${
              tab === id ? "bg-obsidian text-champagne-light border-obsidian" : "bg-white border-neutral-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {msg && <div className="p-3 rounded-xl bg-champagne/15 border border-champagne/40 text-xs font-semibold">{msg}</div>}

      {tab === "orders" && (
        <div className="space-y-5">
          {orders.map((ord) => {
            const ed = stageEdits[ord.id] || { status: ord.status, eta: ord.estimated_delivery_date, note: "" };
            return (
              <div key={ord.id} className="rounded-3xl bg-white border border-neutral-200 p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-champagne-dark uppercase">{ord.order_number} · {ord.customer_name}</div>
                    <h3 className="font-serif text-2xl font-bold">{ord.design?.category} in {ord.color_name} {ord.fabric_name}</h3>
                    <div className="text-xs text-neutral-600 mt-1">
                      Neck: {ord.design?.neck_design} · Sleeve: {ord.design?.sleeve_design} · Back: {ord.design?.back_design} · Fit: {ord.design?.fitting}
                    </div>
                    <div className="text-xs text-neutral-600 mt-1">
                      Embellishments: {(ord.embroidery?.embellishments || []).join(", ") || "None"} ({ord.embroidery?.placement})
                    </div>
                    {ord.custom_instructions && (
                      <div className="text-xs text-obsidian bg-alabaster p-2 rounded-xl mt-2 border">
                        Note: “{ord.custom_instructions}”
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="px-3 py-1 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
                      {ord.status}
                    </span>
                    <div className="text-sm font-bold mt-2">₹{ord.total_price.toLocaleString()}</div>
                    <div className="text-xs text-neutral-500">ETA: {ord.estimated_delivery_date}</div>
                  </div>
                </div>

                {/* Measurements + Reference */}
                <div className="grid md:grid-cols-12 gap-4 pt-3 border-t border-neutral-100 items-center">
                  <div className="md:col-span-8 text-xs bg-alabaster p-3 rounded-xl border">
                    <span className="font-bold block mb-1">Customer Measurements ({ord.measurements?.standard_size})</span>
                    Shoulder {ord.measurements?.shoulder}" · Chest {ord.measurements?.chest}" · Waist {ord.measurements?.waist}" · Hip {ord.measurements?.hip}" · Sleeve {ord.measurements?.sleeve_length}" · Armhole {ord.measurements?.armhole}" · Neck {ord.measurements?.neck}" · Length {ord.measurements?.dress_length}"
                  </div>
                  <div className="md:col-span-4 flex gap-2 justify-end">
                    {ord.reference_image_url && (
                      <a href={ord.reference_image_url} target="_blank" className="text-xs underline text-champagne-dark font-semibold">
                        View Reference Photo
                      </a>
                    )}
                    {ord.ai_preview_url && (
                      <a href={ord.ai_preview_url} target="_blank" className="text-xs underline text-obsidian font-semibold">
                        View AI Render
                      </a>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {ord.status === "Order Placed" && (
                    <>
                      <button
                        onClick={() => handleDecision(ord.id, "accept")}
                        className="px-4 py-2 rounded-full bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Accept Order
                      </button>
                      <button
                        onClick={() => handleDecision(ord.id, "reject")}
                        className="px-4 py-2 rounded-full bg-red-600 text-white text-xs font-semibold"
                      >
                        Reject Order
                      </button>
                    </>
                  )}
                  <select
                    value={ed.status}
                    onChange={(e) => setStageEdits({ ...stageEdits, [ord.id]: { ...ed, status: e.target.value } })}
                    className="rounded-xl border px-3 py-1.5 text-xs"
                  >
                    {(categories.order_stages || []).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={ed.eta}
                    onChange={(e) => setStageEdits({ ...stageEdits, [ord.id]: { ...ed, eta: e.target.value } })}
                    className="rounded-xl border px-3 py-1.5 text-xs"
                  />
                  <input
                    placeholder="Progress note..."
                    value={ed.note}
                    onChange={(e) => setStageEdits({ ...stageEdits, [ord.id]: { ...ed, note: e.target.value } })}
                    className="flex-1 min-w-[160px] rounded-xl border px-3 py-1.5 text-xs"
                  />
                  <button
                    onClick={() => handleUpdateOrderStage(ord)}
                    className="px-4 py-1.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold"
                  >
                    Update Status
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "fabrics" && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            {fabrics.map((fab) => {
              const newCol = newColorByFabric[fab.id] || { color_name: "", hex_code: "#C9A45C", stock_meters: 15 };
              return (
                <div key={fab.id} className="p-5 rounded-2xl bg-white border space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img src={fab.image_url} alt={fab.name} className="w-12 h-12 rounded-xl object-cover border" />
                      <div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${fab.is_sample ? "bg-neutral-200" : "bg-emerald-100 text-emerald-800"}`}>
                          {fab.is_sample ? "Sample" : "Live Shop Inventory"}
                        </span>
                        <h4 className="font-serif text-xl font-bold mt-0.5">{fab.name} ({fab.category})</h4>
                      </div>
                    </div>
                    <span className="font-bold text-sm">₹{fab.price_per_meter}/m</span>
                  </div>
                  <div className="space-y-2">
                    {fab.colors.map((c) => {
                      const val = stockEdits[c.id] !== undefined ? stockEdits[c.id] : c.stock_meters;
                      return (
                        <div key={c.id} className="flex items-center justify-between text-xs bg-alabaster p-2 rounded-xl">
                          <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full border" style={{ backgroundColor: c.hex_code }} />
                            <span className="font-semibold">{c.color_name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={val}
                              onChange={(e) => setStockEdits({ ...stockEdits, [c.id]: Number(e.target.value) })}
                              className="w-20 rounded-lg border px-2 py-1 text-xs bg-white"
                            />
                            <span>m</span>
                            <button
                              type="button"
                              onClick={async () => {
                                await window.StyleStitchAPI.updateTailorColorStock(fab.id, c.id, {
                                  stock_meters: Number(val),
                                });
                                setMsg(`Updated ${c.color_name} stock to ${val}m.`);
                                loadData();
                                if (onCatalogChanged) onCatalogChanged();
                              }}
                              className="px-2.5 py-1 rounded-lg bg-obsidian text-champagne-light font-semibold hover:bg-champagne hover:text-obsidian transition"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add another colour swatch to existing fabric */}
                  <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center gap-2">
                    <input
                      placeholder="New colour name"
                      value={newCol.color_name}
                      onChange={(e) =>
                        setNewColorByFabric({ ...newColorByFabric, [fab.id]: { ...newCol, color_name: e.target.value } })
                      }
                      className="flex-1 min-w-[120px] rounded-xl border px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="color"
                      value={newCol.hex_code}
                      onChange={(e) =>
                        setNewColorByFabric({ ...newColorByFabric, [fab.id]: { ...newCol, hex_code: e.target.value } })
                      }
                      className="w-10 h-8 rounded-lg border"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={newCol.stock_meters}
                      onChange={(e) =>
                        setNewColorByFabric({ ...newColorByFabric, [fab.id]: { ...newCol, stock_meters: Number(e.target.value) } })
                      }
                      className="w-20 rounded-xl border px-2 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newCol.color_name.trim()) return;
                        await window.StyleStitchAPI.addTailorFabricColor(fab.id, newCol);
                        setNewColorByFabric({ ...newColorByFabric, [fab.id]: { color_name: "", hex_code: "#C9A45C", stock_meters: 15 } });
                        setMsg(`Added ${newCol.color_name} to ${fab.name}.`);
                        loadData();
                        if (onCatalogChanged) onCatalogChanged();
                      }}
                      className="px-3 py-1.5 rounded-full border border-champagne text-xs font-semibold text-obsidian hover:bg-champagne/15"
                    >
                      + Add Colour
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddFabric} className="lg:col-span-5 p-6 rounded-2xl bg-white border space-y-3">
            <h3 className="font-serif text-2xl font-bold">Upload New Live Fabric</h3>
            <input required placeholder="Fabric Name" value={fabForm.name} onChange={(e) => setFabForm({ ...fabForm, name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={fabForm.category} onChange={(e) => setFabForm({ ...fabForm, category: e.target.value })} className="rounded-xl border px-3 py-2 text-sm">
                {(categories.fabric_categories || []).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input required type="number" min="1" placeholder="Price/metre" value={fabForm.price_per_meter} onChange={(e) => setFabForm({ ...fabForm, price_per_meter: Number(e.target.value) })} className="rounded-xl border px-3 py-2 text-sm" />
            </div>
            <input placeholder="Weave Type (e.g. Handloom Silk)" value={fabForm.weave_type} onChange={(e) => setFabForm({ ...fabForm, weave_type: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <textarea required rows="2" placeholder="Description" value={fabForm.description} onChange={(e) => setFabForm({ ...fabForm, description: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-alabaster border border-dashed border-champagne/50">
              <div className="text-xs text-neutral-600">
                <div className="font-semibold text-obsidian">Fabric Swatch Photo</div>
                <div>{fabForm.image_url ? "Custom photo ready" : "Optional (defaults to atelier artwork)"}</div>
              </div>
              <div className="flex items-center gap-2">
                {fabForm.image_url && (
                  <img src={fabForm.image_url} alt="Fabric preview" className="w-10 h-10 rounded-lg object-cover border" />
                )}
                <label className="cursor-pointer px-3 py-1.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
                  {uploadingFabImg ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingFabImg(true);
                      try {
                        const res = await window.StyleStitchAPI.uploadReferenceImage(file);
                        setFabForm({ ...fabForm, image_url: res.url });
                      } catch (err) {
                        setMsg(err.message);
                      } finally {
                        setUploadingFabImg(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold">Initial Colour & Stock</div>
              {fabForm.colors.map((c, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2">
                  <input placeholder="Colour Name" value={c.color_name} onChange={(e) => {
                    const next = [...fabForm.colors];
                    next[idx].color_name = e.target.value;
                    setFabForm({ ...fabForm, colors: next });
                  }} className="rounded-xl border px-2 py-1.5 text-xs" />
                  <input type="color" value={c.hex_code} onChange={(e) => {
                    const next = [...fabForm.colors];
                    next[idx].hex_code = e.target.value;
                    setFabForm({ ...fabForm, colors: next });
                  }} className="w-full h-8 rounded-xl border" />
                  <input type="number" placeholder="Metres" value={c.stock_meters} onChange={(e) => {
                    const next = [...fabForm.colors];
                    next[idx].stock_meters = Number(e.target.value);
                    setFabForm({ ...fabForm, colors: next });
                  }} className="rounded-xl border px-2 py-1.5 text-xs" />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setFabForm({ ...fabForm, colors: [...fabForm.colors, { color_name: "Obsidian", hex_code: "#111115", stock_meters: 15 }] })}
                className="text-xs text-champagne-dark font-semibold"
              >
                + Add Another Colour Swatch
              </button>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
              Publish Live Fabric
            </button>
          </form>
        </div>
      )}

      {tab === "shop" && (
        <form onSubmit={handleSaveShop} className="max-w-xl p-6 rounded-2xl bg-white border space-y-3">
          <h3 className="font-serif text-2xl font-bold">Tailoring Shop Profile</h3>
          <input required placeholder="Shop Name" value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="City" value={shopForm.city} onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
            <input required placeholder="Specialty" value={shopForm.specialty} onChange={(e) => setShopForm({ ...shopForm, specialty: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
          </div>
          <textarea rows="3" placeholder="Bio" value={shopForm.bio} onChange={(e) => setShopForm({ ...shopForm, bio: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Base Stitching Fee" value={shopForm.base_stitching_fee} onChange={(e) => setShopForm({ ...shopForm, base_stitching_fee: Number(e.target.value) })} className="rounded-xl border px-3 py-2 text-sm" />
            <input type="number" placeholder="Lead Time (days)" value={shopForm.lead_time_days} onChange={(e) => setShopForm({ ...shopForm, lead_time_days: Number(e.target.value) })} className="rounded-xl border px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="px-6 py-2.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
            Save Shop Profile
          </button>
        </form>
      )}
    </div>
  );
}

function AdminDashboard({ categories }) {
  const [tab, setTab] = React.useState("overview");
  const [overview, setOverview] = React.useState(null);
  const [users, setUsers] = React.useState([]);
  const [shops, setShops] = React.useState([]);
  const [fabrics, setFabrics] = React.useState([]);
  const [orders, setOrders] = React.useState([]);
  const [reviews, setReviews] = React.useState([]);
  const [adminMsg, setAdminMsg] = React.useState("");

  const loadAll = async () => {
    const [ov, u, s, f, o, r] = await Promise.all([
      window.StyleStitchAPI.getAdminOverview(),
      window.StyleStitchAPI.getAdminUsers(),
      window.StyleStitchAPI.getAdminShops(),
      window.StyleStitchAPI.getAdminFabrics(),
      window.StyleStitchAPI.getAdminOrders(),
      window.StyleStitchAPI.getAdminReviews(),
    ]);
    setOverview(ov);
    setUsers(u.users || []);
    setShops(s.shops || []);
    setFabrics(f.fabrics || []);
    setOrders(o.orders || []);
    setReviews(r.reviews || []);
  };

  React.useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-up">
      <div>
        <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">Platform Governance</div>
        <h1 className="font-serif text-4xl font-bold text-obsidian">StyleStitch Admin Console</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ["overview", "Analytics & Categories"],
          ["orders", `Orders & Payments (${orders.length})`],
          ["shops", `Tailoring Shops (${shops.length})`],
          ["fabrics", `Fabric Inventory (${fabrics.length})`],
          ["users", `Customers & Users (${users.length})`],
          ["reviews", `Reviews (${reviews.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border ${
              tab === id ? "bg-obsidian text-champagne-light border-obsidian" : "bg-white border-neutral-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {adminMsg && (
        <div className="p-3 rounded-xl bg-champagne/15 border border-champagne/40 text-xs font-semibold">
          {adminMsg}
        </div>
      )}

      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ["Platform GMV", `₹${overview.metrics.total_revenue.toLocaleString()}`],
              ["Total Orders", overview.metrics.total_orders],
              ["Tailoring Shops", `${overview.metrics.total_shops} (${overview.metrics.live_shops} live)`],
              ["Fabrics Catalog", `${overview.metrics.total_fabrics} (${overview.metrics.live_fabrics} live)`],
            ].map(([k, v]) => (
              <div key={k} className="p-5 rounded-2xl bg-white border border-neutral-200">
                <div className="text-xs text-neutral-500">{k}</div>
                <div className="font-serif text-3xl font-bold text-obsidian mt-1">{v}</div>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-2xl bg-white border space-y-4">
            <h3 className="font-serif text-2xl font-bold">Order Pipeline Breakdown</h3>
            <div className="grid grid-cols-3 md:grid-cols-9 gap-2">
              {Object.entries(overview.stage_breakdown).map(([stage, count]) => (
                <div key={stage} className="p-3 rounded-xl bg-alabaster border text-center">
                  <div className="font-serif text-2xl font-bold text-obsidian">{count}</div>
                  <div className="text-[11px] text-neutral-600">{stage}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-white border space-y-3">
              <h3 className="font-serif text-2xl font-bold">Clothing Categories & Base Pricing</h3>
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {(overview.categories?.clothing_categories || []).map((cat) => {
                  const p = categories?.garment_pricing?.[cat];
                  return (
                    <div key={cat} className="p-3 rounded-xl bg-alabaster border flex items-center justify-between">
                      <span className="font-semibold text-obsidian">{cat}</span>
                      <span className="text-neutral-600">
                        {p ? `₹${p.stitching} · ${p.meters}m` : "Active"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white border space-y-3">
              <h3 className="font-serif text-2xl font-bold">Fabric Categories & Customers</h3>
              <div className="flex flex-wrap gap-2">
                {(overview.categories?.fabric_categories || []).map((fc) => (
                  <span key={fc} className="px-3 py-1.5 rounded-full bg-obsidian text-champagne-light text-xs font-semibold">
                    {fc}
                  </span>
                ))}
              </div>
              <div className="pt-3 border-t border-neutral-100 grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-alabaster border">
                  <div className="text-neutral-500">Customers</div>
                  <div className="font-serif text-2xl font-bold">{overview.metrics.total_customers}</div>
                </div>
                <div className="p-3 rounded-xl bg-alabaster border">
                  <div className="text-neutral-500">Tailor Partners</div>
                  <div className="font-serif text-2xl font-bold">{overview.metrics.total_tailors}</div>
                </div>
                <div className="p-3 rounded-xl bg-alabaster border">
                  <div className="text-neutral-500">Reviews</div>
                  <div className="font-serif text-2xl font-bold">{overview.metrics.total_reviews}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="rounded-2xl bg-white border overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-alabaster border-b">
              <tr>
                <th className="p-3">Order #</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Shop</th>
                <th className="p-3">Garment</th>
                <th className="p-3">Delivery Stage</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3 font-bold">{o.order_number}</td>
                  <td className="p-3">{o.customer_name}</td>
                  <td className="p-3">{o.shop_name}</td>
                  <td className="p-3">{o.design?.category} ({o.color_name})</td>
                  <td className="p-3">
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        const nextStage = e.target.value;
                        await window.StyleStitchAPI.updateTailorOrderStatus(o.id, {
                          status: nextStage,
                          note: `Admin updated stage to ${nextStage}`,
                        });
                        setAdminMsg(`Order ${o.order_number} moved to ${nextStage}.`);
                        loadAll();
                      }}
                      className="rounded-lg border px-2 py-1 text-xs bg-white font-semibold"
                    >
                      {(categories?.order_stages || []).map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">{o.payment_status} ({o.payment_ref})</td>
                  <td className="p-3 font-bold">₹{o.total_price.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "shops" && (
        <div className="grid md:grid-cols-2 gap-4">
          {shops.map((s) => (
            <div key={s.id} className="p-5 rounded-2xl bg-white border flex items-center justify-between">
              <div>
                <div className="font-serif text-xl font-bold">{s.name} ({s.city})</div>
                <div className="text-xs text-neutral-500">{s.specialty} · ★ {s.rating}</div>
              </div>
              <button
                onClick={async () => {
                  await window.StyleStitchAPI.toggleShopVerify(s.id);
                  loadAll();
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                  s.verified ? "bg-emerald-100 text-emerald-800" : "bg-neutral-200 text-neutral-700"
                }`}
              >
                {s.verified ? "Verified ✓" : "Unverified"}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "fabrics" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {fabrics.map((f) => (
            <div key={f.id} className="p-4 rounded-2xl bg-white border space-y-1">
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${f.is_sample ? "bg-neutral-200" : "bg-emerald-100 text-emerald-800"}`}>
                {f.is_sample ? "Sample Data" : "Live Shop Inventory"}
              </span>
              <div className="font-serif text-lg font-bold">{f.name}</div>
              <div className="text-xs text-neutral-500">{f.category} · {f.shop_name} · ₹{f.price_per_meter}/m</div>
              <div className="text-xs font-semibold">{f.total_stock_meters}m across {f.colors.length} colours</div>
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="rounded-2xl bg-white border overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-alabaster border-b">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3 font-semibold">{u.name}</td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3 uppercase font-bold">{u.role}</td>
                  <td className="p-3">{u.phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="p-4 rounded-2xl bg-white border flex items-center justify-between">
              <div>
                <div className="text-xs font-bold">{r.user_name} → {r.shop_name} ({"★".repeat(r.rating)})</div>
                <div className="text-sm text-neutral-700">{r.comment}</div>
              </div>
              <button
                onClick={async () => {
                  await window.StyleStitchAPI.deleteAdminReview(r.id);
                  loadAll();
                }}
                className="text-xs text-red-600 font-semibold"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

window.CustomerDashboard = CustomerDashboard;
window.TailorDashboard = TailorDashboard;
window.AdminDashboard = AdminDashboard;
