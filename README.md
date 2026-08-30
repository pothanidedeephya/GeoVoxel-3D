# GeoVoxel-3D — Unified 3D-ULPIN & Vertical Property Mapping System
> **Target:** Smart India Hackathon 2026 | Problem Statement ID: **26011**  
> **Domain:** Land Records Modernization, 3D Cadastre & Spatial Governance (DoLR / MoHUA)

---

## 🏛️ Executive Summary

Traditional 2D land records in India (such as 7/12 extracts, RTCs, and 2D ULPINs) collapse vertical real estate onto flat cadastral parcels. In multi-story apartment towers, commercial complexes, and underground multi-level basements, this 2D paradigm creates critical blind spots:
- Inability to legally distinguish vertical ownership layers.
- Undetected volumetric encroachments between private balconies and common property utility shafts.
- Ambiguous undivided land share (UDS) allocation.
- Invisibility of subterranean assets (gas pipelines, 33kV high-voltage lines, metro tunnels).

**GeoVoxel-3D** solves this by delivering an end-to-end **3D Cadastral WebGIS & Digital Twin Platform**:
1. **Automated 2D-to-3D Ingestion Pipeline:** Ingests CAD `.DXF` floor plans, `.GeoJSON` cadastral polygons, `.PDF` drawings, and `.LAS` LiDAR point clouds to reconstruct 3D polyhedral voxel units.
2. **Deterministic 3D-ULPIN Generator:** Generates verifiable spatial identifiers (`STATE-DISTRICT-PARCEL-BLDG-FLOOR-UNIT-GEOMHASH`) cryptographically bound to 3D coordinates.
3. **PostGIS 3D Spatial Engine:** Detects 3D volumetric encroachments (`ST_3DIntersects`, `ST_3DIntersection`, `ST_Volume`) in real-time.
4. **Tamper-Evident Mutation DAG:** Maintains an immutable Directed Acyclic Graph ledger of title conveyances with SHA-256 hash chains.
5. **Interactive 3D WebGIS & Spatial Deeds:** Real-time Three.js visualization with floor slicing, building explosion, subsurface X-ray views, and downloadable 3D Geo-QR Title Deeds.

---

## 🚀 Key Features

| Capability | Technical Implementation |
|---|---|
| **Multi-Format Ingestion** | Parsers for ASCII DXF, GeoJSON RFC 7946, PDF vector streams, and ASPRS LAS 1.4 LiDAR. |
| **Deterministic 3D-ULPIN** | Standardized 7-segment spatial hash (`28-502-14029384721-A-F04-U102-7C91`). |
| **3D Topology & Encroachments** | PostGIS 3D intersection testing detecting volumetric breaches (e.g. 6.72 m³ balcony penetration). |
| **Subsurface X-Ray Utilities** | Sub-ground visualization of Gas (MNGL), Water, Power (33kV), Sewer, and Fiber networks. |
| **ISO 19152 (LADM) Compliant** | Maps `LA_Party`, `LA_RRR`, `LA_BAUnit`, and `LA_SpatialUnit`. |
| **Cryptographic Mutation Ledger** | SHA-256 block DAG chaining previous block hash, spatial proof, and validator consensus. |
| **Official Spatial Title Deeds** | PDF certificates with MSL elevation, UDS %, WKT polyhedral bounds, and Geo-QR matrix. |

---

## 🛠️ Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run the full-stack development server
npm run dev

# 3. Build for production
npm run build
npm start
```

The app will be accessible at `http://localhost:3000`.

---

## 📚 Technical Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — System flow, component hierarchy, and data pipelines.
- [`API.md`](./API.md) — Complete RESTful endpoint reference.
- [`ULPIN_SPEC.md`](./ULPIN_SPEC.md) — 3D-ULPIN format specification and SHA-256 hashing.
- [`DATABASE.md`](./DATABASE.md) — PostGIS 3D schema, SQL queries, and spatial index strategy.
