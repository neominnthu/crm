"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var EventBusService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventBusService = exports.LifecycleEvent = void 0;
const common_1 = require("@nestjs/common");
var LifecycleEvent;
(function (LifecycleEvent) {
    LifecycleEvent["BEFORE_CREATE"] = "before_create";
    LifecycleEvent["AFTER_CREATE"] = "after_create";
    LifecycleEvent["BEFORE_UPDATE"] = "before_update";
    LifecycleEvent["AFTER_UPDATE"] = "after_update";
    LifecycleEvent["BEFORE_DELETE"] = "before_delete";
    LifecycleEvent["AFTER_DELETE"] = "after_delete";
    LifecycleEvent["AI_SUMMARIZATION_COMPLETED"] = "ai.summarization.completed";
    LifecycleEvent["WORKFLOW_EXECUTED"] = "workflow.executed";
})(LifecycleEvent || (exports.LifecycleEvent = LifecycleEvent = {}));
let EventBusService = EventBusService_1 = class EventBusService {
    constructor() {
        this.logger = new common_1.Logger(EventBusService_1.name);
        this.listeners = new Map();
        this.executionLog = [];
        for (const event of Object.values(LifecycleEvent)) {
            this.listeners.set(event, []);
        }
    }
    on(event, listener, priority = 0) {
        const registry = { event, listener, priority };
        const listenerArray = this.listeners.get(event) || [];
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
        return () => this.off(event, listener);
    }
    off(event, listener) {
        const listenerArray = this.listeners.get(event) || [];
        const index = listenerArray.findIndex((r) => r.listener === listener);
        if (index !== -1) {
            listenerArray.splice(index, 1);
            this.listeners.set(event, listenerArray);
            this.logger.debug(`Unregistered listener for event: ${event}`);
        }
    }
    once(event, listener, priority = 0) {
        const onceWrapper = async (payload) => {
            await Promise.resolve(listener(payload));
            this.off(event, onceWrapper);
        };
        return this.on(event, onceWrapper, priority);
    }
    async emit(event, payload) {
        const startTime = Date.now();
        const listenerArray = this.listeners.get(event) || [];
        this.logger.log(`Emitting event: ${event} for ${payload.entityType}/${payload.recordId}`);
        for (const registry of listenerArray) {
            try {
                await Promise.resolve(registry.listener(payload));
            }
            catch (error) {
                this.logger.error(`Error in listener for ${event}: ${error.message}`, error.stack);
                this.logExecution(event, Date.now() - startTime, 'error', error.message);
            }
        }
        const duration = Date.now() - startTime;
        this.logExecution(event, duration, 'success');
        this.logger.debug(`Event ${event} completed in ${duration}ms`);
    }
    async emitParallel(event, payload) {
        const listenerArray = this.listeners.get(event) || [];
        this.logger.log(`Emitting event (parallel): ${event} for ${payload.entityType}/${payload.recordId}`);
        const promises = listenerArray.map((registry) => Promise.resolve(registry.listener(payload)).catch((error) => {
            this.logger.error(`Error in listener for ${event}: ${error.message}`, error.stack);
        }));
        return Promise.all(promises);
    }
    getListeners(event) {
        return (this.listeners.get(event) || []).map((r) => r.listener);
    }
    getListenerCount(event) {
        if (event) {
            return (this.listeners.get(event) || []).length;
        }
        let count = 0;
        for (const listeners of this.listeners.values()) {
            count += listeners.length;
        }
        return count;
    }
    clearListeners(event) {
        if (event) {
            this.listeners.set(event, []);
            this.logger.debug(`Cleared all listeners for event: ${event}`);
        }
        else {
            this.listeners.clear();
            for (const e of Object.values(LifecycleEvent)) {
                this.listeners.set(e, []);
            }
            this.logger.debug('Cleared all listeners');
        }
    }
    getExecutionLog(limit = 100) {
        return this.executionLog.slice(-limit);
    }
    logExecution(event, duration, status, error) {
        this.executionLog.push({
            event,
            timestamp: new Date(),
            duration,
            status,
            error,
        });
        if (this.executionLog.length > 1000) {
            this.executionLog = this.executionLog.slice(-1000);
        }
    }
    clearExecutionLog() {
        this.executionLog = [];
    }
    getStats() {
        const listenersByEvent = {};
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
};
exports.EventBusService = EventBusService;
exports.EventBusService = EventBusService = EventBusService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], EventBusService);
//# sourceMappingURL=event-bus.service.js.map