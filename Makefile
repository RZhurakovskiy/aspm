# куда будет все собираться / куда грузится тарбол для деплоя
BUILD_DIR := .build

ifeq ($(OS),Windows_NT)
    SHELL := sh
endif

.PHONY: build deploy load prod clean help

help:
	@echo Usage:
	@echo   make build    -- clean + build frontend image latest, save to .build/andon_frontend_images.tar
	@echo   make deploy   -- load .build/andon_frontend_images.tar, start frontend prod stack: load + prod
	@echo   make load     -- only docker load the tarball, without starting the stack
	@echo   make prod     -- only start docker-compose.prod.yml, image must already be loaded
	@echo   make clean    -- remove .build/
	@echo   -- backend is separate, its own make build/deploy in pc_andon_backend

build: clean
	mkdir -p $(BUILD_DIR)
	@echo -- docker compose build...
	docker compose -f docker-compose.build.yml build frontend-build
	@echo -- docker save
	docker save andon-frontend-build:latest -o $(BUILD_DIR)/andon_frontend_images.tar
	@echo -- Build done.


load:
	@echo -- Loading image...
	docker load -i $(BUILD_DIR)/andon_frontend_images.tar

prod:
	@echo -- Starting prod stack: frontend
	docker compose -f docker-compose.prod.yml up -d --force-recreate
	@echo -- Stack is up.

deploy: load prod

clean:
	rm -rf $(BUILD_DIR)
