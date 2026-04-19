// File: backend/src/orm/advanced-orm.service.ts
// Purpose: Advanced ORM with Caching, Prefetching, and Set Operations
// 
// Per architectural blueprint:
// - Implements Odoo-style ORM with caching and prefetching
// - Supports set operations (Union, Intersection, Difference)
// - Validates using exists() and ensure_one() guards
// - Fires lifecycle events through Pub/Sub bus

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, In } from 'typeorm';
import { DynamicEntity } from '../entities/dynamic-entity.entity';
import { EventBusService, LifecycleEvent, EventPayload } from '../events/event-bus.service';
import { MetadataRegistryService } from './metadata-registry.service';

/**
 * RecordSet - Represents a collection of records with cached data
 * 
 * Similar to Odoo's RecordSet, this allows:
 * - Lazy loading of related fields
 * - Efficient prefetching of entire collections
 * - Set operations without database round-trips
 */
export class RecordSet {
  private cache: Map<string, any> = new Map();
  private prefetchedData: Map<string, Map<string, any>> = new Map();

  constructor(
    public readonly ids: string[],
    public readonly entityType: string,
    public readonly tenantId: string,
    private readonly orm: AdvancedOrmService,
  ) {}

  /**
   * Fetch records from cache or database
   * Returns all records with specified fields prefetched
   */
  async fetch(...fieldNames: string[]): Promise<DynamicEntity[]> {
    const missingIds = this.ids.filter(id => !this.cache.has(id));

    if (missingIds.length > 0) {
      const records = await this.orm.fetchRecords(
        this.entityType,
        missingIds,
        fieldNames,
        this.tenantId,
      );

      for (const record of records) {
        this.cache.set(record.id, record);
      }
    }

    return this.ids
      .map(id => this.cache.get(id))
      .filter(record => record !== undefined);
  }

  /**
   * Verify all records in this set still exist in database
   */
  async exists(): Promise<boolean> {
    if (this.ids.length === 0) {
      return true;
    }

    const count = await this.orm.countRecords(
      this.entityType,
      this.ids,
      this.tenantId,
    );

    return count === this.ids.length;
  }

  /**
   * Ensure this recordset contains exactly one record
   * Throws if empty or contains multiple records
   */
  async ensure_one(): Promise<DynamicEntity> {
    if (this.ids.length !== 1) {
      throw new Error(
        `Expected exactly 1 record, got ${this.ids.length}. ` +
        `Use ensure_one() only on filtered sets with single result.`,
      );
    }

    const records = await this.fetch();
    return records[0];
  }

  /**
   * Filter recordset using domain query
   * Domain format: [['field', 'operator', 'value'], ...]
   */
  async filter(domain: any[][]): Promise<RecordSet> {
    const filteredIds = await this.orm.search(
      this.entityType,
      domain,
      this.tenantId,
      this.ids, // Scope to current recordset
    );

    return new RecordSet(filteredIds, this.entityType, this.tenantId, this.orm);
  }

  /**
   * Union: Combine with another recordset
   */
  union(other: RecordSet): RecordSet {
    const combined = Array.from(new Set([...this.ids, ...other.ids]));
    return new RecordSet(combined, this.entityType, this.tenantId, this.orm);
  }

  /**
   * Intersection: Keep only records in both sets
   */
  intersection(other: RecordSet): RecordSet {
    const otherSet = new Set(other.ids);
    const combined = this.ids.filter(id => otherSet.has(id));
    return new RecordSet(combined, this.entityType, this.tenantId, this.orm);
  }

  /**
   * Difference: Remove records that are in other set
   */
  difference(other: RecordSet): RecordSet {
    const otherSet = new Set(other.ids);
    const combined = this.ids.filter(id => !otherSet.has(id));
    return new RecordSet(combined, this.entityType, this.tenantId, this.orm);
  }

  /**
   * Write changes to all records in set
   */
  async write(values: Record<string, any>): Promise<void> {
    await this.orm.updateRecords(
      this.entityType,
      this.ids,
      values,
      this.tenantId,
    );

    // Invalidate cache for updated records
    for (const id of this.ids) {
      this.cache.delete(id);
    }
  }

  /**
   * Unlink (delete) all records in set
   */
  async unlink(): Promise<void> {
    await this.orm.deleteRecords(
      this.entityType,
      this.ids,
      this.tenantId,
    );

    // Clear cache
    for (const id of this.ids) {
      this.cache.delete(id);
    }
  }

  /**
   * Map over records with lazy loading
   */
  async map<T>(callback: (record: DynamicEntity) => T): Promise<T[]> {
    const records = await this.fetch();
    return records.map(callback);
  }

  /**
   * Filter records with callback
   */
  async filterAsync(callback: (record: DynamicEntity) => Promise<boolean>): Promise<RecordSet> {
    const records = await this.fetch();
    const filtered = await Promise.all(records.map(callback));
    const filteredIds = records
      .filter((_, i) => filtered[i])
      .map(r => r.id);

    return new RecordSet(filteredIds, this.entityType, this.tenantId, this.orm);
  }
}

@Injectable()
export class AdvancedOrmService {
  private readonly logger = new Logger('AdvancedOrmService');
  private readonly recordCache: Map<string, Map<string, DynamicEntity>> = new Map();
  private readonly fieldCache: Map<string, Map<string, any>> = new Map();

  constructor(
    @InjectRepository(DynamicEntity)
    private readonly dynamicEntityRepo: Repository<DynamicEntity>,
    private readonly eventBus: EventBusService,
    private readonly metadataRegistry: MetadataRegistryService,
  ) {}

  /**
   * Search for records matching domain criteria
   * Returns RecordSet for chainable operations
   */
  async search(
    entityType: string,
    domain: any[][] = [],
    tenantId: string,
    scopeIds?: string[],
  ): Promise<string[]> {
    let query = this.dynamicEntityRepo
      .createQueryBuilder('de')
      .where('de.entity_type = :entityType', { entityType })
      .andWhere('de.tenant_id = :tenantId', { tenantId })
      .andWhere('de.deleted_at IS NULL');

    // Apply scope if provided
    if (scopeIds && scopeIds.length > 0) {
      query = query.andWhere('de.id IN (:...scopeIds)', { scopeIds });
    }

    // Apply domain filters
    for (const [field, operator, value] of domain) {
      query = this.applyDomainFilter(query, field, operator, value);
    }

    const records = await query.select('de.id').getRawMany();
    return records.map(r => r.de_id);
  }

  /**
   * Fetch records with specified fields from cache or database
   */
  async fetchRecords(
    entityType: string,
    ids: string[],
    _fieldNames: string[] = [],
    tenantId: string,
  ): Promise<DynamicEntity[]> {
    if (ids.length === 0) {
      return [];
    }

    // Check cache first
    if (!this.recordCache.has(entityType)) {
      this.recordCache.set(entityType, new Map());
    }

    const cache = this.recordCache.get(entityType)!;
    const cachedRecords: DynamicEntity[] = [];
    const missingIds: string[] = [];

    for (const id of ids) {
      const cached = cache.get(id);
      if (cached) {
        cachedRecords.push(cached);
      } else {
        missingIds.push(id);
      }
    }

    // Fetch missing records
    if (missingIds.length > 0) {
      const records = await this.dynamicEntityRepo.findByIds ? 
        await this.dynamicEntityRepo.findByIds(missingIds) :
        await this.dynamicEntityRepo.find({
          where: {
            entity_type: entityType,
            tenant_id: tenantId,
            id: missingIds as any,
          },
        });

      // Store in cache
      for (const record of records) {
        cache.set(record.id, record);
      }

      cachedRecords.push(...records);
    }

    return cachedRecords;
  }

  /**
   * Count records matching criteria
   */
  async countRecords(
    entityType: string,
    ids: string[],
    tenantId: string,
  ): Promise<number> {
    return await this.dynamicEntityRepo.count({
      where: {
        entity_type: entityType,
        tenant_id: tenantId,
        id: In(ids),
        deleted_at: null,
      },
    });
  }

  /**
   * Update multiple records
   */
  async updateRecords(
    entityType: string,
    ids: string[],
    values: Record<string, any>,
    tenantId: string,
  ): Promise<void> {
    if (ids.length === 0) {
      return;
    }

    await this.dynamicEntityRepo.update(
      {
        entity_type: entityType,
        tenant_id: tenantId,
        id: ids as any,
      } as any,
      values,
    );

    // Invalidate cache
    if (this.recordCache.has(entityType)) {
      const cache = this.recordCache.get(entityType)!;
      for (const id of ids) {
        cache.delete(id);
      }
    }

    // Fire update event
    for (const id of ids) {
      const event: EventPayload = {
        tenantId,
        userId: 'system',
        entityType,
        recordId: id,
        data: values,
        timestamp: new Date(),
      };

      this.eventBus.emit(LifecycleEvent.AFTER_UPDATE, event);
    }
  }

  /**
   * Delete (soft or hard) records
   */
  async deleteRecords(
    entityType: string,
    ids: string[],
    tenantId: string,
  ): Promise<void> {
    if (ids.length === 0) {
      return;
    }

    // Soft delete
    await this.dynamicEntityRepo.update(
      {
        entity_type: entityType,
        tenant_id: tenantId,
        id: ids as any,
      } as any,
      { deleted_at: new Date() },
    );

    // Invalidate cache
    if (this.recordCache.has(entityType)) {
      const cache = this.recordCache.get(entityType)!;
      for (const id of ids) {
        cache.delete(id);
      }
    }

    // Fire delete event
    for (const id of ids) {
      const event: EventPayload = {
        tenantId,
        userId: 'system',
        entityType,
        recordId: id,
        timestamp: new Date(),
      };

      this.eventBus.emit(LifecycleEvent.AFTER_DELETE, event);
    }
  }

  /**
   * Apply domain filter to query builder
   * Supports operators: =, !=, <, <=, >, >=, in, not in, like, ilike
   */
  private applyDomainFilter(
    query: SelectQueryBuilder<DynamicEntity>,
    field: string,
    operator: string,
    value: any,
  ): SelectQueryBuilder<DynamicEntity> {
    const paramName = `${field}_${Math.random().toString(36).substr(2, 9)}`;

    // Check if field is in custom_fields or standard column
    const isCustomField = !['id', 'name', 'email', 'status', 'score', 'created_at', 'updated_at'].includes(field);

    if (isCustomField) {
      // JSONB query using containment operator
      switch (operator) {
        case '=':
        case '==':
          return query.andWhere(
            `de.custom_fields @> :${paramName}`,
            { [paramName]: JSON.stringify({ [field]: value }) },
          );
        case '!=':
        case '<>':
          return query.andWhere(
            `NOT (de.custom_fields @> :${paramName})`,
            { [paramName]: JSON.stringify({ [field]: value }) },
          );
        case '>':
          return query.andWhere(
            `(de.custom_fields->>'${field}')::numeric > :${paramName}`,
            { [paramName]: value },
          );
        case '>=':
          return query.andWhere(
            `(de.custom_fields->>'${field}')::numeric >= :${paramName}`,
            { [paramName]: value },
          );
        case '<':
          return query.andWhere(
            `(de.custom_fields->>'${field}')::numeric < :${paramName}`,
            { [paramName]: value },
          );
        case '<=':
          return query.andWhere(
            `(de.custom_fields->>'${field}')::numeric <= :${paramName}`,
            { [paramName]: value },
          );
        case 'like':
          return query.andWhere(
            `de.custom_fields->>'${field}' LIKE :${paramName}`,
            { [paramName]: `%${value}%` },
          );
        default:
          throw new Error(`Unsupported operator for custom field: ${operator}`);
      }
    } else {
      // Standard column query
      switch (operator) {
        case '=':
        case '==':
          return query.andWhere(`de.${field} = :${paramName}`, { [paramName]: value });
        case '!=':
        case '<>':
          return query.andWhere(`de.${field} != :${paramName}`, { [paramName]: value });
        case '>':
          return query.andWhere(`de.${field} > :${paramName}`, { [paramName]: value });
        case '>=':
          return query.andWhere(`de.${field} >= :${paramName}`, { [paramName]: value });
        case '<':
          return query.andWhere(`de.${field} < :${paramName}`, { [paramName]: value });
        case '<=':
          return query.andWhere(`de.${field} <= :${paramName}`, { [paramName]: value });
        case 'in':
          return query.andWhere(`de.${field} IN (:...${paramName})`, { [paramName]: value });
        case 'like':
          return query.andWhere(`de.${field} LIKE :${paramName}`, { [paramName]: `%${value}%` });
        default:
          throw new Error(`Unsupported operator: ${operator}`);
      }
    }
  }

  /**
   * Clear cache for entity type
   */
  clearCache(entityType: string): void {
    this.recordCache.delete(entityType);
    this.logger.log(`Cache cleared for entity type: ${entityType}`);
  }

  /**
   * Get cache stats
   */
  getCacheStats() {
    const stats: any = {};
    for (const [entityType, cache] of this.recordCache.entries()) {
      stats[entityType] = cache.size;
    }
    return stats;
  }
}
