.PHONY: fetch-openapi install build test test-watch lint format typecheck pre-commit install-pre-commit clean

fetch-openapi:
	bash scripts/fetch-openapi.sh

pre-commit: lint typecheck test

install:
	npm install

build:
	npm run build

test:
	npm run test

test-watch:
	npm run test:watch

lint:
	npm run lint

format:
	npm run format

typecheck:
	npm run typecheck

install-pre-commit:
	pip install pre-commit && pre-commit install

clean:
	rm -rf dist node_modules
