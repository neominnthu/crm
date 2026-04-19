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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const ai_service_1 = require("./ai.service");
let AiController = class AiController {
    constructor(aiService) {
        this.aiService = aiService;
    }
    async summarizeDocument(request) {
        const summary = await this.aiService.summarizeDocument(request);
        return { summary };
    }
    async getSearchRecommendations(body) {
        return this.aiService.getSearchRecommendations(body.entityType, body.tenantId, body.userHistory);
    }
    async suggestWorkflows(body) {
        return this.aiService.suggestWorkflows(body.entityType, body.tenantId, body.sampleData);
    }
    async processNaturalLanguageQuery(body) {
        const domain = await this.aiService.processNaturalLanguageQuery(body.query, body.entityType, body.tenantId);
        return { domain };
    }
    async analyzeEntityData(body) {
        return this.aiService.analyzeEntityData(body.entityType, body.tenantId, body.data);
    }
};
exports.AiController = AiController;
__decorate([
    (0, common_1.Post)('summarize'),
    (0, roles_decorator_1.Roles)('admin', 'editor', 'viewer'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "summarizeDocument", null);
__decorate([
    (0, common_1.Post)('search-recommendations'),
    (0, roles_decorator_1.Roles)('admin', 'editor', 'viewer'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "getSearchRecommendations", null);
__decorate([
    (0, common_1.Post)('workflow-suggestions'),
    (0, roles_decorator_1.Roles)('admin', 'editor'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "suggestWorkflows", null);
__decorate([
    (0, common_1.Post)('natural-query'),
    (0, roles_decorator_1.Roles)('admin', 'editor', 'viewer'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "processNaturalLanguageQuery", null);
__decorate([
    (0, common_1.Post)('analyze'),
    (0, roles_decorator_1.Roles)('admin', 'editor'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AiController.prototype, "analyzeEntityData", null);
exports.AiController = AiController = __decorate([
    (0, common_1.Controller)('ai'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [ai_service_1.AiService])
], AiController);
//# sourceMappingURL=ai.controller.js.map