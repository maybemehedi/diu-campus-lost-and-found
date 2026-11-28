# DIU Campus Lost & Found Portal

A centralized web-based Lost & Found management portal designed for students and faculty of Daffodil International University (DIU) to report, search, track, and claim lost or found items across campus.

## Key Features

- **Live Lost & Found Feed:** Browse all reported lost and found items with real-time status badges (Lost, Found, Open, Claimed).
- **Advanced Search & Filtering:** Filter items by campus location (Annex Building, Knowledge Tower, DIU Bus/Transport), item category, and current status.
- **Post Lost/Found Items:** Authenticated users can submit detailed reports with item descriptions, locations, dates, and contact details.
- **Item Details & Claim Workflow:** View full item specifications and initiate claim verification requests.
- **User Dashboard & My Posts:** Manage personal submissions, track claim statuses, and update or remove resolved posts.
- **Student Authentication:** Secure user sign-in and account management powered by Firebase Authentication.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend & Database:** Firebase Authentication, Cloud Firestore
- **Assets:** Custom SVG item illustrations and DIU branding

## Project Structure

```text
diu-campus-lost-and-found/
├── css/                  # Stylesheets for layout, cards, and responsive UI
├── js/                   # Application logic, Firebase config, and seed data
├── public/
│   └── images/           # Local SVG assets for item cards
├── auth.html             # Student sign-in and registration page
├── dashboard.html        # User overview and activity dashboard
├── diu-logo.png          # University branding asset
├── index.html            # Main landing page and live item feed
├── item-details.html     # Detailed item view and claim interface
├── my-posts.html         # User-submitted item management page
└── post-item.html        # Form to report a new lost or found item