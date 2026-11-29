# SpendWise - Modern Expense Tracker Web App

A clean, responsive, and modern personal finance tracker built with semantic HTML5, modern CSS3 (Custom Properties & Flexbox/Grid), and Vanilla JavaScript (ES6+).

---

## 🌟 Key Features

1. **Dashboard Overview Cards:**
   - **Total Net Balance:** Real-time net cash flow (`Income - Expenses`) with dynamic indicators.
   - **Total Income:** Aggregated earnings with individual transaction counts.
   - **Total Expenses:** Aggregated spending with individual transaction counts.

2. **Income & Expense Management:**
   - Add new transactions with title, positive amount, income/expense toggle, category, and date picker.
   - Delete individual transactions or clear all with instant UI updates.
   - Auto-seeded with demo data on first launch or via the "Load Demo" button.

3. **Advanced Filtering & Search:**
   - **Type Tabs:** Filter between `All`, `Income`, and `Expense`.
   - **Category Dropdown:** Filter by category (`Food & Dining`, `Salary & Wages`, `Housing & Rent`, `Utilities`, `Shopping`, `Transportation`, etc.).
   - **Live Search:** Search by description, category name, or amount.
   - **Sorting:** Sort by Newest First, Oldest First, Highest Amount, or Lowest Amount.

4. **Multi-Currency & Customization:**
   - Currency switcher supporting `$`, `₨` (PKR / INR), `€`, `£`, `₹`, and `AED`.
   - Dark Mode / Light Mode toggle with automatic local storage persistence.

5. **Local Storage Persistence:**
   - All transactions, selected currency, and theme preferences are automatically saved in browser `localStorage`.

---

## 📂 Project Structure

```
expense_tracker/
│
├── index.html          # Semantic HTML5 markup, accessibility tags & dashboard layout
├── style.css           # Modern design system, CSS variables, glassmorphism & responsive grid
├── app.js              # State management, local storage, calculations, and DOM updates
└── README.md           # Documentation, architecture, and feature overview
```

---

## 🚀 How to Run the App

1. Simply open `index.html` in any modern web browser (Google Chrome, Firefox, Safari, Edge).
2. Alternatively, serve it using any local HTTP server:
   ```bash
   # Using Python 3
   cd expense_tracker
   python -m http.server 8000
   ```
   Then navigate to `http://localhost:8000` in your browser.

---

## 🎨 Design System & Colors
* **Primary / Accent:** `#6366F1` (Indigo)
* **Income / Positive:** `#10B981` (Emerald)
* **Expense / Negative:** `#EF4444` (Rose)
* **Typography:** `Plus Jakarta Sans` (Google Fonts) & FontAwesome 6 icons.
