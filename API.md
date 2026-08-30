# GeoVoxel-3D API Reference

All endpoints return JSON responses and are prefixed with `/api`.

---

## 1. System & Health

### `GET /api/system/status`
Returns real-time backend operational status and spatial database metrics.
```json
{
  "api": "online",
  "postgis": "connected",
  "engine3d": "ready",
  "ulpinGenerator": "ready",
  "topologyEngine": "ready",
  "latencyMs": 1.2,
  "postgisVersion": "PostGIS 3.4.1 USE_GEOS=1 USE_PROJ=1 USE_STATS=1",
  "spatialSrid": 32643,
  "activePropertiesCount": 42
}
```

---

## 2. Properties & 3D-ULPIN

### `GET /api/properties`
Fetches all active 3D voxel units and parent cadastral parcel metadata.

### `GET /api/properties/:id`
Fetches detailed metadata, spatial boundaries, and ownership details for a single property unit.

### `GET /api/ulpin/:ulpin`
Resolves a 3D-ULPIN string to its vertical cadastral record.

### `POST /api/ulpin/generate`
Generates a deterministic 3D-ULPIN from coordinates and floor metadata.
**Request Body:**
```json
{
  "stateCode": "28",
  "districtCode": "502",
  "parcelId": "14029384721",
  "buildingId": "A",
  "floor": 4,
  "unitNumber": "402",
  "mslElevationM": 524.8,
  "plinthHeightM": 14.2,
  "coordinates": [[0,0,0], [10,0,0], [10,10,0], [0,10,0]]
}
```

---

## 3. Spatial Validation & Encroachment

### `POST /api/spatial/validate`
Executes PostGIS 3D topology validation across all units and subsurface utilities.

### `POST /api/encroachment/check`
Performs `ST_3DIntersects` conflict detection for a target unit.

---

## 4. Title Mutation & DAG Ledger

### `POST /api/mutation`
Executes title mutation, transfers ownership, and appends a SHA-256 block to the DAG ledger.
**Request Body:**
```json
{
  "unitId": "unit-4-102",
  "newOwner": "Anirudh & Sneha Kulkarni"
}
```

### `GET /api/mutation/ledger`
Retrieves the full chain of mutation blocks with cryptographic proofs and consensus signatures.

---

## 5. Ingestion Pipeline

### `POST /api/upload/dxf`
Uploads and parses a 2D DXF floor plan, extruding it into 3D units.

### `POST /api/upload/geojson`
Uploads and parses a GeoJSON polygon feature collection.

### `POST /api/upload/pdf`
Uploads and extracts room boundaries from architectural PDF vector drawings.

### `POST /api/upload/las`
Uploads and parses ASPRS LAS 1.4 LiDAR point clouds.
