程式設計互動實驗室
==================

線上網址（發布後）：https://ching0625.github.io/lab/

直接執行 index.html 即可查看靜態頁面；模擬需要透過 HTTP 伺服器載入
WebAssembly 檔案。GitHub Pages 可直接託管本資料夾，所有檔案均以
./ 相對網址載入，因此放入 /lab/ 子路徑也能正常工作。

檔案
----
index.html  繁體中文互動介面
style.css   響應式版面與 Canvas 周邊樣式
app.js      Canvas、圖表、控制項、無障礙標籤與 C++ ABI 呼叫
core.cpp    生態與電梯調度的唯一模擬實作，以及具名 C ABI
core.wasm   由 core.cpp 編譯的 WebAssembly 核心

編譯
----
clang++ --target=wasm32-unknown-unknown -std=c++17 -O2 -nostdlib ^
  -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--export-all ^
  -Wl,--allow-undefined -Wl,--initial-memory=2097152 ^
  -o core.wasm core.cpp

JavaScript 透過具名 eco_* 和 lift_* 函式呼叫 C++。隨機數、生命狀態、
族群規則、乘客、電梯移動和派車均由 core.cpp 計算。
