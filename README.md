# Loan Calculator — Reducing Balance Repayment Schedule（EIR）

An interactive, full-stack **Car Loan & Amortization Schedule Calculator** built with **React (Vite)** and **Spring Boot**. Designed to calculate monthly instalments, total interest, and month-by-month reducing balance repayment schedules with multi-language and multi-theme support.

## ✨ Key Features

- **Reducing Balance Calculation**: Accurate monthly instalment, principal vs. interest breakdown, and remaining balance tracking.
- **Interactive Data Visualization**: Switch between *Principal vs. Interest* and *Remaining Balance* charts over the loan term.
- **Bilingual Support (EN / ZH)**: Seamless one-click switching between English and Chinese interfaces.
- **Customizable UI Themes**: Includes Light, Dark, Auto modes, multiple accent color presets, and a festive Snow effect toggle.
- **Export & Navigation**: Export the full repayment schedule to **CSV** or **PDF**, or jump directly to the next upcoming payment date.

## 🛠️ Tech Stack

- **Frontend**: React, Vite, Custom CSS / Theme Store, i18n
- **Backend**: Java, Spring Boot (Maven)

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- Java JDK 17+

### 1. Run the Backend (Spring Boot)
```bash
cd backend
./mvnw spring-boot:run
```
*(On Windows PowerShell, use `.\mvnw spring-boot:run`)*

### 2. Run the Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.
