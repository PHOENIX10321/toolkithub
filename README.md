# ToolkitHub

**Live website:** [ToolkitHub](https://toolkithub-nine.vercel.app/) (deployment may lag behind the latest source).

[Report a bug or request a feature](https://github.com/PHOENIX10321/toolkithub/issues).

A browser-based collection of everyday file, text, and developer utilities.

## Features
- Image compression and resizing
- QR code generation
- Word counting and text transformations
- Unit conversion
- Client-side PDF merging
- JSON formatting and minification
- UTF-8 Base64 encoding and decoding
- URL component percent-encoding and decoding (literal plus signs are preserved on decoding)
- Unix timestamps in seconds or milliseconds to ISO 8601 UTC

[Open developer utilities directly](https://toolkithub-nine.vercel.app/#developer-tools) for API debugging and everyday text conversions. Use sample or redacted inputs rather than credentials or private tokens.

## Help improve ToolkitHub

Try a utility using a non-sensitive sample, then share constructive feedback through [GitHub issues](https://github.com/PHOENIX10321/toolkithub/issues). Bug reports with clear reproduction steps, accessibility improvements, and additional tests are welcome.

## Run locally

Open `index.html` in a browser, or serve the directory using `python3 -m http.server 8000` and visit http://localhost:8000.

The PDF and QR utilities load browser libraries from a CDN. File processing is performed locally in the browser by the application code. Review third-party dependencies before processing sensitive files.

## Test

With Node.js 22 or later:

```sh
npm install --no-save --ignore-scripts pdf-lib@1.17.1
node --test developer-tools.test.cjs pdf-tools.test.cjs
```

The tests cover developer utilities and real PDF merging, including page order and invalid inputs. To run the Chromium smoke test (developer tools, PDF download, image resize and compression, text tools, and unit conversion):

```sh
npm install --no-save --ignore-scripts pdf-lib@1.17.1 playwright@1.62.1
npx playwright install chromium
node --test browser-smoke.test.cjs
```

The smoke test serves PDF-lib from the installed package, without relying on the CDN. QR generation and additional browser/device combinations still require separate testing.

## Contributing

See CONTRIBUTING.md for the development workflow. Report reproducible problems through GitHub issues.

## License

ToolkitHub is available under the [MIT License](LICENSE). Third-party libraries remain subject to their own licenses.
