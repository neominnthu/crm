import { Injectable, Logger } from '@nestjs/common';

export enum LifecycleEvent {
  BEFORE_CREATE = 'before_create',
  AFTER_CREATE = 'after_create',
  BEFORE_UPDATE = 'before_update',
  AFTER_UPDATE = 'after_update',
  BEFORE_DELETE = 'before_delete',
  AFTER_DELETE = 'after_delete',
  AI_SUMMARIZATION_COMPLETED = 'ai.summarization.completed',
  WORKFLOW_EXECUTED = 'workflow.executed',
}

export interface EventPayload {
  tenantId: string;
  entityType: string;
  recordId?: string;
  data?: any;
  oldData?: any; // for updates
  userId?: string;
  timestamp: Date;
}

export type EventListener = (payload: EventPayload) => Promise<void> | void;

interface ListenerRegistry {
  event: LifecycleEvent;
  listener: EventListener;
  priority: number; // Higher priority executes first
}

@Injectable()
export class EventBusService {
  private readonly logger = new Logger(EventBusService.name);
  private listeners: Map<LifecycleEvent, ListenerRegistry[]> = new Map();
  private executionLog: Array<{
    event: LifecycleEvent;
    timestamp: Date;
    duration: number;
    status: 'success' | 'error';
    error?: string;
  }> = [];

  constructor() {
    // Initialize event maps
    for (const event of Object.values(LifecycleEvent)) {
      this.listeners.set(event, []);
    }
  }

  /**
   * Register a listener for a specific event
   */
  on(
    event: LifecycleEvent,
    listener: EventListener,
    priority: number = 0,
  ): () => void {
    const registry: ListenerRegistry = { event, listener, priority };
    const listenerArray = this.listeners.get(event) || [];

    // Insert by priority (higher priority first)
    let inserted = false;
    for (let i = 0; i < listenerArray.length; i++) {
      if (listenerArray[i].priority < priority) {
        listenerArray.splice(i, 0, registry);
        inserted = true;
        break;
      }
    }
    if (!inserted) {
      listenerArray.push(registry);
    }

    this.listeners.set(event, listenerArray);
    this.logger.debug(`Registered listener for event: ${event}`);

    // Return unsubscribe function
    return () => this.off(event, listener);
  }

  /**
   * Unregister a listener
   */
  off(event: LifecycleEvent, listener: EventListener): void {
    const listenerArray = this.listeners.get(event) || [];
    const index = listenerArray.findIndex((r) => r.listener === listener);
    if (index !== -1) {
      listenerArray.splice(index, 1);
      this.listeners.set(event, listenerArray);
      this.logger.debug(`Unregistered listener for event: ${event}`);
    }
  }

  /**
   * Register a one-time listener
   */
  once(
    event: LifecycleEvent,
    listener: EventListener,
    priority: number = 0,
  ): () => void {
    const onceWrapper = async (payload: EventPayload) => {
      await Promise.resolve(listener(payload));
      this.off(event, onceWrapper);
    };
    return this.on(event, onceWrapper, priority);
  }

  /**
   * Emit an event and execute all listeners
   */
  async emit(event: LifecycleEvent, payload: EventPayload): Promise<void> {
    const startTime = Date.now();
    const listenerArray = this.listeners.get(event) || [];

    this.logger.log(
      `Emitting event: ${event} for ${payload.entityType}/${payload.recordId}`,
    );

    for (const registry of listenerArray) {
      try {
        await Promise.resolve(registry.listener(payload));
      } catch (error) {
        this.logger.error(
          `Error in listener for ${event}: ${error.message}`,
          error.stack,
        );
        // Continue executing other listeners even if one fails
        this.logExecution(event, Date.now() - startTime, 'error', error.message);
      }
    }

    const duration = Date.now() - startTime;
    this.logExecution(event, duration, 'success');
    this.logger.debug(`Event ${event} completed in ${duration}ms`);
  }

  /**
   * Emit event and wait for all listeners
   */
  async emitParallel(event: LifecycleEvent, payload: EventPayload): Promise<void[]> {
    const listenerArray = this.listeners.get(event) || [];

    this.logger.log(
      `Emitting event (parallel): ${event} for ${payload.entityType}/${payload.recordId}`,
    );

    const promises = listenerArray.map((registry) =>
      Promise.resolve(registry.listener(payload)).catch((error) => {
        this.logger.error(
          `Error in listener for ${event}: ${error.message}`,
          error.stack,
        );
      }),
    );

    return Promise.all(promises);
  }

  /**
   * Get all listeners for an event
   */
  getListeners(event: LifecycleEvent): EventListener[] {
    return (this.listeners.get(event) || []).map((r) => r.listener);
  }

  /**
   * Get listener count
   */
  getListenerCount(event?: LifecycleEvent): number {
    if (event) {
      return (this.listeners.get(event) || []).length;
    }
    let count = 0;
    for (const listeners of this.listeners.values()) {
      count += listeners.length;
    }
    return count;
  }

  /**
   * Clear all listeners for an event
   */
  clearListeners(event?: LifecycleEvent): void {
    if (event) {
      this.listeners.set(event, []);
      this.logger.debug(`Cleared all listeners for event: ${event}`);
    } else {
      this.listeners.clear();
      for (const e of Object.values(LifecycleEvent)) {
        this.listeners.set(e, []);
      }
      this.logger.debug('Cleared all listeners');
    }
  }

  /**
   * Get execution log
   */
  getExecutionLog(limit: number = 100): Array<{
    event: LifecycleEvent;
    timestamp: Date;
    duration: number;
    status: 'success' | 'error';
    error?: string;
  }> {
    return this.executionLog.slice(-limit);
  }

  /**
   * Log event execution
   */
  private logExecution(
    event: LifecycleEvent,
    duration: number,
    status: 'success' | 'error',
    error?: string,
  ): void {
    this.executionLog.push({
      event,
      timestamp: new Date(),
      duration,
      status,
      error,
    });

    // Keep only last 1000 entries
    if (this.executionLog.length > 1000) {
      this.executionLog = this.executionLog.slice(-1000);
    }
  }

  /**
   * Clear execution log
   */
  clearExecutionLog(): void {
    this.executionLog = [];
  }

  /**
   * Get event bus statistics
   */
  getStats(): {
    totalListeners: number;
    listenersByEvent: Record<LifecycleEvent, number>;
    executionLogSize: number;
  } {
    const listenersByEvent: Record<LifecycleEvent, number> = {} as any;
    let totalListeners = 0;

    for (const [event, listeners] of this.listeners.entries()) {
      listenersByEvent[event] = listeners.length;
      totalListeners += listeners.length;
    }

    return {
      totalListeners,
      listenersByEvent,
      executionLogSize: this.executionLog.length,
    };
  }
}
