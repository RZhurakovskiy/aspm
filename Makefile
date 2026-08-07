# куда пушим образ (версия + latest)
REGISTRY := host.docker.internal:20007
IMAGE := andon-frontend-build
VERSION := $(shell grep -m1 '"version"' package.json | sed -E 's/[^:]+: *"([^"]+)".*/\1/')

ifeq ($(OS),Windows_NT)
    SHELL := sh
endif

.PHONY: build load prod deploy help

help:
	@echo Usage:
	@echo   make build    -- docker compose build, image tagged $(IMAGE):VERSION (from package.json)
	@echo   make load     -- tag + push $(IMAGE):VERSION and $(IMAGE):latest to $(REGISTRY)
	@echo   make prod     -- docker pull $(REGISTRY)/$(IMAGE):latest, start frontend prod stack
	@echo   make deploy   -- load + prod
	@echo   -- backend is separate, its own make build/deploy in pc_andon_backend

build:
	@echo -- version: $(VERSION)
	@echo -- docker compose build...
	VERSION=$(VERSION) docker compose -f docker-compose.build.yml build frontend-build
	@echo -- Build done: $(IMAGE):$(VERSION)

load:
	@echo -- Tagging and pushing to $(REGISTRY)...
	docker tag $(IMAGE):$(VERSION) $(REGISTRY)/$(IMAGE):$(VERSION)
	docker tag $(IMAGE):$(VERSION) $(REGISTRY)/$(IMAGE):latest
	docker push $(REGISTRY)/$(IMAGE):$(VERSION)
	docker push $(REGISTRY)/$(IMAGE):latest

prod:
	@echo -- Pulling latest and starting prod stack: frontend
	REGISTRY=$(REGISTRY) docker compose -f docker-compose.prod.yml pull frontend
	REGISTRY=$(REGISTRY) docker compose -f docker-compose.prod.yml up -d --force-recreate
	@echo -- Stack is up.

deploy: load prod
