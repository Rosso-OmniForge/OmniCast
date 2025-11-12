# `omnicast` – **High-Level Architecture & Tooling Guide**  
*Digital Menu & Media Management System for Retail Stores*  
**Version:** 1.0 | **Date:** 11 November 2025  
**Target Platforms:** Debian (C2), Raspberry Pi OS (Master & Slave)  

---

## Project Overview

**omnicast** is a **secure, offline-first digital signage and menu system** designed for physical retail environments. It enables centralized content control via a web dashboard (C2), local caching and distribution via a **Slave Master (Pi 5)**, and real-time display rendering on **Slave Units (Pi Zero W2)** connected to TVs/monitors.

---

## Repository Structure (3 Monorepos)

```text
omnicast-c2/          → Web Dashboard + API (Next.js + Strapi)
omnicast-master/      → Store Hub (Pi 5) – Sync, Cache, Serve
omnicast-slave/       → Display Node (Pi Zero W2) – Kiosk Renderer
```

---

## Core Technology Stack

| Layer | Technology | Reason |
|------|------------|--------|
| **C2 Backend** | **Strapi v4+ (Headless CMS)** | Rapid admin panel, media handling, RBAC, REST/GraphQL |
| **C2 Frontend** | **Next.js 15 (App Router)** | SSR, ISR, excellent DX, TypeScript, built-in API routes |
| **Database** | **PostgreSQL** | Reliable, supports JSON, relations, full-text search |
| **Media Storage** | **MinIO (S3-compatible)** | Self-hosted, cheap, works with Strapi |
| **Auth** | **Strapi JWT + NextAuth.js** | Unified login across dashboard |
| **Master Node** | **Node.js (Express/Fastify) or Rust (Axum)** | Lightweight, ARM64 native |
| **Slave Renderer** | **Chromium in Kiosk Mode** | Full HTML5/CSS3/JS support |
| **Local Comms** | **mDNS + HTTP/1.1 + WebSocket** | Zero-config discovery |
| **VPN** | **WireGuard** | Secure tunnel C2 ↔ Master |

---

## Primary C2 Server (`omnicast-c2`)

### Dashboard UI – **Next.js App Router**

```text
/app
  /login
  /dashboard
    /stores
      /[storeId]
        /menu
        /advertising
        /displays
        /settings
```

#### UI Toolkit & Libraries

| Purpose | Library |
|-------|--------|
| UI Components | **shadcn/ui** + **Tailwind CSS** |
| Forms | **React Hook Form** + **Zod** |
| Drag & Drop | **dnd-kit** |
| Rich Text | **TipTap** or **Lexical** |
| Charts | **Recharts** |
| Icons | **Lucide React** |
| Toast | **sonner** |

#### Key Features

- **Store Isolation**: Each store = tenant with scoped data
- **Dynamic Menu Builder**: Drag-drop products into TSX template
- **Live Preview**: Real-time render of menu using **React Server Components**
- **Media Library**: Upload → MinIO → CDN-style signed URLs
- **Price Sync API**: `/api/prices/[storeId]` → WebSocket push

---

### Backend – **Strapi CMS**

```text
Collections:
  - Store
  - Product (name, desc, price, image, tags)
  - MediaGroup (Menu, Ads, Info, Promo)
  - DisplayUnit (linked to group)
  - SlaveMaster (IP, last_seen, wireguard_key)
```

#### Strapi Plugins

- `@strapi/plugin-upload` → MinIO provider
- Custom API: `/stores/:id/export` → generates **content bundle**
- Lifecycle hooks: on product save → emit price update via WebSocket

---

## Media Caching & Distribution Workflow

```mermaid
graph TD
    A[C2: Upload Image/Video] --> B[MinIO Bucket]
    B --> C[Strapi records URL + metadata]
    C --> D[Master polls /export hourly]
    D --> E[Download ZIP bundle]
    E --> F[Extract to /var/cache/omnicast/store_12/]
    F --> G[Serve via local HTTP server]
    G --> H[Slave pulls /content/menu/bg.jpg]
```

### Bundle Format (`.mfb` – omnicast Bundle)

```json
{
  "storeId": 12,
  "version": "20251111-001",
  "generatedAt": "2025-11-11T00:00:00Z",
  "files": [
    { "path": "menu/bg.jpg", "hash": "abc123...", "size": 234567 },
    { "path": "ads/promo.mp4", "hash": "def456...", "size": 12345678 }
  ],
  "prices": { "burger": 89.99, "fries": 29.99 }
}
```

- Master downloads `.mfb`, verifies hash, extracts
- Old versions auto-purged after 2 backups
- Uses **ETag + If-None-Match** for efficient updates

---

## Slave Master (`omnicast-master`) – Pi 5

### Role: **Local Content & Price Authority**

| Task | Tool |
|------|------|
| Sync from C2 | `curl + cron` or `systemd-timer` |
| Local HTTP Server | **Caddy** (auto-HTTPS, simple) or **Nginx** |
| Price Cache | In-memory + SQLite fallback |
| WebSocket Relay | Forward C2 price stream → local `/ws/prices` |
| mDNS | Avahi: `_omnicast-master._tcp` |
| Slave Registration | QR code → `POST /register` |

### Local Storage Layout

```bash
/var/lib/omnicast/
├── store_12/
│   ├── media/
│   │   ├── menu/
│   │   └── ads/
│   ├── menu.html         # rendered statically
│   └── prices.json
└── store_15/
```

---

## Slave Units (`omnicast-slave`) – Pi Zero W2

### Rendering Engine

| Mode | Use Case |
|------|--------|
| **Kiosk Chromium** | Full dynamic menu with animations |
| **Static HTML** | Fallback when offline |

#### Boot → Display Flow

```bash
systemd service: omnicast-kiosk.service
  → Reads /boot/omnicast.json
  → Fetches http://omnicast-master.local/menu
  → Opens in Chromium --kiosk --no-sandbox
```

#### Config File (`/boot/omnicast.json`)

```json
{
  "storeId": 12,
  "group": "menu",
  "masterUrl": "http://omnicast-master.local",
  "refreshInterval": 30,
  "fallback": "/offline/menu.html"
}
```

---

## Content Rendering Strategy

### 1. **Menu Page (Dynamic)**

- Served by **Slave Master** at `/menu?store=12`
- Built with **React → SSG (Next.js export)** on C2
- Embedded price `<span data-price-id="burger">R0.00</span>`
- JS polls `/ws/prices` → updates DOM in real-time

### 2. **Advertising Loop**

- Simple HTML page with `<video>` + `<img>` carousel
- Auto-rotates every 15s
- Preloads next asset

### 3. **Offline Fallback**

- Static snapshot generated on Master every sync
- Stored in `/fallback/`
- Slave checks connectivity every 10s

---

## Effective Workflows

### Content Creator Workflow

1. Log in → Select Store → Go to **Menu Builder**
2. Drag product tiles into grid
3. Edit price → instantly reflects in preview
4. Upload new promo video → assign to **Advertising** group
5. Click **Publish** → triggers:
   - Bundle generation
   - WebSocket price push
   - Master sync (next poll)

### Store Manager (In-Store)

1. Scan QR on Master → pairs new Slave unit
2. Assign Slave to **Menu Left**, **Menu Right**, **Promo Wall**
3. Changes appear on screens within **30 seconds**

---

## Tooling & Libraries Summary

| Area | Tools |
|------|-------|
| **Frontend** | Next.js 15, Tailwind, shadcn/ui, Zod, React Hook Form |
| **Backend** | Strapi, PostgreSQL, MinIO, Node.js |
| **Edge (Master)** | Caddy/Nginx, SQLite, cron, Avahi (mDNS) |
| **Edge (Slave)** | Chromium kiosk, systemd, curl/wget |
| **DevOps** | Docker Compose, GitHub Actions, Tailscale/WireGuard |
| **Monitoring** | UptimeRobot (C2), `systemd` journal (edge) |

---

## Security & Isolation

| Measure | Implementation |
|--------|----------------|
| **C2 ↔ Master** | WireGuard VPN (unique keys per store) |
| **In-Store Network** | Dedicated WiFi AP (e.g., Ubiquiti) – no internet breakout |
| **Slave Access** | Only `GET` from Master IP, token in URL |
| **Media URLs** | Signed, expiring (1h), scoped to store |
| **Updates** | Signed OTA bundles (Ed25519) |

---

## Testing & Deployment

### Local Dev

```bash
# C2
docker compose up strapi nextjs minio postgres

# Master (on Pi 5)
docker run -d --network host omnicast-master

# Slave (on Pi Zero)
sudo systemctl enable omnicast-kiosk
```

### Production

- C2: Hosted on **Hetzner / AWS** (Debian VM)
- Master: Pi 5 with UPS, 256GB NVMe, PoE HAT
- Slave: Pi Zero W2 + HDMI, 5V/3A supply, wall-mounted

---

## Future-Proof Extensions

| Feature | Path |
|--------|------|
| Multi-language menus | Strapi i18n |
| QR code table ordering | Next.js + embedded iframe |
| Analytics (dwell time) | Slave sends heartbeat + view logs |
| Voice announcements | Slave plays audio via HDMI |

---

## Final Thoughts

**omnicast** is not just a menu board — it’s a **retail media OS**.  
With **Next.js + Strapi** on the C2, you get a **professional, extensible CMS**.  
With **smart caching + WebSocket pricing**, you get **real-time accuracy**.  
With **WireGuard + mDNS**, you get **zero-touch, secure deployment**.

---

**Start building today:**  
1. `npx create-strapi-app omnicast-c2`  
2. `npx create-next-js-app@latest dashboard`  
3. Connect → deploy → dominate the store floor.

---

