export declare enum LifecycleEvent {
    BEFORE_CREATE = "before_create",
    AFTER_CREATE = "after_create",
    BEFORE_UPDATE = "before_update",
    AFTER_UPDATE = "after_update",
    BEFORE_DELETE = "before_delete",
    AFTER_DELETE = "after_delete",
    AI_SUMMARIZATION_COMPLETED = "ai.summarization.completed",
    WORKFLOW_EXECUTED = "workflow.executed"
}
export interface EventPayload {
    tenantId: string;
    entityType: string;
    recordId?: string;
    data?: any;
    oldData?: any;
    userId?: string;
    timestamp: Date;
}
export type EventListener = (payload: EventPayload) => Promise<void> | void;
export declare class EventBusService {
    private readonly logger;
    private listeners;
    private executionLog;
    constructor();
    on(event: LifecycleEvent, listener: EventListener, priority?: number): () => void;
    off(event: LifecycleEvent, listener: EventListener): void;
    once(event: LifecycleEvent, listener: EventListener, priority?: number): () => void;
    emit(event: LifecycleEvent, payload: EventPayload): Promise<void>;
    emitParallel(event: LifecycleEvent, payload: EventPayload): Promise<void[]>;
    getListeners(event: LifecycleEvent): EventListener[];
    getListenerCount(event?: LifecycleEvent): number;
    clearListeners(event?: LifecycleEvent): void;
    getExecutionLog(limit?: number): Array<{
        event: LifecycleEvent;
        timestamp: Date;
        duration: number;
        status: 'success' | 'error';
        error?: string;
    }>;
    private logExecution;
    clearExecutionLog(): void;
    getStats(): {
        totalListeners: number;
        listenersByEvent: Record<LifecycleEvent, number>;
        executionLogSize: number;
    };
}
