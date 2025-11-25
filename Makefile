.PHONY: help build run stop clean deploy-k8s

help:
	@echo "Available commands:"
	@echo "  build        - Build Docker images"
	@echo "  run          - Run with Docker Compose"
	@echo "  stop         - Stop Docker Compose"
	@echo "  clean        - Clean Docker Compose"
	@echo "  deploy-k8s   - Deploy to Kubernetes"

build:
	docker build -t leboncoin-backend:latest ./backend
	docker build -t leboncoin-frontend:latest ./frontend

run:
	docker-compose up -d

stop:
	docker-compose stop

clean:
	docker-compose down -v

deploy-k8s:
	kubectl apply -f k8s/