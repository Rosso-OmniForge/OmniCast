 ## **Primary C2 Server – Central Command & Control**  
*Debian 12+ (Bookworm) | Hosted or On-Prem VM*  

---

### **Purpose**  
Centralized web dashboard and content authority. Manages **stores**, **menus**, **media**, **pricing**, and **device orchestration**.

---

### **Hardware Requirements**

| Component | Minimum | Recommended |
|--------|--------|-------------|
| **OS** | Debian 12 (64-bit) | Debian 12 + ZFS |
| **CPU** | 2 vCPU | 4+ vCPU (Intel/AMD) |
| **RAM** | 4 GB | 8–16 GB |
| **Storage** | 50 GB SSD | 200 GB NVMe + backups |
| **Network** | 1 Gbps, static IP | Public IP + DNS |

---

### **Software Stack**

| Layer | Tool | Version |
|------|------|--------|
| **CMS Backend** | **Strapi** | v4.15+ |
| **Frontend** | **Next.js 15 (App Router)** | v15.0+ |
| **Database** | **PostgreSQL** | v15+ |
| **Object Storage** | **MinIO** | RELEASE.2025-10-29T11-53-12Z |
| **Web Server** | **Caddy** or **Nginx** | Auto-HTTPS |
| **Auth** | Strapi JWT + **NextAuth.js** | OAuth/SAML ready |
| **Realtime** | **Socket.IO** or **WebSocket** | Price & sync |

---

### **Core Features**

| Feature | Implementation |
|--------|----------------|
| **Multi-Tenant Stores** | One Strapi instance → isolated via `storeId` |
| **Dynamic Menu Builder** | Drag-drop TSX templates in Next.js |
| **Media Management** | Upload → MinIO → signed URLs (1h expiry) |
| **Live Price Engine** | WebSocket `/ws/prices/:storeId` |
| **Bundle Export API** | `/api/export/:storeId` → `.omb` (Omnicast Bundle) |
| **WireGuard Key Manager** | Auto-generate per Master, QR + config export |
| **Audit Log** | All changes → PostgreSQL + UI timeline |

---

### **Bundle Format (`.omb`)**

```json
{
  "storeId": 42,
  "version": "20251111-003",
  "generated": "2025-11-11T00:30:00Z",
  "manifest": [
    { "path": "menu/bg.jpg", "sha256": "abc...", "size": 123456 },
    { "path": "ads/promo.mp4", "sha256": "def...", "size": 9876543 }
  ],
  "prices": { "burger": 89.99 },
  "signature": "ed25519:..."
}
```

---

### **Security**

- **HTTPS Only** (Caddy auto-TLS)
- **JWT + Refresh Tokens**
- **Rate Limiting** (Strapi + Cloudflare)
- **Backups**: Daily `pg_dump` + MinIO versioning
- **Firewall**: `ufw allow 80,443,51820/udp`

---

### **Deployment (Docker Compose)**

```yaml
services:
  strapi:
    image: strapi/strapi
    environment:
      DATABASE_CLIENT: postgres
      MINIO_ENDPOINT: minio:9000
    ports: ["1337:1337"]
  nextjs:
    build: ./dashboard
    ports: ["3000:3000"]
  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: omnicast
```

---

### **Monitoring**

- **UptimeRobot** → `https://c2.yourdomain.com/health`
- **Strapi Admin Logs**
- **Prometheus + Grafana** (optional)

---

### **Domain & DNS**

```
c2.omnicast.local     → 192.168.1.10
api.omnicast.local    → C2
vpn.omnicast.local    → WireGuard endpoint
```

---

> **C2 is the brain. Never expose Strapi directly. Proxy via Caddy.**