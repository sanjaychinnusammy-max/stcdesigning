/* 6-Step Guided Custom Clothing Order System + Gemini AI Design Studio */

const SIZE_PRESETS = {
  XS: { shoulder: 13.5, chest: 32, waist: 26, hip: 34.5, sleeve_length: 14, armhole: 15, neck: 13, dress_length: 40 },
  S: { shoulder: 14, chest: 34, waist: 28, hip: 36.5, sleeve_length: 14.5, armhole: 15.8, neck: 13.5, dress_length: 41 },
  M: { shoulder: 14.5, chest: 36, waist: 30, hip: 38.5, sleeve_length: 15, armhole: 16.5, neck: 14, dress_length: 42 },
  L: { shoulder: 15.2, chest: 39, waist: 33, hip: 41.5, sleeve_length: 15.5, armhole: 17.5, neck: 14.5, dress_length: 43 },
  XL: { shoulder: 16, chest: 42, waist: 36, hip: 44.5, sleeve_length: 16, armhole: 18.5, neck: 15, dress_length: 44 },
  XXL: { shoulder: 16.8, chest: 45, waist: 39, hip: 47.5, sleeve_length: 16.5, armhole: 19.5, neck: 15.5, dress_length: 45 },
};

const MEASUREMENT_LABELS = [
  ["shoulder", "Shoulder Width"],
  ["chest", "Chest / Bust"],
  ["waist", "Waist"],
  ["hip", "Hip"],
  ["sleeve_length", "Sleeve Length"],
  ["armhole", "Armhole"],
  ["neck", "Neck Circumference"],
  ["dress_length", "Dress / Garment Length"],
];

const CUSTOMIZATION_OPTIONS = {
  neck: ["Boat Neck", "Sweetheart", "Classic Round", "Deep V-Neck", "Square Neckline", "Mandarin Notch", "Keyhole Mandarin", "Notch Lapel"],
  sleeve: ["Elbow Length", "Short Cap", "Sleeveless", "Three-Quarter Fitted", "Full French Cuff", "Bishop Draped", "Puffed Heritage", "Two-Piece Tailored"],
  collar: ["None", "Stand Band", "Mandarin Collar", "Semi-Spread Collar", "Structured Lapel", "Peter Pan Collar"],
  back: ["Keyhole Tie-Back", "Deep U-Back with Dori", "Sheer Buttoned Back", "Covered Zip Back", "Split Box-Pleat Yoke", "Low Draped V-Back", "Center Vent Back"],
  front: ["Princess Darted", "Corset Boned", "Front Hook Placket", "Embroidered Yoke", "Concealed Placket", "Double Pleated", "Single-Breasted 2-Button"],
  length: ["Cropped (14.5 in)", "Standard (14 in)", "Hip Length (28 in)", "Mid-Thigh / Knee (40 in)", "Knee-to-Calf (44 in)", "Full Ankle (39 in)", "Floor Length (56 in)"],
  fitting: ["Tailored Fitted", "Sculpted Couture", "Comfort Regular", "Flared A-Line", "Slim Tailored", "Fluid Couture", "Structured Slim"],
  cuts: ["Princess Seam + Piping", "A-Line Flared Panel", "Bias-Cut Fluid Drape", "Darted Contour Fit", "Pleated Architectural", "Box-Pleat Heritage"],
};

function Studio({
  fabrics,
  shops,
  designs,
  categories,
  user,
  aiStatus,
  initialSeed,
  wishlistIds,
  onToggleWishlist,
  onOpenAuth,
  onOrderPlaced,
  onViewOrders,
}) {
  const { GarmentVisualizer, MeasurementGuideSVG } = window.StyleStitchVisuals;

  const [step, setStep] = React.useState(initialSeed?.startStep || 1);
  const [fabricCat, setFabricCat] = React.useState("All");
  const [shopFilter, setShopFilter] = React.useState(initialSeed?.shopId ? String(initialSeed.shopId) : "All");
  const [searchTerm, setSearchTerm] = React.useState("");

  const firstInStockColor = (fab) => (fab?.colors || []).find((c) => c.stock_meters > 0) || null;
  const defaultFabric = initialSeed?.fabric || fabrics[0] || null;
  const [selectedFabric, setSelectedFabric] = React.useState(defaultFabric);
  const [selectedColor, setSelectedColor] = React.useState(firstInStockColor(defaultFabric));

  const [measurements, setMeasurements] = React.useState({
    label: "My Bespoke Fit",
    standard_size: "M",
    unit: "in",
    ...SIZE_PRESETS.M,
  });
  const [activeMeasureField, setActiveMeasureField] = React.useState("chest");
  const [savedMeasurements, setSavedMeasurements] = React.useState([]);
  const [measureSaveMsg, setMeasureSaveMsg] = React.useState("");

  const initCategory = initialSeed?.category || "Designer Blouse";
  const initDesign =
    initialSeed?.design ||
    designs.find((d) => d.category === initCategory) ||
    designs[0] ||
    null;

  const [designState, setDesignState] = React.useState({
    category: initCategory,
    design_catalog_id: initDesign?.id || null,
    design_name: initDesign?.name || "Custom Silhouette",
    neck_design: initDesign?.default_neck || "Boat Neck",
    sleeve_design: initDesign?.default_sleeve || "Elbow Length",
    collar_style: initDesign?.default_collar || "None",
    back_design: initDesign?.default_back || "Keyhole Tie-Back",
    front_design: initDesign?.default_front || "Princess Darted",
    length: initDesign?.default_length || "Cropped (14.5 in)",
    fitting: initDesign?.default_fitting || "Sculpted Couture",
    cuts_and_patterns: "Princess Seam + Piping",
  });
  const [referenceImageUrl, setReferenceImageUrl] = React.useState(null);
  const [uploadingRef, setUploadingRef] = React.useState(false);

  const [embroidery, setEmbroidery] = React.useState({
    embellishments: ["Zari Work"],
    placement: "Neckline, Sleeve Borders & Back Keyhole",
    color: "Champagne Gold",
    color_hex: "#E5C98B",
    style: "Balanced",
  });
  const [customInstructions, setCustomInstructions] = React.useState("");

  const [aiResult, setAiResult] = React.useState(null);
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiImageLoading, setAiImageLoading] = React.useState(false);

  const [quote, setQuote] = React.useState(null);
  const [addresses, setAddresses] = React.useState([]);
  const [selectedAddressId, setSelectedAddressId] = React.useState("new");
  const [newAddress, setNewAddress] = React.useState({
    label: "Home",
    recipient_name: user?.name || "",
    phone: user?.phone || "",
    street: "",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "",
  });
  const [paymentMethod, setPaymentMethod] = React.useState("UPI / Card (Demo Gateway)");
  const [placingOrder, setPlacingOrder] = React.useState(false);
  const [placedOrder, setPlacedOrder] = React.useState(null);
  const [studioError, setStudioError] = React.useState("");
  const [saveDesignMsg, setSaveDesignMsg] = React.useState("");

  // Sync loaded saved design or seed changes
  React.useEffect(() => {
    if (!selectedFabric && fabrics.length > 0 && !initialSeed?.fabric && !initialSeed?.savedConfig) {
      const fab = fabrics.find((f) => (f.colors || []).some((c) => c.stock_meters > 0)) || fabrics[0];
      setSelectedFabric(fab);
      setSelectedColor(firstInStockColor(fab));
    }
  }, [fabrics]);

  React.useEffect(() => {
    if (initialSeed?.savedConfig) {
      const cfg = initialSeed.savedConfig;
      const fab = fabrics.find((f) => f.id === cfg.fabric_id) || fabrics[0];
      if (fab) {
        setSelectedFabric(fab);
        const matched = fab.colors.find((c) => c.id === cfg.fabric_color_id && c.stock_meters > 0);
        setSelectedColor(matched || firstInStockColor(fab));
      }
      if (cfg.measurements) setMeasurements(cfg.measurements);
      if (cfg.design) setDesignState(cfg.design);
      if (cfg.embroidery) setEmbroidery(cfg.embroidery);
      if (cfg.custom_instructions) setCustomInstructions(cfg.custom_instructions);
      setStep(6);
    } else if (initialSeed?.fabric) {
      setSelectedFabric(initialSeed.fabric);
      setSelectedColor(firstInStockColor(initialSeed.fabric));
      setStep(2);
    } else if (initialSeed?.category) {
      const d = designs.find((x) => x.category === initialSeed.category);
      setDesignState((prev) => ({
        ...prev,
        category: initialSeed.category,
        design_catalog_id: d?.id || null,
        design_name: d?.name || prev.design_name,
        neck_design: d?.default_neck || prev.neck_design,
        sleeve_design: d?.default_sleeve || prev.sleeve_design,
        collar_style: d?.default_collar || prev.collar_style,
        back_design: d?.default_back || prev.back_design,
        front_design: d?.default_front || prev.front_design,
        length: d?.default_length || prev.length,
        fitting: d?.default_fitting || prev.fitting,
      }));
      setStep(initialSeed?.startStep || 4);
    } else if (initialSeed?.startStep) {
      setStep(initialSeed.startStep);
    }
    if (initialSeed?.shopId) {
      setShopFilter(String(initialSeed.shopId));
    }
  }, [initialSeed]);

  // Load saved measurements & addresses for logged-in customer
  React.useEffect(() => {
    if (!user) return;
    setNewAddress((a) => ({
      ...a,
      recipient_name: a.recipient_name || user.name || "",
      phone: a.phone || user.phone || "",
    }));
    window.StyleStitchAPI.getMeasurements()
      .then((res) => setSavedMeasurements(res.measurements || []))
      .catch(() => {});
    window.StyleStitchAPI.getAddresses()
      .then((res) => {
        const list = res.addresses || [];
        setAddresses(list);
        if (list.length > 0) setSelectedAddressId(String(list[0].id));
      })
      .catch(() => {});
  }, [user]);

  // Recompute live quote whenever selections change
  React.useEffect(() => {
    if (!selectedFabric) return;
    window.StyleStitchAPI.estimateOrder({
      fabric_id: selectedFabric.id,
      category: designState.category,
      design_catalog_id: designState.design_catalog_id,
      embellishments: embroidery.embellishments,
      intensity: embroidery.style,
    })
      .then((res) => setQuote(res.quote))
      .catch(() => {});
  }, [selectedFabric, designState.category, designState.design_catalog_id, embroidery.embellishments, embroidery.style]);

  const filteredFabrics = fabrics.filter((f) => {
    if (fabricCat !== "All" && f.category !== fabricCat) return false;
    if (shopFilter !== "All" && String(f.shop_id) !== shopFilter) return false;
    if (
      searchTerm &&
      !f.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !f.description.toLowerCase().includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleSelectFabric = (fab) => {
    setSelectedFabric(fab);
    setSelectedColor(firstInStockColor(fab));
    setStep(2);
  };

  const handleApplySizePreset = (sz) => {
    setMeasurements((prev) => ({
      ...prev,
      standard_size: sz,
      ...SIZE_PRESETS[sz],
    }));
  };

  const handleSaveMeasurementToProfile = async () => {
    if (!user) {
      onOpenAuth("login");
      return;
    }
    setMeasureSaveMsg("");
    try {
      const res = await window.StyleStitchAPI.saveMeasurement(measurements);
      setSavedMeasurements((prev) => [res.measurement, ...prev]);
      setMeasureSaveMsg("Measurements saved to your customer profile.");
    } catch (err) {
      setMeasureSaveMsg(err.message);
    }
  };

  const handleSelectDesignCard = (d) => {
    setDesignState((prev) => ({
      ...prev,
      category: d.category,
      design_catalog_id: d.id,
      design_name: d.name,
      neck_design: d.default_neck,
      sleeve_design: d.default_sleeve,
      collar_style: d.default_collar,
      back_design: d.default_back,
      front_design: d.default_front,
      length: d.default_length,
      fitting: d.default_fitting,
    }));
  };

  const handleUploadReference = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingRef(true);
    setStudioError("");
    try {
      const res = await window.StyleStitchAPI.uploadReferenceImage(file);
      setReferenceImageUrl(res.url);
    } catch (err) {
      setStudioError(err.message);
    } finally {
      setUploadingRef(false);
    }
  };

  const toggleEmbellishment = (name) => {
    setEmbroidery((prev) => {
      const exists = prev.embellishments.includes(name);
      return {
        ...prev,
        embellishments: exists
          ? prev.embellishments.filter((x) => x !== name)
          : [...prev.embellishments, name],
      };
    });
  };

  const handleRunGeminiDesign = async (withImage = false) => {
    if (!selectedFabric || !selectedColor) return;
    setAiLoading(true);
    setStudioError("");
    try {
      const res = await window.StyleStitchAPI.generateAiDesign({
        fabric_name: selectedFabric.name,
        fabric_category: selectedFabric.category,
        color_name: selectedColor.color_name,
        color_hex: selectedColor.hex_code,
        clothing_category: designState.category,
        design_name: designState.design_name,
        neck_design: designState.neck_design,
        sleeve_design: designState.sleeve_design,
        collar_style: designState.collar_style,
        back_design: designState.back_design,
        front_design: designState.front_design,
        length: designState.length,
        fitting: designState.fitting,
        cuts_and_patterns: designState.cuts_and_patterns,
        embellishments: embroidery.embellishments,
        embroidery_placement: embroidery.placement,
        embroidery_color: embroidery.color,
        embroidery_style: embroidery.style,
        custom_instructions: customInstructions,
        reference_image_url: referenceImageUrl,
        generate_image: withImage,
      });
      setAiResult(res);
    } catch (err) {
      setStudioError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateAiPreviewImage = async () => {
    if (!aiResult?.blueprint?.image_generation_prompt) return;
    setAiImageLoading(true);
    try {
      const res = await window.StyleStitchAPI.generateAiImage({
        prompt: aiResult.blueprint.image_generation_prompt,
        reference_image_url: referenceImageUrl,
      });
      setAiResult((prev) => ({
        ...prev,
        generated_image_url: res.image_url || prev.generated_image_url,
        image_error: res.error || null,
      }));
    } catch (err) {
      setStudioError(err.message);
    } finally {
      setAiImageLoading(false);
    }
  };

  const handleApplySuggestion = (sug) => {
    setDesignState((prev) => ({
      ...prev,
      neck_design: sug.neck_design,
      sleeve_design: sug.sleeve_design,
      back_design: sug.back_design,
    }));
    setCustomInstructions((prev) =>
      prev ? `${prev}\nAI Variation (${sug.title}): ${sug.embroidery_note}` : `${sug.title}: ${sug.embroidery_note}`
    );
  };

  const handleSaveDesignToProfile = async () => {
    if (!user) {
      onOpenAuth("login");
      return;
    }
    setSaveDesignMsg("");
    try {
      await window.StyleStitchAPI.saveDesign({
        title: `${selectedColor?.color_name || ""} ${designState.category} in ${selectedFabric?.name || ""}`,
        config_json: {
          fabric_id: selectedFabric.id,
          fabric_color_id: selectedColor.id,
          measurements,
          design: designState,
          embroidery,
          custom_instructions: customInstructions,
        },
        ai_preview_url: aiResult?.generated_image_url || null,
        ai_summary: aiResult?.blueprint?.tailor_blueprint || null,
      });
      setSaveDesignMsg("Design saved to your Customer Dashboard!");
    } catch (err) {
      setSaveDesignMsg(err.message);
    }
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      onOpenAuth("login");
      return;
    }
    if (!selectedFabric || !selectedColor) {
      setStudioError("Please select a fabric and colour first.");
      return;
    }

    let deliveryAddress = null;
    if (selectedAddressId !== "new") {
      deliveryAddress = addresses.find((a) => String(a.id) === selectedAddressId);
    } else {
      if (!newAddress.recipient_name || !newAddress.street || !newAddress.city || !newAddress.postal_code) {
        setStudioError("Please fill in your delivery address details.");
        return;
      }
      deliveryAddress = newAddress;
    }

    setPlacingOrder(true);
    setStudioError("");
    try {
      if (selectedAddressId === "new") {
        await window.StyleStitchAPI.saveAddress({ ...newAddress, is_default: addresses.length === 0 }).catch(() => {});
      }
      await window.StyleStitchAPI.createPaymentIntent(quote?.total_price || 2500, paymentMethod);
      const res = await window.StyleStitchAPI.placeOrder({
        fabric_id: selectedFabric.id,
        fabric_color_id: selectedColor.id,
        measurements,
        design: designState,
        embroidery,
        custom_instructions: customInstructions,
        reference_image_url: referenceImageUrl,
        ai_preview_url: aiResult?.generated_image_url || null,
        ai_design_notes: aiResult?.blueprint || null,
        delivery_address: deliveryAddress,
        payment_method: paymentMethod,
      });
      setPlacedOrder(res.order);
      if (onOrderPlaced) onOrderPlaced(res.order);
    } catch (err) {
      setStudioError(err.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  const categoryDesigns = designs.filter((d) => d.category === designState.category);

  const STEPS = [
    [1, "Fabric"],
    [2, "Colour"],
    [3, "Measurements"],
    [4, "Shape & Design"],
    [5, "Embroidery & AI"],
    [6, "Preview & Order"],
  ];

  if (placedOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 animate-fade-up">
        <div className="rounded-3xl bg-white border border-champagne p-8 shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-emerald-700 font-bold">
                Order Confirmed & Reserved
              </div>
              <h2 className="font-serif text-4xl font-bold text-obsidian mt-1">
                Order {placedOrder.order_number}
              </h2>
              <p className="text-sm text-neutral-600 mt-1">
                Assigned to <strong>{placedOrder.shop_name}</strong> ({placedOrder.shop_city}) · Payment Ref:{" "}
                <code className="text-xs bg-neutral-100 px-2 py-0.5 rounded">{placedOrder.payment_ref}</code>
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-neutral-500">Total Paid</div>
              <div className="font-serif text-3xl font-bold text-obsidian">
                ₹{placedOrder.total_price.toLocaleString()}
              </div>
              <div className="text-xs text-champagne-dark font-semibold">
                Est. Delivery: {placedOrder.estimated_delivery_date}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-neutral-500 mb-3">
              9-Stage Live Tailoring Tracker
            </div>
            <window.StyleStitchVisuals.OrderTrackerStepper
              currentStage={placedOrder.status}
              stages={categories.order_stages || []}
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            {onViewOrders && (
              <button
                onClick={onViewOrders}
                className="px-6 py-2.5 rounded-full bg-obsidian text-champagne-light text-sm font-semibold hover:bg-champagne hover:text-obsidian transition"
              >
                Track in My Orders →
              </button>
            )}
            <button
              onClick={() => {
                setPlacedOrder(null);
                setStep(1);
              }}
              className="px-6 py-2.5 rounded-full border border-obsidian text-obsidian text-sm font-semibold hover:bg-neutral-100"
            >
              Design Another Outfit
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      {/* 6-STEP PROGRESS BAR */}
      <div className="rounded-2xl bg-obsidian text-alabaster p-3 sm:p-4 mb-8 shadow-lg">
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
          {STEPS.map(([num, label]) => {
            const active = step === num;
            const completed = step > num;
            return (
              <button
                key={num}
                onClick={() => setStep(num)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition ${
                  active
                    ? "bg-champagne text-obsidian font-bold"
                    : completed
                    ? "bg-white/10 text-champagne-light hover:bg-white/15"
                    : "text-neutral-400 hover:bg-white/5"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    active ? "bg-obsidian text-champagne-light" : "bg-white/10"
                  }`}
                >
                  {completed ? "✓" : num}
                </span>
                <span className="text-xs truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {studioError && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {studioError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* MAIN STEP CONTENT */}
        <div className="lg:col-span-8 space-y-6">
          {/* STEP 1: FABRIC SELECTION */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">Step 1 of 6</div>
                  <h2 className="font-serif text-3xl font-bold text-obsidian">Select Your Fabric</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search silk, cotton, zari..."
                    className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm focus:outline-none focus:border-champagne"
                  />
                  <select
                    value={shopFilter}
                    onChange={(e) => setShopFilter(e.target.value)}
                    className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm"
                  >
                    <option value="All">All Tailoring Shops</option>
                    {shops.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {["All", ...(categories.fabric_categories || [])].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFabricCat(cat)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition ${
                      fabricCat === cat
                        ? "bg-obsidian text-champagne-light border-obsidian"
                        : "bg-white text-neutral-700 border-neutral-300 hover:border-champagne"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {filteredFabrics.length === 0 && (
                  <div className="sm:col-span-2 p-8 rounded-2xl bg-white border border-neutral-200 text-center space-y-3">
                    <div className="text-sm font-semibold text-obsidian">No fabrics match your current filters.</div>
                    <button
                      onClick={() => {
                        setFabricCat("All");
                        setShopFilter("All");
                        setSearchTerm("");
                      }}
                      className="px-4 py-2 rounded-full bg-obsidian text-champagne-light text-xs font-semibold"
                    >
                      Reset Fabric Filters
                    </button>
                  </div>
                )}
                {filteredFabrics.map((fab) => {
                  const isSelected = selectedFabric?.id === fab.id;
                  const isWished = wishlistIds.includes(fab.id);
                  const inStockColors = (fab.colors || []).filter((c) => c.stock_meters > 0);
                  return (
                    <div
                      key={fab.id}
                      className={`rounded-2xl bg-white border overflow-hidden card-hover flex flex-col ${
                        isSelected ? "border-champagne ring-2 ring-champagne/40" : "border-neutral-200"
                      }`}
                    >
                      <div className="relative h-44 bg-obsidian">
                        <img src={fab.image_url} alt={fab.name} className="w-full h-full object-cover" />
                        <button
                          onClick={() => onToggleWishlist(fab.id)}
                          title="Save to Wishlist"
                          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-sm shadow ${
                            isWished ? "bg-champagne text-obsidian" : "bg-obsidian/80 text-white"
                          }`}
                        >
                          {isWished ? "♥" : "♡"}
                        </button>
                        <div className="absolute top-3 left-3 flex gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-obsidian/85 text-champagne-light">
                            {fab.category}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              fab.is_sample ? "bg-white/90 text-neutral-700" : "bg-emerald-600 text-white"
                            }`}
                          >
                            {fab.is_sample ? "Sample" : "Live Shop"}
                          </span>
                        </div>
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="text-[11px] font-medium text-neutral-500">
                            {fab.shop_name} · ★ {fab.shop_rating}
                          </div>
                          <h3 className="font-serif text-xl font-bold text-obsidian">{fab.name}</h3>
                          <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{fab.description}</p>
                        </div>
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-sm font-bold text-obsidian">₹{fab.price_per_meter}/m</span>
                            <span className="text-neutral-500">{fab.total_stock_meters}m available</span>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-1.5">
                              {inStockColors.map((c) => (
                                <span
                                  key={c.id}
                                  title={`${c.color_name} (${c.stock_meters}m)`}
                                  className="w-4 h-4 rounded-full border border-neutral-300"
                                  style={{ backgroundColor: c.hex_code }}
                                />
                              ))}
                            </div>
                            <button
                              disabled={inStockColors.length === 0}
                              onClick={() => handleSelectFabric(fab)}
                              className="px-4 py-1.5 rounded-full bg-obsidian hover:bg-champagne hover:text-obsidian text-alabaster text-xs font-semibold transition disabled:opacity-40"
                            >
                              {inStockColors.length === 0 ? "Out of Stock" : isSelected ? "Selected →" : "Select Fabric"}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: COLOUR SELECTION */}
          {step === 2 && selectedFabric && (() => {
            const availableColors = (selectedFabric.colors || []).filter((c) => c.stock_meters > 0);
            return (
              <div className="rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">Step 2 of 6</div>
                    <h2 className="font-serif text-3xl font-bold text-obsidian">Choose Available Colour</h2>
                    <p className="text-sm text-neutral-600 mt-1">
                      Showing only verified in-stock colour bolts for <strong>{selectedFabric.name}</strong> at{" "}
                      <strong>{selectedFabric.shop_name}</strong>.
                    </p>
                  </div>
                  <button
                    onClick={() => setStep(1)}
                    className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold text-obsidian hover:border-champagne"
                  >
                    ← Back to Fabrics
                  </button>
                </div>

                {availableColors.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800 flex items-center justify-between">
                    <span>All colour bolts for this fabric are currently out of stock.</span>
                    <button
                      onClick={() => setStep(1)}
                      className="px-4 py-2 rounded-full bg-obsidian text-champagne-light text-xs font-semibold"
                    >
                      Choose Another Fabric
                    </button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {availableColors.map((col) => {
                      const active = selectedColor?.id === col.id;
                      return (
                        <button
                          key={col.id}
                          onClick={() => setSelectedColor(col)}
                          className={`flex items-center gap-4 p-4 rounded-2xl border text-left transition ${
                            active
                              ? "border-champagne bg-champagne/10 ring-2 ring-champagne/40"
                              : "border-neutral-200 hover:border-champagne/60"
                          }`}
                        >
                          <div
                            className="w-14 h-14 rounded-2xl border border-neutral-300 shadow-inner shrink-0"
                            style={{ backgroundColor: col.hex_code }}
                          />
                          <div className="flex-1">
                            <div className="font-semibold text-obsidian">{col.color_name}</div>
                            <div className="text-xs text-neutral-500 mt-0.5">{col.hex_code}</div>
                            <div className="text-xs font-medium text-emerald-700 mt-1">
                              {col.stock_meters} metres in stock
                            </div>
                          </div>
                          {active && (
                            <span className="px-2.5 py-1 rounded-full bg-obsidian text-champagne-light text-[11px] font-semibold">
                              Active
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedColor && (
                  <div
                    className="rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4 border border-champagne/40"
                    style={{
                      background: `linear-gradient(125deg, ${selectedColor.hex_code} 0%, #0B0B0D 100%)`,
                    }}
                  >
                    <div>
                      <div className="text-xs uppercase tracking-widest text-champagne-light">Fabric Drape Preview</div>
                      <div className="font-serif text-2xl font-bold mt-0.5">
                        {selectedColor.color_name} · {selectedFabric.name}
                      </div>
                      <div className="text-xs text-neutral-200 mt-1">
                        {selectedFabric.weave_type} · ₹{selectedFabric.price_per_meter}/metre
                      </div>
                    </div>
                    <button
                      onClick={() => setStep(3)}
                      className="px-6 py-2.5 rounded-full bg-champagne text-obsidian font-semibold text-sm hover:bg-champagne-light transition"
                    >
                      Continue to Measurements →
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* STEP 3: SIZE & MEASUREMENTS */}
          {step === 3 && (
            <div className="rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">Step 3 of 6</div>
                  <h2 className="font-serif text-3xl font-bold text-obsidian">Size & Custom Measurements</h2>
                </div>
                {savedMeasurements.length > 0 && (
                  <select
                    onChange={(e) => {
                      const found = savedMeasurements.find((m) => String(m.id) === e.target.value);
                      if (found) setMeasurements(found);
                    }}
                    className="rounded-full border border-champagne/60 px-4 py-1.5 text-xs font-semibold"
                    defaultValue=""
                  >
                    <option value="" disabled>Load Saved Profile Fit...</option>
                    {savedMeasurements.map((m) => (
                      <option key={m.id} value={m.id}>{m.label} ({m.standard_size})</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-neutral-600 uppercase tracking-wider mb-2">
                  Standard Size Quick-Fill
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(SIZE_PRESETS).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => handleApplySizePreset(sz)}
                      className={`px-4 py-2 rounded-xl text-sm font-bold border transition ${
                        measurements.standard_size === sz
                          ? "bg-obsidian text-champagne-light border-obsidian"
                          : "bg-alabaster text-obsidian border-neutral-300 hover:border-champagne"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-7 grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-neutral-700">Measurement Profile Name</label>
                    <input
                      type="text"
                      value={measurements.label}
                      onChange={(e) => setMeasurements({ ...measurements, label: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  {MEASUREMENT_LABELS.map(([key, label]) => (
                    <div key={key}>
                      <label className="text-xs font-semibold text-neutral-700">
                        {label} ({measurements.unit})
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        value={measurements[key]}
                        onFocus={() => setActiveMeasureField(key)}
                        onChange={(e) =>
                          setMeasurements({ ...measurements, [key]: Number(e.target.value) || 0 })
                        }
                        className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-champagne focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="md:col-span-5">
                  <MeasurementGuideSVG activeField={activeMeasureField} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-200">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setStep(2)}
                    className="px-4 py-2 rounded-full border border-neutral-300 text-obsidian text-xs font-semibold hover:border-champagne"
                  >
                    ← Back to Colour
                  </button>
                  <button
                    onClick={handleSaveMeasurementToProfile}
                    className="px-5 py-2 rounded-full border border-obsidian text-obsidian text-xs font-semibold hover:bg-neutral-100"
                  >
                    Save Measurements to Profile
                  </button>
                  {measureSaveMsg && <span className="text-xs text-emerald-700 font-medium">{measureSaveMsg}</span>}
                </div>
                <button
                  onClick={() => setStep(4)}
                  className="px-6 py-2.5 rounded-full bg-obsidian text-champagne-light text-sm font-semibold hover:bg-champagne hover:text-obsidian transition"
                >
                  Continue to Clothing Shape →
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: CLOTHING SHAPE & DESIGN */}
          {step === 4 && (
            <div className="rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6">
              <div>
                <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">Step 4 of 6</div>
                <h2 className="font-serif text-3xl font-bold text-obsidian">Clothing Shape & Design</h2>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                  Select Clothing Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2">
                  {(categories.clothing_categories || []).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        const match = designs.find((d) => d.category === cat);
                        setDesignState((prev) => ({
                          ...prev,
                          category: cat,
                          design_catalog_id: match?.id || null,
                          design_name: match?.name || `${cat} Bespoke`,
                          neck_design: match?.default_neck || prev.neck_design,
                          sleeve_design: match?.default_sleeve || prev.sleeve_design,
                          collar_style: match?.default_collar || prev.collar_style,
                          back_design: match?.default_back || prev.back_design,
                          front_design: match?.default_front || prev.front_design,
                          length: match?.default_length || prev.length,
                          fitting: match?.default_fitting || prev.fitting,
                        }));
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                        designState.category === cat
                          ? "bg-obsidian text-champagne-light border-obsidian"
                          : "bg-alabaster text-obsidian border-neutral-200 hover:border-champagne"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {categoryDesigns.length > 0 && (
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-2">
                    Visual Reference Designs for {designState.category}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {categoryDesigns.map((d) => {
                      const active = designState.design_catalog_id === d.id;
                      return (
                        <button
                          key={d.id}
                          onClick={() => handleSelectDesignCard(d)}
                          className={`p-4 rounded-2xl border text-left transition flex gap-3 items-center ${
                            active
                              ? "border-champagne bg-champagne/10 ring-2 ring-champagne/40"
                              : "border-neutral-200 hover:border-champagne/60"
                          }`}
                        >
                          <div className="w-24 shrink-0">
                            <GarmentVisualizer
                              colorHex={selectedColor?.hex_code || "#5C1224"}
                              category={d.category}
                              neckDesign={d.default_neck}
                              sleeveDesign={d.default_sleeve}
                              embellishments={embroidery.embellishments}
                              embroideryColor={embroidery.color_hex}
                              fabricName=""
                              size="sm"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-serif text-lg font-bold text-obsidian leading-tight">{d.name}</span>
                              <span className="text-xs font-semibold text-champagne-dark shrink-0">
                                ₹{d.base_stitching_cost}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{d.description}</p>
                            <div className="text-[11px] text-neutral-500 mt-2">
                              {d.default_neck} · {d.default_sleeve} · {d.meters_required}m fabric
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  ["neck_design", "Neck Design", CUSTOMIZATION_OPTIONS.neck],
                  ["sleeve_design", "Sleeve Design", CUSTOMIZATION_OPTIONS.sleeve],
                  ["collar_style", "Collar Style", CUSTOMIZATION_OPTIONS.collar],
                  ["back_design", "Back Design", CUSTOMIZATION_OPTIONS.back],
                  ["front_design", "Front Design", CUSTOMIZATION_OPTIONS.front],
                  ["length", "Length", CUSTOMIZATION_OPTIONS.length],
                  ["fitting", "Fitting", CUSTOMIZATION_OPTIONS.fitting],
                  ["cuts_and_patterns", "Cuts & Patterns", CUSTOMIZATION_OPTIONS.cuts],
                ].map(([field, label, opts]) => (
                  <div key={field}>
                    <label className="text-xs font-semibold text-neutral-700">{label}</label>
                    <select
                      value={designState[field]}
                      onChange={(e) => setDesignState({ ...designState, [field]: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm bg-white"
                    >
                      {!opts.includes(designState[field]) && (
                        <option value={designState[field]}>{designState[field]}</option>
                      )}
                      {opts.map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-alabaster border border-dashed border-champagne/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-obsidian">Upload Reference Photograph (Optional)</div>
                  <div className="text-xs text-neutral-600">
                    Upload a sketch or inspiration photo — Gemini AI and your tailor will inspect it directly.
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {referenceImageUrl && (
                    <>
                      <img
                        src={referenceImageUrl}
                        alt="Uploaded reference"
                        className="w-12 h-12 rounded-xl object-cover border border-champagne"
                      />
                      <button
                        type="button"
                        onClick={() => setReferenceImageUrl(null)}
                        className="text-xs text-red-600 hover:underline font-semibold"
                      >
                        Remove
                      </button>
                    </>
                  )}
                  <label className="cursor-pointer px-4 py-2 rounded-full bg-obsidian text-champagne-light text-xs font-semibold hover:bg-champagne hover:text-obsidian transition">
                    {uploadingRef ? "Uploading..." : referenceImageUrl ? "Change Photo" : "Upload Photo"}
                    <input type="file" accept="image/*" onChange={handleUploadReference} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => setStep(3)}
                  className="px-4 py-2 rounded-full border border-neutral-300 text-obsidian text-xs font-semibold hover:border-champagne"
                >
                  ← Back to Measurements
                </button>
                <button
                  onClick={() => setStep(5)}
                  className="px-6 py-2.5 rounded-full bg-obsidian text-champagne-light text-sm font-semibold hover:bg-champagne hover:text-obsidian transition"
                >
                  Continue to Embroidery & Gemini AI →
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: EMBROIDERY & GEMINI AI DESIGN STUDIO */}
          {step === 5 && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">Step 5 of 6</div>
                  <h2 className="font-serif text-3xl font-bold text-obsidian">Embroidery & Additional Customization</h2>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {(categories.embellishment_options || []).map((opt) => {
                    const active = embroidery.embellishments.includes(opt.name);
                    return (
                      <button
                        key={opt.name}
                        onClick={() => toggleEmbellishment(opt.name)}
                        className={`p-3 rounded-xl border text-left transition ${
                          active
                            ? "bg-obsidian text-champagne-light border-obsidian"
                            : "bg-alabaster text-obsidian border-neutral-200 hover:border-champagne"
                        }`}
                      >
                        <div className="text-xs font-semibold leading-tight">{opt.name}</div>
                        <div className={`text-[11px] mt-1 ${active ? "text-champagne-light/80" : "text-neutral-500"}`}>
                          +₹{opt.base_price}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-neutral-700">Placement</label>
                    <select
                      value={embroidery.placement}
                      onChange={(e) => setEmbroidery({ ...embroidery, placement: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    >
                      <option>Neckline & Sleeves</option>
                      <option>Neckline, Sleeve Borders & Back Keyhole</option>
                      <option>All-Over Motif Scattering</option>
                      <option>Hemline & Border Only</option>
                      <option>Yoke & Collar</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-700">Thread / Accent Colour</label>
                    <select
                      value={embroidery.color}
                      onChange={(e) => {
                        const map = {
                          "Champagne Gold": "#E5C98B",
                          "Antique Zari": "#C9A45C",
                          "Silver Sterling": "#D9DEE4",
                          "Ivory Pearl": "#FAF8F5",
                          "Tone-on-Tone": selectedColor?.hex_code || "#C9A45C",
                        };
                        setEmbroidery({ ...embroidery, color: e.target.value, color_hex: map[e.target.value] || "#E5C98B" });
                      }}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    >
                      <option>Champagne Gold</option>
                      <option>Antique Zari</option>
                      <option>Silver Sterling</option>
                      <option>Ivory Pearl</option>
                      <option>Tone-on-Tone</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-neutral-700">Embroidery Density</label>
                    <select
                      value={embroidery.style}
                      onChange={(e) => setEmbroidery({ ...embroidery, style: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    >
                      <option>Minimal</option>
                      <option>Balanced</option>
                      <option>Bridal / Couture</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-700">Additional Tailor Instructions</label>
                  <textarea
                    rows="2"
                    value={customInstructions}
                    onChange={(e) => setCustomInstructions(e.target.value)}
                    placeholder="Add lining preference, seam allowance, tassel request, or fit notes..."
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* GEMINI AI DESIGN GENERATOR */}
              <div className="rounded-3xl bg-obsidian text-alabaster border border-champagne/40 p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-[0.22em] text-champagne-light font-bold">
                      Google Gemini API · Couture Intelligence
                    </div>
                    <h3 className="font-serif text-3xl font-bold mt-1">AI Design Generator & Suggestions</h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      aiStatus?.configured
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-amber-500/20 text-amber-200 border border-amber-500/40"
                    }`}
                  >
                    {aiStatus?.configured
                      ? `Live: ${aiStatus.text_model} + ${aiStatus.image_model}`
                      : "GEMINI_API_KEY Required for Live AI"}
                  </span>
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed">
                  Powered by the official <code className="text-champagne-light">google-genai</code> Interactions API:
                  synthesizes your fabric, colour, silhouette, embroidery, and uploaded reference photograph into a
                  tailor-ready blueprint, 3 alternative styling variations, and a Nano Banana 3 studio garment render.
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    disabled={aiLoading}
                    onClick={() => handleRunGeminiDesign(false)}
                    className="px-5 py-2.5 rounded-full bg-champagne hover:bg-champagne-light text-obsidian font-semibold text-xs transition disabled:opacity-50"
                  >
                    {aiLoading ? "Consulting Gemini 4 Hydrogen..." : "Generate AI Design Blueprint & Suggestions"}
                  </button>
                  <button
                    disabled={aiLoading}
                    onClick={() => handleRunGeminiDesign(true)}
                    className="px-5 py-2.5 rounded-full border border-champagne/60 hover:bg-white/10 text-alabaster font-semibold text-xs transition disabled:opacity-50"
                  >
                    {aiLoading ? "Generating Blueprint + Render..." : "Generate Blueprint + Nano Banana 3 Image"}
                  </button>
                </div>

                {aiResult && aiResult.status !== "ok" && (
                  <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-400/40 text-amber-100 text-xs space-y-1">
                    <div className="font-bold">Gemini API Notice ({aiResult.status})</div>
                    <div>{aiResult.error}</div>
                    <div className="text-amber-200/80">
                      Live Vector Studio preview remains active on the right; set <code>GEMINI_API_KEY</code> and restart the server to enable live Gemini inference.
                    </div>
                  </div>
                )}

                {aiResult?.blueprint && (
                  <div className="space-y-4 pt-2">
                    <div className="p-5 rounded-2xl bg-charcoal border border-champagne/30 space-y-3">
                      <div className="font-serif text-2xl font-bold text-champagne-light">
                        {aiResult.blueprint.design_title}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3 text-xs text-neutral-200">
                        <div>
                          <div className="text-champagne-light font-semibold mb-0.5">Tailor Blueprint</div>
                          <p>{aiResult.blueprint.tailor_blueprint}</p>
                        </div>
                        <div>
                          <div className="text-champagne-light font-semibold mb-0.5">Silhouette & Drape</div>
                          <p>{aiResult.blueprint.silhouette_notes}</p>
                        </div>
                        <div>
                          <div className="text-champagne-light font-semibold mb-0.5">Embroidery Placement</div>
                          <p>{aiResult.blueprint.embroidery_placement_plan}</p>
                        </div>
                        <div>
                          <div className="text-champagne-light font-semibold mb-0.5">Fabric & Reference Analysis</div>
                          <p>{aiResult.blueprint.fabric_compatibility_note} {aiResult.blueprint.reference_image_analysis}</p>
                        </div>
                      </div>
                      {!aiResult.generated_image_url && (
                        <button
                          disabled={aiImageLoading}
                          onClick={handleGenerateAiPreviewImage}
                          className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-champagne-light"
                        >
                          {aiImageLoading ? "Rendering with Nano Banana 3..." : "Render Visual Preview with Nano Banana 3"}
                        </button>
                      )}
                      {aiResult.generated_image_url && (
                        <div className="pt-2">
                          <div className="text-xs text-champagne-light font-semibold mb-2">
                            Gemini Nano Banana 3 Visual Preview
                          </div>
                          <img
                            src={aiResult.generated_image_url}
                            alt="Gemini AI Garment Preview"
                            className="max-h-72 rounded-2xl border border-champagne/40"
                          />
                        </div>
                      )}
                      {aiResult.image_error && (
                        <div className="text-xs text-amber-300">{aiResult.image_error}</div>
                      )}
                    </div>

                    <div>
                      <div className="text-xs uppercase tracking-widest text-champagne-light font-semibold mb-2">
                        Alternative AI Suggestions (Click to Apply)
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        {aiResult.blueprint.alternative_suggestions.map((sug, i) => (
                          <div key={i} className="p-4 rounded-2xl bg-charcoal border border-white/10 flex flex-col justify-between space-y-2">
                            <div>
                              <div className="font-semibold text-sm text-champagne-light">{sug.title}</div>
                              <p className="text-xs text-neutral-300 mt-1">{sug.rationale}</p>
                              <div className="text-[11px] text-neutral-400 mt-2">
                                {sug.neck_design} · {sug.sleeve_design}
                              </div>
                            </div>
                            <button
                              onClick={() => handleApplySuggestion(sug)}
                              className="w-full py-1.5 rounded-full bg-champagne/20 hover:bg-champagne hover:text-obsidian text-champagne-light text-xs font-semibold transition"
                            >
                              Apply This Variation
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    onClick={() => setStep(4)}
                    className="px-4 py-2 rounded-full border border-champagne/40 text-champagne-light text-xs font-semibold hover:bg-white/10"
                  >
                    ← Back to Shape & Design
                  </button>
                  <button
                    onClick={() => setStep(6)}
                    className="px-6 py-2.5 rounded-full bg-champagne text-obsidian text-sm font-semibold hover:bg-champagne-light transition"
                  >
                    Continue to Final Preview & Order →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: FINAL PREVIEW, PRICE & ORDER */}
          {step === 6 && (!selectedFabric || !selectedColor) && (
            <div className="rounded-3xl bg-white border border-neutral-200 p-8 text-center space-y-4">
              <div className="font-serif text-2xl font-bold text-obsidian">Select a Fabric & In-Stock Colour First</div>
              <p className="text-sm text-neutral-600">
                Choose an available fabric bolt and colour swatch before reviewing your final order.
              </p>
              <button
                onClick={() => setStep(selectedFabric ? 2 : 1)}
                className="px-6 py-2.5 rounded-full bg-obsidian text-champagne-light text-sm font-semibold"
              >
                {selectedFabric ? "Choose Colour in Step 2 →" : "Select Fabric in Step 1 →"}
              </button>
            </div>
          )}

          {step === 6 && selectedFabric && selectedColor && (
            <div className="rounded-3xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-champagne-dark font-bold">Step 6 of 6</div>
                  <h2 className="font-serif text-3xl font-bold text-obsidian">Final Couture Preview & Order</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setStep(5)}
                    className="px-4 py-2 rounded-full border border-neutral-300 text-xs font-semibold text-obsidian hover:border-champagne"
                  >
                    ← Back to Embroidery & AI
                  </button>
                  <button
                    onClick={handleSaveDesignToProfile}
                    className="px-4 py-2 rounded-full border border-champagne text-xs font-semibold text-obsidian hover:bg-champagne/15"
                  >
                    Save Design to Profile
                  </button>
                </div>
              </div>
              {saveDesignMsg && <div className="text-xs text-emerald-700 font-semibold">{saveDesignMsg}</div>}

              {/* COMPLETE SUMMARY */}
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-2xl bg-alabaster border border-neutral-200 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-xs uppercase font-bold text-neutral-500">Fabric & Colour</span>
                    <button onClick={() => setStep(1)} className="text-xs text-champagne-dark font-semibold hover:underline">Edit</button>
                  </div>
                  <div className="font-semibold">{selectedFabric.name} ({selectedFabric.category})</div>
                  <div className="flex items-center gap-2 text-xs text-neutral-600">
                    <span className="w-3.5 h-3.5 rounded-full border" style={{ backgroundColor: selectedColor.hex_code }} />
                    {selectedColor.color_name} ({selectedColor.stock_meters}m stock) · Shop: {selectedFabric.shop_name}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-alabaster border border-neutral-200 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-xs uppercase font-bold text-neutral-500">Measurements ({measurements.standard_size})</span>
                    <button onClick={() => setStep(3)} className="text-xs text-champagne-dark font-semibold hover:underline">Edit</button>
                  </div>
                  <div className="text-xs text-neutral-700 leading-relaxed">
                    Shoulder {measurements.shoulder}" · Chest {measurements.chest}" · Waist {measurements.waist}" · Hip {measurements.hip}" · Sleeve {measurements.sleeve_length}" · Armhole {measurements.armhole}" · Neck {measurements.neck}" · Length {measurements.dress_length}"
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-alabaster border border-neutral-200 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-xs uppercase font-bold text-neutral-500">Shape & Design</span>
                    <button onClick={() => setStep(4)} className="text-xs text-champagne-dark font-semibold hover:underline">Edit</button>
                  </div>
                  <div className="font-semibold">{designState.category} — {designState.design_name}</div>
                  <div className="text-xs text-neutral-600 leading-relaxed">
                    Neck: {designState.neck_design} · Sleeve: {designState.sleeve_design} · Collar: {designState.collar_style} · Front: {designState.front_design} · Back: {designState.back_design} · {designState.length} · {designState.fitting} · {designState.cuts_and_patterns}
                  </div>
                  {referenceImageUrl && (
                    <div className="flex items-center gap-2 pt-1">
                      <img src={referenceImageUrl} alt="Reference" className="w-8 h-8 rounded object-cover border border-champagne" />
                      <span className="text-[11px] text-champagne-dark font-semibold">Reference photo attached</span>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-alabaster border border-neutral-200 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-xs uppercase font-bold text-neutral-500">Embroidery & Notes</span>
                    <button onClick={() => setStep(5)} className="text-xs text-champagne-dark font-semibold hover:underline">Edit</button>
                  </div>
                  <div className="text-xs font-semibold">
                    {embroidery.embellishments.join(", ") || "Minimal Clean Finish"} ({embroidery.style})
                  </div>
                  <div className="text-xs text-neutral-600">
                    {embroidery.placement} in {embroidery.color}
                    {customInstructions ? ` · "${customInstructions}"` : ""}
                  </div>
                  {aiResult?.blueprint?.design_title && (
                    <div className="text-[11px] text-champagne-dark font-semibold">
                      AI Blueprint: {aiResult.blueprint.design_title}
                    </div>
                  )}
                </div>
              </div>

              {quote && (
                <div className="p-4 rounded-2xl bg-alabaster border border-champagne/40 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div>
                    <div className="text-neutral-500">Fabric ({quote.meters_required}m)</div>
                    <div className="font-bold text-obsidian">₹{quote.fabric_cost.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Stitching</div>
                    <div className="font-bold text-obsidian">₹{quote.stitching_cost.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Customization</div>
                    <div className="font-bold text-obsidian">₹{quote.customization_cost.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Delivery</div>
                    <div className="font-bold text-obsidian">{quote.delivery_charge === 0 ? "FREE" : `₹${quote.delivery_charge}`}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Est. Total & ETA</div>
                    <div className="font-bold text-champagne-dark">₹{quote.total_price.toLocaleString()} · {quote.estimated_delivery_date}</div>
                  </div>
                </div>
              )}

              {/* DELIVERY ADDRESS */}
              <div className="p-5 rounded-2xl border border-neutral-200 space-y-4">
                <div className="font-serif text-xl font-bold text-obsidian">Delivery Address</div>
                {addresses.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {addresses.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setSelectedAddressId(String(a.id))}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          selectedAddressId === String(a.id)
                            ? "border-champagne bg-champagne/10 font-semibold"
                            : "border-neutral-200"
                        }`}
                      >
                        <div>{a.label} — {a.recipient_name}</div>
                        <div className="text-neutral-500">{a.street}, {a.city} {a.postal_code}</div>
                      </button>
                    ))}
                    <button
                      onClick={() => setSelectedAddressId("new")}
                      className={`p-3 rounded-xl border text-xs ${
                        selectedAddressId === "new" ? "border-champagne bg-champagne/10 font-semibold" : "border-neutral-200"
                      }`}
                    >
                      + Use New Address
                    </button>
                  </div>
                )}

                {selectedAddressId === "new" && (
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input
                      placeholder="Recipient Name *"
                      value={newAddress.recipient_name}
                      onChange={(e) => setNewAddress({ ...newAddress, recipient_name: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Phone *"
                      value={newAddress.phone}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Address Label (Home/Work)"
                      value={newAddress.label}
                      onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Street Address *"
                      value={newAddress.street}
                      onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                      className="sm:col-span-3 rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="City *"
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="State *"
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="PIN / Postal Code *"
                      value={newAddress.postal_code}
                      onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* PAYMENT & CONFIRM */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div>
                  <label className="text-xs font-semibold text-neutral-600 block mb-1">
                    Payment Gateway (Integration-Ready)
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option>UPI / Card (Demo Gateway)</option>
                    <option>Razorpay Adapter (Sandbox)</option>
                    <option>Stripe Checkout (Sandbox)</option>
                    <option>Cash on Delivery</option>
                  </select>
                </div>
                <button
                  disabled={placingOrder}
                  onClick={handlePlaceOrder}
                  className="px-8 py-3.5 rounded-full bg-obsidian hover:bg-champagne hover:text-obsidian text-champagne-light font-bold text-sm tracking-wide transition shadow-lg disabled:opacity-50"
                >
                  {placingOrder
                    ? "Confirming with Atelier..."
                    : user
                    ? `Place Tailoring Order · ₹${quote?.total_price?.toLocaleString() || "..."}`
                    : "Sign In to Place Order"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* PERSISTENT RIGHT LIVE PREVIEW & QUOTE RAIL */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {aiResult?.generated_image_url ? (
            <div className="rounded-2xl bg-white border border-champagne p-3">
              <div className="text-[11px] uppercase tracking-widest text-champagne-dark font-bold mb-2">
                Gemini Nano Banana 3 Render
              </div>
              <img src={aiResult.generated_image_url} alt="AI Render" className="w-full rounded-xl" />
            </div>
          ) : (
            <GarmentVisualizer
              colorHex={selectedColor?.hex_code || "#5C1224"}
              category={designState.category}
              neckDesign={designState.neck_design}
              sleeveDesign={designState.sleeve_design}
              embellishments={embroidery.embellishments}
              embroideryColor={embroidery.color_hex}
              fabricName={`${selectedColor?.color_name || ""} ${selectedFabric?.name || ""}`}
              size="lg"
            />
          )}

          {quote && (
            <div className="rounded-2xl bg-obsidian text-alabaster p-5 border border-champagne/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-widest text-champagne-light font-semibold">
                  Live Price Estimate
                </span>
                <span className="text-[11px] text-neutral-400">{quote.meters_required}m fabric</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-neutral-300">
                  <span>Fabric Cost</span>
                  <span>₹{quote.fabric_cost.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-neutral-300">
                  <span>Master Stitching</span>
                  <span>₹{quote.stitching_cost.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-neutral-300">
                  <span>Embroidery & Trim</span>
                  <span>₹{quote.customization_cost.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-neutral-300">
                  <span>Doorstep Delivery</span>
                  <span>{quote.delivery_charge === 0 ? "FREE" : `₹${quote.delivery_charge}`}</span>
                </div>
              </div>
              <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
                <div>
                  <div className="text-xs text-neutral-400">Total Estimated</div>
                  <div className="font-serif text-3xl font-bold text-champagne-light">
                    ₹{quote.total_price.toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-neutral-400">Est. Delivery</div>
                  <div className="text-xs font-semibold text-white">{quote.estimated_delivery_date}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

window.Studio = Studio;
