# GeoVoxel-3D Architecture Specification

## 1. High-Level Architecture Overview

```
 ┌────────────────────────────────────────────────────────────────────────┐
 │                         GeoVoxel-3D Frontend                            │
 │   (React 19 + Three.js + Tailwind CSS + Lucide Icons + Motion)         │
 └────────────────────────────────────┬───────────────────────────────────┘
                                      │ REST API / WebSocket
 ┌────────────────────────────────────▼───────────────────────────────────┐
 │                         Express Backend Server                         │
 │                                                                        │
 │  ┌─────────────────┐  ┌───────────────────┐  ┌──────────────────────┐  │
 │  │ Ingestion Engine│  │ 3D-ULPIN Engine   │  │ Spatial Query Engine │  │
 │  │ (DXF/GeoJSON/   │  │ (Deterministic    │  │ (ST_3DIntersects,    │  │
 │  │  PDF/LAS)       │  │  SHA-256)         │  │  ST_Volume)          │  │
 │  └─────────────────┘  └───────────────────┘  └──────────────────────┘  │
 │  ┌─────────────────┐  ┌───────────────────┐  ┌──────────────────────┐  │
 │  │ Mutation DAG    │  │ Cadastre Database │  │ LADM ISO 19152       │  │
 │  │ Ledger          │  │ (PostGIS 3D Poly) │  │ Conceptual Mapper    │  │
 │  └─────────────────┘  └───────────────────┘  └──────────────────────┘  │
 └────────────────────────────────────────────────────────────────────────┘
```

## 2. Ingestion & 3D Extrusion Pipeline

1. **Upload Handler:** Accepts `.dxf`, `.geojson`, `.pdf`, or `.las` payloads via `multipart/form-data` or JSON body.
2. **2D Boundary Segmentation:**
   - DXF: Identifies closed `LWPOLYLINE` loops on layer `WALLS` or `UNITS_2D`.
   - GeoJSON: Extracts 2D/3D polygon vertices in `EPSG:32643` (UTM Zone 43N).
   - PDF: Vector line segmentation with room text dimension OCR fallback.
   - LAS: Computes bounding header, point density, and convex hull building footprint.
3. **3D Volumetric Extrusion:**
   - Multiplies 2D polygon footprint by floor height (e.g. 3.2m).
   - Computes Plinth Height: $H_{\text{plinth}} = 14.2 + (F - 1) \times 3.2\,\text{m}$.
   - Computes MSL Elevation: $H_{\text{MSL}} = 510.6 + (F - 1) \times 3.2\,\text{m}$.
4. **3D Topology Check:** Checks bounding box intersections against existing units and utility corridors.
5. **Deterministic 3D-ULPIN Generation:** Generates the unique spatial identifier.
6. **Database Commit:** Inserts polyhedral geometry and renders directly in Three.js viewport.

## 3. Data Flow Diagram

```
[Raw CAD/GIS File]
       │
       ▼
[dxfParser / geoJsonParser] ──► [2D Contours + Floor Height]
                                         │
                                         ▼
                               [3D Extrusion & Bounds]
                                         │
                                         ▼
                               [spatialEngine (ST_3D)]
                                         │
                                         ▼
                               [ulpinGenerator (SHA-256)]
                                         │
                                         ▼
                               [cadastreDb Store] ──► [GeoVoxel 3D Canvas]
```
