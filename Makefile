# куда пушим образ (версия + latest) -- разные адреса с прод-сервера и с дев-ноута смотрят на один и
# тот же registry: с прод-сервера (reportmgcgroup) он свой же, по IP; с дев-ноута -- через Docker
# Desktop, у которого dockerd живёт в отдельной VM, поэтому localhost там не работает и нужен
# host.docker.internal + SSH-туннель (ssh -L 20007:localhost:20007 user@10.25.9.65) на реальный registry
REGISTRY_PROD  := 10.25.9.65:20007
REGISTRY_LOCAL := host.docker.internal:20007
REGISTRY := $(REGISTRY_PROD)
IMAGE := andon-frontend-build
VERSION := $(shell grep -m1 '"version"' package.json | sed -E 's/[^:]+: *"([^"]+)".*/\1/')

ifeq ($(OS),Windows_NT)
    SHELL := sh
endif

.PHONY: build load load-local prod-mgc prod-bor deploy-mgc deploy-bor help

help:
	@echo Usage:
	@echo "  make build       -- docker compose build, image tagged $(IMAGE):VERSION (from package.json)"
	@echo "  make load        -- tag + push to REGISTRY_PROD ($(REGISTRY_PROD)) -- run on the prod server"
	@echo "  make load-local  -- tag + push to REGISTRY_LOCAL ($(REGISTRY_LOCAL)) -- run from a dev laptop, needs SSH tunnel to prod on :20007"
	@echo "  make prod-mgc    -- docker pull $(REGISTRY_PROD)/$(IMAGE):latest, start frontend prod stack -- run on the prod server (prod-bor is the same, one image for all tenants)"
	@echo "  make deploy-mgc  -- load + prod-mgc (on prod server)"
	@echo "  make deploy-bor  -- load + prod-bor (on prod server)"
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
	@echo "-- Removing local registry-tagged aliases -- image stays as $(IMAGE):$(VERSION)"
	docker rmi $(REGISTRY)/$(IMAGE):$(VERSION) $(REGISTRY)/$(IMAGE):latest

load-local: REGISTRY := $(REGISTRY_LOCAL)
load-local: load

prod-mgc:
	@echo -- Pulling latest and starting prod stack: frontend
	REGISTRY=$(REGISTRY) docker compose -f docker-compose.prod.yml pull frontend
	REGISTRY=$(REGISTRY) docker compose -f docker-compose.prod.yml up -d --force-recreate
	@echo -- Stack is up.

prod-bor: prod-mgc

deploy-mgc: load prod-mgc
deploy-bor: load prod-bor
