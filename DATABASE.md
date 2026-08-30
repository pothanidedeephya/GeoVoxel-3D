# PostGIS 3D Cadastral Database Schema & Spatial Operations

## 1. Relational & 3D Spatial Table Definitions

```sql
-- 1. Cadastral Parcels (2D Surface Land Boundary)
CREATE TABLE cadastral_parcels (
    parcel_id VARCHAR(32) PRIMARY KEY,
    plot_number VARCHAR(64) NOT NULL,
    survey_number VARCHAR(64) NOT NULL,
    village_code VARCHAR(16),
    taluka VARCHAR(64),
    district VARCHAR(64),
    geom_2d GEOMETRY(Polygon, 32643) NOT NULL,
    total_area_sqm NUMERIC(12,2) NOT NULL,
    permitted_fsi NUMERIC(4,2) DEFAULT 2.75,
    max_height_msl_m NUMERIC(6,2) DEFAULT 48.0
);

-- 2. Buildings / Towers
CREATE TABLE buildings (
    building_id VARCHAR(32) PRIMARY KEY,
    parcel_id VARCHAR(32) REFERENCES cadastral_parcels(parcel_id),
    name VARCHAR(128) NOT NULL,
    floors_above_ground INT NOT NULL DEFAULT 10,
    floors_below_ground INT NOT NULL DEFAULT 2,
    footprint_geom GEOMETRY(Polygon, 32643),
    plinth_elevation_msl_m NUMERIC(6,2) NOT NULL DEFAULT 510.60
);

-- 3. Vertical Property Voxels (3D Strata Units)
CREATE TABLE property_voxels (
    unit_id VARCHAR(64) PRIMARY KEY,
    building_id VARCHAR(32) REFERENCES buildings(building_id),
    ulpin_3d VARCHAR(64) UNIQUE NOT NULL,
    unit_number VARCHAR(32) NOT NULL,
    floor_level INT NOT NULL,
    unit_type VARCHAR(32) NOT NULL, -- '2BHK', '3BHK', 'Common Property (CPU)', etc.
    carpet_area_sqm NUMERIC(8,2) NOT NULL,
    builtup_area_sqm NUMERIC(8,2) NOT NULL,
    uds_percentage NUMERIC(5,2) NOT NULL,
    plinth_height_m NUMERIC(6,2) NOT NULL,
    msl_elevation_m NUMERIC(6,2) NOT NULL,
    geom_3d GEOMETRY(PolyhedralSurfaceZ, 32643) NOT NULL,
    owner_name VARCHAR(128) NOT NULL,
    owner_aadhaar_hash VARCHAR(64),
    title_status VARCHAR(32) DEFAULT 'VERIFIED_CLEAN',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Spatial 3D Index on Property Voxels
CREATE INDEX idx_property_voxels_geom3d_gist ON property_voxels USING GIST (geom_3d);

-- 4. Subsurface Utilities (Gas, Power, Water, Sewer)
CREATE TABLE subsurface_utilities (
    utility_id VARCHAR(64) PRIMARY KEY,
    utility_type VARCHAR(32) NOT NULL, -- 'GAS', 'WATER', 'POWER', 'SEWER'
    operator_name VARCHAR(128) NOT NULL,
    diameter_mm INT,
    depth_m NUMERIC(4,2) NOT NULL,
    safety_buffer_m NUMERIC(4,2) DEFAULT 1.5,
    geom_3d GEOMETRY(LineStringZ, 32643) NOT NULL
);
```

---

## 2. Core PostGIS 3D Spatial Queries

### 3D Volumetric Encroachment Detection
```sql
SELECT 
    a.unit_number AS unit_a,
    b.unit_number AS unit_b,
    ST_3DIntersects(a.geom_3d, b.geom_3d) AS has_overlap,
    ST_Volume(ST_3DIntersection(a.geom_3d, b.geom_3d)) AS overlap_volume_cu_m
FROM property_voxels a, property_voxels b
WHERE a.unit_id = 'unit-4-102' 
  AND b.unit_id = 'unit-core-02'
  AND ST_3DIntersects(a.geom_3d, b.geom_3d);
```

### Subsurface Utility Corridor Clearance
```sql
SELECT 
    v.unit_number,
    u.utility_type,
    ST_3DDistance(v.geom_3d, u.geom_3d) AS distance_m
FROM property_voxels v, subsurface_utilities u
WHERE v.floor_level < 0
  AND ST_3DDistance(v.geom_3d, u.geom_3d) < u.safety_buffer_m;
```
