# CIRCLOSET Project Report

**Tagline:** Wear More. Buy Less.

CIRCLOSET is a hyperlocal clothing-sharing and rental web prototype developed for a Chennai pilot. It demonstrates how users can rent occasion-specific clothing near them and earn from outfits in their wardrobes.

## Project Status

The prototype is runnable and includes end-to-end demo workflows for renters, owners, and administrators.

- Status: Working client-side prototype
- Data storage: Browser `localStorage`
- Backend: No database or external API
- Authentication: Demo-only mock authentication
- Payments: Mock checkout only
- Location: Predefined Chennai areas and distances
- Target platform: Desktop and mobile browsers

## Current Features

### Authentication

- Renter and lender demo account
- Admin demo account
- Prototype validation for email and password
- Role-based navigation
- Admin-only dashboard access

### Outfit Discovery

- Home page recommendations
- Nearby outfit discovery
- Occasion-based natural-language search
- Advanced filters for category, occasion, size, budget, distance, date, and style
- AI-style explainable matching with percentage scores
- Matching factors for occasion, size, budget, style, colour, availability, and distance
- Similar-outfit suggestions
- Favourites/saved outfits
- Dynamic stock and availability checks

### Rental Booking

- Rental date and duration selection
- Pickup or delivery selection
- Mock payment success and failure handling
- Digital rental agreement confirmation
- Refundable security deposits
- Booking confirmation details
- Pickup and return timelines
- Booking stages from confirmation through refund
- Owner and renter message interactions
- Owner, rental, and review workflows

### Lender Dashboard

- Wardrobe listing management
- Listing availability controls
- Rental request simulation
- Accept and reject rental requests
- Active rental and completed rental views
- Earnings and wardrobe utilization
- Rental price and deposit suggestions
- Image upload support for listings

### Damage and Dispute Workflow

- Owner-submitted damage reports
- Optional evidence file selection
- Booking hold status
- Admin dispute queue
- Full, partial, or rejected claim resolution
- Deposit adjustments and refund updates

### Impact and Sustainability

- Estimated reused-clothing count
- Estimated textile waste avoided
- Estimated water footprint avoided
- Renter savings
- Owner earnings
- Community-level demo impact statistics
- Configurable impact factors

### Admin Dashboard

- User and listing totals
- Active and completed rentals
- Reported issues
- Platform revenue estimates
- User identity verification
- Listing removal
- Recent transaction table
- Matching weight configuration
- Impact factor configuration
- Platform fee configuration

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| Renter and lender | `priya@circloset.in` | `demo123` |
| Admin | `admin@circloset.in` | `admin123` |

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Browser `localStorage`
- Node.js HTTP server
- No runtime frontend framework
- No npm dependencies

## Project Structure

```text
circloset/
├── package.json
├── server.js
├── README.md
├── PROJECT_OVERVIEW.md
└── public/
    ├── index.html
    ├── styles.css
    └── app.js
```

### Main Files

- `public/index.html`: Application shell and stylesheet/script loading
- `public/styles.css`: Responsive theme and interface layout
- `public/app.js`: Demo data, matching engine, rental flow, dashboards, and UI logic
- `server.js`: Dependency-free static Node.js server
- `package.json`: Start script and project metadata
- `README.md`: Short setup instructions
- `PROJECT_OVERVIEW.md`: Complete project and development summary

## Running the Project

### Requirements

- Node.js 16 or newer

### Start with npm

```powershell
cd circloset
npm start
```

Open:

```text
http://localhost:3000
```

### Run without the server

Open `public/index.html` directly in a browser.

## How Data Works

The application initializes demo users, items, bookings, reviews, disputes, and configuration values in JavaScript. Changes are saved to `localStorage` under the key `circloset1`.

To reset all demo data, use:

**Profile -> Reset demo data**

## Supported Demo Workflows

1. Sign in as Priya.
2. Search for an occasion and budget.
3. Review the explainable match scores.
4. Select an outfit and choose dates.
5. Complete the mock checkout.
6. Track the booking through its rental stages.
7. Save favourites or submit a review.
8. Switch to the Wardrobe mode and add or manage listings.
9. Sign out and sign in as admin to review disputes and verify users.

## Sample Areas and Pickup Points

The prototype includes Chennai areas such as Anna Nagar, T. Nagar, Adyar, Velachery, Tambaram, Porur, and Guindy. Distances are calculated from approximate demo coordinates, and exact pickup addresses are revealed only in the confirmed booking flow.

## Mocked or Simplified Areas

- Authentication and password verification
- Payment processing
- GPS and live location
- Real identity verification
- Owner and renter messaging
- Image-based damage verification
- Real-time inventory synchronization
- Delivery partner routing
- Production-grade cleaning and inspection records
- Financial settlement and tax handling
- Impact measurements

## Future Development

### Phase 1

- Real backend and database
- Secure user registration and login
- REST or GraphQL API
- Cloud image storage
- Verified payment provider integration
- Real booking availability and conflict locking

### Phase 2

- GPS-based distance and pickup selection
- Size recommendation from uploaded measurements
- Image recognition for garments and condition
- Real-time chat
- Rating and trust scoring improvements
- Delivery partner integration

### Phase 3

- Dynamic pricing
- Smart lockers
- Cleaning partner scheduling
- QR-based pickup and return
- Wear-and-return insurance
- Inventory and demand forecasting
- Business intelligence dashboards

## Prototype Notes

CIRCLOSET currently demonstrates product flows and interface concepts. It is designed for pilot presentation and usability testing, not as a production rental platform. Data and sustainability calculations should be treated as illustrative until supported by real operational measurements.
