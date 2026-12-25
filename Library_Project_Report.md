# Library Management System - Project Overview

## 1. Introduction
This is a modern web application designed to manage library operations efficiently. It features two main modules: an **Admin Dashboard** for management and a **Student Dashboard** for browsing and requesting books.

## 2. Technical Stack
*   **Frontend:** React.js (Modern Component-based UI)
*   **Backend:** Django REST Framework (Scalable Python API)
*   **Database:** PostgreSQL (Relational Database)
*   **Security:** JWT (JSON Web Tokens) for authentication

## 3. Key Modules & Features

### A. Admin Module
*   **Dashboard Stats:** Real-time counters for Total Books, Registered Students, and Issued Books.
*   **Book Inventory:** Full CRUD (Create, Read, Update, Delete) operations with image support.
*   **Request Management:** Approve or Reject student book requests.
*   **Tracking:** View detailed lists of registered students and currently issued books.

### B. Student Module
*   **Catalog:** Browse all available books with covers and stock status.
*   **Request System:** One-click book requesting.
*   **Activity Tracking:** Monitor issued books, return dates, and pending requests.
*   **Fine System:** Automatic calculation of fines (₹1/day) for late returns.

### C. Chat System
*   **Messaging:** Direct communication between Admin and Students.
*   **Notifications:** Real-time unread message count with a red notification badge (🔴).

## 4. API Documentation (Key Endpoints)
*   `POST /api/login/`: Secure login using Username and ID Number.
*   `GET /api/stats/`: Provides summary data for the dashboard.
*   `GET /api/books/`: Returns the list of library inventory.
*   `POST /api/transactions/request_book/`: Handles book requests from students.
*   `GET /api/messages/notifications/`: Checks for new chat messages.

## 5. System Workflow
1.  **Registration:** Students register with their details.
2.  **Requesting:** Students find a book in the catalog and request it.
3.  **Approval:** Admin reviews the request and "Issues" the book.
4.  **Stock:** The book count automatically decreases when issued and increases when returned.
5.  **Fines:** The system checks the "Due Date" on return and applies fines if necessary.
