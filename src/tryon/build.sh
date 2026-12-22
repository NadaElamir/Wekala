# needs: npm i three esbuild   (NODE_PATH points at their node_modules folder)
npx esbuild src/tryon/viewer.src.js --bundle --minify --outfile=js/tryon.js
