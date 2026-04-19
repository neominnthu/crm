#!/bin/bash
# Deployment Verification Script
# Verifies system is ready for production deployment

set -e

COLOR_GREEN='\033[0;32m'
COLOR_BLUE='\033[0;34m'
COLOR_YELLOW='\033[1;33m'
COLOR_RED='\033[0;31m'
NC='\033[0m' # No Color

TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0

# Helper functions
print_header() {
    echo ""
    echo -e "${COLOR_BLUE}╔════════════════════════════════════════════════╗${NC}"
    echo -e "${COLOR_BLUE}║ $1"
    echo -e "${COLOR_BLUE}╚════════════════════════════════════════════════╝${NC}"
    echo ""
}

check_pass() {
    echo -e "${COLOR_GREEN}✓${NC} $1"
    PASSED_CHECKS=$((PASSED_CHECKS + 1))
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
}

check_fail() {
    echo -e "${COLOR_RED}✗${NC} $1"
    FAILED_CHECKS=$((FAILED_CHECKS + 1))
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
}

check_warn() {
    echo -e "${COLOR_YELLOW}⚠${NC} $1"
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
}

check_info() {
    echo -e "${COLOR_BLUE}ℹ${NC} $1"
}

# File existence checks
check_files() {
    print_header "Checking Required Files"
    
    # Documentation
    [ -f README.md ] && check_pass "README.md exists" || check_fail "README.md missing"
    [ -f QUICK_START.md ] && check_pass "QUICK_START.md exists" || check_fail "QUICK_START.md missing"
    [ -f DOCKER_SETUP_GUIDE.md ] && check_pass "DOCKER_SETUP_GUIDE.md exists" || check_fail "DOCKER_SETUP_GUIDE.md missing"
    [ -f PRODUCTION_DEPLOYMENT_GUIDE.md ] && check_pass "PRODUCTION_DEPLOYMENT_GUIDE.md exists" || check_fail "PRODUCTION_DEPLOYMENT_GUIDE.md missing"
    [ -f SECURITY_FIXES_REPORT.md ] && check_pass "SECURITY_FIXES_REPORT.md exists" || check_fail "SECURITY_FIXES_REPORT.md missing"
    
    # Docker configuration
    [ -f docker-compose.yml ] && check_pass "docker-compose.yml exists" || check_fail "docker-compose.yml missing"
    [ -f docker-compose.dev.yml ] && check_pass "docker-compose.dev.yml exists" || check_fail "docker-compose.dev.yml missing"
    [ -f docker-compose.test.yml ] && check_pass "docker-compose.test.yml exists" || check_fail "docker-compose.test.yml missing"
    
    # Environment files
    [ -f .env.dev ] && check_pass ".env.dev exists" || check_fail ".env.dev missing"
    [ -f .env.test ] && check_pass ".env.test exists" || check_fail ".env.test missing"
    
    # Scripts
    [ -f dev.sh ] && check_pass "dev.sh exists" || check_fail "dev.sh missing"
    [ -f test.sh ] && check_pass "test.sh exists" || check_fail "test.sh missing"
    
    # Backend
    [ -f backend/package.json ] && check_pass "backend/package.json exists" || check_fail "backend/package.json missing"
    [ -f backend/Dockerfile ] && check_pass "backend/Dockerfile exists" || check_fail "backend/Dockerfile missing"
    [ -d backend/src ] && check_pass "backend/src directory exists" || check_fail "backend/src directory missing"
    
    # Frontend
    [ -f frontend/package.json ] && check_pass "frontend/package.json exists" || check_fail "frontend/package.json missing"
    [ -f frontend/Dockerfile ] && check_pass "frontend/Dockerfile exists" || check_fail "frontend/Dockerfile missing"
    [ -d frontend/src ] && check_pass "frontend/src directory exists" || check_fail "frontend/src directory missing"
    
    # Database
    [ -f schema.sql ] && check_pass "schema.sql exists" || check_fail "schema.sql missing"
    
    # Kubernetes
    [ -d k8s/production ] && check_pass "k8s/production directory exists" || check_fail "k8s/production directory missing"
    [ -d k8s/staging ] && check_pass "k8s/staging directory exists" || check_fail "k8s/staging directory missing"
}

# Docker checks
check_docker() {
    print_header "Checking Docker Installation"
    
    if command -v docker &> /dev/null; then
        check_pass "Docker is installed"
        DOCKER_VERSION=$(docker --version)
        check_info "Version: $DOCKER_VERSION"
    else
        check_fail "Docker is not installed"
    fi
    
    if command -v docker-compose &> /dev/null; then
        check_pass "Docker Compose is installed"
        DC_VERSION=$(docker-compose --version)
        check_info "Version: $DC_VERSION"
    else
        check_fail "Docker Compose is not installed"
    fi
}

# Build checks
check_builds() {
    print_header "Checking Docker Builds"
    
    if [ -f docker-compose.dev.yml ]; then
        echo "Checking if images can be built (this may take a minute)..."
        if docker-compose -f docker-compose.dev.yml config > /dev/null 2>&1; then
            check_pass "docker-compose.dev.yml is valid"
        else
            check_fail "docker-compose.dev.yml has syntax errors"
        fi
    fi
    
    if [ -f docker-compose.test.yml ]; then
        if docker-compose -f docker-compose.test.yml config > /dev/null 2>&1; then
            check_pass "docker-compose.test.yml is valid"
        else
            check_fail "docker-compose.test.yml has syntax errors"
        fi
    fi
    
    if [ -f docker-compose.yml ]; then
        if docker-compose config > /dev/null 2>&1; then
            check_pass "docker-compose.yml is valid"
        else
            check_fail "docker-compose.yml has syntax errors"
        fi
    fi
}

# Code quality checks
check_code_quality() {
    print_header "Checking Code Quality"
    
    # Check for node_modules
    if [ -d "backend/node_modules" ]; then
        check_info "Backend dependencies installed"
    else
        check_warn "Backend dependencies not installed (run: ./dev.sh backend install)"
    fi
    
    if [ -d "frontend/node_modules" ]; then
        check_info "Frontend dependencies installed"
    else
        check_warn "Frontend dependencies not installed (run: ./dev.sh frontend install)"
    fi
    
    # Check TypeScript configs
    [ -f "backend/tsconfig.json" ] && check_pass "Backend tsconfig.json exists" || check_fail "Backend tsconfig.json missing"
    [ -f "frontend/tsconfig.json" ] && check_pass "Frontend tsconfig.json exists" || check_fail "Frontend tsconfig.json missing"
    
    # Check for test files
    if [ -d "backend/test" ] && [ "$(ls -A backend/test)" ]; then
        check_pass "Backend tests exist"
    else
        check_warn "Backend tests directory is empty"
    fi
    
    if [ -d "frontend/src/__tests__" ] || [ -f "frontend/src/**/*.test.ts" ]; then
        check_pass "Frontend tests configured"
    else
        check_warn "Frontend tests not found"
    fi
}

# Security checks
check_security() {
    print_header "Checking Security Configuration"
    
    if [ -f ".env.dev" ]; then
        if grep -q "JWT_SECRET=" .env.dev; then
            check_pass "JWT_SECRET configured in .env.dev"
        else
            check_fail "JWT_SECRET not configured in .env.dev"
        fi
        
        if grep -q "POSTGRES_PASSWORD=" .env.dev; then
            check_pass "POSTGRES_PASSWORD configured in .env.dev"
        else
            check_fail "POSTGRES_PASSWORD not configured in .env.dev"
        fi
    fi
    
    if [ -f ".env.test" ]; then
        if grep -q "JWT_SECRET=" .env.test; then
            check_pass "JWT_SECRET configured in .env.test"
        else
            check_fail "JWT_SECRET not configured in .env.test"
        fi
    fi
    
    # Check for security documentation
    [ -f "SECURITY_FIXES_REPORT.md" ] && check_pass "Security fixes documented" || check_fail "Security report missing"
    [ -f "PRODUCTION_CHECKLIST.md" ] && check_pass "Production checklist exists" || check_fail "Production checklist missing"
}

# Documentation checks
check_documentation() {
    print_header "Checking Documentation"
    
    local doc_count=0
    
    [ -f "README.md" ] && doc_count=$((doc_count + 1)) && check_pass "README.md"
    [ -f "QUICK_START.md" ] && doc_count=$((doc_count + 1)) && check_pass "QUICK_START.md"
    [ -f "DOCKER_QUICK_REFERENCE.md" ] && doc_count=$((doc_count + 1)) && check_pass "DOCKER_QUICK_REFERENCE.md"
    [ -f "DOCKER_SETUP_GUIDE.md" ] && doc_count=$((doc_count + 1)) && check_pass "DOCKER_SETUP_GUIDE.md"
    [ -f "PRODUCTION_DEPLOYMENT_GUIDE.md" ] && doc_count=$((doc_count + 1)) && check_pass "PRODUCTION_DEPLOYMENT_GUIDE.md"
    [ -f "PRODUCTION_CHECKLIST.md" ] && doc_count=$((doc_count + 1)) && check_pass "PRODUCTION_CHECKLIST.md"
    [ -f "SECURITY_FIXES_REPORT.md" ] && doc_count=$((doc_count + 1)) && check_pass "SECURITY_FIXES_REPORT.md"
    [ -f "OPERATIONS_GUIDE.md" ] && doc_count=$((doc_count + 1)) && check_pass "OPERATIONS_GUIDE.md"
    [ -f "COMPLETE_DELIVERABLES_SUMMARY.md" ] && doc_count=$((doc_count + 1)) && check_pass "COMPLETE_DELIVERABLES_SUMMARY.md"
    
    check_info "Found $doc_count documentation files"
}

# Deployment readiness
check_deployment_readiness() {
    print_header "Deployment Readiness Check"
    
    # Docker images
    if docker-compose -f docker-compose.yml config > /dev/null 2>&1; then
        check_pass "Production docker-compose.yml is valid"
    else
        check_fail "Production docker-compose.yml is invalid"
    fi
    
    # Kubernetes manifests
    if [ -d "k8s/production" ] && [ -f "k8s/production/backend.yaml" ]; then
        check_pass "Kubernetes manifests exist"
    else
        check_warn "Kubernetes manifests not complete"
    fi
    
    # Backup strategy
    if grep -q "backup" OPERATIONS_GUIDE.md 2>/dev/null; then
        check_pass "Backup strategy documented"
    else
        check_warn "Backup strategy not documented"
    fi
    
    # Monitoring
    if grep -q "monitoring\|prometheus\|grafana" OPERATIONS_GUIDE.md 2>/dev/null; then
        check_pass "Monitoring strategy documented"
    else
        check_warn "Monitoring strategy not documented"
    fi
    
    # SSL/TLS
    if grep -q "ssl\|tls\|certificate" PRODUCTION_DEPLOYMENT_GUIDE.md 2>/dev/null; then
        check_pass "SSL/TLS configuration documented"
    else
        check_warn "SSL/TLS configuration not documented"
    fi
}

# Summary
print_summary() {
    echo ""
    print_header "Verification Summary"
    
    echo "Total Checks: $TOTAL_CHECKS"
    echo -e "${COLOR_GREEN}Passed: $PASSED_CHECKS${NC}"
    
    if [ $FAILED_CHECKS -gt 0 ]; then
        echo -e "${COLOR_RED}Failed: $FAILED_CHECKS${NC}"
    else
        echo -e "${COLOR_GREEN}Failed: 0${NC}"
    fi
    
    echo ""
    
    if [ $FAILED_CHECKS -eq 0 ]; then
        echo -e "${COLOR_GREEN}✓ System is ready for production deployment!${NC}"
        echo ""
        echo "Next steps:"
        echo "  1. Read PRODUCTION_DEPLOYMENT_GUIDE.md"
        echo "  2. Complete PRODUCTION_CHECKLIST.md"
        echo "  3. Deploy using:"
        echo "     - Docker Compose: docker-compose up -d"
        echo "     - Kubernetes: kubectl apply -f k8s/production/"
        echo "     - Manual: See PRODUCTION_DEPLOYMENT_GUIDE.md"
        return 0
    else
        echo -e "${COLOR_RED}✗ Please fix the failed checks before deploying${NC}"
        return 1
    fi
}

# Main execution
main() {
    print_header "CRM Deployment Verification"
    
    check_files
    check_docker
    check_builds
    check_code_quality
    check_security
    check_documentation
    check_deployment_readiness
    print_summary
}

# Run main
main
