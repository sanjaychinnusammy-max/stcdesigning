/* Reusable luxury visualizers: Logo, Garment SVG Preview, Measurement Guide, Order Tracker */

function BrandLogo({ light = false }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="w-10 h-10 rounded-full bg-obsidian border border-champagne/60 flex items-center justify-center shadow-sm">
        <svg viewBox="0 0 36 36" className="w-6 h-6">
          <path
            d="M8 26 C12 18, 22 10, 28 8"
            stroke="#C9A45C"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M11 10 C15 17, 21 21, 27 26"
            stroke="#FAF8F5"
            strokeWidth="1.5"
            strokeDasharray="2.5 2.5"
            fill="none"
          />
          <circle cx="28" cy="8" r="2.2" fill="#E5C98B" />
        </svg>
      </div>
      <div>
        <div className={`font-serif text-2xl font-bold tracking-wide leading-none ${light ? "text-alabaster" : "text-obsidian"}`}>
          Style<span className="text-champagne">Stitch</span>
        </div>
        <div className={`text-[10px] uppercase tracking-[0.22em] mt-0.5 ${light ? "text-champagne-light/80" : "text-neutral-500"}`}>
          Atelier Bespoke AI
        </div>
      </div>
    </div>
  );
}

function GarmentVisualizer({
  colorHex = "#5C1224",
  category = "Designer Blouse",
  neckDesign = "Boat Neck",
  sleeveDesign = "Elbow Length",
  embellishments = [],
  embroideryColor = "#E5C98B",
  fabricName = "Kanjivaram Silk",
  size = "md",
}) {
  const hasZari = embellishments.includes("Zari Work") || embellishments.includes("Border Design");
  const hasBeads = embellishments.includes("Beads") || embellishments.includes("Mirror Work");
  const hasLace = embellishments.includes("Lace Work");
  const hasEmb =
    embellishments.includes("Hand Embroidery") ||
    embellishments.includes("Machine Embroidery") ||
    embellishments.includes("Decorative Patterns");
  const hasButtons = embellishments.includes("Buttons") || embellishments.includes("Hooks and Clips");

  const isLower = category === "Pants";
  const isLong = category === "Long Dress" || category === "Chudidhar" || category === "Kurti";
  const isBlouse = category.includes("Blouse");
  const isJacketOrShirt = category === "Jacket" || category === "Shirt";

  const neckPath = (() => {
    const n = (neckDesign || "").toLowerCase();
    if (n.includes("v-") || n.includes("sweetheart")) return "M88 46 L110 74 L132 46";
    if (n.includes("square")) return "M86 46 L86 68 L134 68 L134 46";
    if (n.includes("boat")) return "M76 48 Q110 60 144 48";
    if (n.includes("mandarin") || n.includes("collar") || n.includes("lapel")) return "M92 44 L110 64 L128 44";
    return "M88 46 Q110 66 132 46";
  })();

  const sleeveMode = (() => {
    const s = (sleeveDesign || "").toLowerCase();
    if (s.includes("sleeveless") || s.includes("cap")) return "cap";
    if (s.includes("full") || s.includes("bishop") || s.includes("two-piece")) return "long";
    return "elbow";
  })();

  const hClass = size === "lg" ? "h-80" : size === "sm" ? "h-32" : "h-56";

  return (
    <div className="relative rounded-2xl bg-gradient-to-b from-[#F5F1EA] to-[#EAE3D5] border border-champagne/30 p-4 flex flex-col items-center justify-center overflow-hidden">
      <div className="absolute top-3 left-3 text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-obsidian/85 text-champagne-light">
        Live Vector Studio
      </div>
      <svg viewBox="0 0 220 260" className={`w-full ${hClass} drop-shadow-md`}>
        <defs>
          <linearGradient id="fabricSheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#000000" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
        </defs>

        {isLower ? (
          <g>
            <path
              d="M72 34 L148 34 L156 232 L120 232 L110 112 L100 232 L64 232 Z"
              fill={colorHex}
              stroke="#0B0B0D"
              strokeWidth="1.5"
            />
            <path
              d="M72 34 L148 34 L156 232 L120 232 L110 112 L100 232 L64 232 Z"
              fill="url(#fabricSheen)"
            />
            <rect x="72" y="34" width="76" height="14" fill={colorHex} stroke={hasZari ? embroideryColor : "#0B0B0D"} strokeWidth="1.5" />
          </g>
        ) : (
          <g>
            {/* Sleeves */}
            {sleeveMode === "cap" && (
              <>
                <path d="M72 48 L52 68 L62 84 L74 76 Z" fill={colorHex} stroke="#0B0B0D" strokeWidth="1.4" />
                <path d="M148 48 L168 68 L158 84 L146 76 Z" fill={colorHex} stroke="#0B0B0D" strokeWidth="1.4" />
              </>
            )}
            {sleeveMode === "elbow" && (
              <>
                <path d="M72 48 L40 96 L56 112 L74 82 Z" fill={colorHex} stroke="#0B0B0D" strokeWidth="1.4" />
                <path d="M148 48 L180 96 L164 112 L146 82 Z" fill={colorHex} stroke="#0B0B0D" strokeWidth="1.4" />
              </>
            )}
            {sleeveMode === "long" && (
              <>
                <path d="M72 48 L26 144 L44 154 L74 84 Z" fill={colorHex} stroke="#0B0B0D" strokeWidth="1.4" />
                <path d="M148 48 L194 144 L176 154 L146 84 Z" fill={colorHex} stroke="#0B0B0D" strokeWidth="1.4" />
              </>
            )}

            {/* Main Torso / Skirt */}
            {isBlouse && (
              <path
                d="M72 48 L88 46 Q110 66 132 46 L148 48 L142 132 Q110 138 78 132 Z"
                fill={colorHex}
                stroke="#0B0B0D"
                strokeWidth="1.6"
              />
            )}
            {isJacketOrShirt && (
              <path
                d="M72 48 L88 44 Q110 62 132 44 L148 48 L150 182 L70 182 Z"
                fill={colorHex}
                stroke="#0B0B0D"
                strokeWidth="1.6"
              />
            )}
            {isLong && (
              <path
                d="M72 48 L88 46 Q110 64 132 46 L148 48 L144 116 L176 238 Q110 248 44 238 L76 116 Z"
                fill={colorHex}
                stroke="#0B0B0D"
                strokeWidth="1.6"
              />
            )}
            {!isBlouse && !isJacketOrShirt && !isLong && (
              <path
                d="M72 48 L88 46 Q110 64 132 46 L148 48 L152 178 Q110 186 68 178 Z"
                fill={colorHex}
                stroke="#0B0B0D"
                strokeWidth="1.6"
              />
            )}

            {/* Sheen Overlay */}
            <path
              d={
                isBlouse
                  ? "M72 48 L88 46 Q110 66 132 46 L148 48 L142 132 Q110 138 78 132 Z"
                  : isLong
                  ? "M72 48 L88 46 Q110 64 132 46 L148 48 L144 116 L176 238 Q110 248 44 238 L76 116 Z"
                  : "M72 48 L88 44 Q110 62 132 44 L148 48 L150 182 L70 182 Z"
              }
              fill="url(#fabricSheen)"
            />

            {/* Neckline cutout */}
            <path d={neckPath} fill="#EFE9DE" stroke={hasZari ? embroideryColor : "#0B0B0D"} strokeWidth="2.2" />

            {/* Princess darts / Jacket lapel */}
            <path d="M88 76 Q92 104 86 124" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
            <path d="M132 76 Q128 104 134 124" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />

            {/* Zari / Border Work */}
            {hasZari && (
              <>
                <path
                  d={isLong ? "M48 228 Q110 238 172 228" : isBlouse ? "M79 124 Q110 130 141 124" : "M71 172 L149 172"}
                  stroke={embroideryColor}
                  strokeWidth="4"
                  strokeDasharray="6 2"
                  fill="none"
                />
                <path d={neckPath} fill="none" stroke={embroideryColor} strokeWidth="3.2" />
              </>
            )}

            {/* Lace Work */}
            {hasLace && (
              <path
                d={isLong ? "M46 236 Q110 246 174 236" : "M78 132 Q110 138 142 132"}
                stroke="#FAF8F5"
                strokeWidth="2.5"
                strokeDasharray="2 3"
                fill="none"
              />
            )}

            {/* Embroidery Motifs */}
            {hasEmb && (
              <g fill={embroideryColor} opacity="0.9">
                <circle cx="96" cy="84" r="2.6" />
                <circle cx="110" cy="88" r="3" />
                <circle cx="124" cy="84" r="2.6" />
                <path d="M102 98 Q110 92 118 98 Q110 104 102 98 Z" fill="none" stroke={embroideryColor} strokeWidth="1.4" />
              </g>
            )}

            {/* Mirror / Beads Glints */}
            {hasBeads && (
              <g fill="#FAF8F5" stroke={embroideryColor} strokeWidth="1">
                <polygon points="110,72 113,77 110,82 107,77" />
                <polygon points="94,76 96,80 94,84 92,80" />
                <polygon points="126,76 128,80 126,84 124,80" />
              </g>
            )}

            {/* Buttons / Hooks */}
            {hasButtons && (
              <g fill={embroideryColor}>
                <circle cx="110" cy="76" r="2" />
                <circle cx="110" cy="92" r="2" />
                <circle cx="110" cy="108" r="2" />
                <circle cx="110" cy="124" r="2" />
              </g>
            )}
          </g>
        )}
      </svg>
      <div className="mt-2 text-center">
        <div className="text-xs font-semibold text-obsidian">{category}</div>
        <div className="text-[11px] text-neutral-600">{fabricName}</div>
      </div>
    </div>
  );
}

function MeasurementGuideSVG({ activeField }) {
  const highlight = (name) => activeField === name;
  return (
    <div className="rounded-2xl bg-obsidian text-alabaster p-5 border border-champagne/30">
      <div className="text-xs uppercase tracking-[0.2em] text-champagne-light mb-2">
        Anatomical Fit Blueprint
      </div>
      <p className="text-xs text-neutral-400 mb-3">
        Focus any measurement field to illuminate the exact tailoring tape position.
      </p>
      <svg viewBox="0 0 220 280" className="w-full h-64 mx-auto">
        {/* Stylized Tailoring Dress Form */}
        <circle cx="110" cy="28" r="14" fill="none" stroke="#666" strokeWidth="1.5" />
        <path
          d="M72 58 L94 46 L126 46 L148 58 L162 128 L146 132 L138 78 L134 120 L144 176 L138 258 L114 258 L110 182 L106 258 L82 258 L76 176 L86 120 L82 78 L74 132 L58 128 Z"
          fill="#17171C"
          stroke="#C9A45C"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Neck */}
        <ellipse
          cx="110"
          cy="48"
          rx="14"
          ry="4.5"
          fill="none"
          stroke={highlight("neck") ? "#E5C98B" : "#555"}
          strokeWidth={highlight("neck") ? "3" : "1.2"}
        />
        {/* Shoulder */}
        <line
          x1="72"
          y1="58"
          x2="148"
          y2="58"
          stroke={highlight("shoulder") ? "#E5C98B" : "#666"}
          strokeWidth={highlight("shoulder") ? "3.2" : "1.2"}
          strokeDasharray="4 2"
        />
        {/* Chest / Bust */}
        <line
          x1="80"
          y1="86"
          x2="140"
          y2="86"
          stroke={highlight("chest") ? "#E5C98B" : "#666"}
          strokeWidth={highlight("chest") ? "3.2" : "1.2"}
        />
        {/* Waist */}
        <line
          x1="86"
          y1="120"
          x2="134"
          y2="120"
          stroke={highlight("waist") ? "#E5C98B" : "#666"}
          strokeWidth={highlight("waist") ? "3.2" : "1.2"}
        />
        {/* Hip */}
        <line
          x1="76"
          y1="158"
          x2="144"
          y2="158"
          stroke={highlight("hip") ? "#E5C98B" : "#666"}
          strokeWidth={highlight("hip") ? "3.2" : "1.2"}
        />
        {/* Sleeve Length */}
        <line
          x1="148"
          y1="58"
          x2="162"
          y2="128"
          stroke={highlight("sleeve_length") ? "#E5C98B" : "#666"}
          strokeWidth={highlight("sleeve_length") ? "3.2" : "1.2"}
        />
        {/* Armhole */}
        <circle
          cx="142"
          cy="74"
          r="11"
          fill="none"
          stroke={highlight("armhole") ? "#E5C98B" : "#555"}
          strokeWidth={highlight("armhole") ? "3" : "1.2"}
        />
        {/* Dress Length */}
        <line
          x1="110"
          y1="50"
          x2="110"
          y2="255"
          stroke={highlight("dress_length") ? "#E5C98B" : "#444"}
          strokeWidth={highlight("dress_length") ? "3" : "1"}
          strokeDasharray="5 3"
        />
      </svg>
      <div className="mt-2 text-center text-xs text-champagne-light font-medium">
        Active Guide: {activeField ? activeField.replace("_", " ").toUpperCase() : "Select a measurement input"}
      </div>
    </div>
  );
}

function OrderTrackerStepper({ currentStage, stages }) {
  const activeIdx = stages.indexOf(currentStage);
  if (currentStage === "Rejected") {
    return (
      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
        Order Declined by Tailor — Refund Initiated
      </div>
    );
  }
  return (
    <div className="grid grid-cols-3 md:grid-cols-9 gap-2">
      {stages.map((stage, idx) => {
        const done = activeIdx >= idx;
        const current = activeIdx === idx;
        return (
          <div
            key={stage}
            className={`p-2 rounded-xl border text-center transition-all ${
              current
                ? "bg-obsidian text-champagne-light border-champagne shadow-md"
                : done
                ? "bg-champagne/15 text-obsidian border-champagne/40"
                : "bg-white text-neutral-400 border-neutral-200"
            }`}
          >
            <div className="text-[10px] font-bold mb-0.5">{idx + 1}</div>
            <div className="text-[10px] leading-tight font-medium">{stage}</div>
          </div>
        );
      })}
    </div>
  );
}

window.StyleStitchVisuals = {
  BrandLogo,
  GarmentVisualizer,
  MeasurementGuideSVG,
  OrderTrackerStepper,
};
