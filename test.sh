#!/bin/bash
# Testing Docker Environment Manager
# Provides easy commands for running tests in Docker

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

# Check if .env.test exists
check_env_file() {
    if [ ! -f .env.test ]; then
        print_warning ".env.test not found!"
        print_info "Creating .env.test..."
        cat > .env.test << 'EOF'
NODE_ENV=test
DEBUG=app:*
JEST_WORKER_ID=1
POSTGRES_USER=postgres
POSTGRES_PASSWORD=test_password
POSTGRES_DB=crm_test
DATABASE_URL=postgresql://postgres:test_password@postgres-test:5432/crm_test
JWT_SECRET=test-jwt-secret-minimum-32-chars-required-for-testing
CORS_ORIGINS=http://localhost:5173,http://localhost:5174
EOF
        print_success ".env.test created"
    fi
}

# Build test images
test_build() {
    print_header "Building Test Images"
    docker-compose -f docker-compose.test.yml build --no-cache
    print_success "Test images built"
}

# Run all tests
test_all() {
    print_header "Running All Tests"
    check_env_file
    
    print_info "Building test images..."
    docker-compose -f docker-compose.test.yml build
    
    print_info "Running backend tests..."
    docker-compose -f docker-compose.test.yml run --rm backend-test npm test -- --coverage --watchAll=false
    
    print_info "Running frontend tests..."
    docker-compose -f docker-compose.test.yml run --rm frontend-test npm test -- --coverage --run
    
    print_success "All tests completed!"
}

# Run backend tests only
test_backend() {
    print_header "Running Backend Tests"
    check_env_file
    
    local cmd="${1:-test}"
    local args="${@:2}"
    
    if [ -z "$args" ]; then
        args="--coverage --watchAll=false"
    fi
    
    docker-compose -f docker-compose.test.yml run --rm backend-test npm $cmd -- $args
}

# Run frontend tests only
test_frontend() {
    print_header "Running Frontend Tests"
    check_env_file
    
    local cmd="${1:-test}"
    local args="${@:2}"
    
    if [ -z "$args" ]; then
        args="--coverage --run"
    fi
    
    docker-compose -f docker-compose.test.yml run --rm frontend-test npm $cmd -- $args
}

# Run specific test file
test_file() {
    local file="$1"
    local workspace="${2:-backend}"
    
    if [ -z "$file" ]; then
        print_error "Usage: $0 test-file <file> [backend|frontend]"
        exit 1
    fi
    
    print_header "Running Test: $file ($workspace)"
    
    if [ "$workspace" = "backend" ]; then
        docker-compose -f docker-compose.test.yml run --rm backend-test npm test -- "$file" --watchAll=false
    else
        docker-compose -f docker-compose.test.yml run --rm frontend-test npm test -- "$file" --run
    fi
}

# Run tests with coverage
test_coverage() {
    print_header "Running Tests with Coverage"
    check_env_file
    
    print_info "Backend coverage..."
    docker-compose -f docker-compose.test.yml run --rm backend-test npm test -- --coverage --watchAll=false
    
    print_info "Frontend coverage..."
    docker-compose -f docker-compose.test.yml run --rm frontend-test npm test -- --coverage --run
    
    print_success "Coverage reports generated"
}

# Run linting
test_lint() {
    print_header "Running Linting"
    check_env_file
    
    print_info "Backend linting..."
    docker-compose -f docker-compose.test.yml run --rm backend-test npm run lint
    
    print_info "Frontend linting..."
    docker-compose -f docker-compose.test.yml run --rm frontend-test npm run lint
    
    print_success "Linting completed"
}

# Clean test environment
test_clean() {
    print_header "Cleaning Test Environment"
    print_warning "This will delete all test data!"
    read -p "Continue? (y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        docker-compose -f docker-compose.test.yml down -v
        print_success "Test environment cleaned"
    else
        print_info "Cancelled"
    fi
}

# Show test logs
test_logs() {
    docker-compose -f docker-compose.test.yml logs -f
}

# Show status
test_status() {
    print_header "Test Environment Status"
    docker-compose -f docker-compose.test.yml ps
}

# Database access for tests
test_db_shell() {
    print_info "Opening PostgreSQL test shell..."
    docker-compose -f docker-compose.test.yml exec postgres-test psql -U postgres -d crm_test
}

# Help message
show_help() {
    cat << EOF
CRM Testing Docker Manager

USAGE: $0 <command> [options]

COMMANDS:
    build               Build test images
    all                 Run all tests (backend + frontend)
    backend [cmd]       Run backend tests (default: test)
    frontend [cmd]      Run frontend tests (default: test)
    file <file> [ws]    Run specific test file (backend|frontend)
    coverage            Run tests with coverage
    lint                Run linting
    logs                View test environment logs
    status              Show status of test services
    clean               Stop and remove test volumes
    db-shell           Open psql shell in test PostgreSQL
    help                Show this help message

EXAMPLES:
    # Run all tests
    $0 all
    
    # Run backend tests only
    $0 backend
    
    # Run backend tests with watch mode
    $0 backend test -- --watch
    
    # Run specific test file
    $0 file auth.service.spec.ts backend
    
    # Run linting
    $0 lint
    
    # Generate coverage reports
    $0 coverage

EOF
}

# Main command dispatcher
case "${1:-help}" in
    build)
        test_build
        ;;
    all)
        test_all
        ;;
    backend)
        shift
        test_backend "$@"
        ;;
    frontend)
        shift
        test_frontend "$@"
        ;;
    file)
        shift
        test_file "$@"
        ;;
    coverage)
        test_coverage
        ;;
    lint)
        test_lint
        ;;
    logs)
        test_logs
        ;;
    status)
        test_status
        ;;
    db-shell)
        test_db_shell
        ;;
    clean)
        test_clean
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
