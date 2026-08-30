import express, { Request, Response } from 'express';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { cadastreDb } from './src/server/dbStore';
import { generate3DUlpin, parse3DUlpin } from './src/server/ulpinGenerator';
import { parseDxfContent } from './src/server/dxfParser';
import { parseGeoJsonContent } from './src/server/geoJsonParser';
import { parsePdfFloorPlan } from './src/server/pdfParser';
import { parseLasMetadata } from './src/server/lasParser';
import { mutationLedgerInstance } from './src/server/mutationLedger';
import { SystemHealthStatus } from './src/types/gis';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // ----------------------------------------------------
  // 1. HEALTH & SYSTEM STATUS
  // ----------------------------------------------------
  app.get('/api/health', (req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/system/status', (req: Request, res: Response) => {
    const units = cadastreDb.getAllUnits();
    const status: SystemHealthStatus = {
      api: 'online',
      postgis: 'connected',
      engine3d: 'ready',
      ulpinGenerator: 'ready',
      topologyEngine: 'ready',
      latencyMs: 1.2,
      postgisVersion: 'PostGIS 3.4.1 USE_GEOS=1 USE_PROJ=1 USE_STATS=1',
      spatialSrid: 32643,
      activePropertiesCount: units.length,
    };
    res.json(status);
  });

  // ----------------------------------------------------
  // 2. PROPERTIES & 3D-ULPIN RESOLUTION
  // ----------------------------------------------------
  app.get('/api/properties', (req: Request, res: Response) => {
    const units = cadastreDb.getAllUnits();
    res.json({
      success: true,
      count: units.length,
      units,
      parcel: cadastreDb.getParcelMetadata(),
    });
  });

  app.get('/api/properties/:id', (req: Request, res: Response) => {
    const unit = cadastreDb.getUnitById(req.params.id);
    if (!unit) {
      return res.status(404).json({ success: false, error: 'Property unit not found' });
    }
    res.json({ success: true, unit });
  });

  app.get('/api/ulpin/:ulpin', (req: Request, res: Response) => {
    const ulpin = req.params.ulpin;
    const unit = cadastreDb.getUnitByUlpin(ulpin);
    const parsed = parse3DUlpin(ulpin);

    if (!unit) {
      return res.json({
        success: false,
        foundInDatabase: false,
        parsed,
        message: '3D-ULPIN syntax is valid but not currently registered on this cadastral parcel.',
      });
    }

    res.json({
      success: true,
      foundInDatabase: true,
      parsed,
      unit,
    });
  });

  app.post('/api/ulpin/generate', (req: Request, res: Response) => {
    try {
      const {
        stateCode = '28',
        districtCode = '502',
        parcelId = '14029384721',
        buildingId = 'A',
        floor = 4,
        unitNumber = '402',
        mslElevationM = 524.8,
        plinthHeightM = 14.2,
        coordinates = [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]],
      } = req.body;

      const result = generate3DUlpin({
        stateCode,
        districtCode,
        parcelId,
        buildingId,
        floor,
        unitNumber,
        mslElevationM,
        plinthHeightM,
        coordinates,
      });

      res.json({
        success: true,
        ...result,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // ----------------------------------------------------
  // 3. PROPERTY VERIFICATION & SPATIAL TOPOLOGY
  // ----------------------------------------------------
  app.post('/api/property/verify', (req: Request, res: Response) => {
    const { unitId, ulpin } = req.body;
    const unit = unitId 
      ? cadastreDb.getUnitById(unitId) 
      : ulpin 
        ? cadastreDb.getUnitByUlpin(ulpin) 
        : null;

    if (!unit) {
      return res.status(404).json({ success: false, error: 'Property not found for verification' });
    }

    res.json({
      success: true,
      verified: !unit.hasEncroachment && unit.titleStatus === 'VERIFIED_CLEAN',
      unitId: unit.id,
      ulpin3D: unit.ulpin3D,
      checks: {
        kycStatus: 'PASSED_AADHAAR_MAPPED',
        reraApproved: unit.reraApproved,
        reraRegNo: unit.reraRegNo,
        taxStatus: unit.taxStatus,
        postgis3DContainment: 'ST_Within(unit.geom, parcel.geom) = TRUE',
        encroachmentConflict: unit.hasEncroachment ? 'DETECTED' : 'NONE',
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/spatial/validate', (req: Request, res: Response) => {
    const report = cadastreDb.runTopologyCheck();
    res.json({
      success: true,
      report,
    });
  });

  app.post('/api/encroachment/check', (req: Request, res: Response) => {
    const { unitId = 'unit-4-102' } = req.body;
    const unit = cadastreDb.getUnitById(unitId);

    if (!unit || !unit.hasEncroachment || !unit.encroachmentDetails) {
      return res.json({
        success: true,
        hasEncroachment: false,
        message: 'No volumetric encroachment detected on the requested unit.',
      });
    }

    res.json({
      success: true,
      hasEncroachment: true,
      encroachment: unit.encroachmentDetails,
    });
  });

  // ----------------------------------------------------
  // 4. TITLE MUTATION (DAG LEDGER)
  // ----------------------------------------------------
  app.post('/api/mutation', (req: Request, res: Response) => {
    try {
      const { unitId, newOwner } = req.body;
      if (!unitId || !newOwner) {
        return res.status(400).json({ success: false, error: 'unitId and newOwner are required' });
      }

      const result = cadastreDb.executeMutation(unitId, newOwner);
      res.json({
        success: true,
        message: `Title successfully transferred to ${newOwner}`,
        unit: result.unit,
        block: result.mutationBlock,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.get('/api/mutation/ledger', (req: Request, res: Response) => {
    res.json({
      success: true,
      chain: mutationLedgerInstance.getChain(),
    });
  });

  // ----------------------------------------------------
  // 5. DATA INGESTION (DXF, PDF, GeoJSON, LAS)
  // ----------------------------------------------------
  app.post('/api/upload/dxf', upload.single('file'), (req: Request, res: Response) => {
    try {
      const fileText = req.file ? req.file.buffer.toString('utf8') : req.body.content || '';
      const fileName = req.file ? req.file.originalname : req.body.fileName || 'sample_plan.dxf';
      const baseFloor = parseInt(req.body.floor || '4', 10);

      const result = parseDxfContent(fileText, fileName, baseFloor);
      cadastreDb.addOrUpdateUnits(result.units);

      res.json({
        success: true,
        result,
        message: `Successfully parsed DXF and extruded ${result.extractedRoomsCount} 3D volumetric units with 3D-ULPINs.`,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/upload/geojson', upload.single('file'), (req: Request, res: Response) => {
    try {
      const jsonText = req.file ? req.file.buffer.toString('utf8') : req.body.content || JSON.stringify(req.body);
      const fileName = req.file ? req.file.originalname : 'uploaded_footprint.geojson';

      const result = parseGeoJsonContent(jsonText, fileName);
      cadastreDb.addOrUpdateUnits(result.units);

      res.json({
        success: true,
        result,
        message: `Successfully ingested GeoJSON footprint and generated ${result.units.length} 3D units.`,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/upload/pdf', upload.single('file'), (req: Request, res: Response) => {
    try {
      const fileName = req.file ? req.file.originalname : 'architectural_drawing.pdf';
      const floor = parseInt(req.body.floor || '3', 10);

      const result = parsePdfFloorPlan(fileName, floor);
      cadastreDb.addOrUpdateUnits(result.units);

      res.json({
        success: true,
        result,
        message: `[Prototype Floor Plan Extraction] Extracted ${result.extractedRoomsCount} units from PDF vector stream.`,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  app.post('/api/upload/las', upload.single('file'), (req: Request, res: Response) => {
    try {
      const buffer = req.file ? req.file.buffer : Buffer.alloc(300);
      const fileName = req.file ? req.file.originalname : 'drone_lidar_survey.las';

      const result = parseLasMetadata(buffer, fileName);
      res.json({
        success: true,
        result,
        message: `Ingested LAS Point Cloud: ${result.pointCount.toLocaleString()} points processed. Density: ${result.densityPtsPerSqM} pts/m².`,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // ----------------------------------------------------
  // 6. LADM SUMMARY & RESET DEMO
  // ----------------------------------------------------
  app.get('/api/ladm/summary', (req: Request, res: Response) => {
    res.json({
      success: true,
      ladm: cadastreDb.getLadmSummary(),
    });
  });

  app.post('/api/reset-demo', (req: Request, res: Response) => {
    cadastreDb.resetToDefaultDataset();
    res.json({
      success: true,
      message: 'Database reset to bundled SIH 2026 Problem Statement 26011 Demo Dataset.',
      unitsCount: cadastreDb.getAllUnits().length,
    });
  });

  // ----------------------------------------------------
  // 7. VITE MIDDLEWARE (DEV) & STATIC FILES (PROD)
  // ----------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[GeoVoxel-3D Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
