# ToolkitHub

A browser-based collection of everyday file, text, and developer utilities.

## Features
- Image compression and resizing
- QR code generation
- Word counting and text transformations
- Unit conversion
- Client-side PDF merging
- JSON formatting and minification
- UTF-8 Base64 encoding and decoding

## Run locally

Open `index.html` in a browser, or serve the directory using `python3 -m http.server 8000` and visit http://localhost:8000.

The PDF and QR utilities load browser libraries from a CDN. File processing is performed locally in the browser by the application code. Review third-party dependencies before processing sensitive files.

## Test

With Node.js 22 or later, run `node --test developer-tools.test.cjs`. These tests cover the developer utility functions; PDF and image features require separate browser tests.

## Contributing

See CONTRIBUTING.md for the development workflow. Report reproducible problems through GitHub issues.

## License

The maintainer should choose and publish an appropriate license after confirming rights to the source and bundled dependencies. Publicly visible source alone does not grant open-source reuse rights.
