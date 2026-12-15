# Account QR & Bank Audit Pro

A privacy-first, 100% client-side web application for generating UPI bank-account verification QR codes and auditing employee master bank sheets.

## Features

- **Single Account QR**: Instant UPI QR generation (`upi://pay?pa=<acc>@<ifsc>.ifsc.npci`) with live account/IFSC validation, auto-cleanup (handles `O` -> `0` in 5th IFSC character), optional branch lookup via Razorpay IFSC API, PNG download, clipboard copy, and recent QR history.
- **Bulk Upload**: Supports `.xlsx`, `.xls`, `.csv`, `.pdf`, and table screenshots (via local browser OCR with Tesseract.js). Includes KPI summary, search & status filters, QR zoom modal, and Excel export with embedded in-cell QR images.
- **Master Sheet Audit**: Audits employee master Excel sheets for empty/invalid accounts, invalid IFSCs, bank-vs-IFSC mismatches, and shared account numbers. Exports a 4-sheet Audit Workbook (`Summary`, `Issues`, `Shared Accounts`, `Full Audit`) and a full QR Excel for all valid rows.
- **Light & Dark Theme**: Automatic system theme detection with manual toggle.

## Privacy

All Excel, CSV, PDF, and image OCR processing runs locally in your browser. No bank data is uploaded or stored on any server.
