# Stockfish, for the game on Dad's chessboard

`stockfish-19-lite-single.js` and `.wasm` are [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19.0.1, the lite,
single-threaded engine (the npm package `stockfish@19.0.1`, `bin/`), unchanged. It runs in a Web Worker and needs no
cross-origin isolation, so it works from GitHub Pages as it is. The game loads it only when a game is started.

Stockfish and Stockfish.js are free software under the GNU General Public License, version 3 (`Copying.txt`). Their
source: https://github.com/nmrugg/stockfish.js/tree/v19.0.1 (the build) and https://github.com/official-stockfish/Stockfish
(the engine). The lite network is Chris Bao's `nn-61e7af4bb97d`.
