CHROME ?= google-chrome
BIOME = npx @biomejs/biome@2.6.12

.PHONY: all test fmt tidy privacy lint-assets shell clean help

all: fmt test

# Format HTML, CSS, and JS
fmt:
	@echo "Auto-formatting project files..."
	-$(BIOME) format --write .

test: tidy privacy lint-assets shell
	@echo "--- All tests passed! ---"

# Validates XHTML 1.0 Transitional
tidy:
	@echo "Checking XHTML validity..."
	tidy -e --doctype transitional --output-xhtml yes --gnu-emacs yes index.html cv.html bbs.html privacy.html

# The CV must not include the phone number or the birth date
privacy:
	@echo "Checking for private data in the CV..."
	@! grep -niE 'mobile *:|phone *:|birth|\+34' cv.html cv.md

# Lints assets (ignoring style 'infos')
lint-assets:
	@echo "Checking JS and CSS style with Biome..."
	$(BIOME) lint --diagnostic-level=warn --error-on-warnings .

# Runs test/shell.js inside the pages with a shell in a headless Chrome
shell:
	@echo "Testing the shell..."
	@for page in index.html privacy.html; do \
	( dir=$$(mktemp -d) && trap 'rm -rf "$$dir"' EXIT && \
	sed -e 's|<head>|<head><base href="file://$(CURDIR)/" />|' \
		-e 's|</head>|<script src="test/shell.js"></script></head>|' "$$page" > "$$dir/$$page" && \
	timeout 30 $(CHROME) --headless --allow-file-access-from-files --user-data-dir="$$dir/profile" --dump-dom "file://$$dir/$$page" 2>/dev/null > "$$dir/out" ; \
	sed -n '/^FAIL/,/^$$/p' "$$dir/out" ; grep '^All .* shell tests passed' "$$dir/out" ) || exit 1 ; \
	done
