# 3D-ULPIN Specification (Vertical Cadastre Standard)

## 1. Overview
The **Unified Land Parcel Identification Number (ULPIN)** is a 14-digit alphanumeric standard established under the Digital India Land Records Modernization Programme (DILRMP).

GeoVoxel-3D introduces the **3D-ULPIN Standard Extension** to support 3D volumetric cadastre (high-rise condominiums, multi-tier basements, underground infrastructure, and air rights).

---

## 2. Identifier Format

```
STATE - DISTRICT - PARCEL_ID - BUILDING - FLOOR - UNIT - GEOMHASH
```

### Segment Definitions:
1. **STATE (2 Digits):** LGD State Census Code (e.g. `28` = Maharashtra).
2. **DISTRICT (3 Digits):** LGD District Code (e.g. `502` = Pune).
3. **PARCEL_ID (11 Digits):** Unique cadastral survey parcel identifier (e.g. `14029384721`).
4. **BUILDING (1-2 Chars):** Building / Tower Code (e.g. `A`, `B`, `T1`).
5. **FLOOR (3 Chars):** Vertical Level code:
   - `B02` = Basement 2
   - `B01` = Basement 1
   - `G00` = Ground Floor
   - `F01` .. `F99` = Floors 1 to 99
6. **UNIT (4 Chars):** Apartment / Commercial Unit number (e.g. `U102`, `U402`).
7. **GEOMHASH (4 Chars):** Cryptographic SHA-256 spatial checksum calculated over the exact 3D polyhedral vertex coordinates and elevation.

---

## 3. Example 3D-ULPIN
```
28-502-14029384721-A-F04-U102-7C91
```

- **State:** 28 (Maharashtra)
- **District:** 502 (Pune)
- **Parcel:** 14029384721 (Plot 42/B, Sector 9)
- **Building:** A (Aurora Heights Tower A)
- **Floor:** F04 (4th Floor)
- **Unit:** U102 (Flat 402)
- **Geometry Hash:** 7C91 (Deterministic Checksum)
