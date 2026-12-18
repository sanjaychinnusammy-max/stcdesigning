# StyleStitch — AI-Powered Custom Clothing Design & Tailoring Delivery Platform

**Tagline:** *Your Design. Your Style. Our Stitch.*

StyleStitch is a full-stack custom tailoring marketplace combining a **6-step guided garment configurator**, **Google Gemini AI design intelligence** (`google-genai` SDK with `gemini-4-hydrogen` + `gemini-nano-banana-3`), **customer / tailor / admin dashboards**, and **9-stage tailoring order tracking**.

---

## Key Features

- **Premium Luxury Marketplace UI**: White (`#FAF8F5`), Obsidian Black (`#0B0B0D`), and Champagne Gold (`#C9A45C`) React + Tailwind interface with live interactive SVG garment & anatomical measurement guides.
- **6-Step Custom Clothing Studio**:
  1. **Fabric Selection**: 8 categories (`Cotton`, `Silk`, `Satin`, `Linen`, `Georgette`, `Velvet`, `Chiffon`, `Designer Fabrics`) with shop badges (`Sample` vs `Live Shop`), price/metre, and stock totals.
  2. **Colour Selection**: Displays strictly in-stock colour swatches for the chosen fabric and updates the garment visualizer live.
  3. **Size & Measurements**: `XS`–`XXL` presets + 8 custom fields (`Shoulder`, `Chest/Bust`, `Waist`, `Hip`, `Sleeve Length`, `Armhole`, `Neck`, `Dress Length`), interactive measurement tape guide, and save-to-profile.
  4. **Clothing Shape & Design**: All 10 categories (`Saree Blouse`, `Normal Blouse`, `Designer Blouse`, `Chudidhar`, `Kurti`, `Shirt`, `Pants`, `Long Dress`, `Jacket`, `Custom Clothing`), visual reference cards, neckline/sleeve/collar/back/front/length/fitting/cut selectors, and reference image upload.
  5. **Embroidery & Gemini AI Design Studio**: 10 embellishment options (`Zari Work`, `Hand Embroidery`, `Machine Embroidery`, `Lace Work`, `Border Design`, `Buttons`, `Hooks and Clips`, `Beads`, `Mirror Work`, `Decorative Patterns`), placement & thread choices, plus Google Gemini AI design blueprint generation (`gemini-4-hydrogen`), multimodal reference photo analysis, 3 one-click alternative suggestions, and `gemini-nano-banana-3` garment renders.
  6. **Final Preview, Price & Order**: Itemized cost calculation, ETA, saved/new delivery address, payment gateway adapter, order placement, and 9-stage tracking.
- **3 Role-Based Dashboards**:
  - **Customer**: Profile, Saved Measurements, Saved Designs (reloadable into Studio), Wishlist, Addresses, Order History & 9-Stage Live Tracker.
  - **Tailor / Shop**: Shop profile management, Live Fabric publishing (`is_sample=False`), per-colour stock updates, incoming order inspection (measurements + reference photo + AI blueprint), Accept/Reject, 9-stage status & ETA updates.
  - **Admin**: Platform analytics, user management, shop verification, fabric inventory (`Sample` vs `Live`), orders & payments, review moderation.

---

## Tech Stack

- **Frontend**: React 18, Tailwind CSS, modular JSX components (`frontend/js/`)
- **Backend**: Python FastAPI, SQLAlchemy ORM, Pydantic v2, HMAC-SHA256 bearer auth + PBKDF2-SHA256 password hashing
- **Database**: PostgreSQL-compatible SQLAlchemy schema (defaults to local SQLite `data/stylestitch.db`; switch to PostgreSQL via `DATABASE_URL`)
- **AI**: Official `google-genai` SDK (`gemini-4-hydrogen` structured multimodal analysis + `gemini-nano-banana-3` visual rendering)

---

## Installation & Running Locally

### 1. Activate the Python Virtual Environment

From `stylestitch/`:

```powershell
.\.venv\Scripts\Activate.ps1
```

If creating a fresh environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. Optional: Configure Gemini AI & PostgreSQL

```powershell
# Enable live Google Gemini AI design blueprints & Nano Banana 3 renders
$env:GEMINI_API_KEY="your-gemini-api-key"

# Optional: Connect to PostgreSQL instead of default local SQLite
# $env:DATABASE_URL="postgresql+psycopg://postgres:postgres@localhost:5432/stylestitch"
```

### 3. Start the Application

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

Open **http://127.0.0.1:8000** in your browser.

---

## Demo Accounts (Seed Data)

The Auth Modal includes 1-click Demo buttons for quick testing:

| Role | Email | Password |
|---|---|---|
| **Customer** | `ananya@stylestitch.demo` | `StyleStitch123!` |
| **Tailor Shop** | `atelier@stylestitch.demo` | `Tailor123!` |
| **Admin** | `admin@stylestitch.demo` | `Admin123!` |

---

## Running Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```
