import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import neo4j, { Driver, Session } from 'neo4j-driver';
import { GraphResponse, RiskCategory, RiskLabelType } from '@bri/shared';
import { Wallet } from '../entities/wallet.entity';

const MAX_GRAPH_EDGES = 150;

@Injectable()
export class GraphService implements OnModuleDestroy {
  private readonly logger = new Logger(GraphService.name);
  private readonly driver: Driver;

  constructor(
    config: ConfigService,
    @InjectRepository(Wallet) private readonly walletRepo: Repository<Wallet>,
  ) {
    this.driver = neo4j.driver(
      config.get<string>('NEO4J_URI')!,
      neo4j.auth.basic(
        config.get<string>('NEO4J_USER')!,
        config.get<string>('NEO4J_PASSWORD')!,
      ),
    );
  }

  async onModuleDestroy() {
    await this.driver.close();
  }

  private session(): Session {
    return this.driver.session();
  }

  async upsertTransactionEdge(
    from: string,
    to: string,
    txHash: string,
    value: string,
    timestamp: Date,
    blockNumber: string,
  ) {
    const session = this.session();
    try {
      await session.run(
        `
        MERGE (from:Wallet {address: $from})
        MERGE (to:Wallet {address: $to})
        MERGE (from)-[r:SENT {txHash: $txHash}]->(to)
        SET r.value = $value, r.timestamp = $timestamp, r.blockNumber = $blockNumber
        SET from.lastSeen = CASE WHEN from.lastSeen IS NULL OR $timestamp > from.lastSeen THEN $timestamp ELSE from.lastSeen END
        SET to.lastSeen = CASE WHEN to.lastSeen IS NULL OR $timestamp > to.lastSeen THEN $timestamp ELSE to.lastSeen END
        SET from.firstSeen = CASE WHEN from.firstSeen IS NULL OR $timestamp < from.firstSeen THEN $timestamp ELSE from.firstSeen END
        SET to.firstSeen = CASE WHEN to.firstSeen IS NULL OR $timestamp < to.firstSeen THEN $timestamp ELSE to.firstSeen END
        `,
        { from: from.toLowerCase(), to: to.toLowerCase(), txHash, value, timestamp: timestamp.toISOString(), blockNumber },
      );
    } finally {
      await session.close();
    }
  }

  async setWalletRisk(address: string, category: RiskCategory) {
    const session = this.session();
    try {
      await session.run(
        `MERGE (w:Wallet {address: $address}) SET w.riskCategory = $category`,
        { address: address.toLowerCase(), category },
      );
    } finally {
      await session.close();
    }
  }

  async setWalletLabel(address: string, label: RiskLabelType) {
    const session = this.session();
    try {
      await session.run(
        `
        MERGE (w:Wallet {address: $address})
        MERGE (l:RiskLabel {type: $label})
        MERGE (w)-[:LABELED]->(l)
        `,
        { address: address.toLowerCase(), label },
      );
    } finally {
      await session.close();
    }
  }

  async getWalletGraph(address: string, depth: number): Promise<GraphResponse> {
    const normalized = address.toLowerCase();
    const session = this.session();

    try {
      const result = await session.run(
        `
        MATCH (center:Wallet {address: $address})
        CALL (center) {
          WITH center
          MATCH (center)-[r:SENT*1..${depth}]-(connected:Wallet)
          UNWIND r AS rel
          WITH DISTINCT rel
          LIMIT $edgeLimit
          RETURN
            startNode(rel).address AS source,
            endNode(rel).address AS target,
            rel.txHash AS txHash,
            rel.value AS value,
            rel.timestamp AS timestamp
        }
        RETURN source, target, txHash, value, timestamp
        `,
        { address: normalized, edgeLimit: neo4j.int(MAX_GRAPH_EDGES) },
      );

      const edgeMap = new Map<string, GraphResponse['edges'][0]>();
      const addresses = new Set<string>([normalized]);

      for (const rec of result.records) {
        const source = String(rec.get('source'));
        const target = String(rec.get('target'));
        const txHash = String(rec.get('txHash'));
        addresses.add(source);
        addresses.add(target);
        edgeMap.set(txHash, {
          id: txHash,
          source,
          target,
          txHash,
          value: String(rec.get('value') ?? '0'),
          timestamp: String(rec.get('timestamp') ?? ''),
        });
      }

      const walletResult = await session.run(
        `
        UNWIND $addresses AS addr
        MATCH (w:Wallet {address: addr})
        OPTIONAL MATCH (w)-[:LABELED]->(l:RiskLabel)
        RETURN w.address AS address, w.riskCategory AS riskCategory, collect(l.type) AS labels
        `,
        { addresses: Array.from(addresses) },
      );

      const nodeList: GraphResponse['nodes'] = walletResult.records.map((rec) => {
        const labels = (rec.get('labels') as string[]).filter(Boolean);
        const addr = String(rec.get('address'));
        return {
          id: addr,
          address: addr,
          riskCategory: rec.get('riskCategory') as RiskCategory | undefined,
          labels: labels.length > 0 ? (labels as RiskLabelType[]) : undefined,
          hasProfile: false,
        };
      });

      const nodeAddresses = nodeList.map((n) => n.address);
      if (nodeAddresses.length > 0) {
        const profiles = await this.walletRepo.find({
          where: { address: In(nodeAddresses) },
          select: ['address', 'totalTxCount'],
        });
        const withData = new Set(
          profiles.filter((p) => p.totalTxCount > 0).map((p) => p.address),
        );
        for (const node of nodeList) {
          node.hasProfile = withData.has(node.address);
        }
      }

      if (nodeList.length === 0) {
        nodeList.push({ id: normalized, address: normalized, hasProfile: true });
      }

      return {
        nodes: nodeList,
        edges: Array.from(edgeMap.values()),
      };
    } catch (err) {
      this.logger.error(`Graph query failed: ${(err as Error).message}`);
      return { nodes: [{ id: normalized, address: normalized }], edges: [] };
    } finally {
      await session.close();
    }
  }

  async getProximityToRisky(address: string, maxHops = 2): Promise<number> {
    const session = this.session();
    try {
      const result = await session.run(
        `
        MATCH (w:Wallet {address: $address})
        MATCH (risky:Wallet)-[:LABELED]->(l:RiskLabel)
        WHERE l.type IN ['SCAM','HACK','SANCTIONED','MIXER','DARKNET']
        AND shortestPath((w)-[:SENT*..${maxHops}]-(risky)) IS NOT NULL
        RETURN min(length(shortestPath((w)-[:SENT*..${maxHops}]-(risky)))) AS minHops
        `,
        { address: address.toLowerCase() },
      );
      const minHops = result.records[0]?.get('minHops');
      if (minHops === null || minHops === undefined) return 0;
      const hops = typeof minHops === 'object' ? minHops.toNumber?.() ?? minHops : minHops;
      if (hops === 0) return 15;
      if (hops === 1) return 12;
      if (hops === 2) return 8;
      return 0;
    } catch {
      return 0;
    } finally {
      await session.close();
    }
  }
}
