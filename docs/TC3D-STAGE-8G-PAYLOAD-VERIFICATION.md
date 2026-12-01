# TC3D Stage 8G — Payload Verification & Safe Binary Access

Status: implementation proposal based on the uncovered gap in the Stage 8F manifest contract; this is not a previously approved stage definition.

## Goal
Verify actual binary payload bytes against the Stage 8F manifest before an importer consumes them. Stage 8F currently validates path, size, offset, alignment, dependency metadata and SHA-256 string shape; Stage 8G closes the gap between a declared hash and the bytes supplied by the caller.

## Scope
- Accept only caller-supplied ArrayBuffer or typed-array payloads. Never fetch a URI or perform implicit network access.
- Revalidate manifest schema, safe relative paths, duplicate paths, range arithmetic, alignment, overlap, total byte count and the 100 MiB package budget.
- Verify each entry's actual SHA-256 using Web Crypto, or an explicitly injected digest function for deterministic tests and host integration.
- Provide bounded, copy-returning entry reads only after manifest range validation.
- Return structured diagnostics identifying the affected entry; never partially report a package as verified.

## Non-goals
- No renderer/GPU resource creation.
- No URL fetching, archive extraction, JavaScript execution or automatic decompression.
- No changes to Engine Stage 7Y/7Z contracts.

## Acceptance
- Same fixtures and outcomes in Browser and Ollama.
- Valid payload verifies; modified bytes fail hash verification.
- Overlapping, out-of-bounds, unsafe, duplicate and over-budget entries are rejected.
- Entry reads return isolated byte copies and reject unknown paths.
