## **Slave Master Unit – Store Hub (Raspberry Pi 5)**  
*Pi OS Lite (64-bit) | 256 GB NVMe | Local Cache & Distributor*

---

### **Purpose**  
**In-store content cache**, **price proxy**, and **slave coordinator**. Syncs with C2 hourly, serves content locally.

---

### **Hardware Requirements**

| Component | Spec |
|--------|------|
| **Device** | Raspberry Pi 5 (8 GB) |
| **Storage** | 256 GB NVMe (via PCIe HAT) |
| **Power** | 5V/5A PD PSU + UPS HAT |
| **Network** | Gigabit Ethernet **or** WiFi 6 (dedicated SSID) |
| **Case** | Ventilated, wall-mountable |

---

### **Software Stack**

| Tool | Purpose |
|------|--------|
| **OS** | Raspberry Pi OS Lite (64-bit) |
| **Web Server** | **Caddy** (auto-mTLS) |
| **Sync Agent** | `systemd-timer` + `curl` |
| **Cache DB** | **SQLite** |
| **mDNS** | **Avahi** |
| **VPN** | **WireGuard** (persistent tunnel) |

---

### **Key Services**

| Service | Description |
|--------|-----------|
| `omnicast-sync.service` | Pulls `.omb` bundle hourly |
| `omnicast-server.service` | Serves `/content`, `/menu`, `/ws/prices` |
| `omnicast-mdns.service` | Advertises `_omnicast-master._tcp` |
| `wg-quick@wg0.service` | Always-on VPN to C2 |

---

### **Storage Layout**

```bash
/var/lib/omnicast/
├── store_42/
│   ├── media/
│   │   ├── menu/
│   │   └── ads/
│   ├── menu.html
│   ├── prices.json
│   └── bundle.omb
├── store_43/
└── logs/
```

---

### **Content Serving**

| Endpoint | Response |
|--------|---------|
| `GET /content/menu/bg.jpg` | Cached file + ETag |
| `GET /menu?store=42` | Rendered HTML (SSR fallback) |
| `GET /ws/prices` | Live price stream |

---

### **Slave Registration Workflow**

1. Slave boots → scans local network via mDNS
2. Finds `omnicast-master.local`
3. `POST /register` with MAC → returns `token`
4. Slave stores token in `/boot/omnicast.json`

---

### **Security**

- **WireGuard** tunnel to C2 (unique key)
- **mTLS** between Master ↔ Slave
- **No SSH** (disabled or key-only)
- **Read-only filesystem** for `/usr` (optional)

---

### **Setup Script (First Boot)**

```bash
#!/bin/bash
sudo apt update
sudo apt install caddy avahi-daemon wireguard curl sqlite3

# Generate keys
wg genkey | tee /etc/wireguard/private.key
# Upload public key to C2 → get config

sudo systemctl enable omnicast-sync.timer
sudo systemctl enable omnicast-server
```

---

### **LED Status (via GPIO)**

| Color | Meaning |
|------|--------|
| Green | Online, synced |
| Yellow | Syncing |
| Red | Offline > 2h |

---

> **Master is the heart of the store. Keep it powered and cool.**
