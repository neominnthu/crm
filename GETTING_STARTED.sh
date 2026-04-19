#!/bin/bash
# CRM Getting Started - Interactive Setup Guide
# Run this script: bash GETTING_STARTED.sh

set -e

COLOR_GREEN='\033[0;32m'
COLOR_BLUE='\033[0;34m'
COLOR_YELLOW='\033[1;33m'
COLOR_RED='\033[0;31m'
NC='\033[0m' # No Color

# Helper functions
print_header() {
    echo ""
    echo -e "${COLOR_BLUE}╔════════════════════════════════════════════════╗${NC}"
    echo -e "${COLOR_BLUE}║ $1"
    echo -e "${COLOR_BLUE}╚════════════════════════════════════════════════╝${NC}"
    echo ""
}

print_step() {
    echo -e "${COLOR_GREEN}✓${NC} $1"
}

print_info() {
    echo -e "${COLOR_BLUE}ℹ${NC} $1"
}

print_warning() {
    echo -e "${COLOR_YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${COLOR_RED}✗${NC} $1"
}

check_command() {
    if command -v $1 &> /dev/null; then
        print_step "$1 installed"
        return 0
    else
        print_error "$1 not found"
        return 1
    fi
}

# Main flow
print_header "CRM - Getting Started Guide"

echo "Welcome to the CRM system! This script will help you get started."
echo ""

# Check prerequisites
print_header "Checking Prerequisites"

MISSING_DEPS=0

if ! check_command docker; then
    print_warning "Install Docker: https://docs.docker.com/get-docker/"
    MISSING_DEPS=$((MISSING_DEPS + 1))
fi

if ! check_command docker-compose; then
    print_warning "Install Docker Compose: https://docs.docker.com/compose/install/"
    MISSING_DEPS=$((MISSING_DEPS + 1))
fi

if ! check_command git; then
    print_warning "Install Git: https://git-scm.com/downloads"
    MISSING_DEPS=$((MISSING_DEPS + 1))
fi

if [ $MISSING_DEPS -eq 0 ]; then
    print_step "All prerequisites installed!"
else
    print_error "Please install the missing tools and run again"
    exit 1
fi

# Choose path
print_header "How do you want to use this project?"
echo ""
echo "1) Development (Hot reload, for coding)"
echo "2) Testing (Run tests, verify changes)"
echo "3) Production (Deploy to server)"
echo "4) View Documentation"
echo "5) Exit"
echo ""
read -p "Choose (1-5): " choice

case $choice in
    1)
        print_header "Development Setup"
        
        print_step "Making scripts executable..."
        chmod +x dev.sh test.sh 2>/dev/null || true
        
        print_step "Building Docker images..."
        ./dev.sh rebuild
        
        echo ""
        print_header "Starting Development Environment"
        print_info "This will start:"
        echo "  • PostgreSQL database on localhost:5432"
        echo "  • Backend API on http://localhost:3000"
        echo "  • Frontend on http://localhost:5173"
        echo ""
        read -p "Start development environment? (y/N) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            ./dev.sh start-bg
            echo ""
            print_step "Development environment started!"
            echo ""
            echo "Next steps:"
            echo "  1. Open http://localhost:5173 in your browser"
            echo "  2. Make code changes (automatic hot reload)"
            echo "  3. View logs: ./dev.sh logs backend"
            echo "  4. Stop: ./dev.sh stop"
            echo ""
            print_info "Database credentials:"
            echo "  User: postgres"
            echo "  Password: password"
            echo "  Database: crm_dev"
        else
            print_info "To start later, run: ./dev.sh start-bg"
        fi
        ;;
    
    2)
        print_header "Testing Setup"
        
        print_step "Making scripts executable..."
        chmod +x test.sh 2>/dev/null || true
        
        print_step "Building test images..."
        ./test.sh build
        
        echo ""
        print_header "Running Tests"
        read -p "Run all tests now? (y/N) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            ./test.sh all
            echo ""
            print_step "Tests completed!"
            echo ""
            echo "Other test commands:"
            echo "  • Backend tests only: ./test.sh backend"
            echo "  • Frontend tests only: ./test.sh frontend"
            echo "  • With coverage: ./test.sh coverage"
            echo "  • Linting: ./test.sh lint"
        else
            print_info "To run tests later, use: ./test.sh all"
        fi
        ;;
    
    3)
        print_header "Production Deployment"
        print_warning "Before deploying to production, please:"
        echo ""
        echo "1. Read: PRODUCTION_DEPLOYMENT_GUIDE.md"
        echo "2. Complete: PRODUCTION_CHECKLIST.md"
        echo "3. Choose deployment method:"
        echo "   • Docker Compose (single server)"
        echo "   • Kubernetes (high availability)"
        echo "   • Manual (custom setup)"
        echo ""
        print_info "Quick start with Docker Compose:"
        echo "  docker-compose up -d"
        echo ""
        read -p "Open PRODUCTION_DEPLOYMENT_GUIDE.md? (y/N) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            if command -v open &> /dev/null; then
                open PRODUCTION_DEPLOYMENT_GUIDE.md
            elif command -v xdg-open &> /dev/null; then
                xdg-open PRODUCTION_DEPLOYMENT_GUIDE.md
            else
                print_info "View: PRODUCTION_DEPLOYMENT_GUIDE.md"
            fi
        fi
        ;;
    
    4)
        print_header "Documentation"
        echo ""
        echo "Available guides:"
        echo ""
        echo "📘 Getting Started"
        echo "  • QUICK_START.md - 5 minute setup"
        echo "  • README.md - Project overview"
        echo ""
        echo "🐳 Docker"
        echo "  • DOCKER_QUICK_REFERENCE.md - One-page cheatsheet"
        echo "  • DOCKER_SETUP_GUIDE.md - Detailed guide"
        echo ""
        echo "🚀 Deployment"
        echo "  • PRODUCTION_DEPLOYMENT_GUIDE.md - Deploy anywhere"
        echo "  • PRODUCTION_CHECKLIST.md - Pre-launch checklist"
        echo ""
        echo "🔒 Security"
        echo "  • SECURITY_FIXES_REPORT.md - All 15 vulnerability fixes"
        echo ""
        echo "📚 Operations"
        echo "  • OPERATIONS_GUIDE.md - Running in production"
        echo "  • COMPLETE_DELIVERABLES_SUMMARY.md - Full project summary"
        echo ""
        print_info "All documentation is in the root directory (*.md files)"
        ;;
    
    5)
        print_info "Goodbye! Run this script again anytime with: bash GETTING_STARTED.sh"
        exit 0
        ;;
    
    *)
        print_error "Invalid choice"
        exit 1
        ;;
esac

echo ""
print_header "Quick Reference"
echo ""
echo "Development:"
echo "  ./dev.sh start-bg         # Start services"
echo "  ./dev.sh logs backend      # View logs"
echo "  ./dev.sh backend test      # Run tests"
echo "  ./dev.sh stop              # Stop services"
echo ""
echo "Testing:"
echo "  ./test.sh all              # Run all tests"
echo "  ./test.sh coverage         # Generate coverage"
echo "  ./test.sh lint             # Run linting"
echo ""
echo "Access:"
echo "  Frontend:   http://localhost:5173"
echo "  Backend:    http://localhost:3000/api"
echo "  API Docs:   http://localhost:3000/api/docs"
echo ""
print_info "For detailed help, see DOCKER_QUICK_REFERENCE.md"
echo ""
