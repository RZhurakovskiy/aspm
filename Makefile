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

.PHONY: build build-clean load load-local prod-mgc prod-bor deploy-mgc save-bor help

help:
	@echo Usage:
	@echo "  make build       -- docker compose build (normal layer cache), image tagged $(IMAGE):VERSION and $(IMAGE):latest (from package.json)"
	@echo "  make build-clean -- same, but --no-cache -- use when you don't trust the cache (e.g. before a real deploy)"
	@echo "  make load        -- tag + push to REGISTRY_PROD ($(REGISTRY_PROD)) -- run on the prod server"
	@echo "  make load-local  -- tag + push to REGISTRY_LOCAL ($(REGISTRY_LOCAL)) -- run from a dev laptop, needs SSH tunnel to prod on :20007"
	@echo "  make prod-mgc    -- docker pull $(REGISTRY_PROD)/$(IMAGE):latest, start frontend prod stack -- run on the prod server"
	@echo "  make deploy-mgc  -- load + prod-mgc (on prod server)"
	@echo "  make save-bor    -- docker save \$$(IMAGE):latest to .build/ -- BOR has no route to the registry, transfer this file manually"
	@echo "  make prod-bor    -- start frontend prod stack from the local image (docker-compose.prod-bor.yml, no pull) -- run on the BOR server after docker load"
	@echo "  -- BOR flow (no registry access): make build && make save-bor -> copy .build/$(IMAGE)-latest.tar to BOR server ->"
	@echo   -- on BOR: docker load -i $(IMAGE)-latest.tar && make prod-bor
	@echo   -- backend is separate, its own make build/deploy in pc_andon_backend

build:
	@echo -- version: $(VERSION)
	@echo -- docker compose build...
	VERSION=$(VERSION) docker compose -f docker-compose.build.yml build frontend-build
	docker tag $(IMAGE):$(VERSION) $(IMAGE):latest
	@echo -- Build done: $(IMAGE):$(VERSION) / $(IMAGE):latest

build-clean:
	@echo -- version: $(VERSION) \(no cache\)
	@echo -- docker compose build --no-cache...
	VERSION=$(VERSION) docker compose -f docker-compose.build.yml build --no-cache frontend-build
	docker tag $(IMAGE):$(VERSION) $(IMAGE):latest
	@echo -- Build done: $(IMAGE):$(VERSION) / $(IMAGE):latest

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

deploy-mgc: load prod-mgc

# BOR не достаёт до registry (ни pull, ни push не пройдут) -- образ доставляется офлайн:
# make build && make save-bor на машине с доступом к сборке, перекинуть tar на BOR вручную
# (scp/флешка/шара), там docker load -i, потом make prod-bor. Без "deploy-bor" -- шаги на
# двух разных машинах, единой командой не собрать.
save-bor:
	@echo -- Saving $(IMAGE):latest for offline transfer to BOR...
	mkdir -p .build
	docker save $(IMAGE):latest -o .build/$(IMAGE)-latest.tar
	@echo "-- Saved .build/$(IMAGE)-latest.tar -- copy it to the BOR server, then: docker load -i $(IMAGE)-latest.tar && make prod-bor"

prod-bor:
	@echo "-- Starting frontend prod stack from local image (docker-compose.prod-bor.yml, no registry/pull)..."
	docker compose -f docker-compose.prod-bor.yml up -d --force-recreate
	@echo -- Stack is up.
