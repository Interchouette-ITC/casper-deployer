# Vendored casper-rust-wasm-sdk packs

| Field | Value |
| --- | --- |
| SDK version | 2.2.4 |
| SDK git SHA | `c9247151636a93fafd7d78ef8348c642e2d8c13a` (`c92471516`) |
| Built with | local `wasm-pack` slim flags |

## Feature sets

| Pack | Target | Cargo features |
| --- | --- | --- |
| `pkg/` | browser (web) | `transaction,helpers,watcher,js` (`--no-default-features`) |
| `pkg-nodejs/` | Node (Nest API) | `transaction,deploy,helpers,js` (`--no-default-features`) |

Dropped vs full default: `binary-port`, `contract`; browser also drops `deploy`; Node also drops `watcher`.

## Wasm sizes

| File | Bytes |
| --- | --- |
| `pkg/casper_rust_wasm_sdk_bg.wasm` | 3068371 |
| `pkg-nodejs/casper_rust_wasm_sdk_bg.wasm` | 3088241 |

Refresh locally from a sibling SDK checkout (or run Actions → `refresh-slim-sdk-packs`):

```shell
cd /path/to/casper-rust-wasm-sdk
wasm-pack build --target web --release --out-dir pkg . \
  --no-default-features --features transaction,helpers,watcher,js
wasm-pack build --target nodejs --release --out-dir pkg-nodejs . \
  --no-default-features --features transaction,deploy,helpers,js
jq '.name = "casper-rust-wasm-sdk-nodejs"' pkg-nodejs/package.json > pkg-nodejs/package.json.tmp \
  && mv pkg-nodejs/package.json.tmp pkg-nodejs/package.json
rm -rf /path/to/casper-deployer/casper-rust-wasm-sdk/pkg \
       /path/to/casper-deployer/casper-rust-wasm-sdk/pkg-nodejs
cp -a pkg /path/to/casper-deployer/casper-rust-wasm-sdk/pkg
cp -a pkg-nodejs /path/to/casper-deployer/casper-rust-wasm-sdk/pkg-nodejs
cd /path/to/casper-deployer/www && npm install
```
