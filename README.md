# Devil Scan — Frontend

React + Vite dashboard for the Port-Scanning platform: launch TCP / UDP / ARP / Ping / ICMP scans, watch live progress, and browse results, history and reports.

## Live demo

https://port-scanning-frontend.vercel.app/

## Backend

Point the app at your Flask backend (deployed on Vercel or local):

- Default (production): `https://port-scanning-backend.vercel.app`
- Local dev: `http://localhost:5000` is used automatically when served from `localhost`
- The URL can be changed any time from **Settings** or from the link on the login page.

Backend source lives in the companion repo [`Port-Scanning-Backend`](https://github.com/saranrajbr/Port-Scanning-Backend).

## Development

```bash
npm install
npm run dev
```

