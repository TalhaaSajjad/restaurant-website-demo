# Cafeela — DHA Phase-6, Karachi (3D Restaurant Experience)

Interactive 3D restaurant and online ordering demo for **Cafeela** (44-C, Street 10, Shahbaz Commercial, DHA Phase-6, Karachi).

## Live Demo

**[https://talhaasajjad.github.io/restaurant-website-demo/](https://talhaasajjad.github.io/restaurant-website-demo/)**

## Highlights

- **Interactive 3D Dining Table**: Full-viewport Three.js WebGL stage with 360° orbit inspection, smooth spline camera motion, calibrated lighting moods (`Candlelight`, `Grill Pass`, `Midnight`), and switchable 3D courses (`White Mutton Karahi`, `Dumba Namkeen BBQ Sigri`, `Prime Beef Tarragon Steak`).
- **Cafeela Brand Theme**: Deep espresso smoked-glass dashboard surfaces with Cafeela crimson-red and saffron-gold accents.
- **Full Online Ordering Flow**: Searchable menu across Cafeela categories (`Today's Special`, `Desi & Karahi`, `BBQ & Seafood`, `Steaks`, `Pizza & Deals`, `Chinese & Thai`, `High-Tea & Dessert`), Sunday Breakfast ordering, Wishlist, Delivery (PKR 600 minimum check) vs. Takeaway Pickup cart drawer, live Order Tracker, and Table Reservations.

## Development

```bash
npm install --legacy-peer-deps
npm run dev
```

## Production Build

```bash
npm run build
```

Built automatically to GitHub Pages via `.github/workflows/deploy.yml`.
