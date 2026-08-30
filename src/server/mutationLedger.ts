import crypto from 'crypto';
import { MutationBlock } from '../types/gis';

export class MutationLedger {
  private blocks: MutationBlock[] = [];

  constructor() {
    this.initializeGenesisChain();
  }

  private calculateBlockHash(block: Omit<MutationBlock, 'currentHash'>): string {
    const raw = `${block.blockIndex}:${block.previousHash}:${block.timestamp}:${block.transactionId}:${block.unitId}:${block.oldOwner}:${block.newOwner}:${block.oldUlpin}:${block.newUlpin}:${block.spatialProofHash}:${block.validatorConsensusCount}`;
    return crypto.createHash('sha256').update(raw).digest('hex').toUpperCase();
  }

  private initializeGenesisChain() {
    // 1. Genesis Block (Plot Sub-division & RERA Sanction)
    const genesis: MutationBlock = {
      blockIndex: 0,
      previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
      currentHash: 'GENESIS-88219-DILRMP-CADASTRE-3D-ZONE-43N-0001',
      timestamp: '2023-04-12T09:30:00.000Z',
      transactionId: 'TXN-GENESIS-RERA-P52100028912',
      unitId: 'PLOT-42B-ALL',
      oldOwner: 'Department of Revenue & Forest, Maharashtra',
      newOwner: 'Aurora Developers & Infrastructure Pvt Ltd',
      oldUlpin: '28-502-14029384721-0-000-0000-0000',
      newUlpin: '28-502-14029384721-A-000-0000-A1B2',
      spatialProofHash: 'PROOF-ST-CONTAINS-VALID-PARCEL-BOUNDARY',
      validatorConsensusCount: 12,
      status: 'CONFIRMED',
    };

    // 2. Initial Allotment (Conveyance from Developer to Aarav Sharma)
    const allotment: MutationBlock = {
      blockIndex: 1,
      previousHash: genesis.currentHash,
      currentHash: '8F4E29A10BC7D346912E8B901C45DF6892AB13E40182C94726E801934BD05832',
      timestamp: '2024-02-18T14:15:00.000Z',
      transactionId: 'TXN-REG-PUNE-HAVELI-2024-88192',
      unitId: 'unit-4-102',
      oldOwner: 'Aurora Developers & Infrastructure Pvt Ltd',
      newOwner: 'Aarav Sharma',
      oldUlpin: '28-502-14029384721-A-F04-U102-0000',
      newUlpin: '28-502-14029384721-A-F04-U102-7C91',
      spatialProofHash: 'PROOF-EPSG32643-MSL-524.8-PLINTH-14.2',
      validatorConsensusCount: 7,
      status: 'CONFIRMED',
    };

    this.blocks = [genesis, allotment];
  }

  public getChain(): MutationBlock[] {
    return [...this.blocks];
  }

  public recordMutation(params: {
    unitId: string;
    oldOwner: string;
    newOwner: string;
    oldUlpin: string;
    newUlpin?: string;
  }): MutationBlock {
    const lastBlock = this.blocks[this.blocks.length - 1];
    const blockIndex = this.blocks.length;
    const timestamp = new Date().toISOString();
    const transactionId = `TXN-MUTATION-3D-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newUlpin = params.newUlpin || params.oldUlpin;
    const spatialProofHash = `ST-3D-VALID-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const partialBlock = {
      blockIndex,
      previousHash: lastBlock.currentHash,
      timestamp,
      transactionId,
      unitId: params.unitId,
      oldOwner: params.oldOwner,
      newOwner: params.newOwner,
      oldUlpin: params.oldUlpin,
      newUlpin,
      spatialProofHash,
      validatorConsensusCount: 7,
      status: 'CONFIRMED' as const,
    };

    const currentHash = this.calculateBlockHash(partialBlock);
    const newBlock: MutationBlock = {
      ...partialBlock,
      currentHash,
    };

    this.blocks.push(newBlock);
    return newBlock;
  }
}

export const mutationLedgerInstance = new MutationLedger();
