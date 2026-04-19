#!/bin/bash
# Development Docker Environment Manager
# Provides easy commands for development with hot-reload

set -e

COLOR_GREEN='\033[0;32m'
COLOR_BLUE='\033[0;34m'
COLOR_YELLOW='\033[1;33m'
COLOR_RED='\033[0;31m'
NC='\033[0m' # No Color

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Function to print colored output
print_header() {
    echo -e "${COLOR_BLUE}========================================${NC}"
    echo -e "${COLOR_BLUE}$1${NC}"
    echo -e "${COLOR_BLUE}========================================${NC}"
}

print_success() {
    echo -e "${COLOR_GREEN}✓ $1${NC}"
}

print_info() {
    echo -e "${COLOR_BLUE}ℹ $1${NC}"
}

print_warning() {
    echo -e "${COLOR_YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${COLOR_RED}✗ $1${NC}"
}

# Check if .env.dev exists
check_env_file() {
    if [ ! -f .env.dev ]; then
        print_warning ".env.dev not found!"
        print_info "Creating .env.dev from example..."
        cp backend/.env.example .env.dev 2>/dev/null || true
        echo "POSTGRES_PASSWORD=password" >> .env.dev
        echo "JWT_SECRET=dev-jwt-secret-minimum-32-chars-for-local-testing-only" >> .env.dev
        print_success ".env.dev created"
    fi
}

# Start development environment
dev_start() {
    print_header "Starting Development Environment"
    check_env_file
    
    print_info "Loading environment from .env.dev..."
    export $(cat .env.dev | xargs)
    
    print_info "Starting services: PostgreSQL, Backend (hot-reload), Frontend (Vite)..."
    docker-compose -f docker-compose.dev.yml up --build
}

# Start development with background
dev_start_bg() {
    print_header "Starting Development Environment (Background)"
    check_env_file
    
    print_info "Loading environment from .env.dev..."
    export $(cat .env.dev | xargs)
    
    print_info "Starting services in background..."
    docker-compose -f docker-compose.dev.yml up -d --build
    
    echo ""
    print_success "Services started!"
    echo ""
    print_info "Access:"
    echo "  Frontend:   http://localhost:5173"
    echo "  Backend API: http://localhost:3000"
    echo "  API Docs:   http://localhost:3000/api"
    echo "  PostgreSQL: localhost:5432"
    echo ""
    print_info "View logs:"
    echo "  All:       docker-compose -f docker-compose.dev.yml logs -f"
    echo "  Backend:   docker-compose -f docker-compose.dev.yml logs -f backend"
    echo "  Frontend:  docker-compose -f docker-compose.dev.yml logs -f frontend"
    echo ""
}

# Stop development environment
dev_stop() {
    print_header "Stopping Development Environment"
    docker-compose -f docker-compose.dev.yml down
    print_success "Services stopped"
}

# Stop and remove volumes
dev_clean() {
    print_header "Cleaning Development Environment"
    print_warning "This will delete all data in PostgreSQL!"
    read -p "Continue? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        docker-compose -f docker-compose.dev.yml down -v
        print_success "Environment cleaned"
    else
        print_info "Cancelled"
    fi
}

# View logs
dev_logs() {
    local service="${1:-}"
    if [ -z "$service" ]; then
        docker-compose -f docker-compose.dev.yml logs -f
    else
        docker-compose -f docker-compose.dev.yml logs -f "$service"
    fi
}

# Run backend shell
dev_backend_shell() {
    print_info "Opening backend shell..."
    docker-compose -f docker-compose.dev.yml exec backend sh
}

# Run frontend shell
dev_frontend_shell() {
    print_info "Opening frontend shell..."
    docker-compose -f docker-compose.dev.yml exec frontend sh
}

# Run database shell
dev_db_shell() {
    print_info "Opening PostgreSQL shell..."
    docker-compose -f docker-compose.dev.yml exec postgres psql -U postgres -d crm_dev
}

# Backend npm command
dev_backend_npm() {
    print_info "Running: npm $@"
    docker-compose -f docker-compose.dev.yml exec backend npm "$@"
}

# Frontend npm command
dev_frontend_npm() {
    print_info "Running: npm $@"
    docker-compose -f docker-compose.dev.yml exec frontend npm "$@"
}

# Help message
show_help() {
    cat << EOF
CRM Development Docker Manager

USAGE: $0 <command> [options]

COMMANDS:
    start               Start development environment (foreground)
    start-bg           Start development environment (background)
    stop                Stop development environment
    clean               Stop and remove all volumes (⚠️  deletes data)
    
    logs [service]      View logs (optional: backend, frontend, postgres)
    backend-shell       Open bash shell in backend container
    frontend-shell      Open bash shell in frontend container
    db-shell           Open psql shell in PostgreSQL container
    
    backend <npm-cmd>   Run npm command in backend (e.g., $0 backend test)
    frontend <npm-cmd>  Run npm command in frontend (e.g., $0 frontend test)
    
    status              Show status of all services
    rebuild             Rebuild all images
    help                Show this help message

EXAMPLES:
    # Start development environment
    $0 start-bg
    
    # View backend logs
    $0 logs backend
    
    # Run backend tests
    $0 backend test
    
    # Install new package
    $0 backend add express
    
    # Stop everything
    $0 stop

EOF
}

# Show status
dev_status() {
    print_header "Development Environment Status"
    docker-compose -f docker-compose.dev.yml ps
}

# Rebuild images
dev_rebuild() {
    print_header "Rebuilding Images"
    docker-compose -f docker-compose.dev.yml build --no-cache
    print_success "Images rebuilt"
}

# Main command dispatcher
case "${1:-help}" in
    start)
        dev_start
        ;;
    start-bg)
        dev_start_bg
        ;;
    stop)
        dev_stop
        ;;
    clean)
        dev_clean
        ;;
    logs)
        dev_logs "${2:-}"
        ;;
    backend-shell)
        dev_backend_shell
        ;;
    frontend-shell)
        dev_frontend_shell
        ;;
    db-shell)
        dev_db_shell
        ;;
    backend)
        shift
        dev_backend_npm "$@"
        ;;
    frontend)
        shift
        dev_frontend_npm "$@"
        ;;
    status)
        dev_status
        ;;
    rebuild)
        dev_rebuild
        ;;
    help)
        show_help
        ;;
    *)
        print_error "Unknown command: $1"
        echo ""
        show_help
        exit 1
        ;;
esac
