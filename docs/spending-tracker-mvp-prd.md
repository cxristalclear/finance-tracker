# Joint Spending Tracker - MVP PRD

## Product Overview
A web application for tracking joint spending with line-item detail from receipts. Primary goal: understand spending patterns by category and person over time.

## User Story
As a person with a joint account, I want to see what my partner and I are actually buying (not just transaction totals), so I can understand our spending patterns and who buys what.

---

## Tech Stack

### Frontend
- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Deployment**: Vercel (free tier)

### Backend & Database
- **Database**: Supabase PostgreSQL (existing project)
- **Auth**: Supabase Auth
- **Storage**: Supabase Storage (for receipt images)
- **API**: Next.js API routes + Supabase client

### OCR & Processing
- **Option 1 (Recommended)**: Google Cloud Vision API
  - Free tier: 1,000 requests/month
  - Best accuracy for receipts
- **Option 2 (Backup)**: Tesseract.js
  - Fully free, client-side
  - Lower accuracy but zero cost

### Development
- **Version Control**: Git + GitHub
- **Package Manager**: npm/pnpm

**Total Monthly Cost**: $0 (within free tiers)

---

## Database Schema

### `users`
- `id` (uuid, PK) - from Supabase Auth
- `email` (text)
- `display_name` (text)
- `created_at` (timestamp)

### `transactions`
- `id` (uuid, PK)
- `user_id` (uuid, FK → users)
- `date` (date)
- `merchant` (text)
- `total_amount` (decimal)
- `payment_method` (text) - optional
- `bank_reference` (text) - optional, from import
- `is_reconciled` (boolean) - do line items match total?
- `notes` (text) - optional
- `created_at` (timestamp)
- `updated_at` (timestamp)

### `line_items`
- `id` (uuid, PK)
- `transaction_id` (uuid, FK → transactions)
- `description` (text)
- `amount` (decimal)
- `category` (text)
- `purchased_by` (enum: 'user1', 'user2', 'both')
- `notes` (text) - optional
- `created_at` (timestamp)

### `receipts`
- `id` (uuid, PK)
- `transaction_id` (uuid, FK → transactions)
- `file_path` (text) - Supabase Storage path
- `file_name` (text)
- `ocr_data` (jsonb) - raw OCR response
- `uploaded_at` (timestamp)

### `categories`
- `id` (uuid, PK)
- `name` (text, unique)
- `is_custom` (boolean)
- `created_by` (uuid, FK → users, nullable)
- `created_at` (timestamp)

**Seed categories**: Groceries, Dining Out, Transportation, Utilities, Entertainment, Shopping, Healthcare, Home & Garden, Pet Supplies, Electronics, Personal Care, Other

---

## MVP Features

### 1. Authentication
- Email/password login via Supabase Auth
- Two-user setup (you + partner)
- Shared access to all data

### 2. Transaction Management

#### Import Transactions (CSV)
- Upload bank/credit card CSV
- Map columns: date, merchant, amount
- Create transaction records (no line items yet)
- Mark as "unreconciled"

#### Manual Transaction Entry
- Form: date, merchant, total amount, payment method
- Immediately add line items after creating transaction

### 3. Line Item Management

#### Manual Line Item Entry
- Add items to a transaction
- Fields: description, amount, category (dropdown), purchased by (dropdown)
- Real-time total validation (sum of line items ≤ transaction total)
- Flag transaction as reconciled when line items match total

#### Receipt Upload & OCR
- Drag-and-drop or file picker
- Upload to Supabase Storage
- Trigger OCR processing
- Display extracted line items in editable form
- User confirms/edits extracted data
- Save line items to transaction

### 4. Viewing & Analysis

#### Transactions List
- Table view: date, merchant, total, reconciled status
- Filter by: date range, reconciled/unreconciled
- Sort by date (newest first)
- Click to view/edit line items

#### Dashboard
- Date range selector (this month, last 3 months, this year, custom)
- Summary cards:
  - Total spent
  - Your spending
  - Partner's spending
  - Unreconciled transactions count

#### Spending by Category
- Bar chart: categories on X-axis, spending on Y-axis
- Filter by purchased_by
- Click category to see transaction list

#### Spending by Person
- Pie or bar chart: You vs Partner vs Both
- Filter by date range and category

#### Item Search
- Search box for line item descriptions
- Results show: item, amount, category, date, purchased by
- Click to jump to parent transaction

### 5. Categories
- View all categories
- Add custom category
- Edit/delete custom categories (built-in categories locked)

---

## MVP Screens

### 1. Login/Signup
- Email/password form
- Supabase Auth handling

### 2. Dashboard (Home)
- Summary cards at top
- Two charts: spending by category, spending by person
- Date range selector
- Quick action buttons: Import CSV, Add Transaction, Upload Receipt

### 3. Transactions List
- Table with filters
- "Add Transaction" button
- Click row → transaction detail modal

### 4. Transaction Detail Modal
- Transaction info at top
- Line items table below
- Add line item button
- Upload receipt button
- Edit/delete transaction

### 5. Import CSV
- File upload
- Column mapping interface
- Preview table
- Import button

### 6. Upload Receipt
- File picker/drop zone
- Loading state during OCR
- Editable line items form pre-filled with OCR data
- Attach to existing transaction or create new

### 7. Categories Management
- List of all categories
- Add custom category button
- Edit/delete for custom categories

### 8. Search
- Search bar in nav
- Results page with line items

---

## User Flows

### Flow 1: Import & Reconcile
1. User imports bank CSV
2. System creates unreconciled transactions
3. User clicks unreconciled transaction
4. User uploads receipt
5. OCR extracts line items
6. User edits/confirms line items
7. System marks transaction as reconciled

### Flow 2: Manual Entry
1. User clicks "Add Transaction"
2. Enters merchant, date, total
3. Immediately adds line items
4. Optionally uploads receipt
5. Saves transaction (auto-reconciled if line items match total)

### Flow 3: Analysis
1. User goes to Dashboard
2. Selects date range
3. Views spending by category chart
4. Filters by "purchased by You"
5. Clicks "Groceries" category
6. Sees list of grocery line items
7. Searches for "coffee" to find specific purchase

---

## MVP Exclusions (Post-MVP)
- Budgets and spending limits
- Recurring transaction detection
- Bill tracking
- Multi-account support
- Expense splitting/reimbursement
- Tax categorization
- Mobile app (web-responsive only)
- Auto-categorization rules
- Sub-categories/hierarchical categories
- Export to accounting software
- Notifications/alerts
- Shared notes/comments

---

## Success Metrics (MVP)
- Can import 100+ transactions from bank CSV
- Can upload and OCR 10+ receipts with 80%+ accuracy
- Can view spending by category for any date range
- Can identify who purchased what within 2 clicks
- Page load time < 2 seconds
- Works on mobile browser

---

## Technical Considerations

### Supabase Setup
- Enable Row Level Security (RLS)
- Create policies for shared access between two users
- Set up Storage bucket for receipts (private, authenticated users only)
- Create database functions for common queries (spending by category, etc.)

### OCR Implementation
- Process images server-side (Next.js API route)
- Store raw OCR response in `receipts.ocr_data`
- Parse OCR response to extract line items
- Handle OCR failures gracefully (fallback to manual entry)

### Performance
- Index on `transactions.date`, `transactions.user_id`, `line_items.transaction_id`
- Lazy load receipt images
- Cache category list client-side
- Paginate transaction list (50 per page)

### Security
- Supabase RLS policies ensure users only see their data
- API routes validate user authentication
- File upload validation (type, size limits)
- SQL injection protection via Supabase client

---

## Development Phases

### Phase 1: Foundation (Week 1)
- Set up Next.js project
- Configure Supabase connection
- Implement authentication
- Create database schema with migrations
- Build basic layout/navigation

### Phase 2: Core CRUD (Week 2)
- Manual transaction entry
- Manual line item entry
- Transaction list view
- Transaction detail modal
- Category management

### Phase 3: Import & Upload (Week 3)
- CSV import flow
- Receipt upload to Supabase Storage
- OCR integration
- OCR result editing interface

### Phase 4: Analysis & Polish (Week 4)
- Dashboard with charts
- Spending by category view
- Spending by person view
- Item search
- Responsive design
- Error handling
- Loading states

---

## Open Questions
1. How should "Both" purchases be counted in spending analysis? (50/50 split, or full amount for both people?)
2. Should we support multiple file types for receipts? (PDF, images, emails?)
3. How far back should the default date range be for dashboard? (1 month, 3 months?)
4. Should unreconciled transactions show a warning badge in the list?
